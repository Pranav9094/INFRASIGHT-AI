import { getRiskBand } from '../domain/risk';

export function RiskLabel({ score }: { score: number }) {
  const band = getRiskBand(score);
  return (
    <span className={`risk-label risk-${band.toLowerCase()}`}>
      <span className="risk-dot" aria-hidden="true" />
      {band} risk
    </span>
  );
}
