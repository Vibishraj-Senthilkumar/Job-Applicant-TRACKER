/**
 * Escapes CSV values safely and mitigates spreadsheet formula injection.
 */
const FORMULA_PREFIXES = ['=', '+', '-', '@', '\t', '\r'];

function sanitizeCellForCsv(value) {
  if (value === null || value === undefined) {
    return '';
  }

  let text = String(value);

  // Neutralize values that Excel/Sheets could interpret as executable formulas
  if (text.length > 0 && FORMULA_PREFIXES.includes(text[0])) {
    text = `'${text}`;
  }

  const needsQuoting =
    text.includes('"') || text.includes(',') || text.includes('\n') || text.includes('\r');

  if (needsQuoting) {
    return `"${text.replace(/"/g, '""')}"`;
  }

  return text;
}

function toCsvRow(values) {
  return values.map(sanitizeCellForCsv).join(',');
}

module.exports = {
  sanitizeCellForCsv,
  toCsvRow,
};
