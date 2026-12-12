// Records a snapshot of global ship positions for the demo-safe replay fallback.
//   npm run record:ais -- 10      listen for 10 minutes, then write data/recorded-ais.json
// Needs AISSTREAM_API_KEY in .env (the key never goes into the output file).
const fs = require('fs');
const { startAis, dumpForRecording, aisStatus } = require('../lib/ais');

try { process.loadEnvFile('.env'); } catch { /* no .env file */ }
if (!process.env.AISSTREAM_API_KEY) { console.error('Set AISSTREAM_API_KEY in .env first.'); process.exit(1); }
const minutes = Number(process.argv[2] || 10);
startAis();
const tick = setInterval(() => console.log(aisStatus()), 30000);
setTimeout(() => {
  clearInterval(tick);
  const ships = dumpForRecording();
  fs.writeFileSync('data/recorded-ais.json', JSON.stringify({
    source: 'aisstream.io', recorded_at: new Date().toISOString(), minutes_listened: minutes,
    columns: ['mmsi', 'lat', 'lon', 'speed_knots', 'course_deg', 'imo', 'name'], ships,
  }));
  console.log(`Saved ${ships.length} ships to data/recorded-ais.json`);
  process.exit(0);
}, minutes * 60000);
