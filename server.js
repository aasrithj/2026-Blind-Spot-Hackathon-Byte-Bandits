// Left Aboard: API + website in one Express server.
//   India's restricted/blacklisted ships + ILO/IMO abandonment cases (our two own APIs),
//   sanctions (US, UK, Canada, GUR tracker), flag of convenience, and live ship positions.
// Start: npm start   (then open http://localhost:3001  or  /api/check?imo=9417490)
// Privacy: there is no request logging, no accounts and no database. Lookups are not stored.
const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');
const compression = require('compression');
const { cleanImo, isValidImo } = require('./lib/imo');
const { isFlagOfConvenience, flagFromMmsi, flagSources } = require('./lib/flags');
const { refreshSanctions, loadSanctionsSnapshot, sanctionsFor, sanctionsStatus } = require('./lib/sanctions');
const { startAis, liveSnapshot, positionFor, aisStatus } = require('./lib/ais');
const { stillShips } = require('./lib/stillShips');

// Read AISSTREAM_API_KEY (and PORT) from a local .env file if there is one. The file is in .gitignore.
try { process.loadEnvFile(path.join(__dirname, '.env')); } catch { /* no .env file: fine */ }

const DATA = path.join(__dirname, 'data');

function load(real, sample) {
  const file = fs.existsSync(path.join(DATA, real)) ? real : sample;
  return JSON.parse(fs.readFileSync(path.join(DATA, file), 'utf8'));
}

let india, ilo, indiaByImo, iloByImo;
function loadData() {
  india = load('india.json', 'sample-india.json');
  ilo = load('ilo.json', 'sample-ilo.json');
  indiaByImo = new Map();
  for (const s of india.ships) {
    // If a ship is on both lists, keep the stricter one
    const prev = indiaByImo.get(s.imo);
    if (!prev || s.list === 'blacklisted') indiaByImo.set(s.imo, s);
  }
  iloByImo = new Map();
  for (const c of ilo.cases) {
    if (!iloByImo.has(c.imo)) iloByImo.set(c.imo, []);
    iloByImo.get(c.imo).push(c);
  }
  for (const list of iloByImo.values()) list.sort((a, b) => String(b.date).localeCompare(String(a.date)));
}
loadData();

const meta = (d) => ({
  source: d.source, source_url: d.source_url, is_sample: !!d.is_sample,
  as_of: d.order_date || d.snapshot_at || null, // the date the data describes (order date / snapshot date)
});

// Reads ?imo= and stops the request with a clear error if it's not usable
function readImo(req, res) {
  const imo = cleanImo(req.query.imo);
  if (!imo) {
    res.status(400).json({ error: 'Give a 7-digit IMO number, e.g. ?imo=9417490' });
    return null;
  }
  return imo;
}

// India's rules (DGS Order 08/2026): ships in Annexure-I are restricted,
// Annexure-II are blacklisted; a ship in the ILO/IMO database must not get
// Indian crew, and one appearing there more than once counts as blacklisted.
function indiaVerdict(imo) {
  const listed = indiaByImo.get(imo);
  const cases = iloByImo.get(imo) || [];
  if (listed?.list === 'blacklisted') return { level: 'blacklisted', reason: 'On India\'s blacklist (Annexure-II).' };
  if (cases.length > 1) return { level: 'blacklisted', reason: `Appears ${cases.length} times in the ILO/IMO abandonment database; under India's rules a ship listed more than once counts as blacklisted.` };
  if (listed?.list === 'restricted') return { level: 'restricted', reason: 'On India\'s restricted list (Annexure-I).' };
  if (cases.length === 1) return { level: 'restricted', reason: 'Appears in the ILO/IMO abandonment database; India bars hiring Indian crew for such ships.' };
  return { level: 'not_listed', reason: 'Not found on India\'s lists or in this ILO/IMO snapshot. This is not proof the ship is safe.' };
}

const app = express();
app.use(compression());   // gzip: JSON and scripts shrink to about a fifth, which matters on mobile data
app.use(cors());

app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    india: { ...meta(india), ships: india.ships.length },
    abandonments: { ...meta(ilo), cases: ilo.cases.length },
    sanctions: sanctionsStatus(),
    positions: aisStatus(),
  });
});

// India: one ship
app.get('/api/india', (req, res) => {
  const imo = readImo(req, res); if (!imo) return;
  const ship = indiaByImo.get(imo) || null;
  res.json({ imo, found: !!ship, list: ship?.list || null, ship, ...meta(india) });
});

// India: whole list (?list=restricted or ?list=blacklisted)
app.get('/api/india/list', (req, res) => {
  const { list } = req.query;
  const ships = list ? india.ships.filter((s) => s.list === list) : india.ships;
  res.json({ count: ships.length, ships, ...meta(india) });
});

// ILO: all cases for one ship
app.get('/api/abandonments', (req, res) => {
  const imo = readImo(req, res); if (!imo) return;
  const cases = iloByImo.get(imo) || [];
  res.json({ imo, count: cases.length, cases, ...meta(ilo) });
});

// ILO: browse/filter (?flag=Panama&status=unresolved&nationality=indian&limit=50)
app.get('/api/abandonments/list', (req, res) => {
  const has = (v, q) => !q || String(v || '').toLowerCase().includes(String(q).toLowerCase());
  const limit = Math.min(parseInt(req.query.limit, 10) || 100, 1000);
  const filtered = ilo.cases.filter((c) =>
    has(c.flag, req.query.flag) && has(c.status, req.query.status) && has(c.nationality, req.query.nationality));
  res.json({ count: filtered.length, cases: filtered.slice(0, limit), ...meta(ilo) });
});

// Everything the risk card needs, in one call
app.get('/api/check', (req, res) => {
  const imo = readImo(req, res); if (!imo) return;
  const ship = indiaByImo.get(imo) || null;
  const cases = iloByImo.get(imo) || [];
  res.json({
    imo,
    imo_check_digit_ok: isValidImo(imo),
    verdict: indiaVerdict(imo),
    name: ship?.name || cases[0]?.ship_name || sanctionsFor(imo).listed_name || positionFor(imo).name || null,
    india: {
      found: !!ship, list: ship?.list || null, name: ship?.name || null,
      annexure: ship ? (ship.list === 'blacklisted' ? 'II' : 'I') : null,
      // Port and date of the last case known to India's regulator (from the order's table)
      port: ship?.port || null, abandonment_date: ship?.abandonment_date || null, date_note: ship?.date_note || null,
      imo_check_digit_ok: ship ? ship.imo_check_digit_ok !== false : null,
      ...meta(india),
    },
    abandonments: { count: cases.length, latest: cases[0] || null, cases, ...meta(ilo) },
    sanctions: sanctionsFor(imo),
    flag: flagBlock(imo, ship, cases),
    position: positionFor(imo),
  });
});

// Flag for the risk card. Two possible sources, shown separately because they can disagree
// (a ship that changes flag after an abandonment is itself worth noticing):
//   listed    = the flag written in India's order or the latest ILO case ("flag at abandonment")
//   broadcast = the flag implied by the ship's MMSI radio identity, if we have heard it on AIS
function flagBlock(imo, ship, cases) {
  const listedName = [cases[0]?.flag, ship?.flag].find((f) => f && !/^(na|n\/a)$/i.test(f)) || null;
  const pos = positionFor(imo);
  const broadcast = pos.found ? flagFromMmsi(pos.mmsi) : null;
  return {
    listed: listedName ? { country: listedName, is_flag_of_convenience: isFlagOfConvenience(listedName), from: cases[0]?.flag ? 'ILO/IMO case record' : 'India DGS Order 08/2026' } : null,
    broadcast: broadcast && broadcast.country ? { ...broadcast, from: 'MMSI heard on AIS (may be wrong or out of date)' } : null,
    sources: flagSources,
  };
}

// Sanctions for one ship: US (OFAC), UK, Canada + Ukraine's GUR shadow-fleet tracker
app.get('/api/sanctions', (req, res) => {
  const imo = readImo(req, res); if (!imo) return;
  res.json(sanctionsFor(imo));
});

// Flag country from an MMSI (first 3 digits = ITU "MID"), and whether ITF lists it as a flag of convenience
app.get('/api/flag', (req, res) => {
  const flag = flagFromMmsi(req.query.mmsi);
  if (!flag) return res.status(400).json({ error: 'Give a 9-digit MMSI, e.g. ?mmsi=352001234' });
  res.json({ ...flag, sources: flagSources });
});

// Last known position of one ship (from the aisstream.io cache or the recorded fallback)
app.get('/api/position', (req, res) => {
  const imo = readImo(req, res); if (!imo) return;
  res.json(positionFor(imo));
});

// Snapshot of ship positions for the globe (at most 8,000 points). The browser polls this.
app.get('/api/live', (req, res) => {
  const limit = Math.min(parseInt(req.query.limit, 10) || 8000, 8000);
  res.set('Cache-Control', 'public, max-age=5').json(liveSnapshot(limit));
});

// Abandoned ships for the globe, unresolved first. Rebuilt at most once a minute.
let stillCache = { at: 0, body: null };
app.get('/api/still-ships', (req, res) => {
  if (Date.now() - stillCache.at > 60000) {
    const ships = stillShips(india, ilo);
    stillCache = { at: Date.now(), body: {
      count: ships.length,
      list_source: ilo.is_sample ? meta(india) : meta(ilo),
      note: 'Ships are placed at their live AIS position when we have one (position_source "ais"), otherwise at the port where the abandonment was reported (position_source "port"). A ship shown at a port may have left since. days_since_reported counts from the reported abandonment date; it does not mean the case is still open unless status says "unresolved".',
      ships,
    } };
  }
  res.json(stillCache.body);
});

// ---- Website -------------------------------------------------------------------------
// The front end is plain HTML/CSS/JS in www/. The lookup pages do not load the globe library.
const WWW = path.join(__dirname, 'www');
// Pages use plain file links (ship.html?imo=...), so the same www/ folder also runs with no server:
// inside the Capacitor app and on static hosts. There the pages read www/data/ instead of this API.
// Browsers may keep pictures, the globe library and the data copies for a day, and re-check pages,
// styles and scripts each visit (a re-check of an unchanged file costs a few hundred bytes).
app.use(express.static(WWW, {
  extensions: ['html'],
  setHeaders(res, file) {
    res.set('Cache-Control', /[\\/](img|vendor|data)[\\/]/.test(file) ? 'public, max-age=86400' : 'no-cache');
  },
}));

// Short shareable addresses: /ship/9417490 opens the ship page. (/watch/ is an old address, kept working.)
const toShipPage = (req, res) => res.redirect(`/ship.html?imo=${cleanImo(req.params.imo) || ''}`);
app.get('/ship/:imo', toShipPage);
app.get('/watch/:imo', toShipPage);

const PORT = process.env.PORT || 3001;
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Left Aboard API on http://localhost:${PORT}`);
    if (india.is_sample) console.warn('India data: SAMPLE. Run scripts/parse-india-pdf.js on the real order.');
    if (ilo.is_sample) console.warn('ILO data: SAMPLE. Run scripts/import-ilo-csv.js on your snapshot.');
  });
  // Sanctions: answer from the saved snapshot straight away, then refresh now and every 6 hours.
  loadSanctionsSnapshot();
  const refresh = () => refreshSanctions().catch((e) => console.warn('[sanctions] refresh failed:', e.message));
  refresh();
  setInterval(refresh, 6 * 60 * 60 * 1000).unref();
  // Live ship positions (needs AISSTREAM_API_KEY; falls back to data/recorded-ais.json).
  startAis();
}

module.exports = { app, loadData, indiaVerdict };
