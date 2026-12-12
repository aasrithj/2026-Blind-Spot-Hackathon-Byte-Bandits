// npm test: checks the IMO rules, the India parser and every endpoint.
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const { isValidImo, cleanImo } = require('../lib/imo');
const { parseIndiaText } = require('../lib/parseIndia');

// IMO check digit
assert.ok(isValidImo('9417490'));
assert.ok(isValidImo('IMO 9417490'));
assert.ok(!isValidImo('9417491'));
assert.strictEqual(cleanImo('123'), null);

// India parser: both annexes, name on same line and on the next line
const text = `
Order No. 08 of 2026
6.1 No RPSL company shall deploy seafarers on any vessel listed in Annexure-I
or vessel 0427410 (IMO Company Number) appearing in the database.
6.2 A list of such vessels is enclosed as Annexure-ll.
Annexure-I  List of restricted vessels
SR NO IMO NO. VESSEL NAME
1 9124885 SV CLOVER
2 9146091
Lord 17
ANNEXURE – ll List of blacklisted vessels
1 7205910 KEVALAY QUEEN
2 9417490 Arabian Energy
`;
const ships = parseIndiaText(text);
assert.strictEqual(ships.length, 4);
assert.deepStrictEqual(ships.map((s) => s.list), ['restricted', 'restricted', 'blacklisted', 'blacklisted']);
assert.strictEqual(ships[1].name, 'Lord 17');
assert.strictEqual(ships[3].name, 'Arabian Energy');

// CSV importer, run on a temp copy so real data is untouched
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'la-'));
fs.cpSync(path.join(__dirname, '..', 'scripts'), path.join(tmp, 'scripts'), { recursive: true });
fs.cpSync(path.join(__dirname, '..', 'lib'), path.join(tmp, 'lib'), { recursive: true });
fs.mkdirSync(path.join(tmp, 'data'));
fs.symlinkSync(path.join(__dirname, '..', 'node_modules'), path.join(tmp, 'node_modules'));
const csv = path.join(tmp, 'in.csv');
fs.writeFileSync(csv, 'Ship name,IMO number,Flag,Port of abandonment,Date of abandonment,Number of seafarers,Status\nTEST A,IMO 1234567,Panama,Port X,2025-01-02,"12 seafarers",Unresolved\nNO IMO,,Togo,Port Y,2025-02-02,3,Resolved\n');
execFileSync('node', [path.join(tmp, 'scripts', 'import-ilo-csv.js'), csv], { stdio: 'pipe' });
const ilo = JSON.parse(fs.readFileSync(path.join(tmp, 'data', 'ilo.json')));
assert.strictEqual(ilo.count, 1);
assert.strictEqual(ilo.cases[0].imo, '1234567');
assert.strictEqual(ilo.cases[0].seafarers, 12);
assert.strictEqual(ilo.cases[0].port, 'Port X');

// Endpoints (sample data)
const { app } = require('../server');
const server = app.listen(0, async () => {
  const base = `http://localhost:${server.address().port}`;
  const get = async (p) => { const r = await fetch(base + p); return { status: r.status, body: await r.json() }; };
  try {
    let r = await get('/api/check?imo=9417490');
    assert.strictEqual(r.body.verdict.level, 'blacklisted');
    r = await get('/api/check?imo=1234567');
    assert.strictEqual(r.body.abandonments.count, 2);
    assert.strictEqual(r.body.verdict.level, 'blacklisted'); // listed twice in ILO
    r = await get('/api/check?imo=9000003');
    assert.strictEqual(r.body.verdict.level, 'not_listed');
    r = await get('/api/check?imo=abc');
    assert.strictEqual(r.status, 400);
    r = await get('/api/india/list?list=blacklisted');
    assert.strictEqual(r.body.count, 7);
    r = await get('/api/abandonments/list?status=unresolved');
    assert.strictEqual(r.body.count, 1);
    console.log('All tests passed');
  } catch (e) { console.error(e); process.exitCode = 1; }
  server.close();
});
