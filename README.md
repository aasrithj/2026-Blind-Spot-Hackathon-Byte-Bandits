# Left Aboard

**Check a ship before you board.** A free, phone-first tool for Indian seafarers: type a ship's IMO number and see India's verdict, past crew abandonment, sanctions, flag and movement.

Blind Spot Hackathon 2026 · team Byte Bandits · Wildcard entry

- Live link: **https://aasrithj.github.io/2026-Blind-Spot-Hackathon-Byte-Bandits/**
- Demo video: **https://www.youtube.com/watch?v=M-LDPbQJyeM**

## What it is

Left Aboard is a free tool that helps Indian seafarers check a ship before they sign a contract. India has the most abandoned seafarers of any country: 1,125 in 2025 alone, left on ships without wages, food or a way home. India's shipping regulator has now restricted 366 ships linked to abandonment and requires recruitment agencies to check every ship against the international abandonment database. But that information is scattered across a government PDF, a slow international database and several sanctions lists, and none of it is easy for a seafarer to check on a phone. Left Aboard brings it together: enter a ship's IMO number and in seconds you see whether it is blacklisted or restricted by India, whether it has abandoned crews before, whether it is sanctioned as part of the "shadow fleet", and whether it has stopped moving. It doesn't replace official checks. It gives seafarers and their families the same warning signs that regulators use, before they board.

## After the headlines

In 2014, new maritime rules were supposed to stop shipowners from abandoning their crews, and the story left the news. Instead, 2025 set a record, with Indian seafarers abandoned more than any other nationality, so we built a tool that lets them check a ship before they step aboard.

## Why it matters

| Fact | Source |
| --- | --- |
| 2025: 6,223 seafarers abandoned across 410 ships, the worst year on record | [ITF, January 2026](https://www.itfseafarers.org/en/news/seafarer-abandonment-crisis-thousands-left-behind-shippings-worst-year-record) |
| 2025 was the 6th year in a row that ship abandonments rose | [Business & Human Rights Resource Centre](https://www.business-humanrights.org/my/latest-news/global-over-6000-seafarers-abandoned-in-2025-marking-worst-year-on-record-according-to-itf/) |
| Indian seafarers were the most abandoned nationality in 2025: 1,125 (also first in 2024) | [Times of India](https://timesofindia.indiatimes.com/india/indian-seafarers-are-most-abandoned-in-the-world-again/articleshow/127319128.cms) |
| In 2025 seafarers were owed $25.8M; ITF recovered $16.5M | [ITF report, March 2026](https://www.seafarers.org/seafarerslogs/2026/03/itf-report-finds-global-mariner-abandonment-at-all-time-high/) |
| 82% of ships abandoned in 2025 (337) flew flags of convenience | [BBC](https://www.bbc.com/news/articles/cddg885344do) |
| 2011 to 2016: only 12 to 19 abandonment cases a year | [Nautilus International](https://www.nautilusshipping.com/news-and-insights/seafarers-abandoned-a-growing-crisis-the-maritime-industry-cannot-ignore) |
| 2024: 310 cases reported to the IMO/ILO database, against 142 in 2023 | [Business & Human Rights Resource Centre](https://www.business-humanrights.org/my/latest-news/global-over-6000-seafarers-abandoned-in-2025-marking-worst-year-on-record-according-to-itf/) |
| The 2014 amendments to the Maritime Labour Convention required insurance against abandonment, in force 18 January 2017 | [The Week](https://www.theweek.in/news/maritime/2026/05/15/366-foreign-flagged-ships-now-cannot-hire-indian-seafarers-unless-dg-shipping-issues-new-order.html) |
| Two-thirds of tanker abandonments involve shadow-fleet vessels | [Lloyd's List](https://www.lloydslist.com/LL1156165/Two-thirds-of-tanker-abandonments-involve-shadow-fleet-vessels) |
| 14 May 2026: India lists 366 ships (278 restricted, 88 blacklisted) and tells agencies to check the ILO/IMO database before hiring | [DGS Order No. 08 of 2026](https://dgma.gov.in/download/1778822327_6a06acb7b7756_dgs-order-no08-of-2026.pdf) |

### The Wildcard case

Seafarers move most of the world's trade, yet they work out of sight of everyone on land, under a flag that is often not their own country's or the owner's. When an owner walks away, the crew cannot simply leave: they are owed months of wages, may have no food, fuel or passports, and are often outside any court that will act quickly. This is a labour and human-rights problem at sea that fits none of the nine zones, and it is measurable, growing and concentrated on one country's workers. India has already written the rule ("check every ship first"). What is missing is a way for the seafarer, not only the agency, to do that check.

## Who else works on this, and the gap

| Who | What they do | What is missing |
| --- | --- | --- |
| ILO/IMO Joint Database on Abandonment of Seafarers | The official record of cases since 2004 | A search form with no download and no API. Its results list does not show IMO numbers, and reports arrive late. |
| ITF (International Transport Workers' Federation) | Reports almost all cases, recovers wages, runs port inspectors. Its "Look up a ship" tool shows whether a ship has an ITF agreement, crew details and ITF inspection results | It does not show India's lists, sanctions or movement in one pre-boarding answer |
| India's DG Shipping | Publishes the restricted and blacklisted lists (Order 08/2026) | A scanned PDF; agencies are told to check the ILO database by hand |
| Sanctions authorities (US OFAC, UK FCDO, Canada) | List sanctioned shadow-fleet ships | Separate files in different formats, written for banks, not crew |

We do not claim nobody cares. We claim nobody has turned this scattered official data into a one-step check a seafarer can do on a phone.

**Prior-art searches, checked 13 December 2026:**

| Search | What we found |
| --- | --- |
| GitHub: `"ship abandonment" IMO` | 0 public repositories matching that exact search |
| GitHub: `seafarer ship abandonment IMO` | 0 public repositories matching that search |
| GitHub: `maritime sanctions IMO ship` | 0 public repositories matching that search |
| Web: `Indian seafarer ship IMO abandonment sanctions check tool` | Search results contained general maritime, seafarer and government resources, but no clearly comparable one-step phone tool combining India's list, abandonment cases, sanctions and ship position |
| Web: `ILO IMO abandonment database search ship IMO number` | The ILO/IMO database is the principal abandonment record, but it is presented as a separate search/database rather than a combined pre-boarding check |
| Web: `DGS Order 08 2026 ship IMO restricted blacklisted search` | Results led mainly to the order, news coverage and an OCR-scanned PDF, not a public phone-first IMO lookup |

This is a targeted prior-art review, not proof that every possible product or private service has been inventoried.

## How it works

```
                 ┌──────────── aisstream.io (WebSocket, key stays on the server)
                 │
Browser ◄──────► │ Express server (server.js)
 www/ (static)   │  ├─ /api/check ── India list + ILO cases + sanctions + flag + position
                 │  ├─ /api/live, /api/still-ships ── data for the globe
                 │  ├─ sanctions refresher (every 6 h): OFAC, UK, Canada, GUR tracker
                 │  └─ recorded-positions replay (fallback when the live feed is down)
                 └─ data/: india.json, ilo.json, sanctions-snapshot.json, mid-table.json,
                           foc-flags.json, ports.json, recorded-ais.json
```

Pages (plain HTML, CSS and JavaScript in `www/`, no build step):

| Page | What it shows |
| --- | --- |
| `index.html` | Home: the IMO search, a ring with India's two counts and a chart of abandonments by year |
| `check.html` | Ships: the search again, plus India's two lists to browse or filter by name |
| `ship.html?imo=…` | The ship page: India's verdict first, then abandonment, sanctions, flag, and what to do |
| `globe.html` | "The Still Ships": a globe of the ships where a crew was reported abandoned |
| `about.html` | Sources, data dates, limits, contacts |

`/ship/9417490` is a short address for the ship page when the Node server is running.

### It runs three ways

The pages use plain file links and get their data through `www/js/data.js`:

| Where | Data |
| --- | --- |
| Node server (`npm start`) | The API below: sanctions refreshed every 6 hours, live ship positions if a key is set |
| Static host (the starter's GitHub Pages workflow publishes `www/`) | The copies in `www/data/` |
| Capacitor Android app (`webDir` is `www`) | The copies in `www/data/` |

`npm run build:data` rewrites `www/data/` from `data/`. Run it after `npm run refresh:sanctions` or a new ILO import, then `npx cap sync android` for the app. Without the server there are no live positions, so the movement section and the moving ships on the globe are simply left out.

### Built for weak phones and slow data

Seafarers often have an old Android phone and a few megabytes of data, so the pages are kept small:

| Page | Download on a first visit (from the Node server, gzipped) |
| --- | --- |
| Home | about 26 KB (14 KB of that is the logo) |
| A ship check | about 15 KB |
| Ships list | about 13 KB |
| Globe | about 0.6 MB, so it is opt-in on weak phones |

- No frameworks and no web fonts. Icons are a few lines of inline SVG.
- The server gzips everything; pictures, the globe library and data copies are cached for a day.
- With no server, sanctions are split into ten small files by the last digit of the IMO number, so a ship check reads about 45 KB of them instead of 460 KB.
- The home page draws its ring and chart from a 300-byte summary file.
- The globe library loads only on the globe page. On a phone that reports 2 GB of memory or less, on a 2G connection or with Data Saver on, it waits for a tap ("Show it anyway") and offers the plain list instead.
- The ships list shows 30 rows at a time. Nothing animates when the phone asks for reduced motion.

### India's verdict (DGS Order No. 08 of 2026)

| `verdict.level` | When |
| --- | --- |
| `blacklisted` | Ship is in Annexure-II, **or** appears more than once in the ILO/IMO database |
| `restricted` | Ship is in Annexure-I, **or** appears once in the ILO/IMO database |
| `not_listed` | Not found. **Not proof the ship is safe.** Shown in grey, never green |

Sanctions, flag of convenience and "not moving" are shown as separate warning signs. They never change India's verdict.

### API

| Endpoint | Returns |
| --- | --- |
| `GET /api/check?imo=9417490` | Everything the risk card needs in one call |
| `GET /api/india?imo=` · `GET /api/india/list?list=restricted\|blacklisted` | India's list |
| `GET /api/abandonments?imo=` · `GET /api/abandonments/list?flag=&status=&nationality=&limit=` | ILO/IMO cases |
| `GET /api/sanctions?imo=` | Sanctions by the US, UK and Canada, and the shadow-fleet flag |
| `GET /api/flag?mmsi=` | Flag country from the MMSI, and whether ITF lists it as a flag of convenience |
| `GET /api/position?imo=` | Last known position and hours observed stationary |
| `GET /api/live` | Up to 8,000 ship positions for the globe |
| `GET /api/still-ships` | Ships with a reported abandonment, with a position and days since the report |
| `GET /api/health` | Counts, sources, data dates and whether any dataset is sample data |

Every response says where its data came from, how old it is, and whether it is sample data. More detail on the original two APIs is in [API.md](API.md).

### How the India list was extracted

The official order is a scanned PDF. Its built-in text layer misreads digits, so `scripts/parse-india-pdf.js` (which reads the text layer) cannot be used on it. Instead each page was re-read once with macOS's built-in text recognition (output saved in `data/raw/dgs-order-08-2026.ocr.json`), and `scripts/parse-india-ocr.js` rebuilds the table rows from the position of each piece of text. Result: 278 restricted + 88 blacklisted = 366 ships, the same as the order states. All 366 IMO numbers pass the IMO check digit, and there are no duplicates. `npm test` re-checks this.

## Run it locally

Needs Node.js 22 or newer.

```bash
npm install
```

```bash
npm start
```

Then open http://localhost:3001. Try `/ship/9164079` (blacklisted), `/ship/9417490` (restricted and US-sanctioned) and `/ship/9074729` (not listed). No key or other setup is needed.

```bash
npm test
```

### Live ship positions (optional)

Copy `.env.example` to `.env` and put a free [aisstream.io](https://aisstream.io) key in it. Without a key the site still works; the globe shows only the abandoned ships and the risk card says that no position feed is connected.

To make the demo-safe fallback, record a snapshot once the key is set (10 minutes shown here):

```bash
npm run record:ais -- 10
```

This writes `data/recorded-ais.json`, which the server replays whenever the live feed is unavailable.

### Loading the ILO/IMO snapshot

The repo ships with **sample** abandonment cases only (fake IMO 1234567). To load real ones:

1. Open the [ILO/IMO database](https://wwwex.ilo.org/dyn/r/abandonment/seafarers/search?clear=6) in a desktop browser and check its terms of use.
2. Paste `scripts/ilo-console-scraper.js` into the browser console. It reads the public case pages slowly and downloads `ilo-cases.csv`.
3. Import it and restart the server:

```bash
npm run import:ilo -- path/to/ilo-cases.csv
```

### Other data commands

| Command | What it does |
| --- | --- |
| `npm run parse:india:ocr` | Rebuild `data/india.json` from the OCR output in `data/raw/` |
| `npm run refresh:sanctions` | Fetch all sanctions sources now (the server also does this every 6 hours) |
| `npm run build:flags` | Rebuild the MMSI country table |
| `npm run geocode:ports` | Look up coordinates for ports named in the data |

### Deploy

`render.yaml` describes a free Render web service. Set `AISSTREAM_API_KEY` in the service's environment settings. Free hosts sleep when idle, so open the site a minute before showing it.

## What it can't do

- **"Not on India's lists" means not found in these sources. It never means safe.**
- India's list is the one in DGS Order No. 08 of 2026 (14 May 2026). Later orders may change it.
- The order was read by OCR. Counts and check digits match, but a name, port or date could still be misread. In 26 rows a stamp hides the last digit of the year; those dates are shown as incomplete. In three rows the order itself has a ship type in the Port column.
- **The ILO/IMO snapshot is not loaded in this repo yet.** Until it is, abandonment history comes only from India's order and the card links to the official database. Even when loaded it is a dated snapshot, and official reports arrive late.
- Sanctions cover the official US, UK and Canadian lists. EU, Swiss and Ukrainian sanctions appear only where Ukraine's GUR tracker reports them, and that tracker covers tankers only. Japan, Australia, New Zealand and UN lists are not included.
- Ship positions come from a free, best-effort feed with gaps, and ships can switch their transponder off. "Stationary" covers only the hours since our server began listening. We cannot yet say a ship has been still "for months".
- On the globe, a ship with no live position is drawn at the port where its abandonment was reported; it may have left. The day counter counts from the reported date and does not mean the case is still open. The moving ships start at real positions, but their drift is sped up.
- The flag from a ship's MMSI is the flag it broadcasts and can be wrong or out of date.
- English only. We did not machine-translate warnings people will act on.
- No personal data is collected or stored, there are no accounts, and lookups are not logged.
- This is a student project, not legal or employment advice. Always confirm with DG Shipping or the ITF.

## Declarations

- **Earlier code:** some initial backend code (`server.js`, `lib/imo.js`, `lib/parseIndia.js`, `lib/pdfText.js`, the importer and tests) received AI assistance during an earlier session on 12 December 2026. It was added in its own commit and then extended by the team.
- **AI tools:** Claude (Anthropic), OpenAI Codex and GitHub Copilot were used mainly for debugging, with additional help on research, planning, some code, and documentation. The team wrote and reviewed the rest of the project and can explain the work.
- **Credits:** every library, dataset and asset with its licence is in [CREDITS.md](CREDITS.md).

## Team

- Aasrith Jangala (High School Freshman at the Center for Information Technology @ Deep Run High School)

- Koundinya Namuduri (High School Freshman at the IB Program @ J.R. Tucker High School)

- Abhaya Pullela (High School Freshman at the Center for Information Technology @ Deep Run High School)