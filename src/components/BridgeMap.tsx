import { useState } from 'react';
import {
  CircleMarker,
  MapContainer,
  Popup,
  TileLayer,
} from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import type { BridgeDefinition } from '../data/bridges';
import type { BridgeRiskResult } from '../domain/bridgeRisk';

const riskColors = {
  Low: '#2F7D5C',
  Medium: '#B7791F',
  High: '#B23A48',
} as const;

export function BridgeMap({
  bridges,
  risks,
  onOpen,
}: {
  bridges: BridgeDefinition[];
  risks: Record<string, BridgeRiskResult>;
  onOpen: (bridge: BridgeDefinition) => void;
}) {
  const [tileError, setTileError] = useState(false);

  return (
    <div className="bridge-map">
      <MapContainer
        center={[20.9, 71.2]}
        zoom={5}
        minZoom={4}
        maxZoom={12}
        scrollWheelZoom={false}
        aria-label="Map showing Atal Setu and Sudarshan Setu"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          eventHandlers={{ tileerror: () => setTileError(true) }}
        />
        {bridges.map((bridge) => {
          const risk = risks[bridge.id];
          return (
            <CircleMarker
              key={bridge.id}
              center={bridge.coordinates}
              radius={9}
              pathOptions={{
                color: riskColors[risk.band],
                fillColor: riskColors[risk.band],
                fillOpacity: 0.9,
                weight: 3,
              }}
            >
              <Popup>
                <div className="map-popup">
                  <strong>{bridge.shortName}</strong>
                  <span>{bridge.route}</span>
                  <span className={`risk-text risk-text--${risk.band.toLowerCase()}`}>
                    {risk.score} · {risk.band} risk
                  </span>
                  <button type="button" onClick={() => onOpen(bridge)}>Open bridge</button>
                </div>
              </Popup>
            </CircleMarker>
          );
        })}
      </MapContainer>
      {tileError && (
        <p className="map-note" role="status">
          Base-map tiles are unavailable. Bridge cards and locations remain available.
        </p>
      )}
    </div>
  );
}
