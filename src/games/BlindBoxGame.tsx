import {useEffect, useMemo, useRef, useState} from 'react';
import {Sparkles} from 'lucide-react';
import {BlindBox3DPreview} from '../components/BlindBox3DPreview';
import {BlindBoxFigurine} from '../components/BlindBoxFigurine';
import {
  BLIND_BOX_ITEMS,
  BLIND_BOX_SERIES,
  pullBlindBoxItem,
  RARITY_META,
  TOTAL_BLIND_BOX_ITEMS,
} from '../data/blindBoxItems';
import type {BlindBoxItem, Rarity, SeriesKey} from '../data/blindBoxItems';
import {playBoxShake, playBoxTear, playReveal} from '../lib/asmrAudio';
import type {MiniGameProps} from '../types';

const STORAGE_KEY = 'game-vo-tri-blindbox-v1';

interface CollectionState {
  counts: Record<string, number>;
  totalOpened: number;
}

function loadCollection(): CollectionState {
  if (typeof window === 'undefined') return {counts: {}, totalOpened: 0};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {counts: {}, totalOpened: 0};
    const parsed = JSON.parse(raw) as Partial<CollectionState>;
    return {
      counts: parsed.counts && typeof parsed.counts === 'object' ? parsed.counts : {},
      totalOpened: typeof parsed.totalOpened === 'number' ? parsed.totalOpened : 0,
    };
  } catch {
    return {counts: {}, totalOpened: 0};
  }
}

function saveCollection(state: CollectionState) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

export function BlindBoxGame({muted, onScore, onPlayStart}: MiniGameProps) {
  const [collection, setCollection] = useState<CollectionState>(() => loadCollection());
  const [tab, setTab] = useState<'open' | 'album'>('open');
  const [selectedSeries, setSelectedSeries] = useState<SeriesKey | 'all'>('all');
  const [boxStage, setBoxStage] = useState<'sealed' | 'shaking' | 'revealed'>('sealed');
  const [revealedItems, setRevealedItems] = useState<Array<{item: BlindBoxItem; isNew: boolean}>>([]);

  // Album filters
  const [albumSeries, setAlbumSeries] = useState<SeriesKey | 'all'>('all');
  const [albumRarity, setAlbumRarity] = useState<Rarity | 'all'>('all');
  const [albumOwnedOnly, setAlbumOwnedOnly] = useState<'all' | 'owned' | 'missing'>('all');
  const [inspectItem, setInspectItem] = useState<BlindBoxItem | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const startedRef = useRef(false);

  useEffect(() => {
    saveCollection(collection);
  }, [collection]);

  const uniqueOwned = useMemo(
    () => Object.keys(collection.counts).filter((id) => (collection.counts[id] || 0) > 0).length,
    [collection.counts],
  );

  const markPlay = () => {
    if (!startedRef.current) {
      startedRef.current = true;
      onPlayStart();
    }
  };

  const openCount = (qty: 1 | 5) => {
    if (boxStage === 'shaking') return;
    markPlay();
    setBoxStage('shaking');
    setRevealedItems([]);
    playBoxShake(muted);

    window.setTimeout(() => {
      playBoxTear(muted);
    }, 240);

    window.setTimeout(() => {
      const seriesArg = selectedSeries === 'all' ? undefined : selectedSeries;
      const pulled: Array<{item: BlindBoxItem; isNew: boolean}> = [];
      const nextCounts = {...collection.counts};
      let bestRarity: Rarity = 'common';
      const rank: Record<Rarity, number> = {
        common: 0,
        rare: 1,
        epic: 2,
        legendary: 3,
        secret: 4,
      };

      for (let i = 0; i < qty; i++) {
        const item = pullBlindBoxItem(seriesArg);
        const already = (nextCounts[item.id] || 0) > 0;
        nextCounts[item.id] = (nextCounts[item.id] || 0) + 1;
        pulled.push({item, isNew: !already});
        if (rank[item.rarity] > rank[bestRarity]) bestRarity = item.rarity;
      }

      const nextState: CollectionState = {
        counts: nextCounts,
        totalOpened: collection.totalOpened + qty,
      };
      setCollection(nextState);
      setRevealedItems(pulled);
      setBoxStage('revealed');
      playReveal(muted, bestRarity);

      const newUnique = Object.keys(nextCounts).filter((id) => (nextCounts[id] || 0) > 0).length;
      onScore(newUnique, 'higher');
    }, 520);
  };

  const handleShakeOnly = () => {
    if (boxStage === 'shaking') return;
    markPlay();
    playBoxShake(muted);
    setBoxStage('shaking');
    window.setTimeout(() => setBoxStage('sealed'), 280);
  };

  const activeSeriesMeta =
    selectedSeries === 'all'
      ? {
          name: 'Hộp Ngẫu Nhiên 150 Món',
          boxColor: '#f2cf7e',
          boxAccent: '#e04626',
          desc: 'Trộn đủ 6 bộ sưu tập — có thể ra bất kỳ món nào từ 1 đến 150.',
        }
      : BLIND_BOX_SERIES.find((s) => s.key === selectedSeries)!;

  const filteredAlbum = useMemo(() => {
    return BLIND_BOX_ITEMS.filter((it) => {
      if (albumSeries !== 'all' && it.series !== albumSeries) return false;
      if (albumRarity !== 'all' && it.rarity !== albumRarity) return false;
      const owned = (collection.counts[it.id] || 0) > 0;
      if (albumOwnedOnly === 'owned' && !owned) return false;
      if (albumOwnedOnly === 'missing' && owned) return false;
      return true;
    });
  }, [albumOwnedOnly, albumRarity, albumSeries, collection.counts]);

  return (
    <div className="w-full flex flex-col gap-5 select-none">
      {/* Top quiet stats & tab switch */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
        <div className="inline-flex rounded-lg bg-surface-muted p-0.5 border border-hairline">
          <button
            type="button"
            onClick={() => setTab('open')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
              tab === 'open' ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted hover:text-ink'
            }`}
          >
            Mở hộp
          </button>
          <button
            type="button"
            onClick={() => setTab('album')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
              tab === 'album' ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted hover:text-ink'
            }`}
          >
            Bộ sưu tập ({uniqueOwned}/{TOTAL_BLIND_BOX_ITEMS})
          </button>
        </div>

        <div className="flex items-center gap-3 text-xs text-ink-muted tabular-nums">
          <span>
            Đã xé <strong className="text-ink font-mono">{collection.totalOpened}</strong> hộp
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Hoàn thành{' '}
            <strong className="text-ink font-mono">
              {Math.round((uniqueOwned / TOTAL_BLIND_BOX_ITEMS) * 100)}%
            </strong>
          </span>
        </div>
      </div>

      {tab === 'open' ? (
        <div className="flex flex-col items-center gap-5">
          {/* Series selector */}
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setSelectedSeries('all');
                setBoxStage('sealed');
              }}
              className={`px-2.5 py-1 rounded-lg border text-xs cursor-pointer ${
                selectedSeries === 'all'
                  ? 'bg-ink text-cream border-ink font-semibold'
                  : 'bg-surface border-hairline text-ink hover:bg-surface-muted'
              }`}
            >
              Tất cả (150)
            </button>
            {BLIND_BOX_SERIES.map((s) => (
              <button
                key={s.key}
                type="button"
                onClick={() => {
                  setSelectedSeries(s.key);
                  setBoxStage('sealed');
                }}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs cursor-pointer ${
                  selectedSeries === s.key
                    ? 'bg-ink text-cream border-ink font-semibold'
                    : 'bg-surface border-hairline text-ink hover:bg-surface-muted'
                }`}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full border border-black/20"
                  style={{backgroundColor: s.boxColor}}
                />
                {s.shortName}
              </button>
            ))}
          </div>

          {/* Interactive Unboxing Stage */}
          <div className="w-full min-h-[290px] rounded-2xl border border-hairline bg-[#f2ede4] p-5 flex flex-col items-center justify-center gap-4">
            {boxStage === 'revealed' && revealedItems.length > 0 ? (
              <div className="w-full flex flex-col items-center gap-4">
                <div
                  className={`w-full grid gap-3 ${
                    revealedItems.length === 1
                      ? 'max-w-[260px] grid-cols-1'
                      : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5'
                  }`}
                >
                  {revealedItems.map((entry, idx) => {
                    const rm = RARITY_META[entry.item.rarity];
                    return (
                      <div
                        key={`${entry.item.id}-${idx}`}
                        style={{backgroundColor: rm.bg, borderColor: rm.border}}
                        className="rounded-2xl border-2 p-3 flex flex-col items-center text-center gap-1.5 animate-pop-in"
                      >
                        <div className="flex items-center justify-between w-full text-[10px] font-mono">
                          <span style={{color: rm.color}} className="font-bold">
                            {rm.label}
                          </span>
                          <span className={entry.isNew ? 'text-accent font-bold' : 'text-ink-muted'}>
                            {entry.isNew ? 'MỚI' : `×${collection.counts[entry.item.id]}`}
                          </span>
                        </div>
                        <BlindBoxFigurine
                          item={entry.item}
                          size={revealedItems.length === 1 ? 128 : 84}
                        />
                        <div className="font-display font-bold text-sm text-ink leading-tight">
                          {entry.item.name}
                        </div>
                        {revealedItems.length === 1 && (
                          <p className="text-xs text-ink-muted">{entry.item.note}</p>
                        )}
                      </div>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={() => setBoxStage('sealed')}
                  className="text-xs font-medium text-ink-muted hover:text-ink underline underline-offset-4 cursor-pointer"
                >
                  Đóng lại xem hộp tiếp theo
                </button>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-3 text-center">
                <BlindBox3DPreview
                  boxColor={activeSeriesMeta.boxColor}
                  accentColor={activeSeriesMeta.boxAccent}
                  shaking={boxStage === 'shaking'}
                  onClick={() => openCount(1)}
                />
                <div>
                  <h3 className="font-display text-lg font-bold text-ink">{activeSeriesMeta.name}</h3>
                  <p className="text-xs text-ink-muted max-w-sm mt-0.5">{activeSeriesMeta.desc}</p>
                </div>
              </div>
            )}
          </div>

          {/* Primary unboxing action buttons */}
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={handleShakeOnly}
              disabled={boxStage === 'shaking'}
              className="px-4 py-2.5 rounded-lg border border-hairline bg-surface hover:bg-surface-muted text-sm font-medium text-ink transition-colors cursor-pointer disabled:opacity-50"
            >
              Lắc hộp
            </button>
            <button
              type="button"
              onClick={() => openCount(1)}
              disabled={boxStage === 'shaking'}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50"
            >
              <Sparkles className="w-4 h-4" />
              Xé hộp ×1
            </button>
            <button
              type="button"
              onClick={() => openCount(5)}
              disabled={boxStage === 'shaking'}
              className="px-5 py-2.5 rounded-lg bg-ink hover:bg-[#2f2d29] text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50"
            >
              Mở nhanh ×5
            </button>
          </div>

          <p className="text-xs text-ink-muted text-center">
            Tỉ lệ: Thường 48% · Hiếm 28% · Sử thi 15% · Huyền thoại 7% · Secret 2%. Bộ sưu tập tự động lưu trên máy bạn.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {/* Album filters */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={albumSeries}
                onChange={(e) => setAlbumSeries(e.target.value as SeriesKey | 'all')}
                className="px-2.5 py-1.5 rounded-lg border border-hairline bg-surface text-ink"
              >
                <option value="all">Tất cả bộ (6)</option>
                {BLIND_BOX_SERIES.map((s) => (
                  <option key={s.key} value={s.key}>
                    {s.name}
                  </option>
                ))}
              </select>

              <select
                value={albumRarity}
                onChange={(e) => setAlbumRarity(e.target.value as Rarity | 'all')}
                className="px-2.5 py-1.5 rounded-lg border border-hairline bg-surface text-ink"
              >
                <option value="all">Mọi độ hiếm</option>
                <option value="common">Thường</option>
                <option value="rare">Hiếm</option>
                <option value="epic">Sử thi</option>
                <option value="legendary">Huyền thoại</option>
                <option value="secret">Secret</option>
              </select>

              <select
                value={albumOwnedOnly}
                onChange={(e) => setAlbumOwnedOnly(e.target.value as 'all' | 'owned' | 'missing')}
                className="px-2.5 py-1.5 rounded-lg border border-hairline bg-surface text-ink"
              >
                <option value="all">Tất cả ({TOTAL_BLIND_BOX_ITEMS})</option>
                <option value="owned">Đã có ({uniqueOwned})</option>
                <option value="missing">Chưa có ({TOTAL_BLIND_BOX_ITEMS - uniqueOwned})</option>
              </select>
            </div>

            {confirmReset ? (
              <div className="flex items-center gap-2">
                <span className="text-ink">Xóa bộ sưu tập?</span>
                <button
                  type="button"
                  onClick={() => {
                    setCollection({counts: {}, totalOpened: 0});
                    setConfirmReset(false);
                    setInspectItem(null);
                  }}
                  className="font-semibold text-accent hover:underline cursor-pointer"
                >
                  Xóa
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
                className="text-ink-muted hover:text-ink underline underline-offset-4 cursor-pointer"
              >
                Đặt lại bộ sưu tập
              </button>
            )}
          </div>

          {/* Detail preview banner */}
          {inspectItem && (
            <div
              style={{
                backgroundColor: RARITY_META[inspectItem.rarity].bg,
                borderColor: RARITY_META[inspectItem.rarity].border,
              }}
              className="rounded-xl border-2 p-4 flex flex-wrap items-center gap-4"
            >
              <BlindBoxFigurine item={inspectItem} size={88} />
              <div className="flex-1 min-w-[180px]">
                <div className="text-xs font-mono text-ink-muted mb-0.5">
                  #{String(inspectItem.index).padStart(3, '0')} ·{' '}
                  <span style={{color: RARITY_META[inspectItem.rarity].color}} className="font-bold">
                    {RARITY_META[inspectItem.rarity].label}
                  </span>{' '}
                  · Sở hữu ×{collection.counts[inspectItem.id] || 0}
                </div>
                <h4 className="font-display text-lg font-bold text-ink">{inspectItem.name}</h4>
                <p className="text-sm text-ink-muted">{inspectItem.note}</p>
              </div>
              <button
                type="button"
                onClick={() => setInspectItem(null)}
                className="text-xs text-ink-muted hover:text-ink underline cursor-pointer"
              >
                Đóng
              </button>
            </div>
          )}

          {/* 150-item responsive grid */}
          <div className="max-h-[380px] overflow-y-auto pr-1 grid grid-cols-3 sm:grid-cols-5 md:grid-cols-6 gap-2.5">
            {filteredAlbum.map((item) => {
              const qty = collection.counts[item.id] || 0;
              const owned = qty > 0;
              const rm = RARITY_META[item.rarity];
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => owned && setInspectItem(item)}
                  style={{
                    backgroundColor: owned ? rm.bg : '#f4f1ea',
                    borderColor: owned ? rm.border : '#ded9ce',
                  }}
                  className={`rounded-xl border p-2 flex flex-col items-center text-center gap-1 transition-transform ${
                    owned ? 'cursor-pointer hover:scale-[1.03]' : 'cursor-default opacity-75'
                  }`}
                >
                  <div className="w-full flex items-center justify-between text-[10px] font-mono text-ink-muted">
                    <span>#{String(item.index).padStart(3, '0')}</span>
                    {owned && <span className="font-bold text-ink">×{qty}</span>}
                  </div>
                  <BlindBoxFigurine item={item} size={58} silhouette={!owned} />
                  <span className="text-[11px] font-medium text-ink leading-tight line-clamp-2 min-h-[28px] flex items-center">
                    {owned ? item.name : 'Chưa mở'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
