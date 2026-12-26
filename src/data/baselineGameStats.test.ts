import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BASELINE_GAME_STATS,
  BASELINE_MAX_LIKES,
  BASELINE_MAX_PLAYS,
  mergeGameStatsWithBaseline,
} from './baselineGameStats';
import {GAMES} from './games';

test('every game has baseline plays in [1, 3000] and likes in [1, 700]', () => {
  assert.ok(GAMES.length > 0);
  let maxPlays = 0;
  let maxLikes = 0;
  for (const game of GAMES) {
    const stat = BASELINE_GAME_STATS[game.id];
    assert.ok(stat, `Missing baseline stat for ${game.id}`);
    assert.ok(stat.plays >= 1 && stat.plays <= BASELINE_MAX_PLAYS, `${game.id} plays=${stat.plays}`);
    assert.ok(stat.likes >= 1 && stat.likes <= BASELINE_MAX_LIKES, `${game.id} likes=${stat.likes}`);
    if (stat.plays > maxPlays) maxPlays = stat.plays;
    if (stat.likes > maxLikes) maxLikes = stat.likes;
  }
  assert.ok(maxPlays <= 3000);
  assert.ok(maxLikes <= 700);
  assert.ok(maxPlays >= 2200, `Expected top plays near cap, got ${maxPlays}`);
  assert.ok(maxLikes >= 500, `Expected top likes near cap, got ${maxLikes}`);
});

test('external games have higher average baseline plays and likes than internal games', () => {
  const external = GAMES.filter((g) => Boolean(g.externalUrl));
  const internal = GAMES.filter((g) => !g.externalUrl);
  const avg = (list: typeof GAMES, field: 'plays' | 'likes') =>
    list.reduce((sum, g) => sum + BASELINE_GAME_STATS[g.id][field], 0) / list.length;

  assert.ok(avg(external, 'plays') > avg(internal, 'plays') * 1.8);
  assert.ok(avg(external, 'likes') > avg(internal, 'likes') * 1.8);
});

test('mergeGameStatsWithBaseline adds live Firestore and local counts on top of baseline', () => {
  const targetId = GAMES[0].id;
  const base = BASELINE_GAME_STATS[targetId];
  const merged = mergeGameStatsWithBaseline(
    {[targetId]: {gameId: targetId, plays: 5, likes: 2, score: 11}},
    {[targetId]: 8},
  );
  assert.equal(merged[targetId].plays, base.plays + 8);
  assert.equal(merged[targetId].likes, base.likes + 2);
  assert.equal(merged[targetId].score, merged[targetId].plays + merged[targetId].likes * 3);
});
