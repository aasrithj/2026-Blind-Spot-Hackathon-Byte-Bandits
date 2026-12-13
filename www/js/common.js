function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function cleanImo(input) {
  const digits = String(input ?? '').replace(/^\s*IMO\s*/i, '').replace(/\D/g, '');
  return digits.length === 7 ? digits : null;
}

function isValidImo(imo) {
  if (!/^\d{7}$/.test(imo)) return false;
  const d = imo.split('').map(Number);
  return (d[0] * 7 + d[1] * 6 + d[2] * 5 + d[3] * 4 + d[4] * 3 + d[5] * 2) % 10 === d[6];
}

function niceDate(iso) {
  if (!iso) return 'date not given';
  const t = Date.parse(String(iso).length <= 10 ? iso + 'T00:00:00Z' : iso);
  if (Number.isNaN(t)) return String(iso);
  return new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
}

function ago(iso) {
  const mins = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60000));
  if (mins < 2) return 'just now';
  if (mins < 90) return `${mins} minutes ago`;
  const hours = Math.round(mins / 60);
  if (hours < 36) return `${hours} hours ago`;
  return `${Math.round(hours / 24)} days ago`;
}

function flagEmoji(code) {
  if (!/^[A-Z]{2}$/.test(code || '')) return '';
  return String.fromCodePoint(...[...code].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));
}

function setupSearch(form, target = 'ship.html?imo=') {
  const input = form.querySelector('input');
  const hint = form.parentElement.querySelector('.search-hint');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const imo = cleanImo(input.value);
    if (!imo) {
      if (hint) hint.textContent = 'An IMO number has exactly 7 digits. It is on your contract and painted on the ship.';
      input.focus();
      return;
    }
    location.href = (typeof target === 'function' ? target() : target) + imo;
  });
}

const ICONS = {
  blacklisted: '<svg class="icon" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18" fill="#b42318"/><rect x="9" y="17" width="22" height="6" rx="2" fill="#fff"/></svg>',
  restricted: '<svg class="icon" viewBox="0 0 40 40" aria-hidden="true"><path d="M20 3 38 36H2z" fill="#d99000"/><rect x="18" y="14" width="4" height="12" rx="2" fill="#fff"/><circle cx="20" cy="31" r="2.4" fill="#fff"/></svg>',
  not_listed: '<svg class="icon" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17" fill="none" stroke="#73838f" stroke-width="3"/><path d="m12 20 6 6 10-12" fill="none" stroke="#73838f" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  info: '<svg class="icon" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17" fill="none" stroke="#73838f" stroke-width="3"/><rect x="18" y="17" width="4" height="12" rx="2" fill="#73838f"/><circle cx="20" cy="11.5" r="2.4" fill="#73838f"/></svg>',
};

const LOGO = '<img class="brand-logo" src="img/ship-logo.svg" width="30" height="30" alt="">';

const svg = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const UI = {
  back: svg('<path d="m14.5 5-7 7 7 7"/>'),
  share: svg('<circle cx="6" cy="12" r="2.4"/><circle cx="17.5" cy="5.5" r="2.4"/><circle cx="17.5" cy="18.5" r="2.4"/><path d="m8.2 10.8 7.1-4M8.2 13.2l7.1 4"/>'),
  arrow: svg('<path d="M7 17 17 7M9 7h8v8"/>'),
  home: svg('<path d="M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>'),
  ship: svg('<path d="M3 16.5 5 21h14l2-4.5-9-3zM6.5 14.6V9h11v5.6M10 9V5h4v4"/>'),
  globe: svg('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.8 3 2.8 15 0 18M12 3c-2.8 3-2.8 15 0 18"/>'),
  list: svg('<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>'),
  anchor: svg('<circle cx="12" cy="5" r="2"/><path d="M12 7v14M5 13a7 7 0 0 0 14 0M9 11h6"/>'),
  ban: svg('<circle cx="12" cy="12" r="9"/><path d="m5.6 5.6 12.8 12.8"/>'),
  flag: svg('<path d="M5 21V4M5 4h12l-2.5 4 2.5 4H5"/>'),
  pin: svg('<path d="M12 21s7-6.2 7-11a7 7 0 0 0-14 0c0 4.8 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>'),
  about: svg('<circle cx="12" cy="12" r="9"/><path d="M12 11v6"/><circle cx="12" cy="7.6" r=".6" fill="currentColor"/>'),
  search: svg('<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>'),
};

function sharePage(button) {
  const text = window.shareText || document.title;
  if (navigator.share) navigator.share({ title: 'Left Aboard', text, url: location.href }).catch(() => {});
  else if (navigator.clipboard) navigator.clipboard.writeText(`${text} ${location.href}`).then(() => { if (button.id === 'share') button.textContent = 'Link copied'; else button.title = 'Link copied'; });
}

const LANGUAGE_OPTIONS = [
  ['en', 'English', 'EN'], ['bn', 'বাংলা', 'বাং'], ['te', 'తెలుగు', 'తె'], ['kn', 'ಕನ್ನಡ', 'ಕ'],
  ['ml', 'മലയാളം', 'മ'], ['hi', 'हिन्दी', 'हि'], ['mr', 'मराठी', 'मरा'], ['gu', 'ગુજરાતી', 'ગુ'],
];
const I18N = {
  en: {},
  bn: {
    Home:'হোম',Ships:'জাহাজ',Globe:'গ্লোব',About:'পরিচিতি',Report:'প্রতিবেদন','Choose language':'ভাষা নির্বাচন করুন',
    'A clearer picture before you board':'জাহাজে ওঠার আগে আরও স্পষ্ট ধারণা','Know the ship before you sign.':'চুক্তিতে সই করার আগে জাহাজটি সম্পর্কে জানুন।',
    'Left Aboard is a free tool that helps Indian seafarers and their families check a ship before a contract is signed.':'Left Aboard একটি বিনামূল্যের টুল, যা ভারতীয় নাবিক ও তাঁদের পরিবারকে চুক্তিতে সই করার আগে জাহাজ যাচাই করতে সাহায্য করে।',
    "Enter a ship's IMO number":'জাহাজের IMO নম্বর লিখুন','7 digits, on your contract. ':'চুক্তিতে থাকা ৭টি সংখ্যা। ','Find a ship by name':'নাম দিয়ে জাহাজ খুঁজুন',
    'The risk is real':'ঝুঁকিটি বাস্তব','Too much critical information is hard to find.':'গুরুত্বপূর্ণ তথ্য খুঁজে পাওয়া কঠিন।',
    'India has more abandoned seafarers than any other country: 1,125 in 2025 alone, left aboard without wages, food or a way home.':'অন্য যেকোনো দেশের তুলনায় ভারতে বেশি নাবিক পরিত্যক্ত হন: শুধু ২০২৫ সালেই ১,১২৫ জনকে মজুরি, খাবার বা বাড়ি ফেরার উপায় ছাড়াই জাহাজে ফেলে রাখা হয়েছিল।',
    "India's shipping regulator has restricted 366 ships linked to abandonment and requires recruitment agencies to check ships against the international abandonment database. The warnings are scattered across government documents, slow databases and sanctions lists, and are difficult to check on a phone.":'ভারতের নৌপরিবহন নিয়ন্ত্রক পরিত্যক্ত নাবিকদের সঙ্গে যুক্ত ৩৬৬টি জাহাজে বিধিনিষেধ দিয়েছে এবং নিয়োগ সংস্থাগুলিকে আন্তর্জাতিক পরিত্যক্ত নাবিক ডেটাবেসে জাহাজ যাচাই করতে বলেছে। সতর্কতাগুলি সরকারি নথি, ধীর ডেটাবেস ও নিষেধাজ্ঞার তালিকায় ছড়িয়ে আছে; ফোনে সেগুলি যাচাই করাও কঠিন।',
    'Listed by India':'ভারতের তালিকাভুক্ত','blacklisted':'কালো তালিকাভুক্ত','restricted':'বিধিনিষেধযুক্ত','Crews abandoned, by year':'বছর অনুযায়ী পরিত্যক্ত নাবিক',
    'One quick check':'একটি দ্রুত যাচাই','Useful warning signs, together.':'প্রয়োজনীয় সতর্কতা একসঙ্গে।',
    "Enter a ship's IMO number to see whether it is blacklisted or restricted by India, has abandoned crews before, appears on sanctions lists linked to the shadow fleet, or has been sitting still for months.":'জাহাজের IMO নম্বর লিখে দেখুন সেটি ভারতের কালো তালিকায় বা বিধিনিষেধে আছে কি না, আগে নাবিকদের পরিত্যক্ত করেছে কি না, শ্যাডো ফ্লিট-সম্পর্কিত নিষেধাজ্ঞার তালিকায় আছে কি না, বা কয়েক মাস ধরে স্থির আছে কি না।',
    'These clues can point to risk. They do not replace official checks. Left Aboard puts the same kinds of warning signs used by regulators within reach of seafarers and their families, before they board.':'এই সংকেতগুলি ঝুঁকির ইঙ্গিত দিতে পারে; এগুলি সরকারি যাচাইয়ের বিকল্প নয়। জাহাজে ওঠার আগে নিয়ন্ত্রকেরা যে ধরনের সতর্কতা ব্যবহার করেন, Left Aboard তা নাবিক ও তাঁদের পরিবারের কাছে পৌঁছে দেয়।',
    'Learn how the checks work':'যাচাই কীভাবে কাজ করে জানুন','Check first.':'আগে যাচাই করুন।','Board informed.':'জেনে বুঝে জাহাজে উঠুন।','Free for seafarers and families':'নাবিক ও পরিবারের জন্য বিনামূল্যে',
    'About Left Aboard':'Left Aboard সম্পর্কে','A free ship check for Indian seafarers, built by students. Tap a heading to read more.':'ভারতীয় নাবিকদের জন্য শিক্ষার্থীদের তৈরি বিনামূল্যের জাহাজ যাচাইয়ের টুল। বিস্তারিত পড়তে শিরোনামে চাপ দিন।','What this can\'t do':'এটি যা করতে পারে না','What it is':'এটি কী','After the headlines':'শিরোনামের পরের বাস্তবতা','Where the data comes from':'তথ্যের উৎস','Who else works on this':'এ নিয়ে আর কারা কাজ করেন','If something is wrong':'কিছু ভুল হলে','Your privacy':'আপনার গোপনীয়তা','Credits':'কৃতজ্ঞতা',
    'Left Aboard is a free tool that helps Indian seafarers check a ship before they sign a contract. India has the most abandoned seafarers of any country: 1,125 in 2025 alone, left on ships without wages, food or a way home. India\'s shipping regulator has now restricted 366 ships linked to abandonment and requires recruitment agencies to check every ship against the international abandonment database. But that information is scattered across a government PDF, a slow international database and several sanctions lists, and none of it is easy for a seafarer to check on a phone.':'Left Aboard একটি বিনামূল্যের টুল, যা ভারতীয় নাবিকদের চুক্তিতে সই করার আগে জাহাজ যাচাই করতে সাহায্য করে। অন্য যেকোনো দেশের তুলনায় ভারতে বেশি নাবিক পরিত্যক্ত হন: শুধু ২০২৫ সালেই ১,১২৫ জনকে মজুরি, খাবার বা বাড়ি ফেরার উপায় ছাড়াই জাহাজে ফেলে রাখা হয়েছিল। ভারতের নৌপরিবহন নিয়ন্ত্রক পরিত্যক্ত নাবিকদের সঙ্গে যুক্ত ৩৬৬টি জাহাজে বিধিনিষেধ দিয়েছে এবং নিয়োগ সংস্থাগুলিকে আন্তর্জাতিক ডেটাবেসে প্রতিটি জাহাজ যাচাই করতে বলেছে। কিন্তু তথ্যগুলি সরকারি PDF, ধীর আন্তর্জাতিক ডেটাবেস ও বিভিন্ন নিষেধাজ্ঞার তালিকায় ছড়িয়ে আছে, যা ফোনে যাচাই করা সহজ নয়।',
    'Left Aboard brings it together: enter a ship\'s IMO number and you see whether it is blacklisted or restricted by India, whether it has abandoned crews before, whether it is sanctioned as part of the "shadow fleet", and whether it has stopped moving. It doesn\'t replace official checks. It gives seafarers and their families the same warning signs that regulators use, before they board.':'Left Aboard সব তথ্য একত্র করে: জাহাজের IMO নম্বর দিলে দেখা যায় সেটি ভারতের কালো তালিকায় বা বিধিনিষেধে আছে কি না, আগে নাবিকদের পরিত্যক্ত করেছে কি না, "শ্যাডো ফ্লিট"-এর অংশ হিসেবে নিষেধাজ্ঞার আওতায় আছে কি না, এবং চলাচল বন্ধ করেছে কি না। এটি সরকারি যাচাইয়ের বিকল্প নয়। জাহাজে ওঠার আগে নিয়ন্ত্রকেরা যে সতর্কতা ব্যবহার করেন, তা নাবিক ও তাঁদের পরিবারের কাছে পৌঁছে দেয়।',
    'Or find it by name':'অথবা নাম দিয়ে খুঁজুন','Blacklisted':'কালো তালিকাভুক্ত','Restricted':'বিধিনিষেধযুক্ত','Type a ship name':'জাহাজের নাম লিখুন','Show more':'আরও দেখুন','Check':'যাচাই করুন',
  },
  te: {
    Home:'హోమ్',Ships:'నౌకలు',Globe:'గ్లోబ్',About:'గురించి',Report:'నివేదించండి','Choose language':'భాషను ఎంచుకోండి',
    'A clearer picture before you board':'ఎక్కే ముందు స్పష్టమైన సమాచారం','Know the ship before you sign.':'సంతకం చేసే ముందు నౌకను తెలుసుకోండి.',
    'Left Aboard is a free tool that helps Indian seafarers and their families check a ship before a contract is signed.':'ఒప్పందంపై సంతకం చేసే ముందు భారతీయ నావికులు, వారి కుటుంబాలు నౌకను తనిఖీ చేసేందుకు Left Aboard ఉచిత సాధనం.',
    "Enter a ship's IMO number":'నౌక IMO నంబర్ నమోదు చేయండి','7 digits, on your contract. ':'ఒప్పందంలో ఉన్న 7 అంకెలు. ','Find a ship by name':'పేరుతో నౌకను వెతకండి',
    'The risk is real':'ప్రమాదం నిజమే','Too much critical information is hard to find.':'ముఖ్యమైన సమాచారం కనుగొనడం కష్టం.',
    'India has more abandoned seafarers than any other country: 1,125 in 2025 alone, left aboard without wages, food or a way home.':'ఇతర దేశాల కంటే భారత్‌లోనే ఎక్కువ మంది నావికులు విడిచిపెట్టబడ్డారు: 2025లోనే 1,125 మందిని వేతనం, ఆహారం లేదా ఇంటికి వెళ్లే మార్గం లేకుండా నౌకల్లో వదిలేశారు.',
    "India's shipping regulator has restricted 366 ships linked to abandonment and requires recruitment agencies to check ships against the international abandonment database. The warnings are scattered across government documents, slow databases and sanctions lists, and are difficult to check on a phone.":'నావికుల పరిత్యాగానికి సంబంధమున్న 366 నౌకలపై భారత నౌకాయాన నియంత్రణ సంస్థ ఆంక్షలు విధించింది. నియామక సంస్థలు అంతర్జాతీయ పరిత్యాగ డేటాబేస్‌లో నౌకలను తనిఖీ చేయాలి. హెచ్చరికలు ప్రభుత్వ పత్రాలు, నెమ్మదైన డేటాబేస్‌లు, ఆంక్షల జాబితాల్లో విడివిడిగా ఉండటంతో ఫోన్‌లో తనిఖీ చేయడం కష్టం.',
    'Listed by India':'భారత జాబితాలో','blacklisted':'బ్లాక్‌లిస్ట్‌లో','restricted':'ఆంక్షలు ఉన్నవి','Crews abandoned, by year':'ఏడాది వారీగా విడిచిపెట్టిన సిబ్బంది',
    'One quick check':'ఒక త్వరిత తనిఖీ','Useful warning signs, together.':'ఉపయోగకరమైన హెచ్చరికలు ఒకేచోట.',
    "Enter a ship's IMO number to see whether it is blacklisted or restricted by India, has abandoned crews before, appears on sanctions lists linked to the shadow fleet, or has been sitting still for months.":'నౌక IMO నంబర్‌తో భారత్ బ్లాక్‌లిస్ట్ లేదా ఆంక్షలు, గతంలో సిబ్బంది పరిత్యాగం, షాడో ఫ్లీట్ ఆంక్షల జాబితాలు, నెలలుగా కదలకుండా ఉందా అనే వివరాలు చూడండి.',
    'These clues can point to risk. They do not replace official checks. Left Aboard puts the same kinds of warning signs used by regulators within reach of seafarers and their families, before they board.':'ఈ సూచనలు ప్రమాదాన్ని తెలియజేయవచ్చు; అధికారిక తనిఖీలకు బదులు కావు. ఎక్కే ముందు నియంత్రణ సంస్థలు ఉపయోగించే హెచ్చరికలను నావికులు, వారి కుటుంబాలకు Left Aboard అందిస్తుంది.',
    'Learn how the checks work':'తనిఖీలు ఎలా పనిచేస్తాయో తెలుసుకోండి','Check first.':'ముందుగా తనిఖీ చేయండి.','Board informed.':'తెలుసుకొని ఎక్కండి.','Free for seafarers and families':'నావికులు, కుటుంబాలకు ఉచితం',
    'About Left Aboard':'Left Aboard గురించి','A free ship check for Indian seafarers, built by students. Tap a heading to read more.':'భారతీయ నావికుల కోసం విద్యార్థులు రూపొందించిన ఉచిత నౌక తనిఖీ సాధనం. మరింత చదవడానికి శీర్షికను నొక్కండి.','What this can\'t do':'ఇది చేయలేనివి','What it is':'ఇది ఏమిటి','After the headlines':'వార్తల తర్వాత','Where the data comes from':'డేటా మూలాలు','Who else works on this':'ఇతరులు ఎవరు పనిచేస్తున్నారు','If something is wrong':'ఏదైనా తప్పు ఉంటే','Your privacy':'మీ గోప్యత','Credits':'కృతజ్ఞతలు',
    'Left Aboard is a free tool that helps Indian seafarers check a ship before they sign a contract. India has the most abandoned seafarers of any country: 1,125 in 2025 alone, left on ships without wages, food or a way home. India\'s shipping regulator has now restricted 366 ships linked to abandonment and requires recruitment agencies to check every ship against the international abandonment database. But that information is scattered across a government PDF, a slow international database and several sanctions lists, and none of it is easy for a seafarer to check on a phone.':'Left Aboard అనేది ఒప్పందంపై సంతకం చేసే ముందు భారతీయ నావికులు నౌకను తనిఖీ చేసేందుకు ఉచిత సాధనం. ఇతర దేశాల కంటే భారత్‌లోనే ఎక్కువ మంది నావికులు విడిచిపెట్టబడ్డారు: 2025లోనే 1,125 మందిని వేతనం, ఆహారం లేదా ఇంటికి వెళ్లే మార్గం లేకుండా నౌకల్లో వదిలేశారు. పరిత్యాగానికి సంబంధమున్న 366 నౌకలపై భారత నౌకాయాన నియంత్రణ సంస్థ ఆంక్షలు విధించింది; నియామక సంస్థలు అంతర్జాతీయ డేటాబేస్‌లో ప్రతి నౌకను తనిఖీ చేయాలి. కానీ సమాచారం ప్రభుత్వ PDFలు, నెమ్మదైన అంతర్జాతీయ డేటాబేస్, ఆంక్షల జాబితాల్లో విడివిడిగా ఉండటంతో ఫోన్‌లో చూడటం కష్టం.',
    'Left Aboard brings it together: enter a ship\'s IMO number and you see whether it is blacklisted or restricted by India, whether it has abandoned crews before, whether it is sanctioned as part of the "shadow fleet", and whether it has stopped moving. It doesn\'t replace official checks. It gives seafarers and their families the same warning signs that regulators use, before they board.':'Left Aboard సమాచారాన్ని ఒకచోట చేర్చుతుంది: నౌక IMO నంబర్‌తో భారత్ బ్లాక్‌లిస్ట్ లేదా ఆంక్షలు, గత సిబ్బంది పరిత్యాగం, "షాడో ఫ్లీట్" ఆంక్షలు, నౌక కదలకుండా ఉందా అనే విషయాలు తెలుస్తాయి. ఇది అధికారిక తనిఖీలకు బదులు కాదు. ఎక్కే ముందు నియంత్రణ సంస్థలు ఉపయోగించే హెచ్చరికలను నావికులు, వారి కుటుంబాలకు అందిస్తుంది.',
    'Or find it by name':'లేదా పేరుతో వెతకండి','Blacklisted':'బ్లాక్‌లిస్ట్‌లో','Restricted':'ఆంక్షలు ఉన్నవి','Type a ship name':'నౌక పేరు టైప్ చేయండి','Show more':'మరిన్ని చూపు','Check':'తనిఖీ చేయండి',
  },
  kn: {
    Home:'ಮುಖಪುಟ',Ships:'ಹಡಗುಗಳು',Globe:'ಗ್ಲೋಬ್',About:'ವಿವರಗಳು',Report:'ವರದಿ','Choose language':'ಭಾಷೆ ಆಯ್ಕೆಮಾಡಿ',
    'A clearer picture before you board':'ಹಡಗೇರುವ ಮೊದಲು ಸ್ಪಷ್ಟ ಮಾಹಿತಿ','Know the ship before you sign.':'ಸಹಿ ಮಾಡುವ ಮೊದಲು ಹಡಗನ್ನು ತಿಳಿಯಿರಿ.',
    'Left Aboard is a free tool that helps Indian seafarers and their families check a ship before a contract is signed.':'ಒಪ್ಪಂದಕ್ಕೆ ಸಹಿ ಮಾಡುವ ಮೊದಲು ಭಾರತೀಯ ನಾವಿಕರು ಮತ್ತು ಅವರ ಕುಟುಂಬಗಳು ಹಡಗನ್ನು ಪರಿಶೀಲಿಸಲು Left Aboard ಉಚಿತ ಸಾಧನವಾಗಿದೆ.',
    'India has more abandoned seafarers than any other country: 1,125 in 2025 alone, left aboard without wages, food or a way home.':'ಇತರ ಯಾವುದೇ ದೇಶಕ್ಕಿಂತ ಭಾರತದಲ್ಲೇ ಹೆಚ್ಚು ನಾವಿಕರನ್ನು ಕೈಬಿಡಲಾಗಿದೆ: 2025ರಲ್ಲೇ 1,125 ಮಂದಿಯನ್ನು ವೇತನ, ಆಹಾರ ಅಥವಾ ಮನೆಗೆ ಮರಳುವ ಮಾರ್ಗವಿಲ್ಲದೆ ಹಡಗಿನಲ್ಲಿ ಬಿಡಲಾಗಿತ್ತು.',
    "India's shipping regulator has restricted 366 ships linked to abandonment and requires recruitment agencies to check ships against the international abandonment database. The warnings are scattered across government documents, slow databases and sanctions lists, and are difficult to check on a phone.":'ನಾವಿಕರನ್ನು ಕೈಬಿಟ್ಟ ಪ್ರಕರಣಗಳಿಗೆ ಸಂಬಂಧಿಸಿದ 366 ಹಡಗುಗಳಿಗೆ ಭಾರತದ ನೌಕಾಯಾನ ನಿಯಂತ್ರಕ ನಿರ್ಬಂಧ ಹೇರಿದೆ. ನೇಮಕಾತಿ ಸಂಸ್ಥೆಗಳು ಅಂತರರಾಷ್ಟ್ರೀಯ ಕೈಬಿಡುವಿಕೆ ಡೇಟಾಬೇಸ್‌ನಲ್ಲಿ ಹಡಗುಗಳನ್ನು ಪರಿಶೀಲಿಸಬೇಕು. ಎಚ್ಚರಿಕೆಗಳು ಸರ್ಕಾರಿ ದಾಖಲೆಗಳು, ನಿಧಾನಗತಿಯ ಡೇಟಾಬೇಸ್‌ಗಳು ಮತ್ತು ನಿರ್ಬಂಧಗಳ ಪಟ್ಟಿಗಳಲ್ಲಿ ಚದುರಿರುವುದರಿಂದ ಫೋನ್‌ನಲ್ಲಿ ಪರಿಶೀಲಿಸುವುದು ಕಷ್ಟ.',
    "Enter a ship's IMO number":'ಹಡಗಿನ IMO ಸಂಖ್ಯೆಯನ್ನು ನಮೂದಿಸಿ','7 digits, on your contract. ':'ಒಪ್ಪಂದದಲ್ಲಿರುವ 7 ಅಂಕೆಗಳು. ','Find a ship by name':'ಹೆಸರಿನಿಂದ ಹಡಗನ್ನು ಹುಡುಕಿ',
    'The risk is real':'ಅಪಾಯ ನಿಜವಾಗಿದೆ','Too much critical information is hard to find.':'ಪ್ರಮುಖ ಮಾಹಿತಿಯನ್ನು ಹುಡುಕುವುದು ಕಷ್ಟ.',
    'Listed by India':'ಭಾರತದ ಪಟ್ಟಿಯಲ್ಲಿ','blacklisted':'ಕಪ್ಪುಪಟ್ಟಿಯಲ್ಲಿ','restricted':'ನಿರ್ಬಂಧಿತ','Crews abandoned, by year':'ವರ್ಷವಾರು ಕೈಬಿಟ್ಟ ನಾವಿಕರು',
    'One quick check':'ಒಂದು ತ್ವರಿತ ಪರಿಶೀಲನೆ','Useful warning signs, together.':'ಉಪಯುಕ್ತ ಎಚ್ಚರಿಕೆಗಳು ಒಂದೇ ಕಡೆ.',
    "Enter a ship's IMO number to see whether it is blacklisted or restricted by India, has abandoned crews before, appears on sanctions lists linked to the shadow fleet, or has been sitting still for months.":'ಹಡಗಿನ IMO ಸಂಖ್ಯೆಯನ್ನು ನಮೂದಿಸಿ: ಅದು ಭಾರತದ ಕಪ್ಪುಪಟ್ಟಿ ಅಥವಾ ನಿರ್ಬಂಧಗಳಲ್ಲಿದೆಯೇ, ಹಿಂದೆ ನಾವಿಕರನ್ನು ಕೈಬಿಟ್ಟಿದೆಯೇ, ಶ್ಯಾಡೋ ಫ್ಲೀಟ್ ನಿರ್ಬಂಧಗಳ ಪಟ್ಟಿಯಲ್ಲಿದೆಯೇ ಅಥವಾ ತಿಂಗಳುಗಳಿಂದ ಚಲಿಸದೆ ಇದೆಯೇ ಎಂದು ತಿಳಿಯಿರಿ.',
    'These clues can point to risk. They do not replace official checks. Left Aboard puts the same kinds of warning signs used by regulators within reach of seafarers and their families, before they board.':'ಈ ಸೂಚನೆಗಳು ಅಪಾಯವನ್ನು ತೋರಿಸಬಹುದು; ಇವು ಅಧಿಕೃತ ಪರಿಶೀಲನೆಗೆ ಪರ್ಯಾಯವಲ್ಲ. ಹಡಗೇರುವ ಮೊದಲು ನಿಯಂತ್ರಕರು ಬಳಸುವ ಎಚ್ಚರಿಕೆಗಳನ್ನು ನಾವಿಕರು ಮತ್ತು ಅವರ ಕುಟುಂಬಗಳಿಗೆ Left Aboard ಒದಗಿಸುತ್ತದೆ.',
    'Learn how the checks work':'ಪರಿಶೀಲನೆಗಳ ಬಗ್ಗೆ ತಿಳಿಯಿರಿ','Check first.':'ಮೊದಲು ಪರಿಶೀಲಿಸಿ.','Board informed.':'ತಿಳಿದು ಹಡಗೇರಿ.','Free for seafarers and families':'ನಾವಿಕರು ಮತ್ತು ಕುಟುಂಬಗಳಿಗೆ ಉಚಿತ',
    'About Left Aboard':'Left Aboard ಕುರಿತು','A free ship check for Indian seafarers, built by students. Tap a heading to read more.':'ಭಾರತೀಯ ನಾವಿಕರಿಗಾಗಿ ವಿದ್ಯಾರ್ಥಿಗಳು ರೂಪಿಸಿದ ಉಚಿತ ಹಡಗು ಪರಿಶೀಲನಾ ಸಾಧನ. ಇನ್ನಷ್ಟು ಓದಲು ಶೀರ್ಷಿಕೆಯನ್ನು ಒತ್ತಿ.','What this can\'t do':'ಇದರಿಂದ ಸಾಧ್ಯವಿಲ್ಲದವು','What it is':'ಇದು ಏನು','After the headlines':'ಸುದ್ದಿಗಳ ನಂತರದ ವಾಸ್ತವ','Where the data comes from':'ಮಾಹಿತಿಯ ಮೂಲ','Who else works on this':'ಇದರಲ್ಲಿ ಇನ್ನಾರು ಕೆಲಸ ಮಾಡುತ್ತಿದ್ದಾರೆ','If something is wrong':'ಏನಾದರೂ ತಪ್ಪಿದ್ದರೆ','Your privacy':'ನಿಮ್ಮ ಗೌಪ್ಯತೆ','Credits':'ಕೃತಜ್ಞತೆಗಳು',
    'Left Aboard is a free tool that helps Indian seafarers check a ship before they sign a contract. India has the most abandoned seafarers of any country: 1,125 in 2025 alone, left on ships without wages, food or a way home. India\'s shipping regulator has now restricted 366 ships linked to abandonment and requires recruitment agencies to check every ship against the international abandonment database. But that information is scattered across a government PDF, a slow international database and several sanctions lists, and none of it is easy for a seafarer to check on a phone.':'ಒಪ್ಪಂದಕ್ಕೆ ಸಹಿ ಮಾಡುವ ಮೊದಲು ಭಾರತೀಯ ನಾವಿಕರು ಹಡಗನ್ನು ಪರಿಶೀಲಿಸಲು Left Aboard ಉಚಿತ ಸಾಧನವಾಗಿದೆ. ಬೇರೆ ಯಾವುದೇ ದೇಶಕ್ಕಿಂತ ಭಾರತದಲ್ಲೇ ಹೆಚ್ಚು ನಾವಿಕರನ್ನು ಕೈಬಿಡಲಾಗಿದೆ: 2025ರಲ್ಲೇ 1,125 ಮಂದಿಯನ್ನು ವೇತನ, ಆಹಾರ ಅಥವಾ ಮನೆಗೆ ಮರಳುವ ಮಾರ್ಗವಿಲ್ಲದೆ ಹಡಗಿನಲ್ಲಿ ಬಿಡಲಾಗಿತ್ತು. ಕೈಬಿಡುವಿಕೆಗೆ ಸಂಬಂಧಿಸಿದ 366 ಹಡಗುಗಳಿಗೆ ಭಾರತದ ನೌಕಾಯಾನ ನಿಯಂತ್ರಕ ನಿರ್ಬಂಧ ಹೇರಿದೆ; ನೇಮಕಾತಿ ಸಂಸ್ಥೆಗಳು ಪ್ರತಿ ಹಡಗನ್ನು ಅಂತರರಾಷ್ಟ್ರೀಯ ಡೇಟಾಬೇಸ್‌ನಲ್ಲಿ ಪರಿಶೀಲಿಸಬೇಕು. ಆದರೆ ಮಾಹಿತಿ ಸರ್ಕಾರಿ PDF, ನಿಧಾನಗತಿಯ ಡೇಟಾಬೇಸ್ ಮತ್ತು ನಿರ್ಬಂಧಗಳ ಪಟ್ಟಿಗಳಲ್ಲಿ ಚದುರಿರುವುದರಿಂದ ಫೋನ್‌ನಲ್ಲಿ ಪರಿಶೀಲಿಸುವುದು ಕಷ್ಟ.',
    'Left Aboard brings it together: enter a ship\'s IMO number and you see whether it is blacklisted or restricted by India, whether it has abandoned crews before, whether it is sanctioned as part of the "shadow fleet", and whether it has stopped moving. It doesn\'t replace official checks. It gives seafarers and their families the same warning signs that regulators use, before they board.':'Left Aboard ಮಾಹಿತಿಯನ್ನು ಒಂದೆಡೆ ತರುತ್ತದೆ: ಹಡಗಿನ IMO ಸಂಖ್ಯೆಯಿಂದ ಅದು ಭಾರತದ ಕಪ್ಪುಪಟ್ಟಿ ಅಥವಾ ನಿರ್ಬಂಧದಲ್ಲಿದೆಯೇ, ಹಿಂದೆ ನಾವಿಕರನ್ನು ಕೈಬಿಟ್ಟಿದೆಯೇ, "ಶ್ಯಾಡೋ ಫ್ಲೀಟ್" ನಿರ್ಬಂಧಗಳಲ್ಲಿದೆಯೇ ಮತ್ತು ಚಲನೆ ನಿಂತಿದೆಯೇ ಎಂದು ತಿಳಿಯಬಹುದು. ಇದು ಅಧಿಕೃತ ಪರಿಶೀಲನೆಗೆ ಪರ್ಯಾಯವಲ್ಲ. ಹಡಗೇರುವ ಮೊದಲು ನಿಯಂತ್ರಕರು ಬಳಸುವ ಎಚ್ಚರಿಕೆಗಳನ್ನು ನಾವಿಕರು ಮತ್ತು ಅವರ ಕುಟುಂಬಗಳಿಗೆ ನೀಡುತ್ತದೆ.',
    'Or find it by name':'ಅಥವಾ ಹೆಸರಿನಿಂದ ಹುಡುಕಿ','Blacklisted':'ಕಪ್ಪುಪಟ್ಟಿಯಲ್ಲಿ','Restricted':'ನಿರ್ಬಂಧಿತ','Type a ship name':'ಹಡಗಿನ ಹೆಸರನ್ನು ಟೈಪ್ ಮಾಡಿ','Show more':'ಇನ್ನಷ್ಟು ತೋರಿಸಿ','Check':'ಪರಿಶೀಲಿಸಿ',
  },
  ml: {
    Home:'ഹോം',Ships:'കപ്പലുകൾ',Globe:'ഗ്ലോബ്',About:'വിവരം',Report:'റിപ്പോർട്ട്','Choose language':'ഭാഷ തിരഞ്ഞെടുക്കുക',
    'A clearer picture before you board':'കയറുന്നതിന് മുമ്പ് വ്യക്തമായ വിവരം','Know the ship before you sign.':'ഒപ്പിടുന്നതിന് മുമ്പ് കപ്പലിനെ അറിയുക.',
    'Left Aboard is a free tool that helps Indian seafarers and their families check a ship before a contract is signed.':'കരാറിൽ ഒപ്പിടുന്നതിന് മുമ്പ് കപ്പൽ പരിശോധിക്കാൻ ഇന്ത്യൻ നാവികരെയും കുടുംബങ്ങളെയും സഹായിക്കുന്ന സൗജന്യ ഉപകരണമാണ് Left Aboard.',
    'India has more abandoned seafarers than any other country: 1,125 in 2025 alone, left aboard without wages, food or a way home.':'മറ്റേതൊരു രാജ്യത്തേക്കാളും കൂടുതൽ നാവികർ ഇന്ത്യയിൽ ഉപേക്ഷിക്കപ്പെട്ടു: 2025-ൽ മാത്രം 1,125 പേരെ വേതനമോ ഭക്ഷണമോ വീട്ടിലേക്കുള്ള വഴിയോ ഇല്ലാതെ കപ്പലിൽ ഉപേക്ഷിച്ചു.',
    "India's shipping regulator has restricted 366 ships linked to abandonment and requires recruitment agencies to check ships against the international abandonment database. The warnings are scattered across government documents, slow databases and sanctions lists, and are difficult to check on a phone.":'നാവികരെ ഉപേക്ഷിച്ചതുമായി ബന്ധപ്പെട്ട 366 കപ്പലുകൾക്ക് ഇന്ത്യയുടെ ഷിപ്പിംഗ് റെഗുലേറ്റർ നിയന്ത്രണം ഏർപ്പെടുത്തി. നിയമന ഏജൻസികൾ അന്താരാഷ്ട്ര ഉപേക്ഷിക്കൽ ഡാറ്റാബേസിൽ കപ്പലുകൾ പരിശോധിക്കണം. മുന്നറിയിപ്പുകൾ സർക്കാർ രേഖകളിലും മന്ദഗതിയിലുള്ള ഡാറ്റാബേസുകളിലും ഉപരോധപ്പട്ടികകളിലും ചിതറിക്കിടക്കുന്നതിനാൽ ഫോണിൽ പരിശോധിക്കാൻ പ്രയാസമാണ്.',
    "Enter a ship's IMO number":'കപ്പലിന്റെ IMO നമ്പർ നൽകുക','7 digits, on your contract. ':'കരാറിലുള്ള 7 അക്കങ്ങൾ. ','Find a ship by name':'പേര് ഉപയോഗിച്ച് കപ്പൽ കണ്ടെത്തുക',
    'The risk is real':'അപകടസാധ്യത യാഥാർഥ്യമാണ്','Too much critical information is hard to find.':'പ്രധാന വിവരങ്ങൾ കണ്ടെത്താൻ പ്രയാസമാണ്.',
    'Listed by India':'ഇന്ത്യയുടെ പട്ടികയിൽ','blacklisted':'കരിമ്പട്ടികയിൽ','restricted':'നിയന്ത്രണമുള്ളത്','Crews abandoned, by year':'വർഷംപ്രകാരമുള്ള ഉപേക്ഷിക്കപ്പെട്ട നാവികർ',
    'One quick check':'ഒരു വേഗത്തിലുള്ള പരിശോധന','Useful warning signs, together.':'പ്രധാന മുന്നറിയിപ്പുകൾ ഒരുമിച്ച്.',
    "Enter a ship's IMO number to see whether it is blacklisted or restricted by India, has abandoned crews before, appears on sanctions lists linked to the shadow fleet, or has been sitting still for months.":'കപ്പലിന്റെ IMO നമ്പർ നൽകി ഇന്ത്യയുടെ കരിമ്പട്ടികയിലോ നിയന്ത്രണത്തിലോ ആണോ, മുമ്പ് നാവികരെ ഉപേക്ഷിച്ചിട്ടുണ്ടോ, ഷാഡോ ഫ്ലീറ്റുമായി ബന്ധപ്പെട്ട ഉപരോധപ്പട്ടികയിലുണ്ടോ, മാസങ്ങളായി അനങ്ങാതെ കിടക്കുകയാണോ എന്ന് പരിശോധിക്കുക.',
    'These clues can point to risk. They do not replace official checks. Left Aboard puts the same kinds of warning signs used by regulators within reach of seafarers and their families, before they board.':'ഈ സൂചനകൾ അപകടസാധ്യത കാണിക്കാം; ഔദ്യോഗിക പരിശോധനകൾക്ക് പകരമല്ല. കപ്പലിൽ കയറുന്നതിന് മുമ്പ് നിയന്ത്രകർ ഉപയോഗിക്കുന്ന മുന്നറിയിപ്പുകൾ നാവികർക്കും കുടുംബങ്ങൾക്കും Left Aboard ലഭ്യമാക്കുന്നു.',
    'Learn how the checks work':'പരിശോധനകൾ എങ്ങനെ പ്രവർത്തിക്കുന്നുവെന്ന് അറിയുക','Check first.':'ആദ്യം പരിശോധിക്കുക.','Board informed.':'അറിഞ്ഞശേഷം കയറുക.','Free for seafarers and families':'നാവികർക്കും കുടുംബങ്ങൾക്കും സൗജന്യം',
    'About Left Aboard':'Left Aboard-നെക്കുറിച്ച്','A free ship check for Indian seafarers, built by students. Tap a heading to read more.':'ഇന്ത്യൻ നാവികർക്കായി വിദ്യാർത്ഥികൾ തയ്യാറാക്കിയ സൗജന്യ കപ്പൽ പരിശോധനാ ഉപകരണം. കൂടുതൽ വായിക്കാൻ തലക്കെട്ടിൽ അമർത്തുക.','What this can\'t do':'ഇതിന് ചെയ്യാനാകാത്തത്','What it is':'ഇത് എന്താണ്','After the headlines':'വാർത്തകൾക്കപ്പുറം','Where the data comes from':'വിവരങ്ങളുടെ ഉറവിടം','Who else works on this':'ഇതിൽ മറ്റാരൊക്കെ പ്രവർത്തിക്കുന്നു','If something is wrong':'എന്തെങ്കിലും തെറ്റുണ്ടെങ്കിൽ','Your privacy':'നിങ്ങളുടെ സ്വകാര്യത','Credits':'നന്ദി',
    'Left Aboard is a free tool that helps Indian seafarers check a ship before they sign a contract. India has the most abandoned seafarers of any country: 1,125 in 2025 alone, left on ships without wages, food or a way home. India\'s shipping regulator has now restricted 366 ships linked to abandonment and requires recruitment agencies to check every ship against the international abandonment database. But that information is scattered across a government PDF, a slow international database and several sanctions lists, and none of it is easy for a seafarer to check on a phone.':'കരാറിൽ ഒപ്പിടുന്നതിന് മുമ്പ് ഇന്ത്യൻ നാവികർക്ക് കപ്പൽ പരിശോധിക്കാൻ സഹായിക്കുന്ന സൗജന്യ ഉപകരണമാണ് Left Aboard. മറ്റേതൊരു രാജ്യത്തേക്കാളും കൂടുതൽ നാവികർ ഇന്ത്യയിൽ ഉപേക്ഷിക്കപ്പെട്ടു: 2025-ൽ മാത്രം 1,125 പേരെ വേതനമോ ഭക്ഷണമോ വീട്ടിലേക്കുള്ള വഴിയോ ഇല്ലാതെ കപ്പലിൽ ഉപേക്ഷിച്ചു. ഉപേക്ഷിക്കലുമായി ബന്ധപ്പെട്ട 366 കപ്പലുകൾക്ക് ഇന്ത്യയുടെ ഷിപ്പിംഗ് റെഗുലേറ്റർ നിയന്ത്രണം ഏർപ്പെടുത്തി; നിയമന ഏജൻസികൾ ഓരോ കപ്പലും അന്താരാഷ്ട്ര ഡാറ്റാബേസിൽ പരിശോധിക്കണം. എന്നാൽ വിവരങ്ങൾ സർക്കാർ PDF-ലും മന്ദഗതിയിലുള്ള ഡാറ്റാബേസുകളിലും ഉപരോധപ്പട്ടികകളിലും ചിതറിക്കിടക്കുന്നതിനാൽ ഫോണിൽ പരിശോധിക്കാൻ പ്രയാസമാണ്.',
    'Left Aboard brings it together: enter a ship\'s IMO number and you see whether it is blacklisted or restricted by India, whether it has abandoned crews before, whether it is sanctioned as part of the "shadow fleet", and whether it has stopped moving. It doesn\'t replace official checks. It gives seafarers and their families the same warning signs that regulators use, before they board.':'Left Aboard വിവരങ്ങൾ ഒരുമിച്ച് നൽകുന്നു: കപ്പലിന്റെ IMO നമ്പർ നൽകി ഇന്ത്യയുടെ കരിമ്പട്ടികയിലോ നിയന്ത്രണത്തിലോ ഉണ്ടോ, മുമ്പ് നാവികരെ ഉപേക്ഷിച്ചിട്ടുണ്ടോ, "ഷാഡോ ഫ്ലീറ്റ്" ഉപരോധത്തിലുണ്ടോ, മാസങ്ങളായി നീങ്ങാതെ കിടക്കുകയാണോ എന്ന് കാണാം. ഇത് ഔദ്യോഗിക പരിശോധനകൾക്ക് പകരമല്ല. കപ്പലിൽ കയറുന്നതിന് മുമ്പ് നിയന്ത്രകർ ഉപയോഗിക്കുന്ന മുന്നറിയിപ്പുകൾ നാവികർക്കും കുടുംബങ്ങൾക്കും നൽകുന്നു.',
    'Or find it by name':'അല്ലെങ്കിൽ പേര് ഉപയോഗിച്ച് കണ്ടെത്തുക','Blacklisted':'കരിമ്പട്ടികയിൽ','Restricted':'നിയന്ത്രണമുള്ളത്','Type a ship name':'കപ്പലിന്റെ പേര് ടൈപ്പ് ചെയ്യുക','Show more':'കൂടുതൽ കാണിക്കുക','Check':'പരിശോധിക്കുക',
  },
  hi: {
    Home:'होम',Ships:'जहाज़',Globe:'ग्लोब',About:'जानकारी',Report:'रिपोर्ट','Choose language':'भाषा चुनें',
    'A clearer picture before you board':'जहाज़ पर चढ़ने से पहले साफ़ जानकारी','Know the ship before you sign.':'हस्ताक्षर से पहले जहाज़ को जानें।',
    'Left Aboard is a free tool that helps Indian seafarers and their families check a ship before a contract is signed.':'Left Aboard एक मुफ़्त टूल है जो भारतीय नाविकों और उनके परिवारों को अनुबंध पर हस्ताक्षर से पहले जहाज़ की जाँच करने में मदद करता है।',
    "Enter a ship's IMO number":'जहाज़ का IMO नंबर डालें','7 digits, on your contract. ':'अनुबंध पर दिए 7 अंक। ','Find a ship by name':'नाम से जहाज़ खोजें',
    'The risk is real':'जोखिम वास्तविक है','Too much critical information is hard to find.':'ज़रूरी जानकारी ढूँढ़ना मुश्किल है।',
    'India has more abandoned seafarers than any other country: 1,125 in 2025 alone, left aboard without wages, food or a way home.':'भारत में किसी भी अन्य देश से अधिक नाविकों को बेसहारा छोड़ा गया: केवल 2025 में 1,125 नाविकों को बिना वेतन, भोजन या घर लौटने के रास्ते के जहाज़ पर छोड़ दिया गया।',
    "India's shipping regulator has restricted 366 ships linked to abandonment and requires recruitment agencies to check ships against the international abandonment database. The warnings are scattered across government documents, slow databases and sanctions lists, and are difficult to check on a phone.":'भारत के नौवहन नियामक ने नाविकों को छोड़ने से जुड़े 366 जहाज़ों पर प्रतिबंध लगाए हैं और भर्ती एजेंसियों को अंतरराष्ट्रीय परित्याग डेटाबेस में जाँच करने को कहा है। चेतावनियाँ सरकारी दस्तावेज़ों, धीमे डेटाबेस और प्रतिबंध सूचियों में बिखरी हैं, जिन्हें फ़ोन पर देखना कठिन है।',
    'Listed by India':'भारत की सूची में','blacklisted':'काली सूची में','restricted':'प्रतिबंधित','Crews abandoned, by year':'वर्ष के अनुसार छोड़े गए नाविक',
    'One quick check':'एक त्वरित जाँच','Useful warning signs, together.':'काम की चेतावनियाँ, एक जगह।',
    "Enter a ship's IMO number to see whether it is blacklisted or restricted by India, has abandoned crews before, appears on sanctions lists linked to the shadow fleet, or has been sitting still for months.":'जहाज़ का IMO नंबर डालकर देखें कि वह भारत की काली सूची या प्रतिबंधों में है, पहले नाविकों को छोड़ चुका है, शैडो फ़्लीट से जुड़ी प्रतिबंध सूची में है, या महीनों से स्थिर है।',
    'These clues can point to risk. They do not replace official checks. Left Aboard puts the same kinds of warning signs used by regulators within reach of seafarers and their families, before they board.':'ये संकेत जोखिम बता सकते हैं, आधिकारिक जाँच का विकल्प नहीं हैं। जहाज़ पर चढ़ने से पहले Left Aboard नियामकों द्वारा इस्तेमाल की जाने वाली चेतावनियाँ नाविकों और उनके परिवारों तक पहुँचाता है।',
    'Learn how the checks work':'जाँच कैसे होती है जानें','Check first.':'पहले जाँचें।','Board informed.':'जानकारी के साथ चढ़ें।','Free for seafarers and families':'नाविकों और परिवारों के लिए मुफ़्त',
    'About Left Aboard':'Left Aboard के बारे में','A free ship check for Indian seafarers, built by students. Tap a heading to read more.':'भारतीय नाविकों के लिए छात्रों द्वारा बनाया गया मुफ़्त जहाज़ जाँच टूल। और पढ़ने के लिए शीर्षक चुनें।','What this can\'t do':'यह क्या नहीं कर सकता','What it is':'यह क्या है','After the headlines':'ख़बरों के बाद','Where the data comes from':'जानकारी के स्रोत','Who else works on this':'इस पर और कौन काम करता है','If something is wrong':'अगर कुछ ग़लत हो','Your privacy':'आपकी गोपनीयता','Credits':'आभार',
    '"Not on India\'s lists" means not found in these sources. It never means safe.':'"भारत की सूचियों में नहीं" का अर्थ है कि इन स्रोतों में नाम नहीं मिला। इसका अर्थ कभी भी सुरक्षित होना नहीं है।',
    'India\'s list is the one in DGS Order No. 08 of 2026, dated 14 May 2026. Later orders may add or remove ships.':'भारत की सूची 14 मई 2026 के DGS Order No. 08 of 2026 पर आधारित है। बाद के आदेश जहाज़ जोड़ या हटा सकते हैं।',
    'The official order is a scanned PDF. We read it with OCR. All 366 IMO numbers pass their check digit and the counts match the order, but a name, port or date could still be misread. In 26 rows a stamp hides the last digit of the year; we show those dates as incomplete.':'आधिकारिक आदेश स्कैन किया हुआ PDF है, जिसे हमने OCR से पढ़ा। सभी 366 IMO नंबरों के चेक डिजिट सही हैं और गिनती आदेश से मेल खाती है, फिर भी नाम, बंदरगाह या तारीख गलत पढ़ी जा सकती है। 26 पंक्तियों में मुहर वर्ष का आख़िरी अंक छिपाती है; उन तारीखों को अधूरा दिखाया गया है।',
    'Our snapshot of the ILO/IMO abandonment database is not loaded yet.':'ILO/IMO परित्याग डेटाबेस का हमारा स्नैपशॉट अभी लोड नहीं हुआ है।',
    'Until it is, abandonment history comes only from India\'s order, and the risk card links to the official database.':'इसके लोड होने तक परित्याग का इतिहास केवल भारत के आदेश से लिया गया है; जोखिम कार्ड आधिकारिक डेटाबेस का लिंक देता है।',
    'The ILO/IMO abandonment data is a snapshot, and official reports reach that database late.':'ILO/IMO परित्याग डेटा एक स्नैपशॉट है और आधिकारिक रिपोर्टें उस डेटाबेस तक देर से पहुँचती हैं।',
    'Sanctions: we check the official lists of the United States (OFAC), the United Kingdom and Canada. EU, Swiss and Ukrainian sanctions appear only where Ukraine\'s GUR shadow-fleet tracker reports them, and that tracker covers tankers only. Japan, Australia, New Zealand and UN lists are not included.':'प्रतिबंध: हम अमेरिका (OFAC), यूनाइटेड किंगडम और कनाडा की आधिकारिक सूचियाँ जाँचते हैं। EU, स्विस और यूक्रेनी प्रतिबंध केवल तभी दिखते हैं जब यूक्रेन का GUR शैडो-फ़्लीट ट्रैकर उन्हें दर्ज करता है; यह ट्रैकर केवल टैंकरों को कवर करता है। जापान, ऑस्ट्रेलिया, न्यूज़ीलैंड और UN की सूचियाँ शामिल नहीं हैं।',
    'Ship positions come from aisstream.io, a free feed with gaps. Ships can switch their transponder off. "Stationary" covers only the hours since our server began listening, never longer.':'जहाज़ों की स्थिति aisstream.io की मुफ़्त फ़ीड से आती है, जिसमें अंतराल हो सकते हैं। जहाज़ अपना ट्रांसपोंडर बंद कर सकते हैं। "स्थिर" का मतलब केवल वे घंटे हैं जब से हमारे सर्वर ने डेटा सुनना शुरू किया—इससे अधिक नहीं।',
    'On the globe, a ship with no live position is drawn at the port where its abandonment was reported. It may have left. "Days ago" counts from the reported date; it does not mean the case is still open.':'ग्लोब पर लाइव स्थिति न मिलने वाले जहाज़ को उस बंदरगाह पर दिखाया जाता है जहाँ उसके परित्याग की रिपोर्ट हुई थी। वह वहाँ से जा चुका हो सकता है। "इतने दिन पहले" रिपोर्ट की तारीख से गिना जाता है; इसका अर्थ यह नहीं कि मामला अभी भी खुला है।',
    'The moving ships on the globe start at real positions, but their drift is sped up so that the direction of traffic is visible.':'ग्लोब पर चलते जहाज़ वास्तविक स्थानों से शुरू होते हैं, लेकिन यातायात की दिशा दिखाने के लिए उनकी गति तेज़ की गई है।',
    'The flag from a ship\'s radio identity (MMSI) is the flag it broadcasts, which can be wrong or out of date. French and German second registers are on the ITF list but cannot be told apart from the main registers, so we do not mark them.':'जहाज़ की रेडियो पहचान (MMSI) से दिखाया गया ध्वज वही है जो वह प्रसारित करता है; यह गलत या पुराना हो सकता है। फ्रांस और जर्मनी की दूसरी रजिस्ट्रियाँ ITF सूची में हैं, लेकिन मुख्य रजिस्ट्रियों से अलग नहीं पहचानी जा सकतीं, इसलिए उन्हें चिह्नित नहीं किया जाता।',
    'This is a student project built in one weekend. It is not legal or employment advice. Always confirm with DG Shipping or the ITF.':'यह एक सप्ताहांत में बनाया गया छात्र प्रोजेक्ट है। यह कानूनी या रोज़गार संबंधी सलाह नहीं है। DG Shipping या ITF से हमेशा पुष्टि करें।',
    'In 2014, new maritime rules were supposed to stop shipowners from abandoning their crews, and the story left the news. Instead, 2025 set a record, with Indian seafarers abandoned more than any other nationality, so we built a tool that lets them check a ship before they step aboard.':'2014 में नए समुद्री नियम जहाज़ मालिकों को चालक-दल छोड़ने से रोकने के लिए बने थे और यह मुद्दा ख़बरों से गायब हो गया। इसके बजाय 2025 में रिकॉर्ड संख्या में भारतीय नाविकों को छोड़ा गया। इसलिए हमने ऐसा टूल बनाया जिससे वे जहाज़ पर चढ़ने से पहले उसकी जाँच कर सकें।',
    'We are not the first to care about this, and the organisations below do the real work. What was missing is one step a seafarer can do on a phone.':'इस समस्या की चिंता करने वाले हम पहले नहीं हैं; नीचे दिए संगठन ज़मीनी काम करते हैं। कमी बस ऐसे एक कदम की थी जिसे नाविक फ़ोन पर कर सकें।',
    'No accounts. No names, phone numbers or emails. The server keeps no log of which ships are looked up, and there is no database to store one in.':'कोई खाता नहीं। नाम, फ़ोन नंबर या ईमेल नहीं। सर्वर यह रिकॉर्ड नहीं रखता कि कौन से जहाज़ खोजे गए, और इसे रखने के लिए कोई डेटाबेस भी नहीं है।',
    'Left Aboard is a free tool that helps Indian seafarers check a ship before they sign a contract. India has the most abandoned seafarers of any country: 1,125 in 2025 alone, left on ships without wages, food or a way home. India\'s shipping regulator has now restricted 366 ships linked to abandonment and requires recruitment agencies to check every ship against the international abandonment database. But that information is scattered across a government PDF, a slow international database and several sanctions lists, and none of it is easy for a seafarer to check on a phone.':'Left Aboard एक मुफ़्त टूल है जो भारतीय नाविकों को अनुबंध पर हस्ताक्षर करने से पहले जहाज़ जाँचने में मदद करता है। किसी भी अन्य देश से अधिक नाविक भारत में बेसहारा छोड़े गए: केवल 2025 में 1,125 नाविकों को बिना वेतन, भोजन या घर लौटने के रास्ते के जहाज़ पर छोड़ दिया गया। भारत के नौवहन नियामक ने इससे जुड़े 366 जहाज़ों पर प्रतिबंध लगाए हैं और भर्ती एजेंसियों को हर जहाज़ अंतरराष्ट्रीय डेटाबेस में जाँचने को कहा है। यह जानकारी सरकारी PDF, धीमे डेटाबेस और प्रतिबंध सूचियों में बिखरी है, जिसे फ़ोन पर देखना कठिन है।',
    'Left Aboard brings it together: enter a ship\'s IMO number and you see whether it is blacklisted or restricted by India, whether it has abandoned crews before, whether it is sanctioned as part of the "shadow fleet", and whether it has stopped moving. It doesn\'t replace official checks. It gives seafarers and their families the same warning signs that regulators use, before they board.':'Left Aboard यह जानकारी एक जगह लाता है: जहाज़ का IMO नंबर डालकर देखें कि वह भारत की काली सूची या प्रतिबंधों में है, पहले नाविकों को छोड़ चुका है, "शैडो फ़्लीट" प्रतिबंधों में है, या महीनों से स्थिर है। यह आधिकारिक जाँच का विकल्प नहीं है। जहाज़ पर चढ़ने से पहले यह नाविकों और परिवारों को नियामकों वाले चेतावनी संकेत दिखाता है।',
    'Or find it by name':'या नाम से खोजें','Blacklisted':'काली सूची में','Restricted':'प्रतिबंधित','Type a ship name':'जहाज़ का नाम लिखें','Show more':'और दिखाएँ','Check':'जाँचें',
  },
  mr: {
    Home:'मुख्यपृष्ठ',Ships:'जहाजे',Globe:'ग्लोब',About:'माहिती',Report:'अहवाल','Choose language':'भाषा निवडा',
    'A clearer picture before you board':'जहाजावर चढण्यापूर्वी स्पष्ट माहिती','Know the ship before you sign.':'सही करण्यापूर्वी जहाजाची माहिती घ्या.',
    'Left Aboard is a free tool that helps Indian seafarers and their families check a ship before a contract is signed.':'करारावर सही करण्यापूर्वी भारतीय नाविक आणि त्यांच्या कुटुंबांना जहाज तपासण्यास मदत करणारे Left Aboard हे मोफत साधन आहे.',
    'India has more abandoned seafarers than any other country: 1,125 in 2025 alone, left aboard without wages, food or a way home.':'इतर कोणत्याही देशापेक्षा भारतातील अधिक नाविकांना सोडून दिले जाते: २०२५ मध्येच १,१२५ जणांना वेतन, अन्न किंवा घरी परतण्याचा मार्ग नसताना जहाजावर सोडले गेले.',
    "India's shipping regulator has restricted 366 ships linked to abandonment and requires recruitment agencies to check ships against the international abandonment database. The warnings are scattered across government documents, slow databases and sanctions lists, and are difficult to check on a phone.":'नाविकांना सोडून देण्याशी संबंधित ३६६ जहाजांवर भारताच्या नौवहन नियामकाने निर्बंध घातले आहेत. भरती संस्थांनी आंतरराष्ट्रीय परित्याग डेटाबेसमध्ये जहाजे तपासणे आवश्यक आहे. इशारे सरकारी कागदपत्रे, संथ डेटाबेस आणि निर्बंधांच्या याद्यांमध्ये विखुरलेले असल्याने फोनवर तपासणे कठीण आहे.',
    "Enter a ship's IMO number":'जहाजाचा IMO क्रमांक टाका','7 digits, on your contract. ':'करारावरचा ७ अंकी क्रमांक. ','Find a ship by name':'नावाने जहाज शोधा',
    'The risk is real':'धोका खरा आहे','Too much critical information is hard to find.':'महत्त्वाची माहिती शोधणे कठीण आहे.',
    'Listed by India':'भारताच्या यादीत','blacklisted':'काळ्या यादीत','restricted':'निर्बंधित','Crews abandoned, by year':'वर्षानुसार सोडलेले नाविक',
    'One quick check':'एक झटपट तपासणी','Useful warning signs, together.':'उपयुक्त इशारे एकाच ठिकाणी.',
    "Enter a ship's IMO number to see whether it is blacklisted or restricted by India, has abandoned crews before, appears on sanctions lists linked to the shadow fleet, or has been sitting still for months.":'जहाजाचा IMO क्रमांक टाकून ते भारताच्या काळ्या यादीत किंवा निर्बंधांत आहे का, आधी नाविकांना सोडून दिले आहे का, शॅडो फ्लीटच्या निर्बंध यादीत आहे का किंवा अनेक महिने स्थिर आहे का ते पाहा.',
    'These clues can point to risk. They do not replace official checks. Left Aboard puts the same kinds of warning signs used by regulators within reach of seafarers and their families, before they board.':'हे संकेत धोक्याची शक्यता दाखवू शकतात; ते अधिकृत तपासणीची जागा घेत नाहीत. जहाजावर चढण्यापूर्वी नियामक वापरत असलेले असेच इशारे Left Aboard नाविक आणि त्यांच्या कुटुंबांपर्यंत पोहोचवते.',
    'Learn how the checks work':'तपासणी कशी होते ते जाणून घ्या','Check first.':'आधी तपासा.','Board informed.':'माहिती घेऊन चढा.','Free for seafarers and families':'नाविक आणि कुटुंबांसाठी मोफत',
    'About Left Aboard':'Left Aboard बद्दल','A free ship check for Indian seafarers, built by students. Tap a heading to read more.':'भारतीय नाविकांसाठी विद्यार्थ्यांनी तयार केलेले जहाज तपासण्याचे मोफत साधन. अधिक वाचण्यासाठी शीर्षकावर टॅप करा.','What this can\'t do':'हे काय करू शकत नाही','What it is':'हे काय आहे','After the headlines':'बातम्यांपलीकडे','Where the data comes from':'माहितीचे स्रोत','Who else works on this':'यावर आणखी कोण काम करते','If something is wrong':'काही चुकीचे असल्यास','Your privacy':'तुमची गोपनीयता','Credits':'आभार',
    'Left Aboard is a free tool that helps Indian seafarers check a ship before they sign a contract. India has the most abandoned seafarers of any country: 1,125 in 2025 alone, left on ships without wages, food or a way home. India\'s shipping regulator has now restricted 366 ships linked to abandonment and requires recruitment agencies to check every ship against the international abandonment database. But that information is scattered across a government PDF, a slow international database and several sanctions lists, and none of it is easy for a seafarer to check on a phone.':'करारावर सही करण्यापूर्वी भारतीय नाविकांना जहाज तपासण्यास मदत करणारे Left Aboard हे मोफत साधन आहे. इतर कोणत्याही देशापेक्षा भारतातील अधिक नाविकांना सोडून दिले जाते: २०२५ मध्येच १,१२५ जणांना वेतन, अन्न किंवा घरी परतण्याचा मार्ग नसताना जहाजावर सोडले गेले. भारताच्या नौवहन नियामकाने याच्याशी संबंधित ३६६ जहाजांवर निर्बंध घातले आहेत आणि भरती संस्थांनी प्रत्येक जहाज आंतरराष्ट्रीय डेटाबेसमध्ये तपासणे आवश्यक आहे. ही माहिती सरकारी PDF, संथ डेटाबेस आणि निर्बंधांच्या याद्यांमध्ये विखुरलेली असल्याने फोनवर तपासणे कठीण आहे.',
    'Left Aboard brings it together: enter a ship\'s IMO number and you see whether it is blacklisted or restricted by India, whether it has abandoned crews before, whether it is sanctioned as part of the "shadow fleet", and whether it has stopped moving. It doesn\'t replace official checks. It gives seafarers and their families the same warning signs that regulators use, before they board.':'Left Aboard ही माहिती एकत्र आणते: जहाजाचा IMO क्रमांक टाकून ते भारताच्या काळ्या यादीत किंवा निर्बंधांत आहे का, आधी नाविकांना सोडून दिले आहे का, "शॅडो फ्लीट" निर्बंधांत आहे का किंवा काही महिन्यांपासून स्थिर आहे का ते पाहा. हे अधिकृत तपासणीचा पर्याय नाही. जहाजावर चढण्यापूर्वी नियामक वापरतात तेच इशारे नाविक आणि त्यांच्या कुटुंबांपर्यंत पोहोचवते.',
    'Or find it by name':'किंवा नावाने शोधा','Blacklisted':'काळ्या यादीत','Restricted':'निर्बंधित','Type a ship name':'जहाजाचे नाव टाइप करा','Show more':'अधिक दाखवा','Check':'तपासा',
  },
  gu: {
    Home:'હોમ',Ships:'જહાજો',Globe:'ગ્લોબ',About:'વિશે',Report:'અહેવાલ','Choose language':'ભાષા પસંદ કરો',
    'A clearer picture before you board':'જહાજમાં ચઢતા પહેલાં સ્પષ્ટ માહિતી','Know the ship before you sign.':'સહી કરતાં પહેલાં જહાજને જાણો.',
    'Left Aboard is a free tool that helps Indian seafarers and their families check a ship before a contract is signed.':'કરાર પર સહી કરતાં પહેલાં ભારતીય ખલાસીઓ અને તેમના પરિવારોને જહાજ તપાસવામાં મદદ કરતું Left Aboard મફત સાધન છે.',
    'India has more abandoned seafarers than any other country: 1,125 in 2025 alone, left aboard without wages, food or a way home.':'અન્ય કોઈપણ દેશ કરતાં ભારતમાં વધુ ખલાસીઓને ત્યજી દેવામાં આવ્યા: ફક્ત 2025માં 1,125 લોકોને વેતન, ખોરાક કે ઘરે જવાના રસ્તા વિના જહાજ પર છોડી દેવાયા.',
    "India's shipping regulator has restricted 366 ships linked to abandonment and requires recruitment agencies to check ships against the international abandonment database. The warnings are scattered across government documents, slow databases and sanctions lists, and are difficult to check on a phone.":'ખલાસીઓને ત્યજી દેવા સાથે જોડાયેલા 366 જહાજો પર ભારતના શિપિંગ નિયમનકારે પ્રતિબંધ મૂક્યો છે. ભરતી એજન્સીઓએ આંતરરાષ્ટ્રીય ત્યાગ ડેટાબેઝમાં જહાજો તપાસવાના છે. ચેતવણીઓ સરકારી દસ્તાવેજો, ધીમા ડેટાબેઝ અને પ્રતિબંધની યાદીઓમાં ફેલાયેલી છે, જેથી ફોન પર તપાસવી મુશ્કેલ છે.',
    "Enter a ship's IMO number":'જહાજનો IMO નંબર દાખલ કરો','7 digits, on your contract. ':'કરારમાં આપેલા 7 અંક. ','Find a ship by name':'નામથી જહાજ શોધો',
    'The risk is real':'જોખમ વાસ્તવિક છે','Too much critical information is hard to find.':'મહત્ત્વની માહિતી શોધવી મુશ્કેલ છે.',
    'Listed by India':'ભારતની યાદીમાં','blacklisted':'કાળી યાદીમાં','restricted':'પ્રતિબંધિત','Crews abandoned, by year':'વર્ષ પ્રમાણે ત્યજી દેવાયેલા ખલાસીઓ',
    'One quick check':'એક ઝડપી તપાસ','Useful warning signs, together.':'ઉપયોગી ચેતવણીઓ એકસાથે.',
    "Enter a ship's IMO number to see whether it is blacklisted or restricted by India, has abandoned crews before, appears on sanctions lists linked to the shadow fleet, or has been sitting still for months.":'જહાજનો IMO નંબર દાખલ કરીને જાણો કે તે ભારતની કાળી યાદી કે પ્રતિબંધોમાં છે, અગાઉ ખલાસીઓને ત્યજી ચૂક્યું છે, શેડો ફ્લીટ પ્રતિબંધોની યાદીમાં છે કે મહિનાઓથી સ્થિર છે.',
    'These clues can point to risk. They do not replace official checks. Left Aboard puts the same kinds of warning signs used by regulators within reach of seafarers and their families, before they board.':'આ સંકેતો જોખમ બતાવી શકે છે, પરંતુ સત્તાવાર તપાસનો વિકલ્પ નથી. જહાજમાં ચઢતા પહેલાં નિયમનકારો વાપરે છે તેવી ચેતવણીઓ Left Aboard ખલાસીઓ અને તેમના પરિવારો સુધી પહોંચાડે છે.',
    'Learn how the checks work':'તપાસ કેવી રીતે થાય તે જાણો','Check first.':'પહેલાં તપાસો.','Board informed.':'જાણકારી સાથે ચઢો.','Free for seafarers and families':'ખલાસીઓ અને પરિવારો માટે મફત',
    'About Left Aboard':'Left Aboard વિશે','A free ship check for Indian seafarers, built by students. Tap a heading to read more.':'ભારતીય ખલાસીઓ માટે વિદ્યાર્થીઓએ બનાવેલું મફત જહાજ તપાસ સાધન. વધુ વાંચવા માટે મથાળા પર ટૅપ કરો.','What this can\'t do':'આ શું કરી શકતું નથી','What it is':'આ શું છે','After the headlines':'સમાચાર પછી','Where the data comes from':'માહિતીના સ્ત્રોત','Who else works on this':'આના પર બીજા કોણ કામ કરે છે','If something is wrong':'કંઈ ખોટું હોય તો','Your privacy':'તમારી ગોપનીયતા','Credits':'આભાર',
    'Left Aboard is a free tool that helps Indian seafarers check a ship before they sign a contract. India has the most abandoned seafarers of any country: 1,125 in 2025 alone, left on ships without wages, food or a way home. India\'s shipping regulator has now restricted 366 ships linked to abandonment and requires recruitment agencies to check every ship against the international abandonment database. But that information is scattered across a government PDF, a slow international database and several sanctions lists, and none of it is easy for a seafarer to check on a phone.':'કરાર પર સહી કરતાં પહેલાં ભારતીય ખલાસીઓને જહાજ તપાસવામાં મદદ કરતું Left Aboard મફત સાધન છે. અન્ય કોઈપણ દેશ કરતાં ભારતમાં વધુ ખલાસીઓને ત્યજી દેવામાં આવ્યા: ફક્ત 2025માં 1,125 લોકોને વેતન, ખોરાક કે ઘરે જવાના રસ્તા વિના જહાજ પર છોડી દેવાયા. ભારતના શિપિંગ નિયમનકારે આ સાથે જોડાયેલા 366 જહાજો પર પ્રતિબંધ મૂક્યો છે અને ભરતી એજન્સીઓને દરેક જહાજ આંતરરાષ્ટ્રીય ડેટાબેઝમાં તપાસવા કહ્યું છે. માહિતી સરકારી PDF, ધીમા ડેટાબેઝ અને પ્રતિબંધોની યાદીઓમાં ફેલાયેલી હોવાથી ફોન પર તપાસવી મુશ્કેલ છે.',
    'Left Aboard brings it together: enter a ship\'s IMO number and you see whether it is blacklisted or restricted by India, whether it has abandoned crews before, whether it is sanctioned as part of the "shadow fleet", and whether it has stopped moving. It doesn\'t replace official checks. It gives seafarers and their families the same warning signs that regulators use, before they board.':'Left Aboard માહિતી એકઠી કરે છે: જહાજનો IMO નંબર દાખલ કરીને જાણો કે તે ભારતની કાળી યાદી કે પ્રતિબંધોમાં છે, અગાઉ ખલાસીઓને ત્યજી ચૂક્યું છે, "શેડો ફ્લીટ" પ્રતિબંધોમાં છે કે મહિનાઓથી સ્થિર છે. આ સત્તાવાર તપાસનો વિકલ્પ નથી. જહાજમાં ચઢતા પહેલાં નિયમનકારો વાપરે છે તેવી ચેતવણીઓ ખલાસીઓ અને તેમના પરિવારો સુધી પહોંચાડે છે.',
    'Or find it by name':'અથવા નામથી શોધો','Blacklisted':'કાળી યાદીમાં','Restricted':'પ્રતિબંધિત','Type a ship name':'જહાજનું નામ લખો','Show more':'વધુ બતાવો','Check':'તપાસો',
  },
};

const REPORT_TRANSLATIONS = {
  bn: {
    'Report a ship or concern':'জাহাজ বা উদ্বেগের প্রতিবেদন','Tell us what you found. You can report a ship whether or not it appears in our database.':'আপনি কী পেয়েছেন জানান। আমাদের ডেটাবেসে জাহাজটি থাকুক বা না থাকুক, আপনি প্রতিবেদন করতে পারেন।','Your name':'আপনার নাম','First name':'নামের প্রথম অংশ','Middle name':'মাঝের নাম','(optional)':'(ঐচ্ছিক)','Last name':'নামের শেষ অংশ','Ship details':'জাহাজের তথ্য','Identify the ship by':'জাহাজটি শনাক্ত করুন','IMO number':'IMO নম্বর','Ship name':'জাহাজের নাম','IMO number or ship name':'IMO নম্বর বা জাহাজের নাম','Enter the ship name or IMO number':'জাহাজের নাম বা IMO নম্বর লিখুন','If you cannot find the ship in Left Aboard, you can still submit its details here.':'Left Aboard-এ জাহাজটি না পেলেও এখানে তার তথ্য পাঠাতে পারেন।','Can you find it in Left Aboard?':'Left Aboard-এ কি জাহাজটি খুঁজে পেয়েছেন?','Not sure':'নিশ্চিত নই','Yes, I found it':'হ্যাঁ, পেয়েছি','No, it is not listed':'না, তালিকায় নেই','What would you like to report?':'আপনি কী জানাতে চান?','Share what happened, including dates or location if known.':'কী ঘটেছে জানান; জানা থাকলে তারিখ বা স্থানও লিখুন।','Describe the concern and any useful context (at least 20 characters).':'সমস্যা ও প্রাসঙ্গিক তথ্য লিখুন (অন্তত ২০ অক্ষর)।','Contact details':'যোগাযোগের তথ্য','Both are required so Left Aboard can follow up about this report.':'এই প্রতিবেদন সম্পর্কে যোগাযোগের জন্য দুটিই প্রয়োজন।','Phone number':'ফোন নম্বর','Email address':'ইমেল ঠিকানা','I agree Left Aboard may use these contact details to follow up about this report.':'এই প্রতিবেদন সম্পর্কে যোগাযোগে Left Aboard আমার তথ্য ব্যবহার করতে পারে—আমি সম্মত।','Your report and contact details will be emailed to Left Aboard. The website does not save them in a database.':'আপনার প্রতিবেদন ও যোগাযোগের তথ্য ইমেলে Left Aboard-এ পাঠানো হবে। ওয়েবসাইট এগুলি ডেটাবেসে সংরক্ষণ করে না।','Submitting requires an internet connection to the Left Aboard server.':'জমা দিতে Left Aboard সার্ভারের সঙ্গে ইন্টারনেট সংযোগ প্রয়োজন।','Leave this field empty':'এই ঘরটি খালি রাখুন','Send report':'প্রতিবেদন পাঠান',
  },
  te: {
    'Report a ship or concern':'నౌక లేదా సమస్యను నివేదించండి','Tell us what you found. You can report a ship whether or not it appears in our database.':'మీరు గమనించినది చెప్పండి. మా డేటాబేస్‌లో ఉన్నా లేకపోయినా నౌకను నివేదించవచ్చు.','Your name':'మీ పేరు','First name':'మొదటి పేరు','Middle name':'మధ్య పేరు','(optional)':'(ఐచ్ఛికం)','Last name':'ఇంటి పేరు','Ship details':'నౌక వివరాలు','Identify the ship by':'నౌకను గుర్తించండి','IMO number':'IMO నంబర్','Ship name':'నౌక పేరు','IMO number or ship name':'IMO నంబర్ లేదా నౌక పేరు','Enter the ship name or IMO number':'నౌక పేరు లేదా IMO నంబర్ నమోదు చేయండి','If you cannot find the ship in Left Aboard, you can still submit its details here.':'Left Aboard‌లో నౌక కనిపించకపోయినా దాని వివరాలను ఇక్కడ పంపవచ్చు.','Can you find it in Left Aboard?':'Left Aboard‌లో అది కనిపించిందా?','Not sure':'తెలియదు','Yes, I found it':'అవును, కనిపించింది','No, it is not listed':'లేదు, జాబితాలో లేదు','What would you like to report?':'మీరు ఏమి నివేదించాలనుకుంటున్నారు?','Share what happened, including dates or location if known.':'ఏం జరిగిందో చెప్పండి; తేదీ లేదా ప్రదేశం తెలిస్తే చేర్చండి.','Describe the concern and any useful context (at least 20 characters).':'సమస్యను, ఉపయోగకరమైన వివరాలను రాయండి (కనీసం 20 అక్షరాలు).','Contact details':'సంప్రదింపు వివరాలు','Both are required so Left Aboard can follow up about this report.':'ఈ నివేదికపై సంప్రదించడానికి రెండూ అవసరం.','Phone number':'ఫోన్ నంబర్','Email address':'ఇమెయిల్ చిరునామా','I agree Left Aboard may use these contact details to follow up about this report.':'ఈ నివేదికపై సంప్రదించడానికి Left Aboard నా వివరాలను ఉపయోగించవచ్చని అంగీకరిస్తున్నాను.','Your report and contact details will be emailed to Left Aboard. The website does not save them in a database.':'మీ నివేదిక, సంప్రదింపు వివరాలు Left Aboard‌కు ఇమెయిల్ అవుతాయి. వెబ్‌సైట్ వాటిని డేటాబేస్‌లో నిల్వ చేయదు.','Submitting requires an internet connection to the Left Aboard server.':'సమర్పించడానికి Left Aboard సర్వర్‌కు ఇంటర్నెట్ కనెక్షన్ అవసరం.','Leave this field empty':'ఈ ఖాళీని అలాగే ఉంచండి','Send report':'నివేదిక పంపండి',
  },
  kn: {
    'Report a ship or concern':'ಹಡಗು ಅಥವಾ ಸಮಸ್ಯೆಯ ವರದಿ','Tell us what you found. You can report a ship whether or not it appears in our database.':'ನೀವು ಕಂಡದ್ದನ್ನು ತಿಳಿಸಿ. ನಮ್ಮ ಡೇಟಾಬೇಸ್‌ನಲ್ಲಿ ಹಡಗು ಇದ್ದರೂ ಇಲ್ಲದಿದ್ದರೂ ವರದಿ ಮಾಡಬಹುದು.','Your name':'ನಿಮ್ಮ ಹೆಸರು','First name':'ಮೊದಲ ಹೆಸರು','Middle name':'ಮಧ್ಯದ ಹೆಸರು','(optional)':'(ಐಚ್ಛಿಕ)','Last name':'ಕೊನೆಯ ಹೆಸರು','Ship details':'ಹಡಗಿನ ವಿವರಗಳು','Identify the ship by':'ಹಡಗನ್ನು ಗುರುತಿಸುವ ವಿಧಾನ','IMO number':'IMO ಸಂಖ್ಯೆ','Ship name':'ಹಡಗಿನ ಹೆಸರು','IMO number or ship name':'IMO ಸಂಖ್ಯೆ ಅಥವಾ ಹಡಗಿನ ಹೆಸರು','Enter the ship name or IMO number':'ಹಡಗಿನ ಹೆಸರು ಅಥವಾ IMO ಸಂಖ್ಯೆ ನಮೂದಿಸಿ','If you cannot find the ship in Left Aboard, you can still submit its details here.':'Left Aboard‌ನಲ್ಲಿ ಹಡಗು ಕಾಣದಿದ್ದರೂ ಅದರ ವಿವರಗಳನ್ನು ಇಲ್ಲಿ ಕಳುಹಿಸಬಹುದು.','Can you find it in Left Aboard?':'Left Aboard‌ನಲ್ಲಿ ಅದು ಕಾಣುತ್ತದೆಯೇ?','Not sure':'ಖಚಿತವಿಲ್ಲ','Yes, I found it':'ಹೌದು, ಕಂಡಿದೆ','No, it is not listed':'ಇಲ್ಲ, ಪಟ್ಟಿಯಲ್ಲಿಲ್ಲ','What would you like to report?':'ನೀವು ಏನನ್ನು ವರದಿ ಮಾಡಲು ಬಯಸುತ್ತೀರಿ?','Share what happened, including dates or location if known.':'ಏನಾಯಿತು ಎಂದು ತಿಳಿಸಿ; ಗೊತ್ತಿದ್ದರೆ ದಿನಾಂಕ ಅಥವಾ ಸ್ಥಳ ಸೇರಿಸಿ.','Describe the concern and any useful context (at least 20 characters).':'ಸಮಸ್ಯೆ ಮತ್ತು ಉಪಯುಕ್ತ ವಿವರಗಳನ್ನು ಬರೆಯಿರಿ (ಕನಿಷ್ಠ 20 ಅಕ್ಷರಗಳು).','Contact details':'ಸಂಪರ್ಕ ವಿವರಗಳು','Both are required so Left Aboard can follow up about this report.':'ಈ ವರದಿಯ ಕುರಿತು ಸಂಪರ್ಕಿಸಲು ಎರಡೂ ಅಗತ್ಯ.','Phone number':'ಫೋನ್ ಸಂಖ್ಯೆ','Email address':'ಇಮೇಲ್ ವಿಳಾಸ','I agree Left Aboard may use these contact details to follow up about this report.':'ಈ ವರದಿಯ ಕುರಿತು ಸಂಪರ್ಕಿಸಲು Left Aboard ನನ್ನ ವಿವರಗಳನ್ನು ಬಳಸಬಹುದು ಎಂದು ಒಪ್ಪುತ್ತೇನೆ.','Your report and contact details will be emailed to Left Aboard. The website does not save them in a database.':'ನಿಮ್ಮ ವರದಿ ಮತ್ತು ಸಂಪರ್ಕ ವಿವರಗಳನ್ನು Left Aboard‌ಗೆ ಇಮೇಲ್ ಮಾಡಲಾಗುತ್ತದೆ. ವೆಬ್‌ಸೈಟ್ ಅವುಗಳನ್ನು ಡೇಟಾಬೇಸ್‌ನಲ್ಲಿ ಉಳಿಸುವುದಿಲ್ಲ.','Leave this field empty':'ಈ ಜಾಗವನ್ನು ಖಾಲಿ ಬಿಡಿ','Send report':'ವರದಿ ಕಳುಹಿಸಿ',
  },
  ml: {
    'Report a ship or concern':'കപ്പലോ ആശങ്കയോ റിപ്പോർട്ട് ചെയ്യുക','Tell us what you found. You can report a ship whether or not it appears in our database.':'നിങ്ങൾ കണ്ടെത്തിയത് അറിയിക്കുക. ഞങ്ങളുടെ ഡാറ്റാബേസിൽ കപ്പൽ ഉണ്ടെങ്കിലും ഇല്ലെങ്കിലും റിപ്പോർട്ട് ചെയ്യാം.','Your name':'നിങ്ങളുടെ പേര്','First name':'ആദ്യ പേര്','Middle name':'മധ്യനാമം','(optional)':'(ഐച്ഛികം)','Last name':'അവസാന പേര്','Ship details':'കപ്പൽ വിവരങ്ങൾ','Identify the ship by':'കപ്പൽ തിരിച്ചറിയുന്നത്','IMO number':'IMO നമ്പർ','Ship name':'കപ്പലിന്റെ പേര്','IMO number or ship name':'IMO നമ്പറോ കപ്പലിന്റെ പേരോ','Enter the ship name or IMO number':'കപ്പലിന്റെ പേരോ IMO നമ്പറോ നൽകുക','If you cannot find the ship in Left Aboard, you can still submit its details here.':'Left Aboard-ൽ കപ്പൽ കണ്ടെത്താനായില്ലെങ്കിലും വിവരങ്ങൾ ഇവിടെ അയക്കാം.','Can you find it in Left Aboard?':'Left Aboard-ൽ ഇത് കണ്ടെത്തിയോ?','Not sure':'ഉറപ്പില്ല','Yes, I found it':'അതെ, കണ്ടെത്തി','No, it is not listed':'ഇല്ല, പട്ടികയിലില്ല','What would you like to report?':'എന്താണ് റിപ്പോർട്ട് ചെയ്യേണ്ടത്?','Share what happened, including dates or location if known.':'എന്താണ് സംഭവിച്ചതെന്ന് അറിയിക്കുക; അറിയാമെങ്കിൽ തീയതിയും സ്ഥലവും ചേർക്കുക.','Describe the concern and any useful context (at least 20 characters).':'പ്രശ്നവും സഹായകമായ വിവരങ്ങളും എഴുതുക (കുറഞ്ഞത് 20 അക്ഷരങ്ങൾ).','Contact details':'ബന്ധപ്പെടാനുള്ള വിവരങ്ങൾ','Both are required so Left Aboard can follow up about this report.':'ഈ റിപ്പോർട്ടിനെക്കുറിച്ച് ബന്ധപ്പെടാൻ രണ്ടും ആവശ്യമാണ്.','Phone number':'ഫോൺ നമ്പർ','Email address':'ഇമെയിൽ വിലാസം','I agree Left Aboard may use these contact details to follow up about this report.':'ഈ റിപ്പോർട്ടിനായി ബന്ധപ്പെടാൻ Left Aboard എന്റെ വിവരങ്ങൾ ഉപയോഗിക്കുന്നതിന് സമ്മതിക്കുന്നു.','Your report and contact details will be emailed to Left Aboard. The website does not save them in a database.':'നിങ്ങളുടെ റിപ്പോർട്ടും ബന്ധപ്പെടാനുള്ള വിവരങ്ങളും Left Aboard-ലേക്ക് ഇമെയിൽ ചെയ്യും. വെബ്സൈറ്റ് അവ ഡാറ്റാബേസിൽ സൂക്ഷിക്കില്ല.','Leave this field empty':'ഈ ഇടം ശൂന്യമായി വിടുക','Send report':'റിപ്പോർട്ട് അയയ്ക്കുക',
  },
  hi: {
    'Report a ship or concern':'जहाज़ या चिंता की रिपोर्ट करें','Tell us what you found. You can report a ship whether or not it appears in our database.':'आपने क्या पाया, हमें बताएं। जहाज़ हमारे डेटाबेस में हो या न हो, आप रिपोर्ट कर सकते हैं।','Your name':'आपका नाम','First name':'पहला नाम','Middle name':'मध्य नाम','(optional)':'(वैकल्पिक)','Last name':'उपनाम','Ship details':'जहाज़ का विवरण','Identify the ship by':'जहाज़ की पहचान करें','IMO number':'IMO नंबर','Ship name':'जहाज़ का नाम','IMO number or ship name':'IMO नंबर या जहाज़ का नाम','Enter the ship name or IMO number':'जहाज़ का नाम या IMO नंबर दर्ज करें','If you cannot find the ship in Left Aboard, you can still submit its details here.':'Left Aboard में जहाज़ न मिले, तब भी आप उसका विवरण भेज सकते हैं।','Can you find it in Left Aboard?':'क्या आपको यह Left Aboard में मिला?','Not sure':'पक्का नहीं','Yes, I found it':'हाँ, मिला','No, it is not listed':'नहीं, सूची में नहीं है','What would you like to report?':'आप क्या रिपोर्ट करना चाहते हैं?','Share what happened, including dates or location if known.':'क्या हुआ बताएं; तारीख या जगह पता हो तो जोड़ें।','Describe the concern and any useful context (at least 20 characters).':'समस्या और उपयोगी जानकारी लिखें (कम से कम 20 अक्षर)।','Contact details':'संपर्क विवरण','Both are required so Left Aboard can follow up about this report.':'इस रिपोर्ट पर संपर्क करने के लिए दोनों ज़रूरी हैं।','Phone number':'फ़ोन नंबर','Email address':'ईमेल पता','I agree Left Aboard may use these contact details to follow up about this report.':'मैं सहमत हूँ कि Left Aboard इस रिपोर्ट पर संपर्क के लिए मेरे विवरण इस्तेमाल कर सकता है।','Your report and contact details will be emailed to Left Aboard. The website does not save them in a database.':'आपकी रिपोर्ट और संपर्क विवरण Left Aboard को ईमेल होंगे। वेबसाइट इन्हें डेटाबेस में सहेजती नहीं है।','Leave this field empty':'इस जगह को खाली छोड़ें','Send report':'रिपोर्ट भेजें',
  },
  mr: {
    'Report a ship or concern':'जहाज किंवा समस्येची तक्रार करा','Tell us what you found. You can report a ship whether or not it appears in our database.':'तुम्हाला काय आढळले ते सांगा. जहाज आमच्या डेटाबेसमध्ये असो वा नसो, तुम्ही तक्रार करू शकता.','Your name':'तुमचे नाव','First name':'पहिले नाव','Middle name':'मधले नाव','(optional)':'(ऐच्छिक)','Last name':'आडनाव','Ship details':'जहाजाचा तपशील','Identify the ship by':'जहाज ओळखण्याचा प्रकार','IMO number':'IMO क्रमांक','Ship name':'जहाजाचे नाव','IMO number or ship name':'IMO क्रमांक किंवा जहाजाचे नाव','Enter the ship name or IMO number':'जहाजाचे नाव किंवा IMO क्रमांक टाका','If you cannot find the ship in Left Aboard, you can still submit its details here.':'Left Aboard मध्ये जहाज सापडले नाही तरी त्याचा तपशील येथे पाठवू शकता.','Can you find it in Left Aboard?':'Left Aboard मध्ये ते सापडले का?','Not sure':'खात्री नाही','Yes, I found it':'हो, सापडले','No, it is not listed':'नाही, यादीत नाही','What would you like to report?':'तुम्हाला काय कळवायचे आहे?','Share what happened, including dates or location if known.':'काय घडले ते सांगा; तारीख किंवा ठिकाण माहीत असल्यास लिहा.','Describe the concern and any useful context (at least 20 characters).':'समस्या आणि उपयुक्त माहिती लिहा (किमान 20 अक्षरे).','Contact details':'संपर्क तपशील','Both are required so Left Aboard can follow up about this report.':'या तक्रारीबद्दल संपर्कासाठी दोन्ही आवश्यक आहेत.','Phone number':'फोन नंबर','Email address':'ईमेल पत्ता','I agree Left Aboard may use these contact details to follow up about this report.':'या तक्रारीबद्दल संपर्कासाठी Left Aboard माझे तपशील वापरू शकते, यास मी सहमती देतो/देते.','Your report and contact details will be emailed to Left Aboard. The website does not save them in a database.':'तुमची तक्रार व संपर्क तपशील Left Aboard ला ईमेल केले जातील. वेबसाइट ते डेटाबेसमध्ये जतन करत नाही.','Leave this field empty':'ही जागा रिकामी ठेवा','Send report':'तक्रार पाठवा',
  },
  gu: {
    'Report a ship or concern':'જહાજ અથવા ચિંતાની જાણ કરો','Tell us what you found. You can report a ship whether or not it appears in our database.':'તમને શું મળ્યું તે જણાવો. જહાજ અમારા ડેટાબેઝમાં હોય કે ન હોય, તમે તેની જાણ કરી શકો છો.','Your name':'તમારું નામ','First name':'પ્રથમ નામ','Middle name':'વચલું નામ','(optional)':'(વૈકલ્પિક)','Last name':'અટક','Ship details':'જહાજની વિગતો','Identify the ship by':'જહાજ ઓળખવાની રીત','IMO number':'IMO નંબર','Ship name':'જહાજનું નામ','IMO number or ship name':'IMO નંબર અથવા જહાજનું નામ','Enter the ship name or IMO number':'જહાજનું નામ અથવા IMO નંબર લખો','If you cannot find the ship in Left Aboard, you can still submit its details here.':'Left Aboardમાં જહાજ ન મળે તો પણ તેની વિગતો અહીં મોકલી શકો છો.','Can you find it in Left Aboard?':'શું તમને તે Left Aboardમાં મળ્યું?','Not sure':'ખાતરી નથી','Yes, I found it':'હા, મળ્યું','No, it is not listed':'ના, યાદીમાં નથી','What would you like to report?':'તમે શું જણાવવા માંગો છો?','Share what happened, including dates or location if known.':'શું બન્યું તે જણાવો; તારીખ કે સ્થળ જાણતા હો તો ઉમેરો.','Describe the concern and any useful context (at least 20 characters).':'સમસ્યા અને ઉપયોગી વિગતો લખો (ઓછામાં ઓછા 20 અક્ષરો).','Contact details':'સંપર્ક વિગતો','Both are required so Left Aboard can follow up about this report.':'આ અહેવાલ અંગે સંપર્ક કરવા બંને જરૂરી છે.','Phone number':'ફોન નંબર','Email address':'ઈમેલ સરનામું','I agree Left Aboard may use these contact details to follow up about this report.':'આ અહેવાલ અંગે સંપર્ક કરવા Left Aboard મારી વિગતો વાપરી શકે તે માટે હું સંમત છું.','Your report and contact details will be emailed to Left Aboard. The website does not save them in a database.':'તમારો અહેવાલ અને સંપર્ક વિગતો Left Aboardને ઈમેલ થશે. વેબસાઇટ તેને ડેટાબેઝમાં સાચવતી નથી.','Leave this field empty':'આ જગ્યા ખાલી રાખો','Send report':'અહેવાલ મોકલો',
  },
};
for (const [locale, strings] of Object.entries(REPORT_TRANSLATIONS)) Object.assign(I18N[locale], strings);
const reportServerNotice = 'Submitting requires an internet connection to the Left Aboard server.';
Object.assign(I18N.kn, { [reportServerNotice]: 'ಸಲ್ಲಿಸಲು Left Aboard ಸರ್ವರ್‌ಗೆ ಇಂಟರ್ನೆಟ್ ಸಂಪರ್ಕ ಅಗತ್ಯ.' });
Object.assign(I18N.ml, { [reportServerNotice]: 'സമർപ്പിക്കാൻ Left Aboard സെർവറിലേക്ക് ഇന്റർനെറ്റ് കണക്ഷൻ ആവശ്യമാണ്.' });
Object.assign(I18N.hi, { [reportServerNotice]: 'भेजने के लिए Left Aboard सर्वर का इंटरनेट कनेक्शन ज़रूरी है।' });
Object.assign(I18N.mr, { [reportServerNotice]: 'पाठवण्यासाठी Left Aboard सर्व्हरचे इंटरनेट कनेक्शन आवश्यक आहे.' });
Object.assign(I18N.gu, { [reportServerNotice]: 'મોકલવા માટે Left Aboard સર્વરનું ઇન્ટરનેટ કનેક્શન જરૂરી છે.' });

const ABOUT_TRANSLATIONS = {
  bn: {
    '"Not on India\'s lists" means not found in these sources. It never means safe.':'"ভারতের তালিকায় নেই" মানে এই সূত্রগুলিতে নামটি পাওয়া যায়নি। এর অর্থ কখনোই নিরাপদ নয়।',
    'India\'s list is the one in DGS Order No. 08 of 2026, dated 14 May 2026. Later orders may add or remove ships.':'ভারতের তালিকাটি ১৪ মে ২০২৬ তারিখের DGS Order No. 08 of 2026-এ প্রকাশিত। পরবর্তী আদেশে জাহাজ যোগ বা বাদ যেতে পারে।',
    'The official order is a scanned PDF. We read it with OCR. All 366 IMO numbers pass their check digit and the counts match the order, but a name, port or date could still be misread. In 26 rows a stamp hides the last digit of the year; we show those dates as incomplete.':'সরকারি আদেশটি স্ক্যান করা PDF, যা আমরা OCR দিয়ে পড়েছি। ৩৬৬টি IMO নম্বরের চেক ডিজিট ঠিক এবং সংখ্যা আদেশের সঙ্গে মেলে; তবু নাম, বন্দর বা তারিখ ভুল পড়া হতে পারে। ২৬টি সারিতে সিলের কারণে বছরের শেষ অঙ্ক ঢাকা, তাই তারিখগুলি অসম্পূর্ণ দেখানো হয়েছে।',
    'The ILO/IMO abandonment data is a snapshot, and official reports reach that database late.':'ILO/IMO পরিত্যাগের তথ্য একটি স্ন্যাপশট; সরকারি প্রতিবেদন দেরিতে ওই ডেটাবেসে পৌঁছায়।',
    'Our snapshot of the ILO/IMO abandonment database is not loaded yet.':'ILO/IMO পরিত্যাগ ডেটাবেসের আমাদের স্ন্যাপশটটি এখনও লোড হয়নি।',
    'Until it is, abandonment history comes only from India\'s order, and the risk card links to the official database.':'এটি লোড না হওয়া পর্যন্ত পরিত্যাগের ইতিহাস শুধু ভারতের আদেশ থেকে নেওয়া হবে; ঝুঁকির কার্ডে সরকারি ডেটাবেসের লিংক রয়েছে।',
    'Sanctions: we check the official lists of the United States (OFAC), the United Kingdom and Canada. EU, Swiss and Ukrainian sanctions appear only where Ukraine\'s GUR shadow-fleet tracker reports them, and that tracker covers tankers only. Japan, Australia, New Zealand and UN lists are not included.':'নিষেধাজ্ঞা: আমরা যুক্তরাষ্ট্রের (OFAC), যুক্তরাজ্যের ও কানাডার সরকারি তালিকা পরীক্ষা করি। EU, সুইস ও ইউক্রেনীয় নিষেধাজ্ঞা কেবল ইউক্রেনের GUR শ্যাডো-ফ্লিট ট্র্যাকার জানালে দেখানো হয়; সেটি শুধু ট্যাংকার অন্তর্ভুক্ত করে। জাপান, অস্ট্রেলিয়া, নিউজিল্যান্ড ও UN-এর তালিকা নেই।',
    'Ship positions come from aisstream.io, a free feed with gaps. Ships can switch their transponder off. "Stationary" covers only the hours since our server began listening, never longer.':'জাহাজের অবস্থান aisstream.io-র বিনামূল্যের ফিড থেকে আসে, যাতে বিরতি থাকতে পারে। জাহাজ ট্রান্সপন্ডার বন্ধ করতে পারে। "স্থির" বলতে সার্ভার শোনা শুরু করার পরের সময়টুকুই বোঝায়, এর বেশি নয়।',
    'On the globe, a ship with no live position is drawn at the port where its abandonment was reported. It may have left. "Days ago" counts from the reported date; it does not mean the case is still open.':'গ্লোবে লাইভ অবস্থানহীন জাহাজকে পরিত্যাগের খবর পাওয়া বন্দরে দেখানো হয়। সেটি সেখান থেকে চলে যেতে পারে। "কত দিন আগে" রিপোর্টের তারিখ থেকে গণনা করে; এর মানে মামলা এখনও চলছে নয়।',
    'The moving ships on the globe start at real positions, but their drift is sped up so that the direction of traffic is visible.':'গ্লোবে চলমান জাহাজগুলি বাস্তব অবস্থান থেকে শুরু হয়, তবে চলাচলের দিক দেখাতে তাদের গতি বাড়ানো হয়েছে।',
    'The flag from a ship\'s radio identity (MMSI) is the flag it broadcasts, which can be wrong or out of date. French and German second registers are on the ITF list but cannot be told apart from the main registers, so we do not mark them.':'জাহাজের রেডিও পরিচয় (MMSI) থেকে পাওয়া পতাকাটি তার সম্প্রচারিত পতাকা, যা ভুল বা পুরোনো হতে পারে। ফ্রান্স ও জার্মানির দ্বিতীয় রেজিস্টার ITF তালিকায় আছে, কিন্তু মূল রেজিস্টার থেকে আলাদা করা যায় না বলে চিহ্নিত করা হয় না।',
    'This is a student project built in one weekend. It is not legal or employment advice. Always confirm with DG Shipping or the ITF.':'এটি এক সপ্তাহান্তে তৈরি শিক্ষার্থী প্রকল্প। এটি আইনি বা চাকরিসংক্রান্ত পরামর্শ নয়। DG Shipping বা ITF-এর সঙ্গে সব সময় যাচাই করুন।',
  },
  te: {
    '"Not on India\'s lists" means not found in these sources. It never means safe.':'"భారత జాబితాల్లో లేదు" అంటే ఈ ఆధారాల్లో పేరు కనిపించలేదని మాత్రమే; సురక్షితం అని కాదు.',
    'India\'s list is the one in DGS Order No. 08 of 2026, dated 14 May 2026. Later orders may add or remove ships.':'భారత జాబితా 14 మే 2026 నాటి DGS Order No. 08 of 2026లో ఉంది. తదుపరి ఆదేశాలు నౌకలను చేర్చవచ్చు లేదా తొలగించవచ్చు.',
    'The official order is a scanned PDF. We read it with OCR. All 366 IMO numbers pass their check digit and the counts match the order, but a name, port or date could still be misread. In 26 rows a stamp hides the last digit of the year; we show those dates as incomplete.':'అధికారిక ఆదేశం స్కాన్ చేసిన PDF; దాన్ని OCRతో చదివాం. 366 IMO నంబర్ల చెక్ డిజిట్ సరైనది, లెక్కలు ఆదేశంతో సరిపోతాయి. అయినా పేరు, రేవు లేదా తేదీ తప్పుగా చదివి ఉండవచ్చు. 26 వరుసల్లో ముద్ర సంవత్సరం చివరి అంకెను కప్పేసింది; ఆ తేదీలను అసంపూర్ణంగా చూపుతున్నాం.',
    'The ILO/IMO abandonment data is a snapshot, and official reports reach that database late.':'ILO/IMO పరిత్యాగ సమాచారం ఒక స్నాప్‌షాట్; అధికారిక నివేదికలు ఆ డేటాబేస్‌కు ఆలస్యంగా చేరుతాయి.',
    'Our snapshot of the ILO/IMO abandonment database is not loaded yet.':'ILO/IMO పరిత్యాగ డేటాబేస్ స్నాప్‌షాట్ ఇంకా లోడ్ కాలేదు.',
    'Until it is, abandonment history comes only from India\'s order, and the risk card links to the official database.':'అది లోడ్ అయ్యే వరకు పరిత్యాగ చరిత్ర భారత ఆదేశం నుంచే వస్తుంది; ప్రమాద కార్డు అధికారిక డేటాబేస్‌కు లింక్ ఇస్తుంది.',
    'Sanctions: we check the official lists of the United States (OFAC), the United Kingdom and Canada. EU, Swiss and Ukrainian sanctions appear only where Ukraine\'s GUR shadow-fleet tracker reports them, and that tracker covers tankers only. Japan, Australia, New Zealand and UN lists are not included.':'ఆంక్షలు: అమెరికా (OFAC), యునైటెడ్ కింగ్‌డమ్, కెనడా అధికారిక జాబితాలను తనిఖీ చేస్తాం. EU, స్విస్, ఉక్రెయిన్ ఆంక్షలు ఉక్రెయిన్ GUR షాడో-ఫ్లీట్ ట్రాకర్‌లో ఉన్నప్పుడు మాత్రమే కనిపిస్తాయి; అది ట్యాంకర్లనే కవర్ చేస్తుంది. జపాన్, ఆస్ట్రేలియా, న్యూజిలాండ్, UN జాబితాలు ఇందులో లేవు.',
    'Ship positions come from aisstream.io, a free feed with gaps. Ships can switch their transponder off. "Stationary" covers only the hours since our server began listening, never longer.':'నౌకల స్థానాలు aisstream.io ఉచిత ఫీడ్ నుంచి వస్తాయి; అందులో ఖాళీలు ఉండవచ్చు. నౌకలు ట్రాన్స్‌పాండర్‌ను ఆపవచ్చు. "నిశ్చలంగా" అనేది మా సర్వర్ వినడం ప్రారంభించిన తర్వాతి గంటలకే వర్తిస్తుంది.',
    'On the globe, a ship with no live position is drawn at the port where its abandonment was reported. It may have left. "Days ago" counts from the reported date; it does not mean the case is still open.':'గ్లోబ్‌లో ప్రత్యక్ష స్థానం లేని నౌకను పరిత్యాగం నివేదించిన రేవు వద్ద చూపిస్తాం. అది అక్కడి నుంచి వెళ్లి ఉండవచ్చు. "ఎన్ని రోజుల క్రితం" నివేదించిన తేదీ నుంచి లెక్క; కేసు ఇంకా కొనసాగుతోందని అర్థం కాదు.',
    'The moving ships on the globe start at real positions, but their drift is sped up so that the direction of traffic is visible.':'గ్లోబ్‌లో కదిలే నౌకలు నిజమైన స్థానాల నుంచి మొదలవుతాయి; నౌకా రాకపోకల దిశ కనిపించేందుకు వాటి కదలిక వేగం పెంచబడింది.',
    'The flag from a ship\'s radio identity (MMSI) is the flag it broadcasts, which can be wrong or out of date. French and German second registers are on the ITF list but cannot be told apart from the main registers, so we do not mark them.':'నౌక రేడియో గుర్తింపు (MMSI) ఆధారంగా చూపే జెండా అది ప్రసారం చేసేదే; అది తప్పు లేదా పాతది కావచ్చు. ఫ్రాన్స్, జర్మనీ రెండో రిజిస్ట్రీలు ITF జాబితాలో ఉన్నాయి, కానీ ప్రధాన రిజిస్ట్రీల నుంచి వేరు చేయలేము కాబట్టి గుర్తించము.',
    'This is a student project built in one weekend. It is not legal or employment advice. Always confirm with DG Shipping or the ITF.':'ఇది ఒక వారాంతంలో రూపొందించిన విద్యార్థుల ప్రాజెక్ట్. ఇది చట్టపరమైన లేదా ఉద్యోగ సలహా కాదు. DG Shipping లేదా ITFతో ఎల్లప్పుడూ నిర్ధారించుకోండి.',
  },
  kn: {
    '"Not on India\'s lists" means not found in these sources. It never means safe.':'"ಭಾರತದ ಪಟ್ಟಿಗಳಲ್ಲಿ ಇಲ್ಲ" ಎಂದರೆ ಈ ಮೂಲಗಳಲ್ಲಿ ಹೆಸರು ಕಂಡುಬಂದಿಲ್ಲ ಎಂದಷ್ಟೇ; ಸುರಕ್ಷಿತ ಎಂದಲ್ಲ.',
    'India\'s list is the one in DGS Order No. 08 of 2026, dated 14 May 2026. Later orders may add or remove ships.':'ಭಾರತದ ಪಟ್ಟಿ 14 ಮೇ 2026ರ DGS Order No. 08 of 2026ರಲ್ಲಿದೆ. ಮುಂದಿನ ಆದೇಶಗಳು ಹಡಗುಗಳನ್ನು ಸೇರಿಸಬಹುದು ಅಥವಾ ತೆಗೆದುಹಾಕಬಹುದು.',
    'The official order is a scanned PDF. We read it with OCR. All 366 IMO numbers pass their check digit and the counts match the order, but a name, port or date could still be misread. In 26 rows a stamp hides the last digit of the year; we show those dates as incomplete.':'ಅಧಿಕೃತ ಆದೇಶವು ಸ್ಕ್ಯಾನ್ ಮಾಡಿದ PDF; ಅದನ್ನು OCR ಮೂಲಕ ಓದಿದ್ದೇವೆ. 366 IMO ಸಂಖ್ಯೆಗಳ ಚೆಕ್ ಡಿಜಿಟ್ ಸರಿಯಾಗಿವೆ ಮತ್ತು ಎಣಿಕೆ ಆದೇಶಕ್ಕೆ ಹೊಂದುತ್ತದೆ. ಆದರೂ ಹೆಸರು, ಬಂದರು ಅಥವಾ ದಿನಾಂಕ ತಪ್ಪಾಗಿ ಓದಿರಬಹುದು. 26 ಸಾಲುಗಳಲ್ಲಿ ಮುದ್ರೆ ವರ್ಷದ ಕೊನೆಯ ಅಂಕಿಯನ್ನು ಮುಚ್ಚಿದೆ; ಆ ದಿನಾಂಕಗಳನ್ನು ಅಪೂರ್ಣವೆಂದು ತೋರಿಸುತ್ತೇವೆ.',
    'The ILO/IMO abandonment data is a snapshot, and official reports reach that database late.':'ILO/IMO ಕೈಬಿಡುವಿಕೆ ಮಾಹಿತಿ ಒಂದು ಸ್ನ್ಯಾಪ್‌ಶಾಟ್; ಅಧಿಕೃತ ವರದಿಗಳು ಆ ಡೇಟಾಬೇಸ್‌ಗೆ ತಡವಾಗಿ ತಲುಪುತ್ತವೆ.',
    'Our snapshot of the ILO/IMO abandonment database is not loaded yet.':'ILO/IMO ಕೈಬಿಡುವಿಕೆ ಡೇಟಾಬೇಸ್‌ನ ನಮ್ಮ ಸ್ನ್ಯಾಪ್‌ಶಾಟ್ ಇನ್ನೂ ಲೋಡ್ ಆಗಿಲ್ಲ.',
    'Until it is, abandonment history comes only from India\'s order, and the risk card links to the official database.':'ಅದು ಲೋಡ್ ಆಗುವವರೆಗೆ ಕೈಬಿಡುವಿಕೆಯ ಇತಿಹಾಸವು ಭಾರತದ ಆದೇಶದಿಂದ ಮಾತ್ರ ಬರುತ್ತದೆ; ಅಪಾಯ ಕಾರ್ಡ್ ಅಧಿಕೃತ ಡೇಟಾಬೇಸ್‌ಗೆ ಕೊಂಡಿ ನೀಡುತ್ತದೆ.',
    'Sanctions: we check the official lists of the United States (OFAC), the United Kingdom and Canada. EU, Swiss and Ukrainian sanctions appear only where Ukraine\'s GUR shadow-fleet tracker reports them, and that tracker covers tankers only. Japan, Australia, New Zealand and UN lists are not included.':'ನಿರ್ಬಂಧಗಳು: ಅಮೆರಿಕದ (OFAC), ಯುನೈಟೆಡ್ ಕಿಂಗ್‌ಡಮ್ ಮತ್ತು ಕೆನಡಾದ ಅಧಿಕೃತ ಪಟ್ಟಿಗಳನ್ನು ಪರಿಶೀಲಿಸುತ್ತೇವೆ. ಉಕ್ರೇನ್‌ನ GUR ಶ್ಯಾಡೋ-ಫ್ಲೀಟ್ ಟ್ರ್ಯಾಕರ್ ವರದಿ ಮಾಡಿದಾಗ ಮಾತ್ರ EU, ಸ್ವಿಸ್ ಮತ್ತು ಉಕ್ರೇನ್ ನಿರ್ಬಂಧಗಳು ಕಾಣುತ್ತವೆ; ಆ ಟ್ರ್ಯಾಕರ್ ಟ್ಯಾಂಕರ್‌ಗಳನ್ನು ಮಾತ್ರ ಒಳಗೊಂಡಿದೆ. ಜಪಾನ್, ಆಸ್ಟ್ರೇಲಿಯಾ, ನ್ಯೂಜಿಲೆಂಡ್ ಮತ್ತು UN ಪಟ್ಟಿಗಳು ಇಲ್ಲ.',
    'Ship positions come from aisstream.io, a free feed with gaps. Ships can switch their transponder off. "Stationary" covers only the hours since our server began listening, never longer.':'ಹಡಗುಗಳ ಸ್ಥಾನಗಳು aisstream.io ಉಚಿತ ಫೀಡ್‌ನಿಂದ ಬರುತ್ತವೆ; ಅದರಲ್ಲಿ ಅಂತರಗಳಿರಬಹುದು. ಹಡಗುಗಳು ಟ್ರಾನ್ಸ್‌ಪಾಂಡರ್ ಆಫ್ ಮಾಡಬಹುದು. "ಸ್ಥಿರ" ಎನ್ನುವುದು ನಮ್ಮ ಸರ್ವರ್ ಕೇಳಲು ಆರಂಭಿಸಿದ ನಂತರದ ಗಂಟೆಗಳಿಗೆ ಮಾತ್ರ ಅನ್ವಯಿಸುತ್ತದೆ.',
    'On the globe, a ship with no live position is drawn at the port where its abandonment was reported. It may have left. "Days ago" counts from the reported date; it does not mean the case is still open.':'ಗ್ಲೋಬ್‌ನಲ್ಲಿ ನೇರ ಸ್ಥಾನವಿಲ್ಲದ ಹಡಗನ್ನು ಕೈಬಿಟ್ಟ ವರದಿ ಬಂದ ಬಂದರಿನಲ್ಲಿ ತೋರಿಸಲಾಗುತ್ತದೆ. ಅದು ಅಲ್ಲಿಂದ ಹೊರಟಿರಬಹುದು. "ಎಷ್ಟು ದಿನಗಳ ಹಿಂದೆ" ಎಂಬುದು ವರದಿ ದಿನಾಂಕದಿಂದ ಎಣಿಕೆ; ಪ್ರಕರಣ ಇನ್ನೂ ತೆರೆದಿದೆ ಎಂದಲ್ಲ.',
    'The moving ships on the globe start at real positions, but their drift is sped up so that the direction of traffic is visible.':'ಗ್ಲೋಬ್‌ನ ಚಲಿಸುವ ಹಡಗುಗಳು ನೈಜ ಸ್ಥಾನಗಳಿಂದ ಆರಂಭವಾಗುತ್ತವೆ; ಸಂಚಾರದ ದಿಕ್ಕು ಕಾಣಲು ಅವುಗಳ ಚಲನೆಯನ್ನು ವೇಗಗೊಳಿಸಲಾಗಿದೆ.',
    'The flag from a ship\'s radio identity (MMSI) is the flag it broadcasts, which can be wrong or out of date. French and German second registers are on the ITF list but cannot be told apart from the main registers, so we do not mark them.':'ಹಡಗಿನ ರೇಡಿಯೋ ಗುರುತು (MMSI) ತೋರಿಸುವ ಧ್ವಜ ಅದು ಪ್ರಸಾರ ಮಾಡುವುದೇ; ಅದು ತಪ್ಪಾಗಿರಬಹುದು ಅಥವಾ ಹಳೆಯದಾಗಿರಬಹುದು. ಫ್ರಾನ್ಸ್ ಮತ್ತು ಜರ್ಮನಿಯ ಎರಡನೇ ನೋಂದಣಿಗಳು ITF ಪಟ್ಟಿಯಲ್ಲಿವೆ, ಆದರೆ ಮುಖ್ಯ ನೋಂದಣಿಗಳಿಂದ ಬೇರ್ಪಡಿಸಲಾಗದ ಕಾರಣ ಅವನ್ನು ಗುರುತಿಸುವುದಿಲ್ಲ.',
    'This is a student project built in one weekend. It is not legal or employment advice. Always confirm with DG Shipping or the ITF.':'ಇದು ಒಂದು ವಾರಾಂತ್ಯದಲ್ಲಿ ನಿರ್ಮಿಸಿದ ವಿದ್ಯಾರ್ಥಿ ಯೋಜನೆ. ಇದು ಕಾನೂನು ಅಥವಾ ಉದ್ಯೋಗ ಸಲಹೆಯಲ್ಲ. DG Shipping ಅಥವಾ ITF ಜೊತೆ ಯಾವಾಗಲೂ ದೃಢಪಡಿಸಿ.',
  },
  ml: {
    '"Not on India\'s lists" means not found in these sources. It never means safe.':'"ഇന്ത്യയുടെ പട്ടികകളിൽ ഇല്ല" എന്നത് ഈ ഉറവിടങ്ങളിൽ പേര് കണ്ടെത്തിയില്ല എന്നുമാത്രം; സുരക്ഷിതം എന്നല്ല.',
    'India\'s list is the one in DGS Order No. 08 of 2026, dated 14 May 2026. Later orders may add or remove ships.':'ഇന്ത്യയുടെ പട്ടിക 2026 മേയ് 14-ലെ DGS Order No. 08 of 2026-ലേതാണ്. തുടർന്നുള്ള ഉത്തരവുകൾ കപ്പലുകൾ ചേർക്കുകയോ നീക്കുകയോ ചെയ്യാം.',
    'The official order is a scanned PDF. We read it with OCR. All 366 IMO numbers pass their check digit and the counts match the order, but a name, port or date could still be misread. In 26 rows a stamp hides the last digit of the year; we show those dates as incomplete.':'ഔദ്യോഗിക ഉത്തരവ് സ്കാൻ ചെയ്ത PDF ആണ്; OCR ഉപയോഗിച്ചാണ് വായിച്ചത്. 366 IMO നമ്പറുകളുടെയും ചെക്ക് ഡിജിറ്റ് ശരിയാണ്, എണ്ണവും ഉത്തരവുമായി പൊരുത്തപ്പെടുന്നു. എന്നിരുന്നാലും പേര്, തുറമുഖം, തീയതി എന്നിവ തെറ്റായി വായിച്ചിരിക്കാം. 26 വരികളിൽ മുദ്ര വർഷത്തിലെ അവസാന അക്കം മറയ്ക്കുന്നു; ആ തീയതികൾ അപൂർണ്ണമായി കാണിക്കുന്നു.',
    'The ILO/IMO abandonment data is a snapshot, and official reports reach that database late.':'ILO/IMO ഉപേക്ഷിക്കൽ വിവരങ്ങൾ ഒരു സ്നാപ്ഷോട്ടാണ്; ഔദ്യോഗിക റിപ്പോർട്ടുകൾ ആ ഡാറ്റാബേസിൽ വൈകിയാണ് എത്തുന്നത്.',
    'Our snapshot of the ILO/IMO abandonment database is not loaded yet.':'ILO/IMO ഉപേക്ഷിക്കൽ ഡാറ്റാബേസിന്റെ ഞങ്ങളുടെ സ്നാപ്ഷോട്ട് ഇതുവരെ ലോഡ് ചെയ്തിട്ടില്ല.',
    'Until it is, abandonment history comes only from India\'s order, and the risk card links to the official database.':'അത് ലോഡ് ചെയ്യുന്നതുവരെ ഉപേക്ഷിക്കൽ ചരിത്രം ഇന്ത്യയുടെ ഉത്തരവിൽ നിന്നുമാത്രമാണ്; റിസ്‌ക് കാർഡ് ഔദ്യോഗിക ഡാറ്റാബേസിലേക്ക് ലിങ്ക് ചെയ്യുന്നു.',
    'Sanctions: we check the official lists of the United States (OFAC), the United Kingdom and Canada. EU, Swiss and Ukrainian sanctions appear only where Ukraine\'s GUR shadow-fleet tracker reports them, and that tracker covers tankers only. Japan, Australia, New Zealand and UN lists are not included.':'ഉപരോധങ്ങൾ: യുഎസ് (OFAC), യുകെ, കാനഡ എന്നിവയുടെ ഔദ്യോഗിക പട്ടികകൾ പരിശോധിക്കുന്നു. ഉക്രെയ്നിന്റെ GUR ഷാഡോ-ഫ്ലീറ്റ് ട്രാക്കർ റിപ്പോർട്ട് ചെയ്യുന്ന EU, സ്വിസ്, ഉക്രേനിയൻ ഉപരോധങ്ങൾ മാത്രമാണ് കാണിക്കുന്നത്; ആ ട്രാക്കർ ടാങ്കറുകൾ മാത്രം ഉൾക്കൊള്ളുന്നു. ജപ്പാൻ, ഓസ്ട്രേലിയ, ന്യൂസിലാൻഡ്, UN പട്ടികകൾ ഉൾപ്പെടുത്തിയിട്ടില്ല.',
    'Ship positions come from aisstream.io, a free feed with gaps. Ships can switch their transponder off. "Stationary" covers only the hours since our server began listening, never longer.':'കപ്പലുകളുടെ സ്ഥാനം ഇടവേളകളുള്ള സൗജന്യ aisstream.io ഫീഡിൽ നിന്നാണ്. കപ്പലുകൾക്ക് ട്രാൻസ്പോണ്ടർ ഓഫ് ചെയ്യാം. "നിശ്ചലം" എന്നത് ഞങ്ങളുടെ സെർവർ കേൾക്കാൻ തുടങ്ങിയ ശേഷമുള്ള മണിക്കൂറുകൾക്ക് മാത്രമാണ് ബാധകം.',
    'On the globe, a ship with no live position is drawn at the port where its abandonment was reported. It may have left. "Days ago" counts from the reported date; it does not mean the case is still open.':'തത്സമയ സ്ഥാനം ലഭ്യമല്ലാത്ത കപ്പലിനെ ഉപേക്ഷിച്ചതായി റിപ്പോർട്ട് ചെയ്ത തുറമുഖത്ത് ഗ്ലോബിൽ കാണിക്കുന്നു. അത് അവിടെനിന്ന് പോയിരിക്കാം. "ഇത്ര ദിവസം മുമ്പ്" എന്നത് റിപ്പോർട്ട് ചെയ്ത തീയതി മുതലുള്ള കണക്കാണ്; കേസ് ഇപ്പോഴും തുടരുന്നു എന്നല്ല.',
    'The moving ships on the globe start at real positions, but their drift is sped up so that the direction of traffic is visible.':'ഗ്ലോബിലെ നീങ്ങുന്ന കപ്പലുകൾ യഥാർത്ഥ സ്ഥാനങ്ങളിൽ നിന്നാണ് തുടങ്ങുന്നത്; ഗതാഗത ദിശ കാണിക്കാൻ അവയുടെ നീക്കം വേഗത്തിലാക്കിയിരിക്കുന്നു.',
    'The flag from a ship\'s radio identity (MMSI) is the flag it broadcasts, which can be wrong or out of date. French and German second registers are on the ITF list but cannot be told apart from the main registers, so we do not mark them.':'കപ്പലിന്റെ റേഡിയോ ഐഡന്റിറ്റി (MMSI) കാണിക്കുന്ന പതാക അത് പ്രക്ഷേപണം ചെയ്യുന്നതാണ്; അത് തെറ്റോ പഴയതോ ആയിരിക്കാം. ഫ്രാൻസിന്റെയും ജർമനിയുടെയും രണ്ടാം രജിസ്റ്ററുകൾ ITF പട്ടികയിലുണ്ട്, പക്ഷേ മുഖ്യ രജിസ്റ്ററുകളിൽ നിന്ന് വേർതിരിക്കാനാകാത്തതിനാൽ അവ അടയാളപ്പെടുത്തുന്നില്ല.',
    'This is a student project built in one weekend. It is not legal or employment advice. Always confirm with DG Shipping or the ITF.':'ഇത് ഒരു വാരാന്ത്യത്തിൽ വിദ്യാർത്ഥികൾ നിർമ്മിച്ച പദ്ധതിയാണ്. നിയമപരമോ തൊഴിൽപരമോ ആയ ഉപദേശമല്ല. DG Shipping അല്ലെങ്കിൽ ITF-യുമായി എല്ലായ്പ്പോഴും സ്ഥിരീകരിക്കുക.',
  },
  mr: {
    '"Not on India\'s lists" means not found in these sources. It never means safe.':'"भारताच्या यादीत नाही" म्हणजे या स्रोतांमध्ये नाव सापडले नाही; जहाज सुरक्षित आहे असा त्याचा अर्थ कधीच होत नाही.',
    'India\'s list is the one in DGS Order No. 08 of 2026, dated 14 May 2026. Later orders may add or remove ships.':'भारताची यादी १४ मे २०२६ च्या DGS Order No. 08 of 2026 मधील आहे. पुढील आदेशांत जहाजे जोडली किंवा काढली जाऊ शकतात.',
    'The official order is a scanned PDF. We read it with OCR. All 366 IMO numbers pass their check digit and the counts match the order, but a name, port or date could still be misread. In 26 rows a stamp hides the last digit of the year; we show those dates as incomplete.':'अधिकृत आदेश स्कॅन केलेला PDF आहे; तो OCR ने वाचला. सर्व ३६६ IMO क्रमांकांचे चेक डिजिट योग्य आहेत आणि संख्या आदेशाशी जुळते, तरी नाव, बंदर किंवा तारीख चुकीची वाचली जाऊ शकते. २६ ओळींमध्ये शिक्क्यामुळे वर्षाचा शेवटचा अंक दिसत नाही; त्या तारखा अपूर्ण दाखवल्या आहेत.',
    'The ILO/IMO abandonment data is a snapshot, and official reports reach that database late.':'ILO/IMO परित्यागाची माहिती स्नॅपशॉट आहे आणि अधिकृत अहवाल त्या डेटाबेसमध्ये उशिरा पोहोचतात.',
    'Our snapshot of the ILO/IMO abandonment database is not loaded yet.':'ILO/IMO परित्याग डेटाबेसचा आमचा स्नॅपशॉट अद्याप लोड झालेला नाही.',
    'Until it is, abandonment history comes only from India\'s order, and the risk card links to the official database.':'तो लोड होईपर्यंत परित्यागाचा इतिहास फक्त भारताच्या आदेशातून घेतला जातो; जोखीम कार्ड अधिकृत डेटाबेसची लिंक देते.',
    'Sanctions: we check the official lists of the United States (OFAC), the United Kingdom and Canada. EU, Swiss and Ukrainian sanctions appear only where Ukraine\'s GUR shadow-fleet tracker reports them, and that tracker covers tankers only. Japan, Australia, New Zealand and UN lists are not included.':'निर्बंध: अमेरिका (OFAC), युनायटेड किंगडम आणि कॅनडाच्या अधिकृत याद्या तपासतो. युक्रेनच्या GUR शॅडो-फ्लीट ट्रॅकरमध्ये नोंदवलेले EU, स्विस आणि युक्रेनचे निर्बंधच दाखवले जातात; तो ट्रॅकर फक्त टँकर कव्हर करतो. जपान, ऑस्ट्रेलिया, न्यूझीलंड आणि UN याद्या यात नाहीत.',
    'Ship positions come from aisstream.io, a free feed with gaps. Ships can switch their transponder off. "Stationary" covers only the hours since our server began listening, never longer.':'जहाजांची स्थाने अंतर पडू शकणाऱ्या मोफत aisstream.io फीडमधून येतात. जहाजे ट्रान्सपॉन्डर बंद करू शकतात. "स्थिर" म्हणजे सर्व्हरने ऐकायला सुरुवात केल्यापासूनचे तास; त्यापेक्षा जास्त नाही.',
    'On the globe, a ship with no live position is drawn at the port where its abandonment was reported. It may have left. "Days ago" counts from the reported date; it does not mean the case is still open.':'थेट स्थान नसलेले जहाज ज्या बंदरातून त्यागाची नोंद झाली तिथे ग्लोबवर दाखवले जाते. ते तेथून निघून गेले असू शकते. "इतके दिवसांपूर्वी" ही नोंदवलेल्या तारखेपासूनची गणना आहे; प्रकरण अजून सुरू आहे असा अर्थ नाही.',
    'The moving ships on the globe start at real positions, but their drift is sped up so that the direction of traffic is visible.':'ग्लोबवरील चालती जहाजे खऱ्या स्थानांपासून सुरू होतात; वाहतुकीची दिशा दिसावी म्हणून त्यांची हालचाल वेगवान केली आहे.',
    'The flag from a ship\'s radio identity (MMSI) is the flag it broadcasts, which can be wrong or out of date. French and German second registers are on the ITF list but cannot be told apart from the main registers, so we do not mark them.':'जहाजाच्या रेडिओ ओळखीवरून (MMSI) दिसणारा ध्वज तो प्रसारित करत असलेला ध्वज आहे; तो चुकीचा किंवा जुना असू शकतो. फ्रान्स आणि जर्मनीची दुय्यम नोंदणी ITF यादीत आहे, पण मुख्य नोंदणीपासून वेगळी ओळखता येत नसल्याने ती दाखवत नाही.',
    'This is a student project built in one weekend. It is not legal or employment advice. Always confirm with DG Shipping or the ITF.':'हा एका आठवड्याच्या शेवटी विद्यार्थ्यांनी बनवलेला प्रकल्प आहे. हा कायदेशीर किंवा रोजगारविषयक सल्ला नाही. DG Shipping किंवा ITF कडून नेहमी खात्री करून घ्या.',
  },
  gu: {
    '"Not on India\'s lists" means not found in these sources. It never means safe.':'"ભારતની યાદીમાં નથી" એટલે આ સ્રોતોમાં નામ મળ્યું નથી; તેનો અર્થ જહાજ સુરક્ષિત છે એવો ક્યારેય નથી.',
    'India\'s list is the one in DGS Order No. 08 of 2026, dated 14 May 2026. Later orders may add or remove ships.':'ભારતની યાદી 14 મે 2026ના DGS Order No. 08 of 2026માં છે. પછીના આદેશોમાં જહાજો ઉમેરાઈ અથવા દૂર થઈ શકે છે.',
    'The official order is a scanned PDF. We read it with OCR. All 366 IMO numbers pass their check digit and the counts match the order, but a name, port or date could still be misread. In 26 rows a stamp hides the last digit of the year; we show those dates as incomplete.':'સત્તાવાર આદેશ સ્કૅન કરેલી PDF છે; અમે તેને OCRથી વાંચી છે. બધા 366 IMO નંબરના ચેક ડિજિટ સાચા છે અને ગણતરી આદેશ સાથે મેળ ખાય છે, છતાં નામ, બંદર કે તારીખ ખોટી વાંચાઈ હોઈ શકે. 26 પંક્તિમાં મહોર વર્ષનો છેલ્લો અંક ઢાંકે છે; તે તારીખો અધૂરી બતાવીએ છીએ.',
    'The ILO/IMO abandonment data is a snapshot, and official reports reach that database late.':'ILO/IMO ત્યાગનો ડેટા એક સ્નૅપશૉટ છે; સત્તાવાર અહેવાલો આ ડેટાબેઝમાં મોડા પહોંચે છે.',
    'Our snapshot of the ILO/IMO abandonment database is not loaded yet.':'ILO/IMO ત્યાગ ડેટાબેઝનો અમારો સ્નૅપશૉટ હજી લોડ થયો નથી.',
    'Until it is, abandonment history comes only from India\'s order, and the risk card links to the official database.':'તે લોડ થાય ત્યાં સુધી ત્યાગનો ઇતિહાસ ફક્ત ભારતના આદેશમાંથી આવે છે; જોખમ કાર્ડ સત્તાવાર ડેટાબેઝની લિંક આપે છે.',
    'Sanctions: we check the official lists of the United States (OFAC), the United Kingdom and Canada. EU, Swiss and Ukrainian sanctions appear only where Ukraine\'s GUR shadow-fleet tracker reports them, and that tracker covers tankers only. Japan, Australia, New Zealand and UN lists are not included.':'પ્રતિબંધો: અમે અમેરિકા (OFAC), યુનાઇટેડ કિંગડમ અને કેનેડાની સત્તાવાર યાદીઓ તપાસીએ છીએ. યુક્રેનના GUR શેડો-ફ્લીટ ટ્રૅકરમાં નોંધાયેલા EU, સ્વિસ અને યુક્રેનના પ્રતિબંધો જ દેખાય છે; આ ટ્રૅકર ફક્ત ટેન્કરો આવરે છે. જાપાન, ઑસ્ટ્રેલિયા, ન્યૂઝીલેન્ડ અને UNની યાદીઓ સામેલ નથી.',
    'Ship positions come from aisstream.io, a free feed with gaps. Ships can switch their transponder off. "Stationary" covers only the hours since our server began listening, never longer.':'જહાજોની સ્થિતિ aisstream.ioની મફત ફીડમાંથી આવે છે, જેમાં ખાલીગાળો હોઈ શકે. જહાજો ટ્રાન્સપોન્ડર બંધ કરી શકે છે. "સ્થિર"નો સમય અમારા સર્વરે સાંભળવાનું શરૂ કર્યું ત્યારથીના કલાકો પૂરતો જ છે.',
    'On the globe, a ship with no live position is drawn at the port where its abandonment was reported. It may have left. "Days ago" counts from the reported date; it does not mean the case is still open.':'ગ્લોબ પર જીવંત સ્થાન ન ધરાવતા જહાજને જ્યાં તેના ત્યાગની જાણ થઈ હતી તે બંદરે બતાવીએ છીએ. તે ત્યાંથી નીકળી ગયું હોઈ શકે. "આટલા દિવસ પહેલાં" જાણ કરેલી તારીખથી ગણાય છે; કેસ હજી ચાલુ છે એવો અર્થ નથી.',
    'The moving ships on the globe start at real positions, but their drift is sped up so that the direction of traffic is visible.':'ગ્લોબ પરનાં ચાલતાં જહાજો વાસ્તવિક સ્થાનથી શરૂ થાય છે, પરંતુ ટ્રાફિકની દિશા દેખાય તે માટે તેમની ગતિ વધારેલી છે.',
    'The flag from a ship\'s radio identity (MMSI) is the flag it broadcasts, which can be wrong or out of date. French and German second registers are on the ITF list but cannot be told apart from the main registers, so we do not mark them.':'જહાજની રેડિયો ઓળખ (MMSI) પરથી દેખાતો ધ્વજ તે પ્રસારિત કરે છે; તે ખોટો કે જૂનો હોઈ શકે. ફ્રાન્સ અને જર્મનીની બીજી રજિસ્ટ્રીઓ ITF યાદીમાં છે, પણ મુખ્ય રજિસ્ટ્રીઓથી અલગ ઓળખી શકાતી નથી, તેથી અમે તેને દર્શાવતા નથી.',
    'This is a student project built in one weekend. It is not legal or employment advice. Always confirm with DG Shipping or the ITF.':'આ એક સપ્તાહાંતમાં બનાવેલો વિદ્યાર્થી પ્રોજેક્ટ છે. તે કાનૂની કે રોજગાર સલાહ નથી. હંમેશાં DG Shipping અથવા ITF સાથે ખાતરી કરો.',
  },
};

const reportPrivacyText = 'No accounts. Ship lookups are not logged or stored. If you submit a report, the name, phone number, email and report details you provide are emailed to Left Aboard for follow-up and are not saved in a website database. The server temporarily uses your network address to limit repeated submissions; this is kept in memory only. Report email delivery requires the online Left Aboard server.';
Object.assign(ABOUT_TRANSLATIONS.bn, { [reportPrivacyText]: 'কোনও অ্যাকাউন্ট নেই। কোন জাহাজ খোঁজা হয়েছে, তা লগ বা সংরক্ষণ করা হয় না। প্রতিবেদন পাঠালে আপনার নাম, ফোন, ইমেল ও প্রতিবেদনের বিবরণ অনুসরণের জন্য Left Aboard-এ ইমেল করা হয়; ওয়েবসাইটের ডেটাবেসে রাখা হয় না। বারবার জমা ঠেকাতে সার্ভার আপনার নেটওয়ার্ক ঠিকানা সাময়িকভাবে শুধু মেমরিতে রাখে। প্রতিবেদন পাঠাতে Left Aboard-এর অনলাইন সার্ভার দরকার।' });
Object.assign(ABOUT_TRANSLATIONS.te, { [reportPrivacyText]: 'ఖాతాలు లేవు. ఏ నౌకలను వెతికారో లాగ్ చేయడం లేదా నిల్వ చేయడం లేదు. నివేదిక పంపితే మీ పేరు, ఫోన్, ఇమెయిల్, నివేదిక వివరాలు తదుపరి సంప్రదింపుల కోసం Left Aboard‌కు ఇమెయిల్ అవుతాయి; వెబ్‌సైట్ డేటాబేస్‌లో సేవ్ కావు. పదేపదే సమర్పణలను పరిమితం చేయడానికి సర్వర్ మీ నెట్‌వర్క్ చిరునామాను తాత్కాలికంగా మెమరీలో మాత్రమే ఉంచుతుంది. నివేదిక పంపేందుకు Left Aboard ఆన్‌లైన్ సర్వర్ అవసరం.' });
Object.assign(ABOUT_TRANSLATIONS.kn, { [reportPrivacyText]: 'ಖಾತೆಗಳಿಲ್ಲ. ಯಾವ ಹಡಗುಗಳನ್ನು ಹುಡುಕಲಾಗಿದೆ ಎಂಬುದನ್ನು ಲಾಗ್ ಮಾಡುವುದಿಲ್ಲ ಅಥವಾ ಉಳಿಸುವುದಿಲ್ಲ. ವರದಿ ಕಳುಹಿಸಿದರೆ, ನಿಮ್ಮ ಹೆಸರು, ಫೋನ್, ಇಮೇಲ್ ಮತ್ತು ವರದಿ ವಿವರಗಳನ್ನು ಮುಂದಿನ ಸಂಪರ್ಕಕ್ಕಾಗಿ Left Aboard‌ಗೆ ಇಮೇಲ್ ಮಾಡಲಾಗುತ್ತದೆ; ವೆಬ್‌ಸೈಟ್ ಡೇಟಾಬೇಸ್‌ನಲ್ಲಿ ಉಳಿಸುವುದಿಲ್ಲ. ಮರುಮರು ಸಲ್ಲಿಕೆಯನ್ನು ತಡೆಯಲು ಸರ್ವರ್ ನಿಮ್ಮ ನೆಟ್‌ವರ್ಕ್ ವಿಳಾಸವನ್ನು ತಾತ್ಕಾಲಿಕವಾಗಿ ಮೆಮೊರಿಯಲ್ಲಿ ಮಾತ್ರ ಇಡುತ್ತದೆ. ವರದಿ ಕಳುಹಿಸಲು Left Aboard ಆನ್‌ಲೈನ್ ಸರ್ವರ್ ಅಗತ್ಯ.' });
Object.assign(ABOUT_TRANSLATIONS.ml, { [reportPrivacyText]: 'അക്കൗണ്ടുകളില്ല. തിരഞ്ഞ കപ്പലുകളുടെ വിവരങ്ങൾ ലോഗ് ചെയ്യുകയോ സൂക്ഷിക്കുകയോ ചെയ്യില്ല. റിപ്പോർട്ട് അയച്ചാൽ നിങ്ങളുടെ പേര്, ഫോൺ, ഇമെയിൽ, റിപ്പോർട്ട് വിവരങ്ങൾ തുടർബന്ധത്തിനായി Left Aboard-ലേക്ക് ഇമെയിൽ ചെയ്യും; വെബ്‌സൈറ്റ് ഡാറ്റാബേസിൽ സൂക്ഷിക്കില്ല. ആവർത്തിച്ചുള്ള സമർപ്പണം നിയന്ത്രിക്കാൻ നിങ്ങളുടെ നെറ്റ്‌വർക്ക് വിലാസം സെർവർ താൽക്കാലികമായി മെമ്മറിയിൽ മാത്രം സൂക്ഷിക്കും. റിപ്പോർട്ട് അയയ്ക്കാൻ Left Aboard ഓൺലൈൻ സെർവർ ആവശ്യമാണ്.' });
Object.assign(ABOUT_TRANSLATIONS.hi, { [reportPrivacyText]: 'कोई खाते नहीं। किन जहाज़ों को खोजा गया, यह लॉग या सहेजा नहीं जाता। रिपोर्ट भेजने पर आपका नाम, फ़ोन, ईमेल और रिपोर्ट का विवरण आगे संपर्क के लिए Left Aboard को ईमेल किया जाएगा; वेबसाइट डेटाबेस में सहेजा नहीं जाएगा। बार-बार भेजने से रोकने के लिए सर्वर आपका नेटवर्क पता अस्थायी रूप से केवल मेमोरी में रखता है। रिपोर्ट भेजने के लिए Left Aboard का ऑनलाइन सर्वर ज़रूरी है।' });
Object.assign(ABOUT_TRANSLATIONS.mr, { [reportPrivacyText]: 'खाती नाहीत. कोणती जहाजे शोधली याची नोंद ठेवली किंवा साठवली जात नाही. अहवाल पाठवल्यास तुमचे नाव, फोन, ईमेल आणि अहवालाचा तपशील पुढील संपर्कासाठी Left Aboard ला ईमेल केला जाईल; वेबसाइटच्या डेटाबेसमध्ये साठवला जाणार नाही. वारंवार पाठवणे रोखण्यासाठी सर्व्हर तुमचा नेटवर्क पत्ता तात्पुरता फक्त मेमरीत ठेवतो. अहवाल पाठवण्यासाठी Left Aboard चा ऑनलाइन सर्व्हर आवश्यक आहे.' });
Object.assign(ABOUT_TRANSLATIONS.gu, { [reportPrivacyText]: 'કોઈ એકાઉન્ટ નથી. કયા જહાજો શોધાયા તે લૉગ કે સંગ્રહવામાં આવતું નથી. અહેવાલ મોકલશો તો તમારું નામ, ફોન, ઈમેલ અને અહેવાલની વિગતો અનુસરણ માટે Left Aboardને ઈમેલ થશે; વેબસાઇટના ડેટાબેઝમાં સાચવાશે નહીં. વારંવાર મોકલવાનું મર્યાદિત કરવા સર્વર તમારું નેટવર્ક સરનામું થોડા સમય માટે માત્ર મેમરીમાં રાખે છે. અહેવાલ મોકલવા Left Aboardનો ઑનલાઇન સર્વર જરૂરી છે.' });

function translateValue(value, lang) {
  const leading = value.match(/^\s*/)?.[0] || '';
  const trailing = value.match(/\s*$/)?.[0] || '';
  const key = value.trim();
  const translation = I18N[lang]?.[key] || ABOUT_TRANSLATIONS[lang]?.[key];
  return translation ? `${leading}${translation}${trailing}` : value;
}

function applyLanguage(lang) {
  const locale = I18N[lang] ? lang : 'en';
  document.documentElement.lang = locale;
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let node;
  while ((node = walker.nextNode())) {
    if (node.parentElement?.closest('.language-picker')) continue;
    if (!node.__englishText) node.__englishText = node.nodeValue;
    const translated = translateValue(node.__englishText, locale);
    if (node.nodeValue !== translated) node.nodeValue = translated;
  }
  document.querySelectorAll('[placeholder], [aria-label], [title]').forEach((el) => {
    for (const attr of ['placeholder', 'aria-label', 'title']) {
      if (!el.hasAttribute(attr)) continue;
      const key = `__english_${attr}`;
      if (!el[key]) el[key] = el.getAttribute(attr);
      el.setAttribute(attr, translateValue(el[key], locale));
    }
  });
}

function renderTop(el, value = '', hint = '7 digits, on your contract and painted on the hull.') {
  el.innerHTML = `<div class="wrap">
    <div class="bar"><a class="round" href="index.html" aria-label="Back to the start page">${UI.back}</a>
      <a class="brand" href="index.html">${LOGO}<span>Left Aboard</span></a>
      <button class="round" type="button" aria-label="Share this page">${UI.share}</button></div>
    <form class="search" id="search" role="search" novalidate>
      <input id="imo" type="text" inputmode="numeric" autocomplete="off" aria-label="Ship IMO number" placeholder="Enter a ship's IMO number" value="${esc(value)}">
      <button type="submit" aria-label="Check this ship"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>
    </form>
    <p class="search-hint">${esc(hint)}</p></div>`;
  setupSearch(el.querySelector('form'));
  el.querySelector('button.round').addEventListener('click', (e) => sharePage(e.currentTarget));
}

function animateDropdown(element, open) {
  clearTimeout(element._dropdownTimer);
  delete element._dropdownTimer;
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (open) {
    element.hidden = false;
    if (!reduceMotion) element.offsetHeight;
    element.classList.add('is-open');
  } else {
    if (element.hidden) return;
    element.classList.remove('is-open');
    if (reduceMotion) {
      element.hidden = true;
      return;
    }
    element._dropdownTimer = setTimeout(() => {
      element.hidden = true;
      delete element._dropdownTimer;
    }, 190);
  }
}

function renderTabs(active) {
  const tab = (key, icon, href, label) => `<a href="${href}"${active === key ? ' class="on" aria-current="page"' : ''}>${UI[icon]}<span>${label}</span></a>`;
  const nav = document.createElement('nav');
  nav.className = 'tabs';
  nav.setAttribute('aria-label', 'Main');
  nav.innerHTML = `<a class="fab" href="check.html?new" aria-label="Check a ship">${UI.search}</a>`
    + tab('home', 'home', 'index.html', 'Home') + tab('ship', 'list', 'check.html', 'Ships')
    + tab('globe', 'globe', 'globe.html', 'Globe') + tab('about', 'about', 'about.html', 'About')
    + tab('report', 'flag', 'report.html', 'Report');
  document.body.appendChild(nav);
  const navWrap = document.createElement('div');
  navWrap.className = 'compact-nav';
  navWrap.innerHTML = `<button class="menu-toggle" type="button" aria-label="Open navigation menu" aria-expanded="false" aria-controls="compact-menu">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg>
    </button>
    <nav class="compact-menu" id="compact-menu" aria-label="Main menu" hidden>
      <a href="index.html" data-nav-link="home">${UI.home}<span>Home</span></a>
      <a href="check.html" data-nav-link="ship">${UI.list}<span>Ships</span></a>
      <a href="check.html?new" data-nav-link="check">${UI.search}<span>Check a ship</span></a>
      <a href="globe.html" data-nav-link="globe">${UI.globe}<span>Globe</span></a>
      <a href="about.html" data-nav-link="about">${UI.about}<span>About</span></a>
      <a href="report.html" data-nav-link="report">${UI.flag}<span>Report</span></a>
    </nav>`;
  document.body.appendChild(navWrap);
  const navToggle = navWrap.querySelector('.menu-toggle');
  const navMenu = navWrap.querySelector('.compact-menu');
  const closeNavMenu = () => {
    animateDropdown(navMenu, false);
    navToggle.setAttribute('aria-expanded', 'false');
    navToggle.setAttribute('aria-label', 'Open navigation menu');
  };
  navToggle.addEventListener('click', () => {
    closeMenu();
    const open = navToggle.getAttribute('aria-expanded') !== 'true';
    animateDropdown(navMenu, open);
    navToggle.setAttribute('aria-expanded', String(open));
    navToggle.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
  });
  navMenu.querySelector(`[data-nav-link="${active}"]`)?.setAttribute('aria-current', 'page');
  const languagePickerWrap = document.createElement('div');
  languagePickerWrap.className = 'language-picker';
  languagePickerWrap.innerHTML = `<button class="language-toggle" type="button" aria-label="Choose language" aria-haspopup="listbox" aria-expanded="false">
      <span class="language-globe" aria-hidden="true">${svg('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.8 3 2.8 15 0 18M12 3c-2.8 3-2.8 15 0 18"')}</span>
      <b class="language-code">EN</b>
    </button>
    <div class="language-menu" role="listbox" aria-label="Choose language" hidden>
      ${LANGUAGE_OPTIONS.map(([code, name]) => `<button type="button" role="option" data-lang="${code}">${name}</button>`).join('')}
    </div>`;
  document.body.appendChild(languagePickerWrap);
  const toggle = languagePickerWrap.querySelector('.language-toggle');
  const menu = languagePickerWrap.querySelector('.language-menu');
  const currentLang = () => {
    try { return localStorage.getItem('leftAboardLanguage') || 'en'; } catch { return 'en'; }
  };
  const closeMenu = () => { animateDropdown(menu, false); toggle.setAttribute('aria-expanded', 'false'); };
  const setLanguage = (code) => {
    try { localStorage.setItem('leftAboardLanguage', code); } catch { /* The current page still changes language. */ }
    toggle.querySelector('.language-code').textContent = LANGUAGE_OPTIONS.find(([key]) => key === code)?.[2] || 'EN';
    menu.querySelectorAll('[role="option"]').forEach((option) => {
      option.setAttribute('aria-selected', String(option.dataset.lang === code));
    });
    applyLanguage(code);
    closeMenu();
  };
  toggle.addEventListener('click', () => {
    closeNavMenu();
    const open = toggle.getAttribute('aria-expanded') !== 'true';
    animateDropdown(menu, open);
    toggle.setAttribute('aria-expanded', String(open));
  });
  menu.addEventListener('click', (event) => {
    const option = event.target.closest('[data-lang]');
    if (option) setLanguage(option.dataset.lang);
  });
  document.addEventListener('click', (event) => {
    if (!languagePickerWrap.contains(event.target)) closeMenu();
    if (!navWrap.contains(event.target)) closeNavMenu();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      if (!menu.hidden) { closeMenu(); toggle.focus(); }
      if (!navMenu.hidden) { closeNavMenu(); navToggle.focus(); }
    }
  });
  setLanguage(currentLang());
  new MutationObserver(() => applyLanguage(currentLang())).observe(document.body, { childList: true, subtree: true });
}
