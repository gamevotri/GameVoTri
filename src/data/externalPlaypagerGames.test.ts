import test from 'node:test';
import assert from 'node:assert/strict';
import {GAMES} from './games';
import {PLAYPAGER_EMBED_GAMES} from './externalPlaypagerGames';
import {isTournamentEligibleGame} from '../utils/tournament';

const EXPECTED_URLS = [
  'https://playpager.com/embed/chess/index.html',
  'https://playpager.com/embed/sudoku/index.html',
  'https://playpager.com/embed/solitaire/index.html',
  'https://playpager.com/embed/cubes/index.html',
  'https://playpager.com/embed/wordpuzzle/index.html',
  'https://playpager.com/embed/checkers/index.html',
  'https://playpager.com/embed/reversi/index.html',
];

test('all 7 Playpager games exist in catalog with expected embed URLs', () => {
  assert.equal(PLAYPAGER_EMBED_GAMES.length, 7);
  for (const url of EXPECTED_URLS) {
    const found = GAMES.find((g) => g.externalUrl === url);
    assert.ok(found, `Missing catalog entry for ${url}`);
  }
});

test('catalog game IDs remain unique after adding Playpager games', () => {
  const ids = GAMES.map((g) => g.id);
  const uniqueIds = new Set(ids);
  assert.equal(uniqueIds.size, ids.length);
});

test('2P Playpager board games set supports2P while staying out of local tournament pool', () => {
  const twoPlayerIds = new Set(['ext-pp-chess', 'ext-pp-checkers', 'ext-pp-reversi']);
  for (const g of PLAYPAGER_EMBED_GAMES) {
    const inCatalog = GAMES.find((item) => item.id === g.id);
    assert.ok(inCatalog);
    assert.equal(Boolean(inCatalog.supports2P), twoPlayerIds.has(g.id));
    assert.equal(isTournamentEligibleGame(inCatalog), false);
  }
});
