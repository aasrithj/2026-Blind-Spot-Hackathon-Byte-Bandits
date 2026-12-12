// Looks up coordinates for the ports named in the India list and the ILO snapshot, so that
// abandoned ships with no live position can still be placed on the globe at the port where
// the abandonment was reported.   npm run geocode:ports
// Uses OpenStreetMap's Nominatim (data © OpenStreetMap contributors, ODbL). One request per
// second, as their usage policy asks. Results are cached in data/ports.json, so re-runs only
// look up new ports.
const fs = require('fs');
const path = require('path');

const readData = (real, sample) => {
  const dir = path.join(__dirname, '..', 'data');
  return JSON.parse(fs.readFileSync(path.join(dir, fs.existsSync(path.join(dir, real)) ? real : sample), 'utf8'));
};
const india = readData('india.json', 'sample-india.json');
const ilo = readData('ilo.json', 'sample-ilo.json');

const FILE = 'data/ports.json';
const out = fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, 'utf8')) : { source: 'OpenStreetMap Nominatim (© OpenStreetMap contributors, ODbL)', ports: {} };
const names = new Set();
for (const s of india.ships) if (s.port && s.port !== 'NA') names.add(s.port);
for (const c of ilo.cases) if (!ilo.is_sample && c.port) names.add(c.port);

// "En-route to Port Tewfik, Egypt" -> "Port Tewfik, Egypt"; "Sharjah anchorage, UAE" -> "Sharjah, UAE"
const tidy = (p) => p.replace(/^en-?route to\s+/i, '').replace(/\b(outer |inner )?anchorage\b/gi, '').replace(/\(Islamic Republic o[ft]\)/gi, '')
  .replace(/Türk[iı]ye/gi, 'Turkey').replace(/\s+,/g, ',').replace(/\s+/g, ' ').trim();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ask = async (q) => {
  const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(q)}`, { headers: { 'User-Agent': 'left-aboard-student-project/1.0' } });
  if (!res.ok) return null;
  const hit = (await res.json())[0];
  return hit ? [Math.round(hit.lat * 100) / 100, Math.round(hit.lon * 100) / 100] : null;
};

async function main() {
  let looked = 0, missed = [];
  for (const name of names) {
    if (name in out.ports) continue;
    const q = tidy(name);
    let hit = await ask(q); await sleep(1100);
    // Fall back to just the country (last part) so the ship at least lands in the right waters.
    if (!hit && q.includes(',')) { hit = await ask(q.split(',').pop().trim()); await sleep(1100); if (hit) hit.push('country'); }
    out.ports[name] = hit;
    if (!hit) missed.push(name);
    if (++looked % 20 === 0) { fs.writeFileSync(FILE, JSON.stringify(out, null, 1)); console.log('looked up', looked); }
  }
  out.built_at = new Date().toISOString().slice(0, 10);
  fs.writeFileSync(FILE, JSON.stringify(out, null, 1));
  console.log('Done.', Object.keys(out.ports).length, 'ports. Not found:', missed);
}

main();
