// Family view: /watch/<imo>. One big answer to "is the ship still moving?", then India's verdict and contacts.
const imoParam = document.body.dataset.imo || location.pathname.split('/').pop();
const cardEl = document.getElementById('card');
renderTop(document.getElementById('top'), imoParam);
setupSearch(document.querySelector('.search'), '/watch/');

const INDIA_WORDS = {
  blacklisted: 'India has blacklisted this ship. Indian crew may not be hired for it.',
  restricted: 'India has restricted this ship. Indian crew may not be placed on it without special approval.',
  not_listed: "This ship is not on India's lists. That is not proof it is safe.",
};

function show(d) {
  const p = d.position;
  let answer, detail, map = '';
  if (p.found && !p.from_recording) {
    answer = p.stationary ? 'Not moving' : 'Moving';
    detail = p.stationary
      ? `Stationary since we began tracking (${p.stationary_hours_observed} hours observed). Ships also stop for normal reasons: waiting for a berth, loading, or anchoring.`
      : `Sailing at ${p.sog === null ? 'an unreported speed' : p.sog.toFixed(1) + ' knots'}.`;
    detail += ` Last heard ${ago(p.last_seen)}.`;
  } else if (p.found) {
    answer = 'Last seen ' + niceDate(p.last_seen);
    detail = 'The live feed is not connected right now, so this is a recorded position. We cannot say whether the ship is moving.';
  } else {
    answer = 'No position right now';
    detail = (p.note || '') + ' This alone does not mean something is wrong.';
  }
  if (p.found) {
    // Plain world map image with a dot: x from longitude, y from latitude.
    const x = ((p.lon + 180) / 360) * 100, y = ((90 - p.lat) / 180) * 100;
    map = `<div class="minimap" role="img" aria-label="World map with the ship at latitude ${p.lat.toFixed(1)}, longitude ${p.lon.toFixed(1)}">
      <img src="/img/earth-dark.jpg" alt=""><span class="dot" style="left:${x}%;top:${y}%"></span></div>
      <p class="src-note mono">${p.lat.toFixed(2)}, ${p.lon.toFixed(2)}</p>`;
  }
  cardEl.innerHTML = `
    <section class="rowcard"><div class="shipname">${esc(d.name || 'Ship')}</div><p class="mono">IMO ${esc(d.imo)}</p>
      <p class="answer" role="status" aria-live="polite">${esc(answer)}</p><p>${esc(detail)}</p>${map}</section>
    <section class="verdict ${d.verdict.level}">${ICONS[d.verdict.level]}<div class="line" style="font-weight:700">${esc(INDIA_WORDS[d.verdict.level])}</div>
      <div class="src"><a href="/ship/${esc(d.imo)}">See the full ship check</a></div></section>
    <section class="rowcard"><h3>If you are worried</h3><ul class="contacts">
      <li>Ask your relative: are wages being paid on time? Is there enough food and water? Does the crew have their passports?</li>
      <li><a href="https://dgma.gov.in/crew-division/e-navik-grievance-redressal-mechanism" target="_blank" rel="noopener">DG Shipping: e-Navik grievance portal</a><small>Families can file a complaint for a seafarer.</small></li>
      <li><a href="https://itfseafarers.org/en/apps/look-ship-inspector-or-union" target="_blank" rel="noopener">ITF: find an inspector or union</a></li>
      <li><a href="https://www.seafarerhelp.org" target="_blank" rel="noopener">ISWAN SeafarerHelp</a><small>Free, confidential helpline for seafarers and families.</small></li>
    </ul></section>`;
  cardEl.removeAttribute('aria-busy');
}

(async () => {
  const imo = cleanImo(imoParam);
  if (!imo || !isValidImo(imo)) {
    cardEl.innerHTML = `<section class="verdict info">${ICONS.info}<div class="title">Check the IMO number</div><div class="line">It has exactly 7 digits and is written on the seafarer's contract. Ask your relative to send a photo of it.</div></section>`;
    return cardEl.removeAttribute('aria-busy');
  }
  try {
    const res = await fetch(`/api/check?imo=${imo}`);
    if (!res.ok) throw new Error(res.status);
    show(await res.json());
  } catch {
    cardEl.innerHTML = `<section class="verdict info">${ICONS.info}<div class="title">We could not load this ship</div><div class="line">Check your connection and try again.</div></section>`;
    cardEl.removeAttribute('aria-busy');
  }
})();
