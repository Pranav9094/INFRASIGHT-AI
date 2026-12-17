import { describe, expect, it } from 'vitest';
import { CsvError, parseCsv } from './csv';

describe('parseCsv', () => {
  it('handles a BOM, CRLF rows, quoted commas and escaped quotes', () => {
    expect(parseCsv('\uFEFFname,note\r\n"North drain","Debris, leaves"\r\n"Road","said ""check"""'))
      .toEqual([
        ['name', 'note'],
        ['North drain', 'Debris, leaves'],
        ['Road', 'said "check"'],
      ]);
  });

  it('ignores a trailing blank row and preserves empty cells', () => {
    expect(parseCsv('code,name,zone\nA-1,Road,\n')).toEqual([
      ['code', 'name', 'zone'],
      ['A-1', 'Road', ''],
    ]);
  });

  it.each([
    ['"incomplete', 'unclosed quoted field'],
    ['na"me,value', 'Unexpected quote'],
    ['"closed"x,value', 'after a closing CSV quote'],
  ])('rejects malformed CSV %s', (input, message) => {
    expect(() => parseCsv(input)).toThrow(new RegExp(message));
    expect(() => parseCsv(input)).toThrow(CsvError);
  });
});
