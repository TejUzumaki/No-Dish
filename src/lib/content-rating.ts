// Family-friendly content gate — YouTube-style, neutral by design.
//
// A single conservative classifier flags only CLEARLY adult material
// (explicit sex, hard gore, hard-drug focus). Everything else — horror
// classics, noir, crime, war — stays visible by default, the way a
// mainstream video platform treats its catalog. When "Family-friendly"
// is ON (the default), flagged titles are hidden everywhere. When OFF,
// search still ranks family-safe matches above mature ones.

import type { Media } from "./types";
import { useOnboarding } from "./store";

/** Word-boundary patterns — deliberately narrow to avoid false positives. */
const MATURE_PATTERNS: RegExp[] = [
  /\b(porn\w*|porno|xxx|nsfw)\b/i,
  /\b(erotic\w*|erotica)\b/i,
  /\b(sex(ual|ually)?\s*(scene|explic\w*|act|film|video))\b/i,
  /\b(nudit\w*|nudes?)\b/i,
  /\b(fetish|bdsm|bondage)\b/i,
  /\b(brothel|strip\s?club|stripper)\b/i,
  /\b(pedophil\w*|incest)\b/i,
  /\brape\b/i,
  /\b(gore|gory|slasher|snuff\s*film)\b/i,
  /\b(mutilat\w*|dismember\w*|decapitat\w*|necrophilia)\b/i,
  /\b(cannibal\w*)\b/i,
  /\b(blood\s*bath|bloodbath)\b/i,
  /\b(torture\s*(porn|scene|film)s?)\b/i,
  /\b(heroin|cocaine|methamphetamine)\s*(addict\w*|deal\w*|kingpin|trade)?\b/i,
];

/** True when the title/description/creator of this item reads as adult-only. */
export function isMature(m: Media): boolean {
  const haystack = [
    m.title,
    m.description,
    m.creator ?? "",
    m.meta?.join(" ") ?? "",
    "subjects" in m ? (m.subjects ?? []).join(" ") : "",
  ]
    .join(" ")
    .toLowerCase();
  return MATURE_PATTERNS.some((re) => re.test(haystack));
}

/** Family mode is ON by default (YouTube-style "restricted by default"). */
export function familyModeOn(): boolean {
  return useOnboarding.getState().familyMode;
}

/** Hide mature titles (family ON) or rank family-safe first (family OFF). */
export function applyFamilyFilter(items: Media[]): Media[] {
  if (familyModeOn()) return items.filter((m) => !isMature(m));
  return rankFamilyFirst(items);
}

/** Stable partition: family-safe items keep their order, mature ones sink below. */
export function rankFamilyFirst(items: Media[]): Media[] {
  const safe: Media[] = [];
  const mature: Media[] = [];
  for (const m of items) {
    (isMature(m) ? mature : safe).push(m);
  }
  return [...safe, ...mature];
}
