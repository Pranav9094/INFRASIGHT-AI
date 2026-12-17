export class CsvError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CsvError';
  }
}

export function parseCsv(contents: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let insideQuotes = false;
  let closedQuote = false;
  const input = contents.charCodeAt(0) === 0xfeff ? contents.slice(1) : contents;

  function finishField() {
    row.push(field);
    field = '';
    closedQuote = false;
  }

  function finishRow() {
    finishField();
    if (row.some((value) => value.length > 0)) rows.push(row);
    row = [];
  }

  for (let index = 0; index < input.length; index += 1) {
    const character = input[index];
    if (insideQuotes) {
      if (character === '"') {
        if (input[index + 1] === '"') {
          field += '"';
          index += 1;
        } else {
          insideQuotes = false;
          closedQuote = true;
        }
      } else {
        field += character;
      }
      continue;
    }

    if (character === '"') {
      if (field.length > 0 || closedQuote) throw new CsvError('Unexpected quote in an unquoted CSV field.');
      insideQuotes = true;
    } else if (character === ',') {
      finishField();
    } else if (character === '\n') {
      finishRow();
    } else if (character === '\r') {
      if (input[index + 1] !== '\n') finishRow();
    } else if (closedQuote) {
      if (!/\s/.test(character)) throw new CsvError('Unexpected text after a closing CSV quote.');
    } else {
      field += character;
    }
  }

  if (insideQuotes) throw new CsvError('CSV contains an unclosed quoted field.');
  if (field.length > 0 || row.length > 0 || closedQuote) finishRow();
  return rows;
}
