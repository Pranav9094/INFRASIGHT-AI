import { useMemo, useState } from 'react';
import {
  CircleMarker,
  MapContainer,
  Popup,
  TileLayer,
} from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { RiskLabel } from './RiskLabel';
import type { SampleAsset } from '../data/sampleAssets';
import type { RiskBand } from '../domain/risk';

type AssetTypeFilter = 'all' | SampleAsset['type'];
type RiskFilter = 'all' | RiskBand;
type StatusFilter = 'all' | SampleAsset['status'];

const riskColors: Record<RiskBand, string> = {
  Low: '#2e8b57',
  Medium: '#d99000',
  High: '#c9392c',
};

export function MapView({
  assets,
  onOpenAsset,
  searchQuery,
}: {
  assets: SampleAsset[];
  onOpenAsset: (asset: SampleAsset) => void;
  searchQuery: string;
}) {
  const [typeFilter, setTypeFilter] = useState<AssetTypeFilter>('all');
  const [riskFilter, setRiskFilter] = useState<RiskFilter>('all');
  const [zoneFilter, setZoneFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [tilesLoaded, setTilesLoaded] = useState(false);
  const [tileError, setTileError] = useState(false);

  const zones = useMemo(() => [...new Set(assets.map((asset) => asset.zone))].sort(), [assets]);
  const visibleAssets = useMemo(() => assets.filter((asset) => (
    (typeFilter === 'all' || asset.type === typeFilter)
    && (riskFilter === 'all' || asset.risk.band === riskFilter)
    && (zoneFilter === 'all' || asset.zone === zoneFilter)
    && (statusFilter === 'all' || asset.status === statusFilter)
    && (!searchQuery.trim() || `${asset.name} ${asset.id} ${asset.zone} ${asset.type}`.toLowerCase().includes(searchQuery.trim().toLowerCase()))
  )), [assets, riskFilter, searchQuery, statusFilter, typeFilter, zoneFilter]);

  return (
    <div className="map-page">
      <section className="card map-filters" aria-label="Map filters">
        <label>
          Asset type
          <select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value as AssetTypeFilter)}>
            <option value="all">All types</option>
            <option value="Road">Road</option>
            <option value="Drainage">Drainage</option>
          </select>
        </label>
        <label>
          Risk
          <select value={riskFilter} onChange={(event) => setRiskFilter(event.target.value as RiskFilter)}>
            <option value="all">All risk bands</option>
            <option value="Low">Low</option>
            <option value="Medium">Medium</option>
            <option value="High">High</option>
          </select>
        </label>
        <label>
          Zone
          <select value={zoneFilter} onChange={(event) => setZoneFilter(event.target.value)}>
            <option value="all">All zones</option>
            {zones.map((zone) => <option key={zone}>{zone}</option>)}
          </select>
        </label>
        <label>
          Status
          <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as StatusFilter)}>
            <option value="all">All statuses</option>
            <option value="Active">Active</option>
            <option value="Inspection due">Inspection due</option>
          </select>
        </label>
      </section>

      <div className="map-summary">
        <span>{visibleAssets.length} of {assets.length} sample assets shown</span>
        <div className="map-legend" aria-label="Risk legend">
          {(['Low', 'Medium', 'High'] as const).map((band) => (
            <span className="map-legend-item" key={band}>
              <i className={`risk-dot risk-dot-${band.toLowerCase()}`} aria-hidden="true" />
              {band} risk
            </span>
          ))}
        </div>
      </div>

      {visibleAssets.length === 0 && (
        <div className="empty-panel map-empty" role="status">
          <div>
            <h2>No sample assets match these filters</h2>
            <p>Change or clear a filter to see assets on the map.</p>
          </div>
        </div>
      )}

      <section className="card map-panel" aria-label="Sample asset map">
        <div className="map-shell">
          <MapContainer
            center={[19.075, 72.877]}
            zoom={15}
            scrollWheelZoom={false}
            aria-label="Map of sample road and drainage assets"
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              eventHandlers={{
                load: () => {
                  setTilesLoaded(true);
                  setTileError(false);
                },
                tileerror: () => setTileError(true),
              }}
            />
            {visibleAssets.map((asset) => (
              <CircleMarker
                key={asset.id}
                center={asset.coordinates}
                radius={9}
                pathOptions={{
                  color: riskColors[asset.risk.band],
                  fillColor: riskColors[asset.risk.band],
                  fillOpacity: 0.8,
                  weight: 2,
                }}
              >
                <Popup>
                  <div className="map-popup">
                    <strong>{asset.name}</strong>
                    <span>{asset.type} · {asset.zone}</span>
                    <RiskLabel score={asset.score} />
                    <button type="button" className="text-link" onClick={() => onOpenAsset(asset)}>
                      View asset profile
                    </button>
                  </div>
                </Popup>
              </CircleMarker>
            ))}
          </MapContainer>
        </div>
        {!tilesLoaded && !tileError && <p className="map-message" role="status">Loading OpenStreetMap tiles…</p>}
        {tileError && <p className="map-message map-error" role="alert">Map tiles could not be loaded. Check your connection; asset details remain available in the Assets list.</p>}
      </section>

      <p className="sample-note">Sample coordinates are synthetic interface data and do not represent reported asset locations. Map tiles © OpenStreetMap contributors. Bridges: Coming later.</p>
    </div>
  );
}
