import data from "@/data/club-colors.json";

export interface ClubColorEntry {
  name: string;
  aliases: string[];
  country: string;
  league: string;
  colors: string[];
  hex: { primary: string; secondary: string };
}

const clubs: ClubColorEntry[] = data.clubs;

/** Find clubs whose colors include ALL of the requested colors. */
export function searchByColor(colors: string[]): ClubColorEntry[] {
  const normalized = colors.map((c) => c.toLowerCase().trim());
  return clubs.filter((club) =>
    normalized.every((c) => club.colors.some((cc) => cc.includes(c)))
  );
}

/** Find clubs in a given league (fuzzy match). */
export function searchByLeague(league: string): ClubColorEntry[] {
  const q = league.toLowerCase();
  return clubs.filter((c) => c.league.toLowerCase().includes(q));
}

/** Find clubs from a given country. */
export function searchByCountry(country: string): ClubColorEntry[] {
  const q = country.toLowerCase();
  return clubs.filter((c) => c.country.toLowerCase().includes(q));
}

/** Find a club by name or alias. */
export function findClub(name: string): ClubColorEntry | undefined {
  const q = name.toLowerCase();
  return clubs.find(
    (c) =>
      c.name.toLowerCase().includes(q) ||
      c.aliases.some((a) => a.toLowerCase().includes(q))
  );
}
