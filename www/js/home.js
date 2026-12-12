// Home page: the search, a ring with India's two counts, and a bar chart of abandonments by year.
// Both pictures are drawn from India's list (getIndiaList in js/data.js), so they cannot go stale.
setupSearch(document.getElementById('search'));
renderTabs('home');

(async () => {
  try {
    const [black, restricted] = await Promise.all([getIndiaList('blacklisted'), getIndiaList('restricted')]);
    const total = black.count + restricted.count;

    // Ring: the red arc is the blacklisted share; the rest of the ring is the restricted share.
    const around = 2 * Math.PI * 46;
    document.getElementById('arc').style.strokeDasharray = `${(black.count / total) * around} ${around}`;
    document.getElementById('total').textContent = total;
    document.getElementById('n-black').textContent = black.count;
    document.getElementById('n-restr').textContent = restricted.count;
    document.getElementById('ringcard').hidden = false;

    // Bars: how many listed ships had their crew abandoned in each year, from the date in India's order.
    const perYear = {};
    let noYear = 0;
    for (const s of [...black.ships, ...restricted.ships]) {
      if (s.abandonment_date) perYear[s.abandonment_date.slice(0, 4)] = (perYear[s.abandonment_date.slice(0, 4)] || 0) + 1;
      else noYear++;
    }
    const years = Object.keys(perYear).sort();
    const most = Math.max(...Object.values(perYear));
    const orderYear = (black.as_of || '').slice(0, 4);     // the order's own year is only part of a year
    document.getElementById('bars').innerHTML = years.map((y) => `<div class="bar"><span class="n">${perYear[y]}</span>
      <span class="col"><i style="height:${Math.max(6, (perYear[y] / most) * 100)}%"></i></span><span class="y">${y}${y === orderYear ? '*' : ''}</span></div>`).join('');
    document.getElementById('chartnote').textContent = `Ships on India's list.${years.includes(orderYear) ? ` *${orderYear} is to ${niceDate(black.as_of).replace(/^\d+ /, '')} only.` : ''}${noYear ? ` ${noYear} dates are unreadable in the order.` : ''}`;
    document.getElementById('chartcard').hidden = false;
  } catch { /* the search still works without the pictures */ }
})();
