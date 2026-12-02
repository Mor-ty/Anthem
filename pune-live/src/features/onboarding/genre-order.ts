/**
 * Pune-prioritized genre ordering. Used by both onboarding and any future
 * profile editor so the display order is consistent everywhere.
 * Priority genres surface first (in this order); the rest are alphabetical.
 */
export const PRIORITY_GENRES = [
  "Acoustic",
  "Bollywood",
  "Indie",
  "Rock",
  "Sufi",
  "Devotional",
] as const;

export function orderGenres<T extends { name: string }>(genres: T[]): T[] {
  const priorityIndex = new Map<string, number>(
    PRIORITY_GENRES.map((name, i) => [name.toLowerCase(), i])
  );
  return [...genres].sort((a, b) => {
    const ai = priorityIndex.get(a.name.toLowerCase());
    const bi = priorityIndex.get(b.name.toLowerCase());
    if (ai !== undefined && bi !== undefined) return ai - bi;
    if (ai !== undefined) return -1;
    if (bi !== undefined) return 1;
    return a.name.localeCompare(b.name);
  });
}
