/**
 * Open-Meteo client — free, no API key required.
 * Used by the agent's get_weather tool so conversational questions
 * ("Wie ist das Wetter in Aachen?") get real data as a plain text answer.
 */

const WMO_DESCRIPTIONS: Record<number, string> = {
  0: "clear sky",
  1: "mainly clear",
  2: "partly cloudy",
  3: "overcast",
  45: "fog",
  48: "depositing rime fog",
  51: "light drizzle",
  53: "moderate drizzle",
  55: "dense drizzle",
  61: "slight rain",
  63: "moderate rain",
  65: "heavy rain",
  66: "freezing rain",
  71: "slight snow",
  73: "moderate snow",
  75: "heavy snow",
  80: "slight rain showers",
  81: "moderate rain showers",
  82: "violent rain showers",
  85: "snow showers",
  95: "thunderstorm",
  96: "thunderstorm with hail",
  99: "thunderstorm with heavy hail",
};

interface GeoResult {
  name: string;
  country: string;
  latitude: number;
  longitude: number;
}

export async function getCurrentWeather(city: string): Promise<unknown> {
  const geoRes = await fetch(
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1`
  );
  if (!geoRes.ok) return { error: `Geocoding failed: HTTP ${geoRes.status}` };
  const geo = (await geoRes.json()) as { results?: GeoResult[] };
  const loc = geo.results?.[0];
  if (!loc) return { error: `Unknown location: ${city}` };

  const wxRes = await fetch(
    `https://api.open-meteo.com/v1/forecast?latitude=${loc.latitude}&longitude=${loc.longitude}` +
      `&current=temperature_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m` +
      `&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max` +
      `&timezone=auto&forecast_days=1`
  );
  if (!wxRes.ok) return { error: `Weather request failed: HTTP ${wxRes.status}` };
  const wx = (await wxRes.json()) as {
    current: {
      temperature_2m: number;
      apparent_temperature: number;
      precipitation: number;
      weather_code: number;
      wind_speed_10m: number;
    };
    daily: {
      temperature_2m_max: number[];
      temperature_2m_min: number[];
      precipitation_probability_max: number[];
    };
  };

  return {
    location: `${loc.name}, ${loc.country}`,
    current: {
      temperature_c: wx.current.temperature_2m,
      feels_like_c: wx.current.apparent_temperature,
      precipitation_mm: wx.current.precipitation,
      wind_kmh: wx.current.wind_speed_10m,
      conditions: WMO_DESCRIPTIONS[wx.current.weather_code] ?? `code ${wx.current.weather_code}`,
    },
    today: {
      max_c: wx.daily.temperature_2m_max[0],
      min_c: wx.daily.temperature_2m_min[0],
      precipitation_probability_pct: wx.daily.precipitation_probability_max[0],
    },
  };
}
