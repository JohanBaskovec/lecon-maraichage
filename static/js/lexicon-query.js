import { norm } from "./agronomy-math.js";

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Short queries must match a whole word: "eau" should not hit "terreau", "biseau" or "niveau". */
export function normalizedTextMatchesTerm(normalizedHaystack, term) {
  if (!term) return true;
  if (term.length <= 3) {
    const re = new RegExp(`(?:^|[^a-z0-9])${escapeRegExp(term)}(?:[^a-z0-9]|$)`);
    return re.test(normalizedHaystack);
  }
  return normalizedHaystack.includes(term);
}

export function textMatchesQuery(haystack, query) {
  const hay = norm(haystack);
  const terms = norm(String(query || "").trim())
    .split(/\s+/)
    .filter(Boolean);
  if (terms.length === 0) return true;
  return terms.every((term) => normalizedTextMatchesTerm(hay, term));
}

/** Glossary entries whose title or alias is the query come before chapter hits. */
export function searchResultRank(item, query) {
  const q = norm(String(query || "").trim());
  if (!q) return 3;
  const title = norm(item.title || "");
  const keywords = norm(item.keywords || "");
  const keywordTokens = keywords.split(/[^a-z0-9]+/).filter(Boolean);
  const exactKeyword = keywordTokens.includes(q);
  const titleHit =
    normalizedTextMatchesTerm(title, q) || (q.length > 3 && title.includes(q));
  if (item.kind === "glossaire" && (exactKeyword || titleHit)) return 0;
  if (titleHit || exactKeyword) return 1;
  return 2;
}
