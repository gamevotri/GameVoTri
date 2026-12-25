import test from 'node:test';
import assert from 'node:assert/strict';
import type {GameMeta} from '../types';
import {
  buildLeaderboardEntries,
  computeRankingScore,
  formatCompactCount,
  isValidGameStatId,
} from './gameRanking';

const sampleGames: GameMeta[] = [
  {
    id: 'game-a',
    title: 'Alpha',
    category: 'vo-tri',
    categoryLabel: 'Vô tri',
    duration: '1m',
    description: '',
    howToPlay: '',
    scoreUnit: 'điểm',
    scoreDirection: 'higher',
    bgTone: '#fff',
  },
  {
    id: 'game-b',
    title: 'Beta',
    category: 'asmr',
    categoryLabel: 'ASMR',
    duration: '1m',
    description: '',
    howToPlay: '',
    scoreUnit: 'điểm',
    scoreDirection: 'higher',
    bgTone: '#fff',
  },
  {
    id: 'game-c',
    title: 'Gamma',
    category: 'phan-xa',
    categoryLabel: 'Phản xạ',
    duration: '1m',
    description: '',
    howToPlay: '',
    scoreUnit: 'điểm',
    scoreDirection: 'higher',
    bgTone: '#fff',
  },
];

test('computeRankingScore weights each like as 3 plays and guards bounds', () => {
  assert.equal(computeRankingScore(10, 4), 22);
  assert.equal(computeRankingScore(-5, -2), 0);
  assert.equal(isValidGameStatId('bam-nut-vo-tri'), true);
  assert.equal(isValidGameStatId('cls_duck_race'), true);
  assert.equal(isValidGameStatId('bad/id'), false);
  assert.equal(isValidGameStatId(''), false);
});

test('buildLeaderboardEntries ranks accurately by score, plays, and likes', () => {
  const stats = {
    'game-a': {gameId: 'game-a', plays: 10, likes: 1, score: 13},
    'game-b': {gameId: 'game-b', plays: 2, likes: 5, score: 17},
    'game-c': {gameId: 'game-c', plays: 0, likes: 0, score: 0},
  };

  assert.deepEqual(
    buildLeaderboardEntries(sampleGames, stats, 'score', 10).map((e) => e.game.id),
    ['game-b', 'game-a'],
  );
  assert.deepEqual(
    buildLeaderboardEntries(sampleGames, stats, 'plays', 10).map((e) => e.game.id),
    ['game-a', 'game-b'],
  );
  assert.deepEqual(
    buildLeaderboardEntries(sampleGames, stats, 'likes', 10).map((e) => e.game.id),
    ['game-b', 'game-a'],
  );
});

test('formatCompactCount formats counts cleanly for Vietnamese UI', () => {
  assert.equal(formatCompactCount(42), '42');
  assert.equal(formatCompactCount(12500), '12.5K');
  assert.equal(formatCompactCount(2000000), '2M');
});
