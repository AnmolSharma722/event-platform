// Spreadsheet apps run cells that start with = + - @ as formulas
// ("CSV injection"). Prefixing a quote makes them plain text.
// Phone numbers and negative numbers are left untouched.
function escapeCell(value) {
  let text = value === undefined || value === null ? '' : String(value);
  const looksNumeric = /^[+-]?[\d\s\-()]+$/.test(text);
  if (/^[=+\-@\t\r]/.test(text) && !looksNumeric) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

export function toCsv(rows) {
  return rows.map((row) => row.map(escapeCell).join(',')).join('\r\n');
}
