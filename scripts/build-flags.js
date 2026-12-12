// Builds data/mid-table.json: the first 3 digits of an MMSI (the "MID") -> flag country.
// The MID table is published by the ITU (https://www.itu.int/en/ITU-R/terrestrial/fmd/Pages/mid.aspx).
// The ITU page has no machine-readable file, so we read the same table from Wikipedia's
// "Maritime identification digits" article (CC BY-SA 4.0).   npm run build:flags
const fs = require('fs');

async function main() {
  const URL = 'https://en.wikipedia.org/w/index.php?title=Maritime_identification_digits&action=raw';
  const text = await (await fetch(URL, { headers: { 'User-Agent': 'left-aboard-student-project/1.0' } })).text();

  const table = {};
  const rows = text.split(/\n\|-/);
  for (const row of rows) {
    const lines = row.split('\n').filter((l) => l.startsWith('|'));
    if (lines.length < 2) continue;
    // Country cell: {{flag|Panama}}, {{flagcountry|X}}, or [[Adélie Land]] (...)
    const c = lines[0];
    const tpl = c.match(/\{\{(?:flag|flagcountry|flagu)\|([^}|]+)/i);
    const link = c.match(/\[\[(?:[^\]|]*\|)?([^\]]+)\]\]/);
    const country = (tpl ? tpl[1] : link ? link[1] : c.replace(/^\|\s*/, '')).trim();
    // Codes cell: "351, 352, 353" or "370–373"
    for (const part of lines[1].replace(/^\|\s*/, '').split(/[,;]/)) {
      const range = part.trim().match(/^(\d{3})\s*[–-]\s*(\d{3})$/);
      const single = part.trim().match(/^(\d{3})$/);
      if (range) for (let m = +range[1]; m <= +range[2]; m++) table[m] = country;
      else if (single) table[single[1]] = country;
    }
  }
  const out = {
    source: 'ITU Table of Maritime Identification Digits, via Wikipedia "Maritime identification digits" (CC BY-SA 4.0)',
    source_url: 'https://www.itu.int/en/ITU-R/terrestrial/fmd/Pages/mid.aspx',
    built_at: new Date().toISOString().slice(0, 10),
    mids: table,
  };
  fs.writeFileSync('data/mid-table.json', JSON.stringify(out, null, 1));
  console.log('MIDs:', Object.keys(table).length, '| 351 =', table[351], '| 636 =', table[636], '| 538 =', table[538], '| 419 =', table[419], '| 255 =', table[255]);
}

main();
