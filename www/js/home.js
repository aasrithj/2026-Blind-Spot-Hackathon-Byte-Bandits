// Home page: the search, a ring with India's two counts, and a bar chart of abandonments by year.
// Both pictures are drawn from one tiny file (data/summary.json, made from India's list by `npm run build:data`).
setupSearch(document.getElementById('search'));
renderTabs('home');

(async () => {
  try {
    const sum = await getSummary();
    const total = sum.blacklisted + sum.restricted;

    // Ring: the red arc is the blacklisted share; the rest of the ring is the restricted share.
    const around = 2 * Math.PI * 46;
    document.getElementById('arc').style.strokeDasharray = `${(sum.blacklisted / total) * around} ${around}`;
    document.getElementById('total').textContent = total;
    document.getElementById('n-black').textContent = sum.blacklisted;
    document.getElementById('n-restr').textContent = sum.restricted;
    document.getElementById('ringcard').hidden = false;

    // Bars: how many listed ships had their crew abandoned in each year, from the date in India's order.
    const years = Object.keys(sum.per_year).sort();
    const most = Math.max(...Object.values(sum.per_year));
    const orderYear = (sum.as_of || '').slice(0, 4);     // the order's own year is only part of a year
    document.getElementById('bars').innerHTML = years.map((y) => `<div class="bar"><span class="n">${sum.per_year[y]}</span>
      <span class="col"><i style="height:${Math.max(6, (sum.per_year[y] / most) * 100)}%"></i></span><span class="y">${y}${y === orderYear ? '*' : ''}</span></div>`).join('');
    document.getElementById('chartnote').textContent = `Ships on India's list.${years.includes(orderYear) ? ` *${orderYear} is to ${niceDate(sum.as_of).replace(/^\d+ /, '')} only.` : ''}${sum.dates_unreadable ? ` ${sum.dates_unreadable} dates are unreadable in the order.` : ''}`;
    document.getElementById('chartcard').hidden = false;
  } catch { /* the search still works without the pictures */ }
})();
