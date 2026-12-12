// Writes the copies of our data that the pages use when there is no server:
// inside the Capacitor app, or on a static host such as GitHub Pages.
//   www/data/india.json        India's list (DGS Order 08/2026), with the flag-of-convenience answer per ship
//   www/data/summary.json      the few numbers the home page draws (so it does not download the whole list)
//   www/data/sanctions/N.json  sanctioned / shadow-fleet ships whose IMO number ends in N (ten small files,
//                              so the ship page downloads about 45 KB instead of 460 KB)
//   www/data/sanctions-meta.json  which lists were read, and when
//   www/data/still-ships.json  ships with a reported abandonment, placed at the reported port (for the globe)
//   www/vendor/globe.gl.min.js the globe library, copied from node_modules
// Run:  npm run build:data      (run it again after `npm run refresh:sanctions` or a new ILO import)
const fs = require('fs');
const path = require('path');
const { isFlagOfConvenience } = require('../lib/flags');
const { loadSanctionsSnapshot, sanctionsFor } = require('../lib/sanctions');
const { stillShips } = require('../lib/stillShips');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'www', 'data');
const read = (real, sample) => JSON.parse(fs.readFileSync(path.join(ROOT, 'data', fs.existsSync(path.join(ROOT, 'data', real)) ? real : sample), 'utf8'));
const write = (name, obj) => {
  fs.writeFileSync(path.join(OUT, name), JSON.stringify(obj));
  console.log(`${name}: ${(fs.statSync(path.join(OUT, name)).size / 1024).toFixed(0)} KB`);
};
fs.mkdirSync(OUT, { recursive: true });

// India's list. If a ship is on both lists keep the stricter one, as the server does.
const india = read('india.json', 'sample-india.json');
const byImo = new Map();
for (const s of india.ships) if (!byImo.has(s.imo) || s.list === 'blacklisted') byImo.set(s.imo, s);
write('india.json', {
  source: india.source, source_url: india.source_url, is_sample: !!india.is_sample, as_of: india.order_date || null,
  ships: [...byImo.values()].map((s) => ({
    imo: s.imo, name: s.name, list: s.list, flag: s.flag, foc: isFlagOfConvenience(s.flag),
    port: s.port, abandonment_date: s.abandonment_date, date_note: s.date_note,
  })),
});

// Home page numbers: the two counts, and how many listed ships had a crew abandoned in each year.
const listed = [...byImo.values()];
const perYear = {};
for (const s of listed) if (s.abandonment_date) perYear[s.abandonment_date.slice(0, 4)] = (perYear[s.abandonment_date.slice(0, 4)] || 0) + 1;
write('summary.json', {
  as_of: india.order_date || null, is_sample: !!india.is_sample,
  blacklisted: listed.filter((s) => s.list === 'blacklisted').length,
  restricted: listed.filter((s) => s.list === 'restricted').length,
  per_year: perYear, dates_unreadable: listed.filter((s) => !s.abandonment_date).length,
});

// Sanctions: ask the same function the API uses, so both always give the same answer.
loadSanctionsSnapshot();
const snapshot = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'sanctions-snapshot.json'), 'utf8'));
const shards = Array.from({ length: 10 }, () => ({}));
for (const imo of Object.keys(snapshot.ships)) {
  const s = sanctionsFor(imo);
  // Each listing stores only its country code; www/js/data.js adds the list's name back.
  const entry = { by: s.by.map((b) => ({ code: b.code, program: b.program, date: b.date, name: b.name })), listed_name: s.listed_name };
  if (s.gur) entry.gur = s.gur;
  shards[Number(imo.slice(-1))][imo] = entry;
}
fs.mkdirSync(path.join(OUT, 'sanctions'), { recursive: true });
shards.forEach((ships, digit) => write(`sanctions/${digit}.json`, ships));
write('sanctions-meta.json', { updated_at: snapshot.updated_at, status: snapshot.status, sources: sanctionsFor('0000000').sources });

// Abandoned ships for the globe (no live positions here: those need the server).
const ilo = read('ilo.json', 'sample-ilo.json');
const still = stillShips(india, ilo);
write('still-ships.json', {
  count: still.length,
  list_source: { source: (ilo.is_sample ? india : ilo).source, is_sample: !!(ilo.is_sample ? india : ilo).is_sample },
  // Only the fields the globe uses
  ships: still.map((s) => ({ imo: s.imo, name: s.name, port: s.port, date: s.date, status: s.status, lat: s.lat, lon: s.lon, position_source: s.position_source })),
});

fs.mkdirSync(path.join(ROOT, 'www', 'vendor'), { recursive: true });
fs.copyFileSync(path.join(ROOT, 'node_modules', 'globe.gl', 'dist', 'globe.gl.min.js'), path.join(ROOT, 'www', 'vendor', 'globe.gl.min.js'));
console.log('vendor/globe.gl.min.js copied');
