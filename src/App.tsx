import {useCallback, useEffect, useMemo, useState} from 'react';
import {
  Brain,
  Dices,
  Disc3,
  ExternalLink,
  Flag,
  Gamepad2,
  GraduationCap,
  Headphones,
  Heart,
  LayoutGrid,
  Search,
  Shuffle,
  Smile,
  Sparkles,
  Trophy,
  Users,
  UsersRound,
  X,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import {BrandLogo} from './components/BrandLogo';
import {GameCoverMedia, HeroArcadeIllustration} from './components/GameIllustrations';
import {GameStage} from './components/GameStage';
import {SiteInfoPage} from './components/SiteInfoPage';
import {TournamentView} from './components/TournamentView';
import {CLASSROOM_GAMES, CLASSROOM_GROUPS} from './data/externalClassroomGames';
import {formatScore, GAMES} from './data/games';
import {loadProgress, resetProgress, saveProgress} from './lib/storage';
import type {GameProgress} from './lib/storage';
import type {ClassroomGroupId, FilterKey, GameMeta, SortKey} from './types';
import {matchesSearchQuery} from './utils/search';
import {
  getDocumentTitleForPage,
  getRouteConfig,
  resolveSitePageFromLocation,
  SITE_ROUTES,
  type SitePageId,
} from './utils/siteRoutes';

const CLASSROOM_GROUP_ICONS: Record<ClassroomGroupId, LucideIcon> = {
  'bai-hoc': GraduationCap,
  'dua-thu': Flag,
  'vong-quay': Disc3,
  'hoat-hinh': Sparkles,
  'tuong-tac': Gamepad2,
};

const FILTER_TABS: Array<{key: FilterKey; label: string; icon: LucideIcon}> = [
  {key: 'all', label: 'Tất cả', icon: LayoutGrid},
  {key: 'lop-hoc', label: 'Cho lớp học', icon: GraduationCap},
  {key: 'asmr', label: 'ASMR', icon: Headphones},
  {key: 'hai-nguoi', label: '2 người', icon: Users},
  {key: 'bon-nguoi', label: '4 người', icon: UsersRound},
  {key: 'vo-tri', label: 'Vô tri', icon: Smile},
  {key: 'phan-xa', label: 'Phản xạ', icon: Zap},
  {key: 'xep-hinh', label: 'Trí tuệ', icon: Brain},
  {key: 'may-rui', label: 'May rủi', icon: Dices},
  {key: 'favorites', label: 'Yêu thích', icon: Heart},
];

function shuffleGames<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function isTournamentLocation(pathname: string, hash = ''): boolean {
  const cleanPath = pathname.split('?')[0].split('#')[0].trim().replace(/\/+$/, '').toLowerCase();
  if (cleanPath === '/giai-dau') return true;
  if (hash.startsWith('#/')) {
    const cleanHash = hash.slice(1).split('?')[0].trim().replace(/\/+$/, '').toLowerCase();
    return cleanHash === '/giai-dau';
  }
  return false;
}

export default function App() {
  const [shuffledGames] = useState<GameMeta[]>(() => shuffleGames(GAMES));
  const [progress, setProgress] = useState<GameProgress>(() => loadProgress());
  const [filter, setFilter] = useState<FilterKey>('all');
  const [sortBy, setSortBy] = useState<SortKey>('featured');
  const [searchQuery, setSearchQuery] = useState('');
  const [visibleCount, setVisibleCount] = useState(24);
  const [activeGameId, setActiveGameId] = useState<string | null>(null);
  const [showTournament, setShowTournament] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? isTournamentLocation(window.location.pathname, window.location.hash)
      : false,
  );
  const [activePage, setActivePage] = useState<SitePageId | null>(() =>
    typeof window !== 'undefined'
      ? resolveSitePageFromLocation(window.location.pathname, window.location.hash)
      : null,
  );
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    document.title = showTournament
      ? 'Giải đấu 2–4 người — Game Vô Tri'
      : getDocumentTitleForPage(activePage);
  }, [activePage, showTournament]);

  useEffect(() => {
    const handlePopState = () => {
      setShowTournament(isTournamentLocation(window.location.pathname, window.location.hash));
      setActivePage(resolveSitePageFromLocation(window.location.pathname, window.location.hash));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const updateProgress = useCallback((updater: (prev: GameProgress) => GameProgress) => {
    setProgress((prev) => {
      const next = updater(prev);
      saveProgress(next);
      return next;
    });
  }, []);

  const handleScore = useCallback(
    (gameId: string, score: number, direction: 'higher' | 'lower' = 'higher') => {
      if (score <= 0) return;
      updateProgress((prev) => {
        const current = prev.highScores[gameId];
        const isBetter =
          current === undefined ||
          current <= 0 ||
          (direction === 'higher' ? score > current : score < current);
        if (!isBetter) return prev;
        return {
          ...prev,
          highScores: {...prev.highScores, [gameId]: score},
        };
      });
    },
    [updateProgress],
  );

  const handlePlayStart = useCallback(
    (gameId: string) => {
      updateProgress((prev) => ({
        ...prev,
        playCounts: {
          ...prev.playCounts,
          [gameId]: (prev.playCounts[gameId] || 0) + 1,
        },
      }));
    },
    [updateProgress],
  );

  const handleToggleFavorite = useCallback(
    (gameId: string) => {
      updateProgress((prev) => {
        const exists = prev.favorites.includes(gameId);
        return {
          ...prev,
          favorites: exists
            ? prev.favorites.filter((id) => id !== gameId)
            : [...prev.favorites, gameId],
        };
      });
    },
    [updateProgress],
  );

  const handleToggleMute = useCallback(() => {
    updateProgress((prev) => ({...prev, muted: !prev.muted}));
  }, [updateProgress]);

  const handlePickRandom = useCallback(
    (excludeId?: string | null) => {
      const pool = GAMES.filter((g) => g.id !== excludeId);
      const chosen = pool[Math.floor(Math.random() * pool.length)] || GAMES[0];
      setActiveGameId(chosen.id);
    },
    [],
  );

  const handleResetAll = () => {
    setProgress(resetProgress());
    setConfirmReset(false);
  };

  const navigateToTournament = useCallback(() => {
    setActiveGameId(null);
    setActivePage(null);
    setShowTournament(true);
    if (typeof window !== 'undefined') {
      if (window.location.pathname !== '/giai-dau') {
        window.history.pushState({tournament: true}, '', '/giai-dau');
      }
      window.scrollTo({top: 0, behavior: 'smooth'});
    }
  }, []);

  const navigateToPage = useCallback((pageId: SitePageId) => {
    const route = getRouteConfig(pageId);
    setActiveGameId(null);
    setShowTournament(false);
    setActivePage(pageId);
    if (typeof window !== 'undefined') {
      if (window.location.pathname !== route.path) {
        window.history.pushState({pageId}, '', route.path);
      }
      window.scrollTo({top: 0, behavior: 'smooth'});
    }
  }, []);

  const navigateToHome = useCallback((targetHash?: string) => {
    setShowTournament(false);
    setActivePage(null);
    if (typeof window !== 'undefined') {
      const nextUrl = targetHash ? `/${targetHash}` : '/';
      if (window.location.pathname !== '/' || window.location.hash !== (targetHash || '')) {
        window.history.pushState({pageId: null}, '', nextUrl);
      }
      if (!targetHash) {
        window.scrollTo({top: 0, behavior: 'smooth'});
      }
    }
  }, []);

  const navigateToFilter = (nextFilter: FilterKey) => {
    setFilter(nextFilter);
    setVisibleCount(24);
    if (activePage || showTournament) {
      setShowTournament(false);
      setActivePage(null);
      if (typeof window !== 'undefined') {
        window.history.pushState({pageId: null}, '', '/#danh-sach-game');
      }
      window.setTimeout(() => {
        const el = document.getElementById('danh-sach-game');
        el?.scrollIntoView({behavior: 'smooth', block: 'start'});
      }, 40);
      return;
    }
    const el = document.getElementById('danh-sach-game');
    if (el) {
      el.scrollIntoView({behavior: 'smooth', block: 'start'});
    }
  };

  const featuredGame = GAMES[0];

  const visibleGames = useMemo(() => {
    const q = searchQuery.trim();
    const list = shuffledGames.filter((game) => {
      if (filter === 'favorites' && !progress.favorites.includes(game.id)) return false;
      if (filter === 'hai-nguoi' && game.category !== 'hai-nguoi' && !game.supports2P) return false;
      if (filter === 'bon-nguoi' && !game.supports4P) return false;
      if (filter !== 'all' && filter !== 'favorites' && filter !== 'hai-nguoi' && filter !== 'bon-nguoi' && game.category !== filter) return false;
      if (q) {
        return matchesSearchQuery(q, [
          game.title,
          game.description,
          game.categoryLabel,
          game.sourceLabel,
        ]);
      }
      return true;
    });

    if (sortBy === 'most-played') {
      return [...list].sort(
        (a, b) => (progress.playCounts[b.id] || 0) - (progress.playCounts[a.id] || 0),
      );
    }
    if (sortBy === 'title') {
      return [...list].sort((a, b) => a.title.localeCompare(b.title, 'vi'));
    }
    return list;
  }, [shuffledGames, filter, searchQuery, sortBy, progress.favorites, progress.playCounts]);

  const activeGame: GameMeta | undefined = activeGameId
    ? GAMES.find((g) => g.id === activeGameId)
    : undefined;

  const totalPlays = Object.values(progress.playCounts).reduce((sum, n) => sum + n, 0);
  const localGamesCount = GAMES.filter((g) => !g.externalUrl).length;
  const externalGamesCount = GAMES.length - localGamesCount;
  const gamesWithScore = Object.keys(progress.highScores).length;

  const renderGameCard = (game: GameMeta) => {
    const best = progress.highScores[game.id];
    const plays = progress.playCounts[game.id] || 0;
    const isFav = progress.favorites.includes(game.id);

    return (
      <article key={game.id} className="group flex flex-col">
        <div
          className="relative rounded-xl overflow-hidden border border-hairline mb-3.5 card-3d-hover"
          style={{backgroundColor: game.bgTone}}
        >
          <button
            type="button"
            onClick={() => setActiveGameId(game.id)}
            className="block w-full aspect-[360/250] cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/40"
            aria-label={`Mở ${game.title}`}
          >
            <GameCoverMedia
              gameId={game.id}
              coverImage={game.coverImage}
              title={game.title}
              className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
            />
          </button>

          <button
            type="button"
            onClick={() => handleToggleFavorite(game.id)}
            aria-label={isFav ? `Bỏ thích ${game.title}` : `Yêu thích ${game.title}`}
            className={`absolute top-2.5 right-2.5 w-9 h-9 rounded-full flex items-center justify-center border border-hairline transition-colors cursor-pointer ${
              isFav
                ? 'bg-surface text-accent'
                : 'bg-surface/90 text-ink-muted hover:text-ink'
            }`}
          >
            <Heart className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
          </button>
        </div>

        <div className="flex items-center gap-2 text-xs text-ink-muted mb-1 truncate">
          <span>{game.categoryLabel}</span>
          <span aria-hidden="true">·</span>
          <span>{game.externalUrl ? game.sourceLabel : game.duration}</span>
          {plays > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{plays} lượt</span>
            </>
          )}
        </div>

        <h3 className="font-display text-xl font-bold text-ink tracking-tight mb-1.5">
          <button
            type="button"
            onClick={() => setActiveGameId(game.id)}
            className="text-left hover:text-accent transition-colors cursor-pointer"
          >
            {game.title}
          </button>
        </h3>

        <p className="text-sm text-ink-muted leading-relaxed mb-4 flex-1">
          {game.description}
        </p>

        <div className="flex items-center justify-between gap-2 pt-3 border-t border-hairline text-xs">
          <span className="text-ink-muted tabular-nums truncate">
            {game.externalUrl
              ? game.collectionCredit
                ? `Nguồn: ${game.collectionCredit}`
                : 'Web ngoài'
              : best !== undefined && best > 0
                ? `Kỷ lục: ${formatScore(best, game.scoreUnit)}`
                : 'Chưa có kỷ lục'}
          </span>
          <button
            type="button"
            onClick={() => setActiveGameId(game.id)}
            className={`inline-flex items-center gap-1 font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              game.category === 'lop-hoc'
                ? 'text-[#0f766e] hover:text-[#0d625c]'
                : 'text-accent hover:text-accent-hover'
            }`}
          >
            {game.externalUrl ? (
              <>
                <span>{game.category === 'lop-hoc' ? 'Mở công cụ' : 'Mở game'}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </>
            ) : game.category === 'lop-hoc' ? (
              'Mở toàn màn hình'
            ) : (
              'Chơi ngay'
            )}
          </button>
        </div>
      </article>
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-paper text-ink">
      {/* Top Bar — 3 zones: Wordmark · 4 links · 1 primary button */}
      <header className="sticky top-0 z-30 bg-paper/95 backdrop-blur-sm border-b border-hairline">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              navigateToHome();
            }}
            className="group inline-flex items-center whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-paper rounded-lg"
            aria-label="Game Vô Tri — Trang chủ"
          >
            <BrandLogo size="header" />
          </a>

          <nav className="hidden md:flex items-center gap-5 lg:gap-6 text-sm font-medium text-ink-muted">
            <button
              type="button"
              onClick={() => navigateToFilter('all')}
              className={`hover:text-ink transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                !activePage && !showTournament && filter === 'all'
                  ? 'text-ink underline underline-offset-8 decoration-accent decoration-2'
                  : ''
              }`}
            >
              Tất cả
            </button>
            <button
              type="button"
              onClick={() => navigateToFilter('phan-xa')}
              className={`hover:text-ink transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                !activePage && !showTournament && filter === 'phan-xa'
                  ? 'text-ink underline underline-offset-8 decoration-accent decoration-2'
                  : ''
              }`}
            >
              Phản xạ
            </button>
            <button
              type="button"
              onClick={() => navigateToFilter('xep-hinh')}
              className={`hover:text-ink transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                !activePage && !showTournament && filter === 'xep-hinh'
                  ? 'text-ink underline underline-offset-8 decoration-accent decoration-2'
                  : ''
              }`}
            >
              Trí tuệ
            </button>
            <button
              type="button"
              onClick={() => navigateToFilter('lop-hoc')}
              className={`inline-flex items-center gap-1.5 hover:text-ink transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                !activePage && !showTournament && filter === 'lop-hoc'
                  ? 'text-ink font-semibold underline underline-offset-8 decoration-accent decoration-2'
                  : ''
              }`}
            >
              <GraduationCap className="w-3.5 h-3.5 text-accent" />
              <span>Cho lớp học</span>
            </button>
            <button
              type="button"
              onClick={() => navigateToFilter('favorites')}
              className={`hover:text-ink transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                !activePage && !showTournament && filter === 'favorites'
                  ? 'text-ink underline underline-offset-8 decoration-accent decoration-2'
                  : ''
              }`}
            >
              Yêu thích
            </button>
            <a
              href="/giai-dau"
              onClick={(e) => {
                e.preventDefault();
                navigateToTournament();
              }}
              className={`inline-flex items-center gap-1.5 hover:text-ink transition-colors whitespace-nowrap shrink-0 ${
                showTournament
                  ? 'text-ink font-semibold underline underline-offset-8 decoration-accent decoration-2'
                  : ''
              }`}
            >
              <Trophy className="w-3.5 h-3.5 text-accent" />
              <span>Giải đấu</span>
            </a>
          </nav>

          <button
            type="button"
            onClick={() => handlePickRandom(activeGameId)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Shuffle className="w-4 h-4" />
            <span>Chơi ngẫu nhiên</span>
          </button>
        </div>
      </header>

      <main id="top" className="flex-1">
        {showTournament ? (
          <TournamentView
            muted={progress.muted}
            onToggleMute={handleToggleMute}
            onScore={handleScore}
            onPlayStart={handlePlayStart}
            onBackHome={() => navigateToHome()}
          />
        ) : activePage ? (
          <SiteInfoPage
            pageId={activePage}
            stats={{
              totalGames: GAMES.length,
              localGames: localGamesCount,
              externalGames: externalGamesCount,
            }}
            onNavigatePage={navigateToPage}
            onBackHome={() => navigateToHome()}
          />
        ) : (
          <>
        {/* Hero Split */}
        <section className="max-w-6xl mx-auto px-5 sm:px-8 pt-10 sm:pt-14 pb-10 sm:pb-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-sm text-ink-muted mb-3">
                Tuyển tập mini-game chơi ngay trên trình duyệt
              </p>
              <h1
                className="font-display font-bold text-ink tracking-tight leading-[1.08] mb-5"
                style={{fontSize: 'clamp(2.25rem, 4.4vw, 3.65rem)', textWrap: 'balance'}}
              >
                Rảnh quá chưa biết làm gì? Vào chơi game vô tri.
              </h1>
              <p className="text-base sm:text-lg text-ink-muted max-w-xl leading-relaxed mb-8">
                Tổng hợp {GAMES.length} trò chơi nhẹ nhàng, hài hước và hơi mất thời gian một cách xứng đáng. Không cần cài đặt, không đăng nhập, điểm cao tự lưu trên máy bạn.
              </p>
              <div className="flex flex-wrap items-center gap-3 sm:gap-4">
                <button
                  type="button"
                  onClick={() => setActiveGameId(featuredGame.id)}
                  className="px-6 py-3 rounded-lg bg-ink hover:bg-[#2f2d29] text-white font-semibold transition-colors cursor-pointer whitespace-nowrap"
                >
                  Chơi {featuredGame.title}
                </button>
                <button
                  type="button"
                  onClick={navigateToTournament}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-hairline bg-surface hover:bg-surface-muted text-ink font-semibold transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Trophy className="w-4 h-4 text-accent" />
                  <span>Giải đấu 2–4P</span>
                </button>
                <a
                  href="#danh-sach-game"
                  className="text-sm font-semibold text-ink hover:text-accent underline underline-offset-4 transition-colors whitespace-nowrap"
                >
                  Xem tất cả trò chơi
                </a>
              </div>
            </div>

            <div className="lg:col-span-6">
              <button
                type="button"
                onClick={() => setActiveGameId(featuredGame.id)}
                className="group block w-full h-full rounded-2xl overflow-hidden border border-hairline bg-[#efeae0] cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/40"
                aria-label={`Chơi ngay ${featuredGame.title}`}
              >
                <HeroArcadeIllustration className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]" />
              </button>
            </div>
          </div>

          {/* Full-width quiet summary strip */}
          <div className="mt-10 pt-6 border-t border-hairline grid grid-cols-2 sm:grid-cols-4 gap-6 text-sm">
            <div>
              <span className="font-mono text-2xl font-semibold text-ink tabular-nums block">
                {GAMES.length}
              </span>
              <span className="text-ink-muted">Trò chơi sẵn sàng</span>
            </div>
            <div>
              <span className="font-mono text-2xl font-semibold text-ink tabular-nums block">
                {totalPlays.toLocaleString('vi-VN')}
              </span>
              <span className="text-ink-muted">Lượt bạn đã chơi</span>
            </div>
            <div>
              <span className="font-mono text-2xl font-semibold text-ink tabular-nums block">
                {gamesWithScore}/{localGamesCount}
              </span>
              <span className="text-ink-muted">Trò nội bộ đã ghi điểm</span>
            </div>
            <div>
              <span className="font-mono text-2xl font-semibold text-ink tabular-nums block">
                {externalGamesCount}
              </span>
              <span className="text-ink-muted">Trò tuyển chọn web ngoài</span>
            </div>
          </div>
        </section>

        {/* Game Catalog Section */}
        <section id="danh-sach-game" className="max-w-6xl mx-auto px-5 sm:px-8 pt-6 pb-20 scroll-mt-20">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 mb-7">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink tracking-tight">
                Kho trò chơi
              </h2>
              <p className="text-sm text-ink-muted mt-1">
                Chọn một trò bên dưới để mở bàn chơi ngay.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="relative flex-1 sm:flex-none sm:w-56">
                <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm trò chơi..."
                  className="w-full pl-9 pr-8 py-2 text-sm rounded-lg border border-hairline bg-surface focus:outline-none focus:ring-2 focus:ring-accent/35"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Xóa tìm kiếm"
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-ink-muted hover:text-ink cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortKey)}
                aria-label="Sắp xếp trò chơi"
                className="px-3 py-2 text-sm rounded-lg border border-hairline bg-surface text-ink focus:outline-none focus:ring-2 focus:ring-accent/35 cursor-pointer"
              >
                <option value="featured">Ngẫu nhiên</option>
                <option value="most-played">Chơi nhiều nhất</option>
                <option value="title">Tên A–Z</option>
              </select>
            </div>
          </div>

          {/* Interactive Filter Segmented Tabs */}
          <div className="flex items-center gap-1 p-1 bg-surface-muted rounded-lg w-fit max-w-full overflow-x-auto mb-8">
            {FILTER_TABS.map((tab) => {
              const active = filter === tab.key;
              const Icon = tab.icon;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => {
                    setFilter(tab.key);
                    setVisibleCount(24);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-surface text-ink shadow-xs'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  <Icon
                    className={`w-3.5 h-3.5 shrink-0 ${
                      active
                        ? tab.key === 'favorites'
                          ? 'text-accent fill-current'
                          : 'text-accent'
                        : ''
                    }`}
                  />
                  <span>{tab.label}</span>
                  {tab.key === 'favorites' && progress.favorites.length > 0
                    ? ` (${progress.favorites.length})`
                    : ''}
                </button>
              );
            })}
          </div>

          {/* Games Grid */}
          {visibleGames.length === 0 ? (
            <div className="py-16 text-center border-t border-b border-hairline">
              <p className="font-display text-lg font-semibold text-ink mb-2">
                {filter === 'favorites'
                  ? 'Bạn chưa lưu trò nào vào mục Yêu thích'
                  : 'Không tìm thấy trò chơi phù hợp'}
              </p>
              <p className="text-sm text-ink-muted mb-5">
                {filter === 'favorites'
                  ? 'Nhấn biểu tượng trái tim trên bất kỳ thẻ trò chơi nào để lưu lại.'
                  : 'Thử đổi từ khóa tìm kiếm hoặc quay về xem tất cả.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  setFilter('all');
                  setSearchQuery('');
                }}
                className="px-4 py-2 rounded-lg bg-ink text-white text-sm font-medium cursor-pointer"
              >
                Xem tất cả trò chơi
              </button>
            </div>
          ) : filter === 'lop-hoc' && !searchQuery.trim() && sortBy === 'featured' ? (
            <div className="classroom-studio rounded-2xl border border-hairline p-5 sm:p-8 space-y-12">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-hairline">
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-accent">
                    Không gian giáo dục · Trình chiếu toàn màn hình
                  </p>
                  <h3 className="font-display text-2xl sm:text-3xl font-bold text-ink tracking-tight">
                    Bộ công cụ dành cho lớp học
                  </h3>
                  <p className="text-sm text-ink-muted max-w-2xl leading-relaxed">
                    {CLASSROOM_GAMES.length} công cụ giảng dạy và hoạt động tương tác được chia thành {CLASSROOM_GROUPS.length} nhóm rõ ràng. Mọi công cụ đều mở toàn màn hình, hỗ trợ danh sách lớp lưu chung và trình chiếu không xao nhãng.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setActiveGameId('cls-flashcards')}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <GraduationCap className="w-4 h-4 shrink-0" />
                    <span>Mở Thẻ Ghi Nhớ</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveGameId('cls-random-drawer')}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-surface border border-hairline hover:bg-surface-muted text-ink text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <span>Mở Bảng Random</span>
                  </button>
                </div>
              </div>

              {CLASSROOM_GROUPS.map((group) => {
                const GroupIcon = CLASSROOM_GROUP_ICONS[group.id];
                const groupGames = CLASSROOM_GAMES.filter((g) => g.classroomGroup === group.id);
                return (
                  <section key={group.id} aria-labelledby={`classroom-group-${group.id}`}>
                    <div className="flex items-start justify-between gap-4 mb-6 pb-3 border-b border-hairline">
                      <div className="flex items-start gap-3">
                        <span className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-surface border border-hairline text-accent shrink-0 mt-0.5">
                          <GroupIcon className="w-4 h-4" />
                        </span>
                        <div>
                          <h4
                            id={`classroom-group-${group.id}`}
                            className="font-display text-xl font-bold text-ink tracking-tight"
                          >
                            {group.order}. {group.title}
                          </h4>
                          <p className="text-sm text-ink-muted mt-0.5">{group.description}</p>
                        </div>
                      </div>
                      <span className="hidden sm:inline text-xs text-ink-muted tabular-nums whitespace-nowrap shrink-0 mt-1">
                        {groupGames.length} công cụ
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-9">
                      {groupGames.map((game) => renderGameCard(game))}
                    </div>
                  </section>
                );
              })}
            </div>
          ) : (
            <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-9">
              {visibleGames.slice(0, searchQuery.trim() ? visibleGames.length : visibleCount).map((game) => renderGameCard(game))}
            </div>
            {!searchQuery.trim() && visibleGames.length > visibleCount && (
              <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
                <button
                  type="button"
                  onClick={() => setVisibleCount((c) => c + 24)}
                  className="px-6 py-2.5 rounded-lg bg-ink hover:bg-[#2f2d29] text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  Xem thêm ({visibleGames.length - visibleCount} trò còn lại)
                </button>
                <button
                  type="button"
                  onClick={() => setVisibleCount(visibleGames.length)}
                  className="text-sm font-medium text-ink-muted hover:text-ink underline underline-offset-4 cursor-pointer"
                >
                  Hiện tất cả {visibleGames.length} trò
                </button>
              </div>
            )}
            </>
          )}
        </section>
          </>
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-hairline bg-surface">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-8 flex flex-col gap-6 text-sm text-ink-muted">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-5 border-b border-hairline">
            <nav aria-label="Thông tin và chính sách" className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
              {SITE_ROUTES.map((route) => {
                const active = activePage === route.id;
                return (
                  <a
                    key={route.id}
                    href={route.path}
                    onClick={(e) => {
                      e.preventDefault();
                      navigateToPage(route.id);
                    }}
                    aria-current={active ? 'page' : undefined}
                    className={`transition-colors whitespace-nowrap ${
                      active
                        ? 'text-accent font-semibold underline underline-offset-4'
                        : 'text-ink font-medium hover:text-accent hover:underline underline-offset-4'
                    }`}
                  >
                    {route.label}
                  </a>
                );
              })}
            </nav>

            <div className="shrink-0">
              {confirmReset ? (
                <div className="flex items-center gap-3 text-xs">
                  <span className="text-ink font-medium">Xóa toàn bộ kỷ lục?</span>
                  <button
                    type="button"
                    onClick={handleResetAll}
                    className="font-semibold text-accent hover:underline cursor-pointer"
                  >
                    Xóa ngay
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="text-ink-muted hover:text-ink cursor-pointer"
                  >
                    Hủy
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="text-xs text-ink-muted hover:text-ink underline underline-offset-4 cursor-pointer whitespace-nowrap"
                >
                  Đặt lại kỷ lục đã lưu
                </button>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <a
                href="/"
                onClick={(e) => {
                  e.preventDefault();
                  navigateToHome();
                }}
                className="inline-flex items-center hover:opacity-85 transition-opacity"
              >
                <BrandLogo size="footer" />
              </a>
              <span>Điểm số và danh sách yêu thích được lưu trực tiếp trên trình duyệt của bạn.</span>
            </div>
            <p className="text-xs text-ink-muted leading-relaxed">
              Đối với game từ trang website bên ngoài, chúng tôi chỉ thực hiện nhúng trang web gốc để chia sẻ, chúng tôi hoàn toàn không sao chép game.
              {' '}Các game mã nguồn mở bổ sung được tuyển chọn từ{' '}
              <a
                href="https://github.com/leereilly/games"
                target="_blank"
                rel="noopener noreferrer"
                className="text-ink underline underline-offset-2 hover:text-accent transition-colors"
              >
                github.com/leereilly/games
              </a>
              ,{' '}
              <a
                href="https://github.com/CoolDude2349/Offline-HTML-Games-Pack"
                target="_blank"
                rel="noopener noreferrer"
                className="text-ink underline underline-offset-2 hover:text-accent transition-colors"
              >
                github.com/CoolDude2349/Offline-HTML-Games-Pack
              </a>
              ,{' '}
              <a
                href="https://www.y8.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-ink underline underline-offset-2 hover:text-accent transition-colors"
              >
                y8.com
              </a>
              ,{' '}
              <a
                href="https://playpager.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-ink underline underline-offset-2 hover:text-accent transition-colors"
              >
                playpager.com
              </a>
              {' '}và{' '}
              <a
                href="https://www.onlinegames.io/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-ink underline underline-offset-2 hover:text-accent transition-colors"
              >
                onlinegames.io
              </a>
              . Âm thanh ASMR thu âm thực (CC0 / CC BY 4.0 / Pixabay) từ{' '}
              <a
                href="https://github.com/RezAIT00/rezsfx"
                target="_blank"
                rel="noopener noreferrer"
                className="text-ink underline underline-offset-2 hover:text-accent transition-colors"
              >
                Rez SFX
              </a>
              ,{' '}
              <a
                href="https://github.com/Robj1925/free-sfx-library"
                target="_blank"
                rel="noopener noreferrer"
                className="text-ink underline underline-offset-2 hover:text-accent transition-colors"
              >
                free-sfx-library
              </a>
              ,{' '}
              <a
                href="https://github.com/hainguyents13/mechvibes"
                target="_blank"
                rel="noopener noreferrer"
                className="text-ink underline underline-offset-2 hover:text-accent transition-colors"
              >
                Mechvibes
              </a>
              {' '}và{' '}
              <a
                href="https://github.com/remvze/moodist"
                target="_blank"
                rel="noopener noreferrer"
                className="text-ink underline underline-offset-2 hover:text-accent transition-colors"
              >
                Moodist
              </a>
              .
            </p>
          </div>
        </div>
      </footer>

      {/* Active Game Play Stage */}
      {activeGame && (
        <GameStage
          game={activeGame}
          highScore={progress.highScores[activeGame.id]}
          isFavorite={progress.favorites.includes(activeGame.id)}
          muted={progress.muted}
          onClose={() => setActiveGameId(null)}
          onToggleFavorite={handleToggleFavorite}
          onToggleMute={handleToggleMute}
          onScore={handleScore}
          onPlayStart={handlePlayStart}
          onPickAnother={() => handlePickRandom(activeGame.id)}
          onSelectGame={(nextId) => setActiveGameId(nextId)}
        />
      )}
    </div>
  );
}
