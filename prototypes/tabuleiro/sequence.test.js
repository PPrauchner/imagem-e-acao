import assert from 'node:assert/strict';
import { test } from 'node:test';
import { planSequence, readMoment } from './sequence.js';

const SPECIALS = { 13: 'advance-2', 18: 'go-back-2', 15: 'all-play' };
const plan = (changes) => planSequence({ kind: 'movement', number: 5, from: 8, size: 30, specials: SPECIALS, ...changes });
const typesOf = ({ steps }) => steps.map(({ type }) => type);

test('o dado rola, os Personagens andam, a Casa especial age e só então vem o anúncio', () => {
  const sequence = plan();
  assert.deepEqual(typesOf(sequence), ['roll', 'result', 'walk', 'effect', 'walk', 'announce']);
  assert.equal(readMoment(sequence, Infinity).space, 15);
});

test('a Casa aonde o efeito leva não abre outro efeito', () => {
  assert.equal(typesOf(plan()).filter((type) => type === 'effect').length, 1);
});

test('"volte 2" anda para trás e "todos jogam" não anda', () => {
  assert.equal(readMoment(plan({ from: 13 }), Infinity).space, 16);
  assert.deepEqual(typesOf(plan({ from: 10 })), ['roll', 'result', 'walk', 'effect', 'announce']);
});

test('com o Dado físico, começa com os Personagens andando', () => {
  assert.equal(typesOf(plan({ isPhysical: true }))[0], 'walk');
});

test('o Dado de categoria não move ninguém', () => {
  const sequence = plan({ kind: 'category' });
  assert.deepEqual(typesOf(sequence), ['roll', 'result', 'announce']);
  assert.equal(readMoment(sequence, Infinity).space, 8);
});

test('quem passa da chegada para nela', () => {
  assert.equal(readMoment(plan({ from: 28 }), Infinity).space, 30);
});

test('dura cerca de 5 segundos até o anúncio, e menos no modo simples', () => {
  const longest = plan({ from: 12, number: 6 });
  assert.ok(longest.announceAt > 4 && longest.announceAt < 5.6, `${longest.announceAt}`);
  assert.ok(plan({ isSimple: true }).announceAt < plan().announceAt);
});

test('no meio da caminhada, o Peão está entre duas Casas e a rolagem já acabou', () => {
  const sequence = plan();
  const walk = sequence.steps.find(({ type }) => type === 'walk');
  const { type, space } = readMoment(sequence, (walk.start + walk.end) / 2);
  assert.equal(type, 'walk');
  assert.equal(space, 10.5);
});
