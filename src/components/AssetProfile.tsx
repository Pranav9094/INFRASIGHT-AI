import { ArrowLeft, Camera, Clock3, MapPin, Route } from 'lucide-react';
import type { SampleAsset } from '../data/sampleAssets';
import { RiskLabel } from './RiskLabel';

function formatDate(value: string | null): string {
  if (!value) return 'Not recorded';
  return new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(new Date(value));
}

export function AssetProfile({
  asset,
  onBack,
}: {
  asset: SampleAsset;
  onBack: () => void;
}) {
  const AssetIcon = asset.type === 'Road' ? Route : MapPin;

  return (
    <div className="asset-profile">
      <div className="profile-identity card">
        <div className="profile-identity-main">
          <span className="asset-type-icon profile-asset-icon"><AssetIcon size={18} aria-hidden="true" /></span>
          <div>
            <span className="profile-code">{asset.id} · {asset.type}</span>
            <h2>{asset.name}</h2>
            <p>{asset.zone} · Sample status: {asset.status}</p>
          </div>
        </div>
        <button type="button" className="button-secondary" onClick={onBack}>
          <ArrowLeft size={15} aria-hidden="true" /> Back to assets
        </button>
      </div>

      <div className="profile-summary-grid">
        <section className="card profile-score-card" aria-labelledby="profile-score-heading">
          <div className="panel-heading">
            <div>
              <h2 id="profile-score-heading">Rule-based risk score</h2>
              <p>Weighted assessment · sample data</p>
            </div>
          </div>
          <div className="profile-score">
            <strong>{asset.risk.score}</strong>
            <RiskLabel score={asset.risk.score} />
          </div>
          <div className="profile-confidence">
            <span>Confidence</span>
            <strong>{asset.risk.confidence}% · {asset.risk.confidenceLabel}</strong>
          </div>
          <p className="profile-caution">
            Missing inputs use a neutral 50/100 score and lower confidence; they are not treated as low risk.
          </p>
        </section>

        <section className="card profile-freshness-card" aria-labelledby="profile-freshness-heading">
          <div className="panel-heading">
            <div>
              <h2 id="profile-freshness-heading">Data freshness</h2>
              <p>Most recent sample observation</p>
            </div>
            <Clock3 size={17} aria-hidden="true" />
          </div>
          <strong className="freshness-value">{asset.risk.freshnessLabel}</strong>
          <p>Last updated: {formatDate(asset.risk.observedAt)}</p>
          <p className="profile-coordinate"><MapPin size={14} aria-hidden="true" /> Sample coordinates: {asset.coordinates[0].toFixed(4)}, {asset.coordinates[1].toFixed(4)}</p>
        </section>
      </div>

      <section className="card profile-factors" aria-labelledby="factor-heading">
        <div className="panel-heading">
          <div>
            <h2 id="factor-heading">Risk factor breakdown</h2>
            <p>Condition is inverted; each open issue or repeat repair adds 20 risk points (cap 100); age adds 2 points per year (cap 50 years).</p>
          </div>
        </div>
        <div className="factor-table-scroll">
          <table className="factor-table">
            <thead>
              <tr>
                <th scope="col">Factor</th>
                <th scope="col">Weight</th>
                <th scope="col">Risk input</th>
                <th scope="col">Score contribution</th>
              </tr>
            </thead>
            <tbody>
              {asset.risk.factors.map((factor) => (
                <tr key={factor.id}>
                  <th scope="row">{factor.label}</th>
                  <td>{factor.weight}%</td>
                  <td>{factor.available ? `${Math.round(factor.value)} / 100` : 'Not recorded'}</td>
                  <td>{factor.contribution.toFixed(1)} points</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="profile-details-grid">
        <section className="card profile-history" aria-labelledby="profile-history-heading">
          <div className="panel-heading">
            <div>
              <h2 id="profile-history-heading">Sample history</h2>
              <p>Example inspections and maintenance records</p>
            </div>
          </div>
          {asset.sampleHistory.length > 0 ? (
            <ol className="profile-history-list">
              {asset.sampleHistory.map((entry) => (
                <li key={`${entry.date}-${entry.event}`}>
                  <span className="history-marker" aria-hidden="true"><Clock3 size={14} /></span>
                  <div><strong>{entry.event}</strong><span>{formatDate(entry.date)} · {entry.detail}</span></div>
                </li>
              ))}
            </ol>
          ) : (
            <div className="empty-inline"><p>No sample history is available for this asset.</p></div>
          )}
        </section>

        <section className="card profile-photos" aria-labelledby="profile-photos-heading">
          <div className="panel-heading">
            <div>
              <h2 id="profile-photos-heading">Photos</h2>
              <p>Sample inspection and work evidence</p>
            </div>
            <Camera size={17} aria-hidden="true" />
          </div>
          {asset.samplePhotos.length > 0 ? (
            <div className="photo-grid">
              {asset.samplePhotos.map((photo) => <img key={photo} src={photo} alt={`Sample evidence for ${asset.name}`} />)}
            </div>
          ) : (
            <div className="empty-inline">
              <Camera size={20} aria-hidden="true" />
              <p>No sample photos are available for this asset.</p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
