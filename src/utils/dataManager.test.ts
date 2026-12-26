import test from 'node:test';
import assert from 'node:assert/strict';
import type {GameProgress} from '../lib/storage';
import {
  APP_STORAGE_KEYS,
  clearDataBucket,
  clearProgressSection,
  exportAppBackup,
  formatByteSize,
  getSavedDataSummary,
  importAppBackup,
  parseAndValidateBackup,
  removeFavoriteForGame,
  removeHighScoreForGame,
  type StorageLike,
} from './dataManager';

function createMemoryStorage(initial: Record<string, string> = {}): StorageLike {
  const map = new Map<string, string>(Object.entries(initial));
  return {
    getItem: (key) => (map.has(key) ? map.get(key)! : null),
    setItem: (key, value) => {
      map.set(key, value);
    },
    removeItem: (key) => {
      map.delete(key);
    },
  };
}

const SAMPLE_PROGRESS: GameProgress = {
  highScores: {'m-007': 42, 'vn-02-tam-heo': 100},
  playCounts: {'m-007': 3, 'vn-02-tam-heo': 5},
  favorites: ['m-007', 'vn-06-vuot-ve-meo'],
  likedGames: ['m-007'],
  muted: false,
  wheelPresets: {default: ['An', 'Binh']},
};

test('getSavedDataSummary counts progress and external localStorage buckets accurately', () => {
  const storage = createMemoryStorage({
    [APP_STORAGE_KEYS.progress]: JSON.stringify(SAMPLE_PROGRESS),
    [APP_STORAGE_KEYS.blindBox]: JSON.stringify({counts: {a: 2, b: 1}, totalOpened: 5}),
    [APP_STORAGE_KEYS.classroomRoster]: 'An\nBinh\nChi',
    [APP_STORAGE_KEYS.classroomFlashcards]: JSON.stringify([{id: '1'}]),
    [APP_STORAGE_KEYS.tournament]: JSON.stringify({status: 'PLAYING'}),
    [APP_STORAGE_KEYS.embedFrame]: JSON.stringify({'ext-1': {scalePct: 100}}),
    [APP_STORAGE_KEYS.rubikBest]: '12345',
  });

  const summary = getSavedDataSummary(SAMPLE_PROGRESS, storage);
  assert.equal(summary.highScoresCount, 2);
  assert.equal(summary.playGamesCount, 2);
  assert.equal(summary.totalPlaysCount, 8);
  assert.equal(summary.favoritesCount, 2);
  assert.equal(summary.likedCount, 1);
  assert.equal(summary.wheelPresetsCount, 1);
  assert.equal(summary.blindBoxOpened, 5);
  assert.equal(summary.blindBoxUnique, 2);
  assert.equal(summary.hasCustomRoster, true);
  assert.equal(summary.classroomRosterCount, 3);
  assert.equal(summary.classroomToolsSavedCount, 1);
  assert.equal(summary.hasTournament, true);
  assert.equal(summary.embedFramesCount, 1);
  assert.equal(summary.miscItemsCount, 1);
  assert.ok(summary.totalBytes > 0);
});

test('selective progress clearing and item removal only affect target section', () => {
  const withoutScores = clearProgressSection(SAMPLE_PROGRESS, 'highScores');
  assert.deepEqual(withoutScores.highScores, {});
  assert.deepEqual(withoutScores.favorites, SAMPLE_PROGRESS.favorites);

  const withoutOneScore = removeHighScoreForGame(SAMPLE_PROGRESS, 'm-007');
  assert.deepEqual(withoutOneScore.highScores, {'vn-02-tam-heo': 100});

  const withoutOneFav = removeFavoriteForGame(SAMPLE_PROGRESS, 'm-007');
  assert.deepEqual(withoutOneFav.favorites, ['vn-06-vuot-ve-meo']);
});

test('backup export, validation, import, and bucket clearing handle whitelisted keys safely', () => {
  const sourceStorage = createMemoryStorage({
    [APP_STORAGE_KEYS.progress]: JSON.stringify(SAMPLE_PROGRESS),
    [APP_STORAGE_KEYS.uiSettings]: JSON.stringify({theme: 'dark'}),
    unrelated_secret: 'should-never-export',
  });

  const payload = exportAppBackup(sourceStorage, new Date('2026-12-25T00:00:00.000Z'));
  assert.equal(payload.version, 1);
  assert.ok(APP_STORAGE_KEYS.progress in payload.entries);
  assert.ok(!('unrelated_secret' in payload.entries));

  const tamperedJson = JSON.stringify({
    ...payload,
    entries: {
      ...payload.entries,
      malicious_key: 'bad',
    },
  });
  const validated = parseAndValidateBackup(tamperedJson);
  assert.equal(validated.ok, true);
  if (validated.ok) {
    assert.ok(!('malicious_key' in validated.payload.entries));
    const targetStorage = createMemoryStorage();
    const restoredCount = importAppBackup(validated.payload, targetStorage);
    assert.equal(restoredCount, 2);
    assert.equal(targetStorage.getItem(APP_STORAGE_KEYS.uiSettings), JSON.stringify({theme: 'dark'}));

    clearDataBucket('all', targetStorage);
    assert.equal(targetStorage.getItem(APP_STORAGE_KEYS.progress), null);
    assert.equal(targetStorage.getItem(APP_STORAGE_KEYS.uiSettings), null);
  }

  assert.equal(parseAndValidateBackup('not-json').ok, false);
  assert.equal(parseAndValidateBackup(JSON.stringify({version: 99, entries: {}})).ok, false);
  assert.equal(formatByteSize(0), '0 B');
  assert.equal(formatByteSize(1536), '1.5 KB');
});
