// Writes the copies of our data that the pages use when there is no server:
// inside the Capacitor app, or on a static host such as GitHub Pages.
//   www/data/india.json        India's list (DGS Order 08/2026), with the flag-of-convenience answer per ship
//   www/data/sanctions.json    one entry per sanctioned / shadow-fleet ship, from data/sanctions-snapshot.json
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

// Sanctions: ask the same function the API uses, so both always give the same answer.
loadSanctionsSnapshot();
const snapshot = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'sanctions-snapshot.json'), 'utf8'));
const ships = {};
for (const imo of Object.keys(snapshot.ships)) {
  const s = sanctionsFor(imo);
  // Kept small for phones: each listing stores only its country code; www/js/data.js adds the list's name back.
  ships[imo] = { by: s.by.map((b) => ({ code: b.code, program: b.program, date: b.date, name: b.name })), listed_name: s.listed_name };
  if (s.gur) ships[imo].gur = s.gur;
}
write('sanctions.json', { updated_at: snapshot.updated_at, status: snapshot.status, sources: sanctionsFor('0000000').sources, ships });

// Abandoned ships for the globe (no live positions here: those need the server).
const ilo = read('ilo.json', 'sample-ilo.json');
const still = stillShips(india, ilo);
write('still-ships.json', {
  count: still.length,
  list_source: { source: (ilo.is_sample ? india : ilo).source, is_sample: !!(ilo.is_sample ? india : ilo).is_sample },
  ships: still,
});

fs.mkdirSync(path.join(ROOT, 'www', 'vendor'), { recursive: true });
fs.copyFileSync(path.join(ROOT, 'node_modules', 'globe.gl', 'dist', 'globe.gl.min.js'), path.join(ROOT, 'www', 'vendor', 'globe.gl.min.js'));
console.log('vendor/globe.gl.min.js copied');
