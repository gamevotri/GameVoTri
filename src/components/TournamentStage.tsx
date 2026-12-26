import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  ArrowLeft,
  Check,
  Maximize2,
  Minimize2,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {AutoZoomFullscreenFrame} from './AutoZoomFullscreenFrame';
import {MP_3D_MAP} from '../data/multiplayer3D';
import {PARTY_4P_MAP} from '../data/party4P3D';
import {ChessGame} from '../games/ChessGame';
import {ConnectFour3DGame} from '../games/ConnectFour3DGame';
import {ConnectFourGame} from '../games/ConnectFourGame';
import {TicTacToeGame} from '../games/TicTacToeGame';
import {TWO_PLAYER_MAP, TwoPlayerArena} from '../games/multiplayer/TwoPlayerArena';
import {Multiplayer3DArena} from '../games/multiplayer3d/Multiplayer3DArena';
import {Party3DArena} from '../games/party3d/Party3DArena';
import type {GameMeta} from '../types';
import {
  getPointsForPlacements,
  type TournamentPlayer,
  type TournamentRound,
  type TournamentState,
} from '../utils/tournament';

interface TournamentStageProps {
  tournament: TournamentState;
  round: TournamentRound;
  game: GameMeta;
  muted: boolean;
  onToggleMute: () => void;
  onScore: (gameId: string, score: number, direction?: 'higher' | 'lower') => void;
  onPlayStart: (gameId: string) => void;
  onCompleteRound: (roundIndex: number, rankings: string[], isDraw: boolean) => void;
  onClose: () => void;
}

export function TournamentStage({
  tournament,
  round,
  game,
  muted,
  onToggleMute,
  onScore,
  onPlayStart,
  onCompleteRound,
  onClose,
}: TournamentStageProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [connectFour3D, setConnectFour3D] = useState(true);

  const participants: TournamentPlayer[] = useMemo(
    () =>
      round.participantIds
        .map((id) => tournament.players.find((p) => p.id === id))
        .filter((p): p is TournamentPlayer => Boolean(p)),
    [round.participantIds, tournament.players],
  );

  const [orderedIds, setOrderedIds] = useState<string[]>(() =>
    participants.map((p) => p.id),
  );
  const [isDraw, setIsDraw] = useState(false);
  const [autoDetectedMsg, setAutoDetectedMsg] = useState<string | null>(null);

  useEffect(() => {
    setOrderedIds(participants.map((p) => p.id));
    setIsDraw(false);
    setAutoDetectedMsg(null);
    setConnectFour3D(true);
  }, [round.roundIndex, game.id, participants]);

  useEffect(() => {
    const onFullscreenChange = () => {
      if (!document.fullscreenElement) {
        setIsFullscreen(false);
      }
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      if (document.fullscreenElement) {
        document.exitFullscreen?.().catch(() => {});
      }
    };
  }, []);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isFullscreen) {
          if (document.fullscreenElement) {
            document.exitFullscreen?.().catch(() => {});
          }
          setIsFullscreen(false);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isFullscreen, onClose]);

  const handleToggleFullscreen = useCallback(() => {
    const next = !isFullscreen;
    setIsFullscreen(next);
    if (next) {
      if (document.fullscreenEnabled && stageRef.current?.requestFullscreen) {
        stageRef.current.requestFullscreen().catch(() => {});
      }
    } else if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    }
  }, [isFullscreen]);

  const handleScore = useCallback(
    (score: number, direction?: 'higher' | 'lower') => {
      onScore(game.id, score, direction ?? game.scoreDirection);
    },
    [game.id, game.scoreDirection, onScore],
  );

  const handlePlayStart = useCallback(() => {
    onPlayStart(game.id);
  }, [game.id, onPlayStart]);

  const handle2PFinish = useCallback(
    (winnerSlot: 0 | 1 | 'draw') => {
      if (participants.length < 2) return;
      if (winnerSlot === 'draw') {
        setIsDraw(true);
        setOrderedIds([participants[0].id, participants[1].id]);
        setAutoDetectedMsg('Hệ thống ghi nhận: Trận đấu hòa (+1đ mỗi người)');
        return;
      }
      const winner = participants[winnerSlot];
      const loser = participants[winnerSlot === 0 ? 1 : 0];
      setIsDraw(false);
      setOrderedIds([winner.id, loser.id]);
      setAutoDetectedMsg(`Hệ thống ghi nhận: ${winner.name} thắng (+3đ)`);
    },
    [participants],
  );

  const handle4PFinish = useCallback(
    (rankingsIndices: number[]) => {
      const nextOrder: string[] = [];
      for (const idx of rankingsIndices) {
        const player = participants[idx];
        if (player && !nextOrder.includes(player.id)) {
          nextOrder.push(player.id);
        }
      }
      for (const p of participants) {
        if (!nextOrder.includes(p.id)) nextOrder.push(p.id);
      }
      setIsDraw(false);
      setOrderedIds(nextOrder);
      const top = participants.find((p) => p.id === nextOrder[0]);
      if (top) {
        setAutoDetectedMsg(`Hệ thống ghi nhận hạng 1: ${top.name} (+3đ)`);
      }
    },
    [participants],
  );

  const assignPlacement = (rankSlot: number, playerId: string) => {
    setIsDraw(false);
    setOrderedIds((prev) => {
      const currentIdx = prev.indexOf(playerId);
      if (currentIdx === -1 || currentIdx === rankSlot) return prev;
      const copy = [...prev];
      const displaced = copy[rankSlot];
      copy[rankSlot] = playerId;
      copy[currentIdx] = displaced;
      return copy;
    });
  };

  const p0 = participants[0];
  const p1 = participants[1];
  const twoLabels: [string, string] | undefined =
    p0 && p1 ? [p0.name, p1.name] : undefined;

  const commonProps = {
    muted,
    highScore: undefined,
    onScore: handleScore,
    onPlayStart: handlePlayStart,
  };

  const renderPlayableGame = () => {
    const party4PMode = PARTY_4P_MAP[game.id];
    if (party4PMode) {
      return (
        <Party3DArena
          mode={party4PMode}
          playerCount={participants.length}
          initialHumanCount={participants.length}
          playerNames={participants.map((p) => p.name)}
          onTournamentFinish={handle4PFinish}
          {...commonProps}
        />
      );
    }

    const mp3dMode = MP_3D_MAP[game.id];
    if (mp3dMode) {
      return (
        <Multiplayer3DArena
          mode={mp3dMode}
          defaultVsBot={false}
          playerLabels={twoLabels}
          onTournamentFinish={handle2PFinish}
          {...commonProps}
        />
      );
    }

    const twoPlayerMode = TWO_PLAYER_MAP[game.id];
    if (twoPlayerMode) {
      return (
        <TwoPlayerArena
          mode={twoPlayerMode}
          playerLabels={twoLabels}
          onTournamentFinish={handle2PFinish}
          {...commonProps}
        />
      );
    }

    if (game.id === 'co-caro') {
      return (
        <TicTacToeGame
          defaultMode="pvp"
          playerLabels={twoLabels}
          onTournamentFinish={handle2PFinish}
          {...commonProps}
        />
      );
    }

    if (game.id === 'noi-4') {
      return (
        <div className="w-full flex flex-col gap-3">
          <div className="flex justify-center">
            <div className="inline-flex rounded-lg bg-surface-muted p-0.5 border border-hairline">
              <button
                type="button"
                onClick={() => setConnectFour3D(true)}
                className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${
                  connectFour3D ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted hover:text-ink'
                }`}
              >
                Chế độ 3D
              </button>
              <button
                type="button"
                onClick={() => setConnectFour3D(false)}
                className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${
                  !connectFour3D ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted hover:text-ink'
                }`}
              >
                Bản cổ điển
              </button>
            </div>
          </div>
          {connectFour3D ? (
            <ConnectFour3DGame
              defaultMode="pvp"
              playerLabels={twoLabels}
              onTournamentFinish={handle2PFinish}
              {...commonProps}
            />
          ) : (
            <ConnectFourGame
              defaultMode="pvp"
              playerLabels={twoLabels}
              onTournamentFinish={handle2PFinish}
              {...commonProps}
            />
          )}
        </div>
      );
    }

    if (game.id === 'co-vua') {
      return (
        <ChessGame
          defaultMode="pvp"
          playerLabels={twoLabels}
          onTournamentFinish={handle2PFinish}
          {...commonProps}
        />
      );
    }

    return (
      <div className="py-12 text-center text-ink-muted text-sm">
        Không tìm thấy chế độ nhiều người cho trò chơi này.
      </div>
    );
  };

  const pointsTable = getPointsForPlacements(participants.length);

  return (
    <div
      className={`fixed inset-0 z-50 bg-ink/60 flex items-start sm:items-center justify-center overflow-y-auto ${
        isFullscreen ? 'p-0 overflow-hidden' : 'p-0 sm:p-5'
      }`}
      role="dialog"
      aria-modal="true"
      aria-label={`Giải đấu Vòng ${round.roundIndex + 1}: ${game.title}`}
      onClick={(e) => {
        if (!isFullscreen && e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={stageRef}
        className={`w-full flex flex-col overflow-hidden relative bg-paper ${
          isFullscreen
            ? 'h-screen min-h-screen max-w-none rounded-none border-0'
            : 'min-h-screen sm:min-h-0 sm:max-w-5xl sm:rounded-2xl sm:border sm:border-hairline animate-pop-in'
        }`}
      >
        {isFullscreen && (
          <button
            type="button"
            onClick={handleToggleFullscreen}
            aria-label="Thoát toàn màn hình"
            title="Thu nhỏ (Esc)"
            className="absolute top-3 right-3 z-30 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#1a1917]/80 hover:bg-[#1a1917] text-white border border-white/15 text-xs font-medium shadow-md cursor-pointer whitespace-nowrap"
          >
            <Minimize2 className="w-3.5 h-3.5" />
            <span>Thu nhỏ</span>
          </button>
        )}

        {!isFullscreen && (
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-3.5 border-b border-hairline bg-surface shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-ink transition-colors cursor-pointer shrink-0"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Bảng đấu</span>
              </button>
              <span className="text-hairline hidden sm:inline">|</span>
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-xs text-ink-muted font-mono">
                  <span className="font-semibold text-accent">
                    Vòng {round.roundIndex + 1}/{tournament.rounds.length}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="truncate">
                    {participants.length >= 3
                      ? `Cả nhóm ${participants.length} người`
                      : `${p0?.name ?? 'P1'} vs ${p1?.name ?? 'P2'}`}
                  </span>
                </div>
                <h2 className="font-display font-bold text-base sm:text-lg text-ink truncate">
                  {game.title}
                </h2>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={onToggleMute}
                aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
                className="p-2 rounded-lg border border-hairline bg-paper hover:bg-surface-muted text-ink cursor-pointer"
              >
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={handleToggleFullscreen}
                aria-label="Phóng to toàn màn hình"
                className="p-2 rounded-lg border border-hairline bg-paper hover:bg-surface-muted text-ink cursor-pointer"
              >
                <Maximize2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Active Game Stage */}
        <div
          className={`flex-1 flex flex-col justify-center ${
            isFullscreen ? 'min-h-0 p-2 sm:p-4 overflow-hidden' : 'px-4 sm:px-7 py-4 sm:py-5 overflow-y-auto'
          }`}
        >
          <AutoZoomFullscreenFrame
            enabled={isFullscreen}
            preferredWidth={Boolean(MP_3D_MAP[game.id] || PARTY_4P_MAP[game.id] || game.id === 'noi-4') ? 960 : 720}
            resetKey={`${game.id}-${round.roundIndex}-${connectFour3D}`}
          >
            {renderPlayableGame()}
          </AutoZoomFullscreenFrame>
        </div>

        {/* Result Recorder Footer */}
        {!isFullscreen && (
          <div className="px-4 sm:px-6 py-4 border-t border-hairline bg-surface shrink-0">
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-ink inline-flex items-center gap-1.5">
                  <Trophy className="w-3.5 h-3.5 text-accent" />
                  <span>
                    {autoDetectedMsg ?? 'Chốt kết quả vòng đấu để cộng điểm vào bảng xếp hạng:'}
                  </span>
                </span>
                <span className="text-ink-muted font-mono hidden md:inline">
                  {participants
                    .map((p, idx) => `${p.name}: ${idx === 0 && participants.length === 2 ? 'WASD' : p.moveKeys}`)
                    .join(' · ')}
                </span>
              </div>

              {participants.length === 2 && p0 && p1 ? (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setIsDraw(false);
                        setOrderedIds([p0.id, p1.id]);
                      }}
                      className={`px-3.5 py-2 rounded-lg border text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        !isDraw && orderedIds[0] === p0.id
                          ? 'bg-ink text-paper border-ink'
                          : 'bg-paper text-ink border-hairline hover:bg-surface-muted'
                      }`}
                    >
                      <span
                        className="inline-block w-2.5 h-2.5 rounded-full mr-2"
                        style={{backgroundColor: p0.colorHex}}
                      />
                      {p0.name} thắng (+3đ)
                    </button>

                    <button
                      type="button"
                      onClick={() => setIsDraw(true)}
                      className={`px-3.5 py-2 rounded-lg border text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        isDraw
                          ? 'bg-ink text-paper border-ink'
                          : 'bg-paper text-ink border-hairline hover:bg-surface-muted'
                      }`}
                    >
                      Hòa (+1đ)
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setIsDraw(false);
                        setOrderedIds([p1.id, p0.id]);
                      }}
                      className={`px-3.5 py-2 rounded-lg border text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        !isDraw && orderedIds[0] === p1.id
                          ? 'bg-ink text-paper border-ink'
                          : 'bg-paper text-ink border-hairline hover:bg-surface-muted'
                      }`}
                    >
                      <span
                        className="inline-block w-2.5 h-2.5 rounded-full mr-2"
                        style={{backgroundColor: p1.colorHex}}
                      />
                      {p1.name} thắng (+3đ)
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => onCompleteRound(round.roundIndex, orderedIds, isDraw)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Check className="w-4 h-4" />
                    <span>Xác nhận & Cộng điểm</span>
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                    {orderedIds.map((playerId, rankSlot) => {
                      const assigned = participants.find((p) => p.id === playerId);
                      const pts = pointsTable[rankSlot] ?? 0;
                      return (
                        <div
                          key={rankSlot}
                          className={`rounded-lg border p-2.5 bg-paper flex flex-col gap-1.5 ${
                            isDraw ? 'opacity-50' : 'border-hairline'
                          }`}
                        >
                          <div className="flex items-center justify-between text-xs font-mono">
                            <span className="font-bold text-ink">Hạng {rankSlot + 1}</span>
                            <span className="text-accent font-semibold">+{pts}đ</span>
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {participants.map((candidate) => {
                              const active = assigned?.id === candidate.id && !isDraw;
                              return (
                                <button
                                  key={candidate.id}
                                  type="button"
                                  onClick={() => assignPlacement(rankSlot, candidate.id)}
                                  className={`px-2 py-1 rounded text-xs font-semibold border cursor-pointer transition-colors ${
                                    active
                                      ? 'bg-ink text-paper border-ink'
                                      : 'bg-surface text-ink border-hairline hover:bg-surface-muted'
                                  }`}
                                >
                                  {candidate.name}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => setIsDraw((prev) => !prev)}
                      className={`px-3.5 py-2 rounded-lg border text-xs font-semibold cursor-pointer whitespace-nowrap ${
                        isDraw
                          ? 'bg-ink text-paper border-ink'
                          : 'bg-paper text-ink border-hairline hover:bg-surface-muted'
                      }`}
                    >
                      {isDraw ? 'Đang chọn: Hòa cả bàn (+1đ)' : 'Tính hòa tất cả (+1đ mỗi người)'}
                    </button>

                    <button
                      type="button"
                      onClick={() => onCompleteRound(round.roundIndex, orderedIds, isDraw)}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Check className="w-4 h-4" />
                      <span>Xác nhận & Cộng điểm</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
