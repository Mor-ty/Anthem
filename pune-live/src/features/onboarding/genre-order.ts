export const PRIORITY_GENRES = [
  "Acoustic",
  "Bollywood",
  "Indie",
  "Rock",
  "Sufi",
  "Devotional",
] as const;

/**
 * Order genres for the onboarding picker: Pune-priority genres first
 * (in the order above), everything else alphabetically.
 */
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
