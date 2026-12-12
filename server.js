// Left Aboard API: India's restricted/blacklisted ships + ILO/IMO abandonment cases.
// Start: npm start   (then open http://localhost:3001/api/check?imo=9417490)
const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');
const { cleanImo, isValidImo } = require('./lib/imo');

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

const meta = (d) => ({ source: d.source, source_url: d.source_url, is_sample: !!d.is_sample });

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
app.use(cors());

app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    india: { ...meta(india), ships: india.ships.length },
    abandonments: { ...meta(ilo), cases: ilo.cases.length },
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
    india: { found: !!ship, list: ship?.list || null, name: ship?.name || null, ...meta(india) },
    abandonments: { count: cases.length, latest: cases[0] || null, cases, ...meta(ilo) },
  });
});

const PORT = process.env.PORT || 3001;
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Left Aboard API on http://localhost:${PORT}`);
    if (india.is_sample) console.warn('India data: SAMPLE. Run scripts/parse-india-pdf.js on the real order.');
    if (ilo.is_sample) console.warn('ILO data: SAMPLE. Run scripts/import-ilo-csv.js on your snapshot.');
  });
}

module.exports = { app, loadData, indiaVerdict };
