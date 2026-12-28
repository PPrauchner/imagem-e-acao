import { test } from 'node:test';
import assert from 'node:assert/strict';
import { encodeQr } from '../src/qrcode.js';

const LINK = 'http://192.168.0.10:3000/jogador';

test('a link of a Jogador fits the smallest version that holds it, with the three finder patterns', () => {
  const matrix = encodeQr(LINK);
  assert.equal(matrix.length, 29, '32 bytes need version 3 at level M');
  assert.ok(matrix.every((row) => row.length === 29));
  for (const [top, left] of [[0, 0], [0, 22], [22, 0]]) {
    for (let y = 0; y < 7; y++) {
      for (let x = 0; x < 7; x++) {
        const ring = Math.max(Math.abs(y - 3), Math.abs(x - 3));
        assert.equal(matrix[top + y][left + x], ring !== 2, `finder at ${top},${left}`);
      }
    }
  }
});

// Format information for level M, masks 0 to 7, as tabulated by ISO/IEC 18004.
const FORMAT_M = [
  '101010000010010', '101000100100101', '101111001111100', '101101101001011',
  '100010111111001', '100000011001110', '100111110010111', '100101010100000',
];

/**
 * Reads both copies of the format information, most significant bit first.
 *
 * @param {boolean[][]} matrix - A symbol.
 * @returns {[string, string]} The two copies.
 */
function readFormat(matrix) {
  const size = matrix.length;
  const at = (x, y) => (matrix[y][x] ? '1' : '0');
  const first = [];
  const second = [];
  for (let i = 0; i <= 5; i++) first[i] = at(8, i);
  first[6] = at(8, 7);
  first[7] = at(8, 8);
  first[8] = at(7, 8);
  for (let i = 9; i < 15; i++) first[i] = at(14 - i, 8);
  for (let i = 0; i < 8; i++) second[i] = at(size - 1 - i, 8);
  for (let i = 8; i < 15; i++) second[i] = at(8, size - 15 + i);
  return [first.reverse().join(''), second.reverse().join('')];
}

test('the format information says level M and one of the eight masks, the same in both copies', () => {
  for (const text of [LINK, 'a', 'http://10.0.0.2:3000/jogador?x=' + 'y'.repeat(60)]) {
    const matrix = encodeQr(text);
    const [first, second] = readFormat(matrix);
    assert.equal(first, second);
    assert.ok(FORMAT_M.includes(first), `${first} is a level M format`);
    assert.equal(matrix[matrix.length - 8][8], true, 'the dark module');
  }
});

// Error correction per block and number of blocks at level M (ISO/IEC 18004, table 9).
const BLOCKS_M = { 1: [10, 1], 2: [16, 1], 3: [26, 1], 4: [18, 2], 5: [24, 2], 6: [16, 4] };
const TOTAL_CODEWORDS = { 1: 26, 2: 44, 3: 70, 4: 100, 5: 134, 6: 172 };

/** Multiplies in GF(256) modulo x^8 + x^4 + x^3 + x^2 + 1. */
function multiply(a, b) {
  let product = 0;
  for (; b; b >>= 1, a = (a << 1) ^ (a & 0x80 ? 0x11d : 0)) if (b & 1) product ^= a;
  return product & 0xff;
}

/**
 * A reader written apart from the encoder: undoes the mask, reads the
 * codewords back, checks every block is a valid Reed-Solomon codeword (its
 * syndromes at a^0..a^(n-1) are zero) and returns the bytes it carries.
 *
 * @param {boolean[][]} matrix - A symbol of version 1 to 6.
 * @returns {string} The text it carries.
 */
function readQr(matrix) {
  const size = matrix.length;
  const version = (size - 17) / 4;
  const mask = FORMAT_M.indexOf(readFormat(matrix)[0]);
  const maskAt = [
    (x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, (x) => x % 3 === 0, (x, y) => (x + y) % 3 === 0,
    (x, y) => (Math.floor(y / 2) + Math.floor(x / 3)) % 2 === 0, (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
    (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0, (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
  ][mask];
  const isFunction = (x, y) => (x <= 8 && y <= 8) || (x >= size - 8 && y <= 8) || (x <= 8 && y >= size - 8)
    || x === 6 || y === 6 || (version >= 2 && Math.abs(x - (size - 7)) <= 2 && Math.abs(y - (size - 7)) <= 2);

  const bits = [];
  for (let right = size - 1, pair = 0; right > 0; right -= 2, pair++) {
    if (right === 6) right--;
    const upward = pair % 2 === 0;
    for (let step = 0; step < size; step++) {
      const y = upward ? size - 1 - step : step;
      for (const x of [right, right - 1]) {
        if (!isFunction(x, y)) bits.push(matrix[y][x] !== maskAt(x, y) ? 1 : 0);
      }
    }
  }
  const codewords = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) codewords.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  assert.equal(codewords.length, TOTAL_CODEWORDS[version]);

  const [ecPerBlock, blockCount] = BLOCKS_M[version];
  const dataLength = (TOTAL_CODEWORDS[version] - ecPerBlock * blockCount) / blockCount;
  const blocks = Array.from({ length: blockCount }, () => []);
  let index = 0;
  for (let i = 0; i < dataLength; i++) for (const block of blocks) block.push(codewords[index++]);
  for (let i = 0; i < ecPerBlock; i++) for (const block of blocks) block.push(codewords[index++]);
  for (const block of blocks) {
    for (let k = 0, root = 1; k < ecPerBlock; k++, root = multiply(root, 2)) {
      const syndrome = block.reduce((sum, codeword) => multiply(sum, root) ^ codeword, 0);
      assert.equal(syndrome, 0, `syndrome ${k} of a block`);
    }
  }

  const data = blocks.flatMap((block) => block.slice(0, dataLength));
  const dataBits = data.flatMap((byte) => [...byte.toString(2).padStart(8, '0')].map(Number));
  const read = (start, length) => parseInt(dataBits.slice(start, start + length).join(''), 2);
  assert.equal(read(0, 4), 0b0100, 'byte mode');
  const length = read(4, 8);
  const bytes = Array.from({ length }, (_, i) => read(12 + 8 * i, 8));
  return new TextDecoder().decode(new Uint8Array(bytes));
}

test('a reader written apart from the encoder gets the same text back, with valid error correction', () => {
  for (const text of [LINK, 'a', 'http://[fe80::1]:3000/jogador', 'Ação', 'x'.repeat(106)]) {
    assert.equal(readQr(encodeQr(text)), text);
  }
});

test('a text longer than the largest version is refused', () => {
  assert.throws(() => encodeQr('x'.repeat(107)), RangeError);
});
