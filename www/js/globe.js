// "The Still Ships": the landing-page globe.
//   cool dots  = ships heard on AIS (real positions from /api/live). Each one drifts forward along its
//                real course and then starts again, so you can see which way traffic flows. The drift is
//                sped up many times; the starting positions are real.
//   warm dots  = ships where a crew abandonment was reported (/api/still-ships). They do not move.
// Uses globe.gl (MIT). This file is only loaded on the landing page, never on the lookup pages.

const SMALL = window.innerWidth < 700;                                   // phones: fewer points, no trails
const CALM = window.matchMedia('(prefers-reduced-motion: reduce)').matches; // no rotation, no drift
const MAX_SHIPS = SMALL ? 2500 : 8000;
const TRAIL_STEPS = SMALL || CALM ? 0 : 3;   // extra, dimmer copies of each ship behind it
const LOOP_SECONDS = 7;                      // one drift cycle
const DEG_PER_KNOT = 0.16;                   // how far a ship drifts per cycle, per knot of speed

const el = document.getElementById('globe');
const globe = new Globe(el, { animateIn: !CALM })
  .globeImageUrl('/img/earth-dark.jpg')
  .backgroundColor('rgba(0,0,0,0)')        // the page's blue gradient shows through
  .atmosphereColor('#8fd3ff')
  .atmosphereAltitude(0.17)
  .width(el.clientWidth).height(el.clientHeight)
  .pointOfView({ lat: 14, lng: 62, altitude: SMALL ? 2.2 : 2.1 });      // start over the Arabian Sea

const controls = globe.controls();
controls.autoRotate = !CALM;
controls.autoRotateSpeed = 0.35;
controls.enableZoom = !SMALL;   // on phones, do not trap the finger in a zoom gesture
window.addEventListener('resize', () => globe.width(el.clientWidth).height(el.clientHeight));

// ---- moving ships ------------------------------------------------------------------------
// Each ship: { lat0, lon0 (real position), dLat, dLon (drift per cycle), phase (so they don't all restart together) }
let movers = [];
let anchored = [];   // ships reporting under 0.5 knots: shown dimmer, no drift
const trailSets = Array.from({ length: TRAIL_STEPS + 1 }, (_, k) => ({ step: k, list: [] }));

function loadShips(rows) {
  movers = []; anchored = [];
  for (const [lat, lon, sog, cog] of rows) {
    if (sog < 0.5) { anchored.push({ lat, lng: lon }); continue; }
    const rad = (cog * Math.PI) / 180;
    const dist = Math.min(sog, 25) * DEG_PER_KNOT;
    movers.push({ lat0: lat, lon0: lon, dLat: Math.cos(rad) * dist, dLon: (Math.sin(rad) * dist) / Math.max(0.2, Math.cos((lat * Math.PI) / 180)), phase: Math.random() });
  }
  // One particle object per ship per trail step; positions are filled in on every frame.
  for (const set of trailSets) set.list = movers.map(() => ({ lat: 0, lng: 0 }));
  placeMovers(performance.now());
  applyParticles();
}

function placeMovers(now) {
  const base = CALM ? 0 : now / 1000 / LOOP_SECONDS;
  for (const set of trailSets) {
    const lag = set.step * 0.035;                       // trail copies sit a little behind the head
    for (let i = 0; i < movers.length; i++) {
      const m = movers[i];
      const t = CALM ? 0 : Math.max(0, ((base + m.phase) % 1) - lag);
      const p = set.list[i];
      p.lat = m.lat0 + m.dLat * t;
      p.lng = m.lon0 + m.dLon * t;
    }
  }
}

let dimmed = false;   // after the opening moment, moving ships dim slightly
function applyParticles() {
  const sets = [...trailSets.map((s) => ({ kind: 'move', step: s.step, list: s.list })), { kind: 'anchor', step: 0, list: anchored }];
  globe.particlesData(sets)
    .particlesList((d) => d.list)
    .particleLat('lat').particleLng('lng').particleAltitude(0.004)
    .particlesSizeAttenuation(false)
    .particlesSize((d) => (d.kind === 'anchor' ? 1.2 : Math.max(0.8, 2.2 - d.step * 0.5)))
    .particlesColor((d) => {
      if (d.kind === 'anchor') return 'rgba(170,205,235,0.32)';
      const a = (dimmed ? 0.55 : 0.95) * (1 - d.step * 0.27);
      return `rgba(214,240,255,${a.toFixed(2)})`;
    });
}

// Re-place the drifting ships about 30 times a second.
let lastFrame = 0;
function frame(now) {
  if (!CALM && movers.length && now - lastFrame > 33) {
    lastFrame = now;
    placeMovers(now);
    globe.particlesData(globe.particlesData());   // tell globe.gl the positions changed
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

async function refreshLive() {
  const feed = document.getElementById('feed');
  try {
    const data = await (await fetch(`/api/live?limit=${MAX_SHIPS}`)).json();
    loadShips(data.ships);
    const n = data.count.toLocaleString('en-IN');
    if (data.mode === 'live') feed.textContent = `${n} ships, live from AIS (drift sped up)`;
    else if (data.mode === 'replay') feed.textContent = `${n} ships, recorded ${niceDate(data.as_of)} (live feed unavailable)`;
    else feed.textContent = 'Ship position feed not connected';
  } catch { feed.textContent = 'Ship positions unavailable right now'; }
}
refreshLive();
setInterval(refreshLive, 60000);

// ---- still ships -------------------------------------------------------------------------
const info = document.getElementById('shipinfo');
let selected = null;

function showShip(s) {
  selected = s;
  if (!s) { info.hidden = true; controls.autoRotate = !CALM; return; }
  controls.autoRotate = false;
  const where = s.position_source === 'ais' ? 'Shown at its live AIS position.'
    : s.position_source === 'ais_recorded' ? 'Shown at its last recorded AIS position.'
    : s.position_source === 'country' ? 'Exact port not located; shown in the country where it was reported.'
    : 'Shown at the port where the abandonment was reported. It may have left since.';
  const status = s.status === 'unresolved' ? 'Case unresolved.' : s.status === 'unknown' ? "India's list does not say whether the case was resolved." : `Case ${esc(s.status)}.`;
  info.innerHTML = `<button type="button" class="close" aria-label="Close">×</button>
    <h2>${esc(s.name)}</h2><p class="small">IMO ${esc(s.imo)}${s.flag && s.flag !== 'NA' ? ' · ' + esc(s.flag) : ''}</p>
    <div class="day">Day <span id="daynum"></span></div><div class="clock" id="dayclock"></div>
    <p>Abandonment reported ${esc(niceDate(s.date))}${s.port && s.port !== 'NA' ? ' at ' + esc(s.port) : ''}${s.seafarers ? `, ${esc(s.seafarers)} seafarers` : ''}. ${status}</p>
    <p class="small">${where} Source: ${esc(s.source)}.</p>
    <a class="btn" href="/ship/${esc(s.imo)}">Open ship check</a>`;
  info.hidden = false;
  info.querySelector('button').addEventListener('click', () => showShip(null));
  tick();
}

// The counter keeps running: days since the reported date, plus hours:minutes:seconds of today.
function tick() {
  if (!selected) return;
  const ms = Date.now() - Date.parse(selected.date + 'T00:00:00Z');
  const pad = (n) => String(n).padStart(2, '0');
  document.getElementById('daynum').textContent = Math.floor(ms / 864e5).toLocaleString('en-IN');
  document.getElementById('dayclock').textContent = `${pad(Math.floor(ms / 36e5) % 24)}:${pad(Math.floor(ms / 6e4) % 60)}:${pad(Math.floor(ms / 1e3) % 60)} since the reported date`;
}
setInterval(tick, 1000);

async function loadStill() {
  const label = document.getElementById('stillcount');
  try {
    const data = await (await fetch('/api/still-ships')).json();
    const ships = data.ships;
    const recent = ships.filter((s) => s.days_since_reported !== null && s.days_since_reported <= 540);
    const from = data.list_source.source.includes('ILO') ? 'ILO/IMO snapshot' : "India's list, May 2026";
    label.textContent = `${ships.length} ships with a reported abandonment (${from})`;
    globe.pointsData(ships)
      .pointLat('lat').pointLng('lon').pointAltitude(0.012).pointRadius(SMALL ? 0.42 : 0.3)
      .pointColor((s) => (s.status === 'unresolved' ? '#ff7a45' : '#ffb347'))
      .pointsMerge(false)
      .pointLabel((s) => `<div class="daylabel" style="transform:none">${esc(s.name)} · Day ${s.days_since_reported}</div>`)
      .onPointHover((s) => { el.style.cursor = s ? 'pointer' : ''; if (s && !SMALL) showShip(s); })
      .onPointClick((s) => showShip(s));
    // Slow pulse on the most recent cases
    globe.ringsData(CALM ? [] : recent.slice(0, SMALL ? 25 : 70))
      .ringLat('lat').ringLng('lon').ringAltitude(0.006)
      .ringColor(() => (t) => `rgba(255,179,71,${(1 - t) * 0.7})`)
      .ringMaxRadius(2.4).ringPropagationSpeed(0.7).ringRepeatPeriod(2600);
    // "Day N" labels on a few of the most recent, so the counters are visible without hovering
    globe.htmlElementsData(recent.slice(0, SMALL ? 4 : 9))
      .htmlLat('lat').htmlLng('lon').htmlAltitude(0.02)
      .htmlElement((s) => { const d = document.createElement('div'); d.className = 'daylabel'; d.textContent = `Day ${s.days_since_reported}`; return d; });
  } catch { label.textContent = 'Abandoned ships unavailable right now'; }
}
loadStill();
globe.onGlobeClick(() => showShip(null));

// ---- the opening moment: everything moves; then the moving ships dim and the caption appears ----
setTimeout(() => {
  dimmed = true;
  applyParticles();
  document.getElementById('caption').classList.add('on');
}, CALM ? 0 : 3500);

// ---- search: a seafarer goes to the ship check, a family member to the simpler "is it moving?" view ----
document.getElementById('brand').innerHTML = `${LOGO}<span>Left Aboard</span>`;
let who = 'ship';
const HINTS = {
  ship: 'Check a ship before you board. The 7-digit IMO number is on your contract. Free; nothing you type is stored.',
  watch: "See if your relative's ship is still moving. Ask them for the 7-digit IMO number on their contract.",
};
function setWho(next, focus) {
  who = next;
  for (const k of ['ship', 'watch']) {
    const b = document.getElementById('seg-' + k);
    b.classList.toggle('on', k === who);
    b.setAttribute('aria-pressed', String(k === who));
  }
  document.getElementById('hint').textContent = HINTS[who];
  if (focus) document.getElementById('imo').focus();
}
document.getElementById('seg-ship').addEventListener('click', () => setWho('ship', true));
document.getElementById('seg-watch').addEventListener('click', () => setWho('watch', true));
setupSearch(document.getElementById('search'), () => (who === 'watch' ? '/watch/' : '/ship/'));
// The tab bar's "Ship", "Family" and search buttons arrive here as /?go=ship or /?go=watch.
const go = new URLSearchParams(location.search).get('go');
if (go === 'ship' || go === 'watch') setWho(go, true);
renderTabs('globe');
