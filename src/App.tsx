import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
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
  Settings,
  Shuffle,
  Smile,
  Sparkles,
  ThumbsUp,
  Trophy,
  Users,
  UsersRound,
  X,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import {BrandLogo} from './components/BrandLogo';
import {CustomCursor} from './components/CustomCursor';
import {FeaturedLeaderboard} from './components/FeaturedLeaderboard';
import {FestiveEffectsOverlay} from './components/FestiveEffectsOverlay';
import {GameCoverMedia, HeroArcadeIllustration} from './components/GameIllustrations';
import {GameStage} from './components/GameStage';
import {HiddenGameListPage} from './components/HiddenGameListPage';
import {NavbarSearch, rankSearchResults} from './components/NavbarSearch';
import {SettingsModal} from './components/SettingsModal';
import {SiteInfoPage} from './components/SiteInfoPage';
import {TournamentView} from './components/TournamentView';
import {CLASSROOM_GAMES, CLASSROOM_GROUPS} from './data/externalClassroomGames';
import {GAME_TAG_SUGGESTIONS} from './data/gameTags';
import {formatScore, GAMES} from './data/games';
import {testFirestoreConnection} from './lib/firebase';
import {
  fetchAllGameStatsPaginated,
  fetchSingleGameStat,
  fetchTopGameStats,
  recordGlobalPlay,
  toggleGlobalLike,
} from './lib/gameStats';
import {loadProgress, resetProgress, saveProgress} from './lib/storage';
import type {GameProgress} from './lib/storage';
import type {ClassroomGroupId, FilterKey, GameMeta, GameStatEntry, RankingMode, SortKey} from './types';
import {buildLeaderboardEntries, computeRankingScore, formatCompactCount} from './utils/gameRanking';
import {
  clearDataBucket,
  clearProgressSection,
  removeFavoriteForGame,
  removeHighScoreForGame,
  type DataBucketKey,
  type ProgressSectionKey,
} from './utils/dataManager';
import {getRelatedGames} from './utils/relatedGames';
import {getMatchedTags, matchesSearchQuery} from './utils/search';
import {
  applyUiSettingsToDocument,
  getGridColumnsClass,
  loadUiSettings,
  resetUiSettings,
  saveUiSettings,
  type UiSettings,
} from './utils/uiSettings';
import {resolveEffectiveHolidayTheme} from './utils/holidaySchedule';
import {
  APP_NAV_ROUTES,
  buildAppUrl,
  getAppRouteConfig,
  getDocumentTitleForAppPage,
  getDocumentTitleForGame,
  getDocumentTitleForPage,
  getRouteConfig,
  HIDDEN_GAME_LIST_TITLE,
  isHiddenGameListRoute,
  resolveAppPageFromLocation,
  resolveGameIdFromLocation,
  resolveRuntimeBaseUrl,
  resolveSitePageFromLocation,
  SITE_ROUTES,
  type AppPageId,
  type SitePageId,
} from './utils/siteRoutes';

const VALID_GAME_IDS = new Set(GAMES.map((g) => g.id));

const BASE_URL =
  typeof window !== 'undefined'
    ? resolveRuntimeBaseUrl(import.meta.env.BASE_URL || '/', window.location.pathname)
    : import.meta.env.BASE_URL || '/';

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

export default function App() {
  const [shuffledGames] = useState<GameMeta[]>(() => shuffleGames(GAMES));
  const [progress, setProgress] = useState<GameProgress>(() => loadProgress());
  const [filter, setFilter] = useState<FilterKey>('all');
  const [multiplayerScope, setMultiplayerScope] = useState<'all' | '2p' | '4p'>('all');
  const [sortBy, setSortBy] = useState<SortKey>('featured');
  const [searchQuery, setSearchQuery] = useState('');
  const [navbarQuery, setNavbarQuery] = useState('');
  const [searchResultsQuery, setSearchResultsQuery] = useState<string | null>(null);
  const [classroomUiMode, setClassroomUiMode] = useState<'classroom' | 'game'>('classroom');
  const [uiSettings, setUiSettings] = useState<UiSettings>(() => loadUiSettings());
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<'ui' | 'data'>('ui');
  const [visibleCount, setVisibleCount] = useState<number>(() => loadUiSettings().pageSize);
  const [activeGameId, setActiveGameId] = useState<string | null>(() =>
    typeof window !== 'undefined'
      ? resolveGameIdFromLocation(window.location.pathname, window.location.hash, BASE_URL, VALID_GAME_IDS)
      : null,
  );
  const [activeAppPage, setActiveAppPage] = useState<AppPageId>(() =>
    typeof window !== 'undefined'
      ? resolveAppPageFromLocation(window.location.pathname, window.location.hash, BASE_URL)
      : 'home',
  );
  const [activePage, setActivePage] = useState<SitePageId | null>(() =>
    typeof window !== 'undefined'
      ? resolveSitePageFromLocation(window.location.pathname, window.location.hash, BASE_URL)
      : null,
  );
  const [showHiddenGameList, setShowHiddenGameList] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? isHiddenGameListRoute(window.location.pathname, window.location.hash, BASE_URL)
      : false,
  );
  const [confirmReset, setConfirmReset] = useState(false);
  const [globalStats, setGlobalStats] = useState<Record<string, GameStatEntry>>({});
  const [rankingMode, setRankingMode] = useState<RankingMode>('score');
  const [leaderboardLoading, setLeaderboardLoading] = useState(false);
  const [pendingLikes, setPendingLikes] = useState<Record<string, boolean>>({});
  const recordedPlaySessionRef = useRef<string | null>(null);
  const lastListPageRef = useRef<AppPageId>('home');

  const activeGameMeta = activeGameId ? GAMES.find((g) => g.id === activeGameId) : undefined;
  const gridColumnsClass = useMemo(
    () => getGridColumnsClass(uiSettings.gridColumns),
    [uiSettings.gridColumns],
  );
  const pageSize = uiSettings.pageSize;

  const [holidayTick, setHolidayTick] = useState(0);
  useEffect(() => {
    applyUiSettingsToDocument(uiSettings);
    saveUiSettings(uiSettings);
  }, [uiSettings, holidayTick]);

  useEffect(() => {
    const refresh = () => setHolidayTick((v) => v + 1);
    const id = window.setInterval(refresh, 3_600_000);
    window.addEventListener('focus', refresh);
    return () => {
      window.clearInterval(id);
      window.removeEventListener('focus', refresh);
    };
  }, []);

  const effectiveHolidayTheme = useMemo(
    () => resolveEffectiveHolidayTheme(uiSettings),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [uiSettings.holidayTheme, uiSettings.autoHolidayTheme, holidayTick],
  );

  useEffect(() => {
    document.title = activeGameMeta
      ? getDocumentTitleForGame(activeGameMeta.title)
      : showHiddenGameList
        ? HIDDEN_GAME_LIST_TITLE
        : activePage
          ? getDocumentTitleForPage(activePage)
          : searchResultsQuery !== null
            ? searchResultsQuery
              ? `Tìm kiếm: ${searchResultsQuery} — Game Vô Tri`
              : 'Tìm kiếm trò chơi — Game Vô Tri'
            : getDocumentTitleForAppPage(activeAppPage);
  }, [activeGameMeta, showHiddenGameList, activePage, activeAppPage, searchResultsQuery]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const existing = document.querySelector('meta[name="robots"]');
    if (showHiddenGameList) {
      if (existing) {
        existing.setAttribute('data-prev-content', existing.getAttribute('content') || '');
        existing.setAttribute('content', 'noindex, nofollow');
      } else {
        const meta = document.createElement('meta');
        meta.name = 'robots';
        meta.content = 'noindex, nofollow';
        meta.setAttribute('data-hidden-route-meta', 'true');
        document.head.appendChild(meta);
      }
      return () => {
        const el = document.querySelector('meta[name="robots"]');
        if (!el) return;
        if (el.getAttribute('data-hidden-route-meta') === 'true') {
          el.remove();
        } else if (el.hasAttribute('data-prev-content')) {
          const prev = el.getAttribute('data-prev-content') || '';
          el.removeAttribute('data-prev-content');
          if (prev) el.setAttribute('content', prev);
          else el.removeAttribute('content');
        }
      };
    }
    return undefined;
  }, [showHiddenGameList]);

  useEffect(() => {
    const handlePopState = () => {
      const nextGameId = resolveGameIdFromLocation(
        window.location.pathname,
        window.location.hash,
        BASE_URL,
        VALID_GAME_IDS,
      );
      setActiveGameId(nextGameId);
      setActiveAppPage(
        resolveAppPageFromLocation(window.location.pathname, window.location.hash, BASE_URL),
      );
      setActivePage(
        resolveSitePageFromLocation(window.location.pathname, window.location.hash, BASE_URL),
      );
      setShowHiddenGameList(
        isHiddenGameListRoute(window.location.pathname, window.location.hash, BASE_URL),
      );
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

  const refreshGlobalStats = useCallback(async (mode: RankingMode) => {
    setLeaderboardLoading(true);
    try {
      const next = await fetchTopGameStats(mode, 50);
      setGlobalStats((prev) => ({...prev, ...next}));
    } catch {
      // Keep local optimistic state if Firestore is temporarily unreachable
    } finally {
      setLeaderboardLoading(false);
    }
  }, []);

  useEffect(() => {
    void testFirestoreConnection();
    let cancelled = false;
    setLeaderboardLoading(true);
    void fetchAllGameStatsPaginated()
      .then((all) => {
        if (!cancelled) {
          setGlobalStats((prev) => ({...prev, ...all}));
        }
      })
      .catch(() => {
        // Fallback to top 50 if paginated load fails
        if (!cancelled) {
          void refreshGlobalStats('score');
        }
      })
      .finally(() => {
        if (!cancelled) setLeaderboardLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [refreshGlobalStats]);

  useEffect(() => {
    if (!activeGameId) return;
    let cancelled = false;
    void fetchSingleGameStat(activeGameId)
      .then((entry) => {
        if (!cancelled && entry) {
          setGlobalStats((prev) => ({...prev, [entry.gameId]: entry}));
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [activeGameId]);

  useEffect(() => {
    if (activeAppPage === 'featured' && !activePage) {
      void refreshGlobalStats(rankingMode);
    }
  }, [activeAppPage, activePage, rankingMode, refreshGlobalStats]);

  const handlePlayStart = useCallback(
    (gameId: string) => {
      if (recordedPlaySessionRef.current === gameId) return;
      recordedPlaySessionRef.current = gameId;

      updateProgress((prev) => ({
        ...prev,
        playCounts: {
          ...prev.playCounts,
          [gameId]: (prev.playCounts[gameId] || 0) + 1,
        },
      }));

      setGlobalStats((prev) => {
        const existing = prev[gameId] ?? {gameId, plays: 0, likes: 0, score: 0};
        const plays = existing.plays + 1;
        return {
          ...prev,
          [gameId]: {
            ...existing,
            plays,
            score: computeRankingScore(plays, existing.likes),
          },
        };
      });

      void recordGlobalPlay(gameId)
        .then((saved) => {
          if (saved) {
            setGlobalStats((prev) => ({...prev, [gameId]: saved}));
          }
        })
        .catch(() => {
          // Optimistic play count remains visible locally
        });
    },
    [updateProgress],
  );

  useEffect(() => {
    if (!activeGameId) {
      recordedPlaySessionRef.current = null;
      return;
    }
    if (recordedPlaySessionRef.current !== activeGameId) {
      handlePlayStart(activeGameId);
    }
  }, [activeGameId, handlePlayStart]);

  const handleToggleLike = useCallback(
    (gameId: string) => {
      if (pendingLikes[gameId]) return;
      const wasLiked = progress.likedGames.includes(gameId);
      const shouldLike = !wasLiked;

      setPendingLikes((prev) => ({...prev, [gameId]: true}));
      updateProgress((prev) => ({
        ...prev,
        likedGames: shouldLike
          ? prev.likedGames.includes(gameId)
            ? prev.likedGames
            : [...prev.likedGames, gameId]
          : prev.likedGames.filter((id) => id !== gameId),
      }));

      setGlobalStats((prev) => {
        const existing = prev[gameId] ?? {gameId, plays: 0, likes: 0, score: 0};
        const likes = shouldLike ? existing.likes + 1 : Math.max(0, existing.likes - 1);
        return {
          ...prev,
          [gameId]: {
            ...existing,
            likes,
            score: computeRankingScore(existing.plays, likes),
          },
        };
      });

      void toggleGlobalLike(gameId, shouldLike)
        .then((saved) => {
          if (saved) {
            setGlobalStats((prev) => ({...prev, [gameId]: saved}));
          }
        })
        .catch(() => {
          // Keep local like state if offline or request failed
        })
        .finally(() => {
          setPendingLikes((prev) => {
            const next = {...prev};
            delete next[gameId];
            return next;
          });
        });
    },
    [pendingLikes, progress.likedGames, updateProgress],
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

  const openGamePage = useCallback(
    (gameId: string, options?: {uiMode?: 'classroom' | 'game'}) => {
      const fromClassroomMenu =
        !activeGameId &&
        !activePage &&
        searchResultsQuery === null &&
        (activeAppPage === 'classroom' || (activeAppPage === 'home' && filter === 'lop-hoc'));
      const nextUiMode: 'classroom' | 'game' =
        options?.uiMode ??
        (uiSettings.classroomDefaultMode === 'auto'
          ? fromClassroomMenu
            ? 'classroom'
            : 'game'
          : uiSettings.classroomDefaultMode);

      if (!activeGameId && !activePage) {
        lastListPageRef.current = activeAppPage;
      }
      setClassroomUiMode(nextUiMode);
      setActivePage(null);
      setShowHiddenGameList(false);
      setActiveGameId(gameId);
      if (typeof window !== 'undefined') {
        const targetUrl = buildAppUrl(`/${gameId}`, BASE_URL);
        if (window.location.pathname !== targetUrl || window.location.hash) {
          window.history.pushState({gameId}, '', targetUrl);
        }
        window.scrollTo({top: 0, behavior: 'smooth'});
      }
    },
    [activeGameId, activePage, activeAppPage, filter, searchResultsQuery, uiSettings.classroomDefaultMode],
  );

  const handlePickRandom = useCallback(
    (excludeId?: string | null) => {
      const pool = GAMES.filter((g) => g.id !== excludeId);
      const chosen = pool[Math.floor(Math.random() * pool.length)] || GAMES[0];
      openGamePage(chosen.id, {uiMode: 'game'});
    },
    [openGamePage],
  );

  const handleResetAll = () => {
    setProgress(resetProgress());
    setConfirmReset(false);
  };

  const openSettingsModal = useCallback((tab: 'ui' | 'data' = 'ui') => {
    setSettingsTab(tab);
    setSettingsOpen(true);
  }, []);

  const handleChangeUiSettings = useCallback((next: UiSettings) => {
    setUiSettings((prev) => {
      if (prev.pageSize !== next.pageSize) {
        setVisibleCount(next.pageSize);
      }
      return next;
    });
  }, []);

  const handleResetUiSettings = useCallback(() => {
    const defaults = resetUiSettings();
    setUiSettings(defaults);
    setVisibleCount(defaults.pageSize);
  }, []);

  const handleClearProgressSection = useCallback(
    (section: ProgressSectionKey) => {
      updateProgress((prev) => clearProgressSection(prev, section));
    },
    [updateProgress],
  );

  const handleRemoveHighScore = useCallback(
    (gameId: string) => {
      updateProgress((prev) => removeHighScoreForGame(prev, gameId));
    },
    [updateProgress],
  );

  const handleRemoveFavorite = useCallback(
    (gameId: string) => {
      updateProgress((prev) => removeFavoriteForGame(prev, gameId));
    },
    [updateProgress],
  );

  const handleClearDataBucket = useCallback((bucket: DataBucketKey) => {
    clearDataBucket(bucket);
    if (bucket === 'all') {
      setProgress(loadProgress());
      const defaults = loadUiSettings();
      setUiSettings(defaults);
      setVisibleCount(defaults.pageSize);
    }
  }, []);

  const handleReloadImportedData = useCallback(() => {
    setProgress(loadProgress());
    const nextUi = loadUiSettings();
    setUiSettings(nextUi);
    setVisibleCount(nextUi.pageSize);
  }, []);

  const openSearchResults = useCallback((rawQuery: string) => {
    const q = rawQuery.trim();
    setNavbarQuery(rawQuery);
    setActiveGameId(null);
    setActivePage(null);
    setShowHiddenGameList(false);
    setSearchResultsQuery(q);
    setVisibleCount(pageSize);
    if (typeof window !== 'undefined') {
      const targetUrl = buildAppUrl('/', BASE_URL);
      if (window.location.pathname !== targetUrl || window.location.hash) {
        window.history.pushState({search: q}, '', targetUrl);
      }
      window.scrollTo({top: 0, behavior: 'smooth'});
    }
  }, [pageSize]);

  const navigateToAppPage = useCallback((pageId: AppPageId) => {
    const route = getAppRouteConfig(pageId);
    lastListPageRef.current = pageId;
    setActiveGameId(null);
    setActivePage(null);
    setShowHiddenGameList(false);
    setSearchResultsQuery(null);
    setActiveAppPage(pageId);
    setSearchQuery('');
    setVisibleCount(pageSize);
    if (pageId === 'home') {
      setFilter('all');
    } else if (pageId === 'two-player') {
      setMultiplayerScope('all');
    }
    if (typeof window !== 'undefined') {
      const targetUrl = buildAppUrl(route.path, BASE_URL);
      if (window.location.pathname !== targetUrl || window.location.hash) {
        window.history.pushState({appPage: pageId}, '', targetUrl);
      }
      window.scrollTo({top: 0, behavior: 'smooth'});
    }
  }, [pageSize]);

  const closeGamePage = useCallback(() => {
    if (searchResultsQuery !== null) {
      setActiveGameId(null);
      setActivePage(null);
      if (typeof window !== 'undefined') {
        const route = getAppRouteConfig(lastListPageRef.current || 'home');
        const targetUrl = buildAppUrl(route.path, BASE_URL);
        if (window.location.pathname !== targetUrl || window.location.hash) {
          window.history.pushState({search: searchResultsQuery}, '', targetUrl);
        }
        window.scrollTo({top: 0, behavior: 'smooth'});
      }
      return;
    }
    navigateToAppPage(lastListPageRef.current || 'home');
  }, [searchResultsQuery, navigateToAppPage]);

  const navigateToTournament = useCallback(() => {
    navigateToAppPage('tournament');
  }, [navigateToAppPage]);

  const navigateToPage = useCallback((pageId: SitePageId) => {
    const route = getRouteConfig(pageId);
    setActiveGameId(null);
    setShowHiddenGameList(false);
    setSearchResultsQuery(null);
    setActivePage(pageId);
    if (typeof window !== 'undefined') {
      const targetUrl = buildAppUrl(route.path, BASE_URL);
      if (window.location.pathname !== targetUrl) {
        window.history.pushState({pageId}, '', targetUrl);
      }
      window.scrollTo({top: 0, behavior: 'smooth'});
    }
  }, []);

  const navigateToHome = useCallback((targetHash?: string) => {
    lastListPageRef.current = 'home';
    setActiveGameId(null);
    setActivePage(null);
    setShowHiddenGameList(false);
    setSearchResultsQuery(null);
    setActiveAppPage('home');
    setFilter('all');
    if (typeof window !== 'undefined') {
      const homeUrl = buildAppUrl('/', BASE_URL);
      const nextUrl = targetHash ? `${homeUrl}${targetHash}` : homeUrl;
      if (window.location.pathname !== homeUrl || window.location.hash !== (targetHash || '')) {
        window.history.pushState({appPage: 'home'}, '', nextUrl);
      }
      if (!targetHash) {
        window.scrollTo({top: 0, behavior: 'smooth'});
      }
    }
  }, []);

  const featuredGame = GAMES[0];

  const getDisplayPlays = useCallback(
    (gameId: string) =>
      Math.max(globalStats[gameId]?.plays ?? 0, progress.playCounts[gameId] ?? 0),
    [globalStats, progress.playCounts],
  );

  const getDisplayLikes = useCallback(
    (gameId: string) => globalStats[gameId]?.likes ?? 0,
    [globalStats],
  );

  const combinedStats = useMemo(() => {
    const merged: Record<string, GameStatEntry> = {...globalStats};
    for (const [gameId, localPlays] of Object.entries(progress.playCounts)) {
      const existing = merged[gameId];
      const plays = Math.max(existing?.plays ?? 0, localPlays);
      const likes = existing?.likes ?? 0;
      merged[gameId] = {
        gameId,
        plays,
        likes,
        score: computeRankingScore(plays, likes),
      };
    }
    return merged;
  }, [globalStats, progress.playCounts]);

  const sortGameList = useCallback(
    (list: GameMeta[]) => {
      if (sortBy === 'most-played') {
        return [...list].sort(
          (a, b) => getDisplayPlays(b.id) - getDisplayPlays(a.id),
        );
      }
      if (sortBy === 'most-liked') {
        return [...list].sort(
          (a, b) => getDisplayLikes(b.id) - getDisplayLikes(a.id),
        );
      }
      if (sortBy === 'title') {
        return [...list].sort((a, b) => a.title.localeCompare(b.title, 'vi'));
      }
      return list;
    },
    [sortBy, getDisplayPlays, getDisplayLikes],
  );

  const filterBySearch = useCallback(
    (game: GameMeta) => {
      const q = searchQuery.trim();
      if (!q) return true;
      return matchesSearchQuery(q, [
        game.id,
        game.title,
        game.description,
        game.categoryLabel,
        game.sourceLabel,
        ...(game.tags ?? []),
      ]);
    },
    [searchQuery],
  );

  const visibleGames = useMemo(() => {
    const list = shuffledGames.filter((game) => {
      if (filter === 'favorites' && !progress.favorites.includes(game.id)) return false;
      if (filter === 'hai-nguoi' && game.category !== 'hai-nguoi' && !game.supports2P) return false;
      if (filter === 'bon-nguoi' && !game.supports4P) return false;
      if (filter !== 'all' && filter !== 'favorites' && filter !== 'hai-nguoi' && filter !== 'bon-nguoi' && game.category !== filter) return false;
      return filterBySearch(game);
    });
    return sortGameList(list);
  }, [shuffledGames, filter, progress.favorites, filterBySearch, sortGameList]);

  const featuredLeaderboardEntries = useMemo(
    () => buildLeaderboardEntries(GAMES, combinedStats, rankingMode, 10),
    [combinedStats, rankingMode],
  );

  const featuredGamesList = useMemo(() => {
    const curated = GAMES.filter((game) => {
      const stat = globalStats[game.id];
      const hasActivity = Boolean(stat && (stat.plays > 0 || stat.likes > 0)) || (progress.playCounts[game.id] || 0) > 0;
      return (game.featured || game.duration.includes('3D') || hasActivity) && filterBySearch(game);
    });
    const ranked = [...curated].sort((a, b) => {
      if (sortBy === 'title') return a.title.localeCompare(b.title, 'vi');
      const playDiff = getDisplayPlays(b.id) - getDisplayPlays(a.id);
      const likeDiff = getDisplayLikes(b.id) - getDisplayLikes(a.id);
      if (sortBy === 'most-liked' && likeDiff !== 0) return likeDiff;
      if (sortBy === 'most-played' && playDiff !== 0) return playDiff;
      const scoreDiff =
        computeRankingScore(getDisplayPlays(b.id), getDisplayLikes(b.id)) -
        computeRankingScore(getDisplayPlays(a.id), getDisplayLikes(a.id));
      if (scoreDiff !== 0) return scoreDiff;
      const featDiff = Number(Boolean(b.featured)) - Number(Boolean(a.featured));
      if (featDiff !== 0) return featDiff;
      return Number(b.duration.includes('3D')) - Number(a.duration.includes('3D'));
    });
    return ranked;
  }, [filterBySearch, sortBy, globalStats, progress.playCounts, getDisplayPlays, getDisplayLikes]);

  const asmrGamesList = useMemo(() => {
    return sortGameList(
      shuffledGames.filter((game) => game.category === 'asmr' && filterBySearch(game)),
    );
  }, [shuffledGames, filterBySearch, sortGameList]);

  const multiplayerGamesList = useMemo(() => {
    const list = shuffledGames.filter((game) => {
      const is2P = game.category === 'hai-nguoi' || Boolean(game.supports2P);
      const is4P = Boolean(game.supports4P);
      if (multiplayerScope === '2p' && !is2P) return false;
      if (multiplayerScope === '4p' && !is4P) return false;
      if (multiplayerScope === 'all' && !is2P && !is4P) return false;
      return filterBySearch(game);
    });
    return sortGameList(list);
  }, [shuffledGames, multiplayerScope, filterBySearch, sortGameList]);

  const favoriteGamesList = useMemo(() => {
    return sortGameList(
      GAMES.filter((game) => progress.favorites.includes(game.id) && filterBySearch(game)),
    );
  }, [progress.favorites, filterBySearch, sortGameList]);

  const classroomGamesCatalog = useMemo(
    () => GAMES.filter((game) => game.category === 'lop-hoc'),
    [],
  );

  const classroomFilteredGames = useMemo(() => {
    return classroomGamesCatalog.filter((game) => filterBySearch(game));
  }, [classroomGamesCatalog, filterBySearch]);

  const searchResultsGamesList = useMemo(() => {
    if (searchResultsQuery === null) return [];
    const base = searchResultsQuery.trim()
      ? rankSearchResults(GAMES, searchResultsQuery)
      : shuffledGames;
    return sortBy === 'featured' ? base : sortGameList(base);
  }, [searchResultsQuery, shuffledGames, sortBy, sortGameList]);

  const totalAsmrCount = useMemo(() => GAMES.filter((g) => g.category === 'asmr').length, []);
  const total2PCount = useMemo(
    () => GAMES.filter((g) => g.category === 'hai-nguoi' || g.supports2P).length,
    [],
  );
  const total4PCount = useMemo(() => GAMES.filter((g) => g.supports4P).length, []);
  const totalMultiplayerCount = useMemo(
    () => GAMES.filter((g) => g.category === 'hai-nguoi' || g.supports2P || g.supports4P).length,
    [],
  );
  const totalFeaturedCount = useMemo(
    () => GAMES.filter((g) => g.featured || g.duration.includes('3D')).length,
    [],
  );

  const activeGame: GameMeta | undefined = activeGameMeta;

  const relatedGamesForActive = useMemo(
    () => getRelatedGames(activeGame, GAMES, {limit: 24}),
    [activeGame],
  );

  const totalPlays = Object.values(progress.playCounts).reduce((sum, n) => sum + n, 0);
  const localGamesCount = GAMES.filter((g) => !g.externalUrl).length;
  const externalGamesCount = GAMES.length - localGamesCount;
  const gamesWithScore = Object.keys(progress.highScores).length;

  const renderGameCard = (game: GameMeta) => {
    const best = progress.highScores[game.id];
    const plays = getDisplayPlays(game.id);
    const likes = getDisplayLikes(game.id);
    const isFav = progress.favorites.includes(game.id);
    const isLiked = progress.likedGames.includes(game.id);
    const likeBusy = Boolean(pendingLikes[game.id]);

    return (
      <article key={game.id} className="group flex flex-col">
        <div
          className="relative rounded-xl overflow-hidden border border-hairline mb-3.5 card-3d-hover"
          style={{backgroundColor: game.bgTone}}
        >
          <a
            href={buildAppUrl(`/${game.id}`, BASE_URL)}
            onClick={(e) => {
              if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) {
                e.preventDefault();
                openGamePage(game.id);
              }
            }}
            className="block w-full aspect-[360/250] cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/40"
            aria-label={`Mở ${game.title}`}
          >
            <GameCoverMedia
              gameId={game.id}
              coverImage={game.coverImage}
              title={game.title}
              className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
            />
          </a>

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
              <span className="tabular-nums">{formatCompactCount(plays)} lượt</span>
            </>
          )}
        </div>

        <h3 className="font-display text-xl font-bold text-ink tracking-tight mb-1.5">
          <a
            href={buildAppUrl(`/${game.id}`, BASE_URL)}
            onClick={(e) => {
              if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) {
                e.preventDefault();
                openGamePage(game.id);
              }
            }}
            className="text-left hover:text-accent transition-colors cursor-pointer"
          >
            {game.title}
          </a>
        </h3>

        <p className="text-sm text-ink-muted leading-relaxed mb-4 flex-1">
          {game.description}
        </p>

        <div className="flex items-center justify-between gap-2 pt-3 border-t border-hairline text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => handleToggleLike(game.id)}
              disabled={likeBusy}
              aria-pressed={isLiked}
              aria-label={isLiked ? `Bỏ like ${game.title}` : `Like ${game.title}`}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-md border text-[11px] font-semibold transition-colors cursor-pointer shrink-0 disabled:opacity-60 ${
                isLiked
                  ? 'border-accent/40 bg-[#fdece8] dark:bg-accent/15 text-accent'
                  : 'border-hairline bg-surface text-ink-muted hover:text-ink hover:bg-surface-muted'
              }`}
            >
              <ThumbsUp className={`w-3 h-3 ${isLiked ? 'fill-current' : ''}`} />
              <span className="tabular-nums">{formatCompactCount(likes)}</span>
            </button>
            <span className="text-ink-muted tabular-nums truncate">
              {game.externalUrl
                ? game.collectionCredit
                  ? `Nguồn: ${game.collectionCredit}`
                  : 'Web ngoài'
                : best !== undefined && best > 0
                  ? `Kỷ lục: ${formatScore(best, game.scoreUnit)}`
                  : 'Chưa có kỷ lục'}
            </span>
          </div>
          <a
            href={buildAppUrl(`/${game.id}`, BASE_URL)}
            onClick={(e) => {
              if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) {
                e.preventDefault();
                openGamePage(game.id);
              }
            }}
            className={`inline-flex items-center gap-1 font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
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
          </a>
        </div>
      </article>
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-paper text-ink relative">
      <FestiveEffectsOverlay
        holidayTheme={effectiveHolidayTheme}
        reduceMotion={uiSettings.reduceMotion}
      />
      <CustomCursor
        enabled={uiSettings.customCursor ?? true}
        uiStyle={uiSettings.uiStyle ?? 'modern'}
        reduceMotion={uiSettings.reduceMotion}
        cursorScale={uiSettings.cursorScale ?? 1}
      />
      {/* Top Bar — Wordmark · 7 distinct page links · primary random action */}
      <header className="sticky top-0 z-30 bg-paper/95 backdrop-blur-sm border-b border-hairline">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 md:py-0 md:h-16 flex flex-wrap md:flex-nowrap items-center justify-between gap-x-2.5 gap-y-2 lg:gap-3.5">
          <a
            href={buildAppUrl('/', BASE_URL)}
            onClick={(e) => {
              e.preventDefault();
              navigateToHome();
            }}
            className="order-1 group inline-flex items-center whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-paper rounded-lg"
            aria-label="Game Vô Tri — Trang chủ"
          >
            <BrandLogo size="header" />
          </a>

          <nav aria-label="Điều hướng chính" className="hidden lg:flex order-2 items-center gap-2.5 xl:gap-3.5 text-[13px] xl:text-sm font-medium text-ink-muted min-w-0">
            {APP_NAV_ROUTES.map((route) => {
              const active = !activePage && !showHiddenGameList && searchResultsQuery === null && activeAppPage === route.id;
              return (
                <a
                  key={route.id}
                  href={buildAppUrl(route.path, BASE_URL)}
                  onClick={(e) => {
                    e.preventDefault();
                    navigateToAppPage(route.id);
                  }}
                  aria-current={active ? 'page' : undefined}
                  className={`inline-flex items-center gap-1 hover:text-ink transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'text-ink font-semibold underline underline-offset-8 decoration-accent decoration-2'
                      : ''
                  }`}
                >
                  {route.id === 'classroom' && <GraduationCap className="w-3.5 h-3.5 text-accent" />}
                  {route.id === 'tournament' && <Trophy className="w-3.5 h-3.5 text-accent" />}
                  <span>{route.label}</span>
                  {route.id === 'favorites' && progress.favorites.length > 0 && (
                    <span className="font-mono text-[11px] text-accent tabular-nums">
                      ({progress.favorites.length})
                    </span>
                  )}
                </a>
              );
            })}
          </nav>

          <NavbarSearch
            games={GAMES}
            value={navbarQuery}
            onChange={setNavbarQuery}
            onSubmitSearch={openSearchResults}
            onSelectGame={(id) => openGamePage(id, {uiMode: 'game'})}
            onSelectTag={(tag) => openSearchResults(tag)}
            className="order-4 basis-full md:order-3 md:basis-auto md:flex-1 lg:flex-none md:max-w-xs lg:w-40 xl:w-48 2xl:w-56"
          />

          <div className="order-2 md:order-4 flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => openSettingsModal('ui')}
              aria-label="Cài đặt giao diện và dữ liệu"
              title="Cài đặt giao diện và dữ liệu"
              className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg border border-hairline bg-surface hover:bg-surface-muted text-ink text-xs xl:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Settings className="w-4 h-4 text-ink-muted" />
              <span className="hidden xl:inline">Cài đặt</span>
            </button>

            <button
              type="button"
              onClick={() => handlePickRandom(activeGameId)}
              className="inline-flex items-center gap-1.5 px-3 xl:px-3.5 py-2 rounded-lg bg-accent hover:bg-accent-hover text-white text-xs xl:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Shuffle className="w-4 h-4" />
              <span className="hidden sm:inline">Chơi ngẫu nhiên</span>
              <span className="sm:hidden">Ngẫu nhiên</span>
            </button>
          </div>
        </div>

        {/* Compact horizontal page strip for tablet & mobile */}
        <nav
          aria-label="Điều hướng di động"
          className="lg:hidden border-t border-hairline/70 px-4 sm:px-8 py-2 flex items-center gap-1.5 overflow-x-auto"
        >
          {APP_NAV_ROUTES.map((route) => {
            const active = !activePage && !showHiddenGameList && searchResultsQuery === null && activeAppPage === route.id;
            return (
              <a
                key={route.id}
                href={buildAppUrl(route.path, BASE_URL)}
                onClick={(e) => {
                  e.preventDefault();
                  navigateToAppPage(route.id);
                }}
                aria-current={active ? 'page' : undefined}
                className={`inline-flex items-center gap-1 px-3 py-1 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-ink text-paper font-semibold'
                    : 'bg-surface-muted text-ink-muted hover:text-ink'
                }`}
              >
                <span>{route.label}</span>
                {route.id === 'favorites' && progress.favorites.length > 0 && (
                  <span className="font-mono text-[10px] opacity-85">({progress.favorites.length})</span>
                )}
              </a>
            );
          })}
        </nav>
      </header>

      <main id="top" className="flex-1">
        {activeGame ? (
          <GameStage
            game={activeGame}
            baseUrl={BASE_URL}
            relatedGames={relatedGamesForActive}
            highScore={progress.highScores[activeGame.id]}
            isFavorite={progress.favorites.includes(activeGame.id)}
            isLiked={progress.likedGames.includes(activeGame.id)}
            likeCount={getDisplayLikes(activeGame.id)}
            playCount={getDisplayPlays(activeGame.id)}
            muted={progress.muted}
            classroomUiMode={classroomUiMode}
            onSwitchClassroomUiMode={setClassroomUiMode}
            onClose={closeGamePage}
            onToggleFavorite={handleToggleFavorite}
            onToggleLike={handleToggleLike}
            onToggleMute={handleToggleMute}
            onScore={handleScore}
            onPlayStart={handlePlayStart}
            onPickAnother={() => handlePickRandom(activeGame.id)}
            onSelectGame={(nextId) => openGamePage(nextId, {uiMode: 'game'})}
            onSelectTag={(tag) => openSearchResults(tag)}
            onSelectClassroomTool={(nextId) => openGamePage(nextId, {uiMode: 'classroom'})}
          />
        ) : showHiddenGameList ? (
          <HiddenGameListPage
            games={GAMES}
            baseUrl={BASE_URL}
            onSelectGame={(nextId) => openGamePage(nextId, {uiMode: 'game'})}
            onBackHome={() => navigateToHome()}
          />
        ) : activePage ? (
          <SiteInfoPage
            pageId={activePage}
            baseUrl={BASE_URL}
            stats={{
              totalGames: GAMES.length,
              localGames: localGamesCount,
              externalGames: externalGamesCount,
            }}
            onNavigatePage={navigateToPage}
            onBackHome={() => navigateToHome()}
          />
        ) : searchResultsQuery !== null ? (
          <section aria-label="Kết quả tìm kiếm trò chơi" className="max-w-6xl mx-auto px-5 sm:px-8 pt-10 sm:pt-12 pb-20">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 pb-6 border-b border-hairline mb-6">
              <div>
                <p className="text-xs font-semibold text-accent mb-2">Tìm kiếm toàn bộ kho {GAMES.length} trò chơi</p>
                <h1 className="font-display font-bold text-ink tracking-tight text-2xl sm:text-4xl">
                  {searchResultsQuery.trim()
                    ? `Kết quả cho "${searchResultsQuery.trim()}"`
                    : 'Tìm kiếm theo tên, ID hoặc tag'}
                </h1>
                <p className="text-sm text-ink-muted mt-1.5">
                  Tìm thấy <strong className="text-ink tabular-nums">{searchResultsGamesList.length}</strong> trò chơi phù hợp (hỗ trợ không dấu, mã ID như <code className="font-mono text-ink">vn02</code>, <code className="font-mono text-ink">m007</code> và tag).
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigateToHome()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-hairline bg-surface hover:bg-surface-muted text-sm font-medium text-ink cursor-pointer self-start md:self-auto whitespace-nowrap"
              >
                <span>Quay lại Trang chủ</span>
              </button>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
              <div className="relative flex-1 max-w-lg">
                <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchResultsQuery}
                  onChange={(e) => {
                    const next = e.target.value;
                    setSearchResultsQuery(next);
                    setNavbarQuery(next);
                    setVisibleCount(24);
                  }}
                  placeholder="Nhập tên, không dấu, ID (vd: vn02, m007) hoặc tag..."
                  aria-label="Lọc lại kết quả tìm kiếm"
                  className="w-full pl-9 pr-9 py-2.5 text-sm rounded-lg border border-hairline bg-surface focus:outline-none focus:ring-2 focus:ring-accent/35"
                />
                {searchResultsQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchResultsQuery('');
                      setNavbarQuery('');
                    }}
                    aria-label="Xóa từ khóa kết quả"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-ink-muted hover:text-ink cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortKey)}
                aria-label="Sắp xếp kết quả tìm kiếm"
                className="px-3 py-2.5 text-sm rounded-lg border border-hairline bg-surface text-ink focus:outline-none focus:ring-2 focus:ring-accent/35 cursor-pointer"
              >
                <option value="featured">Liên quan nhất</option>
                <option value="most-played">Chơi nhiều nhất</option>
                <option value="most-liked">Thích nhiều nhất</option>
                <option value="title">Tên A–Z</option>
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 mb-8">
              <span className="text-xs text-ink-muted mr-1">Gợi ý nhanh:</span>
              {GAME_TAG_SUGGESTIONS.slice(0, 14).map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => openSearchResults(tag)}
                  className={`px-2.5 py-1 rounded-md border text-xs font-medium transition-colors cursor-pointer ${
                    searchResultsQuery.trim().toLowerCase() === tag.toLowerCase()
                      ? 'bg-ink text-paper border-ink'
                      : 'bg-surface border-hairline text-ink-muted hover:text-ink hover:border-ink/30'
                  }`}
                >
                  {tag}
                </button>
              ))}
            </div>

            {searchResultsGamesList.length === 0 ? (
              <div className="py-16 text-center border-y border-hairline space-y-3">
                <p className="font-display text-lg font-semibold text-ink">
                  Không tìm thấy trò chơi khớp "{searchResultsQuery}"
                </p>
                <p className="text-sm text-ink-muted">
                  Thử gõ không dấu (vd: lua va nuoc, khoi vuong, vit) hoặc nhấn một tag gợi ý ở trên.
                </p>
                <button
                  type="button"
                  onClick={() => openSearchResults('')}
                  className="px-4 py-2 rounded-lg bg-ink text-paper text-sm font-medium cursor-pointer"
                >
                  Xem toàn bộ trò chơi
                </button>
              </div>
            ) : (
              <>
                <div className={`grid ${gridColumnsClass}`}>
                  {searchResultsGamesList.slice(0, visibleCount).map((game) => {
                    const matchedTags = searchResultsQuery.trim()
                      ? getMatchedTags(searchResultsQuery, game.tags).slice(0, 2)
                      : [];
                    return (
                      <div key={game.id} className="flex flex-col">
                        {renderGameCard(game)}
                        <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px]">
                          <code className="font-mono px-1.5 py-0.5 rounded bg-surface-muted text-ink-muted">
                            {game.id}
                          </code>
                          {matchedTags.map((tag) => (
                            <span
                              key={tag}
                              className="px-2 py-0.5 rounded bg-[#fdece8] dark:bg-accent/15 text-accent font-medium"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
                {searchResultsGamesList.length > visibleCount && (
                  <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
                    <button
                      type="button"
                      onClick={() => setVisibleCount((c) => c + pageSize)}
                      className="px-6 py-2.5 rounded-lg bg-ink hover:opacity-90 text-paper text-sm font-semibold transition-opacity cursor-pointer"
                    >
                      Xem thêm ({searchResultsGamesList.length - visibleCount} trò còn lại)
                    </button>
                  </div>
                )}
              </>
            )}
          </section>
        ) : activeAppPage === 'tournament' ? (
          <TournamentView
            muted={progress.muted}
            onToggleMute={handleToggleMute}
            onScore={handleScore}
            onPlayStart={handlePlayStart}
            onBackHome={() => navigateToHome()}
          />
        ) : activeAppPage === 'featured' ? (
          <section className="max-w-6xl mx-auto px-5 sm:px-8 pt-10 sm:pt-12 pb-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch pb-10 border-b border-hairline mb-10">
              <div className="lg:col-span-7 flex flex-col justify-center">
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent mb-3">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Tuyển chọn đặc sắc</span>
                </p>
                <h1 className="font-display font-bold text-ink tracking-tight leading-[1.08] text-[clamp(2rem,4vw,3.1rem)] text-balance mb-4">
                  Trò chơi nổi bật & 3D
                </h1>
                <p className="text-base text-ink-muted max-w-xl leading-relaxed mb-6">
                  Những tựa game được yêu thích nhất, có hiệu ứng 3D sống động và vào chơi được ngay không cần cài đặt.
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => openGamePage(featuredGame.id)}
                    className="px-5 py-2.5 rounded-lg bg-ink hover:opacity-90 text-paper text-sm font-semibold transition-opacity cursor-pointer"
                  >
                    Chơi {featuredGame.title}
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePickRandom(activeGameId)}
                    className="px-4 py-2.5 rounded-lg border border-hairline bg-surface hover:bg-surface-muted text-sm font-medium text-ink transition-colors cursor-pointer"
                  >
                    Thử 1 trò bất kỳ
                  </button>
                </div>
              </div>
              <div className="lg:col-span-5 flex items-center">
                <button
                  type="button"
                  onClick={() => openGamePage(featuredGame.id)}
                  className="group block w-full aspect-[640/420] rounded-2xl overflow-hidden border border-hairline bg-[#f5f0e4] cursor-pointer"
                  aria-label={`Mở ngay ${featuredGame.title}`}
                >
                  <HeroArcadeIllustration className="w-full h-full transition-transform duration-300 group-hover:scale-[1.02]" />
                </button>
              </div>
            </div>

            <FeaturedLeaderboard
              entries={featuredLeaderboardEntries}
              mode={rankingMode}
              baseUrl={BASE_URL}
              likedGames={progress.likedGames}
              loading={leaderboardLoading}
              pendingLikes={pendingLikes}
              onModeChange={setRankingMode}
              onRefresh={() => void refreshGlobalStats(rankingMode)}
              onPlayGame={(gameId) => openGamePage(gameId)}
              onToggleLike={handleToggleLike}
            />

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-7">
              <p className="text-sm text-ink-muted">
                Đang hiển thị <strong className="text-ink tabular-nums">{featuredGamesList.length}</strong> trò nổi bật & 3D
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <div className="relative flex-1 sm:flex-none sm:w-56">
                  <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Tìm game nổi bật..."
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
                  aria-label="Sắp xếp game nổi bật"
                  className="px-3 py-2 text-sm rounded-lg border border-hairline bg-surface text-ink focus:outline-none focus:ring-2 focus:ring-accent/35 cursor-pointer"
                >
                  <option value="featured">Bảng xếp hạng</option>
                  <option value="most-played">Chơi nhiều nhất</option>
                  <option value="most-liked">Thích nhiều nhất</option>
                  <option value="title">Tên A–Z</option>
                </select>
              </div>
            </div>

            {featuredGamesList.length === 0 ? (
              <div className="py-16 text-center border-y border-hairline">
                <p className="font-display text-lg font-semibold text-ink mb-2">Không tìm thấy trò phù hợp</p>
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="px-4 py-2 rounded-lg bg-ink text-paper text-sm font-medium cursor-pointer"
                >
                  Xóa từ khóa tìm kiếm
                </button>
              </div>
            ) : (
              <>
                <div className={`grid ${gridColumnsClass}`}>
                  {featuredGamesList.slice(0, searchQuery.trim() ? featuredGamesList.length : visibleCount).map((game) => renderGameCard(game))}
                </div>
                {!searchQuery.trim() && featuredGamesList.length > visibleCount && (
                  <div className="mt-10 flex justify-center">
                    <button
                      type="button"
                      onClick={() => setVisibleCount((c) => c + pageSize)}
                      className="px-6 py-2.5 rounded-lg bg-ink hover:opacity-90 text-paper text-sm font-semibold transition-opacity cursor-pointer"
                    >
                      Xem thêm ({featuredGamesList.length - visibleCount} trò còn lại)
                    </button>
                  </div>
                )}
              </>
            )}
          </section>
        ) : activeAppPage === 'asmr' ? (
          <section className="max-w-6xl mx-auto px-5 sm:px-8 pt-10 sm:pt-12 pb-20">
            <div className="rounded-2xl border border-hairline bg-[#f0f5f1] dark:bg-surface p-6 sm:p-10 mb-10 flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div className="max-w-2xl">
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0f766e] mb-2.5">
                  <Headphones className="w-4 h-4" />
                  <span>Góc thư giãn âm thanh thực</span>
                </p>
                <h1 className="font-display font-bold text-ink tracking-tight leading-[1.08] text-[clamp(2rem,4vw,3.1rem)] mb-3">
                  ASMR xả stress
                </h1>
                <p className="text-sm sm:text-base text-ink-muted leading-relaxed">
                  Gõ phím cơ, bóp bóng khí, cắt xà phòng, nghe mưa rơi và các thao tác thủ công dịu tai. Đeo tai nghe để cảm nhận rõ nhất từng âm thanh thu âm thực.
                </p>
              </div>
              <dl className="flex flex-wrap gap-6 text-sm shrink-0">
                <div>
                  <dt className="text-xs text-ink-muted">Trò ASMR</dt>
                  <dd className="font-mono text-2xl font-semibold text-ink tabular-nums">{totalAsmrCount}</dd>
                </div>
                <div>
                  <dt className="text-xs text-ink-muted">Tệp âm thanh thực</dt>
                  <dd className="font-mono text-2xl font-semibold text-[#0f766e] tabular-nums">62</dd>
                </div>
              </dl>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-7">
              <p className="text-sm text-ink-muted">
                Hiển thị <strong className="text-ink tabular-nums">{asmrGamesList.length}</strong> trò chơi ASMR
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <div className="relative flex-1 sm:flex-none sm:w-56">
                  <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Tìm game ASMR..."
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
                  aria-label="Sắp xếp game ASMR"
                  className="px-3 py-2 text-sm rounded-lg border border-hairline bg-surface text-ink focus:outline-none focus:ring-2 focus:ring-accent/35 cursor-pointer"
                >
                  <option value="featured">Ngẫu nhiên</option>
                  <option value="most-played">Chơi nhiều nhất</option>
                  <option value="most-liked">Thích nhiều nhất</option>
                  <option value="title">Tên A–Z</option>
                </select>
              </div>
            </div>

            {asmrGamesList.length === 0 ? (
              <div className="py-16 text-center border-y border-hairline">
                <p className="font-display text-lg font-semibold text-ink mb-2">Không tìm thấy trò ASMR phù hợp</p>
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="px-4 py-2 rounded-lg bg-ink text-paper text-sm font-medium cursor-pointer"
                >
                  Xóa từ khóa tìm kiếm
                </button>
              </div>
            ) : (
              <>
                <div className={`grid ${gridColumnsClass}`}>
                  {asmrGamesList.slice(0, searchQuery.trim() ? asmrGamesList.length : visibleCount).map((game) => renderGameCard(game))}
                </div>
                {!searchQuery.trim() && asmrGamesList.length > visibleCount && (
                  <div className="mt-10 flex justify-center">
                    <button
                      type="button"
                      onClick={() => setVisibleCount((c) => c + pageSize)}
                      className="px-6 py-2.5 rounded-lg bg-ink hover:opacity-90 text-paper text-sm font-semibold transition-opacity cursor-pointer"
                    >
                      Xem thêm ({asmrGamesList.length - visibleCount} trò còn lại)
                    </button>
                  </div>
                )}
              </>
            )}
          </section>
        ) : activeAppPage === 'two-player' ? (
          <section className="max-w-6xl mx-auto px-5 sm:px-8 pt-10 sm:pt-12 pb-20">
            <div className="rounded-2xl border border-hairline bg-surface p-6 sm:p-10 mb-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="max-w-2xl">
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent mb-2.5">
                  <Users className="w-4 h-4" />
                  <span>Chơi chung cùng máy</span>
                </p>
                <h1 className="font-display font-bold text-ink tracking-tight leading-[1.08] text-[clamp(2rem,4vw,3.1rem)] mb-3">
                  Game 2–4 người chơi
                </h1>
                <p className="text-sm sm:text-base text-ink-muted leading-relaxed">
                  Đối kháng vui nhộn trên cùng bàn phím hoặc màn hình cảm ứng — rủ bạn bè vào so tài ngay hoặc mở giải đấu nhiều hiệp.
                </p>
              </div>
              <button
                type="button"
                onClick={navigateToTournament}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Trophy className="w-4 h-4" />
                <span>Mở Giải đấu 2–4P</span>
              </button>
            </div>

            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-7">
              <div className="flex items-center gap-1 p-1 bg-surface-muted rounded-lg w-fit">
                {[
                  {key: 'all' as const, label: `Tất cả (${totalMultiplayerCount})`},
                  {key: '2p' as const, label: `2 người (${total2PCount})`},
                  {key: '4p' as const, label: `4 người (${total4PCount})`},
                ].map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => {
                      setMultiplayerScope(opt.key);
                      setVisibleCount(pageSize);
                    }}
                    className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                      multiplayerScope === opt.key
                        ? 'bg-surface text-ink shadow-xs'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="relative flex-1 sm:flex-none sm:w-56">
                  <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Tìm game nhiều người..."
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
                  aria-label="Sắp xếp game nhiều người"
                  className="px-3 py-2 text-sm rounded-lg border border-hairline bg-surface text-ink focus:outline-none focus:ring-2 focus:ring-accent/35 cursor-pointer"
                >
                  <option value="featured">Ngẫu nhiên</option>
                  <option value="most-played">Chơi nhiều nhất</option>
                  <option value="most-liked">Thích nhiều nhất</option>
                  <option value="title">Tên A–Z</option>
                </select>
              </div>
            </div>

            {multiplayerGamesList.length === 0 ? (
              <div className="py-16 text-center border-y border-hairline">
                <p className="font-display text-lg font-semibold text-ink mb-2">Không tìm thấy trò chơi phù hợp</p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setMultiplayerScope('all');
                  }}
                  className="px-4 py-2 rounded-lg bg-ink text-paper text-sm font-medium cursor-pointer"
                >
                  Xem lại tất cả
                </button>
              </div>
            ) : (
              <>
                <div className={`grid ${gridColumnsClass}`}>
                  {multiplayerGamesList.slice(0, searchQuery.trim() ? multiplayerGamesList.length : visibleCount).map((game) => renderGameCard(game))}
                </div>
                {!searchQuery.trim() && multiplayerGamesList.length > visibleCount && (
                  <div className="mt-10 flex justify-center">
                    <button
                      type="button"
                      onClick={() => setVisibleCount((c) => c + pageSize)}
                      className="px-6 py-2.5 rounded-lg bg-ink hover:opacity-90 text-paper text-sm font-semibold transition-opacity cursor-pointer"
                    >
                      Xem thêm ({multiplayerGamesList.length - visibleCount} trò còn lại)
                    </button>
                  </div>
                )}
              </>
            )}
          </section>
        ) : activeAppPage === 'classroom' ? (
          <section className="max-w-6xl mx-auto px-5 sm:px-8 pt-10 sm:pt-12 pb-20">
            <div className="classroom-studio rounded-2xl border border-hairline p-5 sm:p-8 space-y-12">
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-hairline">
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-accent">
                    Không gian giáo dục · Trình chiếu toàn màn hình
                  </p>
                  <h1 className="font-display text-3xl sm:text-4xl font-bold text-ink tracking-tight">
                    Bộ công cụ dành cho lớp học
                  </h1>
                  <p className="text-sm sm:text-base text-ink-muted max-w-2xl leading-relaxed">
                    {CLASSROOM_GAMES.length} công cụ giảng dạy và hoạt động tương tác được chia thành {CLASSROOM_GROUPS.length} nhóm rõ ràng. Danh sách học sinh lưu chung và trình chiếu toàn màn hình không xao nhãng.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => openGamePage('cls-flashcards')}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <GraduationCap className="w-4 h-4 shrink-0" />
                    <span>Mở Thẻ Ghi Nhớ</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openGamePage('cls-random-drawer')}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-surface border border-hairline hover:bg-surface-muted text-ink text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <span>Mở Bảng Random</span>
                  </button>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 -mt-6">
                <p className="text-sm text-ink-muted">
                  Có <strong className="text-ink tabular-nums">{classroomFilteredGames.length}</strong> công cụ lớp học
                </p>
                <div className="relative sm:w-64">
                  <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Tìm công cụ lớp học..."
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
              </div>

              {classroomFilteredGames.length === 0 ? (
                <div className="py-12 text-center border-y border-hairline">
                  <p className="font-display text-lg font-semibold text-ink mb-2">Không tìm thấy công cụ phù hợp</p>
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="px-4 py-2 rounded-lg bg-ink text-paper text-sm font-medium cursor-pointer"
                  >
                    Hiện tất cả công cụ
                  </button>
                </div>
              ) : (
                CLASSROOM_GROUPS.map((group) => {
                  const GroupIcon = CLASSROOM_GROUP_ICONS[group.id];
                  const groupGames = classroomFilteredGames.filter((g) => g.classroomGroup === group.id);
                  if (groupGames.length === 0) return null;
                  return (
                    <section key={group.id} aria-labelledby={`classroom-group-${group.id}`}>
                      <div className="flex items-start justify-between gap-4 mb-6 pb-3 border-b border-hairline">
                        <div className="flex items-start gap-3">
                          <span className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-surface border border-hairline text-accent shrink-0 mt-0.5">
                            <GroupIcon className="w-4 h-4" />
                          </span>
                          <div>
                            <h2
                              id={`classroom-group-${group.id}`}
                              className="font-display text-xl font-bold text-ink tracking-tight"
                            >
                              {group.order}. {group.title}
                            </h2>
                            <p className="text-sm text-ink-muted mt-0.5">{group.description}</p>
                          </div>
                        </div>
                        <span className="hidden sm:inline text-xs text-ink-muted tabular-nums whitespace-nowrap shrink-0 mt-1">
                          {groupGames.length} công cụ
                        </span>
                      </div>
                      <div className={`grid ${gridColumnsClass}`}>
                        {groupGames.map((game) => renderGameCard(game))}
                      </div>
                    </section>
                  );
                })
              )}
            </div>
          </section>
        ) : activeAppPage === 'favorites' ? (
          <section className="max-w-6xl mx-auto px-5 sm:px-8 pt-10 sm:pt-12 pb-20">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-5 pb-8 border-b border-hairline mb-10">
              <div>
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent mb-2.5">
                  <Heart className="w-4 h-4 fill-current" />
                  <span>Bộ sưu tập cá nhân</span>
                </p>
                <h1 className="font-display font-bold text-ink tracking-tight leading-[1.08] text-[clamp(2rem,4vw,3.1rem)] mb-2">
                  Trò chơi yêu thích
                </h1>
                <p className="text-sm sm:text-base text-ink-muted">
                  {progress.favorites.length > 0
                    ? `Bạn đã lưu ${progress.favorites.length} trò chơi ngay trên trình duyệt này.`
                    : 'Nhấn biểu tượng trái tim trên bất kỳ trò nào để lưu vào đây.'}
                </p>
              </div>
              {progress.favorites.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    const pool = favoriteGamesList.length > 0 ? favoriteGamesList : GAMES.filter((g) => progress.favorites.includes(g.id));
                    const picked = pool[Math.floor(Math.random() * pool.length)];
                    if (picked) openGamePage(picked.id);
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Shuffle className="w-4 h-4" />
                  <span>Chọn ngẫu nhiên từ Yêu thích</span>
                </button>
              )}
            </div>

            {progress.favorites.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-hairline bg-surface px-6 py-16 text-center">
                <Heart className="w-10 h-10 text-ink-muted/50 mx-auto mb-3" />
                <h2 className="font-display text-xl font-bold text-ink mb-2">Chưa có trò chơi nào được lưu</h2>
                <p className="text-sm text-ink-muted max-w-md mx-auto mb-6">
                  Khi lướt kho trò chơi, bấm vào nút trái tim ở góc thẻ game để thêm vào danh sách Yêu thích và mở lại bất cứ lúc nào.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => navigateToAppPage('featured')}
                    className="px-5 py-2.5 rounded-lg bg-ink hover:opacity-90 text-paper text-sm font-semibold transition-opacity cursor-pointer"
                  >
                    Xem trò chơi nổi bật
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateToHome()}
                    className="px-5 py-2.5 rounded-lg border border-hairline bg-paper hover:bg-surface-muted text-sm font-medium text-ink transition-colors cursor-pointer"
                  >
                    Về Trang chủ
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-7">
                  <div className="relative sm:w-64">
                    <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Tìm trong yêu thích..."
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
                    aria-label="Sắp xếp yêu thích"
                    className="px-3 py-2 text-sm rounded-lg border border-hairline bg-surface text-ink focus:outline-none focus:ring-2 focus:ring-accent/35 cursor-pointer"
                  >
                    <option value="featured">Thứ tự lưu</option>
                    <option value="most-played">Chơi nhiều nhất</option>
                    <option value="most-liked">Thích nhiều nhất</option>
                    <option value="title">Tên A–Z</option>
                  </select>
                </div>
                {favoriteGamesList.length === 0 ? (
                  <div className="py-16 text-center border-y border-hairline">
                    <p className="font-display text-lg font-semibold text-ink mb-2">Không tìm thấy trò yêu thích phù hợp</p>
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="px-4 py-2 rounded-lg bg-ink text-paper text-sm font-medium cursor-pointer"
                    >
                      Xóa từ khóa tìm kiếm
                    </button>
                  </div>
                ) : (
                  <div className={`grid ${gridColumnsClass}`}>
                    {favoriteGamesList.map((game) => renderGameCard(game))}
                  </div>
                )}
              </>
            )}
          </section>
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
                  onClick={() => openGamePage(featuredGame.id)}
                  className="px-6 py-3 rounded-lg bg-ink hover:opacity-90 text-paper font-semibold transition-opacity cursor-pointer whitespace-nowrap"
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

            <div className="lg:col-span-6 flex items-center">
              <button
                type="button"
                onClick={() => openGamePage(featuredGame.id)}
                className="group block w-full aspect-[640/420] rounded-2xl overflow-hidden border border-hairline bg-[#f5f0e4] cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/40"
                aria-label={`Chơi ngay ${featuredGame.title}`}
              >
                <HeroArcadeIllustration className="w-full h-full transition-transform duration-300 group-hover:scale-[1.02]" />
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

          {/* Dedicated page portal strip on Home */}
          <div className="mt-8 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {[
              {id: 'featured' as const, label: 'Nổi bật', meta: `${totalFeaturedCount} trò`, icon: Sparkles},
              {id: 'asmr' as const, label: 'ASMR', meta: `${totalAsmrCount} trò`, icon: Headphones},
              {id: 'two-player' as const, label: '2 người chơi', meta: `${total2PCount} trò`, icon: Users},
              {id: 'classroom' as const, label: 'Cho lớp học', meta: `${CLASSROOM_GAMES.length} công cụ`, icon: GraduationCap},
              {id: 'favorites' as const, label: 'Yêu thích', meta: `${progress.favorites.length} đã lưu`, icon: Heart},
              {id: 'tournament' as const, label: 'Giải đấu', meta: '2–4 người', icon: Trophy},
            ].map((item) => {
              const Icon = item.icon;
              return (
                <a
                  key={item.id}
                  href={buildAppUrl(getAppRouteConfig(item.id).path, BASE_URL)}
                  onClick={(e) => {
                    e.preventDefault();
                    navigateToAppPage(item.id);
                  }}
                  className="group rounded-xl border border-hairline bg-surface hover:border-accent/50 px-4 py-3.5 transition-colors flex flex-col gap-1"
                >
                  <Icon className="w-4 h-4 text-accent mb-1" />
                  <span className="font-display text-sm font-bold text-ink group-hover:text-accent transition-colors">
                    {item.label}
                  </span>
                  <span className="text-xs text-ink-muted tabular-nums">{item.meta}</span>
                </a>
              );
            })}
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
                <option value="most-liked">Thích nhiều nhất</option>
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
                    setVisibleCount(pageSize);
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
                className="px-4 py-2 rounded-lg bg-ink text-paper text-sm font-medium cursor-pointer"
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
                    onClick={() => openGamePage('cls-flashcards')}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <GraduationCap className="w-4 h-4 shrink-0" />
                    <span>Mở Thẻ Ghi Nhớ</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openGamePage('cls-random-drawer')}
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
                    <div className={`grid ${gridColumnsClass}`}>
                      {groupGames.map((game) => renderGameCard(game))}
                    </div>
                  </section>
                );
              })}
            </div>
          ) : (
            <>
            <div className={`grid ${gridColumnsClass}`}>
              {visibleGames.slice(0, searchQuery.trim() ? visibleGames.length : visibleCount).map((game) => renderGameCard(game))}
            </div>
            {!searchQuery.trim() && visibleGames.length > visibleCount && (
              <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
                <button
                  type="button"
                  onClick={() => setVisibleCount((c) => c + pageSize)}
                  className="px-6 py-2.5 rounded-lg bg-ink hover:opacity-90 text-paper text-sm font-semibold transition-opacity cursor-pointer"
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
                    href={buildAppUrl(route.path, BASE_URL)}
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

            <div className="flex flex-wrap items-center gap-4 shrink-0">
              <button
                type="button"
                onClick={() => openSettingsModal('data')}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-ink hover:text-accent underline underline-offset-4 cursor-pointer whitespace-nowrap"
              >
                <Settings className="w-3.5 h-3.5" />
                <span>Cài đặt & Quản lý dữ liệu</span>
              </button>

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
                href={buildAppUrl('/', BASE_URL)}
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

      <SettingsModal
        open={settingsOpen}
        initialTab={settingsTab}
        uiSettings={uiSettings}
        progress={progress}
        games={GAMES}
        onClose={() => setSettingsOpen(false)}
        onChangeUiSettings={handleChangeUiSettings}
        onResetUiSettings={handleResetUiSettings}
        onToggleMute={handleToggleMute}
        onClearProgressSection={handleClearProgressSection}
        onRemoveHighScore={handleRemoveHighScore}
        onRemoveFavorite={handleRemoveFavorite}
        onClearDataBucket={handleClearDataBucket}
        onReloadImportedData={handleReloadImportedData}
      />
    </div>
  );
}
