// ILO/IMO abandonment database -> CSV, run by a person in their own browser.
//
// The database has no download and no API. To take a snapshot:
//   1. Open https://wwwex.ilo.org/dyn/r/abandonment/seafarers/search?clear=6 in a desktop browser.
//   2. Note the newest "Abandonment ID" (open the first case; e.g. 01896).
//   3. Open the developer console (F12), paste this whole file, press Enter.
//   4. Wait (about 2 requests a second, so roughly 15 minutes). A file ilo-cases.csv downloads.
//      Check the site's terms of use first, and do not run it more often than you need.
//   5. In the project folder:  npm run import:ilo -- path/to/ilo-cases.csv
//
// It reads each public case page one at a time, slowly, to be gentle on the ILO's server.
// It collects only what the ILO already publishes about ships and cases. No personal data.
(async () => {
  const LAST_ID = Number(prompt('Newest Abandonment ID (see the first case in the list):', '1896'));
  // label on the ILO case page -> column name in our CSV (names that scripts/import-ilo-csv.js understands)
  const FIELDS = { 'IMO N°': 'imo', 'Vessel': 'ship_name', 'Flag state': 'flag', 'Port of abandonment': 'port', 'Abandoned': 'date',
    'N° of seafarers': 'seafarers', 'Nationalities': 'nationality', 'Case status': 'status', 'Abandonment ID': 'case_id',
    'Vessel type': 'vessel_type', 'Notified': 'notified', 'Reported by': 'reported_by' };
  // "1 November 2026" -> "2026-11-01"
  const iso = (v) => { const t = Date.parse(v + ' UTC'); return Number.isNaN(t) ? v : new Date(t).toISOString().slice(0, 10); };
  const columns = Object.values(FIELDS);
  const rows = [];
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  for (let id = 1; id <= LAST_ID; id++) {
    try {
      const res = await fetch(`/dyn/r/abandonment/seafarers/details?p3_abandonment_id=${id}&p_lang=en`);
      if (!res.ok) continue;
      const html = await res.text();
      const main = html.slice(html.indexOf('return to the list'));           // skip the page header
      const lines = main.replace(/<(script|style)[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, '\n')
        .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&#x27;|&#39;/g, "'")
        .split('\n').map((l) => l.trim()).filter(Boolean);
      const row = {};
      for (const [label, key] of Object.entries(FIELDS)) {
        const i = lines.indexOf(label);
        if (i >= 0 && !(lines[i + 1] in FIELDS)) row[key] = lines[i + 1];     // value is the next line
      }
      if (row.date) row.date = iso(row.date);
      if (row.notified) row.notified = iso(row.notified);
      if (row.ship_name) rows.push(row);
    } catch (e) { console.warn('case', id, e); }
    if (id % 50 === 0) console.log(`${id}/${LAST_ID} read, ${rows.length} cases`);
    await sleep(450);
  }
  const cell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = [columns.join(','), ...rows.map((r) => columns.map((c) => cell(r[c])).join(','))].join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
  a.download = 'ilo-cases.csv';
  a.click();
  console.log(`Done: ${rows.length} cases.`);
})();
