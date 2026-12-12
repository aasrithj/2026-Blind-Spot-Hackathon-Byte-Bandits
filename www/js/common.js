// Shared helpers for every page. No libraries, so pages stay small on mobile data.
// All links are relative file links (ship.html?imo=...), so the same pages work from the Node server,
// from a static host, and inside the Capacitor app.

/** Escape text before putting it into HTML. All API data goes through this. */
function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/** "IMO 9417490" -> "9417490"; null if it is not 7 digits. Same rule as lib/imo.js on the server. */
function cleanImo(input) {
  const digits = String(input ?? '').replace(/^\s*IMO\s*/i, '').replace(/\D/g, '');
  return digits.length === 7 ? digits : null;
}

/** IMO check digit: (d1*7 + d2*6 + d3*5 + d4*4 + d5*3 + d6*2) % 10 must equal d7. */
function isValidImo(imo) {
  if (!/^\d{7}$/.test(imo)) return false;
  const d = imo.split('').map(Number);
  return (d[0] * 7 + d[1] * 6 + d[2] * 5 + d[3] * 4 + d[4] * 3 + d[5] * 2) % 10 === d[6];
}

/** "2025-07-01" -> "1 July 2025". Anything unparseable is returned as it came. */
function niceDate(iso) {
  if (!iso) return 'date not given';
  const t = Date.parse(String(iso).length <= 10 ? iso + 'T00:00:00Z' : iso);
  if (Number.isNaN(t)) return String(iso);
  return new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
}

/** "3 hours ago", "2 days ago" */
function ago(iso) {
  const mins = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60000));
  if (mins < 2) return 'just now';
  if (mins < 90) return `${mins} minutes ago`;
  const hours = Math.round(mins / 60);
  if (hours < 36) return `${hours} hours ago`;
  return `${Math.round(hours / 24)} days ago`;
}

/** Two-letter country code -> flag emoji ("GB" -> 🇬🇧) */
function flagEmoji(code) {
  if (!/^[A-Z]{2}$/.test(code || '')) return '';
  return String.fromCodePoint(...[...code].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));
}

/** Wire up a search box: go to <target><imo>, or explain what is wrong. target is a path, or a function that returns one. */
function setupSearch(form, target = 'ship.html?imo=') {
  const input = form.querySelector('input');
  const hint = form.parentElement.querySelector('.search-hint');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const imo = cleanImo(input.value);
    if (!imo) {
      if (hint) hint.textContent = 'An IMO number has exactly 7 digits. It is on your contract and painted on the ship.';
      input.focus();
      return;
    }
    location.href = (typeof target === 'function' ? target() : target) + imo;
  });
}

const ICONS = {
  // Simple inline icons so the verdict never depends on colour alone (and needs no image download).
  blacklisted: '<svg class="icon" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18" fill="#b42318"/><rect x="9" y="17" width="22" height="6" rx="2" fill="#fff"/></svg>',
  restricted: '<svg class="icon" viewBox="0 0 40 40" aria-hidden="true"><path d="M20 3 38 36H2z" fill="#d99000"/><rect x="18" y="14" width="4" height="12" rx="2" fill="#fff"/><circle cx="20" cy="31" r="2.4" fill="#fff"/></svg>',
  not_listed: '<svg class="icon" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17" fill="none" stroke="#73838f" stroke-width="3"/><path d="m12 20 6 6 10-12" fill="none" stroke="#73838f" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  info: '<svg class="icon" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17" fill="none" stroke="#73838f" stroke-width="3"/><rect x="18" y="17" width="4" height="12" rx="2" fill="#73838f"/><circle cx="20" cy="11.5" r="2.4" fill="#73838f"/></svg>',
};

const LOGO = '<svg viewBox="0 0 64 64" width="30" height="30" aria-hidden="true"><rect width="64" height="64" rx="16" fill="#0a72c4"/><path d="M14 38h36l-6 12H20z" fill="#fff"/><path d="M30 12v22M30 14l14 18H30" stroke="#fff" stroke-width="4" fill="none" stroke-linejoin="round"/></svg>';

// Small line icons (drawn here so no icon font or image has to download).
const svg = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const UI = {
  back: svg('<path d="m14.5 5-7 7 7 7"/>'),
  share: svg('<circle cx="6" cy="12" r="2.4"/><circle cx="17.5" cy="5.5" r="2.4"/><circle cx="17.5" cy="18.5" r="2.4"/><path d="m8.2 10.8 7.1-4M8.2 13.2l7.1 4"/>'),
  arrow: svg('<path d="M7 17 17 7M9 7h8v8"/>'),
  home: svg('<path d="M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>'),
  ship: svg('<path d="M3 16.5 5 21h14l2-4.5-9-3zM6.5 14.6V9h11v5.6M10 9V5h4v4"/>'),
  globe: svg('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.8 3 2.8 15 0 18M12 3c-2.8 3-2.8 15 0 18"/>'),
  list: svg('<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>'),
  anchor: svg('<circle cx="12" cy="5" r="2"/><path d="M12 7v14M5 13a7 7 0 0 0 14 0M9 11h6"/>'),
  ban: svg('<circle cx="12" cy="12" r="9"/><path d="m5.6 5.6 12.8 12.8"/>'),
  flag: svg('<path d="M5 21V4M5 4h12l-2.5 4 2.5 4H5"/>'),
  pin: svg('<path d="M12 21s7-6.2 7-11a7 7 0 0 0-14 0c0 4.8 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>'),
  family: svg('<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17.3" cy="9.3" r="2.4"/><path d="M16.6 14.3c2.6.3 4.400 2.500 4.400 5.200"/>'),
  about: svg('<circle cx="12" cy="12" r="9"/><path d="M12 11v6"/><circle cx="12" cy="7.6" r=".6" fill="currentColor"/>'),
  search: svg('<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>'),
};

/** Share the current page (phone share sheet if there is one, otherwise copy the link). */
function sharePage(button) {
  const text = window.shareText || document.title;
  if (navigator.share) navigator.share({ title: 'Left Aboard', text, url: location.href }).catch(() => {});
  else if (navigator.clipboard) navigator.clipboard.writeText(`${text} ${location.href}`).then(() => { if (button.id === 'share') button.textContent = 'Link copied'; else button.title = 'Link copied'; });
}

/** The same header on every inner page: back, name, share, then the search pill. */
function renderTop(el, value = '', hint = '7 digits, on your contract and painted on the hull.') {
  el.innerHTML = `<div class="wrap">
    <div class="bar"><a class="round" href="index.html" aria-label="Back to the start page">${UI.back}</a>
      <a class="brand" href="index.html">${LOGO}<span>Left Aboard</span></a>
      <button class="round" type="button" aria-label="Share this page">${UI.share}</button></div>
    <form class="search" role="search" novalidate>
      <input type="text" inputmode="numeric" autocomplete="off" aria-label="Ship IMO number" placeholder="IMO number" value="${esc(value)}">
      <button type="submit">Check</button>
    </form>
    <p class="search-hint">${esc(hint)}</p></div>`;
  setupSearch(el.querySelector('form'));
  el.querySelector('button.round').addEventListener('click', (e) => sharePage(e.currentTarget));
}

/** Tab bar at the bottom of every page. Plain file links, so it also works inside the Capacitor app. */
function renderTabs(active) {
  const tab = (key, icon, href, label) => `<a href="${href}"${active === key ? ' class="on" aria-current="page"' : ''}>${UI[icon]}<span>${label}</span></a>`;
  const nav = document.createElement('nav');
  nav.className = 'tabs';
  nav.setAttribute('aria-label', 'Main');
  nav.innerHTML = tab('home', 'home', 'index.html', 'Home') + tab('ship', 'list', 'check.html', 'Ships')
    + `<a class="fab" href="check.html?new" aria-label="Check a ship">${UI.search}</a>`
    + tab('globe', 'globe', 'globe.html', 'Globe') + tab('about', 'about', 'about.html', 'About');
  document.body.appendChild(nav);
}
