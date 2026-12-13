// Sanctions aggregation. Pulls four public sources and merges them into one map keyed by IMO number:
//   US      OFAC Sanctions List Service, SDN list (CSV export)           - official API, no key
//   UK      UK Sanctions List (FCDO), "Ship" designations (CSV)          - official file, no key
//   Canada  Consolidated Canadian Autonomous Sanctions List (spreadsheet) - official file, no key
//   GUR     Ukraine's shadow-fleet tracker, community Parquet extract     - not an official sanctions list
// The merged result is saved to data/sanctions-snapshot.json so the server can answer immediately
// on start, and still answer (with an older date) if a source is down.
const fs = require('fs');
const path = require('path');
const { Readable } = require('stream');
const { parse } = require('csv-parse');
const { unzipSync, strFromU8 } = require('fflate');
const { isValidImo } = require('./imo');

const SNAPSHOT = path.join(__dirname, '..', 'data', 'sanctions-snapshot.json');
const UA = { 'User-Agent': 'left-aboard-student-project/1.0' };

const SOURCES = {
  us: { country: 'United States', code: 'US', list: 'OFAC Specially Designated Nationals (SDN) list',
    url: 'https://sanctionslistservice.ofac.treas.gov/api/PublicationPreview/exports/SDN.CSV' },
  uk: { country: 'United Kingdom', code: 'GB', list: 'UK Sanctions List (FCDO)',
    url: 'https://sanctionslist.fcdo.gov.uk/docs/UK-Sanctions-List.csv' },
  ca: { country: 'Canada', code: 'CA', list: 'Consolidated Canadian Autonomous Sanctions List',
    url: 'https://www.international.gc.ca/world-monde/assets/office_docs/international_relations-relations_internationales/sanctions/sema-lmes.xml' },
  gur: { country: 'Ukraine (GUR tracker)', code: 'UA', list: 'GUR "War & Sanctions" shadow-fleet tracker, community extract',
    url: 'https://data.source.coop/cholmes/gur-shadow-fleet/vessels/vessels.parquet' },
};

// ---- in-memory state --------------------------------------------------------------------
let ships = {};   // imo -> { name, by: [{country, code, list, program, date, name}], gur: {...} | undefined }
let status = {};  // source key -> { ok, count, fetched_at, error }
let updatedAt = null;

const addListing = (target, imo, entry) => {
  if (!isValidImo(imo)) return;
  const ship = (target[imo] ||= { name: entry.name, by: [] });
  // One row per country + programme; aliases of the same ship would otherwise repeat.
  if (!ship.by.some((b) => b.code === entry.code && b.program === entry.program)) ship.by.push(entry);
};

// ---- United States ----------------------------------------------------------------------
// SDN.CSV has no header row. Columns: 0 id, 1 name, 2 type, 3 programme(s), 9 flag, 11 remarks.
// For vessels the remarks contain "Vessel Registration Identification IMO 9xxxxxx". "-0-" means empty.
async function fetchUS(target) {
  const res = await fetch(SOURCES.us.url, { headers: UA });
  if (!res.ok) throw new Error(`OFAC responded ${res.status}`);
  const parser = Readable.fromWeb(res.body).pipe(parse({ relax_quotes: true, relax_column_count: true, trim: true }));
  let count = 0;
  for await (const row of parser) {
    if (String(row[2]).toLowerCase() !== 'vessel') continue;
    const m = String(row[11] ?? '').match(/IMO\s*(\d{7})/);
    if (!m) continue;
    for (const program of String(row[3]).split(/\]\s*\[/)) {
      addListing(target, m[1], { ...pick('us'), program: program.replace(/[[\]]/g, '').trim(), date: null, name: row[1] });
    }
    count++;
  }
  return count;
}

// ---- United Kingdom ---------------------------------------------------------------------
// Line 1 is "Report Date: ...", line 2 is the header. Ships have Designation Type "Ship"
// and an "IMO number" like "IMO9562233". The file is ~50 MB, so we read it as a stream.
async function fetchUK(target) {
  const res = await fetch(SOURCES.uk.url, { headers: UA });
  if (!res.ok) throw new Error(`UK list responded ${res.status}`);
  const parser = Readable.fromWeb(res.body).pipe(parse({ from_line: 2, columns: true, bom: true, relax_quotes: true, relax_column_count: true }));
  const seen = new Set();
  for await (const row of parser) {
    if (row['Designation Type'] !== 'Ship') continue;
    const m = String(row['IMO number'] ?? '').match(/(\d{7})/);
    if (!m) continue;
    const [d, mo, y] = String(row['Date Designated'] ?? '').split('/');
    addListing(target, m[1], {
      ...pick('uk'),
      program: String(row['Regime Name'] ?? '').replace(/^The\s+/, '').replace(/\s*\(Sanctions\).*$/, ' sanctions regime'),
      date: y ? `${y}-${mo}-${d}` : null,
      name: row['Name 6'] || row['Name 1'] || '',
    });
    seen.add(m[1]);
  }
  return seen.size;
}

// ---- Canada -----------------------------------------------------------------------------
// The file at the ".xml" link is really an Excel workbook (a zip of XML files). Sheet 1 columns:
// A regulation, B entity or ship name, C ship type, G ship IMO number, K date of listing (Excel day number).
async function fetchCanada(target) {
  const res = await fetch(SOURCES.ca.url, { headers: UA });
  if (!res.ok) throw new Error(`Canada list responded ${res.status}`);
  const files = unzipSync(new Uint8Array(await res.arrayBuffer()), {
    filter: (f) => f.name === 'xl/sharedStrings.xml' || f.name === 'xl/worksheets/sheet1.xml',
  });
  const unescape = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
  // Shared strings: each <si> is one string, possibly split over several <t> runs.
  const strings = [...strFromU8(files['xl/sharedStrings.xml']).matchAll(/<si>([\s\S]*?)<\/si>/g)]
    .map((m) => unescape([...m[1].matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map((t) => t[1]).join('')));
  const seen = new Set();
  for (const rowMatch of strFromU8(files['xl/worksheets/sheet1.xml']).matchAll(/<row[^>]*>([\s\S]*?)<\/row>/g)) {
    const cells = {};
    for (const c of rowMatch[1].matchAll(/<c r="([A-Z]+)\d+"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const v = c[3]?.match(/<v>([\s\S]*?)<\/v>/)?.[1];
      if (v === undefined) continue;
      cells[c[1]] = /t="s"/.test(c[2]) ? strings[Number(v)] : unescape(v);
    }
    const m = String(cells.G ?? '').match(/(\d{7})/);
    if (!m) continue;
    const serial = Number(cells.K);
    addListing(target, m[1], {
      ...pick('ca'),
      program: String(cells.A ?? '').split('/')[0].trim() + ' regulations',
      date: serial > 20000 ? new Date(Date.UTC(1899, 11, 30) + serial * 864e5).toISOString().slice(0, 10) : null,
      name: String(cells.B ?? '').split('/')[0].trim(),
    });
    seen.add(m[1]);
  }
  return seen.size;
}

// ---- GUR shadow-fleet tracker -----------------------------------------------------------
// Not an official sanctions list. We show it as "per Ukraine's shadow-fleet tracker (GUR)".
// It also records whether the EU, Switzerland and Ukraine sanction each tanker, which gives
// partial coverage of lists we do not fetch directly.
async function fetchGur(target) {
  // hyparquet is an ES module, so it is loaded with import() instead of require().
  const { asyncBufferFromUrl, parquetReadObjects } = await import('hyparquet');
  const { compressors } = await import('hyparquet-compressors'); // the file is ZSTD-compressed
  const file = await asyncBufferFromUrl({ url: SOURCES.gur.url });
  const rows = await parquetReadObjects({
    file, compressors,
    columns: ['imo', 'name', 'shadow_fleet', 'sanctioned_eu', 'sanctioned_us', 'sanctioned_uk', 'sanctioned_ua', 'sanctioned_ch', 'sanctioned_ca'],
  });
  let count = 0;
  for (const r of rows) {
    const imo = String(r.imo ?? '').replace(/\D/g, '');
    if (!isValidImo(imo)) continue;
    const ship = (target[imo] ||= { name: r.name, by: [] });
    ship.gur = {
      shadow_fleet: r.shadow_fleet === true,
      says_sanctioned_by: [['EU', r.sanctioned_eu], ['US', r.sanctioned_us], ['UK', r.sanctioned_uk], ['Ukraine', r.sanctioned_ua], ['Switzerland', r.sanctioned_ch], ['Canada', r.sanctioned_ca]]
        .filter(([, yes]) => yes === true).map(([who]) => who),
    };
    count++;
  }
  return count;
}

const pick = (key) => ({ country: SOURCES[key].country, code: SOURCES[key].code, list: SOURCES[key].list });

// ---- refresh + snapshot -----------------------------------------------------------------
/** Fetch every source. A source that fails keeps its previous data and is reported as not ok. */
async function refreshSanctions({ log = console.log } = {}) {
  const fetchers = { us: fetchUS, uk: fetchUK, ca: fetchCanada, gur: fetchGur };
  const results = await Promise.all(Object.entries(fetchers).map(async ([key, fn]) => {
    const part = {};
    try {
      const count = await fn(part);
      return { key, part, state: { ok: true, count, fetched_at: new Date().toISOString(), error: null } };
    } catch (err) {
      return { key, part: null, state: { ...(status[key] ?? { count: 0, fetched_at: null }), ok: false, error: String(err.message || err) } };
    }
  }));

  // Rebuild the merged map: fresh data where the fetch worked, previous data where it failed.
  const merged = {};
  for (const { key, part, state } of results) {
    const source = part ?? onlySource(ships, key);
    for (const [imo, s] of Object.entries(source)) {
      const ship = (merged[imo] ||= { name: s.name, by: [] });
      ship.by.push(...s.by);
      if (s.gur) ship.gur = s.gur;
    }
    status[key] = state;
    log(`[sanctions] ${key}: ${state.ok ? state.count + ' ships' : 'FAILED - ' + state.error}`);
  }
  ships = merged;
  updatedAt = new Date().toISOString();
  fs.writeFileSync(SNAPSHOT, JSON.stringify({ updated_at: updatedAt, status, ships }));
  return status;
}

// Previous entries that came from one source (used when that source fails on refresh).
function onlySource(all, key) {
  const out = {};
  for (const [imo, s] of Object.entries(all)) {
    if (key === 'gur') { if (s.gur) out[imo] = { name: s.name, by: [], gur: s.gur }; continue; }
    const by = s.by.filter((b) => b.code === SOURCES[key].code);
    if (by.length) out[imo] = { name: s.name, by };
  }
  return out;
}

/** Load the saved snapshot (if any) so lookups work the moment the server starts. */
function loadSanctionsSnapshot() {
  if (!fs.existsSync(SNAPSHOT)) return false;
  const snap = JSON.parse(fs.readFileSync(SNAPSHOT, 'utf8'));
  ships = snap.ships; status = snap.status; updatedAt = snap.updated_at;
  return true;
}

/** Everything we know about one IMO number, in the shape /api/sanctions returns. */
function sanctionsFor(imo) {
  const s = ships[imo];
  const loaded = Object.keys(status).length > 0;
  return {
    imo,
    available: loaded,
    sanctioned: loaded ? Boolean(s && s.by.length) : null,
    by: s ? s.by : [],
    listed_name: s?.name ?? null,
    // null = the GUR tracker has no entry for this ship (it only covers tankers)
    shadow_fleet: s?.gur ? s.gur.shadow_fleet : null,
    gur: s?.gur ?? null,
    sources: Object.entries(SOURCES).map(([key, src]) => ({
      key, country: src.country, list: src.list, url: src.url,
      ok: status[key]?.ok ?? false, ships: status[key]?.count ?? 0, as_of: status[key]?.fetched_at ?? null,
    })),
    updated_at: updatedAt,
    coverage_note: 'Official lists checked: United States (OFAC), United Kingdom, Canada. EU, Swiss and Ukrainian sanctions are shown only where Ukraine\'s GUR shadow-fleet tracker (tankers only) reports them. Japan, Australia, New Zealand and UN lists are not yet included.',
  };
}

const sanctionsStatus = () => ({ updated_at: updatedAt, ships: Object.keys(ships).length, sources: status });

module.exports = { SOURCES, refreshSanctions, loadSanctionsSnapshot, sanctionsFor, sanctionsStatus };
