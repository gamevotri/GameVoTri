import {useEffect, useMemo, useRef, useState, type ChangeEvent} from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Database,
  Download,
  MousePointer2,
  Palette,
  RotateCcw,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {formatScore} from '../data/games';
import type {GameProgress} from '../lib/storage';
import type {GameMeta} from '../types';
import {
  exportAppBackup,
  formatByteSize,
  getSavedDataSummary,
  importAppBackup,
  parseAndValidateBackup,
  type DataBucketKey,
  type ProgressSectionKey,
} from '../utils/dataManager';
import {
  HOLIDAY_DEFINITIONS,
  getActiveHolidayForDate,
} from '../utils/holidaySchedule';
import {
  CURSOR_SCALE_MAX,
  CURSOR_SCALE_MIN,
  CURSOR_SCALE_STEP,
  type ClassroomDefaultMode,
  type FontScale,
  type GridColumns,
  type PageSizeOption,
  type ThemeMode,
  type UiSettings,
  type UiStyleMode,
} from '../utils/uiSettings';

interface SettingsModalProps {
  open: boolean;
  initialTab?: 'ui' | 'data';
  uiSettings: UiSettings;
  progress: GameProgress;
  games: readonly GameMeta[];
  onClose: () => void;
  onChangeUiSettings: (next: UiSettings) => void;
  onResetUiSettings: () => void;
  onToggleMute: () => void;
  onClearProgressSection: (section: ProgressSectionKey) => void;
  onRemoveHighScore: (gameId: string) => void;
  onRemoveFavorite: (gameId: string) => void;
  onClearDataBucket: (bucket: DataBucketKey) => void;
  onReloadImportedData: () => void;
}

const THEME_OPTIONS: Array<{
  id: ThemeMode;
  label: string;
  desc: string;
  swatches: [string, string, string];
}> = [
  {
    id: 'warm',
    label: 'Sáng ấm',
    desc: 'Giấy ấm mặc định',
    swatches: ['#f6f4ef', '#ffffff', '#1a1917'],
  },
  {
    id: 'dark',
    label: 'Chế độ tối',
    desc: 'Dịu mắt ban đêm',
    swatches: ['#141311', '#1e1c19', '#f3f1ec'],
  },
  {
    id: 'contrast',
    label: 'Tương phản cao',
    desc: 'Chữ đậm nét rõ',
    swatches: ['#ffffff', '#efede8', '#000000'],
  },
];

const FONT_SCALE_OPTIONS: Array<{id: FontScale; label: string}> = [
  {id: 'compact', label: 'Nhỏ gọn'},
  {id: 'default', label: 'Mặc định'},
  {id: 'large', label: 'Lớn dễ đọc'},
];

const GRID_COLUMN_OPTIONS: Array<{id: GridColumns; label: string}> = [
  {id: 2, label: '2 cột rộng'},
  {id: 3, label: '3 cột chuẩn'},
  {id: 4, label: '4 cột gọn'},
];

const PAGE_SIZE_OPTIONS: Array<{id: PageSizeOption; label: string}> = [
  {id: 12, label: '12 trò'},
  {id: 24, label: '24 trò'},
  {id: 48, label: '48 trò'},
];

const CLASSROOM_MODE_OPTIONS: Array<{id: ClassroomDefaultMode; label: string}> = [
  {id: 'auto', label: 'Tự động'},
  {id: 'classroom', label: 'UI Lớp học'},
  {id: 'game', label: 'UI Game'},
];

const STYLE_OPTIONS: Array<{
  id: UiStyleMode;
  label: string;
  desc: string;
  swatches: [string, string, string];
  badge?: string;
  rainbowBar?: boolean;
}> = [
  {
    id: 'modern',
    label: 'Hiện đại',
    desc: 'Tối giản, bo mềm',
    swatches: ['#f6f4ef', '#e2dfd7', '#e04626'],
    badge: 'Aa',
  },
  {
    id: 'blocky',
    label: 'Blocky',
    desc: 'Góc vuông, viền 3D',
    swatches: ['#eff2e8', '#161a14', '#e04626'],
    badge: 'B',
  },
  {
    id: 'retro',
    label: 'Retro',
    desc: 'Hoài cổ arcade',
    swatches: ['#e8e2ce', '#3b4048', '#b83227'],
    badge: '8b',
  },
  {
    id: 'red',
    label: 'Đỏ',
    desc: 'Đỏ thắm, nổi bật',
    swatches: ['#fdf3f2', '#eac7c3', '#c92a2a'],
  },
  {
    id: 'orange',
    label: 'Cam',
    desc: 'Cam ấm, năng động',
    swatches: ['#fdf6ef', '#edd1b5', '#d95d0f'],
  },
  {
    id: 'yellow',
    label: 'Vàng',
    desc: 'Nắng mật, rực rỡ',
    swatches: ['#fdf8e6', '#e3cf86', '#f2be16'],
  },
  {
    id: 'green',
    label: 'Xanh lá',
    desc: 'Bạc hà, rừng xanh',
    swatches: ['#f2f8f3', '#bdd8c4', '#187942'],
  },
  {
    id: 'blue',
    label: 'Blue',
    desc: 'Xanh trời, đại dương',
    swatches: ['#f2f7fd', '#c7d9ee', '#1464d6'],
  },
  {
    id: 'purple',
    label: 'Tím',
    desc: 'Oải hương, huyền ảo',
    swatches: ['#f7f3fc', '#d5c2ec', '#7535c9'],
  },
  {
    id: 'pink',
    label: 'Pink',
    desc: 'Hồng phấn, berry',
    swatches: ['#fdf3f6', '#eccad7', '#d93870'],
  },
  {
    id: 'cyber',
    label: 'Cyber',
    desc: 'Công nghệ neon',
    swatches: ['#080912', '#00e5ff', '#ff2e97'],
    badge: 'CY',
  },
  {
    id: 'rainbow',
    label: 'Cầu vồng',
    desc: 'Đa sắc lăng kính',
    swatches: ['#ef4444', '#f59e0b', '#3b82f6'],
    rainbowBar: true,
  },
];

export function SettingsModal({
  open,
  initialTab = 'ui',
  uiSettings,
  progress,
  games,
  onClose,
  onChangeUiSettings,
  onResetUiSettings,
  onToggleMute,
  onClearProgressSection,
  onRemoveHighScore,
  onRemoveFavorite,
  onClearDataBucket,
  onReloadImportedData,
}: SettingsModalProps) {
  const [activeTab, setActiveTab] = useState<'ui' | 'data'>(initialTab);
  const [expandedSection, setExpandedSection] = useState<'scores' | 'favorites' | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [dataVersion, setDataVersion] = useState(0);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setActiveTab(initialTab);
      setConfirmClearAll(false);
      setStatusMessage(null);
      setDataVersion((v) => v + 1);
    }
  }, [open, initialTab]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const gameLookup = useMemo(() => {
    const map = new Map<string, GameMeta>();
    for (const g of games) map.set(g.id, g);
    return map;
  }, [games]);

  const summary = useMemo(
    () => getSavedDataSummary(progress),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [progress, dataVersion],
  );

  const savedScoreEntries = useMemo(() => {
    return Object.entries(progress.highScores)
      .filter(([, score]) => score > 0)
      .map(([gameId, score]) => {
        const meta = gameLookup.get(gameId);
        return {
          gameId,
          score,
          title: meta?.title ?? gameId,
          scoreUnit: meta?.scoreUnit,
        };
      })
      .sort((a, b) => a.title.localeCompare(b.title, 'vi'));
  }, [progress.highScores, gameLookup]);

  const savedFavoriteEntries = useMemo(() => {
    return progress.favorites.map((gameId) => ({
      gameId,
      title: gameLookup.get(gameId)?.title ?? gameId,
    }));
  }, [progress.favorites, gameLookup]);

  const activeCalendarHoliday = useMemo(() => getActiveHolidayForDate(), [open]);

  if (!open) return null;

  const handleExportBackup = () => {
    const payload = exportAppBackup();
    const count = Object.keys(payload.entries).length;
    if (count === 0) {
      setStatusMessage({
        type: 'error',
        text: 'Chưa có dữ liệu nào được lưu trên trình duyệt để xuất.',
      });
      return;
    }
    const json = JSON.stringify(payload, null, 2);
    const blob = new Blob([json], {type: 'application/json;charset=utf-8'});
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `game-vo-tri-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setStatusMessage({
      type: 'success',
      text: `Đã xuất ${count} mục dữ liệu ra tệp sao lưu JSON.`,
    });
  };

  const handleImportFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseAndValidateBackup(text);
      if (!parsed.ok) {
        setStatusMessage({type: 'error', text: parsed.error});
        return;
      }
      const restored = importAppBackup(parsed.payload);
      onReloadImportedData();
      setDataVersion((v) => v + 1);
      setStatusMessage({
        type: 'success',
        text: `Đã khôi phục ${restored} mục dữ liệu từ tệp sao lưu.`,
      });
    } catch {
      setStatusMessage({
        type: 'error',
        text: 'Không thể đọc tệp sao lưu. Vui lòng thử lại.',
      });
    }
  };

  const handleClearBucket = (bucket: DataBucketKey, label: string) => {
    onClearDataBucket(bucket);
    setDataVersion((v) => v + 1);
    setConfirmClearAll(false);
    setStatusMessage({
      type: 'success',
      text: `Đã xóa dữ liệu: ${label}.`,
    });
  };

  const handleClearSection = (section: ProgressSectionKey, label: string) => {
    onClearProgressSection(section);
    setDataVersion((v) => v + 1);
    setStatusMessage({
      type: 'success',
      text: `Đã xóa: ${label}.`,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-modal-title"
        className="w-full max-w-2xl max-h-[88vh] flex flex-col rounded-2xl border border-hairline bg-surface text-ink shadow-2xl overflow-hidden animate-pop-in"
      >
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 border-b border-hairline flex items-center justify-between gap-4 shrink-0">
          <div>
            <h2 id="settings-modal-title" className="font-display text-xl font-bold text-ink tracking-tight">
              Cài đặt & Quản lý dữ liệu
            </h2>
            <p className="text-xs text-ink-muted mt-0.5">
              Tùy chỉnh giao diện hiển thị và kiểm soát dữ liệu lưu trên trình duyệt.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cài đặt"
            className="w-9 h-9 rounded-lg border border-hairline bg-paper hover:bg-surface-muted text-ink-muted hover:text-ink flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Segmented Tabs */}
        <div className="px-5 sm:px-6 pt-3 pb-3 border-b border-hairline bg-paper/60 shrink-0">
          <div role="tablist" aria-label="Nhóm cài đặt" className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-surface-muted">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'ui'}
              onClick={() => setActiveTab('ui')}
              className={`inline-flex items-center justify-center gap-2 px-3 py-2 rounded-md text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'ui'
                  ? 'bg-surface text-ink shadow-xs'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              <Palette className="w-4 h-4 text-accent" />
              <span>Giao diện</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'data'}
              onClick={() => setActiveTab('data')}
              className={`inline-flex items-center justify-center gap-2 px-3 py-2 rounded-md text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'data'
                  ? 'bg-surface text-ink shadow-xs'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              <Database className="w-4 h-4 text-accent" />
              <span>Dữ liệu đang lưu</span>
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto custom-scrollbar px-5 sm:px-6 py-5 space-y-6">
          {statusMessage && (
            <div
              role="status"
              className={`px-3.5 py-2.5 rounded-xl border text-xs font-medium flex items-center justify-between gap-2 ${
                statusMessage.type === 'success'
                  ? 'border-[#2d6a54]/30 bg-[#2d6a54]/10 text-ink'
                  : 'border-accent/40 bg-accent/10 text-accent'
              }`}
            >
              <span>{statusMessage.text}</span>
              <button
                type="button"
                onClick={() => setStatusMessage(null)}
                aria-label="Ẩn thông báo"
                className="text-ink-muted hover:text-ink cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {activeTab === 'ui' ? (
            <div role="tabpanel" aria-label="Cài đặt giao diện" className="space-y-6">
              {/* Theme selector */}
              <section className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-ink">Chủ đề màu sắc</h3>
                  <span className="text-xs text-ink-muted">Áp dụng tức thì</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {THEME_OPTIONS.map((opt) => {
                    const selected = uiSettings.theme === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onChangeUiSettings({...uiSettings, theme: opt.id})}
                        aria-pressed={selected}
                        className={`text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                          selected
                            ? 'border-accent bg-accent/8'
                            : 'border-hairline bg-paper hover:bg-surface-muted'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <div className="flex items-center gap-1" aria-hidden="true">
                            {opt.swatches.map((hex) => (
                              <span
                                key={hex}
                                className="w-4 h-4 rounded-sm border border-hairline"
                                style={{backgroundColor: hex}}
                              />
                            ))}
                          </div>
                          {selected && <Check className="w-4 h-4 text-accent shrink-0" />}
                        </div>
                        <p className="text-sm font-semibold text-ink">{opt.label}</p>
                        <p className="text-xs text-ink-muted">{opt.desc}</p>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Style & Color selector */}
              <section className="space-y-2.5 pt-4 border-t border-hairline">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-ink">Phong cách</h3>
                  <span className="text-xs text-ink-muted">Kiểu dáng & màu sắc</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {STYLE_OPTIONS.map((opt) => {
                    const selected = (uiSettings.uiStyle ?? 'modern') === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          onChangeUiSettings({
                            ...uiSettings,
                            uiStyle: opt.id,
                          })
                        }
                        aria-pressed={selected}
                        className={`text-left p-2.5 rounded-xl border transition-colors cursor-pointer ${
                          selected
                            ? 'border-accent bg-accent/8'
                            : 'border-hairline bg-paper hover:bg-surface-muted'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1.5 mb-2">
                          {opt.rainbowBar ? (
                            <span
                              aria-hidden="true"
                              className="inline-block w-12 h-3.5 rounded-sm border border-hairline"
                              style={{
                                background:
                                  'linear-gradient(90deg, #e53935 0%, #fb8c00 20%, #fdd835 40%, #43a047 60%, #1e88e5 80%, #8e24aa 100%)',
                              }}
                            />
                          ) : opt.badge ? (
                            <span
                              aria-hidden="true"
                              className={`inline-flex items-center justify-center w-9 h-5 text-[10px] font-bold ${
                                opt.id === 'blocky'
                                  ? 'rounded-none border-2 border-[#161a14] bg-[#eff2e8] text-[#161a14] shadow-[2px_2px_0_0_#161a14]'
                                  : opt.id === 'retro'
                                    ? 'rounded-[2px] border-2 border-[#3b4048] bg-[#e8e2ce] text-[#b83227] font-mono shadow-[2px_2px_0_0_#252930]'
                                    : opt.id === 'cyber'
                                      ? 'rounded-[2px] border border-[#00e5ff] bg-[#080912] text-[#00e5ff] font-mono shadow-[2px_2px_0_0_#ff2e97]'
                                      : 'rounded-md border border-hairline bg-surface text-ink-muted'
                              }`}
                            >
                              {opt.badge}
                            </span>
                          ) : (
                            <div className="flex items-center gap-1" aria-hidden="true">
                              {opt.swatches.map((hex) => (
                                <span
                                  key={hex}
                                  className="w-3.5 h-3.5 rounded-sm border border-hairline"
                                  style={{backgroundColor: hex}}
                                />
                              ))}
                            </div>
                          )}
                          {selected && <Check className="w-3.5 h-3.5 text-accent shrink-0" />}
                        </div>
                        <p className="text-xs font-semibold text-ink">{opt.label}</p>
                        <p className="text-[11px] text-ink-muted leading-snug mt-0.5">{opt.desc}</p>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Holiday theme selector (combines cleanly with chosen style) */}
              <section className="space-y-3 pt-4 border-t border-hairline">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-ink">Giao diện ngày lễ</h3>
                  <span className="text-xs text-ink-muted">Kết hợp với phong cách</span>
                </div>

                {/* Auto-holiday toggle */}
                <div className="p-3 rounded-xl border border-hairline bg-paper flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-semibold text-ink">
                      Đổi giao diện dựa trên ngày lễ
                    </p>
                    <p className="text-[11px] sm:text-xs text-ink-muted mt-0.5">
                      {activeCalendarHoliday
                        ? `Sự kiện hiện tại: ${activeCalendarHoliday.definition.label}`
                        : 'Tự động đổi giao diện theo sự kiện lễ hội.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={uiSettings.autoHolidayTheme ?? true}
                    aria-label="Đổi giao diện dựa trên ngày lễ"
                    onClick={() => {
                      const nextAuto = !(uiSettings.autoHolidayTheme ?? true);
                      onChangeUiSettings({
                        ...uiSettings,
                        autoHolidayTheme: nextAuto,
                        holidayTheme: nextAuto ? 'none' : uiSettings.holidayTheme,
                      });
                    }}
                    className={`w-12 h-7 rounded-full p-0.5 transition-colors cursor-pointer shrink-0 flex items-center ${
                      (uiSettings.autoHolidayTheme ?? true)
                        ? 'bg-accent justify-end'
                        : 'bg-surface-muted justify-start'
                    }`}
                  >
                    <span className="w-6 h-6 rounded-full bg-white shadow-xs" />
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      onChangeUiSettings({
                        ...uiSettings,
                        holidayTheme: 'none',
                        autoHolidayTheme: false,
                      })
                    }
                    aria-pressed={uiSettings.holidayTheme === 'none' && !(uiSettings.autoHolidayTheme ?? true)}
                    className={`text-left p-2.5 rounded-xl border transition-colors cursor-pointer ${
                      uiSettings.holidayTheme === 'none' && !(uiSettings.autoHolidayTheme ?? true)
                        ? 'border-accent bg-accent/8'
                        : 'border-hairline bg-paper hover:bg-surface-muted'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5 mb-1.5">
                      <span
                        aria-hidden="true"
                        className="inline-flex items-center justify-center px-1.5 h-4 text-[10px] font-semibold rounded-sm border border-hairline bg-surface text-ink-muted"
                      >
                        Off
                      </span>
                      {uiSettings.holidayTheme === 'none' && !(uiSettings.autoHolidayTheme ?? true) && (
                        <Check className="w-3.5 h-3.5 text-accent shrink-0" />
                      )}
                    </div>
                    <p className="text-xs font-semibold text-ink">Không dùng</p>
                    <p className="text-[11px] text-ink-muted leading-snug mt-0.5">Giữ nguyên phong cách</p>
                  </button>

                  {HOLIDAY_DEFINITIONS.map((h) => {
                    const isManualSelected = uiSettings.holidayTheme === h.id;
                    const isAutoActive =
                      uiSettings.holidayTheme === 'none' &&
                      (uiSettings.autoHolidayTheme ?? true) &&
                      activeCalendarHoliday?.id === h.id;
                    const selected = isManualSelected || isAutoActive;
                    return (
                      <button
                        key={h.id}
                        type="button"
                        onClick={() =>
                          onChangeUiSettings({
                            ...uiSettings,
                            holidayTheme: h.id,
                          })
                        }
                        aria-pressed={selected}
                        className={`text-left p-2.5 rounded-xl border transition-colors cursor-pointer ${
                          selected
                            ? 'border-accent bg-accent/8'
                            : 'border-hairline bg-paper hover:bg-surface-muted'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1.5 mb-1.5">
                          <div className="flex items-center gap-1" aria-hidden="true">
                            {h.swatches.map((hex) => (
                              <span
                                key={hex}
                                className="w-3 h-3 rounded-sm border border-hairline"
                                style={{backgroundColor: hex}}
                              />
                            ))}
                          </div>
                          {selected && <Check className="w-3.5 h-3.5 text-accent shrink-0" />}
                        </div>
                        <p className="text-xs font-semibold text-ink leading-tight">
                          {h.label}
                          {isAutoActive && (
                            <span className="ml-1 text-[10px] font-medium text-accent">(Tự động)</span>
                          )}
                        </p>
                        <p className="text-[11px] text-ink-muted leading-snug mt-0.5">{h.desc}</p>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Font scale & Grid columns */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-4 border-t border-hairline">
                <section className="space-y-2">
                  <h3 className="text-sm font-semibold text-ink">Cỡ chữ hiển thị</h3>
                  <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-surface-muted">
                    {FONT_SCALE_OPTIONS.map((opt) => {
                      const active = uiSettings.fontScale === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => onChangeUiSettings({...uiSettings, fontScale: opt.id})}
                          aria-pressed={active}
                          className={`px-2 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                            active
                              ? 'bg-surface text-ink shadow-xs'
                              : 'text-ink-muted hover:text-ink'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </section>

                <section className="space-y-2">
                  <h3 className="text-sm font-semibold text-ink">Mật độ lưới trò chơi</h3>
                  <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-surface-muted">
                    {GRID_COLUMN_OPTIONS.map((opt) => {
                      const active = uiSettings.gridColumns === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => onChangeUiSettings({...uiSettings, gridColumns: opt.id})}
                          aria-pressed={active}
                          className={`px-2 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                            active
                              ? 'bg-surface text-ink shadow-xs'
                              : 'text-ink-muted hover:text-ink'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </section>
              </div>

              {/* Page size & Classroom default UI */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-4 border-t border-hairline">
                <section className="space-y-2">
                  <h3 className="text-sm font-semibold text-ink">Số trò mỗi lần tải</h3>
                  <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-surface-muted">
                    {PAGE_SIZE_OPTIONS.map((opt) => {
                      const active = uiSettings.pageSize === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => onChangeUiSettings({...uiSettings, pageSize: opt.id})}
                          aria-pressed={active}
                          className={`px-2 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                            active
                              ? 'bg-surface text-ink shadow-xs'
                              : 'text-ink-muted hover:text-ink'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </section>

                <section className="space-y-2">
                  <h3 className="text-sm font-semibold text-ink">Mở công cụ lớp học</h3>
                  <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-surface-muted">
                    {CLASSROOM_MODE_OPTIONS.map((opt) => {
                      const active = uiSettings.classroomDefaultMode === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            onChangeUiSettings({...uiSettings, classroomDefaultMode: opt.id})
                          }
                          aria-pressed={active}
                          className={`px-1.5 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                            active
                              ? 'bg-surface text-ink shadow-xs'
                              : 'text-ink-muted hover:text-ink'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </section>
              </div>

              {/* Toggles: Sound & Reduce Motion */}
              <section className="pt-4 border-t border-hairline divide-y divide-hairline">
                <div className="py-3 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-ink flex items-center gap-2">
                      {progress.muted ? (
                        <VolumeX className="w-4 h-4 text-ink-muted" />
                      ) : (
                        <Volume2 className="w-4 h-4 text-accent" />
                      )}
                      <span>Âm thanh trò chơi</span>
                    </p>
                    <p className="text-xs text-ink-muted mt-0.5">
                      Bật hoặc tắt tiếng cho hiệu ứng âm thanh khi chơi.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={!progress.muted}
                    aria-label="Âm thanh trò chơi"
                    onClick={onToggleMute}
                    className={`w-12 h-7 rounded-full p-0.5 transition-colors cursor-pointer shrink-0 flex items-center ${
                      !progress.muted ? 'bg-accent justify-end' : 'bg-surface-muted justify-start'
                    }`}
                  >
                    <span className="w-6 h-6 rounded-full bg-white shadow-xs" />
                  </button>
                </div>

                <div className="py-3 space-y-3">
                  <div className="flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-ink flex items-center gap-2">
                        <MousePointer2 className="w-4 h-4 text-accent" />
                        <span>Con trỏ chuột riêng</span>
                      </p>
                      <p className="text-xs text-ink-muted mt-0.5">
                        Tự động ẩn con trỏ thiết bị (kể cả trên thanh cuộn), hiện tay chỉ khi rê vào liên kết và tạo hiệu ứng nhấn.
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={uiSettings.customCursor ?? true}
                      aria-label="Con trỏ chuột riêng"
                      onClick={() =>
                        onChangeUiSettings({
                          ...uiSettings,
                          customCursor: !(uiSettings.customCursor ?? true),
                        })
                      }
                      className={`w-12 h-7 rounded-full p-0.5 transition-colors cursor-pointer shrink-0 flex items-center ${
                        (uiSettings.customCursor ?? true)
                          ? 'bg-accent justify-end'
                          : 'bg-surface-muted justify-start'
                      }`}
                    >
                      <span className="w-6 h-6 rounded-full bg-white shadow-xs" />
                    </button>
                  </div>

                  {(uiSettings.customCursor ?? true) && (
                    <div className="pl-0 sm:pl-6 pt-1 space-y-2">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <label htmlFor="cursor-scale-slider" className="font-semibold text-ink">
                          Kích thước con trỏ
                        </label>
                        <span className="font-mono font-semibold text-accent tabular-nums">
                          {Math.round((uiSettings.cursorScale ?? 1) * 100)}%
                        </span>
                      </div>
                      <div className="flex flex-wrap sm:flex-nowrap items-center gap-3">
                        <input
                          id="cursor-scale-slider"
                          type="range"
                          min={CURSOR_SCALE_MIN}
                          max={CURSOR_SCALE_MAX}
                          step={CURSOR_SCALE_STEP}
                          value={uiSettings.cursorScale ?? 1}
                          aria-label="Phóng to hoặc thu nhỏ con trỏ chuột"
                          onChange={(e) =>
                            onChangeUiSettings({
                              ...uiSettings,
                              cursorScale: Number(e.target.value),
                            })
                          }
                          className="flex-1 min-w-[140px] accent-accent cursor-pointer"
                        />
                        <div className="flex items-center gap-1 p-0.5 rounded-lg bg-surface-muted shrink-0">
                          {[0.8, 1, 1.3, 1.6].map((preset) => {
                            const active = Math.abs((uiSettings.cursorScale ?? 1) - preset) < 0.05;
                            return (
                              <button
                                key={preset}
                                type="button"
                                aria-pressed={active}
                                onClick={() =>
                                  onChangeUiSettings({
                                    ...uiSettings,
                                    cursorScale: preset,
                                  })
                                }
                                className={`px-2 py-1 rounded-md text-[11px] font-mono font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                                  active
                                    ? 'bg-surface text-ink shadow-xs'
                                    : 'text-ink-muted hover:text-ink'
                                }`}
                              >
                                {Math.round(preset * 100)}%
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="py-3 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-ink">Giảm hiệu ứng chuyển động</p>
                    <p className="text-xs text-ink-muted mt-0.5">
                      Tắt nghiêng thẻ 3D và hiệu ứng rung lắc để thao tác dịu mắt hơn.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={uiSettings.reduceMotion}
                    aria-label="Giảm hiệu ứng chuyển động"
                    onClick={() =>
                      onChangeUiSettings({
                        ...uiSettings,
                        reduceMotion: !uiSettings.reduceMotion,
                      })
                    }
                    className={`w-12 h-7 rounded-full p-0.5 transition-colors cursor-pointer shrink-0 flex items-center ${
                      uiSettings.reduceMotion
                        ? 'bg-accent justify-end'
                        : 'bg-surface-muted justify-start'
                    }`}
                  >
                    <span className="w-6 h-6 rounded-full bg-white shadow-xs" />
                  </button>
                </div>
              </section>

              <div className="pt-2 flex items-center justify-end">
                <button
                  type="button"
                  onClick={() => {
                    onResetUiSettings();
                    setStatusMessage({
                      type: 'success',
                      text: 'Đã khôi phục cài đặt giao diện về mặc định.',
                    });
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-hairline bg-paper hover:bg-surface-muted text-xs font-semibold text-ink transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Khôi phục giao diện mặc định</span>
                </button>
              </div>
            </div>
          ) : (
            <div role="tabpanel" aria-label="Quản lý dữ liệu đang lưu" className="space-y-6">
              {/* Storage Summary Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 rounded-xl border border-hairline bg-paper">
                <div>
                  <span className="text-xs text-ink-muted block">Kỷ lục</span>
                  <span className="font-mono text-lg font-bold text-ink tabular-nums">
                    {summary.highScoresCount}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-ink-muted block">Lượt đã chơi</span>
                  <span className="font-mono text-lg font-bold text-ink tabular-nums">
                    {summary.totalPlaysCount}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-ink-muted block">Yêu thích</span>
                  <span className="font-mono text-lg font-bold text-ink tabular-nums">
                    {summary.favoritesCount}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-ink-muted block">Dung lượng local</span>
                  <span className="font-mono text-lg font-bold text-accent tabular-nums">
                    {formatByteSize(summary.totalBytes)}
                  </span>
                </div>
              </div>

              {/* Per-category Data Management */}
              <div className="divide-y divide-hairline border border-hairline rounded-xl overflow-hidden bg-surface">
                {/* 1. High Scores */}
                <div className="p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-ink">Kỷ lục điểm cao</p>
                      <p className="text-xs text-ink-muted tabular-nums">
                        Đang lưu kỷ lục của {summary.highScoresCount} trò chơi
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {savedScoreEntries.length > 0 && (
                        <button
                          type="button"
                          aria-expanded={expandedSection === 'scores'}
                          aria-label={
                            expandedSection === 'scores'
                              ? 'Thu gọn kỷ lục điểm cao'
                              : 'Xem chi tiết kỷ lục điểm cao'
                          }
                          onClick={() =>
                            setExpandedSection((prev) => (prev === 'scores' ? null : 'scores'))
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-hairline bg-paper hover:bg-surface-muted text-xs font-medium text-ink cursor-pointer"
                        >
                          <span>{expandedSection === 'scores' ? 'Thu gọn' : 'Chi tiết'}</span>
                          {expandedSection === 'scores' ? (
                            <ChevronUp className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" />
                          )}
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={summary.highScoresCount === 0}
                        aria-label="Xóa toàn bộ kỷ lục điểm cao"
                        onClick={() => handleClearSection('highScores', 'kỷ lục điểm cao')}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-hairline bg-paper hover:border-accent/50 hover:text-accent disabled:opacity-40 disabled:pointer-events-none text-xs font-semibold text-ink transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Xóa</span>
                      </button>
                    </div>
                  </div>
                  {expandedSection === 'scores' && savedScoreEntries.length > 0 && (
                    <ul className="mt-3 pt-3 border-t border-hairline max-h-44 overflow-y-auto custom-scrollbar space-y-1.5">
                      {savedScoreEntries.map((entry) => (
                        <li
                          key={entry.gameId}
                          className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-paper text-xs"
                        >
                          <div className="min-w-0">
                            <span className="font-medium text-ink truncate block">
                              {entry.title}
                            </span>
                            <span className="font-mono text-[11px] text-ink-muted">
                              {entry.gameId} · {formatScore(entry.score, entry.scoreUnit ?? 'điểm')}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => onRemoveHighScore(entry.gameId)}
                            aria-label={`Xóa kỷ lục ${entry.title}`}
                            className="p-1.5 rounded-md text-ink-muted hover:text-accent hover:bg-surface-muted cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* 2. Favorites */}
                <div className="p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-ink">Danh sách Yêu thích</p>
                      <p className="text-xs text-ink-muted tabular-nums">
                        {summary.favoritesCount} trò chơi đã đánh dấu
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {savedFavoriteEntries.length > 0 && (
                        <button
                          type="button"
                          aria-expanded={expandedSection === 'favorites'}
                          aria-label={
                            expandedSection === 'favorites'
                              ? 'Thu gọn danh sách yêu thích'
                              : 'Xem chi tiết danh sách yêu thích'
                          }
                          onClick={() =>
                            setExpandedSection((prev) =>
                              prev === 'favorites' ? null : 'favorites',
                            )
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-hairline bg-paper hover:bg-surface-muted text-xs font-medium text-ink cursor-pointer"
                        >
                          <span>{expandedSection === 'favorites' ? 'Thu gọn' : 'Chi tiết'}</span>
                          {expandedSection === 'favorites' ? (
                            <ChevronUp className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" />
                          )}
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={summary.favoritesCount === 0}
                        aria-label="Xóa toàn bộ danh sách yêu thích"
                        onClick={() => handleClearSection('favorites', 'danh sách yêu thích')}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-hairline bg-paper hover:border-accent/50 hover:text-accent disabled:opacity-40 disabled:pointer-events-none text-xs font-semibold text-ink transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Xóa</span>
                      </button>
                    </div>
                  </div>
                  {expandedSection === 'favorites' && savedFavoriteEntries.length > 0 && (
                    <ul className="mt-3 pt-3 border-t border-hairline max-h-44 overflow-y-auto custom-scrollbar space-y-1.5">
                      {savedFavoriteEntries.map((entry) => (
                        <li
                          key={entry.gameId}
                          className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-paper text-xs"
                        >
                          <span className="font-medium text-ink truncate">{entry.title}</span>
                          <button
                            type="button"
                            onClick={() => onRemoveFavorite(entry.gameId)}
                            aria-label={`Bỏ yêu thích ${entry.title}`}
                            className="p-1.5 rounded-md text-ink-muted hover:text-accent hover:bg-surface-muted cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* 3. Play Counts & Likes */}
                <div className="p-3.5 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-ink">Lịch sử lượt chơi & Thích</p>
                    <p className="text-xs text-ink-muted tabular-nums">
                      {summary.totalPlaysCount} lượt chơi ({summary.playGamesCount} trò) ·{' '}
                      {summary.likedCount} lượt thích
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={summary.playGamesCount === 0}
                      onClick={() => handleClearSection('playCounts', 'lịch sử lượt chơi')}
                      className="px-2.5 py-1.5 rounded-lg border border-hairline bg-paper hover:border-accent/50 hover:text-accent disabled:opacity-40 disabled:pointer-events-none text-xs font-semibold text-ink transition-colors cursor-pointer"
                    >
                      Xóa lượt chơi
                    </button>
                    <button
                      type="button"
                      disabled={summary.likedCount === 0}
                      onClick={() => handleClearSection('likedGames', 'danh sách đã thích')}
                      className="px-2.5 py-1.5 rounded-lg border border-hairline bg-paper hover:border-accent/50 hover:text-accent disabled:opacity-40 disabled:pointer-events-none text-xs font-semibold text-ink transition-colors cursor-pointer"
                    >
                      Xóa thích
                    </button>
                  </div>
                </div>

                {/* 4. Blind Box */}
                <div className="p-3.5 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-ink">Bộ sưu tập Blind Box</p>
                    <p className="text-xs text-ink-muted tabular-nums">
                      {summary.blindBoxUnique} mẫu đã mở · {summary.blindBoxOpened} lượt khui hộp
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={summary.blindBoxOpened === 0 && summary.blindBoxUnique === 0}
                    aria-label="Xóa bộ sưu tập Blind Box"
                    onClick={() => handleClearBucket('blindBox', 'bộ sưu tập Blind Box')}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-hairline bg-paper hover:border-accent/50 hover:text-accent disabled:opacity-40 disabled:pointer-events-none text-xs font-semibold text-ink transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Xóa</span>
                  </button>
                </div>

                {/* 5. Classroom Roster & Tools */}
                <div className="p-3.5 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-ink">Dữ liệu Lớp học & Bài giảng</p>
                    <p className="text-xs text-ink-muted tabular-nums">
                      {summary.hasCustomRoster
                        ? `${summary.classroomRosterCount} học sinh đã lưu`
                        : 'Danh sách mặc định'}{' '}
                      · {summary.classroomToolsSavedCount} bộ bài học tùy chỉnh
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={!summary.hasCustomRoster && summary.classroomToolsSavedCount === 0}
                    onClick={() => handleClearBucket('classroom', 'dữ liệu lớp học')}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-hairline bg-paper hover:border-accent/50 hover:text-accent disabled:opacity-40 disabled:pointer-events-none text-xs font-semibold text-ink transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Đặt lại</span>
                  </button>
                </div>

                {/* 6. Tournament & Embed Frames */}
                <div className="p-3.5 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-ink">Giải đấu & Cấu hình khác</p>
                    <p className="text-xs text-ink-muted tabular-nums">
                      {summary.hasTournament ? 'Có giải đấu đang lưu' : 'Không có giải đấu'} ·{' '}
                      {summary.embedFramesCount} khung web ngoài · {summary.miscItemsCount} dữ liệu
                      lẻ
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label="Xóa giải đấu và cấu hình khác"
                    disabled={
                      !summary.hasTournament &&
                      summary.embedFramesCount === 0 &&
                      summary.miscItemsCount === 0 &&
                      summary.wheelPresetsCount === 0
                    }
                    onClick={() => {
                      if (summary.wheelPresetsCount > 0) {
                        onClearProgressSection('wheelPresets');
                      }
                      onClearDataBucket('tournament');
                      onClearDataBucket('embedFrame');
                      onClearDataBucket('miscGames');
                      setDataVersion((v) => v + 1);
                      setStatusMessage({
                        type: 'success',
                        text: 'Đã xóa giải đấu và cấu hình khung chơi phụ.',
                      });
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-hairline bg-paper hover:border-accent/50 hover:text-accent disabled:opacity-40 disabled:pointer-events-none text-xs font-semibold text-ink transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Xóa</span>
                  </button>
                </div>
              </div>

              {/* Backup / Restore / Full Wipe */}
              <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleExportBackup}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-ink hover:opacity-90 text-paper text-xs font-semibold transition-opacity cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Xuất sao lưu (.json)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-hairline bg-paper hover:bg-surface-muted text-ink text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Nhập sao lưu (.json)</span>
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".json,application/json"
                    onChange={handleImportFile}
                    className="hidden"
                    aria-label="Chọn tệp sao lưu JSON"
                  />
                </div>

                {confirmClearAll ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleClearBucket('all', 'toàn bộ dữ liệu trên trình duyệt')}
                      className="px-3 py-2 rounded-lg bg-accent hover:bg-accent-hover text-white text-xs font-semibold transition-colors cursor-pointer"
                    >
                      Xác nhận xóa hết
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClearAll(false)}
                      className="px-3 py-2 rounded-lg border border-hairline bg-paper text-xs font-medium text-ink-muted hover:text-ink cursor-pointer"
                    >
                      Hủy
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmClearAll(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-accent/40 text-accent hover:bg-accent/10 text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Xóa toàn bộ dữ liệu</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
