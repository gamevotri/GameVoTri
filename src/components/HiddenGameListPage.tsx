import {useMemo, useState} from 'react';
import {ArrowLeft, Check, Copy, Download, ExternalLink, Search, X} from 'lucide-react';
import type {GameCategory, GameMeta} from '../types';
import {matchesSearchQuery} from '../utils/search';
import {buildAppUrl} from '../utils/siteRoutes';

interface HiddenGameListPageProps {
  games: readonly GameMeta[];
  baseUrl?: string;
  onSelectGame: (gameId: string) => void;
  onBackHome: () => void;
}

type SourceScope = 'all' | 'local' | 'classroom' | 'external';
type TableSort = 'index' | 'title' | 'id' | 'category';

const CATEGORY_OPTIONS: Array<{value: 'all' | GameCategory; label: string}> = [
  {value: 'all', label: 'Tất cả thể loại'},
  {value: 'vo-tri', label: 'Vô tri'},
  {value: 'asmr', label: 'ASMR'},
  {value: 'phan-xa', label: 'Phản xạ'},
  {value: 'xep-hinh', label: 'Trí tuệ'},
  {value: 'may-rui', label: 'May rủi'},
  {value: 'hai-nguoi', label: '2 người'},
  {value: 'lop-hoc', label: 'Cho lớp học'},
];

function csvEscape(value: string): string {
  const safe = value.replace(/"/g, '""');
  return `"${safe}"`;
}

export function HiddenGameListPage({
  games,
  baseUrl = '/',
  onSelectGame,
  onBackHome,
}: HiddenGameListPageProps) {
  const [query, setQuery] = useState('');
  const [scope, setScope] = useState<SourceScope>('all');
  const [category, setCategory] = useState<'all' | GameCategory>('all');
  const [sortBy, setSortBy] = useState<TableSort>('index');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const counts = useMemo(() => {
    let local = 0;
    let classroom = 0;
    let external = 0;
    for (const g of games) {
      if (g.externalUrl) external++;
      else if (g.category === 'lop-hoc') classroom++;
      else local++;
    }
    return {total: games.length, local, classroom, external};
  }, [games]);

  const filteredGames = useMemo(() => {
    const indexed = games.map((game, idx) => ({game, idx}));
    const list = indexed.filter(({game}) => {
      if (scope === 'external' && !game.externalUrl) return false;
      if (scope === 'classroom' && (game.externalUrl || game.category !== 'lop-hoc')) return false;
      if (scope === 'local' && (game.externalUrl || game.category === 'lop-hoc')) return false;
      if (category !== 'all' && game.category !== category) return false;
      if (
        query.trim() &&
        !matchesSearchQuery(query, [
          game.id,
          game.title,
          game.categoryLabel,
          game.sourceLabel,
          game.description,
          ...(game.tags ?? []),
        ])
      ) {
        return false;
      }
      return true;
    });

    if (sortBy === 'title') {
      list.sort((a, b) => a.game.title.localeCompare(b.game.title, 'vi'));
    } else if (sortBy === 'id') {
      list.sort((a, b) => a.game.id.localeCompare(b.game.id, 'en'));
    } else if (sortBy === 'category') {
      list.sort((a, b) => {
        const cmp = a.game.categoryLabel.localeCompare(b.game.categoryLabel, 'vi');
        return cmp !== 0 ? cmp : a.game.title.localeCompare(b.game.title, 'vi');
      });
    }
    return list;
  }, [games, scope, category, query, sortBy]);

  const handleCopyId = async (id: string) => {
    try {
      await navigator.clipboard.writeText(id);
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === id ? null : prev));
      }, 1500);
    } catch {
      setCopiedId(null);
    }
  };

  const handleDownloadCsv = () => {
    const header = ['STT', 'ID', 'Tên trò chơi', 'Thể loại', 'Loại nguồn', 'Nguồn/URL', 'Tags'];
    const rows = filteredGames.map(({game}, i) => {
      const sourceType = game.externalUrl
        ? 'Web ngoài'
        : game.category === 'lop-hoc'
          ? 'Lớp học'
          : 'Nội bộ';
      const sourceDetail = game.sourceLabel || game.externalUrl || 'Game Vô Tri';
      const tagsText = (game.tags ?? []).join(', ');
      return [
        String(i + 1),
        game.id,
        game.title,
        game.categoryLabel,
        sourceType,
        sourceDetail,
        tagsText,
      ]
        .map(csvEscape)
        .join(',');
    });
    const csv = `\uFEFF${header.map(csvEscape).join(',')}\n${rows.join('\n')}`;
    const blob = new Blob([csv], {type: 'text/csv;charset=utf-8;'});
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `danh-sach-game-${filteredGames.length}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 pt-8 sm:pt-12 pb-20">
      {/* Top breadcrumb */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-hairline mb-8">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-2 text-sm font-semibold text-ink hover:text-accent transition-colors cursor-pointer whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Quay lại trang chủ</span>
        </button>

        <nav aria-label="Đường dẫn trang" className="flex items-center gap-2 text-xs text-ink-muted">
          <span>Giới thiệu</span>
          <span aria-hidden="true">/</span>
          <span className="text-ink font-medium">Danh sách game</span>
        </nav>
      </div>

      {/* Heading */}
      <header className="mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h1 className="font-display font-bold text-ink tracking-tight leading-[1.12] text-[clamp(1.9rem,3.5vw,2.75rem)]">
          Danh sách game
        </h1>

        <button
          type="button"
          onClick={handleDownloadCsv}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-hairline bg-surface hover:bg-surface-muted text-sm font-semibold text-ink transition-colors cursor-pointer self-start sm:self-auto whitespace-nowrap"
        >
          <Download className="w-4 h-4 text-accent" />
          <span>Tải CSV ({filteredGames.length})</span>
        </button>
      </header>

      {/* Summary strip */}
      <dl className="grid grid-cols-2 sm:grid-cols-5 gap-4 py-4 px-5 rounded-xl border border-hairline bg-surface mb-6 text-sm">
        <div>
          <dt className="text-xs text-ink-muted">Tổng cộng</dt>
          <dd className="font-mono font-bold text-ink text-lg tabular-nums">{counts.total}</dd>
        </div>
        <div>
          <dt className="text-xs text-ink-muted">Game nội bộ</dt>
          <dd className="font-mono font-bold text-ink text-lg tabular-nums">{counts.local}</dd>
        </div>
        <div>
          <dt className="text-xs text-ink-muted">Cho lớp học</dt>
          <dd className="font-mono font-bold text-ink text-lg tabular-nums">{counts.classroom}</dd>
        </div>
        <div>
          <dt className="text-xs text-ink-muted">Web ngoài</dt>
          <dd className="font-mono font-bold text-ink text-lg tabular-nums">{counts.external}</dd>
        </div>
        <div>
          <dt className="text-xs text-ink-muted">Đang lọc</dt>
          <dd className="font-mono font-bold text-accent text-lg tabular-nums">
            {filteredGames.length}
          </dd>
        </div>
      </dl>

      {/* Controls */}
      <div className="flex flex-col md:flex-row md:items-center gap-3 mb-5">
        <div className="relative flex-1 min-w-0">
          <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Lọc theo tên, ID, nguồn hoặc tag (hỗ trợ không dấu)..."
            aria-label="Tìm trong danh sách game"
            className="w-full pl-9 pr-9 py-2.5 text-sm rounded-lg border border-hairline bg-surface text-ink placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-accent/35"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Xóa bộ lọc tìm kiếm"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-ink-muted hover:text-ink cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <select
          value={category}
          onChange={(e) => setCategory(e.target.value as 'all' | GameCategory)}
          aria-label="Lọc theo thể loại"
          className="pl-3.5 pr-8 py-2.5 text-sm rounded-lg border border-hairline bg-surface text-ink focus:outline-none focus:ring-2 focus:ring-accent/35 cursor-pointer"
        >
          {CATEGORY_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as TableSort)}
          aria-label="Sắp xếp danh sách"
          className="pl-3.5 pr-8 py-2.5 text-sm rounded-lg border border-hairline bg-surface text-ink focus:outline-none focus:ring-2 focus:ring-accent/35 cursor-pointer"
        >
          <option value="index">Thứ tự mặc định</option>
          <option value="title">Tên A–Z</option>
          <option value="id">Mã ID A–Z</option>
          <option value="category">Theo thể loại</option>
        </select>
      </div>

      {/* Scope segmented buttons */}
      <div className="flex flex-wrap items-center gap-1.5 mb-5" role="group" aria-label="Phân loại nguồn game">
        {(
          [
            {id: 'all', label: `Tất cả (${counts.total})`},
            {id: 'local', label: `Nội bộ (${counts.local})`},
            {id: 'classroom', label: `Lớp học (${counts.classroom})`},
            {id: 'external', label: `Web ngoài (${counts.external})`},
          ] as Array<{id: SourceScope; label: string}>
        ).map((tab) => {
          const active = scope === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setScope(tab.id)}
              aria-pressed={active}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap border ${
                active
                  ? 'bg-ink text-paper border-ink'
                  : 'bg-surface text-ink-muted border-hairline hover:text-ink hover:bg-surface-muted'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Catalog table */}
      <div className="rounded-xl border border-hairline bg-surface overflow-hidden">
        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-hairline bg-paper text-xs font-semibold text-ink-muted">
                <th className="py-3 px-3.5 w-14 text-right">#</th>
                <th className="py-3 px-3.5 w-52">Mã ID</th>
                <th className="py-3 px-3.5 min-w-[220px]">Tên trò chơi</th>
                <th className="py-3 px-3.5 w-36">Thể loại</th>
                <th className="py-3 px-3.5 w-40">Nguồn</th>
                <th className="py-3 px-3.5 min-w-[200px]">Tags</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {filteredGames.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 px-4 text-center text-ink-muted">
                    Không tìm thấy trò chơi nào khớp với bộ lọc hiện tại.
                  </td>
                </tr>
              ) : (
                filteredGames.map(({game}, rowIndex) => {
                  const sourceLabel = game.externalUrl
                    ? game.sourceLabel || 'Web ngoài'
                    : game.category === 'lop-hoc'
                      ? 'Lớp học'
                      : 'Nội bộ';
                  const isCopied = copiedId === game.id;
                  return (
                    <tr
                      key={game.id}
                      className="hover:bg-paper/70 transition-colors align-top"
                    >
                      <td className="py-2.5 px-3.5 text-right font-mono text-xs text-ink-muted tabular-nums">
                        {rowIndex + 1}
                      </td>
                      <td className="py-2.5 px-3.5">
                        <div className="inline-flex items-center gap-1.5 max-w-full">
                          <code className="font-mono text-xs text-ink bg-surface-muted px-1.5 py-0.5 rounded-sm truncate max-w-[165px]">
                            {game.id}
                          </code>
                          <button
                            type="button"
                            onClick={() => handleCopyId(game.id)}
                            aria-label={`Sao chép mã ${game.id}`}
                            className="p-1 text-ink-muted hover:text-accent cursor-pointer shrink-0"
                            title="Sao chép ID"
                          >
                            {isCopied ? (
                              <Check className="w-3.5 h-3.5 text-sage" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </td>
                      <td className="py-2.5 px-3.5">
                        <a
                          href={buildAppUrl(`/${game.id}`, baseUrl)}
                          onClick={(e) => {
                            e.preventDefault();
                            onSelectGame(game.id);
                          }}
                          className="font-semibold text-ink hover:text-accent transition-colors inline-flex items-center gap-1.5"
                        >
                          <span>{game.title}</span>
                          {game.externalUrl && (
                            <ExternalLink className="w-3 h-3 text-ink-muted shrink-0" />
                          )}
                        </a>
                      </td>
                      <td className="py-2.5 px-3.5 text-xs text-ink-muted whitespace-nowrap">
                        {game.categoryLabel}
                      </td>
                      <td className="py-2.5 px-3.5 text-xs text-ink-muted whitespace-nowrap">
                        {sourceLabel}
                      </td>
                      <td className="py-2.5 px-3.5">
                        <div className="flex flex-wrap gap-1">
                          {(game.tags ?? []).slice(0, 6).map((tag) => (
                            <button
                              key={tag}
                              type="button"
                              onClick={() => setQuery(tag)}
                              className="px-1.5 py-0.5 rounded-sm bg-surface-muted hover:bg-accent/15 hover:text-accent text-[11px] text-ink-muted transition-colors cursor-pointer"
                            >
                              {tag}
                            </button>
                          ))}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
