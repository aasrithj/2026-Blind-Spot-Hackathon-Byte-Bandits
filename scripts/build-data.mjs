// Builds the data files the app ships with.
//   node scripts/build-data.mjs            use the copies already in data/raw
//   node scripts/build-data.mjs --refresh  re-download the sanctions list first
// Outputs: www/data/india.json, www/data/s0.json … s9.json, www/data/meta.json
import fs from 'node:fs';

const SANCTIONS_URL = 'https://data.opensanctions.org/datasets/latest/maritime/maritime.csv';
const RAW = 'data/raw/maritime.csv';
const OUT = 'www/data';

const imoValid = s => /^\d{7}$/.test(s) &&
  [...s].slice(0, 6).reduce((a, d, i) => a + Number(d) * (7 - i), 0) % 10 === Number(s[6]);

function parseCsv(text) {
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) {
      if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; }
      else cell += ch;
    } else if (ch === '"') q = true;
    else if (ch === ',') { row.push(cell); cell = ''; }
    else if (ch === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else if (ch !== '\r') cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const head = rows.shift();
  return rows.map(r => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ''])));
}

if (process.argv.includes('--refresh') || !fs.existsSync(RAW)) {
  console.log('Downloading', SANCTIONS_URL);
  const res = await fetch(SANCTIONS_URL);
  if (!res.ok) throw new Error('Sanctions download failed: ' + res.status);
  fs.mkdirSync('data/raw', { recursive: true });
  fs.writeFileSync(RAW, await res.text());
}
fs.mkdirSync(OUT, { recursive: true });

// 1. India: DGS Order No. 08 of 2026
const dgs = JSON.parse(fs.readFileSync('data/dgs-vessels.json', 'utf8'));
if (dgs.some(r => !r.checksumOk)) throw new Error('DGS list has an IMO number that fails its check digit');
const india = {};
for (const r of dgs) india[r.imo] = { n: r.name, l: r.list, f: r.flag, p: r.port, d: r.date, dn: r.dateNote || undefined };
fs.writeFileSync(`${OUT}/india.json`, JSON.stringify(india));

// 2. Sanctions, shadow fleet and port detentions (OpenSanctions maritime export)
const rows = parseCsv(fs.readFileSync(RAW, 'utf8'));
const ships = {}; let skipped = 0;
for (const r of rows) {
  if (r.type !== 'VESSEL') continue;
  const imo = r.imo.replace(/^IMO/i, '').trim();
  if (!imoValid(imo)) { skipped++; continue; }
  const s = ships[imo] ||= { n: r.caption, f: r.flag || r.countries.split(';')[0] || '', r: new Set(), d: new Set(), u: r.url };
  r.risk.split(';').filter(Boolean).forEach(x => s.r.add(x));
  r.datasets.split(';').filter(Boolean).forEach(x => s.d.add(x));
  // prefer the entry that carries a sanction as the link people land on
  if (/sanction|shadow/.test(r.risk)) { s.u = r.url; s.n = r.caption; }
}
const shards = Array.from({ length: 10 }, () => ({}));
for (const [imo, s] of Object.entries(ships)) {
  shards[Number(imo[6])][imo] = { n: s.n, f: s.f, r: [...s.r], d: [...s.d], u: s.u.replace('https://www.opensanctions.org/entities/', '') };
}
shards.forEach((s, i) => fs.writeFileSync(`${OUT}/s${i}.json`, JSON.stringify(s)));

const count = t => Object.values(ships).filter(s => s.r.has(t)).length;
const meta = {
  built: new Date().toISOString().slice(0, 10),
  india: { order: 'DGS Order No. 08 of 2026', date: '2026-05-14', total: dgs.length,
    restricted: dgs.filter(r => r.list === 'restricted').length, blacklisted: dgs.filter(r => r.list === 'blacklisted').length },
  sanctions: { fetched: fs.statSync(RAW).mtime.toISOString().slice(0, 10), ships: Object.keys(ships).length,
    sanctioned: count('sanction'), shadow: count('mare.shadow'), detained: count('mare.detained') },
};
fs.writeFileSync(`${OUT}/meta.json`, JSON.stringify(meta));
console.log(meta, 'rows without a valid IMO skipped:', skipped);
