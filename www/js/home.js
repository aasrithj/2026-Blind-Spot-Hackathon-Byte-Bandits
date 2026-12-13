setupSearch(document.getElementById('search'));
renderTabs('home');

(async () => {
  try {
    const sum = await getSummary();
    const total = sum.blacklisted + sum.restricted;

    const around = 2 * Math.PI * 46;
    document.getElementById('arc').style.strokeDasharray = `${(sum.blacklisted / total) * around} ${around}`;
    document.getElementById('total').textContent = total;
    document.getElementById('n-black').textContent = sum.blacklisted;
    document.getElementById('n-restr').textContent = sum.restricted;
    document.getElementById('ringcard').hidden = false;

    const orderYear = (sum.as_of || '').slice(0, 4);     // the order's own year is only part of a year
    const years = Object.keys(sum.per_year).filter((y) => y !== orderYear).sort();
    const most = Math.max(...years.map((y) => sum.per_year[y]));
    document.getElementById('bars').innerHTML = years.map((y) => `<div class="bar"><span class="n">${sum.per_year[y]}</span>
      <span class="col"><i style="height:${Math.max(6, (sum.per_year[y] / most) * 100)}%"></i></span><span class="y">${y}${y === orderYear ? '*' : ''}</span></div>`).join('');
    document.getElementById('chartcard').hidden = false;
  } catch { /* the search still works without the pictures */ }
})();
