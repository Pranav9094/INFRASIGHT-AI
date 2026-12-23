import { describe, expect, it } from 'vitest';
import { sumPast24HoursRain } from './weather';

describe('sumPast24HoursRain', () => {
  it('sums only past timestamps inside the rolling 24-hour window', () => {
    const now = new Date('2026-12-23T12:30:00+05:30');
    const rain = sumPast24HoursRain(
      [
        '2026-12-22T11:00',
        '2026-12-22T12:00',
        '2026-12-22T13:00',
        '2026-12-23T12:00',
        '2026-12-23T13:00',
      ],
      [100, 1, 2, 3, 100],
      now,
    );

    expect(rain).toBe(5);
  });

  it('rejects missing past-hour precipitation rather than under-reporting rain', () => {
    const now = new Date('2026-12-23T12:30:00+05:30');

    expect(() => sumPast24HoursRain(
      ['2026-12-23T12:00'],
      [null],
      now,
    )).toThrow(/incomplete rainfall/);
  });
});
