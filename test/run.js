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

// Flags: MMSI -> country (ITU MID table) and ITF flag-of-convenience list
const { flagFromMmsi, isFlagOfConvenience } = require('../lib/flags');
assert.strictEqual(flagFromMmsi('352001234').country, 'Panama');
assert.strictEqual(flagFromMmsi('352001234').is_flag_of_convenience, true);
assert.strictEqual(flagFromMmsi('419001234').country, 'India');
assert.strictEqual(flagFromMmsi('419001234').is_flag_of_convenience, false);
assert.strictEqual(flagFromMmsi('12345'), null);
assert.strictEqual(isFlagOfConvenience('United Republic of Tanzania'), true);
assert.strictEqual(isFlagOfConvenience('NA'), null);

// AIS cache: a ship reported twice at rest in the same place counts as stationary; linked to its IMO by static data
const ais = require('../lib/ais');
const pos = (sog, lat) => ({ MessageType: 'PositionReport', MetaData: { MMSI: 352001234, ShipName: 'TEST SHIP ' }, Message: { PositionReport: { Latitude: lat, Longitude: 72.8, Sog: sog, Cog: 90 } } });
ais.handleMessage({ MessageType: 'ShipStaticData', MetaData: { MMSI: 352001234 }, Message: { ShipStaticData: { ImoNumber: 9000003, Name: 'TEST SHIP' } } });
ais.handleMessage(pos(0.1, 18.9));
ais.handleMessage(pos(0.0, 18.9001));
let p = ais.positionFor('9000003');
assert.strictEqual(p.found, true);
assert.strictEqual(p.stationary, true);
ais.handleMessage(pos(11.5, 19.2));
p = ais.positionFor('9000003');
assert.strictEqual(p.stationary, false);
assert.strictEqual(ais.positionFor('9000015').found, false);

// The real India list: counts must match DGS Order 08/2026 and every IMO must pass its check digit
const indiaFile = path.join(__dirname, '..', 'data', 'india.json');
const realIndia = fs.existsSync(indiaFile) && JSON.parse(fs.readFileSync(indiaFile, 'utf8'));
if (realIndia) {
  assert.strictEqual(realIndia.ships.length, 366);
  assert.strictEqual(realIndia.ships.filter((s) => s.list === 'blacklisted').length, 88);
  assert.ok(realIndia.ships.every((s) => isValidImo(s.imo)));
  assert.strictEqual(new Set(realIndia.ships.map((s) => s.imo)).size, 366);
}

// Endpoints
const { app } = require('../server');
const server = app.listen(0, async () => {
  const base = `http://localhost:${server.address().port}`;
  const get = async (p) => { const r = await fetch(base + p); return { status: r.status, body: await r.json() }; };
  try {
    let r = await get('/api/check?imo=1234567');
    assert.strictEqual(r.body.abandonments.count, 2);
    assert.strictEqual(r.body.verdict.level, 'blacklisted'); // listed twice in ILO (sample data)
    r = await get('/api/check?imo=9000015');
    assert.strictEqual(r.body.verdict.level, 'not_listed');
    assert.ok('sanctions' in r.body && 'flag' in r.body && 'position' in r.body);
    r = await get('/api/check?imo=abc');
    assert.strictEqual(r.status, 400);
    r = await get('/api/abandonments/list?status=unresolved');
    assert.strictEqual(r.body.count, 1);
    if (realIndia) {
      r = await get('/api/check?imo=9164079');            // Accomplice, Annexure-II
      assert.strictEqual(r.body.verdict.level, 'blacklisted');
      assert.strictEqual(r.body.india.is_sample, false);
      r = await get('/api/check?imo=9417490');            // Arabian Energy, Annexure-I
      assert.strictEqual(r.body.verdict.level, 'restricted');
      assert.strictEqual(r.body.flag.listed.is_flag_of_convenience, true); // Panama
      r = await get('/api/india/list?list=blacklisted');
      assert.strictEqual(r.body.count, 88);
    } else {
      r = await get('/api/india/list?list=blacklisted');
      assert.strictEqual(r.body.count, 7);
    }
    r = await get('/api/check?imo=9000003');              // the ship fed to the AIS cache above
    assert.strictEqual(r.body.position.found, true);
    assert.strictEqual(r.body.flag.broadcast.country, 'Panama');
    r = await get('/api/flag?mmsi=636012345');
    assert.strictEqual(r.body.country, 'Liberia');
    r = await get('/api/flag?mmsi=1');
    assert.strictEqual(r.status, 400);
    r = await get('/api/sanctions?imo=9000015');
    assert.ok(Array.isArray(r.body.by) && Array.isArray(r.body.sources));
    r = await get('/api/live?limit=10');
    assert.ok(['live', 'replay', 'none'].includes(r.body.mode) && r.body.ships.length <= 10);
    r = await get('/api/still-ships');
    assert.ok(r.body.ships.every((s) => typeof s.lat === 'number' && s.position_source));
    const page = await fetch(base + '/ship/9164079', { redirect: 'manual' });   // short address -> the ship page
    assert.strictEqual(page.headers.get('location'), '/ship.html?imo=9164079');
    // The bundled copies (used with no server) must match the real list
    const bundled = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'www', 'data', 'india.json'), 'utf8'));
    if (realIndia) assert.strictEqual(bundled.ships.length, 366);
    console.log('All tests passed');
  } catch (e) { console.error(e); process.exitCode = 1; }
  server.close();
});
