/* Left Aboard — check a ship before you sign.
   All data is bundled in ./data (built by scripts/build-data.mjs), so a lookup works offline. */

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const LISTS = {
    us_ofac_sdn: 'United States (OFAC)',
    us_trade_csl: 'United States (trade screening list)',
    eu_sanctions_map: 'European Union',
    eu_journal_sanctions: 'European Union',
    eu_fsf: 'European Union',
    gb_fcdo_sanctions: 'United Kingdom',
    ca_dfatd_sema_sanctions: 'Canada',
    ch_seco_sanctions: 'Switzerland',
    fr_tresor_gels_avoir: 'France',
    mc_fund_freezes: 'Monaco',
    be_fod_sanctions: 'Belgium',
    un_1718_vessels: 'United Nations (North Korea sanctions)',
    ua_war_sanctions: 'Ukraine (war and sanctions list)',
    kp_rusi_reports: 'RUSI reports on North Korea-linked shipping',
    us_cbp_forced_labor: 'United States (forced labour orders)',
    ae_local_terrorists: 'United Arab Emirates',
};
const DETENTIONS = {
    tokyo_mou_detention: 'Asia-Pacific (Tokyo MoU)',
    ext_tokyo_mou_psc: 'Asia-Pacific (Tokyo MoU)',
    black_sea_mou_detention: 'Black Sea MoU',
    abuja_mou_detention: 'West and Central Africa (Abuja MoU)',
    ext_abuja_mou_psc: 'West and Central Africa (Abuja MoU)',
    paris_mou_banned: 'Europe (Paris MoU) — banned from ports',
};

const cache = {};
const load = (name) => (cache[name] ||= fetch(`./data/${name}.json`).then((r) => {
    if (!r.ok) throw new Error(`Could not load ${name}`);
    return r.json();
}));

function imoValid(s) {
    if (!/^\d{7}$/.test(s)) return false;
    const d = [...s].map(Number);
    return (d[0] * 7 + d[1] * 6 + d[2] * 5 + d[3] * 4 + d[4] * 3 + d[5] * 2) % 10 === d[6];
}

function flagName(code) {
    if (!code) return '';
    if (code.length !== 2) return code;
    try { return new Intl.DisplayNames(['en'], { type: 'region' }).of(code.toUpperCase()) || code; } catch { return code.toUpperCase(); }
}

function niceDate(rec) {
    if (rec.d) {
        const [y, m] = rec.d.split('-');
        return new Date(Date.UTC(+y, +m - 1, 1)).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
    }
    if (rec.dn) return `${rec.dn} (the year is partly unreadable in the official scan)`;
    return 'date not given';
}

const day = (iso) => new Date(iso + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const uniq = (a) => [...new Set(a)];

function card(level, title, body) {
    const icon = { red: '!', amber: '!', none: '–', info: 'i' }[level];
    return `<article class="card ${level}"><span class="icon" aria-hidden="true">${icon}</span><h3>${title}</h3>${body}</article>`;
}

function render(imo, india, sanc, meta) {
    const risks = sanc ? sanc.r : [];
    const sanctioned = risks.includes('sanction');
    const shadow = risks.includes('mare.shadow');
    const watch = risks.includes('poi') && !sanctioned && !shadow;
    const detained = risks.includes('mare.detained') || risks.includes('reg.warn');
    const name = (india && india.n) || (sanc && sanc.n) || '';
    const flag = (india && india.f && india.f !== 'NA' ? india.f : '') || flagName(sanc && sanc.f);

    // Verdict
    let v;
    if (india && india.l === 'blacklisted') {
        v = ['red', 'Do not sign', 'India has blacklisted this ship', 'Crew have been abandoned on it more than once. Recruitment agencies are not allowed to place Indian seafarers on this ship.'];
    } else if (india) {
        v = ['red', 'Do not sign', 'India has restricted this ship', 'It is linked to a crew abandonment. An agency may not place you on it unless the Director General of Shipping has approved it in writing.'];
    } else if (sanctioned || shadow) {
        v = ['red', 'Serious warning', shadow ? 'This ship is listed as part of the "shadow fleet"' : 'This ship is under sanctions', 'Sanctioned ships often cannot pay crew through banks, get insurance, or enter many ports. Crews on these ships are abandoned far more often.'];
    } else if (watch || detained) {
        v = ['amber', 'Be careful', detained ? 'This ship has been detained by port inspectors' : 'This ship is on a watch list', 'This does not mean it will be abandoned, but ask questions before you sign.'];
    } else {
        v = ['grey', 'No warning found', 'This ship is not on the lists we check', 'That is not a guarantee. New cases appear every month and our lists can be out of date. Do the extra checks below.'];
    }

    let h = `<div class="ship"><b>${esc(name || 'Ship')}</b><span>IMO ${esc(imo)}</span>${flag ? `<span>Flag: ${esc(flag)}</span>` : ''}</div>`;
    h += `<div class="verdict ${v[0]}"><div class="tag">${v[1]}</div><h2>${v[2]}</h2><p>${v[3]}</p></div>`;

    // 1. India
    if (india) {
        h += card('red', india.l === 'blacklisted' ? 'On India\'s blacklist' : 'On India\'s restricted list',
            `<p>Listed in ${esc(meta.india.order)} (14 May 2026) under the name <b>${esc(india.n)}</b>. The restriction follows the IMO number, so a new name does not remove it.</p>
             <p class="src">Source: Directorate General of Shipping, Annexure ${india.l === 'blacklisted' ? 'II' : 'I'}.</p>`);
    } else {
        h += card('none', 'Not on India\'s list', `<p>Not among the ${meta.india.total} ships in ${esc(meta.india.order)}.</p>`);
    }

    // 2. Abandonment
    if (india) {
        const port = india.p && india.p !== 'NA' ? esc(india.p) : 'port not given';
        h += card('red', 'Crew abandoned before',
            `<p>Last case known to India's regulator: <b>${port}</b>, ${esc(niceDate(india))}.${india.l === 'blacklisted' ? ' This ship has had more than one case.' : ''}</p>
             <a class="btnlink alt" href="https://wwwex.ilo.org/dyn/r/abandonment/seafarers/search?clear=6" target="_blank" rel="noopener">See cases in the ILO database</a>`);
    } else {
        h += card('info', 'Abandonment history: check the ILO database',
            `<p>We found no case in India's list. The international database has newer cases that we cannot load automatically yet. Search it by ship name. It takes a minute.</p>
             <a class="btnlink alt" href="https://wwwex.ilo.org/dyn/r/abandonment/seafarers/search?clear=6" target="_blank" rel="noopener">Open the ILO abandonment database</a>`);
    }

    // 3. Sanctions / shadow fleet
    const lists = sanc ? uniq(sanc.d.filter((d) => LISTS[d]).map((d) => LISTS[d])) : [];
    if (sanctioned || shadow || watch) {
        h += card(watch ? 'amber' : 'red', shadow ? 'Sanctioned: shadow fleet' : sanctioned ? 'Under sanctions' : 'On a watch list',
            `<p>Listed${sanc.n && sanc.n !== name ? ` as <b>${esc(sanc.n)}</b>` : ''} by:</p><ul>${lists.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>
             <a class="btnlink alt" href="https://www.opensanctions.org/entities/${encodeURIComponent(sanc.u)}/" target="_blank" rel="noopener">See the listing</a>`);
    } else {
        h += card('none', 'Not on sanctions lists', `<p>Not found among ${meta.sanctions.sanctioned.toLocaleString('en-IN')} sanctioned ships (lists updated ${esc(day(meta.sanctions.fetched))}).</p>`);
    }

    // 4. Detentions
    if (detained) {
        const where = uniq(sanc.d.filter((d) => DETENTIONS[d]).map((d) => DETENTIONS[d]));
        h += card('amber', 'Detained by port inspectors',
            `<p>Inspectors hold a ship in port only for serious problems, such as unsafe equipment, unpaid wages or bad living conditions.</p>${where.length ? `<ul>${where.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>` : ''}`);
    } else {
        h += card('none', 'No port detentions found', '<p>Not in the detention lists we hold (Asia-Pacific, Black Sea, West Africa, and Europe\'s banned list).</p>');
    }

    // 5. Movement
    h += card('info', 'Is the ship moving?',
        `<p>Look at its live position. If it has been in the same place for months, or its position is switched off, ask why before you sign.</p>
         <a class="btnlink" href="https://www.vesselfinder.com/vessels/details/${imo}" target="_blank" rel="noopener">See position on VesselFinder</a>`);

    // Next steps
    const danger = v[0] === 'red';
    h += `<div class="next"><h3>${danger ? 'What to do now' : 'Before you sign'}</h3><ol>
        ${danger ? '<li>Do not sign or pay any money until you have spoken to DG Shipping or the ITF.</li>' : ''}
        ${india ? '<li>Ask the agent for the Director General\'s written approval for this ship. Without it, the placement is not allowed.</li>' : ''}
        <li>Check that the IMO number on your contract is the same as the ship you will actually board.</li>
        <li>Ask for the ship's financial security certificate (it pays for wages and your ticket home if the owner disappears).</li>
        <li>Check that your agent has a valid RPSL licence on the DG Shipping website.</li>
        <li>Send this result to your family.</li></ol>
        <a class="btnlink" href="#" id="share">Share this result</a></div>`;

    $('#result').innerHTML = h;
    $('#intro').hidden = true;
    $('#share').addEventListener('click', (e) => {
        e.preventDefault();
        const url = `${location.origin}${location.pathname}?imo=${imo}`;
        const text = `Left Aboard ship check — ${name || 'IMO ' + imo}: ${v[2]}.`;
        if (navigator.share) navigator.share({ title: 'Left Aboard', text, url }).catch(() => {});
        else if (navigator.clipboard) navigator.clipboard.writeText(`${text} ${url}`).then(() => { e.target.textContent = 'Link copied'; });
    });
}

function message(level, tag, title, text) {
    $('#result').innerHTML = `<div class="verdict ${level}"><div class="tag">${tag}</div><h2>${title}</h2><p>${text}</p></div>`;
}

async function checkImo(imo) {
    const [india, shard, meta] = await Promise.all([load('india'), load('s' + imo[6]), load('meta')]);
    render(imo, india[imo], shard[imo], meta);
    history.replaceState(null, '', `?imo=${imo}`);
    $('#result').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

async function searchName(q) {
    const needle = q.toLowerCase();
    const [india, ...shards] = await Promise.all([load('india'), ...Array.from({ length: 10 }, (_, i) => load('s' + i))]);
    const found = new Map();
    for (const [imo, r] of Object.entries(india)) {
        if (r.n.toLowerCase().includes(needle)) found.set(imo, { n: r.n, f: r.f, pill: ['red', r.l === 'blacklisted' ? 'Blacklisted' : 'Restricted'] });
    }
    for (const s of shards) {
        for (const [imo, r] of Object.entries(s)) {
            if (found.has(imo) || !r.n.toLowerCase().includes(needle)) continue;
            const bad = r.r.includes('sanction') || r.r.includes('mare.shadow');
            found.set(imo, { n: r.n, f: flagName(r.f), pill: bad ? ['red', 'Sanctioned'] : ['amber', 'Warning'] });
        }
    }
    const all = [...found.entries()].sort((a, b) => (a[1].n.toLowerCase() === needle ? -1 : 0) - (b[1].n.toLowerCase() === needle ? -1 : 0) || a[1].n.localeCompare(b[1].n));
    if (!all.length) {
        message('grey', 'No match', `No listed ship is called "${esc(q)}"`,
            'Ships change names often, so a name search can miss a listed ship. Ask for the 7-digit IMO number and check that instead.');
        return;
    }
    const shown = all.slice(0, 30);
    $('#result').innerHTML = `<h2>${all.length} listed ship${all.length > 1 ? 's' : ''} match "${esc(q)}"</h2>
        <p class="try" style="margin:0 0 12px">Several ships can share a name. Pick the one whose IMO number matches your contract.</p>
        <ul class="matches">${shown.map(([imo, r]) => `<li><button data-imo="${imo}"><b>${esc(r.n)}</b><span class="pill ${r.pill[0]}">${r.pill[1]}</span><small>IMO ${imo}${r.f && r.f !== 'NA' ? ' · ' + esc(r.f) : ''}</small></button></li>`).join('')}</ul>
        ${all.length > shown.length ? `<p class="try">Showing the first ${shown.length}. Type more of the name to narrow it down.</p>` : ''}`;
    $('#intro').hidden = true;
}

async function run(raw) {
    const q = raw.trim();
    if (!q) return;
    $('#q').value = q;
    const digits = q.replace(/^imo[\s:.\-]*/i, '').replace(/[\s\-]/g, '');
    try {
        if (/^\d+$/.test(digits)) {
            if (digits.length !== 7) {
                message('grey', 'Check the number', 'An IMO number has exactly 7 digits', `You typed ${digits.length}. Do not use the MMSI (9 digits) or the official number.`);
            } else if (!imoValid(digits)) {
                message('amber', 'Check the number', 'This is not a real IMO number', 'The last digit does not match the rest, so there is a typing mistake or the number is false. Check it against your contract. If the agent gave you this number, ask again in writing.');
            } else {
                await checkImo(digits);
            }
        } else if (q.length < 3) {
            message('grey', 'Too short', 'Type at least 3 letters of the name', 'Or type the 7-digit IMO number, which is more reliable.');
        } else {
            await searchName(q);
        }
    } catch (err) {
        console.error(err);
        message('grey', 'Something went wrong', 'We could not load the ship lists', 'Check your connection and try again.');
    }
}

$('#form').addEventListener('submit', (e) => { e.preventDefault(); run($('#q').value); });
document.addEventListener('click', (e) => {
    const chip = e.target.closest('[data-q]');
    if (chip) return run(chip.dataset.q);
    const m = e.target.closest('[data-imo]');
    if (m) return run(m.dataset.imo);
});

load('meta').then((m) => {
    $('#india-count').textContent = m.india.total;
    $('#sources').textContent = `Sources: Directorate General of Shipping, ${m.india.order} (14 May 2026) · OpenSanctions maritime data, CC BY-NC (updated ${day(m.sanctions.fetched)}).`;
}).catch(() => {});

const preset = new URLSearchParams(location.search).get('imo');
if (preset) run(preset);
