import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, CloudRain, Wind } from 'lucide-react';
import type { BridgeDefinition } from '../../data/bridges';
import type { BridgeWeatherStatus } from '../../hooks/useBridgeWeather';

export function AreaWeatherPanel({
  bridge,
  weather,
}: {
  bridge: BridgeDefinition;
  weather: BridgeWeatherStatus;
}) {
  const reading = weather.reading;
  const rainAlert = reading !== null && reading.rainPast24Hours >= 64.5;
  const windAlert = reading !== null && reading.windGusts >= 50;

  return (
    <article className="panel area-weather-panel">
      <div className="panel-heading">
        <div>
          <span className="eyebrow"><CloudRain size={13} /> AREA ESTIMATE · NOT A BRIDGE SENSOR</span>
          <h2>Live weather near {bridge.shortName}</h2>
        </div>
        <span className={`source-chip ${weather.source === 'SAVED' ? 'source-chip--saved' : weather.source === 'LIVE' ? 'source-chip--live' : 'source-chip--muted'}`}>
          {weather.source === 'unavailable' ? weather.loading ? 'LOADING' : 'UNAVAILABLE' : weather.source}
        </span>
      </div>

      {weather.error !== null && (
        <div className={`weather-state-message${reading === null ? ' is-unavailable' : ''}`} role="status">
          {reading === null
            ? `Weather unavailable. No live reading is displayed. ${weather.error}`
            : `Live update unavailable; showing the last saved reading. ${weather.error}`}
        </div>
      )}

      {reading === null ? (
        <div className="weather-unavailable-block" role="status">
          <Wind size={19} />
          <div>
            <strong>{weather.loading ? 'Loading area weather…' : 'Weather is unavailable'}</strong>
            <p>{weather.loading ? 'Waiting for Open-Meteo.' : 'No saved reading is available for this bridge area.'}</p>
          </div>
        </div>
      ) : (
        <>
          {(rainAlert || windAlert) && (
            <div className="weather-alert-list">
              {rainAlert && (
                <div className="weather-alert weather-alert--medium" role="status">
                  <AlertTriangle size={15} />
                  <strong>Post-rain inspection recommended</strong>
                  <span>{reading.rainPast24Hours.toFixed(1)} mm in the past 24 hours</span>
                </div>
              )}
              {windAlert && (
                <div className="weather-alert weather-alert--high" role="status">
                  <Wind size={15} />
                  <strong>Wind watch</strong>
                  <span>Gusts {reading.windGusts.toFixed(0)} km/h · demo threshold ≥ 50 km/h</span>
                </div>
              )}
            </div>
          )}

          <div className="weather-metric-grid">
            <WeatherMetric label="Temperature" value={`${reading.temperature.toFixed(1)}°C`} />
            <WeatherMetric label="Humidity" value={`${reading.humidity.toFixed(0)}%`} />
            <WeatherMetric label="Rain now" value={`${reading.precipitation.toFixed(1)} mm`} />
            <WeatherMetric label="Rain · past 24 h" value={`${reading.rainPast24Hours.toFixed(1)} mm`} />
            <WeatherMetric label="Wind speed" value={`${reading.windSpeed.toFixed(0)} km/h`} />
            <WeatherMetric label="Wind gusts" value={`${reading.windGusts.toFixed(0)} km/h`} />
          </div>

          <div className="weather-chart-heading">
            <div><strong>Next 24 hours</strong><span>Temperature and precipitation forecast</span></div>
            <span className="source-chip source-chip--muted">FORECAST</span>
          </div>
          <div className="weather-chart">
            <ResponsiveContainer width="100%" height={206}>
              <ComposedChart data={reading.forecast} margin={{ top: 10, right: 4, bottom: 0, left: -18 }}>
                <CartesianGrid stroke="#e8e4db" vertical={false} strokeDasharray="3 4" />
                <XAxis
                  dataKey="hour"
                  interval={3}
                  tick={{ fill: '#667184', fontSize: 10 }}
                  tickLine={false}
                  axisLine={{ stroke: '#d9d4ca' }}
                />
                <YAxis
                  yAxisId="temperature"
                  tick={{ fill: '#667184', fontSize: 10 }}
                  tickLine={false}
                  axisLine={false}
                  width={38}
                  unit="°"
                />
                <YAxis
                  yAxisId="rain"
                  orientation="right"
                  tick={{ fill: '#667184', fontSize: 10 }}
                  tickLine={false}
                  axisLine={false}
                  width={36}
                  unit="mm"
                />
                <Tooltip
                  contentStyle={{ border: '1px solid #ddd7ca', borderRadius: 8, fontSize: 11 }}
                  formatter={(value, name) => [
                    value === null ? 'Unavailable' : `${value}${name === 'Temperature' ? '°C' : ' mm'}`,
                    String(name),
                  ]}
                />
                <Legend wrapperStyle={{ fontSize: 10 }} />
                <Bar yAxisId="rain" dataKey="precipitation" name="Precipitation" fill="#9ab4c2" maxBarSize={16} />
                <Line
                  yAxisId="temperature"
                  dataKey="temperature"
                  name="Temperature"
                  type="monotone"
                  stroke="#8c7042"
                  strokeWidth={2}
                  dot={false}
                  connectNulls={false}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </>
      )}

      <div className="weather-card-footer">
        <div>
          <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">
            Weather data by Open-Meteo.com <span aria-hidden="true">↗</span>
          </a>
          <span>{bridge.coordinatesNote ?? `${bridge.coordinates[0]}, ${bridge.coordinates[1]}`} · area estimate</span>
        </div>
        <span className="weather-last-updated">
          {reading === null ? 'Update time unavailable' : `Updated ${formatTime(reading.fetchedAt)} IST`}
        </span>
      </div>
      <p className="weather-score-note">Weather alerts are advisory and do not change the risk score.</p>
    </article>
  );
}

function WeatherMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="weather-metric">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function formatTime(value: string): string {
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Kolkata',
  }).format(new Date(value));
}
