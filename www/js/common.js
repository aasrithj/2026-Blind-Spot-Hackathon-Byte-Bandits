// Shared helpers for the lookup pages. No libraries, so these pages stay small on mobile data.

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

/** Wire up the search box in the top bar: go to /ship/<imo>, or explain what is wrong. */
function setupSearch(form, target = '/ship/') {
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
    location.href = target + imo;
  });
}

const ICONS = {
  // Simple inline icons so the verdict never depends on colour alone (and needs no image download).
  blacklisted: '<svg class="icon" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18" fill="#b42318"/><rect x="9" y="17" width="22" height="6" rx="2" fill="#fff"/></svg>',
  restricted: '<svg class="icon" viewBox="0 0 40 40" aria-hidden="true"><path d="M20 3 38 36H2z" fill="#d99000"/><rect x="18" y="14" width="4" height="12" rx="2" fill="#fff"/><circle cx="20" cy="31" r="2.4" fill="#fff"/></svg>',
  not_listed: '<svg class="icon" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17" fill="none" stroke="#73838f" stroke-width="3"/><path d="m12 20 6 6 10-12" fill="none" stroke="#73838f" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  info: '<svg class="icon" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17" fill="none" stroke="#73838f" stroke-width="3"/><rect x="18" y="17" width="4" height="12" rx="2" fill="#73838f"/><circle cx="20" cy="11.5" r="2.4" fill="#73838f"/></svg>',
};

const LOGO = '<svg viewBox="0 0 64 64" width="30" height="30" aria-hidden="true"><rect width="64" height="64" rx="14" fill="#f4a83a"/><path d="M14 38h36l-6 12H20z" fill="#071a2b"/><path d="M30 12v22M30 14l14 18H30" stroke="#071a2b" stroke-width="4" fill="none" stroke-linejoin="round"/></svg>';

/** The same top bar on every lookup page. */
function renderTop(el, value = '') {
  el.innerHTML = `<div class="wrap">
    <div class="bar"><a class="brand" href="/">${LOGO}<span>Left Aboard</span></a><nav><a href="/about">About &amp; limits</a></nav></div>
    <form class="search" role="search" novalidate>
      <input type="text" inputmode="numeric" autocomplete="off" aria-label="Ship IMO number" placeholder="IMO number" value="${esc(value)}">
      <button type="submit">Check</button>
    </form>
    <p class="search-hint">7 digits. It never changes, even if the ship's name does.</p></div>`;
  setupSearch(el.querySelector('form'));
}
