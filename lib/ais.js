// Live ship positions from aisstream.io (free, best-effort AIS feed).
// The API key stays on the server (AISSTREAM_API_KEY in .env). The browser never sees it:
// it asks our own endpoints, which read from the in-memory cache kept here.
//
// Three modes, reported honestly in every response:
//   "live"    connected to aisstream.io and receiving positions
//   "replay"  no live data, so we serve a snapshot recorded earlier (data/recorded-ais.json)
//   "none"    no key and no recording
const fs = require('fs');
const path = require('path');
const { isValidImo } = require('./imo');

const STREAM_URL = 'wss://stream.aisstream.io/v0/stream';
const RECORDING = path.join(__dirname, '..', 'data', 'recorded-ais.json');
const MAX_SHIPS = 60000;                  // memory cap for the cache
const FORGET_AFTER_MS = 3 * 60 * 60 * 1000; // drop ships not heard from for 3 hours
const STILL_KNOTS = 0.5;                  // "stationary" = slower than this...
const STILL_KM = 1;                       // ...and within this distance of where it stopped

const ships = new Map();      // mmsi -> { mmsi, lat, lon, sog, cog, ts, name, imo, stillSince, stillLat, stillLon }
const imoToMmsi = new Map();  // learned from ShipStaticData messages
let startedAt = null;         // when we began listening (we know nothing before this)
let lastMessageAt = 0;
let socket = null;
let recording = null;         // { recorded_at, ships: [[mmsi, lat, lon, sog, cog, imo, name], ...] }

const km = (lat1, lon1, lat2, lon2) => {
  const rad = Math.PI / 180, dLat = (lat2 - lat1) * rad, dLon = (lon2 - lon1) * rad;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLon / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(a));
};

/** Apply one aisstream message to the cache. Exported so tests and the recorder can use it. */
function handleMessage(msg) {
  const meta = msg.MetaData || {};
  const mmsi = String(meta.MMSI ?? '');
  if (!/^\d{9}$/.test(mmsi)) return;
  const now = Date.now();
  let ship = ships.get(mmsi);
  if (!ship) {
    if (ships.size >= MAX_SHIPS) return;
    ship = { mmsi, lat: null, lon: null, sog: null, cog: null, ts: now, name: null, imo: null, stillSince: null };
    ships.set(mmsi, ship);
  }
  if (meta.ShipName) ship.name = String(meta.ShipName).trim() || ship.name;

  if (msg.MessageType === 'PositionReport') {
    const p = msg.Message?.PositionReport || {};
    const lat = p.Latitude ?? meta.latitude, lon = p.Longitude ?? meta.longitude;
    if (typeof lat !== 'number' || typeof lon !== 'number' || Math.abs(lat) > 90 || Math.abs(lon) > 180) return;
    ship.lat = lat; ship.lon = lon; ship.ts = now;
    ship.sog = typeof p.Sog === 'number' && p.Sog < 102 ? p.Sog : null;   // 102.3 = "not available"
    ship.cog = typeof p.Cog === 'number' && p.Cog < 360 ? p.Cog : null;
    // Stationary tracking: remember where and when it stopped; reset if it moves away or speeds up.
    const slow = ship.sog !== null && ship.sog < STILL_KNOTS;
    if (slow && ship.stillSince && km(lat, lon, ship.stillLat, ship.stillLon) < STILL_KM) { /* still stopped */ }
    else if (slow) { ship.stillSince = now; ship.stillLat = lat; ship.stillLon = lon; }
    else ship.stillSince = null;
  } else if (msg.MessageType === 'ShipStaticData') {
    const s = msg.Message?.ShipStaticData || {};
    const imo = String(s.ImoNumber ?? '');
    if (isValidImo(imo)) { ship.imo = imo; imoToMmsi.set(imo, mmsi); }
    if (s.Name) ship.name = String(s.Name).trim() || ship.name;
  }
  lastMessageAt = now;
}

/** Connect to aisstream.io and keep reconnecting. Does nothing without a key. */
function startAis({ key = process.env.AISSTREAM_API_KEY, log = console.log } = {}) {
  if (fs.existsSync(RECORDING)) {
    recording = JSON.parse(fs.readFileSync(RECORDING, 'utf8'));
    for (const r of recording.ships) if (r[5]) imoToMmsi.set(r[5], String(r[0]));
    log(`[ais] replay file loaded: ${recording.ships.length} ships recorded ${recording.recorded_at}`);
  }
  if (!key) { log('[ais] AISSTREAM_API_KEY not set - live positions disabled'); return; }
  startedAt = Date.now();
  const connect = () => {
    socket = new WebSocket(STREAM_URL);
    socket.addEventListener('open', () => {
      socket.send(JSON.stringify({
        APIKey: key,
        BoundingBoxes: [[[-90, -180], [90, 180]]],   // the whole world
        FilterMessageTypes: ['PositionReport', 'ShipStaticData'],
      }));
      log('[ais] connected to aisstream.io');
    });
    socket.addEventListener('message', async (ev) => {
      try {
        const text = typeof ev.data === 'string' ? ev.data : await new Response(ev.data).text();
        handleMessage(JSON.parse(text));
      } catch { /* ignore a malformed message */ }
    });
    socket.addEventListener('close', () => { log('[ais] disconnected, retrying in 10 s'); setTimeout(connect, 10000); });
    socket.addEventListener('error', () => { try { socket.close(); } catch { /* already closed */ } });
  };
  connect();
  // Forget ships we have not heard from for a long time.
  setInterval(() => {
    const cutoff = Date.now() - FORGET_AFTER_MS;
    for (const [mmsi, s] of ships) if (s.ts < cutoff) ships.delete(mmsi);
  }, 10 * 60 * 1000).unref();
}

const liveNow = () => Date.now() - lastMessageAt < 60000 && ships.size > 0;
const aisMode = () => (liveNow() ? 'live' : recording ? 'replay' : 'none');

/** Up to `limit` ships for the globe, as compact rows: [lat, lon, speed in knots, course in degrees]. */
function liveSnapshot(limit = 8000) {
  const mode = aisMode();
  let rows;
  if (mode === 'live') {
    rows = [];
    for (const s of ships.values()) if (s.lat !== null) rows.push([round(s.lat), round(s.lon), s.sog ?? 0, s.cog ?? 0]);
  } else if (mode === 'replay') {
    rows = recording.ships.map((r) => [r[1], r[2], r[3], r[4]]);
  } else rows = [];
  // Sample down evenly so the browser never gets more than `limit` points.
  const step = Math.max(1, Math.ceil(rows.length / limit));
  const sampled = step === 1 ? rows : rows.filter((_, i) => i % step === 0);
  return {
    mode, count: sampled.length, total_tracked: rows.length,
    as_of: mode === 'live' ? new Date(lastMessageAt).toISOString() : mode === 'replay' ? recording.recorded_at : null,
    source: 'aisstream.io (free AIS feed, best-effort, has gaps)',
    note: mode === 'replay' ? 'Live feed unavailable. Showing positions recorded earlier.' : mode === 'none' ? 'No ship position feed is connected.' : null,
    columns: ['lat', 'lon', 'speed_knots', 'course_deg'],
    ships: sampled,
  };
}
const round = (n) => Math.round(n * 1000) / 1000;

/** Position block for one IMO number, in the shape /api/position returns. */
function positionFor(imo) {
  const base = { imo, found: false, mode: aisMode(), source: 'aisstream.io (free AIS feed, best-effort, has gaps)', tracking_since: startedAt ? new Date(startedAt).toISOString() : null };
  const mmsi = imoToMmsi.get(imo);
  const live = mmsi && ships.get(mmsi);
  if (live && live.lat !== null) {
    return {
      ...base, found: true, mmsi, name: live.name, lat: live.lat, lon: live.lon, sog: live.sog, cog: live.cog,
      last_seen: new Date(live.ts).toISOString(), from_recording: false,
      // We only know about the time since we began listening. Never claim more than that.
      stationary: live.stillSince !== null,
      stationary_hours_observed: live.stillSince ? Math.round((live.ts - live.stillSince) / 36e5 * 10) / 10 : 0,
    };
  }
  const rec = mmsi && recording?.ships.find((r) => String(r[0]) === mmsi);
  if (rec) {
    return { ...base, found: true, mmsi, name: rec[6] ?? null, lat: rec[1], lon: rec[2], sog: rec[3], cog: rec[4],
      last_seen: recording.recorded_at, from_recording: true, stationary: null, stationary_hours_observed: null };
  }
  return { ...base, note: base.mode === 'none' ? 'No ship position feed is connected.' : 'This ship has not been heard on the feed since we began listening. Ships can switch their transponder off, and coverage has gaps.' };
}

/** Everything in the cache, for the recorder script. */
const dumpForRecording = () => [...ships.values()].filter((s) => s.lat !== null)
  .map((s) => [Number(s.mmsi), round(s.lat), round(s.lon), s.sog ?? 0, s.cog ?? 0, s.imo, s.name]);
const aisStatus = () => ({ mode: aisMode(), tracked: ships.size, imo_links: imoToMmsi.size, tracking_since: startedAt ? new Date(startedAt).toISOString() : null, recording_at: recording?.recorded_at ?? null });

module.exports = { handleMessage, startAis, aisMode, liveSnapshot, positionFor, dumpForRecording, aisStatus };
