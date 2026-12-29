import { test } from 'node:test';
import assert from 'node:assert/strict';
import { finalStandings } from '../public/board.js';

test('the final positions list the Equipes from the farthest Peão', () => {
  const teams = [{ id: 't1', name: 'Vermelha', position: 7 }, { id: 't2', name: 'Azul', position: 21 }];
  assert.deepEqual(finalStandings({ teams }), ['1º Equipe Azul — Casa 21', '2º Equipe Vermelha — Casa 7']);
});
