// Usage: node scripts/parse-india-pdf.js path/to/dgs-order-no08-of-2026.pdf
// Writes data/india.json
const fs = require('fs');
const path = require('path');
const { pdfToText } = require('../lib/pdfText');
const { parseIndiaText } = require('../lib/parseIndia');

async function main() {
  const file = process.argv[2];
  if (!file) {
    console.error('Usage: node scripts/parse-india-pdf.js <path-to-pdf>');
    process.exit(1);
  }
  const text = await pdfToText(fs.readFileSync(file));
  if (process.argv.includes('--debug')) fs.writeFileSync(path.join(__dirname, '..', 'data', 'india-debug.txt'), text);
  const ships = parseIndiaText(text);

  const out = {
    source: 'India Directorate General of Shipping, Order No. 08 of 2026 (14 May 2026)',
    source_url: 'https://dgma.gov.in/download/1778822327_6a06acb7b7756_dgs-order-no08-of-2026.pdf',
    extracted_at: new Date().toISOString(),
    is_sample: false,
    counts: {
      restricted: ships.filter((s) => s.list === 'restricted').length,
      blacklisted: ships.filter((s) => s.list === 'blacklisted').length,
    },
    ships,
  };

  const dest = path.join(__dirname, '..', 'data', 'india.json');
  fs.writeFileSync(dest, JSON.stringify(out, null, 2));
  console.log(`Saved ${ships.length} ships to data/india.json`, out.counts);

  const bad = ships.filter((s) => !s.imo_check_digit_ok);
  if (bad.length) console.warn(`${bad.length} IMO numbers fail the check digit (possible typos in the PDF):`, bad.map((s) => s.imo).join(', '));
  if (ships.length === 0) console.warn('No ships found. If the PDF is a scanned image, the text cannot be read: see README.');
}

main().catch((e) => { console.error(e); process.exit(1); });
