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
 * Returns true if the query matches any provided field either with accent-insensitive
 * phrase matching or space-insensitive compact matching.
 */
export function matchesSearchQuery(
  query: string,
  fields: ReadonlyArray<string | undefined | null>,
): boolean {
  const normQuery = normalizeSearchText(query);
  if (!normQuery) return true;
  const compactQuery = normQuery.replace(/\s+/g, '');

  for (const field of fields) {
    if (!field) continue;
    const normField = normalizeSearchText(field);
    if (normField.includes(normQuery)) return true;
    if (compactQuery && normField.replace(/\s+/g, '').includes(compactQuery)) {
      return true;
    }
  }
  return false;
}
