// Usage: node scripts/import-ilo-csv.js path/to/ilo-cases.csv
// Turns a CSV of ILO/IMO abandonment cases into data/ilo.json.
// Column names are matched loosely, so a CSV copied from the ILO site,
// made with scripts/ilo-console-scraper.js, or typed by hand all work.
const fs = require('fs');
const path = require('path');
const { parse } = require('csv-parse/sync');
const { cleanImo, isValidImo } = require('../lib/imo');

const FIELDS = {
  imo: [/imo/],
  ship_name: [/ship.?name/, /vessel.?name/, /^ship$/, /^vessel$/, /name/],
  flag: [/flag/],
  port: [/port/, /place/, /location/],
  date: [/date/, /reported/, /notified/],
  seafarers: [/number.*seafarer/, /seafarers/, /crew.?size/, /no\.? of/],
  nationality: [/nationalit/],
  status: [/status/],
  // Optional extras (present in CSVs made by scripts/ilo-console-scraper.js)
  case_id: [/case.?id/, /abandonment.?id/],
  vessel_type: [/vessel.?type/, /ship.?type/],
  notified: [/notified/],
  reported_by: [/reported.?by/],
};

function mapHeaders(headers) {
  const map = {};
  const used = new Set();
  for (const [field, patterns] of Object.entries(FIELDS)) {
    for (const re of patterns) {
      const h = headers.find((x) => !used.has(x) && re.test(x.toLowerCase()));
      if (h) { map[field] = h; used.add(h); break; }
    }
  }
  return map;
}

function main() {
  const file = process.argv[2];
  if (!file) {
    console.error('Usage: node scripts/import-ilo-csv.js <path-to-csv>');
    process.exit(1);
  }
  const rows = parse(fs.readFileSync(file), { columns: true, skip_empty_lines: true, trim: true, bom: true });
  if (!rows.length) { console.error('CSV has no rows.'); process.exit(1); }

  const map = mapHeaders(Object.keys(rows[0]));
  if (!map.imo) { console.error('Could not find an IMO column. Headers found:', Object.keys(rows[0])); process.exit(1); }
  console.log('Column mapping:', map);

  const cases = [];
  let skipped = 0;
  for (const r of rows) {
    const imo = cleanImo(r[map.imo]);
    if (!imo) { skipped++; continue; }
    const n = map.seafarers ? parseInt(String(r[map.seafarers]).replace(/\D/g, ''), 10) : NaN;
    cases.push({
      imo,
      ship_name: map.ship_name ? r[map.ship_name] || null : null,
      flag: map.flag ? r[map.flag] || null : null,
      port: map.port ? r[map.port] || null : null,
      date: map.date ? r[map.date] || null : null,
      seafarers: Number.isFinite(n) ? n : null,
      nationality: map.nationality ? r[map.nationality] || null : null,
      status: map.status ? r[map.status] || null : null,
      case_id: map.case_id ? r[map.case_id] || null : null,
      vessel_type: map.vessel_type ? r[map.vessel_type] || null : null,
      notified: map.notified ? r[map.notified] || null : null,
      reported_by: map.reported_by ? r[map.reported_by] || null : null,
      imo_check_digit_ok: isValidImo(imo),
    });
  }

  const out = {
    source: 'ILO/IMO Joint Database on Abandonment of Seafarers (snapshot)',
    source_url: 'https://wwwex.ilo.org/dyn/r/abandonment/seafarers/',
    snapshot_at: new Date().toISOString(),
    is_sample: false,
    note: 'Reports appear in the official database with a delay, so recent cases may be missing.',
    count: cases.length,
    cases,
  };
  fs.writeFileSync(path.join(__dirname, '..', 'data', 'ilo.json'), JSON.stringify(out, null, 2));
  console.log(`Saved ${cases.length} cases to data/ilo.json (${skipped} rows skipped: no valid 7-digit IMO).`);
}

main();
