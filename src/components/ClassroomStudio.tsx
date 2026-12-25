import {useCallback, useEffect, useMemo, useRef, useState, type ReactNode} from 'react';
import {
  ArrowLeft,
  Bookmark,
  ExternalLink,
  Gamepad2,
  HelpCircle,
  Maximize2,
  Minimize2,
  PanelLeft,
  PanelLeftClose,
  Search,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {CLASSROOM_GAMES, CLASSROOM_GROUPS} from '../data/externalClassroomGames';
import {buildGameTags} from '../data/gameTags';
import type {GameMeta} from '../types';
import {matchesSearchQuery} from '../utils/search';
import {buildAppUrl} from '../utils/siteRoutes';
import {ExternalEmbedStage} from './ExternalEmbedStage';
import {GameCoverMedia} from './GameIllustrations';

interface ClassroomStudioProps {
  game: GameMeta;
  baseUrl?: string;
  relatedGames?: GameMeta[];
  isFavorite: boolean;
  muted: boolean;
  onClose: () => void;
  onSelectGame: (gameId: string) => void;
  onSwitchToGameUi?: () => void;
  onToggleFavorite: (id: string) => void;
  onToggleMute: () => void;
  onPlayStart: (gameId: string) => void;
  children: ReactNode;
}

export function ClassroomStudio({
  game,
  baseUrl = '/',
  relatedGames = [],
  isFavorite,
  muted,
  onClose,
  onSelectGame,
  onSwitchToGameUi,
  onToggleFavorite,
  onToggleMute,
  onPlayStart,
  children,
}: ClassroomStudioProps) {
  const studioRef = useRef<HTMLDivElement | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const [drawerQuery, setDrawerQuery] = useState('');

  const activeGroup = useMemo(
    () => CLASSROOM_GROUPS.find((g) => g.id === game.classroomGroup),
    [game.classroomGroup],
  );

  const filteredGroups = useMemo(() => {
    const q = drawerQuery.trim();
    return CLASSROOM_GROUPS.map((group) => {
      const items = CLASSROOM_GAMES.filter((item) => {
        if (item.classroomGroup !== group.id) return false;
        if (!q) return true;
        return matchesSearchQuery(q, [
          item.id,
          item.title,
          item.description,
          group.title,
          ...buildGameTags(item),
        ]);
      });
      return {group, items};
    }).filter((entry) => entry.items.length > 0);
  }, [drawerQuery]);

  useEffect(() => {
    setShowGuide(false);
  }, [game.id]);

  useEffect(() => {
    const onFullscreenChange = () => {
      if (!document.fullscreenElement) {
        setFocusMode(false);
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

  const toggleFocusFullscreen = useCallback(() => {
    const next = !focusMode;
    setFocusMode(next);
    if (next) {
      setSidebarOpen(false);
      setShowGuide(false);
      if (document.fullscreenEnabled && studioRef.current?.requestFullscreen) {
        studioRef.current.requestFullscreen().catch(() => {});
      }
    } else if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    }
    window.requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
  }, [focusMode]);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (showGuide) {
          setShowGuide(false);
        } else if (sidebarOpen) {
          setSidebarOpen(false);
        } else if (focusMode) {
          if (document.fullscreenElement) {
            document.exitFullscreen?.().catch(() => {});
          }
          setFocusMode(false);
          window.requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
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
  }, [onClose, focusMode, sidebarOpen, showGuide]);

  // Trigger resize after sidebar/presentation toggle so 3D/2D canvases fit cleanly
  useEffect(() => {
    const timer = window.setTimeout(() => {
      window.dispatchEvent(new Event('resize'));
    }, 60);
    return () => window.clearTimeout(timer);
  }, [sidebarOpen, focusMode, game.id]);

  return (
    <div
      ref={studioRef}
      role="dialog"
      aria-modal="true"
      aria-label={`Không gian lớp học: ${game.title}`}
      data-presenting={focusMode ? 'true' : undefined}
      className="classroom-studio fixed inset-0 z-50 w-screen h-screen flex flex-col overflow-hidden"
    >
      {/* Floating exit bar when in pure projector focus mode */}
      {focusMode && (
        <button
          type="button"
          onClick={toggleFocusFullscreen}
          aria-label="Thoát trình chiếu, hiện lại bảng thiết lập"
          title="Hiện lại thanh công cụ và bảng thiết lập (Esc)"
          className="absolute top-3 right-3 z-40 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0f172a]/85 hover:bg-[#0f172a] text-white text-xs font-medium backdrop-blur-sm border border-white/15 shadow-sm transition-colors cursor-pointer whitespace-nowrap"
        >
          <Minimize2 className="w-3.5 h-3.5" />
          <span>Thoát trình chiếu</span>
        </button>
      )}

      {/* Clean single-row educational workspace header */}
      {!focusMode && (
        <header className="h-14 shrink-0 px-3 sm:px-5 border-b border-hairline bg-surface flex items-center justify-between gap-4 z-20">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-sm font-medium text-ink-muted hover:text-ink hover:bg-surface-muted transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">Danh sách</span>
            </button>

            <span className="h-5 w-px bg-hairline shrink-0" aria-hidden="true" />

            <button
              type="button"
              onClick={() => setSidebarOpen((v) => !v)}
              aria-expanded={sidebarOpen}
              aria-label={sidebarOpen ? 'Ẩn danh mục công cụ' : 'Mở danh mục công cụ lớp học'}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-sm font-medium border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                sidebarOpen
                  ? 'bg-[#e6f4f2] border-[#99d5ce] text-accent'
                  : 'bg-surface border-hairline text-ink hover:bg-surface-muted'
              }`}
            >
              {sidebarOpen ? (
                <PanelLeftClose className="w-4 h-4 shrink-0" />
              ) : (
                <PanelLeft className="w-4 h-4 shrink-0" />
              )}
              <span className="hidden md:inline">Công cụ</span>
            </button>

            <div className="min-w-0 flex items-baseline gap-2.5 ml-1">
              <h2 className="font-display font-bold text-base sm:text-lg text-ink tracking-tight truncate">
                {game.title}
              </h2>
              {activeGroup && (
                <span className="hidden xl:inline text-xs text-ink-muted truncate whitespace-nowrap">
                  {activeGroup.order}. {activeGroup.title}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {onSwitchToGameUi && (
              <button
                type="button"
                onClick={onSwitchToGameUi}
                aria-label="Chuyển sang UI Game thông thường"
                title="Chuyển sang giao diện Game thông thường"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-hairline bg-surface text-ink-muted hover:text-ink hover:bg-surface-muted text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
              >
                <Gamepad2 className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">UI Game</span>
              </button>
            )}

            {game.externalUrl && (
              <a
                href={game.externalUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => onPlayStart(game.id)}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-accent hover:bg-accent-hover text-white text-xs font-semibold transition-colors whitespace-nowrap"
              >
                <span>Mở tab mới</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}

            <button
              type="button"
              onClick={() => setShowGuide((v) => !v)}
              aria-expanded={showGuide}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                showGuide
                  ? 'bg-[#e6f4f2] border-[#99d5ce] text-accent'
                  : 'bg-surface border-hairline text-ink-muted hover:text-ink hover:bg-surface-muted'
              }`}
            >
              <HelpCircle className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">Hướng dẫn</span>
            </button>

            {!game.externalUrl && (
              <button
                type="button"
                onClick={onToggleMute}
                aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
                title={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
                className="p-2 rounded-lg border border-hairline bg-surface text-ink-muted hover:text-ink hover:bg-surface-muted transition-colors cursor-pointer"
              >
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
            )}

            <button
              type="button"
              onClick={() => onToggleFavorite(game.id)}
              aria-label={isFavorite ? 'Bỏ lưu công cụ' : 'Lưu công cụ yêu thích'}
              title={isFavorite ? 'Bỏ lưu' : 'Lưu vào Yêu thích'}
              className={`p-2 rounded-lg border transition-colors cursor-pointer ${
                isFavorite
                  ? 'bg-[#e6f4f2] border-[#99d5ce] text-accent'
                  : 'bg-surface border-hairline text-ink-muted hover:text-ink hover:bg-surface-muted'
              }`}
            >
              <Bookmark className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
            </button>

            <button
              type="button"
              onClick={toggleFocusFullscreen}
              aria-label="Chế độ trình chiếu toàn màn hình"
              title="Trình chiếu chỉ hiện phần xem trước, ẩn thanh công cụ và bảng thiết lập"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-accent hover:bg-accent-hover text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <Maximize2 className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">Trình chiếu</span>
            </button>
          </div>
        </header>
      )}

      {/* Optional collapsible teacher guide strip */}
      {!focusMode && showGuide && (
        <div className="shrink-0 bg-surface border-b border-hairline px-4 sm:px-6 py-3 flex items-start justify-between gap-4 text-sm">
          <div className="max-w-4xl space-y-1">
            <p className="text-ink leading-relaxed">
              <strong className="font-semibold text-accent">Cách sử dụng: </strong>
              {game.howToPlay}
            </p>
            <p className="text-xs text-ink-muted">
              {game.externalUrl
                ? `Nguồn nhúng ngoài: ${game.sourceLabel}. Nhấn "Mở tab mới" nếu trình duyệt lớp học chặn khung nhúng.`
                : 'Dữ liệu lớp học và nội dung bài tập được lưu tự động trên máy này. Nhấn "Trình chiếu" để ẩn thanh công cụ khi chiếu lên bảng.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowGuide(false)}
            aria-label="Đóng hướng dẫn"
            className="p-1.5 rounded-md text-ink-muted hover:text-ink hover:bg-surface-muted cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main full-viewport workspace body */}
      <div className="relative flex-1 min-h-0 flex overflow-hidden">
        {/* Toggleable Classroom Tool Directory Sidebar */}
        {!focusMode && sidebarOpen && (
          <>
            <button
              type="button"
              aria-label="Đóng danh mục công cụ"
              onClick={() => setSidebarOpen(false)}
              className="md:hidden fixed inset-0 top-14 bg-[#0f172a]/30 z-20 cursor-pointer"
            />
            <aside
              aria-label="Danh mục công cụ lớp học"
              className="w-72 sm:w-80 shrink-0 h-full bg-surface border-r border-hairline flex flex-col overflow-hidden z-30 md:static fixed left-0 top-14 bottom-0"
            >
              <div className="p-3 border-b border-hairline shrink-0">
                <div className="relative">
                  <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={drawerQuery}
                    onChange={(e) => setDrawerQuery(e.target.value)}
                    placeholder="Tìm công cụ (không dấu ok)..."
                    aria-label="Tìm công cụ lớp học"
                    className="w-full pl-9 pr-3 py-2 rounded-lg border border-hairline bg-paper text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-accent/30"
                  />
                </div>
              </div>

              <div className="flex-1 overflow-y-auto custom-scrollbar p-3 space-y-5">
                {filteredGroups.length === 0 ? (
                  <p className="text-xs text-ink-muted text-center py-6">
                    Không tìm thấy công cụ phù hợp.
                  </p>
                ) : (
                  filteredGroups.map(({group, items}) => (
                    <div key={group.id} className="space-y-1">
                      <p className="px-2.5 pb-1 text-xs font-semibold text-ink-muted">
                        {group.order}. {group.title}
                      </p>
                      {items.map((item) => {
                        const isActive = item.id === game.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              onSelectGame(item.id);
                              if (window.innerWidth < 768) {
                                setSidebarOpen(false);
                              }
                            }}
                            aria-current={isActive ? 'page' : undefined}
                            className={`w-full text-left px-2.5 py-2 rounded-lg text-sm transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                              isActive
                                ? 'bg-[#e6f4f2] text-accent font-semibold'
                                : 'text-ink hover:bg-surface-muted'
                            }`}
                          >
                            <span className="truncate">{item.title}</span>
                            {item.externalUrl && (
                              <ExternalLink className="w-3.5 h-3.5 text-ink-muted shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  ))
                )}
              </div>

              <div className="px-4 py-2.5 border-t border-hairline text-xs text-ink-muted shrink-0 tabular-nums">
                {CLASSROOM_GAMES.length} công cụ · Lưu cục bộ
              </div>
            </aside>
          </>
        )}

        {/* Expansive Full-Screen Interactive Stage */}
        <main
          className={`flex-1 min-w-0 min-h-0 flex flex-col ${
            game.externalUrl
              ? 'p-3 sm:p-4 overflow-hidden'
              : `overflow-y-auto overscroll-contain custom-scrollbar px-4 sm:px-6 lg:px-8 ${
                  focusMode ? 'pt-14 pb-5' : 'py-4 sm:py-6'
                }`
          }`}
        >
          <div
            key={game.id}
            className={`w-full flex flex-col ${
              game.externalUrl
                ? 'flex-1 min-h-0 h-full'
                : 'max-w-[1440px] mx-auto my-auto'
            }`}
          >
            {game.externalUrl ? (
              <ExternalEmbedStage
                game={game}
                isFullscreen={focusMode}
                onOpenExternal={() => onPlayStart(game.id)}
              />
            ) : (
              children
            )}
            {!focusMode && !game.externalUrl && relatedGames.length > 0 && (
              <section
                aria-labelledby="classroom-related-heading"
                data-presentation-hide="true"
                className="mt-8 pt-6 border-t border-hairline"
              >
                <div className="flex items-baseline justify-between gap-2 mb-4">
                  <h3 id="classroom-related-heading" className="font-display text-lg font-bold text-ink tracking-tight">
                    Trò chơi liên quan
                  </h3>
                  {activeGroup && (
                    <span className="text-xs text-ink-muted">
                      Cùng nhóm {activeGroup.title}
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                  {relatedGames.slice(0, 4).map((rel) => (
                    <a
                      key={rel.id}
                      href={buildAppUrl(`/${rel.id}`, baseUrl)}
                      onClick={(e) => {
                        if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) {
                          e.preventDefault();
                          onSelectGame(rel.id);
                        }
                      }}
                      className="group block rounded-xl border border-hairline bg-surface overflow-hidden hover:border-accent/50 transition-colors"
                    >
                      <div className="aspect-[360/200] overflow-hidden" style={{backgroundColor: rel.bgTone}}>
                        <GameCoverMedia
                          gameId={rel.id}
                          coverImage={rel.coverImage}
                          title={rel.title}
                          className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                        />
                      </div>
                      <div className="p-2.5">
                        <p className="text-[11px] text-ink-muted truncate">{rel.categoryLabel}</p>
                        <p className="font-display text-sm font-bold text-ink group-hover:text-accent transition-colors truncate">
                          {rel.title}
                        </p>
                      </div>
                    </a>
                  ))}
                </div>
              </section>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
