/**
 * Vietnamese-friendly search normalization:
 * - Lowercases text
 * - Strips combining diacritics (accent-insensitive)
 * - Maps đ/Đ to d
 * - Collapses whitespace
 */
export function normalizeSearchText(input: string): string {
  return input
    .toLowerCase()
    .replace(/đ/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Strips all spaces after accent normalization so queries like "duavit" or "vongquay"
 * match "Đua Vịt" and "Vòng Quay", and "flash card" matches "Flashcard".
 */
export function compactSearchText(input: string): string {
  return normalizeSearchText(input).replace(/\s+/g, '');
}

/**
 * Strips spaces and ID separators (- _ . : /) so queries like "vn02", "vn 02",
 * "m044", or "clsfishing" match game IDs cleanly.
 */
export function compactIdText(input: string): string {
  return normalizeSearchText(input).replace(/[\s\-_.:/]+/g, '');
}

/**
 * Returns true if the query matches any provided field (ID, title, description, tags)
 * with accent-insensitive phrase matching, space-insensitive matching, or ID-separator-insensitive matching.
 */
export function matchesSearchQuery(
  query: string,
  fields: ReadonlyArray<string | undefined | null>,
): boolean {
  const normQuery = normalizeSearchText(query);
  if (!normQuery) return true;
  const compactQuery = normQuery.replace(/\s+/g, '');
  const idQuery = compactIdText(query);

  for (let i = 0; i < fields.length; i++) {
    const field = fields[i];
    if (!field) continue;
    const normField = normalizeSearchText(field);
    if (normField.includes(normQuery)) return true;
    if (compactQuery && normField.replace(/\s+/g, '').includes(compactQuery)) {
      return true;
    }
    if (idQuery && i === 0 && compactIdText(field).includes(idQuery)) {
      return true;
    }
  }
  return false;
}

/**
 * Returns matching tags from a game's tag list for a search query.
 */
export function getMatchedTags(query: string, tags?: readonly string[]): string[] {
  if (!tags || tags.length === 0) return [];
  const normQuery = normalizeSearchText(query);
  if (!normQuery) return [];
  const compactQuery = normQuery.replace(/\s+/g, '');
  return tags.filter((tag) => {
    const normTag = normalizeSearchText(tag);
    return normTag.includes(normQuery) || (compactQuery.length > 0 && normTag.replace(/\s+/g, '').includes(compactQuery));
  });
}
