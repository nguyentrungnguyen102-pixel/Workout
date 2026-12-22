// Accent-insensitive text folding for Vietnamese search boxes.
// NFD + stripping combining marks handles á/ạ/ê/ơ/ư…, but 'đ'/'Đ' are
// standalone letters (U+0111/U+0110) with no decomposition, so "hit dat"
// never matched "Hít đất" before v2.38.0 — map them to 'd' explicitly.
export function foldVi(s: string): string {
  return s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase();
}

// True when `query` (already trimmed or not) is contained in any of `fields`,
// ignoring accents and case. Empty query matches everything.
export function matchesSearch(query: string, ...fields: (string | undefined)[]): boolean {
  const q = foldVi(query.trim());
  if (!q) return true;
  return fields.some((f) => !!f && foldVi(f).includes(q));
}
