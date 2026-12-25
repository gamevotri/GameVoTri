import {useEffect, useMemo, useState} from 'react';
import {
  ArrowLeft,
  Check,
  Crown,
  Dices,
  Lock,
  Play,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import {GameCoverIllustration} from './GameIllustrations';
import {TournamentStage} from './TournamentStage';
import {GAMES} from '../data/games';
import type {GameMeta} from '../types';
import {matchesSearchQuery} from '../utils/search';
import {
  clearTournament,
  cloneTournamentRematch,
  computeTournamentStandings,
  createTournament,
  getPointsForPlacements,
  getTournamentGamePool,
  isFourPlayerCapableGame,
  loadTournament,
  pickRandomTournamentGames,
  PLAYER_SLOT_META,
  recordRoundResult,
  saveTournament,
  type TournamentDraftMode,
  type TournamentState,
} from '../utils/tournament';

interface TournamentViewProps {
  muted: boolean;
  onToggleMute: () => void;
  onScore: (gameId: string, score: number, direction?: 'higher' | 'lower') => void;
  onPlayStart: (gameId: string) => void;
  onBackHome: () => void;
}

type PoolFilter = 'all' | '4p' | '2p' | 'board';

const BOARD_GAME_IDS = new Set(['co-caro', 'noi-4', 'co-vua']);

export function TournamentView({
  muted,
  onToggleMute,
  onScore,
  onPlayStart,
  onBackHome,
}: TournamentViewProps) {
  const [tournament, setTournament] = useState<TournamentState | null>(() => loadTournament());

  // Setup state (before locking roster & starting tournament)
  const [playerCount, setPlayerCount] = useState<2 | 3 | 4>(3);
  const [playerNames, setPlayerNames] = useState<string[]>([
    'Người chơi 1',
    'Người chơi 2',
    'Người chơi 3',
    'Người chơi 4',
  ]);
  const [roundCount, setRoundCount] = useState(5);
  const [draftMode, setDraftMode] = useState<TournamentDraftMode>('random');
  const [include2PRotation, setInclude2PRotation] = useState(true);
  const [randomLineupIds, setRandomLineupIds] = useState<string[]>([]);
  const [pickedGameIds, setPickedGameIds] = useState<string[]>([]);
  const [poolFilter, setPoolFilter] = useState<PoolFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [setupError, setSetupError] = useState<string | null>(null);

  // Active match modal inside tournament
  const [activeRoundIndex, setActiveRoundIndex] = useState<number | null>(null);
  const [confirmAbandon, setConfirmAbandon] = useState(false);

  const gamesById = useMemo(() => new Map(GAMES.map((g) => [g.id, g])), []);

  const eligiblePool = useMemo(
    () => getTournamentGamePool(GAMES, playerCount, include2PRotation),
    [playerCount, include2PRotation],
  );

  // Keep random lineup populated and valid when pool/roundCount changes
  useEffect(() => {
    const validSet = new Set(eligiblePool.map((g) => g.id));
    setRandomLineupIds((prev) => {
      const kept = prev.filter((id) => validSet.has(id)).slice(0, roundCount);
      if (kept.length === roundCount) return kept;
      const missing = roundCount - kept.length;
      const remainingPool = eligiblePool.filter((g) => !kept.includes(g.id));
      const fill = pickRandomTournamentGames(
        remainingPool.length > 0 ? remainingPool : eligiblePool,
        missing,
      );
      return [...kept, ...fill];
    });
    setPickedGameIds((prev) => prev.filter((id) => validSet.has(id)));
  }, [eligiblePool, roundCount]);

  useEffect(() => {
    if (tournament) {
      saveTournament(tournament);
    } else {
      clearTournament();
    }
  }, [tournament]);

  const handleRerollAll = () => {
    setRandomLineupIds(pickRandomTournamentGames(eligiblePool, roundCount));
  };

  const handleRerollSingleSlot = (slotIdx: number) => {
    const others = new Set(randomLineupIds.filter((_, i) => i !== slotIdx));
    const candidates = eligiblePool.filter((g) => !others.has(g.id));
    const pool = candidates.length > 0 ? candidates : eligiblePool;
    const [picked] = pickRandomTournamentGames(pool, 1);
    if (!picked) return;
    setRandomLineupIds((prev) => prev.map((id, i) => (i === slotIdx ? picked : id)));
  };

  const handleAddPickedGame = (gameId: string) => {
    setSetupError(null);
    setPickedGameIds((prev) => {
      if (prev.length >= 12) return prev;
      return [...prev, gameId];
    });
  };

  const handleRemovePickedAt = (index: number) => {
    setPickedGameIds((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleAutoFillPicked = () => {
    const needed = Math.max(1, roundCount - pickedGameIds.length);
    const chosen = pickRandomTournamentGames(eligiblePool, needed);
    setPickedGameIds((prev) => [...prev, ...chosen].slice(0, 12));
    setSetupError(null);
  };

  const handleStartTournament = () => {
    const lineup = draftMode === 'random' ? randomLineupIds : pickedGameIds;
    if (lineup.length === 0) {
      setSetupError('Hãy chọn ít nhất 1 trò chơi vào danh sách vòng đấu trước khi chốt.');
      return;
    }

    const activeNames = playerNames.slice(0, playerCount);
    const created = createTournament({
      playerNames: activeNames,
      gameIds: lineup,
      gamesCatalog: GAMES,
      draftMode,
      include2PRotation,
    });

    setTournament(created);
    setConfirmAbandon(false);
    setSetupError(null);
  };

  const handleCompleteRound = (roundIndex: number, rankings: string[], isDraw: boolean) => {
    setTournament((prev) => (prev ? recordRoundResult(prev, roundIndex, rankings, isDraw) : prev));
    setActiveRoundIndex(null);
  };

  const handleAbandonTournament = () => {
    setTournament(null);
    setActiveRoundIndex(null);
    setConfirmAbandon(false);
  };

  const handleRematch = () => {
    if (!tournament) return;
    setTournament(cloneTournamentRematch(tournament));
    setActiveRoundIndex(null);
  };

  const filteredCatalogForPicker = useMemo(() => {
    const q = searchQuery.trim();
    return eligiblePool.filter((game) => {
      if (poolFilter === '4p' && !isFourPlayerCapableGame(game)) return false;
      if (poolFilter === '2p' && isFourPlayerCapableGame(game)) return false;
      if (poolFilter === 'board' && !BOARD_GAME_IDS.has(game.id)) return false;
      if (q) {
        return matchesSearchQuery(q, [
          game.title,
          game.description,
          game.categoryLabel,
        ]);
      }
      return true;
    });
  }, [eligiblePool, poolFilter, searchQuery]);

  const standings = useMemo(
    () => (tournament ? computeTournamentStandings(tournament) : []),
    [tournament],
  );

  // =========================================================================
  // 1. SETUP VIEW (Lock Roster + Choose/Random Games)
  // =========================================================================
  if (!tournament) {
    const previewLineupIds = draftMode === 'random' ? randomLineupIds : pickedGameIds;

    return (
      <section className="max-w-6xl mx-auto px-5 sm:px-8 pt-8 sm:pt-12 pb-20">
        <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-hairline pb-6">
          <div>
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-ink transition-colors mb-3 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Quay lại kho trò chơi</span>
            </button>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-ink tracking-tight">
              Giải đấu 2–4 người
            </h1>
            <p className="text-ink-muted mt-1.5 max-w-2xl">
              Chốt đội hình người chơi ngay từ đầu, tự chọn hoặc quay ngẫu nhiên các ván đấu 2–4 người trên web rồi tích điểm qua từng vòng tới ngôi vô địch.
            </p>
          </div>
          <div className="text-xs font-mono text-ink-muted shrink-0">
            <span>{eligiblePool.length} game hỗ trợ</span>
            <span aria-hidden="true" className="mx-1.5">·</span>
            <span>Thắng +3đ · Hòa +1đ</span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Locked Roster + Format */}
          <div className="lg:col-span-5 flex flex-col gap-6 bg-surface border border-hairline rounded-2xl p-5 sm:p-6">
            <div>
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-display text-lg font-bold text-ink flex items-center gap-2">
                  <Users className="w-4 h-4 text-accent" />
                  <span>1. Chốt số người chơi</span>
                </h2>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted">
                  <Lock className="w-3 h-3" />
                  Chốt từ đầu
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 mb-4">
                {([2, 3, 4] as const).map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => setPlayerCount(cnt)}
                    className={`py-2.5 rounded-lg border text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      playerCount === cnt
                        ? 'bg-ink text-white border-ink'
                        : 'bg-paper text-ink border-hairline hover:bg-surface-muted'
                    }`}
                  >
                    {cnt} người
                  </button>
                ))}
              </div>

              <div className="flex flex-col gap-2.5">
                {Array.from({length: playerCount}, (_, idx) => {
                  const meta = PLAYER_SLOT_META[idx];
                  return (
                    <div
                      key={meta.short}
                      className="flex items-center gap-2.5 rounded-xl border border-hairline bg-paper px-3 py-2"
                    >
                      <span
                        className="w-7 h-7 rounded-lg text-white font-mono text-xs font-bold flex items-center justify-center shrink-0"
                        style={{backgroundColor: meta.hex}}
                      >
                        {meta.short}
                      </span>
                      <input
                        type="text"
                        maxLength={18}
                        value={playerNames[idx]}
                        onChange={(e) => {
                          const val = e.target.value;
                          setPlayerNames((prev) =>
                            prev.map((name, i) => (i === idx ? val : name)),
                          );
                        }}
                        aria-label={`Tên ${meta.short}`}
                        placeholder={`Người chơi ${idx + 1}`}
                        className="flex-1 min-w-0 bg-transparent text-sm font-semibold text-ink focus:outline-none"
                      />
                      <span className="text-[11px] font-mono text-ink-muted shrink-0 hidden sm:inline">
                        {meta.moveKeys}
                      </span>
                    </div>
                  );
                })}
              </div>
              <p className="text-xs text-ink-muted mt-2.5">
                Đội hình và tên người chơi sẽ được khóa cố định sau khi bắt đầu giải đấu.
              </p>
            </div>

            <div className="border-t border-hairline pt-5">
              <h2 className="font-display text-lg font-bold text-ink mb-3">
                2. Hình thức & Số vòng đấu
              </h2>

              <div className="grid grid-cols-2 gap-1 p-1 bg-surface-muted rounded-lg mb-4">
                <button
                  type="button"
                  onClick={() => {
                    setDraftMode('random');
                    setSetupError(null);
                  }}
                  className={`inline-flex items-center justify-center gap-1.5 py-2 text-sm font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    draftMode === 'random'
                      ? 'bg-surface text-ink shadow-xs'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  <Dices className="w-4 h-4 text-accent" />
                  <span>Ngẫu nhiên</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDraftMode('pick');
                    setSetupError(null);
                  }}
                  className={`inline-flex items-center justify-center gap-1.5 py-2 text-sm font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    draftMode === 'pick'
                      ? 'bg-surface text-ink shadow-xs'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  <Plus className="w-4 h-4 text-accent" />
                  <span>Tự chọn game</span>
                </button>
              </div>

              {draftMode === 'random' && (
                <div className="mb-4">
                  <div className="flex items-center justify-between text-xs text-ink-muted mb-2">
                    <span>Số vòng đấu</span>
                    <span className="font-mono font-semibold text-ink tabular-nums">
                      {roundCount} vòng
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    {[3, 5, 7, 10].map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setRoundCount(num)}
                        className={`py-2 rounded-lg border text-xs font-mono font-semibold cursor-pointer ${
                          roundCount === num
                            ? 'bg-ink text-white border-ink'
                            : 'bg-paper text-ink border-hairline hover:bg-surface-muted'
                        }`}
                      >
                        {num} vòng
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {playerCount >= 3 && (
                <label className="flex items-start gap-2.5 text-xs text-ink cursor-pointer select-none p-3 rounded-xl border border-hairline bg-paper">
                  <input
                    type="checkbox"
                    checked={include2PRotation}
                    onChange={(e) => setInclude2PRotation(e.target.checked)}
                    className="mt-0.5 accent-[#e04626] cursor-pointer"
                  />
                  <span>
                    <strong className="block font-semibold">
                      Gồm cả game 2 người (chia cặp 1v1 luân phiên)
                    </strong>
                    <span className="text-ink-muted">
                      Bật để đấu thêm cờ caro, nối 4, kéo co, đua xe… theo cặp xoay vòng công bằng; tắt để chỉ dùng 10 game 3–4 người chơi chung bàn.
                    </span>
                  </span>
                </label>
              )}
            </div>

            {setupError && (
              <p className="text-xs font-medium text-accent">{setupError}</p>
            )}

            <button
              type="button"
              onClick={handleStartTournament}
              className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-accent hover:bg-accent-hover text-white font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <Trophy className="w-4 h-4" />
              <span>
                Chốt đội hình & Bắt đầu ({previewLineupIds.length} vòng)
              </span>
            </button>
          </div>

          {/* Right Column: Lineup Builder (Random Preview or Manual Game Picker) */}
          <div className="lg:col-span-7 flex flex-col gap-5">
            {draftMode === 'random' ? (
              <div className="bg-surface border border-hairline rounded-2xl p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                  <div>
                    <h2 className="font-display text-lg font-bold text-ink">
                      3. Danh sách vòng đấu ngẫu nhiên
                    </h2>
                    <p className="text-xs text-ink-muted mt-0.5">
                      Có thể xáo lại toàn bộ hoặc đổi riêng từng vòng trước khi chốt.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleRerollAll}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-hairline bg-paper hover:bg-surface-muted text-xs font-semibold text-ink cursor-pointer whitespace-nowrap"
                  >
                    <Dices className="w-3.5 h-3.5 text-accent" />
                    <span>Xáo ngẫu nhiên lại</span>
                  </button>
                </div>

                <div className="flex flex-col gap-2.5">
                  {randomLineupIds.map((gameId, idx) => {
                    const game = gamesById.get(gameId);
                    if (!game) return null;
                    const is4P = isFourPlayerCapableGame(game);
                    return (
                      <div
                        key={`${gameId}-${idx}`}
                        className="flex items-center gap-3 p-2.5 rounded-xl border border-hairline bg-paper"
                      >
                        <span className="w-7 text-center font-mono text-xs font-bold text-ink-muted shrink-0">
                          #{idx + 1}
                        </span>
                        <div
                          className="w-16 aspect-[360/250] rounded-lg overflow-hidden border border-hairline shrink-0"
                          style={{backgroundColor: game.bgTone}}
                        >
                          <GameCoverIllustration
                            gameId={game.id}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="font-display font-bold text-sm text-ink truncate">
                            {game.title}
                          </h3>
                          <p className="text-xs text-ink-muted truncate">
                            {is4P
                              ? `Cả nhóm ${playerCount} người cùng chơi`
                              : playerCount > 2
                                ? 'Chia cặp 1v1 luân phiên'
                                : 'Đấu 1v1 trực tiếp'}
                            <span aria-hidden="true" className="mx-1.5">·</span>
                            <span>{game.duration}</span>
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRerollSingleSlot(idx)}
                          className="px-2.5 py-1.5 rounded-lg border border-hairline bg-surface hover:bg-surface-muted text-xs font-medium text-ink cursor-pointer whitespace-nowrap shrink-0"
                        >
                          Đổi trò
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="bg-surface border border-hairline rounded-2xl p-5 sm:p-6 flex flex-col gap-5">
                {/* Selected Queue */}
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <div>
                      <h2 className="font-display text-lg font-bold text-ink">
                        3. Vòng đấu đã chọn ({pickedGameIds.length}/12)
                      </h2>
                      <p className="text-xs text-ink-muted">
                        Nhấn chọn game bên dưới để xếp thứ tự thi đấu.
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {pickedGameIds.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setPickedGameIds([])}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-hairline bg-paper hover:bg-surface-muted text-xs font-medium text-ink-muted hover:text-ink cursor-pointer whitespace-nowrap"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Xóa hết</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={handleAutoFillPicked}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-hairline bg-paper hover:bg-surface-muted text-xs font-semibold text-ink cursor-pointer whitespace-nowrap"
                      >
                        <Dices className="w-3.5 h-3.5 text-accent" />
                        <span>Điền ngẫu nhiên</span>
                      </button>
                    </div>
                  </div>

                  {pickedGameIds.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-hairline bg-paper px-4 py-5 text-center text-xs text-ink-muted">
                      Chưa có vòng đấu nào. Bấm <strong>+ Thêm</strong> ở danh sách bên dưới để chọn game cho giải đấu.
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {pickedGameIds.map((gameId, idx) => {
                        const game = gamesById.get(gameId);
                        if (!game) return null;
                        return (
                          <div
                            key={`${gameId}-${idx}`}
                            className="inline-flex items-center gap-2 pl-2.5 pr-1.5 py-1.5 rounded-lg border border-hairline bg-paper text-xs"
                          >
                            <span className="font-mono font-bold text-accent">
                              V{idx + 1}
                            </span>
                            <span className="font-semibold text-ink max-w-[160px] truncate">
                              {game.title}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleRemovePickedAt(idx)}
                              aria-label={`Bỏ ${game.title}`}
                              className="p-0.5 rounded text-ink-muted hover:text-ink cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Picker Filter + Search */}
                <div className="border-t border-hairline pt-4 flex flex-col gap-3">
                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <div className="flex items-center gap-1 p-1 bg-surface-muted rounded-lg overflow-x-auto max-w-full">
                      {(
                        [
                          {key: 'all', label: 'Tất cả'},
                          {key: '4p', label: '3–4P chung bàn'},
                          {key: '2p', label: 'Đối kháng 2P'},
                          {key: 'board', label: 'Cờ & Bàn'},
                        ] as const
                      ).map((tab) => (
                        <button
                          key={tab.key}
                          type="button"
                          onClick={() => setPoolFilter(tab.key)}
                          className={`px-2.5 py-1 text-xs font-semibold rounded-md cursor-pointer whitespace-nowrap ${
                            poolFilter === tab.key
                              ? 'bg-surface text-ink shadow-xs'
                              : 'text-ink-muted hover:text-ink'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>

                    <div className="relative flex-1 sm:flex-none sm:w-48">
                      <Search className="w-3.5 h-3.5 text-ink-muted absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Tìm game..."
                        className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-hairline bg-paper focus:outline-none focus:ring-2 focus:ring-accent/35"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[420px] overflow-y-auto pr-1">
                    {filteredCatalogForPicker.map((game) => {
                      const countSelected = pickedGameIds.filter((id) => id === game.id).length;
                      const is4P = isFourPlayerCapableGame(game);
                      return (
                        <div
                          key={game.id}
                          className="flex items-center gap-2.5 p-2 rounded-xl border border-hairline bg-paper"
                        >
                          <div
                            className="w-14 aspect-[360/250] rounded-lg overflow-hidden border border-hairline shrink-0"
                            style={{backgroundColor: game.bgTone}}
                          >
                            <GameCoverIllustration
                              gameId={game.id}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <h3 className="font-display font-bold text-xs sm:text-sm text-ink truncate">
                              {game.title}
                            </h3>
                            <p className="text-[11px] text-ink-muted truncate">
                              {is4P ? '3–4P chung bàn' : '2P đối kháng'} · {game.duration}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleAddPickedGame(game.id)}
                            disabled={pickedGameIds.length >= 12}
                            className="px-2.5 py-1.5 rounded-lg border border-hairline bg-surface hover:bg-surface-muted text-xs font-semibold text-accent cursor-pointer whitespace-nowrap disabled:opacity-40"
                          >
                            {countSelected > 0 ? `+ Thêm (${countSelected})` : '+ Thêm'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>
    );
  }

  // =========================================================================
  // 2. ACTIVE OR FINISHED TOURNAMENT HUB
  // =========================================================================
  const completedCount = tournament.rounds.filter((r) => r.status === 'completed').length;
  const activeRound =
    activeRoundIndex !== null ? tournament.rounds[activeRoundIndex] : undefined;
  const activeRoundGame: GameMeta | undefined = activeRound
    ? gamesById.get(activeRound.gameId)
    : undefined;

  const topScore = standings[0]?.totalPoints ?? 0;
  const topWins = standings[0]?.wins ?? 0;
  const champions = standings.filter(
    (row) => row.totalPoints === topScore && row.wins === topWins,
  );

  return (
    <section className="max-w-6xl mx-auto px-5 sm:px-8 pt-8 sm:pt-12 pb-20">
      {/* Top Bar */}
      <div className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-hairline pb-6">
        <div>
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-ink transition-colors mb-3 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Quay lại kho trò chơi</span>
          </button>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-ink tracking-tight">
              {tournament.status === 'FINISHED' ? 'Bảng vàng Giải đấu' : 'Giải đấu đang diễn ra'}
            </h1>
            <span className="inline-flex items-center gap-1 text-xs font-mono text-ink-muted">
              <Lock className="w-3.5 h-3.5 text-accent" />
              Đã chốt {tournament.players.length} người chơi
            </span>
          </div>
          <p className="text-sm text-ink-muted mt-1.5 font-mono tabular-nums">
            Tiến độ: {completedCount}/{tournament.rounds.length} vòng
            <span aria-hidden="true" className="mx-1.5">·</span>
            Hình thức: {tournament.draftMode === 'random' ? 'Ngẫu nhiên' : 'Tự chọn'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {tournament.status === 'FINISHED' && (
            <button
              type="button"
              onClick={handleRematch}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-semibold cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Đấu lại cùng đội hình</span>
            </button>
          )}
          {confirmAbandon ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleAbandonTournament}
                className="px-3.5 py-2 rounded-lg bg-accent text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                Xác nhận hủy giải
              </button>
              <button
                type="button"
                onClick={() => setConfirmAbandon(false)}
                className="px-3 py-2 rounded-lg border border-hairline bg-surface text-xs font-medium text-ink cursor-pointer whitespace-nowrap"
              >
                Giữ lại
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmAbandon(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-hairline bg-surface hover:bg-surface-muted text-sm font-medium text-ink cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{tournament.status === 'FINISHED' ? 'Lập giải mới' : 'Hủy & lập giải mới'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Champion Banner when FINISHED */}
      {tournament.status === 'FINISHED' && champions.length > 0 && (
        <div className="mb-8 rounded-2xl border border-hairline bg-surface p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-[#fdece8] border border-accent/30 flex items-center justify-center shrink-0">
              <Crown className="w-7 h-7 text-accent" />
            </div>
            <div>
              <p className="text-xs font-mono uppercase tracking-wider text-accent font-semibold">
                {champions.length > 1 ? 'Đồng vô địch giải đấu' : 'Nhà vô địch chung cuộc'}
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink mt-0.5">
                {champions.map((c) => c.player.name).join(' & ')}
              </h2>
              <p className="text-sm text-ink-muted mt-1 font-mono tabular-nums">
                {topScore} điểm tổng · {topWins} trận thắng nhất bảng
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {standings.map((row) => (
              <div
                key={row.player.id}
                className="px-3.5 py-2 rounded-xl border border-hairline bg-paper text-xs font-mono tabular-nums"
              >
                <span className="font-bold text-ink-muted mr-1.5">#{row.rank}</span>
                <span className="font-semibold text-ink mr-2">{row.player.name}</span>
                <strong className="text-accent">{row.totalPoints}đ</strong>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Cumulative Standings Table */}
      <div className="mb-10 bg-surface border border-hairline rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-hairline flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-4">
          <h2 className="font-display text-lg font-bold text-ink flex items-center gap-2">
            <Trophy className="w-4 h-4 text-accent shrink-0" />
            <span>Bảng xếp hạng tích điểm</span>
          </h2>
          <span className="text-xs text-ink-muted font-mono">
            Thắng +3đ · Nhì (4P) +2đ · Ba (4P) +1đ · Hòa +1đ
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-hairline text-xs font-mono text-ink-muted bg-paper/60">
                <th className="py-3 px-4 font-semibold">Hạng</th>
                <th className="py-3 px-4 font-semibold">Người chơi</th>
                <th className="py-3 px-4 font-semibold text-center">Thắng</th>
                {tournament.rounds.map((r) => (
                  <th key={r.roundIndex} className="py-3 px-2.5 font-semibold text-center hidden sm:table-cell">
                    V{r.roundIndex + 1}
                  </th>
                ))}
                <th className="py-3 px-4 font-semibold text-right">Tổng điểm</th>
              </tr>
            </thead>
            <tbody>
              {standings.map((row) => (
                <tr key={row.player.id} className="border-b last:border-b-0 border-hairline">
                  <td className="py-3.5 px-4 font-mono font-bold tabular-nums text-ink">
                    #{row.rank}
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="w-6 h-6 rounded-md text-white font-mono text-[11px] font-bold flex items-center justify-center shrink-0"
                        style={{backgroundColor: row.player.colorHex}}
                      >
                        {row.player.shortLabel}
                      </span>
                      <div>
                        <span className="font-semibold text-ink block leading-tight">
                          {row.player.name}
                        </span>
                        <span className="text-[11px] font-mono text-ink-muted">
                          {row.player.moveKeys}
                        </span>
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-center font-mono tabular-nums text-ink">
                    {row.wins}
                  </td>
                  {row.roundPoints.map((pts, i) => (
                    <td
                      key={i}
                      className="py-3.5 px-2.5 text-center font-mono text-xs tabular-nums hidden sm:table-cell text-ink-muted"
                    >
                      {pts === null ? '—' : `+${pts}`}
                    </td>
                  ))}
                  <td className="py-3.5 px-4 text-right font-mono font-bold text-lg tabular-nums text-accent">
                    {row.totalPoints}đ
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Round Lineup Cards */}
      <div>
        <h2 className="font-display text-xl font-bold text-ink mb-4">
          Lịch thi đấu các vòng
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {tournament.rounds.map((round) => {
            const game = gamesById.get(round.gameId);
            if (!game) return null;
            const participants = round.participantIds
              .map((id) => tournament.players.find((p) => p.id === id))
              .filter((p): p is NonNullable<typeof p> => Boolean(p));

            const isCurrent =
              tournament.status === 'PLAYING' && round.roundIndex === tournament.currentRoundIndex;
            const isDone = round.status === 'completed';
            const ptsTable = getPointsForPlacements(participants.length);

            return (
              <article
                key={round.roundIndex}
                className={`rounded-2xl border p-4 flex flex-col gap-3.5 transition-colors ${
                  isCurrent
                    ? 'bg-surface border-accent shadow-xs'
                    : 'bg-surface border-hairline'
                }`}
              >
                <div className="flex items-start gap-3.5">
                  <div
                    className="w-24 aspect-[360/250] rounded-xl overflow-hidden border border-hairline shrink-0"
                    style={{backgroundColor: game.bgTone}}
                  >
                    <GameCoverIllustration
                      gameId={game.id}
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2 text-xs font-mono mb-1">
                      <span className={isCurrent ? 'font-bold text-accent' : 'text-ink-muted'}>
                        Vòng {round.roundIndex + 1}/{tournament.rounds.length}
                      </span>
                      <span className="text-ink-muted">
                        {isDone ? 'Đã xong' : isCurrent ? 'Lượt hiện tại' : 'Chờ đấu'}
                      </span>
                    </div>

                    <h3 className="font-display text-lg font-bold text-ink leading-snug truncate">
                      {game.title}
                    </h3>

                    <p className="text-xs text-ink-muted mt-1">
                      {participants.length >= 3
                        ? `Cả nhóm: ${participants.map((p) => p.name).join(' · ')}`
                        : `1v1: ${participants[0]?.name ?? 'P1'} vs ${participants[1]?.name ?? 'P2'}`}
                    </p>
                  </div>
                </div>

                {isDone ? (
                  <div className="pt-3 border-t border-hairline flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      {round.isDraw ? (
                        <span className="font-semibold text-ink">
                          Hòa nhau (+1đ mỗi người)
                        </span>
                      ) : (
                        round.rankings?.map((pid, idx) => {
                          const p = tournament.players.find((pl) => pl.id === pid);
                          if (!p) return null;
                          const pts = round.pointsAwarded[pid] ?? 0;
                          return (
                            <span
                              key={pid}
                              className="inline-flex items-center gap-1 font-mono text-ink"
                            >
                              <strong className={idx === 0 ? 'text-accent' : ''}>
                                #{idx + 1}
                              </strong>
                              <span>{p.name}</span>
                              <span className="text-ink-muted">(+{pts}đ)</span>
                            </span>
                          );
                        })
                      )}
                    </div>
                    <Check className="w-4 h-4 text-accent shrink-0" />
                  </div>
                ) : (
                  <div className="pt-3 border-t border-hairline flex items-center justify-between gap-3">
                    <span className="text-xs font-mono text-ink-muted">
                      Hạng 1: +{ptsTable[0]}đ
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveRoundIndex(round.roundIndex)}
                      className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                        isCurrent
                          ? 'bg-accent hover:bg-accent-hover text-white'
                          : 'bg-paper border border-hairline hover:bg-surface-muted text-ink'
                      }`}
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>{isCurrent ? 'Bắt đầu ván đấu' : 'Đấu vòng này'}</span>
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </div>

      {/* Match Overlay */}
      {activeRound && activeRoundGame && (
        <TournamentStage
          tournament={tournament}
          round={activeRound}
          game={activeRoundGame}
          muted={muted}
          onToggleMute={onToggleMute}
          onScore={onScore}
          onPlayStart={onPlayStart}
          onCompleteRound={handleCompleteRound}
          onClose={() => setActiveRoundIndex(null)}
        />
      )}
    </section>
  );
}
