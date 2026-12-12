# Left Aboard API

Two APIs for the Left Aboard ship-check tool, built from official data that has no API of its own:

1. **India API**: ships India restricts or blacklists for Indian crew (DGS Order No. 08 of 2026)
2. **Abandonment API**: past crew-abandonment cases from the ILO/IMO Joint Database

It ships with small **sample** data so it runs right away. Real data replaces it in two steps (below).

## Run it

```bash
npm install
npm start          # http://localhost:3001
npm test           # checks parsers and every endpoint
```

## Load the real data

**India list (PDF → JSON)**
1. Download the order: https://dgma.gov.in/download/1778822327_6a06acb7b7756_dgs-order-no08-of-2026.pdf
2. Run:
   ```bash
   npm run parse:india -- path/to/dgs-order-no08-of-2026.pdf
   ```
   It prints how many restricted and blacklisted ships it found. India reported 366 in total, so compare against that.
   If the numbers look wrong, add `--debug` and read `data/india-debug.txt` to see the text the PDF gave.
   If it finds 0 ships, the PDF is a scanned image with no text layer; tell us and use OCR.

**ILO/IMO cases (website → CSV → JSON)**
1. Open https://wwwex.ilo.org/dyn/r/abandonment/seafarers/ and search the database. Check the site's terms of use first.
2. If the site has a download/export button, use it. If not, on each results page open DevTools (F12) → Console, paste `scripts/ilo-console-scraper.js`, and press Enter. It downloads `ilo-page.csv`. Combine the pages into one CSV with a single header row.
3. Run:
   ```bash
   npm run import:ilo -- path/to/ilo-cases.csv
   ```
   Column names are matched loosely (IMO, ship name, flag, port, date, number of seafarers, nationality, status). Only the IMO column is required.

Restart the server after loading data. `GET /api/health` shows whether each dataset is real or sample.

## Endpoints

| Endpoint | Returns |
|---|---|
| `GET /api/check?imo=9417490` | **Everything the risk card needs**: India verdict, India list entry, abandonment cases |
| `GET /api/india?imo=9417490` | Is this ship on India's restricted or blacklisted list |
| `GET /api/india/list?list=blacklisted` | Whole list (`restricted` or `blacklisted`, or omit for both) |
| `GET /api/abandonments?imo=9417490` | All abandonment cases for one ship, newest first |
| `GET /api/abandonments/list?flag=panama&status=unresolved&nationality=indian&limit=50` | Browse/filter cases |
| `GET /api/health` | Counts, sources, and whether data is sample |

IMO numbers can be sent as `9417490` or `IMO 9417490`. Anything that isn't 7 digits returns a 400 error. Every response includes `imo_check_digit_ok`, using the IMO check-digit rule.

### The India verdict (`/api/check`)

Follows DGS Order 08/2026:

| `verdict.level` | When |
|---|---|
| `blacklisted` | On Annexure-II, **or** in the ILO/IMO database more than once |
| `restricted` | On Annexure-I, **or** in the ILO/IMO database once |
| `not_listed` | Not found. **Not proof the ship is safe.** |

Example:
```json
{
  "imo": "9417490",
  "verdict": { "level": "blacklisted", "reason": "On India's blacklist (Annexure-II)." },
  "india": { "found": true, "list": "blacklisted", "name": "Arabian Energy", "is_sample": false },
  "abandonments": { "count": 0, "latest": null, "cases": [] }
}
```

## Calling it from the front end

```js
const res = await fetch(`http://localhost:3001/api/check?imo=${imo}`);
const data = await res.json();
// data.verdict.level -> 'blacklisted' | 'restricted' | 'not_listed'
```
CORS is on, so a front end on another port can call it.

## Limits (put these in the honesty section)

- The ILO/IMO data is a **snapshot** taken on the date in `snapshot_at`. Cases appear in the official database with a delay.
- India's list is current as of the order date. India may update it with later orders.
- PDF extraction can misread rows. Numbers failing the IMO check digit are flagged, not dropped.
- `not_listed` means "not found in these sources", never "safe".

## Credits

- India Directorate General of Shipping, Order No. 08 of 2026
- ILO/IMO Joint Database on Abandonment of Seafarers
- Mozilla PDF.js (`pdfjs-dist`, Apache-2.0), Express (MIT), cors (MIT), csv-parse (MIT)
