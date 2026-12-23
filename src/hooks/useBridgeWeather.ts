import { useEffect, useRef, useState } from 'react';
import { bridges, type BridgeId } from '../data/bridges';
import {
  fetchBridgeWeather,
  type AreaWeatherReading,
} from '../domain/weather';

const WEATHER_CACHE_KEY = 'infrasight.bridge-weather.v1';
const REFRESH_INTERVAL_MS = 15 * 60 * 1000;

export interface BridgeWeatherStatus {
  source: 'LIVE' | 'SAVED' | 'unavailable';
  reading: AreaWeatherReading | null;
  loading: boolean;
  error: string | null;
}

type WeatherCache = Partial<Record<BridgeId, AreaWeatherReading>>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isReading(value: unknown): value is AreaWeatherReading {
  if (!isRecord(value) || !Array.isArray(value.forecast)) return false;
  return typeof value.temperature === 'number'
    && Number.isFinite(value.temperature)
    && typeof value.humidity === 'number'
    && Number.isFinite(value.humidity)
    && value.humidity >= 0
    && value.humidity <= 100
    && typeof value.precipitation === 'number'
    && Number.isFinite(value.precipitation)
    && value.precipitation >= 0
    && typeof value.windSpeed === 'number'
    && Number.isFinite(value.windSpeed)
    && value.windSpeed >= 0
    && typeof value.windGusts === 'number'
    && Number.isFinite(value.windGusts)
    && value.windGusts >= 0
    && typeof value.rainPast24Hours === 'number'
    && Number.isFinite(value.rainPast24Hours)
    && value.rainPast24Hours >= 0
    && typeof value.areaName === 'string'
    && typeof value.fetchedAt === 'string'
    && Number.isFinite(Date.parse(value.fetchedAt))
    && value.forecast.every((point: unknown) => isRecord(point)
      && typeof point.timestamp === 'string'
      && typeof point.hour === 'string'
      && (point.temperature === null || typeof point.temperature === 'number')
      && (point.precipitation === null || typeof point.precipitation === 'number'));
}

function readCache(): { cache: WeatherCache; error: string | null } {
  try {
    const stored = localStorage.getItem(WEATHER_CACHE_KEY);
    if (stored === null) return { cache: {}, error: null };
    const parsed: unknown = JSON.parse(stored);
    if (!isRecord(parsed)) throw new Error('Saved weather data is invalid.');

    const cache: WeatherCache = {};
    for (const bridge of bridges) {
      const reading = parsed[bridge.id];
      if (reading !== undefined) {
        if (!isReading(reading)) throw new Error(`Saved weather data for ${bridge.shortName} is invalid.`);
        cache[bridge.id] = reading;
      }
    }
    return { cache, error: null };
  } catch (error) {
    return {
      cache: {},
      error: error instanceof Error
        ? `Saved weather could not be read: ${error.message}`
        : 'Saved weather could not be read.',
    };
  }
}

function initialWeatherState(cache: WeatherCache): Record<BridgeId, BridgeWeatherStatus> {
  return Object.fromEntries(bridges.map((bridge) => {
    const reading = cache[bridge.id] ?? null;
    return [bridge.id, {
      source: reading === null ? 'unavailable' : 'SAVED',
      reading,
      loading: true,
      error: null,
    }];
  })) as Record<BridgeId, BridgeWeatherStatus>;
}

export function useBridgeWeather() {
  const [initialCache] = useState(readCache);
  const savedCache = useRef<WeatherCache>(initialCache.cache);
  const [weather, setWeather] = useState(() => initialWeatherState(initialCache.cache));
  const [storageError, setStorageError] = useState(initialCache.error);

  useEffect(() => {
    let active = true;
    let refreshTimer = 0;
    const controllers: AbortController[] = [];

    const refresh = async () => {
      await Promise.all(bridges.map(async (bridge) => {
        const controller = new AbortController();
        controllers.push(controller);
        try {
          const reading = await fetchBridgeWeather(
            bridge.coordinates[0],
            bridge.coordinates[1],
            bridge.shortName,
            new Date(),
            controller.signal,
          );
          if (!active) return;

          setWeather((current) => ({
            ...current,
            [bridge.id]: { source: 'LIVE', reading, loading: false, error: null },
          }));
          const updatedCache = { ...savedCache.current, [bridge.id]: reading };
          try {
            localStorage.setItem(WEATHER_CACHE_KEY, JSON.stringify(updatedCache));
            savedCache.current = updatedCache;
            setStorageError(null);
          } catch (error) {
            setStorageError(error instanceof Error
              ? `Weather could not be saved in this browser: ${error.message}`
              : 'Weather could not be saved in this browser.');
          }
        } catch (error) {
          if (!active || (error instanceof DOMException && error.name === 'AbortError')) return;
          const saved = savedCache.current[bridge.id] ?? null;
          setWeather((current) => ({
            ...current,
            [bridge.id]: {
              source: saved === null ? 'unavailable' : 'SAVED',
              reading: saved,
              loading: false,
              error: error instanceof Error ? error.message : 'Weather could not be loaded.',
            },
          }));
        }
      }));

      if (active) {
        refreshTimer = window.setTimeout(() => {
          void refresh();
        }, REFRESH_INTERVAL_MS);
      }
    };

    void refresh();
    return () => {
      active = false;
      window.clearTimeout(refreshTimer);
      controllers.forEach((controller) => controller.abort());
    };
  }, []);

  return { weather, storageError };
}
