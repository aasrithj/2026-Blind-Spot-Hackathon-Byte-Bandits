// Turns the OCR output of DGS Order No. 08 of 2026 (Annexure I + II) into structured rows.
// Input:  data/raw/dgs-order-08-2026.ocr.json  (made by scripts/ocr-pdf.swift)
// Output: data/dgs-vessels.json
import fs from 'node:fs';

export function imoValid(s) {
  if (!/^\d{7}$/.test(s)) return false;
  const d = [...s].map(Number);
  return (d[0]*7 + d[1]*6 + d[2]*5 + d[3]*4 + d[4]*3 + d[5]*2) % 10 === d[6];
}
const median = a => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
const DATE = /(\d{2})\s*-\s*(\d{2})\s*-\s*(\d{4})/;

const cells = JSON.parse(fs.readFileSync('data/raw/dgs-order-08-2026.ocr.json', 'utf8'));
const rows = [];
let list = null;
for (let p = 4; p <= 16; p++) {
  const pc = cells.filter(c => c.p === p).map(c => ({ ...c, t: c.t.trim() }));
  if (pc.some(c => /Restricted vessels/i.test(c.t))) list = 'restricted';
  if (pc.some(c => /Blacklisted vessels/i.test(c.t))) list = 'blacklisted';
  const digits = c => c.t.replace(/[\s.,]/g, '');
  const imoCells = pc.filter(c => /^\d{7}$/.test(digits(c)));
  if (!imoCells.length) continue;
  const imoX = median(imoCells.map(c => c.x));
  const anchors = imoCells.filter(c => Math.abs(c.x - imoX) < 0.04).sort((a, b) => a.y - b.y);
  const dateCells = pc.filter(c => DATE.test(c.t) && c.x > imoX + 0.2);
  const dateX = median(dateCells.map(c => c.x));
  const mid = pc.filter(c => c.x > imoX + 0.05 && c.x < dateX - 0.04 && !anchors.includes(c));
  // split flag / port columns at the biggest gap in x
  const xs = [...new Set(mid.map(c => Math.round(c.x * 100) / 100))].sort((a, b) => a - b);
  let split = 0, gap = 0;
  for (let i = 1; i < xs.length; i++) if (xs[i] - xs[i - 1] > gap) { gap = xs[i] - xs[i - 1]; split = (xs[i] + xs[i - 1]) / 2; }
  const firstY = anchors[0].y - 0.008;
  const recs = anchors.map(a => ({ a, name: [], flag: [], port: [], date: [] }));
  const owner = c => { let r = null; for (const x of recs) if (x.a.y <= c.y + 0.008) r = x; return r; };
  for (const c of pc) {
    if (c.y < firstY || anchors.includes(c)) continue;
    const r = owner(c); if (!r) continue;
    if (c.x < imoX - 0.04) { if (!/^[\dlIO|.\s]{1,4}$/.test(c.t) || c.x > imoX - 0.14) r.name.push(c); }
    else if (c.x >= dateX - 0.04) r.date.push(c);
    else if (c.x < split) r.flag.push(c);
    else r.port.push(c);
  }
  const join = a => a.sort((x, y) => x.y - y.y || x.x - y.x).map(c => c.t).join(' ').replace(/\s+/g, ' ').trim();
  for (const r of recs) {
    const imo = digits(r.a);
    const draw = join(r.date);
    const dm = draw.match(DATE);
    // Some dates in the scan are partly hidden by a stamp (year's last digit) or were left as a spreadsheet serial number.
    let date = dm ? `${dm[3]}-${dm[2]}-${dm[1]}` : null, dateNote = null;
    if (!date && /^\d{5}$/.test(draw)) date = new Date(Date.UTC(1899, 11, 30) + Number(draw) * 864e5).toISOString().slice(0, 10);
    if (!date) { const pm = draw.match(/(\d{2})-(\d{2})-(20\d)/); if (pm) dateNote = `${pm[2]}/${pm[3]}?`; }
    rows.push({
      imo, list, name: join(r.name), flag: join(r.flag), port: join(r.port),
      date, dateNote,
      page: p, checksumOk: imoValid(imo), ocrConfidence: Math.round(r.a.c * 100) / 100,
    });
  }
}
fs.writeFileSync('data/dgs-vessels.json', JSON.stringify(rows, null, 1));
const bad = rows.filter(r => !r.checksumOk);
console.log('rows', rows.length, 'restricted', rows.filter(r => r.list === 'restricted').length,
  'blacklisted', rows.filter(r => r.list === 'blacklisted').length, 'checksum fails', bad.length);
console.log('no name', rows.filter(r => !r.name).length, 'no date', rows.filter(r => !r.date && !r.dateNote).length,
  'no flag', rows.filter(r => !r.flag).length, 'no port', rows.filter(r => !r.port).length);
for (const b of bad) console.log(' BAD', b.page, b.imo, b.name);
const seen = {}; for (const r of rows) (seen[r.imo] ||= []).push(r.name);
for (const [k, v] of Object.entries(seen)) if (v.length > 1) console.log(' DUP', k, v.join(' | '));
