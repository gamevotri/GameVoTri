import {useRef, useState} from 'react';
import {Plus, X} from 'lucide-react';
import {playSound} from '../lib/sound';
import type {MiniGameProps} from '../types';

const PRESETS: Record<string, {label: string; items: string[]}> = {
  lunch: {
    label: 'Trưa nay ăn gì?',
    items: ['Cơm tấm', 'Phở bò', 'Bún chả', 'Mì gói', 'Bánh mì', 'Nhịn ăn'],
  },
  work: {
    label: 'Làm gì bây giờ?',
    items: ['Uống trà sữa', 'Ngủ trưa 15p', 'Làm tiếp đi', 'Đi vệ sinh dạo', 'Kéo TikTok', 'Uống nước lọc'],
  },
  pay: {
    label: 'Ai trả tiền?',
    items: ['Đứa cao nhất', 'Người mở app', 'Chia đôi cho nhanh', 'Đứa mặc áo đen', 'Thằng hỏi câu này', 'Chơi oẳn tù tì'],
  },
};

const SLICE_COLORS = ['#e04626', '#f2cf7e', '#8cb5a4', '#faf8f3', '#2c3a4b', '#f28b73', '#2d6a54', '#e5a95e'];

function getTextColor(hex: string): string {
  return hex === '#2c3a4b' || hex === '#e04626' || hex === '#2d6a54' ? '#ffffff' : '#1a1917';
}

export function SpinWheelGame({muted, onScore, onPlayStart}: MiniGameProps) {
  const [presetKey, setPresetKey] = useState<string>('lunch');
  const [items, setItems] = useState<string[]>(PRESETS.lunch.items);
  const [newItem, setNewItem] = useState('');
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [winner, setWinner] = useState<string | null>(null);
  const [spinCount, setSpinCount] = useState(0);
  const firstPlayRef = useRef(false);

  const selectPreset = (key: string) => {
    if (spinning) return;
    setPresetKey(key);
    setItems(PRESETS[key].items);
    setWinner(null);
    playSound('click', muted);
  };

  const addItem = () => {
    const trimmed = newItem.trim();
    if (!trimmed || items.length >= 10) return;
    setItems((prev) => [...prev, trimmed]);
    setNewItem('');
    setWinner(null);
    playSound('click', muted);
  };

  const removeItem = (idx: number) => {
    if (items.length <= 2 || spinning) return;
    setItems((prev) => prev.filter((_, i) => i !== idx));
    setWinner(null);
  };

  const spin = () => {
    if (spinning || items.length < 2) return;
    if (!firstPlayRef.current) {
      firstPlayRef.current = true;
      onPlayStart();
    }
    setSpinning(true);
    setWinner(null);
    playSound('click', muted);

    const sliceAngle = 360 / items.length;
    const extraSpins = 5 + Math.floor(Math.random() * 3);
    const chosenIdx = Math.floor(Math.random() * items.length);
    // Align chosen slice center directly under the top pointer (0 deg)
    const sliceCenter = chosenIdx * sliceAngle + sliceAngle / 2;
    const jitter = (Math.random() - 0.5) * sliceAngle * 0.6;
    const targetMod = (360 - (sliceCenter + jitter) % 360) % 360;
    const currentMod = rotation % 360;
    const delta = extraSpins * 360 + ((targetMod - currentMod + 360) % 360);

    setRotation((prev) => prev + delta);

    window.setTimeout(() => {
      setSpinning(false);
      setWinner(items[chosenIdx]);
      const nextCount = spinCount + 1;
      setSpinCount(nextCount);
      onScore(nextCount, 'higher');
      playSound('win', muted);
    }, 3400);
  };

  const radius = 128;
  const cx = 140;
  const cy = 140;
  const sliceAngle = 360 / items.length;

  return (
    <div className="flex flex-col lg:flex-row items-center lg:items-start justify-center gap-8 w-full py-2">
      {/* Wheel column */}
      <div className="flex flex-col items-center">
        <div className="relative w-[280px] h-[280px] sm:w-[300px] sm:h-[300px]">
          {/* Pointer arrow */}
          <div className="pointer-events-none absolute left-1/2 -top-2 -translate-x-1/2 z-10">
            <svg width="28" height="30" viewBox="0 0 28 30">
              <polygon points="14,28 2,2 26,2" fill="#e04626" stroke="#1a1917" strokeWidth="2.5" strokeLinejoin="round" />
            </svg>
          </div>

          <svg
            viewBox="0 0 280 280"
            className="w-full h-full select-none"
            style={{
              transform: `rotate(${rotation}deg)`,
              transition: spinning ? 'transform 3.4s cubic-bezier(0.16, 1, 0.3, 1)' : 'none',
            }}
          >
            <circle cx={cx} cy={cy} r={radius + 4} fill="#1a1917" />
            {items.map((label, i) => {
              const startAngle = ((i * sliceAngle - 90) * Math.PI) / 180;
              const endAngle = (((i + 1) * sliceAngle - 90) * Math.PI) / 180;
              const x1 = cx + radius * Math.cos(startAngle);
              const y1 = cy + radius * Math.sin(startAngle);
              const x2 = cx + radius * Math.cos(endAngle);
              const y2 = cy + radius * Math.sin(endAngle);
              const largeArc = sliceAngle > 180 ? 1 : 0;
              const fill = SLICE_COLORS[i % SLICE_COLORS.length];
              const textColor = getTextColor(fill);

              const midAngle = ((i * sliceAngle + sliceAngle / 2 - 90) * Math.PI) / 180;
              const tx = cx + radius * 0.62 * Math.cos(midAngle);
              const ty = cy + radius * 0.62 * Math.sin(midAngle);
              const textRotate = i * sliceAngle + sliceAngle / 2;
              const shortLabel = label.length > 13 ? `${label.slice(0, 12)}…` : label;

              return (
                <g key={`${label}-${i}`}>
                  <path
                    d={`M ${cx} ${cy} L ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2} Z`}
                    fill={fill}
                    stroke="#1a1917"
                    strokeWidth="2"
                  />
                  <text
                    x={tx}
                    y={ty}
                    fill={textColor}
                    fontSize="11"
                    fontWeight="600"
                    textAnchor="middle"
                    dominantBaseline="middle"
                    transform={`rotate(${textRotate > 90 && textRotate < 270 ? textRotate + 180 : textRotate}, ${tx}, ${ty})`}
                  >
                    {shortLabel}
                  </text>
                </g>
              );
            })}
            <circle cx={cx} cy={cy} r="20" fill="#faf8f3" stroke="#1a1917" strokeWidth="3" />
            <circle cx={cx} cy={cy} r="6" fill="#1a1917" />
          </svg>
        </div>

        <button
          type="button"
          onClick={spin}
          disabled={spinning}
          className="mt-5 px-8 py-3 rounded-lg bg-accent hover:bg-accent-hover disabled:opacity-60 text-white font-semibold cursor-pointer transition-colors whitespace-nowrap"
        >
          {spinning ? 'Đang quay...' : 'Quay ngay'}
        </button>

        <div className="mt-4 min-h-12 text-center">
          {winner ? (
            <div className="animate-pop-in">
              <span className="text-xs text-ink-muted block">Vũ trụ đã chọn</span>
              <span className="font-display text-2xl font-bold text-ink">{winner}</span>
            </div>
          ) : (
            <span className="text-sm text-ink-muted">Nhấn Quay ngay để chốt đơn số phận.</span>
          )}
        </div>
      </div>

      {/* Presets & editor column */}
      <div className="w-full max-w-xs space-y-5">
        <div>
          <p className="text-xs font-medium text-ink-muted mb-2">Bộ câu hỏi có sẵn</p>
          <div className="flex flex-wrap gap-1.5">
            {Object.entries(PRESETS).map(([key, preset]) => (
              <button
                key={key}
                type="button"
                onClick={() => selectPreset(key)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  presetKey === key
                    ? 'bg-ink text-white'
                    : 'bg-surface-muted text-ink hover:bg-hairline'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="text-xs font-medium text-ink-muted mb-2">
            Các lựa chọn ({items.length}/10)
          </p>
          <div className="flex gap-2 mb-3">
            <input
              type="text"
              value={newItem}
              onChange={(e) => setNewItem(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addItem()}
              placeholder="Thêm lựa chọn..."
              className="flex-1 min-w-0 px-3 py-2 text-sm rounded-lg border border-hairline bg-surface focus:outline-none focus:ring-2 focus:ring-accent/40"
            />
            <button
              type="button"
              onClick={addItem}
              disabled={!newItem.trim() || items.length >= 10}
              aria-label="Thêm lựa chọn"
              className="px-3 py-2 rounded-lg bg-ink text-white disabled:opacity-40 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
          <ul className="divide-y divide-hairline border-t border-b border-hairline max-h-52 overflow-y-auto">
            {items.map((item, idx) => (
              <li key={`${item}-${idx}`} className="flex items-center justify-between py-2 text-sm">
                <span className="truncate pr-2 text-ink">{item}</span>
                {items.length > 2 && (
                  <button
                    type="button"
                    onClick={() => removeItem(idx)}
                    aria-label={`Xóa ${item}`}
                    className="text-ink-muted hover:text-accent p-1 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
