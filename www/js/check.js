// Ship tab: the IMO search, plus India's list to browse by name for people who do not have the number yet.
// Only uses the team's original API: /api/india/list.
renderTop(document.getElementById('top'), '', '/ship/', '7 digits, on your contract and painted on the hull.');
renderTabs('ship');
const params = new URLSearchParams(location.search);
if (params.has('new')) document.querySelector('.search input').focus();

const PAGE = 30;                 // rows shown at a time, so phones do not render 278 rows at once
const lists = {};                // 'blacklisted' / 'restricted' -> API response, fetched once each
let current = params.get('list') === 'restricted' ? 'restricted' : 'blacklisted';
let shown = PAGE;
const listEl = document.getElementById('list');
const filterEl = document.getElementById('filter');
const moreEl = document.getElementById('more');

function draw() {
  const data = lists[current];
  const q = filterEl.value.trim().toLowerCase();
  const rows = data.ships.filter((s) => !q || s.name.toLowerCase().includes(q) || s.imo.includes(q));
  document.getElementById('count').textContent = q ? `${rows.length} of ${data.count} ships match` : `${data.count} ships`;
  listEl.innerHTML = rows.slice(0, shown).map((s) => `<li><a href="/ship/${esc(s.imo)}"><span><b>${esc(s.name)}</b>
    <small class="mono">IMO ${esc(s.imo)}</small><small>${s.flag && s.flag !== 'NA' ? ' · ' + esc(s.flag) : ''}</small></span><span class="go">${UI.arrow}</span></a></li>`).join('')
    || '<li><a><span>No ship with that name on this list. That is not proof it is safe.</span></a></li>';
  moreEl.hidden = rows.length <= shown;
  document.getElementById('src').textContent = `Source: ${data.source}${data.is_sample ? ' (demo data)' : ''}.`;
}

async function show(list) {
  current = list; shown = PAGE;
  for (const k of ['blacklisted', 'restricted']) {
    const b = document.getElementById('b-' + k);
    b.classList.toggle('on', k === list);
    b.setAttribute('aria-pressed', String(k === list));
  }
  try {
    if (!lists[list]) lists[list] = await (await fetch(`/api/india/list?list=${list}`)).json();
    draw();
  } catch {
    listEl.innerHTML = '<li><a><span>Could not load the list. Check your connection and try again.</span></a></li>';
  }
}
document.getElementById('b-blacklisted').addEventListener('click', () => show('blacklisted'));
document.getElementById('b-restricted').addEventListener('click', () => show('restricted'));
filterEl.addEventListener('input', () => { shown = PAGE; if (lists[current]) draw(); });
moreEl.addEventListener('click', () => { shown += PAGE; draw(); });
show(current);
