# Credits declaration

Everything in Left Aboard that we did not write ourselves, with its licence.

## Libraries

| Library | Used for | Licence |
| --- | --- | --- |
| [Express](https://expressjs.com) | Web server and API routes | MIT |
| [cors](https://github.com/expressjs/cors) | Lets other sites call the API | MIT |
| [compression](https://github.com/expressjs/compression) | Gzips the server's answers to save mobile data | MIT |
| [csv-parse](https://csv.js.org/parse/) | Reading the OFAC and UK sanctions CSV files and the ILO snapshot CSV | MIT |
| [fflate](https://github.com/101arrowz/fflate) | Unzipping Canada's sanctions spreadsheet | MIT |
| [hyparquet](https://github.com/hyparam/hyparquet) and [hyparquet-compressors](https://github.com/hyparam/hyparquet-compressors) | Reading the GUR shadow-fleet Parquet file | MIT |
| [pdfjs-dist](https://mozilla.github.io/pdf.js/) (Mozilla PDF.js) | Text-layer PDF parser (`scripts/parse-india-pdf.js`) | Apache-2.0 |
| [globe.gl](https://github.com/vasturiano/globe.gl) with [three.js](https://threejs.org) | The landing-page globe | MIT |
| [Capacitor](https://capacitorjs.com) | Android shell that came with the hackathon starter template (not used by the web app) | MIT |
| [nodemailer](https://nodemailer.com) | Email support used by the application | MIT |
| macOS built-in text recognition (Vision) | One-time OCR of the scanned order on a laptop; its output is `data/raw/dgs-order-08-2026.ocr.json`. The helper used for that run is not part of the project, which is HTML, CSS and JavaScript only | Part of macOS |

## Data

| Data | Source | Terms |
| --- | --- | --- |
| India's restricted and blacklisted ships | Directorate General of Shipping, Government of India, [DGS Order No. 08 of 2026](https://dgma.gov.in/download/1778822327_6a06acb7b7756_dgs-order-no08-of-2026.pdf) (copy in `data/raw/`) | Public government order |
| Abandonment cases | [ILO/IMO Joint Database on Abandonment of Seafarers](https://wwwex.ilo.org/dyn/r/abandonment/seafarers/) | © ILO; public database, snapshot taken by hand with `scripts/ilo-console-scraper.js`. **Not loaded yet in this repo: only sample data.** |
| US sanctions | [OFAC Sanctions List Service](https://sanctionslistservice.ofac.treas.gov), SDN list | US government work, public domain |
| UK sanctions | [UK Sanctions List](https://www.gov.uk/government/publications/the-uk-sanctions-list), FCDO | Open Government Licence v3.0 |
| Canada sanctions | [Consolidated Canadian Autonomous Sanctions List](https://www.international.gc.ca/world-monde/international_relations-relations_internationales/sanctions/consolidated-consolide.aspx?lang=eng), Global Affairs Canada | Open Government Licence – Canada |
| Shadow-fleet tracker | Ukraine's GUR "War & Sanctions" portal, [community extract by C. Holmes on Source Cooperative](https://source.coop/cholmes/gur-shadow-fleet) | © GUR. The extract states that **no open licence is asserted**. We show only yes/no flags per ship and credit the source. |
| Flag-of-convenience registries | [ITF: Current registries listed as FOCs](https://www.itfseafarers.org/en/issues/flags-of-convenience/current-registries-listed-focs) (48 registries, checked 12 Dec 2026) | © ITF; list of facts, credited |
| MMSI country codes | [ITU Table of Maritime Identification Digits](https://www.itu.int/en/ITU-R/terrestrial/fmd/Pages/mid.aspx), read from Wikipedia's "Maritime identification digits" | CC BY-SA 4.0 (Wikipedia) |
| Ship positions | [aisstream.io](https://aisstream.io) | Free API, used under its terms; key kept server-side |
| Port coordinates | [Nominatim](https://nominatim.org) | Data © OpenStreetMap contributors, ODbL |
| Headline figures (6,223 seafarers, 410 ships, 1,125 Indian, 82% FOC) | ITF, January 2026 | Quoted with credit |

## Assets

| Asset | Source | Licence |
| --- | --- | --- |
| `www/img/earth-dark.jpg` | [three-globe](https://github.com/vasturiano/three-globe) example images | MIT (repository) |
| `www/img/logo.svg` | Made by the team using [Canva](https://www.canva.com) | Original team-created asset; used under Canva's commercial terms for generated or customized design elements |
| `www/img/icon.svg`, verdict and tab-bar icons | Drawn in code for this project | Ours |
| Visual style (light blue, rounded white cards, bottom tab bar) | Inspired by [“Drift - Hydration Tracker & Water Reminder Mobile App UI/UX Design” by Cloud 2 Voice](https://dribbble.com/cloud2voice) on Dribbble. No code, images or assets were copied from the design | Design reference credited; no assets copied |
| Hackathon starter template (`android/`, `capacitor.config.json`, `.github/`) | Blind Spot organisers | As provided |

## AI tools

| Tool | What it was used for |
| --- | --- |
| Claude (Anthropic), in an earlier chat session on 12 Dec 2026 | Primarily debugging and research/planning, with AI assistance on some initial backend code (`server.js`, `lib/imo.js`, `lib/parseIndia.js`, `lib/pdfText.js`, importer and tests) |
| Claude Code (Anthropic), 12 Dec 2026 | Primarily debugging and checking data sources; also assisted with parts of the OCR pipeline, sanctions/flag/AIS features, front end, tests and documentation |
| OpenAI Codex | Hackathon-documentation guidance and summarizing the README, credits, license and repository requirements |
| GitHub Copilot in VS Code | Primarily debugging and reviewing documentation; helped add source links, prior-art searches and credit declarations |

AI tools assisted with debugging and a limited portion of the code; the team wrote the rest, integrated the contributions and reviews the project.
