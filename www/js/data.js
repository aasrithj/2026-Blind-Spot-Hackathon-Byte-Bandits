// Where the pages get their data.
//  - Served by our Node server: ask its API, which has the freshest data.
//  - Inside the Capacitor app, or on a static host such as GitHub Pages: there is no server,
//    so use the copies in www/data/ (written by `npm run build:data`).
// Every function returns the same shape either way, so the pages do not care which one answered.

async function fetchJson(url) {
  const res = await fetch(url);
  // A static host may answer an unknown address with an HTML page, so check that it really is JSON.
  if (!res.ok || !(res.headers.get('content-type') || '').includes('json')) throw new Error(`No data at ${url}`);
  return res.json();
}

let serverMissing = false;            // set after the first failed API call, so we only try once per page
async function fromApi(pathAndQuery) {
  if (serverMissing) throw new Error('no server');
  try { return await fetchJson('/api/' + pathAndQuery); } catch (err) { serverMissing = true; throw err; }
}

const bundled = {};                   // each bundled file is downloaded at most once
const fromFile = (name) => (bundled[name] ||= fetchJson(`data/${name}.json`));

/** India's list: 'blacklisted' or 'restricted'. */
async function getIndiaList(list) {
  try { return await fromApi(`india/list?list=${list}`); } catch { /* fall through to the bundled copy */ }
  const india = await fromFile('india');
  const ships = india.ships.filter((s) => s.list === list);
  return { count: ships.length, ships, source: india.source, is_sample: india.is_sample, as_of: india.as_of };
}

/** Everything the ship page needs for one IMO number. */
async function getCheck(imo) {
  try { return await fromApi(`check?imo=${imo}`); } catch { /* fall through */ }
  // Sanctions are split into ten small files by the last digit of the IMO number, to save mobile data.
  const [india, sanc, shard] = await Promise.all([fromFile('india'), fromFile('sanctions-meta'), fromFile(`sanctions/${imo.slice(-1)}`)]);
  const ship = india.ships.find((s) => s.imo === imo) || null;
  const s = shard[imo] || null;
  const sourceByCode = { US: 'us', GB: 'uk', CA: 'ca' };
  const by = (s ? s.by : []).map((b) => {
    const src = sanc.sources.find((x) => x.key === sourceByCode[b.code]) || {};
    return { ...b, country: src.country, list: src.list };
  });
  const flagKnown = ship && ship.flag && !/^(na|n\/a)$/i.test(ship.flag);
  return {
    imo, imo_check_digit_ok: isValidImo(imo),
    verdict: { level: ship ? ship.list : 'not_listed' },     // without the server we have India's list only
    name: ship?.name || s?.listed_name || null,
    india: {
      found: !!ship, list: ship?.list || null, annexure: ship ? (ship.list === 'blacklisted' ? 'II' : 'I') : null,
      port: ship?.port || null, abandonment_date: ship?.abandonment_date || null, date_note: ship?.date_note || null,
      source: india.source, is_sample: india.is_sample, as_of: india.as_of,
    },
    abandonments: { count: 0, cases: [], is_sample: true, as_of: null },
    sanctions: { available: true, sanctioned: by.length > 0, by, shadow_fleet: s?.gur ? s.gur.shadow_fleet : null, gur: s?.gur || null, sources: sanc.sources, updated_at: sanc.updated_at },
    flag: { listed: flagKnown ? { country: ship.flag, is_flag_of_convenience: ship.foc, from: 'India DGS Order 08/2026' } : null, broadcast: null },
    position: { found: false, mode: 'none' },                 // live positions need the server
  };
}

/** The home page's numbers. Always the small bundled file: it is 300 bytes, and India's list only changes with a new order. */
const getSummary = () => fromFile('summary');

/** Ships with a reported abandonment, for the globe. */
async function getStillShips() {
  try { return await fromApi('still-ships'); } catch { /* fall through */ }
  const data = await fromFile('still-ships');
  // The bundled file was written on some earlier day, so count the days again from today.
  for (const s of data.ships) s.days_since_reported = s.date ? Math.floor((Date.now() - Date.parse(s.date + 'T00:00:00Z')) / 864e5) : null;
  return data;
}

/** Moving ships for the globe. Without the server there are none. */
async function getLive(limit) {
  try { return await fromApi(`live?limit=${limit}`); } catch { return { mode: 'none', count: 0, ships: [] }; }
}

/** Data dates for the About page. */
async function getHealth() {
  try { return await fromApi('health'); } catch { /* fall through */ }
  const [india, sanc] = await Promise.all([fromFile('summary'), fromFile('sanctions-meta')]);
  return { india: { as_of: india.as_of, is_sample: india.is_sample }, abandonments: { is_sample: true }, sanctions: { sources: sanc.status }, positions: { mode: 'none' } };
}
