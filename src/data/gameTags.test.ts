import assert from 'node:assert/strict';
import test from 'node:test';
import {GAMES} from './games';
import {CANONICAL_GAME_TAG_SET, GAME_TAG_SUGGESTIONS} from './gameTags';

test('every tag suggestion comes strictly from danh_sach_tag_game_vo_tri_tieng_viet.csv', () => {
  assert.ok(GAME_TAG_SUGGESTIONS.length > 0);
  for (const tag of GAME_TAG_SUGGESTIONS) {
    assert.ok(
      CANONICAL_GAME_TAG_SET.has(tag),
      `Tag suggestion "${tag}" is not in danh_sach_tag_game_vo_tri_tieng_viet.csv`,
    );
  }
});

test('every game in catalog has at least 5 unique tags drawn strictly from the CSV catalog', () => {
  assert.ok(GAMES.length > 0, 'Catalog should not be empty');
  for (const game of GAMES) {
    assert.ok(Array.isArray(game.tags), `${game.id} must have a tags array`);
    assert.ok(
      game.tags.length >= 5,
      `${game.id} (${game.title}) has only ${game.tags.length} tags, expected >= 5`,
    );
    const unique = new Set(game.tags.map((t) => t.toLowerCase()));
    assert.equal(unique.size, game.tags.length, `${game.id} has duplicate tags`);
    for (const tag of game.tags) {
      assert.ok(
        CANONICAL_GAME_TAG_SET.has(tag),
        `${game.id} (${game.title}) has non-CSV tag "${tag}"`,
      );
    }
  }
});

test('domain-specific canonical Vietnamese tags are assigned accurately across catalog', () => {
  const byId = new Map(GAMES.map((g) => [g.id, g]));

  const pigBath = byId.get('vn-02-xit-rua-heo-bun');
  assert.ok(pigBath?.tags?.includes('Heo'));
  assert.ok(pigBath?.tags?.includes('Trò chơi vệ sinh'));
  assert.ok(pigBath?.tags?.includes('Âm thanh ASMR'));
  assert.ok(pigBath?.tags?.includes('Đồ họa 3D'));

  const duckRace = byId.get('vn-51-vit-dua-toc-do');
  assert.ok(duckRace?.tags?.includes('Vịt'));

  const fireWater = byId.get('ext-y8-fireboy-and-watergirl-online');
  assert.ok(fireWater?.tags?.includes('Fireboy và Watergirl'));

  const m002 = byId.get('m-002');
  assert.ok(m002?.tags);
  assert.ok(m002.tags.includes('Chế độ một người'));
  assert.ok(m002.tags.includes('Chơi trên máy tính'));

  const hasBlockGame = GAMES.some((g) => g.tags?.includes('Khối vuông'));
  assert.equal(hasBlockGame, true);
});
