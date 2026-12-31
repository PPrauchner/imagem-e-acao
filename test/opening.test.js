/** @file `npm start` with a `cartas.md` that cannot be played. */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const PROJECT = fileURLToPath(new URL('..', import.meta.url));

test('an empty Category stops the game from opening and says which one', (t) => {
  const copy = mkdtempSync(join(tmpdir(), 'imagem-e-acao-'));
  t.after(() => rmSync(copy, { recursive: true, force: true }));
  for (const item of ['package.json', 'src', 'public']) {
    cpSync(join(PROJECT, item), join(copy, item), { recursive: true });
  }
  // If the opening is not stopped, the test must not open a real browser.
  writeFileSync(join(copy, 'src/open-browser.js'), 'export function openBrowser() {}\n');
  const cards = readFileSync(join(PROJECT, 'cartas.md'), 'utf8');
  writeFileSync(join(copy, 'cartas.md'), cards.replace(/(## L: Lazer\s+)[^\n]+/, '$1'));

  const opening = spawnSync(process.execPath, ['src/main.js'], {
    cwd: copy,
    encoding: 'utf8',
    timeout: 10_000,
  });
  assert.equal(opening.stderr, 'O jogo não pode abrir. Categoria vazia em cartas.md: Lazer\n');
  assert.equal(opening.stdout, '');
  assert.equal(opening.status, 1);
});
