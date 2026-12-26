import {
  collection,
  doc,
  documentId,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  startAfter,
  type DocumentData,
  type Query,
  type QueryDocumentSnapshot,
  type QuerySnapshot,
} from 'firebase/firestore';
import type {GameStatEntry, RankingMode} from '../types';
import {
  computeRankingScore,
  isValidGameStatId,
  MAX_STAT_COUNTER,
} from '../utils/gameRanking';
import {db, handleFirestoreError, OperationType} from './firebase';

const COLLECTION_NAME = 'gameStats';
const STATS_CACHE_KEY = 'game_vo_tri_firestore_stats_cache_v1';
const STATS_CACHE_TTL_MS = 10 * 60 * 1000;
const MAX_LIST_PAGE_SIZE = 100;

interface CachedStatsPayload {
  savedAt: number;
  stats: Record<string, GameStatEntry>;
}

function parseStatDoc(id: string, data: Record<string, unknown>): GameStatEntry {
  const plays =
    typeof data.plays === 'number' && Number.isFinite(data.plays)
      ? Math.max(0, Math.floor(data.plays))
      : 0;
  const likes =
    typeof data.likes === 'number' && Number.isFinite(data.likes)
      ? Math.max(0, Math.floor(data.likes))
      : 0;
  return {
    gameId: id,
    plays,
    likes,
    score: computeRankingScore(plays, likes),
  };
}

function readStatsCache(): Record<string, GameStatEntry> | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(STATS_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CachedStatsPayload>;
    if (
      typeof parsed.savedAt !== 'number' ||
      Date.now() - parsed.savedAt > STATS_CACHE_TTL_MS ||
      !parsed.stats ||
      typeof parsed.stats !== 'object'
    ) {
      return null;
    }
    return parsed.stats;
  } catch {
    return null;
  }
}

function writeStatsCache(stats: Record<string, GameStatEntry>): void {
  if (typeof window === 'undefined') return;
  try {
    const payload: CachedStatsPayload = {
      savedAt: Date.now(),
      stats,
    };
    window.sessionStorage.setItem(STATS_CACHE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors
  }
}

export function mergeStatsIntoCache(entries: Record<string, GameStatEntry>): void {
  const existing = readStatsCache();
  if (!existing) return;
  writeStatsCache({...existing, ...entries});
}

export async function fetchTopGameStats(
  mode: RankingMode = 'score',
  maxItems = 50,
): Promise<Record<string, GameStatEntry>> {
  const boundedLimit = Math.max(1, Math.min(MAX_LIST_PAGE_SIZE, Math.floor(maxItems)));
  const field = mode === 'plays' ? 'plays' : mode === 'likes' ? 'likes' : 'score';
  try {
    const q = query(
      collection(db, COLLECTION_NAME),
      orderBy(field, 'desc'),
      limit(boundedLimit),
    );
    const snapshot = await getDocs(q);
    const result: Record<string, GameStatEntry> = {};
    snapshot.forEach((docSnap) => {
      result[docSnap.id] = parseStatDoc(docSnap.id, docSnap.data() as Record<string, unknown>);
    });
    mergeStatsIntoCache(result);
    return result;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, COLLECTION_NAME);
  }
}

export async function fetchSingleGameStat(gameId: string): Promise<GameStatEntry | null> {
  if (!isValidGameStatId(gameId)) return null;
  const path = `${COLLECTION_NAME}/${gameId}`;
  try {
    const snap = await getDoc(doc(db, COLLECTION_NAME, gameId));
    if (!snap.exists()) return null;
    const entry = parseStatDoc(snap.id, snap.data() as Record<string, unknown>);
    mergeStatsIntoCache({[entry.gameId]: entry});
    return entry;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchAllGameStatsPaginated(options?: {
  forceRefresh?: boolean;
  onProgress?: (loadedCount: number) => void;
}): Promise<Record<string, GameStatEntry>> {
  if (!options?.forceRefresh) {
    const cached = readStatsCache();
    if (cached && Object.keys(cached).length > 0) {
      return cached;
    }
  }

  const allStats: Record<string, GameStatEntry> = {};
  let lastDoc: QueryDocumentSnapshot | null = null;
  let maxPages = 25;

  try {
    while (maxPages-- > 0) {
      const q: Query<DocumentData> = lastDoc
        ? query(
            collection(db, COLLECTION_NAME),
            orderBy(documentId()),
            startAfter(lastDoc),
            limit(MAX_LIST_PAGE_SIZE),
          )
        : query(
            collection(db, COLLECTION_NAME),
            orderBy(documentId()),
            limit(MAX_LIST_PAGE_SIZE),
          );

      const snapshot: QuerySnapshot<DocumentData> = await getDocs(q);
      if (snapshot.empty) break;

      snapshot.forEach((docSnap: QueryDocumentSnapshot<DocumentData>) => {
        allStats[docSnap.id] = parseStatDoc(
          docSnap.id,
          docSnap.data() as Record<string, unknown>,
        );
      });

      options?.onProgress?.(Object.keys(allStats).length);
      lastDoc = snapshot.docs[snapshot.docs.length - 1];
      if (snapshot.size < MAX_LIST_PAGE_SIZE) break;
    }

    writeStatsCache(allStats);
    return allStats;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, COLLECTION_NAME);
  }
}

export async function recordGlobalPlay(gameId: string): Promise<GameStatEntry | null> {
  if (!isValidGameStatId(gameId)) return null;
  const docRef = doc(db, COLLECTION_NAME, gameId);
  const path = `${COLLECTION_NAME}/${gameId}`;
  try {
    const saved = await runTransaction(db, async (tx) => {
      const snap = await tx.get(docRef);
      if (!snap.exists()) {
        const created: GameStatEntry = {
          gameId,
          plays: 1,
          likes: 0,
          score: computeRankingScore(1, 0),
        };
        tx.set(docRef, {
          ...created,
          updatedAt: serverTimestamp(),
        });
        return created;
      }

      const current = parseStatDoc(gameId, snap.data() as Record<string, unknown>);
      if (current.plays >= MAX_STAT_COUNTER) return current;
      const nextPlays = current.plays + 1;
      const nextScore = computeRankingScore(nextPlays, current.likes);
      tx.update(docRef, {
        plays: nextPlays,
        score: nextScore,
        updatedAt: serverTimestamp(),
      });
      return {
        gameId,
        plays: nextPlays,
        likes: current.likes,
        score: nextScore,
      };
    });
    if (saved) mergeStatsIntoCache({[saved.gameId]: saved});
    return saved;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function toggleGlobalLike(
  gameId: string,
  shouldLike: boolean,
): Promise<GameStatEntry | null> {
  if (!isValidGameStatId(gameId)) return null;
  const docRef = doc(db, COLLECTION_NAME, gameId);
  const path = `${COLLECTION_NAME}/${gameId}`;
  try {
    const saved = await runTransaction(db, async (tx) => {
      const snap = await tx.get(docRef);
      if (!snap.exists()) {
        if (!shouldLike) {
          return {gameId, plays: 0, likes: 0, score: 0};
        }
        const created: GameStatEntry = {
          gameId,
          plays: 0,
          likes: 1,
          score: computeRankingScore(0, 1),
        };
        tx.set(docRef, {
          ...created,
          updatedAt: serverTimestamp(),
        });
        return created;
      }

      const current = parseStatDoc(gameId, snap.data() as Record<string, unknown>);
      const nextLikes = shouldLike
        ? Math.min(MAX_STAT_COUNTER, current.likes + 1)
        : Math.max(0, current.likes - 1);
      if (nextLikes === current.likes) return current;

      const nextScore = computeRankingScore(current.plays, nextLikes);
      tx.update(docRef, {
        likes: nextLikes,
        score: nextScore,
        updatedAt: serverTimestamp(),
      });
      return {
        gameId,
        plays: current.plays,
        likes: nextLikes,
        score: nextScore,
      };
    });
    if (saved) mergeStatsIntoCache({[saved.gameId]: saved});
    return saved;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
