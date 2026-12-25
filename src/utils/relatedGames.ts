import type {GameMeta} from '../types';
import {VN99_MAP} from '../data/vn99Games';

const STOP_WORDS = new Set([
  'cho', 'cua', 'voi', 'cac', 'nhung', 'nguoi', 'choi', 'tro', 'game', 'moi',
  'ban', 'khi', 'nay', 'nhu', 'the', 'lam', 'duoc', 'mot', 'hai', 'cung',
  'va', 'la', 'de', 'co', 'trong', 'tren', 'duoi', 'tu', 'den', 'qua', 'nhat',
  'nhanh', 'sieu', 'dai', 'nho', 'thu', 'thach', '3d', 'asmr', 'online',
]);

function normalizeTokens(text: string): Set<string> {
  const clean = text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9\s]+/g, ' ');
  const out = new Set<string>();
  for (const part of clean.split(/\s+/)) {
    if (part.length >= 3 && !STOP_WORDS.has(part)) {
      out.add(part);
    }
  }
  return out;
}

function hashPair(a: string, b: string): number {
  const str = `${a}:${b}`;
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function is3DGame(game: GameMeta): boolean {
  return game.duration.includes('3D') || game.title.includes('3D') || Boolean(VN99_MAP.get(game.id)?.is3D);
}

export interface RelatedGamesOptions {
  limit?: number;
  offset?: number;
}

export function scoreRelatedGame(target: GameMeta, candidate: GameMeta): number {
  let score = 0;

  if (candidate.category === target.category) score += 40;

  if (target.classroomGroup && candidate.classroomGroup === target.classroomGroup) {
    score += 38;
  }

  const targetVn = VN99_MAP.get(target.id);
  const candVn = VN99_MAP.get(candidate.id);
  if (targetVn && candVn && targetVn.group === candVn.group) {
    score += 24;
  }

  const target3D = is3DGame(target);
  const cand3D = is3DGame(candidate);
  if (target3D && cand3D) score += 18;

  if (target.supports4P && candidate.supports4P) score += 20;
  else if (target.supports2P && candidate.supports2P) score += 16;

  if (Boolean(target.externalUrl) === Boolean(candidate.externalUrl)) {
    score += 6;
  }
  if (target.collectionCredit && candidate.collectionCredit === target.collectionCredit) {
    score += 4;
  }

  const targetTokens = normalizeTokens(target.title);
  const candTokens = normalizeTokens(candidate.title);
  let shared = 0;
  for (const tok of targetTokens) {
    if (candTokens.has(tok)) shared += 1;
  }
  score += Math.min(18, shared * 6);

  return score;
}

/**
 * Returns games most similar to `target` by category, sub-group (classroomGroup / VN99 group),
 * 3D / multiplayer type, and shared title keywords, with deterministic per-game variety.
 */
export function getRelatedGames(
  target: GameMeta | undefined,
  catalog: readonly GameMeta[],
  options: RelatedGamesOptions = {},
): GameMeta[] {
  if (!target) return [];
  const limit = Math.max(0, options.limit ?? 8);
  const offset = Math.max(0, options.offset ?? 0);
  if (limit === 0) return [];

  const ranked = catalog
    .filter((g) => g.id !== target.id)
    .map((game) => ({
      game,
      score: scoreRelatedGame(target, game),
      tie: hashPair(target.id, game.id),
    }))
    .filter((entry) => entry.score >= 16)
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return a.tie - b.tie;
    });

  // Fallback to same category or any remaining catalog entries if pool is tiny
  const pool = ranked.length > 0 ? ranked.map((r) => r.game) : catalog.filter((g) => g.id !== target.id);
  if (pool.length <= limit) return pool;

  const start = offset % pool.length;
  const result: GameMeta[] = [];
  for (let i = 0; i < limit; i++) {
    result.push(pool[(start + i) % pool.length]);
  }
  return result;
}
