import { useEffect, useRef, useState } from 'react';
import { assets, type AssetId } from '../data/assets';
import {
  fetchBridgeWeather,
  type AreaWeatherReading,
} from '../domain/weather';

const WEATHER_CACHE_KEY = 'infrasight.asset-weather.v2';
const REFRESH_INTERVAL_MS = 15 * 60 * 1000;

export interface BridgeWeatherStatus {
  source: 'LIVE' | 'SAVED' | 'unavailable';
  reading: AreaWeatherReading | null;
  loading: boolean;
  error: string | null;
}

type WeatherCache = Partial<Record<AssetId, AreaWeatherReading>>;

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
    for (const asset of assets) {
      const reading = parsed[asset.id];
      if (reading !== undefined) {
        if (!isReading(reading)) throw new Error(`Saved weather data for ${asset.shortName} is invalid.`);
        cache[asset.id] = reading;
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

function initialWeatherState(cache: WeatherCache): Record<AssetId, BridgeWeatherStatus> {
  return Object.fromEntries(assets.map((asset) => {
    const reading = cache[asset.id] ?? null;
    return [asset.id, {
      source: reading === null ? 'unavailable' : 'SAVED',
      reading,
      loading: true,
      error: null,
    }];
  })) as Record<AssetId, BridgeWeatherStatus>;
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
      await Promise.all(assets.map(async (asset) => {
        const controller = new AbortController();
        controllers.push(controller);
        try {
          const reading = await fetchBridgeWeather(
            asset.coordinates[0],
            asset.coordinates[1],
            asset.shortName,
            new Date(),
            controller.signal,
          );
          if (!active) return;

          setWeather((current) => ({
            ...current,
            [asset.id]: { source: 'LIVE', reading, loading: false, error: null },
          }));
          const updatedCache = { ...savedCache.current, [asset.id]: reading };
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
          const saved = savedCache.current[asset.id] ?? null;
          setWeather((current) => ({
            ...current,
            [asset.id]: {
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
