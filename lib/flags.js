// Flag helpers that need no paid API:
//  - MMSI -> flag country, using the ITU "MID" table (first 3 digits of the MMSI)
//  - is this flag on the ITF's flag-of-convenience (FOC) list?
const midData = require('../data/mid-table.json');
const focData = require('../data/foc-flags.json');

// "Saint Kitts & Nevis " -> "saint kitts and nevis"
const norm = (s) => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/&/g, 'and').replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim();

const focNames = new Map(); // normalised name -> the name ITF uses
for (const r of focData.registries) {
  if (r.not_detectable) continue;
  for (const n of [r.name, ...(r.aliases || [])]) focNames.set(norm(n), r.name);
}

/** Is this flag (country name) on the ITF FOC list? Returns null when no flag is given. */
function isFlagOfConvenience(flagName) {
  if (!flagName || /^(na|n\/a|unknown)$/i.test(flagName.trim())) return null;
  return focNames.has(norm(flagName));
}

/** MMSI -> { mid, country, is_flag_of_convenience }. Country is null if the MID is not in the table. */
function flagFromMmsi(mmsi) {
  const s = String(mmsi ?? '').replace(/\D/g, '');
  if (s.length !== 9) return null;
  const mid = s.slice(0, 3);
  const country = midData.mids[mid] ?? null;
  return { mid, country, is_flag_of_convenience: country ? isFlagOfConvenience(country) : null };
}

const flagSources = {
  mid: { source: midData.source, source_url: midData.source_url, as_of: midData.built_at },
  foc: { source: focData.source, source_url: focData.source_url, as_of: focData.checked_at, note: focData.note },
};

module.exports = { isFlagOfConvenience, flagFromMmsi, flagSources };
