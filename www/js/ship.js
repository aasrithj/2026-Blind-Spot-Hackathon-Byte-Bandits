// Risk card: /ship/<imo>. One request to /api/check, then plain HTML.
// Order on the page: India's verdict first, then the evidence, then what to do.

const imoParam = document.body.dataset.imo || location.pathname.split('/').pop();
const cardEl = document.getElementById('card');
renderTop(document.getElementById('top'), imoParam);

const VERDICT_TEXT = {
  blacklisted: { title: 'Blacklisted by India', line: 'Indian crew may not be hired for this ship.' },
  restricted: { title: 'Restricted by India', line: 'An agency may not place Indian crew on this ship without written approval from the Director General of Shipping.' },
  not_listed: { title: "Not on India's lists", line: 'This is not proof the ship is safe.' },
};

function banner(level, title, line, src, extra = '') {
  return `<section class="verdict ${level}" role="status" aria-live="polite">${ICONS[level] || ICONS.info}
    <div class="title">${title}</div><div class="line">${line}</div>${src ? `<div class="src">${src}</div>` : ''}${extra}</section>`;
}
const row = (title, body, count = '') => `<section class="rowcard"><h3><span>${title}</span>${count ? `<span class="count">${count}</span>` : ''}</h3>${body}</section>`;
const demo = (isSample) => (isSample ? ' <span class="badge">Demo data</span>' : '');

// ---- pieces of the card ------------------------------------------------------------------
function verdictSection(d) {
  const t = VERDICT_TEXT[d.verdict.level];
  // Say which source produced the verdict: the order's annexure, or the ILO case count.
  let src;
  if (d.india.found) src = `Source: DGS Order 08/2026, Annexure-${d.india.annexure} · list dated ${niceDate(d.india.as_of)}${demo(d.india.is_sample)}`;
  else if (d.abandonments.count) src = `Source: ILO/IMO abandonment database (${d.abandonments.count} case${d.abandonments.count > 1 ? 's' : ''}), applied under DGS Order 08/2026${demo(d.abandonments.is_sample)}`;
  else src = `Checked: DGS Order 08/2026 (${niceDate(d.india.as_of)})${d.abandonments.is_sample ? '' : ` and our ILO/IMO snapshot (${niceDate(d.abandonments.as_of)})`}`;

  // Extra warning signs. They are shown next to India's verdict but never change it.
  const signs = [];
  const s = d.sanctions;
  if (s.sanctioned) signs.push(`<span class="sign bad">🚩 Sanctioned by ${s.by.map((b) => flagEmoji(b.code) || esc(b.country)).filter((v, i, a) => a.indexOf(v) === i).join(' ')}</span>`);
  if (s.shadow_fleet) signs.push('<span class="sign bad">🚩 On the shadow-fleet tracker</span>');
  const foc = d.flag.listed?.is_flag_of_convenience || d.flag.broadcast?.is_flag_of_convenience;
  if (foc) signs.push('<span class="sign warn">⚠️ Flag of convenience</span>');
  if (d.position.found && d.position.stationary && d.position.stationary_hours_observed >= 6) signs.push('<span class="sign warn">⏸ Not moving</span>');
  return banner(d.verdict.level, t.title, t.line, src, signs.length ? `<div class="signs" style="grid-column:1/-1">${signs.join('')}</div>` : '');
}

function shipSection(d) {
  const f = d.flag;
  const focNote = (x) => (x.is_flag_of_convenience ? ' <span class="warn-text">(flag of convenience ⚠️)</span>' : '');
  let flags = '';
  if (f.listed) flags += `<p>Flag: <b>${esc(f.listed.country)}</b>${focNote(f.listed)} <span class="src-note">· from ${esc(f.listed.from)}</span></p>`;
  if (f.broadcast && (!f.listed || f.broadcast.country.toLowerCase() !== f.listed.country.toLowerCase())) {
    flags += `<p>Flag it broadcasts now: <b>${esc(f.broadcast.country)}</b>${focNote(f.broadcast)} <span class="src-note">· from its radio identity; may be out of date</span></p>`;
  }
  if (!flags) flags = '<p class="src-note">Flag not known from our sources.</p>';
  const focHelp = (f.listed?.is_flag_of_convenience || f.broadcast?.is_flag_of_convenience)
    ? '<p class="src-note">A flag of convenience is a registry the ITF lists as open to owners from anywhere. 82% of ships abandoned in 2025 flew one (ITF). Many well-run ships do too.</p>' : '';
  return `<section class="rowcard"><div class="shipname">${esc(d.name || 'Name not in our sources')}</div>
    <p class="mono big">IMO ${esc(d.imo)}</p>${flags}${focHelp}</section>`;
}

function abandonmentSection(d) {
  const a = d.abandonments;
  let body = '';
  if (a.count) {
    body += `<ul>${a.cases.map((c) => `<li><b>${esc(niceDate(c.date))}</b> · ${esc(c.port || 'port not given')}${c.seafarers ? ` · ${esc(c.seafarers)} seafarers` : ''}
      ${c.status ? `<span class="status ${esc(String(c.status).toLowerCase())}">${esc(c.status)}</span>` : ''}</li>`).join('')}</ul>`;
  }
  if (d.india.found) {
    const when = d.india.abandonment_date ? niceDate(d.india.abandonment_date) : (d.india.date_note || 'date not given');
    body += `<p>Last case known to India's regulator: <b>${esc(d.india.port && d.india.port !== 'NA' ? d.india.port : 'port not given')}</b>, ${esc(when)}.${d.india.list === 'blacklisted' ? ' India says crews were abandoned on this ship more than once.' : ''}</p>`;
  }
  if (!a.count && !d.india.found) body += '<p>No case found in our sources.</p>';
  if (a.is_sample) body += '<p class="src-note">Our snapshot of the ILO/IMO database is not loaded yet, so case-by-case history is missing here. Search the official database by ship name.</p>';
  else body += `<p class="src-note">ILO/IMO snapshot taken ${esc(niceDate(a.as_of))}. Reports reach the database late, so recent cases may be missing.</p>`;
  body += '<a class="btn alt" href="https://wwwex.ilo.org/dyn/r/abandonment/seafarers/search?clear=6" target="_blank" rel="noopener">Open the ILO/IMO database</a>';
  const count = a.is_sample && !a.count ? '' : `${a.count} case${a.count === 1 ? '' : 's'}${demo(a.is_sample && a.count)}`;
  return row('Abandonment history', body, count);
}

function sanctionsSection(d) {
  const s = d.sanctions;
  if (!s.available) return row('Sanctions', '<p>Sanctions sources are unavailable right now. Showing what we have for the other checks.</p>');
  let body = '';
  if (s.sanctioned) {
    body += `<ul>${s.by.map((b) => `<li>${flagEmoji(b.code)} <b>Sanctioned by ${esc(b.country)}</b>${b.date ? ` since ${esc(niceDate(b.date))}` : ''}
      <br><span class="src-note">${esc(b.list)} · ${esc(b.program)}${b.name ? ` · listed as “${esc(b.name)}”` : ''}</span></li>`).join('')}</ul>`;
  } else body += '<p>Not on the US, UK or Canadian sanctions lists.</p>';
  if (s.gur) {
    body += `<p>Shadow fleet: <b class="${s.shadow_fleet ? 'bad-text' : ''}">${s.shadow_fleet ? 'yes' : 'no'}</b>, per Ukraine's shadow-fleet tracker (GUR), community extract.`;
    const others = s.gur.says_sanctioned_by.filter((w) => !['US', 'UK', 'Canada'].includes(w));
    if (others.length) body += ` The tracker also reports sanctions by: ${esc(others.join(', '))}.`;
    body += '</p>';
  } else body += '<p class="src-note">Not in Ukraine\'s shadow-fleet tracker (it covers tankers only).</p>';
  const missing = s.sources.filter((x) => !x.ok).map((x) => x.country);
  if (missing.length) body += `<p class="warn-text">Some sources are unavailable right now (${esc(missing.join(', '))}); showing what we have.</p>`;
  body += `<p class="src-note">Lists checked ${esc(ago(s.updated_at))}: United States (OFAC), United Kingdom, Canada. EU, Japan, Australia, New Zealand and UN lists are not yet included.</p>`;
  return row('Sanctions', body, s.sanctioned ? `${s.by.length} listing${s.by.length > 1 ? 's' : ''}` : '');
}

function movementSection(d) {
  const p = d.position;
  let body;
  if (p.found && p.from_recording) {
    body = `<p>Last recorded position: <span class="mono">${p.lat.toFixed(2)}, ${p.lon.toFixed(2)}</span> on ${esc(niceDate(p.last_seen))}. The live feed is not connected, so we cannot say whether it is moving.</p>`;
  } else if (p.found) {
    const speed = p.sog === null ? 'speed not reported' : `${p.sog.toFixed(1)} knots`;
    const state = p.stationary
      ? `<b>Stationary since we began tracking (${p.stationary_hours_observed} hours observed).</b> We cannot see further back than that.`
      : `<b>Moving</b> at ${speed}.`;
    body = `<p>${state}</p><p>Last heard ${esc(ago(p.last_seen))} at <span class="mono">${p.lat.toFixed(2)}, ${p.lon.toFixed(2)}</span>.</p>`;
  } else {
    body = `<p>No position for this ship. ${esc(p.note || '')}</p>`;
  }
  body += `<p class="src-note">Source: ${esc(p.source)}. Ships can switch their transponder off.</p>
    <a class="btn alt" href="/watch/${esc(d.imo)}">Family view: is it moving?</a>`;
  return row('Movement', body);
}

function nextSteps(d) {
  const listed = d.verdict.level !== 'not_listed';
  return row(listed ? 'What to do now' : 'Before you sign', `<ul class="contacts">
    ${listed ? '<li><b>Do not sign or pay anything yet.</b> Ask the agent for the Director General of Shipping\'s written approval for this ship.</li>' : ''}
    <li>Check that the IMO number on your contract matches the ship you will actually board.</li>
    <li>Ask to see the ship's financial security certificate. It pays wages and your ticket home if the owner disappears.</li>
    <li><a href="https://dgma.gov.in/crew-division/e-navik-grievance-redressal-mechanism" target="_blank" rel="noopener">DG Shipping: e-Navik grievance portal</a><small>India's regulator. Abandonment and repatriation complaints, open to seafarers and families.</small></li>
    <li><a href="https://itfseafarers.org/en/apps/look-ship-inspector-or-union" target="_blank" rel="noopener">ITF: find an inspector or union</a><small>International Transport Workers' Federation. Inspectors in ports worldwide.</small></li>
    <li><a href="https://www.seafarerhelp.org" target="_blank" rel="noopener">ISWAN SeafarerHelp</a><small>Free, confidential helpline for seafarers and families.</small></li>
  </ul><button class="btn" id="share" type="button">Share this result</button>`);
}

// ---- states ------------------------------------------------------------------------------
function showInvalid(typed) {
  const digits = String(typed || '').replace(/\D/g, '');
  const sevenButWrong = digits.length === 7;
  cardEl.innerHTML = banner('info',
    sevenButWrong ? 'This is not a real IMO number' : 'An IMO number has 7 digits',
    sevenButWrong ? 'The last digit is a check digit and it does not match, so there is a typing mistake or the number is false.' : `You entered ${digits.length} digit${digits.length === 1 ? '' : 's'}. Do not use the MMSI (9 digits) or the official number.`)
    + row('Where to find the IMO number', `<ul>
      <li>On your contract (Seafarer's Employment Agreement) and Form-1.</li>
      <li>On the ship's documents, such as the Certificate of Registry.</li>
      <li>Painted on the ship's hull at the bow or stern, as "IMO" and 7 digits.</li>
      <li>Ask your agent in writing. An agent who will not give it is a warning sign.</li></ul>
      ${sevenButWrong ? `<a class="btn alt" href="/ship/${digits}?force=1">Look it up anyway</a>` : ''}`);
  cardEl.removeAttribute('aria-busy');
}

function showCard(d) {
  let html = '';
  if (!d.imo_check_digit_ok) html += banner('info', 'Check this number', 'Its check digit does not match, so it may be mistyped. Results below are for the number as entered.');
  html += verdictSection(d) + shipSection(d) + abandonmentSection(d) + sanctionsSection(d) + movementSection(d) + nextSteps(d);
  html += `<p class="src-note" style="margin:12px 2px">Data as of: India's list ${esc(niceDate(d.india.as_of))} · sanctions ${esc(d.sanctions.updated_at ? ago(d.sanctions.updated_at) : 'not loaded')} · positions ${esc(d.position.mode)}. Not found ≠ safe.</p>`;
  cardEl.innerHTML = html;
  cardEl.removeAttribute('aria-busy');
  document.title = `${d.name || 'IMO ' + d.imo}: ${VERDICT_TEXT[d.verdict.level].title} | Left Aboard`;
  document.getElementById('share').addEventListener('click', (e) => {
    const url = `${location.origin}/ship/${d.imo}`;
    const text = `Left Aboard ship check: ${d.name || 'IMO ' + d.imo} — ${VERDICT_TEXT[d.verdict.level].title}.`;
    if (navigator.share) navigator.share({ title: 'Left Aboard', text, url }).catch(() => {});
    else if (navigator.clipboard) navigator.clipboard.writeText(`${text} ${url}`).then(() => { e.target.textContent = 'Link copied'; });
  });
}

async function load() {
  const imo = cleanImo(imoParam);
  const force = new URLSearchParams(location.search).has('force');
  if (!imo || (!isValidImo(imo) && !force)) return showInvalid(imoParam);
  try {
    const res = await fetch(`/api/check?imo=${imo}`);
    if (!res.ok) throw new Error(`API answered ${res.status}`);
    showCard(await res.json());
  } catch (err) {
    cardEl.innerHTML = banner('info', 'We could not reach the ship lists', 'Check your connection and try again. Nothing here means the ship is safe or unsafe.')
      + '<button class="btn" type="button" onclick="location.reload()">Try again</button>';
    cardEl.removeAttribute('aria-busy');
  }
}
load();
