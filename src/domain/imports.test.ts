import { describe, expect, it } from 'vitest';
import { SAMPLE_ASSETS } from '../data/sampleAssets';
import { CsvImportError, parseAssetImport, parseHistoryImport } from './imports';

const referenceDate = new Date('2026-12-17T00:00:00.000Z');

describe('parseAssetImport', () => {
  it('creates road and drainage assets with missing inputs treated as unknown', () => {
    const assets = parseAssetImport(
      'asset_code,asset_type,name,zone,latitude,longitude\nNEW-1,road,"North, east road",North,19.1,72.8\nNEW-2,drainage,West drain,West,19.2,72.9',
      SAMPLE_ASSETS,
      referenceDate,
    );

    expect(assets.map((asset) => asset.type)).toEqual(['Road', 'Drainage']);
    expect(assets[0].name).toBe('North, east road');
    expect(assets[0].confidence).toBe(0);
    expect(assets[0].risk.band).toBe('Medium');
  });

  it.each([
    'asset_code,asset_type,name,zone,latitude,longitude\nRD-004,road,Duplicate,North,19,72',
    'asset_code,asset_type,name,zone,latitude,longitude\nNEW-1,bridge,Bridge,North,19,72',
    'asset_code,asset_type,name,zone,latitude,longitude\nNEW-1,road,Road,North,91,72',
  ])('rejects invalid asset imports', (contents) => {
    expect(() => parseAssetImport(contents, SAMPLE_ASSETS, referenceDate)).toThrow(CsvImportError);
  });
});

describe('parseHistoryImport', () => {
  it('validates asset references and normalizes history dates and optional costs', () => {
    expect(parseHistoryImport(
      'asset_code,performed_at,description,cost_inr\nRD-004,2026-12-01,Sample surface repair,2500',
      SAMPLE_ASSETS,
      referenceDate,
    )).toEqual([{
      assetId: 'RD-004',
      date: '2026-12-01',
      event: 'Maintenance history',
      detail: 'Sample surface repair · Sample cost INR 2500.00',
    }]);
  });

  it('rejects unknown assets, future dates and negative costs', () => {
    expect(() => parseHistoryImport(
      'asset_code,performed_at,description\nUNKNOWN,2026-12-01,Sample repair',
      SAMPLE_ASSETS,
      referenceDate,
    )).toThrow(/unknown asset_code/);
    expect(() => parseHistoryImport(
      'asset_code,performed_at,description\nRD-004,2027-01-01,Sample repair',
      SAMPLE_ASSETS,
      referenceDate,
    )).toThrow(/not in the future/);
    expect(() => parseHistoryImport(
      'asset_code,performed_at,description,cost_inr\nRD-004,2026-12-01,Sample repair,-1',
      SAMPLE_ASSETS,
      referenceDate,
    )).toThrow(/non-negative/);
  });
});
