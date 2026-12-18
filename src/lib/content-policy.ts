/* NO-DISH content policy - Phase 1 "family by default".
 *
 * YouTube-style neutral design: the default experience is family friendly.
 * Content whose title or description carries gore / violence / adult markers
 * is hidden by default. It appears only when the user explicitly searches
 * for those terms - and even then, family friendly matches are listed FIRST.
 * Parent mode (localStorage "nodish.parent-mode" = "1") disables everything.
 */

const RESTRICTED_TERMS = [
  "porn", "xxx", "hentai", "erotic", "nude", "nudity", "sex", "sexy",
  "sexual", "fetish", "bdsm", "kinky", "hardcore", "softcore", "striptease",
  "escort", "explicit", "orgy",
  "gore", "gory", "blood", "bloody", "bloodshed", "bloodbath", "massacre",
  "slaughter", "slasher", "torture", "brutal", "brutality", "carnage",
  "mutilat", "dismember", "beheading", "decapitat", "necro", "snuff",
  "murder", "killing", "kill", "genocide", "terror",
] as const;

const WORD_RE = /[a-z0-9]+/g;

function hasRestrictedWord(text: string): boolean {
  const t = text.toLowerCase();
  if (
    t.includes("18+") || t.includes("a-rated") || t.includes("r-rated") ||
    t.includes("adult only") || t.includes("adults only")
  ) {
    return true;
  }
  const words = t.match(WORD_RE) ?? [];
  return words.some((w) =>
    RESTRICTED_TERMS.some(
      (term) => term === w || (term.length > 5 && w.includes(term)),
    ),
  );
}

export type ContentRating = "family" | "restricted";

export interface RateableItem {
  title?: unknown;
  name?: unknown;
  overview?: unknown;
  description?: unknown;
  summary?: unknown;
}

export function rateContent(item: RateableItem): ContentRating {
  const text = [item.title, item.name, item.overview, item.description, item.summary]
    .filter((v): v is string => typeof v === "string")
    .join(" . ");
  return hasRestrictedWord(text) ? "restricted" : "family";
}

export function queryWantsAdult(query?: string | null): boolean {
  if (!query) return false;
  return hasRestrictedWord(query);
}

export function isParentMode(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem("nodish.parent-mode") === "1";
  } catch {
    return false;
  }
}

export function setParentMode(on: boolean): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem("nodish.parent-mode", on ? "1" : "0");
  } catch {
    /* storage unavailable - ignore */
  }
}

/**
 * The single entry point every list passes through.
 * - Parent mode ON: everything passes through untouched.
 * - Normal mode: restricted titles are removed.
 * - Explicit restricted search: family matches first, restricted after.
 */
export function applyContentPolicy<T extends RateableItem>(
  items: T[] | undefined | null,
  query?: string | null,
): T[] {
  if (!items || !Array.isArray(items)) return [];
  if (isParentMode()) return items;
  if (!queryWantsAdult(query)) {
    return items.filter((item) => rateContent(item) === "family");
  }
  const family: T[] = [];
  const restricted: T[] = [];
  for (const item of items) {
    (rateContent(item) === "family" ? family : restricted).push(item);
  }
  return [...family, ...restricted];
}

/* Walks any JSON payload and applies the policy to every item list inside.
 * Server-safe: no window access. Used by the API route wrappers. */
export function applyPolicyToPayload(data: unknown, query?: string | null): unknown {
  const walk = (value: unknown, depth: number): unknown => {
    if (depth > 4 || value == null) return value;
    if (Array.isArray(value)) {
      const objects = value.filter(
        (entry) => entry && typeof entry === "object" && !Array.isArray(entry),
      ) as RateableItem[];
      if (
        objects.length > 0 &&
        objects.some(
          (e) => typeof e.title === "string" || typeof e.name === "string",
        )
      ) {
        return applyContentPolicy(value as RateableItem[], query);
      }
      return value.map((v) => walk(v, depth + 1));
    }
    if (typeof value === "object") {
      const out: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
        out[k] = walk(v, depth + 1);
      }
      return out;
    }
    return value;
  };
  return walk(data, 0);
}
