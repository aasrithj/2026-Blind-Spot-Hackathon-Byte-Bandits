// "The Still Ships": abandoned ships to show on the globe.
//
// Where the list comes from:
//   - the ILO/IMO snapshot (data/ilo.json) when a real one is loaded: unresolved cases first
//   - India's DGS Order 08/2026 otherwise (it records the port and date of the last known case)
// Where each ship is placed:
//   - its live AIS position, if the ship has been heard on the feed (position_source "ais")
//   - otherwise the port where the abandonment was reported (position_source "port")
// A ship at "port" may have left since. We say which it is in every record.
const fs = require('fs');
const path = require('path');
const { positionFor } = require('./ais');

const portsFile = path.join(__dirname, '..', 'data', 'ports.json');
const ports = fs.existsSync(portsFile) ? JSON.parse(fs.readFileSync(portsFile, 'utf8')).ports : {};

const daysSince = (isoDate) => (isoDate ? Math.floor((Date.now() - Date.parse(isoDate)) / 864e5) : null);

function stillShips(india, ilo) {
  const out = new Map(); // one entry per IMO number: the latest case
  const add = (rec) => {
    const prev = out.get(rec.imo);
    if (!prev || String(rec.date) > String(prev.date)) out.set(rec.imo, rec);
  };
  if (!ilo.is_sample) {
    for (const c of ilo.cases) {
      add({ imo: c.imo, name: c.ship_name, flag: c.flag, port: c.port, date: c.date, seafarers: c.seafarers ?? null,
        status: String(c.status || 'unknown').toLowerCase(), source: 'ILO/IMO abandonment database (snapshot)' });
    }
  }
  for (const s of india.ships) {
    if (out.has(s.imo) || !s.abandonment_date) continue;
    add({ imo: s.imo, name: s.name, flag: s.flag, port: s.port, date: s.abandonment_date, seafarers: null,
      status: 'unknown', india_list: s.list, source: 'India DGS Order No. 08 of 2026' });
  }

  const ships = [];
  for (const rec of out.values()) {
    const live = positionFor(rec.imo);
    const port = ports[rec.port];
    let lat, lon, position_source;
    if (live.found) { lat = live.lat; lon = live.lon; position_source = live.from_recording ? 'ais_recorded' : 'ais'; }
    else if (port) { [lat, lon] = port; position_source = port[2] === 'country' ? 'country' : 'port'; }
    else continue; // nowhere honest to put it
    ships.push({ ...rec, lat, lon, position_source, days_since_reported: daysSince(rec.date) });
  }
  // Unresolved first, then the most recent
  const rank = (s) => (s.status === 'unresolved' ? 0 : s.status === 'unknown' ? 1 : 2);
  ships.sort((a, b) => rank(a) - rank(b) || String(b.date).localeCompare(String(a.date)));
  return ships;
}

module.exports = { stillShips, daysSince };
