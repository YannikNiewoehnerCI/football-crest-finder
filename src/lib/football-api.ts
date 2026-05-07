/**
 * API-Football (v3) client.
 *
 * Provides real club data (names, logos, venues) so the LLM agent
 * doesn't hallucinate. Free tier: 100 requests/day, all leagues worldwide.
 *
 * Get a free API key at: https://www.api-football.com/
 * Docs: https://www.api-football.com/documentation-v3
 */

const API_BASE = "https://v3.football.api-sports.io";

function getHeaders(): Record<string, string> {
  const key = process.env.API_FOOTBALL_KEY;
  if (!key) throw new Error("API_FOOTBALL_KEY not set");
  return { "x-apisports-key": key };
}

export interface VenueInfo {
  name: string | null;
  city: string | null;
  capacity: number | null;
  image: string | null;
  address: string | null;
}

export interface ClubInfo {
  id: number;
  name: string;
  logo: string;
  country: string;
  founded: number | null;
  venue: VenueInfo | null;
}

interface ApiTeam {
  team: {
    id: number;
    name: string;
    code: string | null;
    country: string;
    founded: number | null;
    national: boolean;
    logo: string;
  };
  venue: {
    name: string | null;
    city: string | null;
    capacity: number | null;
    image: string | null;
    address: string | null;
  } | null;
}

interface ApiResponse {
  response: ApiTeam[];
  errors: Record<string, string> | string[];
}

function toClubInfo(item: ApiTeam): ClubInfo {
  return {
    id: item.team.id,
    name: item.team.name,
    logo: item.team.logo,
    country: item.team.country,
    founded: item.team.founded,
    venue: item.venue
      ? {
          name: item.venue.name,
          city: item.venue.city,
          capacity: item.venue.capacity,
          image: item.venue.image,
          address: item.venue.address,
        }
      : null,
  };
}

async function fetchJson<T>(endpoint: string): Promise<T> {
  const res = await fetch(`${API_BASE}${endpoint}`, { headers: getHeaders() });
  if (!res.ok) {
    throw new Error(`API-Football error: ${res.status} ${res.statusText}`);
  }
  const data = await res.json();

  const errors = data.errors;
  if (errors && ((Array.isArray(errors) && errors.length > 0) || Object.keys(errors).length > 0)) {
    throw new Error(`API-Football error: ${JSON.stringify(errors)}`);
  }

  return data;
}

async function apiFetch(endpoint: string): Promise<ClubInfo[]> {
  const data = await fetchJson<ApiResponse>(endpoint);
  return data.response.map(toClubInfo);
}

/**
 * Get all teams in a league for a given season.
 * Common league IDs:
 *   78 = Bundesliga, 79 = 2. Bundesliga, 80 = 3. Liga
 *   39 = Premier League, 40 = Championship
 *   140 = La Liga, 135 = Serie A, 61 = Ligue 1
 *   88 = Eredivisie, 94 = Primeira Liga
 *   2 = Champions League, 3 = Europa League
 */
export async function getLeagueTeams(leagueId: number, season: number): Promise<ClubInfo[]> {
  return apiFetch(`/teams?league=${leagueId}&season=${season}`);
}

/**
 * Search teams by name (partial match).
 */
export async function searchTeams(name: string): Promise<ClubInfo[]> {
  return apiFetch(`/teams?search=${encodeURIComponent(name)}`);
}

/**
 * Get all teams from a country.
 */
export async function getTeamsByCountry(country: string): Promise<ClubInfo[]> {
  return apiFetch(`/teams?country=${encodeURIComponent(country)}`);
}

// -- Team Statistics --------------------------------------------------------

export interface TeamStats {
  form: string | null;
  fixtures: {
    played: number;
    wins: number;
    draws: number;
    losses: number;
  };
  goals: {
    scored: number;
    conceded: number;
  };
  biggest: {
    streak: { wins: number; draws: number; loses: number };
    biggestWin: string | null;
    biggestLoss: string | null;
  };
  cleanSheets: number;
  failedToScore: number;
  league: {
    name: string;
    logo: string;
  } | null;
}

interface ApiStatsResponse {
  response: {
    form: string | null;
    fixtures: {
      played: { home: number; away: number; total: number };
      wins: { home: number; away: number; total: number };
      draws: { home: number; away: number; total: number };
      loses: { home: number; away: number; total: number };
    };
    goals: {
      for: { total: { home: number; away: number; total: number } };
      against: { total: { home: number; away: number; total: number } };
    };
    biggest: {
      streak: { wins: number; draws: number; loses: number };
      wins: { home: string | null; away: string | null };
      loses: { home: string | null; away: string | null };
    };
    clean_sheet: { home: number; away: number; total: number };
    failed_to_score: { home: number; away: number; total: number };
    league: { id: number; name: string; logo: string } | null;
  };
  errors: Record<string, string> | string[];
}

/**
 * Get team statistics for a specific league and season.
 */
export async function getTeamStatistics(
  teamId: number,
  leagueId: number,
  season: number
): Promise<TeamStats> {
  const data = await fetchJson<ApiStatsResponse>(
    `/teams/statistics?team=${teamId}&league=${leagueId}&season=${season}`
  );

  const r = data.response;
  return {
    form: r.form,
    fixtures: {
      played: r.fixtures.played.total,
      wins: r.fixtures.wins.total,
      draws: r.fixtures.draws.total,
      losses: r.fixtures.loses.total,
    },
    goals: {
      scored: r.goals.for.total.total,
      conceded: r.goals.against.total.total,
    },
    biggest: {
      streak: r.biggest.streak,
      biggestWin: r.biggest.wins.home || r.biggest.wins.away,
      biggestLoss: r.biggest.loses.home || r.biggest.loses.away,
    },
    cleanSheets: r.clean_sheet.total,
    failedToScore: r.failed_to_score.total,
    league: r.league ? { name: r.league.name, logo: r.league.logo } : null,
  };
}
