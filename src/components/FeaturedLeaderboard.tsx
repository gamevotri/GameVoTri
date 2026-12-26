import {Flame, Play, RefreshCw, ThumbsUp, Trophy} from 'lucide-react';
import {GameCoverMedia} from './GameIllustrations';
import type {GameMeta, GameStatEntry, RankingMode} from '../types';
import {formatCompactCount} from '../utils/gameRanking';
import {buildAppUrl} from '../utils/siteRoutes';

interface LeaderboardEntry {
  game: GameMeta;
  stat: GameStatEntry;
  rank: number;
}

interface FeaturedLeaderboardProps {
  entries: LeaderboardEntry[];
  mode: RankingMode;
  baseUrl?: string;
  likedGames: string[];
  loading: boolean;
  pendingLikes: Record<string, boolean>;
  onModeChange: (mode: RankingMode) => void;
  onRefresh: () => void;
  onPlayGame: (gameId: string) => void;
  onToggleLike: (gameId: string) => void;
}

const RANKING_TABS: Array<{id: RankingMode; label: string}> = [
  {id: 'score', label: 'Tổng hợp'},
  {id: 'plays', label: 'Chơi nhiều nhất'},
  {id: 'likes', label: 'Thích nhiều nhất'},
];

function getRankBadgeClass(rank: number): string {
  if (rank === 1) return 'bg-accent text-white';
  if (rank === 2) return 'bg-ink text-paper';
  if (rank === 3) return 'bg-[#0f766e] text-white';
  return 'bg-surface-muted text-ink-muted';
}

export function FeaturedLeaderboard({
  entries,
  mode,
  baseUrl = '/',
  likedGames,
  loading,
  pendingLikes,
  onModeChange,
  onRefresh,
  onPlayGame,
  onToggleLike,
}: FeaturedLeaderboardProps) {
  return (
    <section
      aria-labelledby="featured-leaderboard-heading"
      className="rounded-2xl border border-hairline bg-surface p-5 sm:p-7 mb-12"
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-hairline mb-5">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent mb-1.5">
            <Trophy className="w-3.5 h-3.5" />
            <span>Bảng xếp hạng cộng đồng</span>
          </p>
          <h2
            id="featured-leaderboard-heading"
            className="font-display text-2xl sm:text-3xl font-bold text-ink tracking-tight"
          >
            Top trò chơi được yêu thích nhất
          </h2>
          <p className="text-xs sm:text-sm text-ink-muted mt-1">
            Điểm xếp hạng = Lượt chơi + (Lượt thích × 3). Tự động cập nhật theo dữ liệu người chơi thực.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="flex items-center gap-1 p-1 bg-surface-muted rounded-lg">
            {RANKING_TABS.map((tab) => {
              const active = mode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onModeChange(tab.id)}
                  className={`px-3 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-surface text-ink shadow-xs'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            aria-label="Làm mới bảng xếp hạng"
            title="Làm mới bảng xếp hạng"
            className="p-2 rounded-lg border border-hairline bg-paper hover:bg-surface-muted text-ink-muted hover:text-ink transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {loading && entries.length === 0 ? (
        <div className="py-12 text-center text-sm text-ink-muted">
          Đang tải bảng xếp hạng...
        </div>
      ) : entries.length === 0 ? (
        <div className="py-10 px-4 text-center rounded-xl border border-dashed border-hairline bg-paper/60">
          <Flame className="w-8 h-8 text-accent/70 mx-auto mb-2.5" />
          <p className="font-display text-base font-bold text-ink mb-1">
            Bảng xếp hạng đang chờ những lượt chơi đầu tiên
          </p>
          <p className="text-xs sm:text-sm text-ink-muted max-w-md mx-auto">
            Chơi thử bất kỳ trò nào hoặc bấm nút Like trên thẻ game để đưa trò chơi yêu thích của bạn lên top.
          </p>
        </div>
      ) : (
        <ol className="divide-y divide-hairline">
          {entries.map(({game, stat, rank}) => {
            const liked = likedGames.includes(game.id);
            const busy = Boolean(pendingLikes[game.id]);
            return (
              <li
                key={game.id}
                className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 py-3.5 first:pt-1 last:pb-1"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <span
                    className={`w-7 h-7 rounded-lg font-mono text-xs font-bold flex items-center justify-center shrink-0 tabular-nums ${getRankBadgeClass(rank)}`}
                    aria-label={`Hạng ${rank}`}
                  >
                    {rank}
                  </span>

                  <a
                    href={buildAppUrl(`/${game.id}`, baseUrl)}
                    onClick={(e) => {
                      if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) {
                        e.preventDefault();
                        onPlayGame(game.id);
                      }
                    }}
                    className="w-16 h-11 rounded-lg overflow-hidden border border-hairline shrink-0 cursor-pointer block"
                    style={{backgroundColor: game.bgTone}}
                    aria-label={`Chơi ${game.title}`}
                  >
                    <GameCoverMedia
                      gameId={game.id}
                      coverImage={game.coverImage}
                      title={game.title}
                      className="w-full h-full object-cover"
                    />
                  </a>

                  <div className="min-w-0 flex-1">
                    <a
                      href={buildAppUrl(`/${game.id}`, baseUrl)}
                      onClick={(e) => {
                        if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) {
                          e.preventDefault();
                          onPlayGame(game.id);
                        }
                      }}
                      className="font-display text-sm sm:text-base font-bold text-ink hover:text-accent transition-colors text-left truncate block max-w-full cursor-pointer"
                    >
                      {game.title}
                    </a>
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-ink-muted">
                      <span>{game.categoryLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Play className="w-3 h-3" />
                        {formatCompactCount(stat.plays)} lượt chơi
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono font-semibold text-ink tabular-nums">
                        {formatCompactCount(stat.score)} điểm
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 sm:shrink-0 pl-10 sm:pl-0">
                  <button
                    type="button"
                    onClick={() => onToggleLike(game.id)}
                    disabled={busy}
                    aria-pressed={liked}
                    aria-label={liked ? `Bỏ like ${game.title}` : `Like ${game.title}`}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60 ${
                      liked
                        ? 'border-accent/40 bg-[#fdece8] dark:bg-accent/15 text-accent'
                        : 'border-hairline bg-paper text-ink-muted hover:text-ink hover:bg-surface-muted'
                    }`}
                  >
                    <ThumbsUp className={`w-3.5 h-3.5 ${liked ? 'fill-current' : ''}`} />
                    <span className="tabular-nums">{formatCompactCount(stat.likes)}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onPlayGame(game.id)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-ink hover:opacity-90 text-paper text-xs font-semibold transition-opacity cursor-pointer whitespace-nowrap"
                  >
                    <span>Chơi ngay</span>
                  </button>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
