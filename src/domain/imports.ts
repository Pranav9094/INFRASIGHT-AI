import type { SampleAsset } from '../data/sampleAssets';
import { calculateRiskScore, type RiskInputs } from './risk';
import { CsvError, parseCsv } from './csv';

const MAX_IMPORT_ROWS = 5000;

export class CsvImportError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CsvImportError';
  }
}

function readRows(contents: string, requiredHeaders: string[]): {
  headers: string[];
  rows: string[][];
} {
  let rows: string[][];
  try {
    rows = parseCsv(contents);
  } catch (error) {
    if (!(error instanceof CsvError)) throw error;
    throw new CsvImportError(error.message);
  }
  if (rows.length < 2) throw new CsvImportError('Add a header row and at least one data row.');

  const headers = rows[0].map((header) => header.trim().toLowerCase());
  if (new Set(headers).size !== headers.length) throw new CsvImportError('CSV column names must be unique.');
  const missingHeaders = requiredHeaders.filter((header) => !headers.includes(header));
  if (missingHeaders.length) throw new CsvImportError(`Missing required columns: ${missingHeaders.join(', ')}.`);
  const dataRows = rows.slice(1);
  if (dataRows.length > MAX_IMPORT_ROWS) {
    throw new CsvImportError(`Import no more than ${MAX_IMPORT_ROWS} rows at a time.`);
  }
  return { headers, rows: dataRows };
}

function getValue(row: string[], headers: string[], header: string, rowNumber: number): string {
  const index = headers.indexOf(header);
  if (row.length !== headers.length) {
    throw new CsvImportError(`Row ${rowNumber} has ${row.length} values; expected ${headers.length}.`);
  }
  return row[index].trim();
}

export function parseAssetImport(
  contents: string,
  existingAssets: SampleAsset[],
  referenceDate = new Date(),
): SampleAsset[] {
  const { headers, rows } = readRows(contents, [
    'asset_code',
    'asset_type',
    'name',
    'zone',
    'latitude',
    'longitude',
  ]);
  const knownCodes = new Set(existingAssets.map((asset) => asset.id.toLowerCase()));
  const riskInputs: RiskInputs = {
    conditionScore: null,
    openIssueCount: null,
    drainageExposure: null,
    trafficImportance: null,
    assetAgeYears: null,
    repeatRepairCount: null,
    observedAt: null,
  };

  return rows.map((row, index) => {
    const rowNumber = index + 2;
    const id = getValue(row, headers, 'asset_code', rowNumber);
    const rawType = getValue(row, headers, 'asset_type', rowNumber).toLowerCase();
    const name = getValue(row, headers, 'name', rowNumber);
    const zone = getValue(row, headers, 'zone', rowNumber);
    const latitudeValue = getValue(row, headers, 'latitude', rowNumber);
    const longitudeValue = getValue(row, headers, 'longitude', rowNumber);
    const latitude = Number(latitudeValue);
    const longitude = Number(longitudeValue);

    if (!id || id.length > 48 || knownCodes.has(id.toLowerCase())) {
      throw new CsvImportError(`Row ${rowNumber} has a missing, too-long or duplicate asset_code.`);
    }
    if (rawType !== 'road' && rawType !== 'drainage') {
      throw new CsvImportError(`Row ${rowNumber} asset_type must be road or drainage.`);
    }
    if (!name || name.length > 160 || !zone || zone.length > 120) {
      throw new CsvImportError(`Row ${rowNumber} needs a name (1–160 characters) and zone (1–120 characters).`);
    }
    if (!latitudeValue || !Number.isFinite(latitude) || latitude < -90 || latitude > 90) {
      throw new CsvImportError(`Row ${rowNumber} latitude must be between -90 and 90.`);
    }
    if (!longitudeValue || !Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
      throw new CsvImportError(`Row ${rowNumber} longitude must be between -180 and 180.`);
    }

    knownCodes.add(id.toLowerCase());
    const risk = calculateRiskScore(riskInputs, referenceDate);
    return {
      id,
      name,
      type: rawType === 'road' ? 'Road' : 'Drainage',
      zone,
      status: 'Active',
      coordinates: [latitude, longitude],
      riskInputs,
      risk,
      score: risk.score,
      confidence: risk.confidence,
      sampleHistory: [],
      samplePhotos: [],
    };
  });
}

export interface HistoryImportEntry {
  assetId: string;
  date: string;
  event: string;
  detail: string;
}

export function parseHistoryImport(
  contents: string,
  assets: SampleAsset[],
  referenceDate = new Date(),
): HistoryImportEntry[] {
  const { headers, rows } = readRows(contents, ['asset_code', 'performed_at', 'description']);
  const optionalHeaders = headers.includes('cost_inr');

  return rows.map((row, index) => {
    const rowNumber = index + 2;
    const assetId = getValue(row, headers, 'asset_code', rowNumber);
    const performedAt = getValue(row, headers, 'performed_at', rowNumber);
    const description = getValue(row, headers, 'description', rowNumber);
    const cost = optionalHeaders ? getValue(row, headers, 'cost_inr', rowNumber) : '';
    const timestamp = Date.parse(performedAt);

    if (!assets.some((asset) => asset.id.toLowerCase() === assetId.toLowerCase())) {
      throw new CsvImportError(`Row ${rowNumber} references unknown asset_code "${assetId}".`);
    }
    if (!Number.isFinite(timestamp) || timestamp > referenceDate.getTime()) {
      throw new CsvImportError(`Row ${rowNumber} performed_at must be a valid date that is not in the future.`);
    }
    if (description.length < 2 || description.length > 4000) {
      throw new CsvImportError(`Row ${rowNumber} description must contain 2 to 4000 characters.`);
    }
    if (cost && (!Number.isFinite(Number(cost)) || Number(cost) < 0)) {
      throw new CsvImportError(`Row ${rowNumber} cost_inr must be a non-negative number.`);
    }

    return {
      assetId: assets.find((asset) => asset.id.toLowerCase() === assetId.toLowerCase())?.id ?? assetId,
      date: new Date(timestamp).toISOString().slice(0, 10),
      event: 'Maintenance history',
      detail: cost ? `${description} · Sample cost INR ${Number(cost).toFixed(2)}` : description,
    };
  });
}
