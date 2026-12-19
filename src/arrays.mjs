export const MAX_SIZE = 20;

// Match the entire token so that "3px", hex, and missing values never
// become valid numbers through partial parsing or implicit coercion.
const decimal = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i;

export function parseArray(text) {
  const input = text.trim();
  if (!input) throw new Error('Enter at least one number.');
  if (/^,|,$|,\s*,/.test(input)) {
    throw new Error('A number is missing next to a comma.');
  }

  const tokens = input.split(/\s*,\s*|\s+/, MAX_SIZE + 1);
  if (tokens.length > MAX_SIZE) {
    throw new Error('Use at most ' + MAX_SIZE + ' numbers.');
  }

  return tokens.map((token, index) => {
    const value = Number(token);
    if (!decimal.test(token) || !Number.isFinite(value)) {
      throw new Error('Value ' + (index + 1) + ' must be a finite decimal number.');
    }
    if (value === 0 && /[1-9]/.test(token.split(/e/i)[0])) {
      throw new Error('Value ' + (index + 1) + ' is too close to zero to represent.');
    }
    return value;
  });
}

export function randomArray(size, random = Math.random) {
  if (!Number.isInteger(size) || size < 1 || size > MAX_SIZE) {
    throw new RangeError('Choose a whole number from 1 to ' + MAX_SIZE + '.');
  }
  return Array.from({ length: size }, () => 1 + Math.floor(random() * 99));
}
