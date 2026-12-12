// Landing page. Only uses the team's original API: /api/india/list (for the two counts).
setupSearch(document.getElementById('search'));
renderTabs('home');

// How many ships India has listed, straight from the API so the numbers cannot go stale.
(async () => {
  try {
    const get = async (list) => (await (await fetch(`/api/india/list?list=${list}`)).json());
    const [black, restricted] = await Promise.all([get('blacklisted'), get('restricted')]);
    document.getElementById('stats').innerHTML =
      `<a class="stat bad" href="/check?list=blacklisted"><b>${black.count}</b><span>ships blacklisted by India</span></a>
       <a class="stat warn" href="/check?list=restricted"><b>${restricted.count}</b><span>ships restricted by India</span></a>`;
  } catch { /* the search still works without the counts */ }
})();
