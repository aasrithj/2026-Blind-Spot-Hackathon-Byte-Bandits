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

// The globe library is about 2 MB and draws with the graphics chip, so it is only downloaded when needed:
// straight away on capable phones, and only after a tap on weak phones or slow / data-saving connections.
const net = navigator.connection || {};
const WEAK = (navigator.deviceMemory && navigator.deviceMemory <= 2) || net.saveData || /2g/.test(net.effectiveType || '');
const loadLibrary = () => new Promise((resolve, reject) => {
  const tag = document.createElement('script');
  tag.src = 'vendor/globe.gl.min.js';
  tag.onload = resolve; tag.onerror = reject;
  document.head.appendChild(tag);
});

async function startGlobe() {
await loadLibrary();
const el = document.getElementById('globe');
const globe = new Globe(el, { animateIn: !CALM })
  .globeImageUrl('img/earth-dark.jpg')
  .backgroundColor('rgba(0,0,0,0)')        // the page's blue gradient shows through
  .atmosphereColor('#8fd3ff')
  .atmosphereAltitude(0.17)
  .width(el.clientWidth).height(el.clientHeight)
  .pointOfView({ lat: 14, lng: 62, altitude: SMALL ? 2.2 : 2.1 });      // start over the Arabian Sea

globe.renderer().setPixelRatio(Math.min(window.devicePixelRatio, SMALL ? 1.5 : 2));   // fewer pixels to draw on phones
// Stop drawing while the page is in the background, to save battery.
document.addEventListener('visibilitychange', () => (document.hidden ? globe.pauseAnimation() : globe.resumeAnimation()));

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
  const data = await getLive(MAX_SHIPS);
  loadShips(data.ships);
  // The legend line for moving ships only appears when there are some to show.
  const n = data.count.toLocaleString('en-IN');
  document.getElementById('feedrow').hidden = data.mode === 'none';
  document.getElementById('feed').textContent = data.mode === 'live' ? `${n} ships, live (drift sped up)` : `${n} ships, recorded ${niceDate(data.as_of)}`;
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
  const where = s.position_source === 'ais' || s.position_source === 'ais_recorded' ? 'Shown at its last heard position.' : 'Shown at the port where it was reported. It may have left.';
  info.innerHTML = `<button type="button" class="close" aria-label="Close">×</button>
    <p class="small">Crew reported abandoned</p>
    <h2>${esc(s.name)}</h2>
    <div class="day"><span id="daynum"></span> days ago</div>
    <p>${esc(niceDate(s.date))}${s.port && s.port !== 'NA' ? ' · ' + esc(s.port) : ''}</p>
    <p class="small">${where}</p>
    <a class="btn" href="ship.html?imo=${esc(s.imo)}">Check this ship</a>`;
  info.hidden = false;
  info.querySelector('button').addEventListener('click', () => showShip(null));
  tick();
}

// Days since the reported date.
function tick() {
  if (!selected) return;
  document.getElementById('daynum').textContent = Math.floor((Date.now() - Date.parse(selected.date + 'T00:00:00Z')) / 864e5).toLocaleString('en-IN');
}

async function loadStill() {
  const label = document.getElementById('stillcount');
  try {
    const data = await getStillShips();
    const ships = data.ships;
    const recent = ships.filter((s) => s.days_since_reported !== null && s.days_since_reported <= 540);
    label.textContent = `${ships.length} ships where a crew was reported abandoned`;
    globe.pointsData(ships)
      .pointLat('lat').pointLng('lon').pointAltitude(0.012).pointRadius(SMALL ? 0.42 : 0.3)
      .pointColor((s) => (s.status === 'unresolved' ? '#ff7a45' : '#ffb347'))
      .pointsMerge(false)
      .pointLabel((s) => `<div class="daylabel">${esc(s.name)}</div>`)
      .onPointHover((s) => { el.style.cursor = s ? 'pointer' : ''; })
      .onPointClick((s) => showShip(s));
    // Slow pulse on the most recent cases
    globe.ringsData(CALM ? [] : recent.slice(0, SMALL ? 12 : 60))
      .ringLat('lat').ringLng('lon').ringAltitude(0.006)
      .ringColor(() => (t) => `rgba(255,179,71,${(1 - t) * 0.7})`)
      .ringMaxRadius(2.4).ringPropagationSpeed(0.7).ringRepeatPeriod(2600);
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

}   // end of startGlobe

document.getElementById('brand').innerHTML = `${LOGO}<span>Left Aboard</span>`;
setupSearch(document.getElementById('search'));
renderTabs('globe');

const lite = document.getElementById('lite');
const begin = () => { lite.hidden = true; startGlobe().catch(() => { lite.hidden = false; lite.querySelector('p').textContent = 'The globe could not load. The search below still works.'; }); };
if (WEAK) { lite.hidden = false; document.getElementById('lite-go').addEventListener('click', begin); } else begin();
