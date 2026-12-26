import type {GameProgress} from '../lib/storage';
import {UI_SETTINGS_STORAGE_KEY} from './uiSettings';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export const APP_STORAGE_KEYS = {
  progress: 'game_vo_tri_progress_v1',
  uiSettings: UI_SETTINGS_STORAGE_KEY,
  blindBox: 'game-vo-tri-blindbox-v1',
  classroomRoster: 'gamevotri_classroom_roster_v1',
  classroomFlashcards: 'gamevotri_edu_flashcards_v1',
  classroomWordSearch: 'gamevotri_edu_wordsearch_v1',
  classroomMatching: 'gamevotri_edu_matching_v1',
  classroomScramble: 'gamevotri_edu_scramble_v1',
  classroomScoreboard: 'gamevotri_edu_scoreboard_v1',
  tournament: 'gamevotri_tournament_v1',
  embedFrame: 'game-vo-tri-embed-frame-v1',
  rubikBest: 'rubik_best_ms',
  lunchWheel: 'gv_vn88_lunch',
} as const;

export const CLASSROOM_STORAGE_KEYS: readonly string[] = [
  APP_STORAGE_KEYS.classroomRoster,
  APP_STORAGE_KEYS.classroomFlashcards,
  APP_STORAGE_KEYS.classroomWordSearch,
  APP_STORAGE_KEYS.classroomMatching,
  APP_STORAGE_KEYS.classroomScramble,
  APP_STORAGE_KEYS.classroomScoreboard,
];

export const ALL_APP_STORAGE_KEYS: readonly string[] = Object.values(APP_STORAGE_KEYS);
const ALLOWED_BACKUP_KEY_SET = new Set<string>(ALL_APP_STORAGE_KEYS);

export type ProgressSectionKey =
  | 'highScores'
  | 'playCounts'
  | 'favorites'
  | 'likedGames'
  | 'wheelPresets';

export type DataBucketKey =
  | 'blindBox'
  | 'classroom'
  | 'tournament'
  | 'embedFrame'
  | 'miscGames'
  | 'all';

export interface SavedDataSummary {
  highScoresCount: number;
  playGamesCount: number;
  totalPlaysCount: number;
  favoritesCount: number;
  likedCount: number;
  wheelPresetsCount: number;
  blindBoxOpened: number;
  blindBoxUnique: number;
  classroomRosterCount: number;
  hasCustomRoster: boolean;
  classroomToolsSavedCount: number;
  hasTournament: boolean;
  embedFramesCount: number;
  miscItemsCount: number;
  totalBytes: number;
}

export interface AppBackupPayload {
  version: 1;
  app: 'Game Vô Tri';
  exportedAt: string;
  entries: Record<string, string>;
}

function getBrowserStorage(): StorageLike | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function formatByteSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function measureStorageBytes(storage: StorageLike | null, keys: readonly string[]): number {
  if (!storage) return 0;
  let total = 0;
  for (const key of keys) {
    try {
      const value = storage.getItem(key);
      if (value !== null) {
        total += (key.length + value.length) * 2;
      }
    } catch {
      // Ignore storage access errors
    }
  }
  return total;
}

function safeParseJson<T>(raw: string | null): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function getSavedDataSummary(
  progress: GameProgress,
  storage: StorageLike | null = getBrowserStorage(),
): SavedDataSummary {
  const highScoresCount = Object.values(progress.highScores).filter((v) => v > 0).length;
  const playEntries = Object.values(progress.playCounts).filter((v) => v > 0);
  const playGamesCount = playEntries.length;
  const totalPlaysCount = playEntries.reduce((sum, v) => sum + v, 0);
  const favoritesCount = progress.favorites.length;
  const likedCount = progress.likedGames.length;
  const wheelPresetsCount = progress.wheelPresets
    ? Object.keys(progress.wheelPresets).length
    : 0;

  let blindBoxOpened = 0;
  let blindBoxUnique = 0;
  let classroomRosterCount = 0;
  let hasCustomRoster = false;
  let classroomToolsSavedCount = 0;
  let hasTournament = false;
  let embedFramesCount = 0;
  let miscItemsCount = 0;

  if (storage) {
    const blindRaw = safeParseJson<{counts?: Record<string, number>; totalOpened?: number}>(
      storage.getItem(APP_STORAGE_KEYS.blindBox),
    );
    if (blindRaw) {
      blindBoxOpened = typeof blindRaw.totalOpened === 'number' ? blindRaw.totalOpened : 0;
      blindBoxUnique =
        blindRaw.counts && typeof blindRaw.counts === 'object'
          ? Object.values(blindRaw.counts).filter((n) => n > 0).length
          : 0;
    }

    const rosterRaw = storage.getItem(APP_STORAGE_KEYS.classroomRoster);
    if (rosterRaw && rosterRaw.trim()) {
      hasCustomRoster = true;
      classroomRosterCount = rosterRaw
        .split(/\r?\n|,/)
        .map((s) => s.trim())
        .filter(Boolean).length;
    }

    const eduToolKeys = [
      APP_STORAGE_KEYS.classroomFlashcards,
      APP_STORAGE_KEYS.classroomWordSearch,
      APP_STORAGE_KEYS.classroomMatching,
      APP_STORAGE_KEYS.classroomScramble,
      APP_STORAGE_KEYS.classroomScoreboard,
    ];
    for (const key of eduToolKeys) {
      if (storage.getItem(key) !== null) {
        classroomToolsSavedCount += 1;
      }
    }

    hasTournament = storage.getItem(APP_STORAGE_KEYS.tournament) !== null;

    const embedRaw = safeParseJson<Record<string, unknown>>(
      storage.getItem(APP_STORAGE_KEYS.embedFrame),
    );
    if (embedRaw && typeof embedRaw === 'object') {
      embedFramesCount = Object.keys(embedRaw).length;
    }

    if (storage.getItem(APP_STORAGE_KEYS.rubikBest) !== null) miscItemsCount += 1;
    if (storage.getItem(APP_STORAGE_KEYS.lunchWheel) !== null) miscItemsCount += 1;
  }

  return {
    highScoresCount,
    playGamesCount,
    totalPlaysCount,
    favoritesCount,
    likedCount,
    wheelPresetsCount,
    blindBoxOpened,
    blindBoxUnique,
    classroomRosterCount,
    hasCustomRoster,
    classroomToolsSavedCount,
    hasTournament,
    embedFramesCount,
    miscItemsCount,
    totalBytes: measureStorageBytes(storage, ALL_APP_STORAGE_KEYS),
  };
}

export function clearProgressSection(
  progress: GameProgress,
  section: ProgressSectionKey,
): GameProgress {
  if (section === 'highScores') {
    return {...progress, highScores: {}};
  }
  if (section === 'playCounts') {
    return {...progress, playCounts: {}};
  }
  if (section === 'favorites') {
    return {...progress, favorites: []};
  }
  if (section === 'likedGames') {
    return {...progress, likedGames: []};
  }
  return {...progress, wheelPresets: undefined};
}

export function removeHighScoreForGame(progress: GameProgress, gameId: string): GameProgress {
  if (!(gameId in progress.highScores)) return progress;
  const nextScores = {...progress.highScores};
  delete nextScores[gameId];
  return {...progress, highScores: nextScores};
}

export function removeFavoriteForGame(progress: GameProgress, gameId: string): GameProgress {
  if (!progress.favorites.includes(gameId)) return progress;
  return {
    ...progress,
    favorites: progress.favorites.filter((id) => id !== gameId),
  };
}

export function clearDataBucket(
  bucket: DataBucketKey,
  storage: StorageLike | null = getBrowserStorage(),
): void {
  if (!storage) return;
  const removeKeys = (keys: readonly string[]) => {
    for (const key of keys) {
      try {
        storage.removeItem(key);
      } catch {
        // Ignore
      }
    }
  };

  if (bucket === 'blindBox') {
    removeKeys([APP_STORAGE_KEYS.blindBox]);
    return;
  }
  if (bucket === 'classroom') {
    removeKeys(CLASSROOM_STORAGE_KEYS);
    return;
  }
  if (bucket === 'tournament') {
    removeKeys([APP_STORAGE_KEYS.tournament]);
    return;
  }
  if (bucket === 'embedFrame') {
    removeKeys([APP_STORAGE_KEYS.embedFrame]);
    return;
  }
  if (bucket === 'miscGames') {
    removeKeys([APP_STORAGE_KEYS.rubikBest, APP_STORAGE_KEYS.lunchWheel]);
    return;
  }
  removeKeys(ALL_APP_STORAGE_KEYS);
}

export function exportAppBackup(
  storage: StorageLike | null = getBrowserStorage(),
  now: Date = new Date(),
): AppBackupPayload {
  const entries: Record<string, string> = {};
  if (storage) {
    for (const key of ALL_APP_STORAGE_KEYS) {
      try {
        const val = storage.getItem(key);
        if (val !== null) {
          entries[key] = val;
        }
      } catch {
        // Ignore
      }
    }
  }
  return {
    version: 1,
    app: 'Game Vô Tri',
    exportedAt: now.toISOString(),
    entries,
  };
}

export function parseAndValidateBackup(
  rawText: string,
): {ok: true; payload: AppBackupPayload} | {ok: false; error: string} {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return {ok: false, error: 'Tệp không phải định dạng JSON hợp lệ.'};
  }
  if (!parsed || typeof parsed !== 'object') {
    return {ok: false, error: 'Cấu trúc tệp sao lưu không hợp lệ.'};
  }
  const obj = parsed as Partial<AppBackupPayload>;
  if (obj.version !== 1 || !obj.entries || typeof obj.entries !== 'object' || Array.isArray(obj.entries)) {
    return {ok: false, error: 'Tệp sao lưu không đúng phiên bản của Game Vô Tri.'};
  }

  const sanitizedEntries: Record<string, string> = {};
  for (const [key, value] of Object.entries(obj.entries)) {
    if (!ALLOWED_BACKUP_KEY_SET.has(key)) continue;
    if (typeof value !== 'string') continue;
    sanitizedEntries[key] = value;
  }

  if (Object.keys(sanitizedEntries).length === 0) {
    return {ok: false, error: 'Tệp sao lưu không chứa mục dữ liệu hợp lệ nào.'};
  }

  return {
    ok: true,
    payload: {
      version: 1,
      app: 'Game Vô Tri',
      exportedAt: typeof obj.exportedAt === 'string' ? obj.exportedAt : new Date().toISOString(),
      entries: sanitizedEntries,
    },
  };
}

export function importAppBackup(
  payload: AppBackupPayload,
  storage: StorageLike | null = getBrowserStorage(),
): number {
  if (!storage) return 0;
  let restored = 0;
  for (const [key, value] of Object.entries(payload.entries)) {
    if (!ALLOWED_BACKUP_KEY_SET.has(key) || typeof value !== 'string') continue;
    try {
      storage.setItem(key, value);
      restored += 1;
    } catch {
      // Ignore quota errors
    }
  }
  return restored;
}
