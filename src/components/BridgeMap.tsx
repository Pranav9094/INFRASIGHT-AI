import { useState } from 'react';
import {
  CircleMarker,
  MapContainer,
  Popup,
  TileLayer,
} from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { ASSET_TYPE_LABELS, type AssetDefinition } from '../data/assets';
import type { BridgeRiskResult } from '../domain/bridgeRisk';

const riskColors = {
  Low: '#2F7D5C',
  Medium: '#B7791F',
  High: '#B23A48',
} as const;

export function BridgeMap({
  assets,
  risks,
  onOpen,
}: {
  assets: AssetDefinition[];
  risks: Record<string, BridgeRiskResult>;
  onOpen: (asset: AssetDefinition) => void;
}) {
  const [tileError, setTileError] = useState(false);

  return (
    <div className="bridge-map">
      <MapContainer
        center={[20.6, 71.8]}
        zoom={5}
        minZoom={4}
        maxZoom={12}
        scrollWheelZoom={false}
        aria-label="Map showing infrastructure assets"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          eventHandlers={{ tileerror: () => setTileError(true) }}
        />
        {assets.map((asset) => {
          const risk = risks[asset.id];
          return (
            <CircleMarker
              key={asset.id}
              center={asset.coordinates}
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
                  <strong>{asset.shortName}</strong>
                  <span>{ASSET_TYPE_LABELS[asset.type]}{asset.isDemoAsset ? ' · DEMO' : ' · Public ref'}</span>
                  <span>{asset.route}</span>
                  <span className={`risk-text risk-text--${risk.band.toLowerCase()}`}>
                    {risk.score} · {risk.band} risk
                  </span>
                  <button type="button" onClick={() => onOpen(asset)}>
                    Open {ASSET_TYPE_LABELS[asset.type].toLowerCase()}
                  </button>
                </div>
              </Popup>
            </CircleMarker>
          );
        })}
      </MapContainer>
      {tileError && (
        <p className="map-note" role="status">
          Base-map tiles are unavailable. Asset cards and locations remain available.
        </p>
      )}
    </div>
  );
}
