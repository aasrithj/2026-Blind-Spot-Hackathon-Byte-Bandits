// Landing page. Only uses the team's original API: /api/india/list (for the two counts).
// The tab bar's "Ship", "Family" and search buttons arrive here as /?go=ship or /?go=watch.
const go = new URLSearchParams(location.search).get('go');
const family = go === 'watch';
if (family) {
  document.getElementById('headline').textContent = 'Is their ship still moving?';
  document.getElementById('sub').textContent = "Type the IMO number from your relative's contract.";
}
setupSearch(document.getElementById('search'), family ? '/watch/' : '/ship/');
renderTabs(family ? 'family' : go === 'ship' ? 'ship' : 'home');
if (go) document.getElementById('imo').focus();

// How many ships India has listed, straight from the API so the numbers cannot go stale.
(async () => {
  try {
    const get = async (list) => (await (await fetch(`/api/india/list?list=${list}`)).json());
    const [black, restricted] = await Promise.all([get('blacklisted'), get('restricted')]);
    document.getElementById('stats').innerHTML =
      `<div class="stat bad"><b>${black.count}</b><span>ships blacklisted by India</span></div>
       <div class="stat warn"><b>${restricted.count}</b><span>ships restricted by India</span></div>`;
  } catch { /* the search still works without the counts */ }
})();
