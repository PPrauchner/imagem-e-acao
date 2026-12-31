/**
 * @file QR code generator: turns a short text (the link of the Player page) into a
 * QR code, in byte mode, error correction level M, versions 1 to 6 (up to 106
 * bytes), following ISO/IEC 18004. Kept in the project so the game needs nothing
 * from the internet.
 *
 * Adapted from the QR Code generator library by Project Nayuki (MIT License):
 * https://www.nayuki.io/page/qr-code-generator-library
 *
 * SPDX-License-Identifier: MIT
 *
 * Copyright (c) Project Nayuki
 * Copyright (c) 2026 the authors of imagem-e-acao
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in
 * all copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */

/** Error correction codewords per block and number of blocks, level M, by version. */
const LEVEL_M = {
  1: { ecPerBlock: 10, blocks: 1 },
  2: { ecPerBlock: 16, blocks: 1 },
  3: { ecPerBlock: 26, blocks: 1 },
  4: { ecPerBlock: 18, blocks: 2 },
  5: { ecPerBlock: 24, blocks: 2 },
  6: { ecPerBlock: 16, blocks: 4 },
};
/** Bits that identify level M in the format information. */
const LEVEL_M_BITS = 0b00;
const BYTE_MODE = 0b0100;
const PAD_BYTES = [0xec, 0x11];
const QUIET_ZONE = 4;

const MASKS = [
  (x, y) => (x + y) % 2 === 0,
  (x, y) => y % 2 === 0,
  (x) => x % 3 === 0,
  (x, y) => (x + y) % 3 === 0,
  (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
  (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
  (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
];

/**
 * Encodes a text as a QR code.
 *
 * @param {string} text - What the QR code carries, encoded as UTF-8.
 * @returns {boolean[][]} The modules by row then column; `true` is dark.
 *   The quiet zone around it is not included.
 * @throws {RangeError} If the text is longer than version 6 holds.
 */
export function encodeQr(text) {
  const bytes = [...new TextEncoder().encode(text)];
  const version = smallestVersion(bytes.length);
  const codewords = addErrorCorrection(dataCodewords(bytes, version), version);
  const symbol = createSymbol(version);
  placeData(symbol, codewords);

  let best = null;
  for (let mask = 0; mask < MASKS.length; mask++) {
    const candidate = withMask(symbol, mask);
    const score = penalty(candidate);
    if (!best || score < best.score) best = { modules: candidate, score };
  }
  return best.modules;
}

/**
 * Draws a text as an SVG QR code, quiet zone included.
 *
 * @param {string} text - What the QR code carries.
 * @returns {string} The SVG document.
 * @throws {RangeError} If the text is longer than version 6 holds.
 */
export function qrSvg(text) {
  const modules = encodeQr(text);
  const side = modules.length + 2 * QUIET_ZONE;
  let path = '';
  modules.forEach((row, y) => row.forEach((dark, x) => {
    if (dark) path += `M${x + QUIET_ZONE} ${y + QUIET_ZONE}h1v1h-1z`;
  }));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${side} ${side}" shape-rendering="crispEdges">`
    + `<rect width="${side}" height="${side}" fill="#fff"/><path d="${path}" fill="#000"/></svg>`;
}

/**
 * @param {number} version - 1 to 6.
 * @returns {number} Codewords the symbol holds, data and error correction together.
 */
function totalCodewords(version) {
  let modules = (16 * version + 128) * version + 64;
  if (version >= 2) modules -= 25; // the single alignment pattern and its overlap with timing
  return Math.floor(modules / 8);
}

/**
 * @param {number} version - 1 to 6.
 * @returns {number} Data codewords at level M.
 */
function dataCapacity(version) {
  const { ecPerBlock, blocks } = LEVEL_M[version];
  return totalCodewords(version) - ecPerBlock * blocks;
}

/**
 * @param {number} length - Bytes to carry.
 * @returns {number} The smallest version that holds them.
 * @throws {RangeError} If none does.
 */
function smallestVersion(length) {
  for (let version = 1; version <= 6; version++) {
    // 4 bits of mode and 8 of length come before the bytes.
    if (12 + 8 * length <= 8 * dataCapacity(version)) return version;
  }
  throw new RangeError(`text too long for a QR code: ${length} bytes`);
}

/**
 * @param {number[]} bytes - The text.
 * @param {number} version - The chosen version.
 * @returns {number[]} The data codewords, padded to the capacity.
 */
function dataCodewords(bytes, version) {
  const capacityBits = 8 * dataCapacity(version);
  const bits = [];
  const push = (value, length) => {
    for (let i = length - 1; i >= 0; i--) bits.push((value >>> i) & 1);
  };
  push(BYTE_MODE, 4);
  push(bytes.length, 8);
  for (const byte of bytes) push(byte, 8);
  push(0, Math.min(4, capacityBits - bits.length));
  push(0, (8 - (bits.length % 8)) % 8);

  const codewords = [];
  for (let i = 0; i < bits.length; i += 8) codewords.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  for (let i = 0; codewords.length < capacityBits / 8; i++) codewords.push(PAD_BYTES[i % 2]);
  return codewords;
}

/**
 * Splits the data in blocks, appends each block's Reed-Solomon codewords and
 * interleaves them as the symbol expects.
 *
 * @param {number[]} data - The data codewords.
 * @param {number} version - The chosen version.
 * @returns {number[]} Every codeword in placement order.
 */
function addErrorCorrection(data, version) {
  const { ecPerBlock, blocks } = LEVEL_M[version];
  const shortLength = Math.floor(data.length / blocks);
  const shortBlocks = blocks - (data.length % blocks);
  const generator = generatorPolynomial(ecPerBlock);
  const dataBlocks = [];
  let start = 0;
  for (let i = 0; i < blocks; i++) {
    const length = shortLength + (i < shortBlocks ? 0 : 1);
    dataBlocks.push(data.slice(start, start + length));
    start += length;
  }
  const ecBlocks = dataBlocks.map((block) => remainder(block, generator));
  return [...interleave(dataBlocks), ...interleave(ecBlocks)];
}

/**
 * @param {number[][]} blocks - Blocks of codewords, possibly of two lengths.
 * @returns {number[]} The first codeword of each block, then the second, and so on.
 */
function interleave(blocks) {
  const result = [];
  const longest = Math.max(...blocks.map((block) => block.length));
  for (let i = 0; i < longest; i++) {
    for (const block of blocks) if (i < block.length) result.push(block[i]);
  }
  return result;
}

/**
 * Multiplies in GF(256) with the QR code polynomial x^8 + x^4 + x^3 + x^2 + 1.
 *
 * @param {number} a - A field element.
 * @param {number} b - Another one.
 * @returns {number} Their product.
 */
function gfMultiply(a, b) {
  let product = 0;
  for (let i = 7; i >= 0; i--) {
    product = (product << 1) ^ ((product >>> 7) * 0x11d);
    product ^= ((b >>> i) & 1) * a;
  }
  return product;
}

/**
 * @param {number} degree - Number of error correction codewords.
 * @returns {number[]} Coefficients of (x - a^0)(x - a^1)...(x - a^(degree-1)),
 *   highest first, leading 1 left out.
 */
function generatorPolynomial(degree) {
  const coefficients = new Array(degree).fill(0);
  coefficients[degree - 1] = 1;
  let root = 1;
  for (let i = 0; i < degree; i++) {
    for (let j = 0; j < degree; j++) {
      coefficients[j] = gfMultiply(coefficients[j], root);
      if (j + 1 < degree) coefficients[j] ^= coefficients[j + 1];
    }
    root = gfMultiply(root, 0x02);
  }
  return coefficients;
}

/**
 * @param {number[]} data - A block of data codewords.
 * @param {number[]} generator - From `generatorPolynomial`.
 * @returns {number[]} The block's error correction codewords.
 */
function remainder(data, generator) {
  const result = new Array(generator.length).fill(0);
  for (const codeword of data) {
    const factor = codeword ^ result.shift();
    result.push(0);
    generator.forEach((coefficient, i) => {
      result[i] ^= gfMultiply(coefficient, factor);
    });
  }
  return result;
}

/**
 * A symbol under construction: its modules and which of them are fixed patterns.
 *
 * @typedef {Object} Symbol
 * @property {boolean[][]} modules
 * @property {boolean[][]} reserved - Finder, timing, alignment and format modules.
 */

/**
 * Draws the fixed patterns of a version, with the format area reserved.
 *
 * @param {number} version - 1 to 6.
 * @returns {Symbol} The symbol, data area still empty.
 */
function createSymbol(version) {
  const size = 17 + 4 * version;
  const modules = Array.from({ length: size }, () => new Array(size).fill(false));
  const reserved = Array.from({ length: size }, () => new Array(size).fill(false));
  const set = (x, y, dark) => {
    modules[y][x] = dark;
    reserved[y][x] = true;
  };

  for (let i = 0; i < size; i++) {
    set(6, i, i % 2 === 0);
    set(i, 6, i % 2 === 0);
  }
  for (const [centerX, centerY] of [[3, 3], [size - 4, 3], [3, size - 4]]) {
    for (let dy = -4; dy <= 4; dy++) {
      for (let dx = -4; dx <= 4; dx++) {
        const x = centerX + dx;
        const y = centerY + dy;
        const ring = Math.max(Math.abs(dx), Math.abs(dy));
        if (x >= 0 && x < size && y >= 0 && y < size) set(x, y, ring !== 2 && ring !== 4);
      }
    }
  }
  if (version >= 2) {
    const center = size - 7;
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) set(center + dx, center + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    }
  }
  drawFormat({ modules, reserved }, 0);
  return { modules, reserved };
}

/**
 * Writes both copies of the format information (level M and the mask), and
 * the dark module that always sits next to the lower one.
 *
 * @param {Symbol} symbol - Where to write.
 * @param {number} mask - 0 to 7.
 */
function drawFormat({ modules, reserved }, mask) {
  const size = modules.length;
  const data = (LEVEL_M_BITS << 3) | mask;
  let rest = data;
  for (let i = 0; i < 10; i++) rest = (rest << 1) ^ ((rest >>> 9) * 0x537);
  const bits = ((data << 10) | rest) ^ 0x5412;
  const bit = (i) => ((bits >>> i) & 1) === 1;
  const set = (x, y, dark) => {
    modules[y][x] = dark;
    reserved[y][x] = true;
  };

  for (let i = 0; i <= 5; i++) set(8, i, bit(i));
  set(8, 7, bit(6));
  set(8, 8, bit(7));
  set(7, 8, bit(8));
  for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
  for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(i));
  for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(i));
  set(8, size - 8, true);
}

/**
 * Lays the codewords in the data area, two columns at a time, zigzagging up
 * and down from the lower right corner.
 *
 * @param {Symbol} symbol - Where to lay them.
 * @param {number[]} codewords - Every codeword in placement order.
 */
function placeData({ modules, reserved }, codewords) {
  const size = modules.length;
  let index = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5; // the vertical timing column is skipped
    const upward = ((right + 1) & 2) === 0;
    for (let step = 0; step < size; step++) {
      const y = upward ? size - 1 - step : step;
      for (let x = right; x > right - 2; x--) {
        if (reserved[y][x]) continue;
        const codeword = codewords[index >>> 3];
        modules[y][x] = codeword !== undefined && ((codeword >>> (7 - (index & 7))) & 1) === 1;
        index++;
      }
    }
  }
}

/**
 * @param {Symbol} symbol - Symbol with the data laid.
 * @param {number} mask - 0 to 7.
 * @returns {boolean[][]} A copy with the mask applied to the data area and its format written.
 */
function withMask(symbol, mask) {
  const copy = {
    modules: symbol.modules.map((row, y) => row.map((dark, x) => (symbol.reserved[y][x] ? dark : dark !== MASKS[mask](x, y)))),
    reserved: symbol.reserved.map((row) => [...row]),
  };
  drawFormat(copy, mask);
  return copy.modules;
}

/**
 * Scores how hard a symbol is to read, as the standard does to pick the mask.
 *
 * @param {boolean[][]} modules - A complete symbol.
 * @returns {number} The penalty; lower is better.
 */
function penalty(modules) {
  const size = modules.length;
  const columns = modules.map((_, x) => modules.map((row) => row[x]));
  const finderLike = /10111010000|00001011101/g;
  let score = 0;
  for (const line of [...modules, ...columns]) {
    let run = 1;
    for (let i = 1; i <= size; i++) {
      if (i < size && line[i] === line[i - 1]) {
        run++;
        continue;
      }
      if (run >= 5) score += run - 2;
      run = 1;
    }
    score += 40 * (line.map(Number).join('').match(finderLike)?.length ?? 0);
  }
  for (let y = 0; y < size - 1; y++) {
    for (let x = 0; x < size - 1; x++) {
      const dark = modules[y][x];
      if (dark === modules[y][x + 1] && dark === modules[y + 1][x] && dark === modules[y + 1][x + 1]) score += 3;
    }
  }
  const darkCount = modules.flat().filter(Boolean).length;
  const total = size * size;
  score += 10 * (Math.ceil(Math.abs(darkCount * 20 - total * 10) / total) - 1);
  return score;
}
