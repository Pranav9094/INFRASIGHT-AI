export interface HourlyWeatherPoint {
  timestamp: string;
  hour: string;
  temperature: number | null;
  precipitation: number | null;
}

export interface AreaWeatherReading {
  temperature: number;
  humidity: number;
  precipitation: number;
  windSpeed: number;
  windGusts: number;
  rainPast24Hours: number;
  areaName: string;
  fetchedAt: string;
  forecast: HourlyWeatherPoint[];
}

const INDIA_TIME_ZONE_OFFSET = '+05:30';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function finiteNumber(value: unknown, name: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new Error(`Open-Meteo returned an invalid ${name}.`);
  }
  return value;
}

function parseIndiaTime(value: string): number {
  const withOffset = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)
    ? `${value}${INDIA_TIME_ZONE_OFFSET}`
    : value;
  const time = Date.parse(withOffset);
  if (!Number.isFinite(time)) {
    throw new Error('Open-Meteo returned an invalid hourly timestamp.');
  }
  return time;
}

function formatHour(timestamp: string): string {
  const time = parseIndiaTime(timestamp);
  return new Intl.DateTimeFormat('en-IN', {
    hour: 'numeric',
    timeZone: 'Asia/Kolkata',
  }).format(new Date(time));
}

export function sumPast24HoursRain(
  timestamps: readonly string[],
  precipitation: readonly (number | null)[],
  now: Date,
): number {
  if (
    !Number.isFinite(now.getTime())
    || timestamps.length !== precipitation.length
  ) {
    throw new Error('Open-Meteo returned incomplete hourly rainfall data.');
  }

  const cutoff = now.getTime() - 24 * 60 * 60 * 1000;
  let total = 0;
  let hoursFound = 0;

  timestamps.forEach((timestamp, index) => {
    const hour = parseIndiaTime(timestamp);
    if (hour < cutoff || hour > now.getTime()) return;

    const amount = precipitation[index];
    if (typeof amount !== 'number' || !Number.isFinite(amount) || amount < 0) {
      throw new Error('Open-Meteo returned incomplete rainfall for the past 24 hours.');
    }

    total += amount;
    hoursFound += 1;
  });

  if (hoursFound === 0) {
    throw new Error('Open-Meteo returned no hourly rainfall for the past 24 hours.');
  }
  return Math.round(total * 10) / 10;
}

export async function fetchBridgeWeather(
  latitude: number,
  longitude: number,
  areaName: string,
  now = new Date(),
  signal?: AbortSignal,
): Promise<AreaWeatherReading> {
  const forecastUrl = new URL('https://api.open-meteo.com/v1/forecast');
  forecastUrl.search = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    current: 'temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m,wind_gusts_10m',
    hourly: 'temperature_2m,precipitation',
    past_days: '1',
    forecast_days: '2',
    timezone: 'Asia/Kolkata',
  }).toString();

  const response = await fetch(forecastUrl, { signal });
  if (!response.ok) {
    throw new Error(`Open-Meteo weather request failed (${response.status}).`);
  }
  const forecast: unknown = await response.json();
  if (!isRecord(forecast) || !isRecord(forecast.current) || !isRecord(forecast.hourly)) {
    throw new Error('Open-Meteo returned an incomplete weather response.');
  }

  const times = forecast.hourly.time;
  const temperatures = forecast.hourly.temperature_2m;
  const precipitation = forecast.hourly.precipitation;
  if (
    !Array.isArray(times)
    || !times.every((time) => typeof time === 'string')
    || !Array.isArray(temperatures)
    || !temperatures.every((value) => value === null || typeof value === 'number')
    || !Array.isArray(precipitation)
    || !precipitation.every((value) => value === null || typeof value === 'number')
    || temperatures.length !== times.length
    || precipitation.length !== times.length
  ) {
    throw new Error('Open-Meteo returned invalid hourly weather data.');
  }

  const temperature = finiteNumber(forecast.current.temperature_2m, 'temperature');
  const humidity = finiteNumber(forecast.current.relative_humidity_2m, 'humidity');
  const rainNow = finiteNumber(forecast.current.precipitation, 'current precipitation');
  const windSpeed = finiteNumber(forecast.current.wind_speed_10m, 'wind speed');
  const windGusts = finiteNumber(forecast.current.wind_gusts_10m, 'wind gusts');
  if (humidity < 0 || humidity > 100 || rainNow < 0 || windSpeed < 0 || windGusts < 0) {
    throw new Error('Open-Meteo returned weather values outside their valid range.');
  }

  const end = now.getTime() + 24 * 60 * 60 * 1000;
  const next24Hours = times.reduce<HourlyWeatherPoint[]>((points, timestamp, index) => {
    const time = parseIndiaTime(timestamp);
    if (time >= now.getTime() && time <= end) {
      const temp = temperatures[index];
      const rain = precipitation[index];
      points.push({
        timestamp,
        hour: formatHour(timestamp),
        temperature: typeof temp === 'number' && Number.isFinite(temp) ? temp : null,
        precipitation: typeof rain === 'number' && Number.isFinite(rain) && rain >= 0 ? rain : null,
      });
    }
    return points;
  }, []);

  if (next24Hours.length === 0) {
    throw new Error('Open-Meteo returned no forecast hours for the next 24 hours.');
  }

  return {
    temperature,
    humidity,
    precipitation: rainNow,
    windSpeed,
    windGusts,
    rainPast24Hours: sumPast24HoursRain(times, precipitation, now),
    areaName,
    fetchedAt: now.toISOString(),
    forecast: next24Hours,
  };
}
