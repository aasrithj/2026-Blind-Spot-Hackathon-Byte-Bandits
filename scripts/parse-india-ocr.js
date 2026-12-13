// Turns DGS Order No. 08 of 2026 (Annexure-I restricted, Annexure-II blacklisted) into data/india.json.
// This is the OCR route. scripts/parse-india-pdf.js is the text-layer route; on the real order its
// text layer is too garbled (it is a scan), which is why this script exists.
//
// The official PDF is a scan. Its built-in text layer misreads many digits, so we OCR it again
// with macOS's built-in text recognition (Vision), which gives each piece of text with its x/y position:
//
//   The saved result is data/raw/dgs-order-08-2026.ocr.json; this script only needs that file.
//   npm run parse:india:ocr
//
// This script rebuilds the table rows from those positions. Every row is anchored on its
// 7-digit IMO number; the other cells on the same line (or wrapped onto the lines below) are
// attached to it. IMO numbers that fail the check digit are kept and flagged, never dropped.
const fs = require('fs');
const { isValidImo } = require('../lib/imo');

const OCR_FILE = 'data/raw/dgs-order-08-2026.ocr.json';
const OUT_FILE = 'data/india.json';
const DATE = /(\d{2})\s*-\s*(\d{2})\s*-\s*(\d{4})/;
const median = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];

const cells = JSON.parse(fs.readFileSync(OCR_FILE, 'utf8'));
const lastPage = Math.max(...cells.map((c) => c.p));
const ships = [];
let list = null; // which annexure we are inside

for (let page = 1; page <= lastPage; page++) {
  const pc = cells.filter((c) => c.p === page).map((c) => ({ ...c, t: c.t.trim() }));
  // Headings: only the bracketed titles count, so sentences that mention "Annexure-I" are ignored.
  if (pc.some((c) => /^\(?Restricted vessels\)?$/i.test(c.t))) list = 'restricted';
  if (pc.some((c) => /^\(?Blacklisted vessels\)?$/i.test(c.t))) list = 'blacklisted';
  if (!list) continue;

  const digits = (c) => c.t.replace(/[\s.,]/g, '');
  const imoCells = pc.filter((c) => /^\d{7}$/.test(digits(c)));
  if (!imoCells.length) continue;

  // Column positions on this page (pages are scanned at slightly different offsets).
  const imoX = median(imoCells.map((c) => c.x));
  const anchors = imoCells.filter((c) => Math.abs(c.x - imoX) < 0.04).sort((a, b) => a.y - b.y);
  const dateX = median(pc.filter((c) => DATE.test(c.t) && c.x > imoX + 0.2).map((c) => c.x));
  // Flag and Port sit between IMO and Date. Split them at the widest horizontal gap.
  const middle = pc.filter((c) => c.x > imoX + 0.05 && c.x < dateX - 0.04 && !anchors.includes(c));
  const xs = [...new Set(middle.map((c) => Math.round(c.x * 100) / 100))].sort((a, b) => a - b);
  let split = 0, gap = 0;
  for (let i = 1; i < xs.length; i++) {
    if (xs[i] - xs[i - 1] > gap) { gap = xs[i] - xs[i - 1]; split = (xs[i] + xs[i - 1]) / 2; }
  }

  const rows = anchors.map((a) => ({ a, name: [], flag: [], port: [], date: [] }));
  // A cell belongs to the last row whose IMO number is at or above it (wrapped cells hang below).
  const owner = (c) => { let r = null; for (const x of rows) if (x.a.y <= c.y + 0.008) r = x; return r; };
  for (const c of pc) {
    if (c.y < anchors[0].y - 0.008 || anchors.includes(c)) continue;
    const r = owner(c);
    if (!r) continue;
    const isSerialNumber = /^[\dlIO|.\s]{1,4}$/.test(c.t) && c.x < imoX - 0.14;
    if (c.x < imoX - 0.04) { if (!isSerialNumber) r.name.push(c); }
    else if (c.x >= dateX - 0.04) r.date.push(c);
    else if (c.x < split) r.flag.push(c);
    else r.port.push(c);
  }

  const join = (a) => a.sort((x, y) => x.y - y.y || x.x - y.x).map((c) => c.t).join(' ').replace(/\s+/g, ' ').trim();
  for (const r of rows) {
    const imo = digits(r.a);
    const raw = join(r.date);
    const m = raw.match(DATE);
    let date = m ? `${m[3]}-${m[2]}-${m[1]}` : null;
    let dateNote = null;
    // One date was left as a spreadsheet serial number (days since 1899-12-30).
    if (!date && /^\d{5}$/.test(raw)) date = new Date(Date.UTC(1899, 11, 30) + Number(raw) * 864e5).toISOString().slice(0, 10);
    // In some rows a stamp hides the last digit of the year. Keep what is readable and say so.
    if (!date) { const p = raw.match(/(\d{2})-(\d{2})-(20\d)/); if (p) dateNote = `${p[2]}/${p[3]}? (last digit of the year is unreadable in the official scan)`; }
    // In three rows the order itself has a ship type ("Products Tanker") in the Port column. Keep it, but not as a port.
    let port = join(r.port), vesselType = null;
    if (/\b(tanker|tug|carrier)\b/i.test(port)) { vesselType = port; port = 'NA'; }
    ships.push({
      imo, name: join(r.name), list,
      flag: join(r.flag), port, vessel_type: vesselType,
      abandonment_date: date, date_note: dateNote,
      imo_check_digit_ok: isValidImo(imo), page,
    });
  }
}

const out = {
  source: 'India Directorate General of Shipping, Order No. 08 of 2026 (14 May 2026)',
  source_url: 'https://dgma.gov.in/download/1778822327_6a06acb7b7756_dgs-order-no08-of-2026.pdf',
  order_date: '2026-05-14',
  extracted_at: new Date().toISOString(),
  extraction: 'OCR of the scanned PDF (macOS Vision), table rows rebuilt from text positions',
  is_sample: false,
  counts: { restricted: ships.filter((s) => s.list === 'restricted').length, blacklisted: ships.filter((s) => s.list === 'blacklisted').length },
  ships,
};
fs.writeFileSync(OUT_FILE, JSON.stringify(out, null, 1));
console.log(`Saved ${ships.length} ships to ${OUT_FILE}`, out.counts, '(India reported 366 in total)');
console.log('Check-digit failures:', ships.filter((s) => !s.imo_check_digit_ok).map((s) => s.imo));
