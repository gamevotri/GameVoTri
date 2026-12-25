import assert from 'node:assert/strict';
import test from 'node:test';
import {GAMES} from './games';

test('every game in catalog has at least 5 unique tags', () => {
  assert.ok(GAMES.length > 0, 'Catalog should not be empty');
  for (const game of GAMES) {
    assert.ok(Array.isArray(game.tags), `${game.id} must have a tags array`);
    assert.ok(
      game.tags.length >= 5,
      `${game.id} (${game.title}) has only ${game.tags.length} tags, expected >= 5`,
    );
    const unique = new Set(game.tags.map((t) => t.toLowerCase()));
    assert.equal(unique.size, game.tags.length, `${game.id} has duplicate tags`);
  }
});

test('domain-specific tags are assigned accurately across catalog', () => {
  const byId = new Map(GAMES.map((g) => [g.id, g]));

  const pigBath = byId.get('vn-02-xit-rua-heo-bun');
  assert.ok(pigBath?.tags?.includes('Heo'));
  assert.ok(pigBath?.tags?.includes('Vệ sinh'));
  assert.ok(pigBath?.tags?.includes('ASMR'));
  assert.ok(pigBath?.tags?.includes('3D'));

  const duckRace = byId.get('vn-51-vit-dua-toc-do');
  assert.ok(duckRace?.tags?.includes('Vịt'));

  const fireWater = byId.get('ext-y8-fireboy-and-watergirl-online');
  assert.ok(fireWater?.tags?.includes('Lửa và nước'));

  const m002 = byId.get('m-002');
  assert.ok(m002?.tags);
  assert.ok(m002.tags.includes('Một người chơi'));
  assert.ok(m002.tags.includes('Máy tính'));

  const hasBlockGame = GAMES.some((g) => g.tags?.includes('Khối vuông'));
  assert.equal(hasBlockGame, true);
});
