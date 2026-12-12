// Run this in YOUR browser, not in Node:
// 1. Open the ILO/IMO abandonment database and show a page of results.
// 2. Open DevTools (F12) -> Console, paste this whole file, press Enter.
// 3. It downloads ilo-page.csv with every table on the page.
// Repeat for each results page, then combine the CSVs (keep one header row).
// Go slowly and check the site's terms of use first.
(() => {
  const tables = [...document.querySelectorAll('table')];
  if (!tables.length) { alert('No table found on this page.'); return; }
  // Use the table with the most rows (the results table)
  const table = tables.sort((a, b) => b.rows.length - a.rows.length)[0];
  const esc = (s) => `"${String(s).replace(/\s+/g, ' ').trim().replace(/"/g, '""')}"`;
  const csv = [...table.rows]
    .map((row) => [...row.cells].map((c) => esc(c.innerText)).join(','))
    .join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'ilo-page.csv';
  a.click();
  console.log(`Saved ${table.rows.length} rows to ilo-page.csv`);
})();
