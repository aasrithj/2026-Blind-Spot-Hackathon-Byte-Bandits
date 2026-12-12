// IMO numbers are 7 digits. The last digit is a check digit:
// (d1*7 + d2*6 + d3*5 + d4*4 + d5*3 + d6*2) % 10 must equal d7.
function cleanImo(input) {
  if (input === undefined || input === null) return null;
  const digits = String(input).replace(/^IMO\s*/i, '').replace(/\D/g, '');
  return digits.length === 7 ? digits : null;
}

function isValidImo(input) {
  const imo = cleanImo(input);
  if (!imo) return false;
  const d = imo.split('').map(Number);
  const sum = d[0] * 7 + d[1] * 6 + d[2] * 5 + d[3] * 4 + d[4] * 3 + d[5] * 2;
  return sum % 10 === d[6];
}

module.exports = { cleanImo, isValidImo };
