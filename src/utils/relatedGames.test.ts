import test from 'node:test';
import assert from 'node:assert/strict';
import {GAMES} from '../data/games';
import {getRelatedGames} from './relatedGames';

test('getRelatedGames returns same-category games excluding the active game', () => {
  const pig = GAMES.find((g) => g.id === 'vn-02-xit-rua-heo-bun');
  assert.ok(pig);
  const related = getRelatedGames(pig, GAMES, {limit: 8});
  assert.equal(related.length, 8);
  assert.equal(related.some((g) => g.id === pig.id), false);
  // Top matches should prioritize ASMR & 3D stress games
  assert.equal(related[0].category, pig.category);
  assert.ok(related.some((g) => g.duration.includes('3D')));
});

test('getRelatedGames prioritizes same classroomGroup for classroom tools', () => {
  const duck = GAMES.find((g) => g.id === 'cls-duck-race');
  assert.ok(duck);
  const related = getRelatedGames(duck, GAMES, {limit: 4});
  assert.equal(related.length, 4);
  assert.ok(related.every((g) => g.category === 'lop-hoc'));
  assert.ok(related.some((g) => g.classroomGroup === duck.classroomGroup));
});

test('getRelatedGames produces varied selections per game instead of identical first N items', () => {
  const a = GAMES.find((g) => g.id === 'vn-02-xit-rua-heo-bun');
  const b = GAMES.find((g) => g.id === 'vn-05-fidget-spinner-neon');
  assert.ok(a && b);
  const ra = getRelatedGames(a, GAMES, {limit: 6}).map((g) => g.id).join(',');
  const rb = getRelatedGames(b, GAMES, {limit: 6}).map((g) => g.id).join(',');
  assert.notEqual(ra, rb);
});
