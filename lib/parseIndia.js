const { isValidImo } = require('./imo');

// Turns the text of India's DGS Order 08/2026 into ship records.
// Annexure-I = restricted ships, Annexure-II = blacklisted ships.
// Rows look like "12  9417490  Arabian Energy", but PDFs sometimes put the
// IMO number and the ship name on separate lines, so both cases are handled.
function parseIndiaText(text) {
  const lines = text.split(/\r?\n/).map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean);
  let section = null; // 'restricted' | 'blacklisted'
  const ships = [];
  const seen = new Set();

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Section headings: "Annexure-I", "ANNEXURE – II", "Annexure II", "Annexure-1"
    // Only lines that START with "Annexure" count, so sentences like
    // "any vessel listed in Annexure-I" in the order's text are ignored.
    // Scanned PDFs often read "II" as "ll" (lowercase L), so l counts as I.
    const heading = line.match(/^annexure\s*[-–—:]?\s*([Il1]{1,2}|2)(?![a-z])/i);
    if (heading) {
      const n = heading[1].replace(/[l1]/gi, 'I').toUpperCase();
      section = n === 'II' || heading[1] === '2' ? 'blacklisted' : 'restricted';
    }
    if (!section) continue;

    // A table row: optional serial number, then a 7-digit IMO number, then the name.
    // Sentences that merely contain a 7-digit number are skipped.
    const match = line.match(/^(?:\d{1,4}[.)]?\s+)?(?:IMO\s*)?(\d{7})(?!\d)(.*)$/i);
    if (!match) continue;

    const imo = match[1];
    let name = match[2].replace(/^[\s|,.:-]+/, '').trim();

    // Name on the next line if this line only had numbers
    if (!name && lines[i + 1] && !/\d{7}/.test(lines[i + 1]) && !/annexure/i.test(lines[i + 1])) {
      name = lines[i + 1].trim();
    }

    const key = `${section}:${imo}`;
    if (seen.has(key)) continue;
    seen.add(key);

    ships.push({
      imo,
      name: name || null,
      list: section,
      imo_check_digit_ok: isValidImo(imo),
    });
  }
  return ships;
}

module.exports = { parseIndiaText };
