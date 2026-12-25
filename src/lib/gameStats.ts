import {
  collection,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
} from 'firebase/firestore';
import type {GameStatEntry, RankingMode} from '../types';
import {
  computeRankingScore,
  isValidGameStatId,
  MAX_STAT_COUNTER,
} from '../utils/gameRanking';
import {db, handleFirestoreError, OperationType} from './firebase';

const COLLECTION_NAME = 'gameStats';

function parseStatDoc(id: string, data: Record<string, unknown>): GameStatEntry {
  const plays = typeof data.plays === 'number' && Number.isFinite(data.plays) ? Math.max(0, Math.floor(data.plays)) : 0;
  const likes = typeof data.likes === 'number' && Number.isFinite(data.likes) ? Math.max(0, Math.floor(data.likes)) : 0;
  return {
    gameId: id,
    plays,
    likes,
    score: computeRankingScore(plays, likes),
  };
}

export async function fetchTopGameStats(
  mode: RankingMode = 'score',
  maxItems = 50,
): Promise<Record<string, GameStatEntry>> {
  const boundedLimit = Math.max(1, Math.min(100, Math.floor(maxItems)));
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
    return result;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, COLLECTION_NAME);
  }
}

export async function recordGlobalPlay(gameId: string): Promise<GameStatEntry | null> {
  if (!isValidGameStatId(gameId)) return null;
  const docRef = doc(db, COLLECTION_NAME, gameId);
  const path = `${COLLECTION_NAME}/${gameId}`;
  try {
    return await runTransaction(db, async (tx) => {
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
    return await runTransaction(db, async (tx) => {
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
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
