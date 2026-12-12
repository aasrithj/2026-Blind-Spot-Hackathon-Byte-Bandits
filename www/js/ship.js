// Ship page: ship.html?imo=<number>. One call to getCheck() (js/data.js), then plain HTML.
// Order on the page: India's verdict first, then the evidence, then what to do.
// Anything we have no data for (for example ship movement without a position feed) is left out
// instead of shown as an empty box.

const imoParam = new URLSearchParams(location.search).get('imo') || '';
const cardEl = document.getElementById('card');
renderTop(document.getElementById('top'), imoParam);
renderTabs('ship');

const VERDICT_TEXT = {
  blacklisted: { title: 'Blacklisted by India', line: 'Indian crew may not be hired for this ship.' },
  restricted: { title: 'Restricted by India', line: 'Indian crew may not be placed on this ship without written approval from the Director General of Shipping.' },
  not_listed: { title: "Not on India's lists", line: 'This is not proof the ship is safe.' },
};
const COUNTRY_SHORT = { US: 'US', GB: 'UK', CA: 'Canada' };

function banner(level, title, line, src) {
  return `<section class="verdict ${level}" id="sec-india" role="status" aria-live="polite">${ICONS[level] || ICONS.info}
    <div class="title">${title}</div><div class="line">${line}</div>${src ? `<div class="src">${src}</div>` : ''}</section>`;
}
const row = (title, body, count = '', id = '') => `<section class="rowcard"${id ? ` id="${id}"` : ''}><h3><span>${title}</span>${count ? `<span class="count">${count}</span>` : ''}</h3>${body}</section>`;
// ILO cases only count when a real snapshot is loaded; the sample cases that ship with the repo are ignored here.
const realCases = (d) => (d.abandonments.is_sample ? [] : d.abandonments.cases);
const hasMovement = (d) => d.position.mode && d.position.mode !== 'none';

// ---- pieces of the page ------------------------------------------------------------------
function verdictSection(d) {
  const t = VERDICT_TEXT[d.verdict.level];
  const src = d.india.found
    ? `DGS Order 08/2026, Annexure-${d.india.annexure} · ${niceDate(d.india.as_of)}`
    : `Checked against DGS Order 08/2026 · ${niceDate(d.india.as_of)}`;
  return banner(d.verdict.level, t.title, t.line, src);
}

// Tiles under the verdict, one per extra check. They sit next to India's verdict but never change it.
// "None found" is grey, never green: it means not found in our sources, not safe.
function tiles(d) {
  const tile = (cls, icon, value, label, to) => `<a class="tile ${cls}" href="#${to}"><span class="ic">${icon}</span>
    <span class="val">${value}</span><span class="lab">${label}</span><span class="go">${UI.arrow}</span></a>`;
  const s = d.sanctions, p = d.position, cases = realCases(d);
  const aband = cases.length ? ['bad', `${cases.length} case${cases.length > 1 ? 's' : ''}`] : d.india.found ? ['warn', 'On record'] : ['none', 'None found'];
  let sanc = ['none', 'None found'];
  if (!s.available) sanc = ['none', 'Unavailable'];
  else if (s.sanctioned) sanc = ['bad', [...new Set(s.by.map((b) => COUNTRY_SHORT[b.code] || b.country))].join(', ')];
  else if (s.shadow_fleet) sanc = ['bad', 'Shadow fleet'];
  const f = d.flag.broadcast || d.flag.listed;
  let html = tile(aband[0], UI.anchor, aband[1], 'Abandonment', 'sec-abandon') + tile(sanc[0], UI.ban, sanc[1], 'Sanctions', 'sec-sanctions');
  if (f) html += tile(f.is_flag_of_convenience ? 'warn' : '', UI.flag, esc(f.country), f.is_flag_of_convenience ? 'Flag of convenience' : 'Flag', 'sec-ship');
  if (hasMovement(d)) {
    let move = ['none', 'No position'];
    if (p.found && p.from_recording) move = ['none', 'Last seen'];
    else if (p.found) move = p.stationary ? ['warn', 'Not moving'] : ['', 'Moving'];
    html += tile(move[0], UI.pin, move[1], 'Movement', 'sec-move');
  }
  return `<div class="tiles">${html}</div>`;
}

function shipSection(d) {
  const f = d.flag;
  let flags = '';
  if (f.listed) flags += `<p>Flag: <b>${esc(f.listed.country)}</b>${f.listed.is_flag_of_convenience ? ' <span class="warn-text">· flag of convenience</span>' : ''}</p>`;
  if (f.broadcast && (!f.listed || f.broadcast.country.toLowerCase() !== f.listed.country.toLowerCase())) {
    flags += `<p>Flag it broadcasts now: <b>${esc(f.broadcast.country)}</b>${f.broadcast.is_flag_of_convenience ? ' <span class="warn-text">· flag of convenience</span>' : ''}</p>`;
  }
  const focHelp = (f.listed?.is_flag_of_convenience || f.broadcast?.is_flag_of_convenience)
    ? '<p class="src-note">A registry open to owners from anywhere (ITF list). 82% of ships abandoned in 2025 flew one. Many well-run ships do too.</p>' : '';
  return `<section class="rowcard" id="sec-ship"><div class="shipname">${esc(d.name || 'Name not in our sources')}</div>
    <p class="mono imo">IMO ${esc(d.imo)}</p>${flags}${focHelp}</section>`;
}

function abandonmentSection(d) {
  const cases = realCases(d);
  let body = '';
  if (cases.length) {
    body += `<ul>${cases.map((c) => `<li><b>${esc(niceDate(c.date))}</b> · ${esc(c.port || 'port not given')}${c.seafarers ? ` · ${esc(c.seafarers)} seafarers` : ''}
      ${c.status ? `<span class="status ${esc(String(c.status).toLowerCase())}">${esc(c.status)}</span>` : ''}</li>`).join('')}</ul>`;
  }
  if (d.india.found) {
    const when = d.india.abandonment_date ? niceDate(d.india.abandonment_date) : (d.india.date_note || 'date not given');
    body += `<p>India's order records a crew abandoned at <b>${esc(d.india.port && d.india.port !== 'NA' ? d.india.port : 'a port not given')}</b>, ${esc(when)}.${d.india.list === 'blacklisted' ? ' It says this happened more than once.' : ''}</p>`;
  }
  if (!cases.length && !d.india.found) body += "<p>None found in India's order. Newer cases are in the international database.</p>";
  body += '<a class="btn alt" href="https://wwwex.ilo.org/dyn/r/abandonment/seafarers/search?clear=6" target="_blank" rel="noopener">Search the ILO/IMO database</a>';
  return row('Abandonment', body, cases.length ? `${cases.length}` : '', 'sec-abandon');
}

function sanctionsSection(d) {
  const s = d.sanctions;
  if (!s.available) return row('Sanctions', '<p>Sanctions lists are unavailable right now.</p>', '', 'sec-sanctions');
  let body = '';
  if (s.sanctioned) {
    body += `<ul>${s.by.map((b) => `<li><b>${esc(b.country)}</b>${b.date ? ` · since ${esc(niceDate(b.date))}` : ''}
      <br><span class="src-note">${esc(b.program)}${b.name ? ` · listed as “${esc(b.name)}”` : ''}</span></li>`).join('')}</ul>`;
  } else body += '<p>Not on the US, UK or Canadian lists.</p>';
  if (s.gur) {
    const others = s.gur.says_sanctioned_by.filter((w) => !['US', 'UK', 'Canada'].includes(w));
    body += `<p>${s.shadow_fleet ? '<b class="bad-text">On Ukraine\'s shadow-fleet tracker.</b>' : "On Ukraine's tanker tracker, not marked shadow fleet."}${others.length ? ` It also reports sanctions by ${esc(others.join(', '))}.` : ''}</p>`;
  }
  body += `<p class="src-note">Checked: US (OFAC), UK and Canada lists, updated ${esc(niceDate(s.updated_at))}. EU and UN lists are not included.</p>`;
  return row('Sanctions', body, s.sanctioned ? `${s.by.length}` : '', 'sec-sanctions');
}

function movementSection(d) {
  if (!hasMovement(d)) return '';
  const p = d.position;
  let body;
  if (p.found && p.from_recording) {
    body = `<p>Last recorded at <span class="mono">${p.lat.toFixed(2)}, ${p.lon.toFixed(2)}</span> on ${esc(niceDate(p.last_seen))}.</p>`;
  } else if (p.found) {
    body = p.stationary
      ? `<p><b>Not moving</b> for the ${p.stationary_hours_observed} hours we have watched. We cannot see further back.</p>`
      : `<p><b>Moving</b>${p.sog === null ? '' : ` at ${p.sog.toFixed(1)} knots`}.</p>`;
    body += `<p class="src-note">Last heard ${esc(ago(p.last_seen))} at <span class="mono">${p.lat.toFixed(2)}, ${p.lon.toFixed(2)}</span>.</p>`;
  } else {
    body = '<p>Not heard on the position feed yet. Ships can switch their transponder off.</p>';
  }
  return row('Movement', body + '<p class="src-note">Source: aisstream.io, a free feed with gaps.</p>', '', 'sec-move');
}

function nextSteps(d) {
  const listed = d.verdict.level !== 'not_listed';
  return row(listed ? 'What to do now' : 'Before you sign', `<ul class="contacts">
    ${listed ? '<li><b>Do not sign or pay anything yet.</b> Ask the agent for the Director General of Shipping\'s written approval.</li>' : ''}
    <li>Check the IMO number on your contract matches the ship you will board.</li>
    <li>Ask to see the ship's financial security certificate. It pays your wages and ticket home if the owner disappears.</li>
    <li><a href="https://dgma.gov.in/crew-division/e-navik-grievance-redressal-mechanism" target="_blank" rel="noopener">DG Shipping: e-Navik grievance portal</a><small>For seafarers and families.</small></li>
    <li><a href="https://itfseafarers.org/en/apps/look-ship-inspector-or-union" target="_blank" rel="noopener">ITF: find an inspector or union</a></li>
    <li><a href="https://www.seafarerhelp.org" target="_blank" rel="noopener">ISWAN SeafarerHelp</a><small>Free, confidential helpline.</small></li>
  </ul><button class="btn" id="share" type="button">Share this result</button>`);
}

// ---- states ------------------------------------------------------------------------------
function showInvalid(typed) {
  const digits = String(typed || '').replace(/\D/g, '');
  const sevenButWrong = digits.length === 7;
  cardEl.innerHTML = banner('info',
    sevenButWrong ? 'Not a real IMO number' : 'An IMO number has 7 digits',
    sevenButWrong ? 'The last digit is a check digit and it does not match. Look for a typing mistake.' : 'Not the MMSI (9 digits) or the official number.')
    + row('Where to find it', `<ul>
      <li>On your contract and Form-1.</li>
      <li>Painted on the hull, as "IMO" and 7 digits.</li>
      <li>Ask your agent in writing. An agent who will not give it is a warning sign.</li></ul>
      ${sevenButWrong ? `<a class="btn alt" href="ship.html?imo=${digits}&force=1">Look it up anyway</a>` : ''}
      <a class="btn alt" href="check.html">Find the ship by name</a>`);
  cardEl.removeAttribute('aria-busy');
}

function showCard(d) {
  cardEl.innerHTML = verdictSection(d) + tiles(d) + shipSection(d) + abandonmentSection(d) + sanctionsSection(d) + movementSection(d) + nextSteps(d)
    + '<p class="src-note" style="margin:14px 6px">Not found never means safe. A student project, not legal advice. <a href="about.html">Sources and limits</a></p>';
  cardEl.removeAttribute('aria-busy');
  document.title = `${d.name || 'IMO ' + d.imo}: ${VERDICT_TEXT[d.verdict.level].title} | Left Aboard`;
  window.shareText = `Left Aboard ship check: ${d.name || 'IMO ' + d.imo} — ${VERDICT_TEXT[d.verdict.level].title}.`;
  document.getElementById('share').addEventListener('click', (e) => sharePage(e.currentTarget));
}

async function load() {
  const imo = cleanImo(imoParam);
  const force = new URLSearchParams(location.search).has('force');
  if (!imo || (!isValidImo(imo) && !force)) return showInvalid(imoParam);
  try {
    showCard(await getCheck(imo));
  } catch (err) {
    cardEl.innerHTML = banner('info', 'Could not load the ship lists', 'Check your connection and try again.')
      + '<button class="btn" type="button" onclick="location.reload()">Try again</button>';
    cardEl.removeAttribute('aria-busy');
  }
}
load();
