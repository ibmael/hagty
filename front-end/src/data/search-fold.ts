/**
 * Folds item names for search. The same steps run in JavaScript for the query
 * and in SQLite REPLACE for the stored name, so schema version 1 stays unchanged.
 */

const deletions = [
  '\u0640',
  '\u064B',
  '\u064C',
  '\u064D',
  '\u064E',
  '\u064F',
  '\u0650',
  '\u0651',
  '\u0652',
  '\u0653',
  '\u0654',
  '\u0655',
  '\u0670',
  '\u200C',
  '\u200D',
  '\u200E',
  '\u200F',
  '\uFEFF',
];

const replacements: [string, string][] = [
  ['À', 'a'],
  ['Á', 'a'],
  ['Â', 'a'],
  ['Ã', 'a'],
  ['Ä', 'a'],
  ['Å', 'a'],
  ['à', 'a'],
  ['á', 'a'],
  ['â', 'a'],
  ['ã', 'a'],
  ['ä', 'a'],
  ['å', 'a'],
  ['Æ', 'ae'],
  ['æ', 'ae'],
  ['Ç', 'c'],
  ['ç', 'c'],
  ['È', 'e'],
  ['É', 'e'],
  ['Ê', 'e'],
  ['Ë', 'e'],
  ['è', 'e'],
  ['é', 'e'],
  ['ê', 'e'],
  ['ë', 'e'],
  ['Ì', 'i'],
  ['Í', 'i'],
  ['Î', 'i'],
  ['Ï', 'i'],
  ['ì', 'i'],
  ['í', 'i'],
  ['î', 'i'],
  ['ï', 'i'],
  ['Ñ', 'n'],
  ['ñ', 'n'],
  ['Ò', 'o'],
  ['Ó', 'o'],
  ['Ô', 'o'],
  ['Õ', 'o'],
  ['Ö', 'o'],
  ['ò', 'o'],
  ['ó', 'o'],
  ['ô', 'o'],
  ['õ', 'o'],
  ['ö', 'o'],
  ['Ù', 'u'],
  ['Ú', 'u'],
  ['Û', 'u'],
  ['Ü', 'u'],
  ['ù', 'u'],
  ['ú', 'u'],
  ['û', 'u'],
  ['ü', 'u'],
  ['Ý', 'y'],
  ['Ÿ', 'y'],
  ['ý', 'y'],
  ['ÿ', 'y'],
  ['Œ', 'oe'],
  ['œ', 'oe'],
  ['’', "'"],
  ['‘', "'"],
  ['´', "'"],
  ['`', "'"],
  ['٠', '0'],
  ['١', '1'],
  ['٢', '2'],
  ['٣', '3'],
  ['٤', '4'],
  ['٥', '5'],
  ['٦', '6'],
  ['٧', '7'],
  ['٨', '8'],
  ['٩', '9'],
  ['۰', '0'],
  ['۱', '1'],
  ['۲', '2'],
  ['۳', '3'],
  ['۴', '4'],
  ['۵', '5'],
  ['۶', '6'],
  ['۷', '7'],
  ['۸', '8'],
  ['۹', '9'],
  ['آ', 'ا'],
  ['أ', 'ا'],
  ['إ', 'ا'],
  ['ٱ', 'ا'],
  ['ة', 'ه'],
  ['ى', 'ي'],
  ['ؤ', 'و'],
  ['ئ', 'ي'],
];

function sqlLiteral(value: string): string {
  return `'${value.replace(/'/g, "''")}'`;
}

export function foldSearchText(value: string): string {
  let text = value.toLowerCase();
  for (const mark of deletions) {
    text = text.replaceAll(mark, '');
  }
  for (const [from, to] of replacements) {
    text = text.replaceAll(from, to);
  }
  return text.replace(/[\t\n\r]/g, ' ').replace(/ {2,}/g, ' ').trim();
}

export function foldedColumnSql(column: string): string {
  let expression = column;
  for (const mark of deletions) {
    expression = `replace(${expression}, ${sqlLiteral(mark)}, '')`;
  }
  for (const [from, to] of replacements) {
    expression = `replace(${expression}, ${sqlLiteral(from)}, ${sqlLiteral(to)})`;
  }
  expression = `lower(${expression})`;
  expression = `replace(${expression}, char(9), ' ')`;
  expression = `replace(${expression}, char(10), ' ')`;
  expression = `replace(${expression}, char(13), ' ')`;
  for (let pass = 0; pass < 8; pass += 1) {
    expression = `replace(${expression}, '  ', ' ')`;
  }
  return `trim(${expression})`;
}
