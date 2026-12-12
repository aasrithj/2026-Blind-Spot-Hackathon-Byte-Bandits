# 2026-Blind-Spot-Hackathon-Byte-Bandits

## Left Aboard

Check a ship before you sign. Enter an IMO number (or ship name) and see whether the ship is on India's blacklisted/restricted list, has abandoned crew, is sanctioned or in the "shadow fleet", or has been detained by port inspectors.

### Run it

```bash
node scripts/serve.mjs
```

Then open http://localhost:8765. The app is plain HTML/CSS/JS in `www/`; all data is bundled in `www/data/`, so lookups work offline (and inside the Capacitor Android app after `npx cap sync`).

### Data

| Check | Source | How it gets in |
| --- | --- | --- |
| India blacklist (88) and restricted list (278) | DGS Order No. 08 of 2026, 14 May 2026 (`data/raw/dgs-order-08-2026.pdf`) | `scripts/ocr-pdf.swift` (macOS OCR) → `scripts/parse-dgs.mjs` → `data/dgs-vessels.json`. Every IMO number passes its check digit. |
| Sanctions, shadow fleet, port detentions | OpenSanctions maritime export (CC BY-NC) | `node scripts/build-data.mjs --refresh` |
| Abandonment cases after the order | ILO/IMO abandonment database | Not bundled (no download, blocks scripts). The app links to it. |
| Is the ship moving? | AIS | Not bundled. The app links to the ship's live position. |

Rebuild the bundled files with `node scripts/build-data.mjs`.
