import {useCallback, useEffect, useRef, useState} from 'react';
import {ArrowLeft, Check, ExternalLink, GraduationCap, Heart, Maximize2, Minimize2, Share2, Shuffle, Tag, ThumbsUp, Volume2, VolumeX} from 'lucide-react';
import {formatCompactCount} from '../utils/gameRanking';
import {buildAppUrl, SITE_CANONICAL_URL} from '../utils/siteRoutes';
import {AutoZoomFullscreenFrame} from './AutoZoomFullscreenFrame';
import {ClassroomStudio} from './ClassroomStudio';
import {ExternalEmbedStage} from './ExternalEmbedStage';
import {GameCoverMedia} from './GameIllustrations';
import {formatScore} from '../data/games';
import {MINI_100_MAP} from '../data/mini100';
import {MINI_200_MAP} from '../data/mini200';
import {MINI_300_MAP, THREE_UPGRADE_MAP} from '../data/mini300';
import {AirConditioner3DGame} from '../games/AirConditioner3DGame';
import {BlindBoxGame} from '../games/BlindBoxGame';
import {BubbleWrapGame} from '../games/BubbleWrapGame';
import {ButterSliceGame} from '../games/ButterSliceGame';
import {CatchCatGame} from '../games/CatchCatGame';
import {ChessGame} from '../games/ChessGame';
import {ColorMatchGame} from '../games/ColorMatchGame';
import {ConnectFour3DGame} from '../games/ConnectFour3DGame';
import {ConnectFourGame} from '../games/ConnectFourGame';
import {CountMoneyGame} from '../games/CountMoneyGame';
import {DeskFan3DGame} from '../games/DeskFan3DGame';
import {DinoRun3DGame} from '../games/DinoRun3DGame';
import {DinoRunGame} from '../games/DinoRunGame';
import {FlappyBird3DGame} from '../games/FlappyBird3DGame';
import {FlappyBirdGame} from '../games/FlappyBirdGame';
import {Game2048} from '../games/Game2048';
import {MechKeyboardGame} from '../games/MechKeyboardGame';
import {MemoryGame} from '../games/MemoryGame';
import {PopItGame} from '../games/PopItGame';
import {PopUp3DGame} from '../games/PopUp3DGame';
import {RainWindowAsmrGame} from '../games/RainWindowAsmrGame';
import {ReactionGame} from '../games/ReactionGame';
import {RubiksCubeGame} from '../games/RubiksCubeGame';
import {Snake3DGame} from '../games/Snake3DGame';
import {SnakeGame} from '../games/SnakeGame';
import {SoapCarvingGame} from '../games/SoapCarvingGame';
import {SpinWheelGame} from '../games/SpinWheelGame';
import {SquishyGame} from '../games/SquishyGame';
import {SwatFlyGame} from '../games/SwatFlyGame';
import {TicTacToeGame} from '../games/TicTacToeGame';
import {UselessButtonGame} from '../games/UselessButtonGame';
import {WindowClean3DGame} from '../games/WindowClean3DGame';
import {WoodblockChimeGame} from '../games/WoodblockChimeGame';
import {CatapultPhysicsGame} from '../games/CatapultPhysicsGame';
import {WhackAMoleGame} from '../games/WhackAMoleGame';
import {PianoTilesGame} from '../games/PianoTilesGame';
import {AdvancedMemoryGame} from '../games/AdvancedMemoryGame';
import {SlotMachineGame} from '../games/SlotMachineGame';
import {ColorSwitchGame} from '../games/ColorSwitchGame';
import {PaperPlaneGame} from '../games/PaperPlaneGame';
import {ZenGardenGame} from '../games/ZenGardenGame';
import {BubbleShooterGame} from '../games/BubbleShooterGame';
import {TowerStackerGame} from '../games/TowerStackerGame';
import {ArcadePack} from '../games/pack/ArcadePack';
import {PuzzlePack} from '../games/pack/PuzzlePack';
import {RandomPack} from '../games/pack/RandomPack';
import {ReactionPack} from '../games/pack/ReactionPack';
import {VisualPack} from '../games/pack/VisualPack';
import {DrawingPack} from '../games/pack2/DrawingPack';
import {LogicPack} from '../games/pack2/LogicPack';
import {PhysicsPack} from '../games/pack2/PhysicsPack';
import {Reflex2Pack} from '../games/pack2/Reflex2Pack';
import {ToysPack} from '../games/pack2/ToysPack';
import {Asmr2Pack} from '../games/pack3/Asmr2Pack';
import {LuckPack} from '../games/pack3/LuckPack';
import {ARCADE_3D_MAP, ArcadePhysics3D} from '../games/ArcadePhysics3D';
import {ThreeToys3D} from '../games/ThreeToys3D';
import {TWO_PLAYER_MAP, TwoPlayerArena} from '../games/multiplayer/TwoPlayerArena';
import {MP_3D_MAP} from '../data/multiplayer3D';
import {Multiplayer3DArena} from '../games/multiplayer3d/Multiplayer3DArena';
import {PARTY_4P_MAP} from '../data/party4P3D';
import {Party3DArena} from '../games/party3d/Party3DArena';
import {ASMR_3D_MAP} from '../games/asmr3d/types';
import {Asmr3DStage} from '../games/asmr3d/Asmr3DStage';
import {ClassroomRaceGame} from '../games/classroom/ClassroomRaceGame';
import {
  ClassroomBallDropGame,
  ClassroomClawMachineGame,
  ClassroomFishingGame,
  ClassroomSpinWheelGame,
} from '../games/classroom/ClassroomNamePickers';
import {ClassroomCardDraw3D} from '../games/classroom/ClassroomCardDraw3D';
import {
  ClassroomBingoGame,
  ClassroomDiceRollerGame,
  ClassroomMultipleChoiceGame,
  ClassroomSpacebarClickerGame,
  ClassroomTeamGeneratorGame,
} from '../games/classroom/ClassroomInteractiveTools';
import {EduRandomDrawer} from '../games/classroom/EduRandomDrawer';
import {EduFlashcards} from '../games/classroom/EduFlashcards';
import {EduWordSearch} from '../games/classroom/EduWordSearch';
import {EduMatchingPairs} from '../games/classroom/EduMatchingPairs';
import {EduWordScramble} from '../games/classroom/EduWordScramble';
import {EduTimerScoreboard} from '../games/classroom/EduTimerScoreboard';
import {VN99_MAP} from '../data/vn99Games';
import {Vn3DGames} from '../games/vn99/Vn3DGames';
import {VnRelaxGames} from '../games/vn99/VnRelaxGames';
import {VnReflexGames} from '../games/vn99/VnReflexGames';
import {VnPhysicsAndOfficeGames} from '../games/vn99/VnPhysicsAndOfficeGames';
import type {GameMeta} from '../types';

interface GameStageProps {
  game: GameMeta;
  baseUrl?: string;
  relatedGames?: GameMeta[];
  highScore: number | undefined;
  isFavorite: boolean;
  isLiked: boolean;
  likeCount: number;
  playCount: number;
  muted: boolean;
  onClose: () => void;
  onToggleFavorite: (id: string) => void;
  onToggleLike: (id: string) => void;
  onToggleMute: () => void;
  onScore: (gameId: string, score: number, direction?: 'higher' | 'lower') => void;
  onPlayStart: (gameId: string) => void;
  onPickAnother: () => void;
  onSelectGame?: (gameId: string) => void;
  onSelectTag?: (tag: string) => void;
  classroomUiMode?: 'classroom' | 'game';
  onSwitchClassroomUiMode?: (mode: 'classroom' | 'game') => void;
  onSelectClassroomTool?: (gameId: string) => void;
}

export function GameStage({
  game,
  baseUrl = '/',
  relatedGames = [],
  highScore,
  isFavorite,
  isLiked,
  likeCount,
  playCount,
  muted,
  onClose,
  onToggleFavorite,
  onToggleLike,
  onToggleMute,
  onScore,
  onPlayStart,
  onPickAnother,
  onSelectGame,
  onSelectTag,
  classroomUiMode = 'classroom',
  onSwitchClassroomUiMode,
  onSelectClassroomTool,
}: GameStageProps) {
  const [view3D, setView3D] = useState(true);
  const [is2P, setIs2P] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [relatedPage, setRelatedPage] = useState(0);
  const stageRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setRelatedPage(0);
  }, [game.id]);

  const visibleRelatedGames = (() => {
    if (relatedGames.length <= 8) return relatedGames;
    const start = (relatedPage * 8) % relatedGames.length;
    const out: GameMeta[] = [];
    for (let i = 0; i < 8; i++) {
      out.push(relatedGames[(start + i) % relatedGames.length]);
    }
    return out;
  })();

  const twoPlayerMode = TWO_PLAYER_MAP[game.id];
  const canonicalGameUrl = `${SITE_CANONICAL_URL.replace(/\/+$/, '')}/${game.id}`;
  const shareGameUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${buildAppUrl(`/${game.id}`, baseUrl)}`
      : canonicalGameUrl;

  const handleCopyShareLink = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(shareGameUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      setCopiedLink(false);
    }
  }, [shareGameUrl]);

  useEffect(() => {
    setView3D(game.id !== 'vong-quay');
    setIs2P(false);
    setCopiedLink(false);
  }, [game.id]);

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

  useEffect(() => {
    if (!isFullscreen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (document.fullscreenElement) {
          document.exitFullscreen?.().catch(() => {});
        }
        setIsFullscreen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isFullscreen]);

  const onScoreRef = useRef(onScore);
  const onPlayStartRef = useRef(onPlayStart);
  onScoreRef.current = onScore;
  onPlayStartRef.current = onPlayStart;

  const handleScore = useCallback(
    (score: number, direction?: 'higher' | 'lower') => {
      onScoreRef.current(game.id, score, direction ?? game.scoreDirection);
    },
    [game.id, game.scoreDirection],
  );

  const handlePlayStart = useCallback(() => {
    onPlayStartRef.current(game.id);
  }, [game.id]);

  const commonProps = {
    muted,
    highScore,
    onScore: handleScore,
    onPlayStart: handlePlayStart,
  };

  const renderGame = () => {
    if (game.externalUrl) {
      return (
        <ExternalEmbedStage
          game={game}
          isFullscreen={isFullscreen}
          onOpenExternal={() => onPlayStart(game.id)}
        />
      );
    }

    if (twoPlayerMode && is2P) {
      return <TwoPlayerArena mode={twoPlayerMode} {...commonProps} />;
    }

    const vn99Spec = VN99_MAP.get(game.id);
    if (vn99Spec) {
      if (vn99Spec.engine === '3d') return <Vn3DGames gameId={game.id} {...commonProps} />;
      if (vn99Spec.engine === 'relax') return <VnRelaxGames gameId={game.id} {...commonProps} />;
      if (vn99Spec.engine === 'reflex') return <VnReflexGames gameId={game.id} {...commonProps} />;
      return <VnPhysicsAndOfficeGames gameId={game.id} {...commonProps} />;
    }

    const mp3dMode = MP_3D_MAP[game.id];
    if (mp3dMode) {
      return <Multiplayer3DArena mode={mp3dMode} {...commonProps} />;
    }

    const party4PMode = PARTY_4P_MAP[game.id];
    if (party4PMode) {
      return <Party3DArena mode={party4PMode} playerCount={4} {...commonProps} />;
    }

    const arcade3D = ARCADE_3D_MAP[game.id];
    if (arcade3D) {
      return <ArcadePhysics3D mode={arcade3D} {...commonProps} />;
    }

    const asmr3DMode = ASMR_3D_MAP[game.id];
    if (asmr3DMode) {
      return <Asmr3DStage mode={asmr3DMode} {...commonProps} />;
    }

    const toy3D = THREE_UPGRADE_MAP[game.id];
    if (toy3D) {
      return <ThreeToys3D config={toy3D} {...commonProps} />;
    }

    if (game.id === 'm-044') {
      return <Snake3DGame {...commonProps} />;
    }
    if (game.id === 'm-042') {
      return <FlappyBird3DGame {...commonProps} />;
    }

    const miniMeta = MINI_100_MAP.get(game.id);
    if (miniMeta) {
      switch (miniMeta.pack) {
        case 'reaction':
          return <ReactionPack num={miniMeta.num} {...commonProps} />;
        case 'puzzle':
          return <PuzzlePack num={miniMeta.num} {...commonProps} />;
        case 'arcade':
          return <ArcadePack num={miniMeta.num} {...commonProps} />;
        case 'visual':
          return <VisualPack num={miniMeta.num} {...commonProps} />;
        case 'random':
          return <RandomPack num={miniMeta.num} {...commonProps} />;
      }
    }

    const mini2Meta = MINI_200_MAP.get(game.id);
    if (mini2Meta) {
      switch (mini2Meta.pack) {
        case 'reflex2':
          return <Reflex2Pack num={mini2Meta.num} {...commonProps} />;
        case 'physics':
          return <PhysicsPack num={mini2Meta.num} {...commonProps} />;
        case 'logic':
          return <LogicPack num={mini2Meta.num} {...commonProps} />;
        case 'drawing':
          return <DrawingPack num={mini2Meta.num} {...commonProps} />;
        case 'toys':
          return <ToysPack num={mini2Meta.num} {...commonProps} />;
      }
    }

    const mini3Meta = MINI_300_MAP.get(game.id);
    if (mini3Meta) {
      switch (mini3Meta.pack) {
        case 'luck':
          return <LuckPack num={mini3Meta.num} {...commonProps} />;
        case 'asmr2':
          return <Asmr2Pack num={mini3Meta.num} {...commonProps} />;
      }
    }

    switch (game.id) {
      case 'bam-nut-vo-tri':
        return <UselessButtonGame {...commonProps} />;
      case 'bat-meo':
        return <CatchCatGame {...commonProps} />;
      case 'ran-san-moi':
        return (
          <div className="w-full flex flex-col gap-3">
            <div className="flex justify-center">
              <div className="inline-flex rounded-lg bg-surface-muted p-0.5 border border-hairline">
                <button
                  type="button"
                  onClick={() => setView3D(true)}
                  className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${view3D ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted hover:text-ink'}`}
                >
                  Chế độ 3D
                </button>
                <button
                  type="button"
                  onClick={() => setView3D(false)}
                  className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${!view3D ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted hover:text-ink'}`}
                >
                  Bản cổ điển
                </button>
              </div>
            </div>
            {view3D ? <Snake3DGame {...commonProps} /> : <SnakeGame {...commonProps} />}
          </div>
        );
      case 'hop-nhat-2048':
        return <Game2048 {...commonProps} />;
      case 'phan-xa':
        return <ReactionGame {...commonProps} />;
      case 'lat-hinh':
        return <MemoryGame {...commonProps} />;
      case 'vong-quay':
        return (
          <div className="w-full flex flex-col gap-3">
            <div className="flex justify-center">
              <div className="inline-flex rounded-lg bg-surface-muted p-0.5 border border-hairline">
                <button
                  type="button"
                  onClick={() => setView3D(false)}
                  className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${!view3D ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted hover:text-ink'}`}
                >
                  Tùy chỉnh ô
                </button>
                <button
                  type="button"
                  onClick={() => setView3D(true)}
                  className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${view3D ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted hover:text-ink'}`}
                >
                  Vòng quay 3D
                </button>
              </div>
            </div>
            {view3D ? (
              <ThreeToys3D config={{mode: 'wheel', variant: 'default', label: 'Vòng quay 3D'}} {...commonProps} />
            ) : (
              <SpinWheelGame {...commonProps} />
            )}
          </div>
        );
      case 'doan-mau':
        return <ColorMatchGame {...commonProps} />;
      case 'dap-ruoi':
        return <SwatFlyGame {...commonProps} />;
      case 'dem-tien':
        return <CountMoneyGame {...commonProps} />;
      case 'co-caro':
        return <TicTacToeGame {...commonProps} />;
      case 'noi-4':
        return (
          <div className="w-full flex flex-col gap-3">
            <div className="flex justify-center">
              <div className="inline-flex rounded-lg bg-surface-muted p-0.5 border border-hairline">
                <button
                  type="button"
                  onClick={() => setView3D(true)}
                  className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${view3D ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted hover:text-ink'}`}
                >
                  Chế độ 3D
                </button>
                <button
                  type="button"
                  onClick={() => setView3D(false)}
                  className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${!view3D ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted hover:text-ink'}`}
                >
                  Bản cổ điển
                </button>
              </div>
            </div>
            {view3D ? <ConnectFour3DGame {...commonProps} /> : <ConnectFourGame {...commonProps} />}
          </div>
        );
      case 'co-vua':
        return <ChessGame {...commonProps} />;
      case 'xoay-rubik':
        return <RubiksCubeGame {...commonProps} />;
      case 'chim-nhay-ong':
        return (
          <div className="w-full flex flex-col gap-3">
            <div className="flex justify-center">
              <div className="inline-flex rounded-lg bg-surface-muted p-0.5 border border-hairline">
                <button
                  type="button"
                  onClick={() => setView3D(true)}
                  className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${view3D ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted hover:text-ink'}`}
                >
                  Chế độ 3D
                </button>
                <button
                  type="button"
                  onClick={() => setView3D(false)}
                  className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${!view3D ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted hover:text-ink'}`}
                >
                  Bản cổ điển
                </button>
              </div>
            </div>
            {view3D ? <FlappyBird3DGame {...commonProps} /> : <FlappyBirdGame {...commonProps} />}
          </div>
        );
      case 'khung-long-chrome':
        return (
          <div className="w-full flex flex-col gap-3">
            <div className="flex justify-center">
              <div className="inline-flex rounded-lg bg-surface-muted p-0.5 border border-hairline">
                <button
                  type="button"
                  onClick={() => setView3D(true)}
                  className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${view3D ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted hover:text-ink'}`}
                >
                  Chế độ 3D
                </button>
                <button
                  type="button"
                  onClick={() => setView3D(false)}
                  className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${!view3D ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted hover:text-ink'}`}
                >
                  Bản cổ điển
                </button>
              </div>
            </div>
            {view3D ? <DinoRun3DGame {...commonProps} /> : <DinoRunGame {...commonProps} />}
          </div>
        );
      case 'quat-3d':
        return <DeskFan3DGame {...commonProps} />;
      case 'dieu-hoa-3d':
        return <AirConditioner3DGame {...commonProps} />;
      case 'lau-cua-so-3d':
        return <WindowClean3DGame {...commonProps} />;
      case 'pop-up-3d':
        return <PopUp3DGame {...commonProps} />;
      case 'bop-bong-bong':
        return <BubbleWrapGame {...commonProps} />;
      case 'phim-co-asmr':
        return <MechKeyboardGame {...commonProps} />;
      case 'cat-xa-phong':
        return (
          <div className="w-full flex flex-col gap-3">
            <div className="flex justify-center">
              <div className="inline-flex rounded-lg bg-surface-muted p-0.5 border border-hairline">
                <button
                  type="button"
                  onClick={() => setView3D(true)}
                  className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${view3D ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted hover:text-ink'}`}
                >
                  Chế độ 3D
                </button>
                <button
                  type="button"
                  onClick={() => setView3D(false)}
                  className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${!view3D ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted hover:text-ink'}`}
                >
                  Bản cổ điển
                </button>
              </div>
            </div>
            {view3D ? (
              <ThreeToys3D config={{mode: 'soap', label: 'Cắt Xà Phòng 3D'}} {...commonProps} />
            ) : (
              <SoapCarvingGame {...commonProps} />
            )}
          </div>
        );
      case 'mua-cua-so-asmr':
        return <RainWindowAsmrGame {...commonProps} />;
      case 'chuong-gio-asmr':
        return (
          <div className="w-full flex flex-col gap-3">
            <div className="flex justify-center">
              <div className="inline-flex rounded-lg bg-surface-muted p-0.5 border border-hairline">
                <button
                  type="button"
                  onClick={() => setView3D(true)}
                  className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${view3D ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted hover:text-ink'}`}
                >
                  Chuông 3D
                </button>
                <button
                  type="button"
                  onClick={() => setView3D(false)}
                  className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${!view3D ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted hover:text-ink'}`}
                >
                  Bản cổ điển
                </button>
              </div>
            </div>
            {view3D ? (
              <ThreeToys3D config={{mode: 'bowl', label: 'Chuông Bát Đồng 3D'}} {...commonProps} />
            ) : (
              <WoodblockChimeGame {...commonProps} />
            )}
          </div>
        );
      case 'pop-it-asmr':
        return <PopItGame {...commonProps} />;
      case 'squishy-asmr':
        return (
          <div className="w-full flex flex-col gap-3">
            <div className="flex justify-center">
              <div className="inline-flex rounded-lg bg-surface-muted p-0.5 border border-hairline">
                <button
                  type="button"
                  onClick={() => setView3D(true)}
                  className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${view3D ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted hover:text-ink'}`}
                >
                  Chế độ 3D
                </button>
                <button
                  type="button"
                  onClick={() => setView3D(false)}
                  className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${!view3D ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted hover:text-ink'}`}
                >
                  Bản cổ điển
                </button>
              </div>
            </div>
            {view3D ? (
              <Asmr3DStage mode="squish" {...commonProps} />
            ) : (
              <SquishyGame {...commonProps} />
            )}
          </div>
        );
      case 'butter-slice-asmr':
        return <ButterSliceGame {...commonProps} />;
      case 'blind-box-asmr':
        return <BlindBoxGame {...commonProps} />;
      case 'ban-phao-thun':
        return <CatapultPhysicsGame {...commonProps} />;
      case 'dap-chu-chuot':
        return <WhackAMoleGame {...commonProps} />;
      case 'piano-tiles':
        return <PianoTilesGame {...commonProps} />;
      case 'lat-hinh-sieu-toc':
        return <AdvancedMemoryGame {...commonProps} />;
      case 'may-quay-slot':
        return <SlotMachineGame {...commonProps} />;
      case 'doi-mau-xoay':
        return <ColorSwitchGame {...commonProps} />;
      case 'phi-thuyen-giay':
        return <PaperPlaneGame {...commonProps} />;
      case 'vuon-cat-zen':
        return <ZenGardenGame {...commonProps} />;
      case 'ban-bong-nuoc':
        return <BubbleShooterGame {...commonProps} />;
      case 'xep-tang-nha':
        return <TowerStackerGame {...commonProps} />;
      case 'cls-duck-race':
        return <ClassroomRaceGame mode="duck" {...commonProps} />;
      case 'cls-turtle-race':
        return <ClassroomRaceGame mode="turtle" {...commonProps} />;
      case 'cls-balloon-pop':
        return <ClassroomRaceGame mode="balloon" {...commonProps} />;
      case 'cls-spaceship-race':
        return <ClassroomRaceGame mode="spaceship" {...commonProps} />;
      case 'cls-spin-wheel':
        return <ClassroomSpinWheelGame {...commonProps} />;
      case 'cls-student-picker':
        return <ClassroomCardDraw3D {...commonProps} />;
      case 'cls-ball-drop':
        return <ClassroomBallDropGame {...commonProps} />;
      case 'cls-claw-machine':
        return <ClassroomClawMachineGame {...commonProps} />;
      case 'cls-fishing-game':
        return <ClassroomFishingGame {...commonProps} />;
      case 'cls-bingo-generator':
        return <ClassroomBingoGame {...commonProps} />;
      case 'cls-spacebar-clicker':
        return <ClassroomSpacebarClickerGame {...commonProps} />;
      case 'cls-team-generator':
        return <ClassroomTeamGeneratorGame {...commonProps} />;
      case 'cls-multiple-choice':
        return <ClassroomMultipleChoiceGame {...commonProps} />;
      case 'cls-dice-roller':
        return <ClassroomDiceRollerGame {...commonProps} />;
      case 'cls-random-drawer':
        return <EduRandomDrawer {...commonProps} />;
      case 'cls-flashcards':
        return <EduFlashcards {...commonProps} />;
      case 'cls-word-search':
        return <EduWordSearch {...commonProps} />;
      case 'cls-matching-pairs':
        return <EduMatchingPairs {...commonProps} />;
      case 'cls-anagram-scramble':
        return <EduWordScramble {...commonProps} />;
      case 'cls-classroom-timer':
        return <EduTimerScoreboard {...commonProps} />;
      default:
        return null;
    }
  };

  const isWideStage =
    Boolean(game.externalUrl) ||
    game.id.startsWith('cls-') ||
    game.id === 'quat-3d' ||
    game.id === 'dieu-hoa-3d' ||
    game.id === 'lau-cua-so-3d' ||
    game.id === 'pop-up-3d' ||
    game.id === 'xoay-rubik' ||
    game.id === 'bam-nut-vo-tri' ||
    game.id === 'phim-co-asmr' ||
    game.id === 'mua-cua-so-asmr' ||
    game.id === 'blind-box-asmr' ||
    game.id === 'noi-4' ||
    game.id === 'ran-san-moi' ||
    game.id === 'chim-nhay-ong' ||
    game.id === 'khung-long-chrome' ||
    game.id === 'm-042' ||
    game.id === 'm-044' ||
    Boolean(ARCADE_3D_MAP[game.id]) ||
    Boolean(MP_3D_MAP[game.id]) ||
    Boolean(PARTY_4P_MAP[game.id]) ||
    Boolean(VN99_MAP.get(game.id));

  // Classroom tools launch inside ClassroomStudio when in 'classroom' mode, or normal GameStage when in 'game' mode
  if (game.category === 'lop-hoc' && classroomUiMode === 'classroom') {
    return (
      <ClassroomStudio
        game={game}
        baseUrl={baseUrl}
        relatedGames={relatedGames.slice(0, 4)}
        isFavorite={isFavorite}
        muted={muted}
        onClose={onClose}
        onSelectGame={(nextId) => {
          if (onSelectClassroomTool) {
            onSelectClassroomTool(nextId);
          } else if (onSelectGame) {
            onSelectGame(nextId);
          }
        }}
        onSwitchToGameUi={onSwitchClassroomUiMode ? () => onSwitchClassroomUiMode('game') : undefined}
        onToggleFavorite={onToggleFavorite}
        onToggleMute={onToggleMute}
        onPlayStart={onPlayStart}
      >
        {renderGame()}
      </ClassroomStudio>
    );
  }

  return (
    <section
      aria-label={`Trang trò chơi ${game.title}`}
      className={
        isFullscreen
          ? 'fixed inset-0 z-50 w-screen h-screen bg-[#181715]'
          : 'max-w-7xl mx-auto px-4 sm:px-8 pt-6 sm:pt-8 pb-20'
      }
    >
      {/* Breadcrumb bar on dedicated page */}
      {!isFullscreen && (
        <div className="flex flex-wrap items-center justify-between gap-3 pb-5 mb-6 border-b border-hairline">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink hover:text-accent transition-colors cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Quay lại danh sách</span>
          </button>

          <nav aria-label="Đường dẫn trò chơi" className="flex items-center gap-2 text-xs text-ink-muted min-w-0">
            <a
              href={buildAppUrl('/', baseUrl)}
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) {
                  e.preventDefault();
                  onClose();
                }
              }}
              className="hover:text-ink hover:underline underline-offset-4 shrink-0"
            >
              Trang chủ
            </a>
            <span aria-hidden="true">/</span>
            <span className="truncate">{game.categoryLabel}</span>
            <span aria-hidden="true">/</span>
            <span className="text-ink font-medium truncate">{game.title}</span>
          </nav>
        </div>
      )}

      <div
        ref={stageRef}
        className={`w-full flex flex-col overflow-hidden relative ${
          isFullscreen
            ? `h-screen min-h-screen max-w-none rounded-none border-0 ${
                game.externalUrl ? 'bg-[#181715]' : 'bg-paper'
              }`
            : 'bg-paper rounded-2xl border border-hairline'
        }`}
      >
        {isFullscreen && (
          <button
            type="button"
            onClick={handleToggleFullscreen}
            aria-label="Thoát toàn màn hình"
            title="Thu nhỏ (Esc)"
            className="absolute top-3 right-3 z-30 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-ink/75 hover:bg-ink text-white/95 hover:text-white backdrop-blur-sm border border-white/15 text-xs font-medium shadow-md transition-colors cursor-pointer whitespace-nowrap"
          >
            <Minimize2 className="w-3.5 h-3.5" />
            <span>Thu nhỏ</span>
          </button>
        )}

        {/* Dedicated Page Game Header */}
        {!isFullscreen && (
          <div className="shrink-0 flex flex-col lg:flex-row lg:items-center justify-between gap-4 px-5 py-4 border-b border-hairline bg-surface">
            <div className="min-w-0">
              <h1 className="font-display font-bold text-2xl sm:text-3xl text-ink tracking-tight leading-tight">
                {game.title}
              </h1>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-muted mt-1">
                <span>{game.categoryLabel}</span>
                <span aria-hidden="true">·</span>
                <span>{game.externalUrl ? `Nguồn: ${game.sourceLabel}` : game.duration}</span>
                {playCount > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums font-medium text-ink">
                      {formatCompactCount(playCount)} lượt chơi
                    </span>
                  </>
                )}
                {!game.externalUrl && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      {highScore !== undefined && highScore > 0
                        ? `Kỷ lục: ${formatScore(highScore, game.scoreUnit)}`
                        : 'Chưa có kỷ lục'}
                    </span>
                  </>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {game.category === 'lop-hoc' && onSwitchClassroomUiMode && (
                <button
                  type="button"
                  onClick={() => onSwitchClassroomUiMode('classroom')}
                  aria-label="Chuyển sang giao diện Lớp học"
                  title="Chuyển sang UI Lớp học"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#99d5ce] bg-[#e6f4f2] hover:bg-[#d5ece9] text-[#0f766e] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                >
                  <GraduationCap className="w-3.5 h-3.5 shrink-0" />
                  <span>UI Lớp học</span>
                </button>
              )}
              {game.externalUrl && (
                <a
                  href={game.externalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => onPlayStart(game.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-accent hover:bg-accent-hover text-white text-xs font-semibold transition-colors whitespace-nowrap"
                >
                  Mở tab mới
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
              <button
                type="button"
                onClick={() => onToggleLike(game.id)}
                aria-pressed={isLiked}
                aria-label={isLiked ? 'Bỏ like trò chơi' : 'Like trò chơi'}
                title={isLiked ? 'Bỏ like' : 'Like để đưa lên bảng xếp hạng'}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  isLiked
                    ? 'border-accent/40 bg-[#fdece8] text-accent'
                    : 'border-hairline bg-paper text-ink-muted hover:text-ink'
                }`}
              >
                <ThumbsUp className={`w-4 h-4 ${isLiked ? 'fill-current' : ''}`} />
                <span className="tabular-nums">{formatCompactCount(likeCount)}</span>
              </button>
              <button
                type="button"
                onClick={handleCopyShareLink}
                aria-label="Chia sẻ và sao chép đường dẫn trò chơi"
                title={copiedLink ? 'Đã sao chép đường dẫn' : 'Sao chép đường dẫn trò chơi'}
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-lg border border-hairline text-xs font-medium bg-paper text-ink-muted hover:text-ink hover:bg-surface-muted transition-colors cursor-pointer whitespace-nowrap"
              >
                {copiedLink ? <Check className="w-3.5 h-3.5 text-[#0f766e]" /> : <Share2 className="w-3.5 h-3.5" />}
                <span>{copiedLink ? 'Đã sao chép' : 'Chia sẻ'}</span>
              </button>
              <button
                type="button"
                onClick={() => onToggleFavorite(game.id)}
                aria-label={isFavorite ? 'Bỏ yêu thích' : 'Thêm vào yêu thích'}
                title={isFavorite ? 'Bỏ yêu thích' : 'Lưu vào Yêu thích'}
                className={`p-2 rounded-lg border border-hairline transition-colors cursor-pointer ${
                  isFavorite ? 'bg-[#fdece8] text-accent' : 'bg-paper text-ink-muted hover:text-ink'
                }`}
              >
                <Heart className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
              </button>
              {!game.externalUrl && (
                <button
                  type="button"
                  onClick={onToggleMute}
                  aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
                  className="p-2 rounded-lg border border-hairline bg-paper text-ink-muted hover:text-ink transition-colors cursor-pointer"
                >
                  {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>
              )}
              <button
                type="button"
                onClick={handleToggleFullscreen}
                aria-label="Toàn màn hình"
                title="Toàn màn hình"
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-lg border border-hairline text-xs font-medium bg-paper text-ink-muted hover:text-ink hover:bg-surface-muted transition-colors cursor-pointer whitespace-nowrap"
              >
                <Maximize2 className="w-4 h-4" />
                <span className="hidden sm:inline">Toàn màn hình</span>
              </button>
              <button
                type="button"
                onClick={onPickAnother}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-hairline bg-paper hover:bg-surface-muted text-xs font-medium text-ink transition-colors cursor-pointer whitespace-nowrap"
              >
                <Shuffle className="w-3.5 h-3.5" />
                Đổi trò
              </button>
            </div>
          </div>
        )}

        {/* 1P / 2P mode switcher when supported */}
        {!isFullscreen && twoPlayerMode && (
          <div className="shrink-0 px-5 pt-3 pb-1 flex justify-end">
            <div className="inline-flex rounded-lg bg-surface-muted p-0.5 border border-hairline">
              <button
                type="button"
                onClick={() => setIs2P(false)}
                className={`px-3 py-1 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
                  !is2P ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted hover:text-ink'
                }`}
              >
                1 người
              </button>
              <button
                type="button"
                onClick={() => setIs2P(true)}
                className={`px-3 py-1 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
                  is2P ? 'bg-accent text-white shadow-xs' : 'text-ink-muted hover:text-ink'
                }`}
              >
                2 người
              </button>
            </div>
          </div>
        )}

        {/* Active game surface */}
        <div
          className={`flex-1 min-h-0 flex flex-col ${
            isFullscreen
              ? 'p-0 overflow-hidden'
              : `p-3 sm:p-5 ${isWideStage || game.externalUrl ? '' : 'max-w-4xl mx-auto w-full'}`
          }`}
        >
          <div
            key={game.id}
            className={`w-full ${
              isFullscreen ? 'h-full flex-1 min-h-0 flex flex-col' : 'my-auto'
            }`}
          >
            {game.externalUrl ? (
              renderGame()
            ) : (
              <AutoZoomFullscreenFrame
                enabled={isFullscreen}
                preferredWidth={isWideStage ? 984 : 728}
                resetKey={`${game.id}-${is2P}-${view3D}`}
              >
                {renderGame()}
              </AutoZoomFullscreenFrame>
            )}
          </div>
        </div>
      </div>

      {/* Dedicated game info & instructions section */}
      {!isFullscreen && (
        <div className="mt-6 rounded-2xl border border-hairline bg-surface p-5 sm:p-7 space-y-3">
          <p className="text-sm sm:text-base text-ink leading-relaxed">{game.description}</p>
          <p className="text-sm text-ink-muted leading-relaxed">
            <strong className="font-semibold text-ink">Cách chơi: </strong>
            {game.howToPlay}
          </p>
          {game.tags && game.tags.length > 0 && (
            <div className="pt-2.5 border-t border-hairline flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-muted mr-0.5">
                <Tag className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
                <span>Tags:</span>
              </span>
              {game.tags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => onSelectTag?.(tag)}
                  aria-label={`Tìm trò chơi theo tag ${tag}`}
                  className="px-2.5 py-1 rounded-md border border-hairline bg-paper hover:bg-surface-muted hover:border-accent/50 hover:text-accent text-xs font-medium text-ink transition-colors cursor-pointer whitespace-nowrap"
                >
                  {tag}
                </button>
              ))}
            </div>
          )}
          {game.externalUrl && (
            <p className="text-xs text-ink-muted flex flex-wrap items-center gap-x-2 gap-y-1">
              <span>
                Đối với game từ trang website bên ngoài, chúng tôi chỉ thực hiện nhúng trang web gốc để chia sẻ, chúng tôi hoàn toàn không sao chép game.
              </span>
              {(game.sourceRepoUrl || game.collectionCredit) && (
                <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-0.5 text-ink">
                  {game.sourceRepoUrl && (
                    <a
                      href={game.sourceRepoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline underline-offset-2 hover:text-accent transition-colors"
                    >
                      Mã nguồn gốc
                    </a>
                  )}
                  {game.collectionCredit && (
                    <span>
                      {game.sourceRepoUrl ? '· ' : ''}Tổng hợp từ{' '}
                      <a
                        href={
                          game.collectionCredit === 'y8.com'
                            ? 'https://www.y8.com/'
                            : game.collectionCredit === 'st.8games.net'
                              ? 'https://st.8games.net/'
                              : game.collectionCredit === 'playpager.com'
                                ? 'https://playpager.com/'
                                : game.collectionCredit === 'onlinegames.io'
                                  ? 'https://www.onlinegames.io/'
                                  : game.collectionCredit === 'CoolDude2349/Offline-HTML-Games-Pack'
                                    ? 'https://github.com/CoolDude2349/Offline-HTML-Games-Pack'
                                    : 'https://github.com/leereilly/games'
                        }
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline underline-offset-2 hover:text-accent transition-colors"
                      >
                        {game.collectionCredit === 'y8.com' ||
                        game.collectionCredit === 'st.8games.net' ||
                        game.collectionCredit === 'playpager.com' ||
                        game.collectionCredit === 'onlinegames.io'
                          ? game.collectionCredit
                          : `github.com/${game.collectionCredit}`}
                      </a>
                    </span>
                  )}
                </span>
              )}
            </p>
          )}
        </div>
      )}

      {/* Related games section */}
      {!isFullscreen && visibleRelatedGames.length > 0 && (
        <section aria-labelledby="related-games-heading" className="mt-10 pt-8 border-t border-hairline">
          <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
            <div>
              <h2 id="related-games-heading" className="font-display text-xl sm:text-2xl font-bold text-ink tracking-tight scroll-mt-24">
                Trò chơi liên quan
              </h2>
              <p className="text-sm text-ink-muted mt-0.5">
                Cùng thể loại {game.categoryLabel} và lối chơi tương đồng
              </p>
            </div>
            {relatedGames.length > 8 && (
              <button
                type="button"
                onClick={() => setRelatedPage((p) => p + 1)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-hairline bg-surface text-xs font-semibold text-ink hover:border-accent/50 hover:text-accent transition-colors cursor-pointer whitespace-nowrap"
              >
                <Shuffle className="w-3.5 h-3.5" />
                <span>Đổi gợi ý</span>
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
            {visibleRelatedGames.map((rel) => {
              const relIsVn99 = Boolean(VN99_MAP.get(rel.id)?.is3D);
              const relIs3D = !relIsVn99 && (rel.duration.includes('3D') || rel.title.includes('3D'));
              const relIsMulti = Boolean(rel.supports4P || rel.supports2P || rel.category === 'hai-nguoi');
              return (
                <a
                  key={rel.id}
                  href={buildAppUrl(`/${rel.id}`, baseUrl)}
                  onClick={(e) => {
                    if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0 && onSelectGame) {
                      e.preventDefault();
                      onSelectGame(rel.id);
                    }
                  }}
                  className="group block rounded-xl border border-hairline bg-surface overflow-hidden hover:border-accent/50 transition-colors"
                >
                  <div className="relative aspect-[360/210] overflow-hidden" style={{backgroundColor: rel.bgTone}}>
                    <GameCoverMedia
                      gameId={rel.id}
                      coverImage={rel.coverImage}
                      title={rel.title}
                      className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                    />
                    {(relIs3D || relIsMulti) && (
                      <span className="absolute top-2 right-2 px-1.5 py-0.5 rounded bg-ink/85 text-paper text-[10px] font-bold tracking-wide">
                        {relIs3D ? '3D' : rel.supports4P ? '4 người' : '2 người'}
                      </span>
                    )}
                  </div>
                  <div className="p-3">
                    <p className="text-[11px] text-ink-muted mb-0.5 truncate">{rel.categoryLabel}</p>
                    <p className="font-display text-sm sm:text-base font-bold text-ink group-hover:text-accent transition-colors truncate">
                      {rel.title}
                    </p>
                  </div>
                </a>
              );
            })}
          </div>
        </section>
      )}
    </section>
  );
}
