import {useMemo, useRef, useState} from 'react';
import {Check, Copy, RotateCcw, Shuffle, Users, Hash, ListChecks} from 'lucide-react';
import {playSound} from '../../lib/sound';
import type {MiniGameProps} from '../../types';
import {parseRosterText, shuffleArray} from './classroomLogic';
import {createRandomPairs, clampDurationSeconds, drawRandomNumbers} from './eduToolsLogic';
import {loadClassroomRoster, saveClassroomRoster} from './rosterStorage';

type RandomTab = 'numbers' | 'list' | 'pairs';

const TOPIC_SAMPLE = [
  'Kể 3 lợi ích của việc đọc sách mỗi ngày',
  'Trình bày lại khái niệm chính của bài học',
  'Cho một ví dụ thực tế liên quan đến chủ đề hôm nay',
  'Đặt một câu hỏi khó cho nhóm bạn trả lời',
  'Tóm tắt nội dung vừa học trong 3 câu ngắn gọn',
  'Liên hệ kiến thức hôm nay với bài học tuần trước',
];

export function EduRandomDrawer({muted, onScore, onPlayStart}: MiniGameProps) {
  const [tab, setTab] = useState<RandomTab>('numbers');
  const [drawsCount, setDrawsCount] = useState(0);
  const [suspenseSec, setSuspenseSec] = useState(1.2);
  const [isRolling, setIsRolling] = useState(false);
  const startedRef = useRef(false);

  // Number tab state
  const [minVal, setMinVal] = useState(1);
  const [maxVal, setMaxVal] = useState(40);
  const [pickQty, setPickQty] = useState(1);
  const [allowDup, setAllowDup] = useState(false);
  const [drawnNums, setDrawnNums] = useState<number[]>([]);
  const [usedNums, setUsedNums] = useState<number[]>([]);
  const [numHistory, setNumHistory] = useState<string[]>([]);

  // List / prompt tab state
  const [listSource, setListSource] = useState<'roster' | 'custom'>('roster');
  const [students, setStudents] = useState<string[]>(() => loadClassroomRoster());
  const [customText, setCustomText] = useState(() => TOPIC_SAMPLE.join('\n'));
  const [listPickQty, setListPickQty] = useState(1);
  const [removeAfterPick, setRemoveAfterPick] = useState(true);
  const [usedListItems, setUsedListItems] = useState<string[]>([]);
  const [pickedList, setPickedList] = useState<string[]>([]);
  const [listHistory, setListHistory] = useState<string[]>([]);

  // Pair tab state
  const [pairs, setPairs] = useState<string[][]>(() => createRandomPairs(loadClassroomRoster()));
  const [copied, setCopied] = useState(false);

  const activePool = useMemo(
    () => (listSource === 'roster' ? students : parseRosterText(customText)),
    [listSource, students, customText],
  );

  const remainingListPool = useMemo(() => {
    if (!removeAfterPick) return activePool;
    const usedSet = new Set(usedListItems);
    return activePool.filter((item) => !usedSet.has(item));
  }, [activePool, removeAfterPick, usedListItems]);

  const recordAction = () => {
    if (!startedRef.current) {
      startedRef.current = true;
      onPlayStart();
    }
    const next = drawsCount + 1;
    setDrawsCount(next);
    onScore(next, 'higher');
  };

  const handleDrawNumbers = () => {
    if (isRolling) return;
    const poolCheck = drawRandomNumbers({
      min: minVal,
      max: maxVal,
      count: pickQty,
      allowDuplicates: allowDup,
      exclude: allowDup ? [] : usedNums,
    });
    if (poolCheck.length === 0) return;

    const safeDur = clampDurationSeconds(suspenseSec, 0, 20);
    if (safeDur <= 0.15) {
      recordAction();
      setDrawnNums(poolCheck);
      if (!allowDup) setUsedNums((prev) => [...prev, ...poolCheck]);
      setNumHistory((prev) => [poolCheck.join(', '), ...prev].slice(0, 8));
      playSound('pop', muted);
      return;
    }

    setIsRolling(true);
    const stepMs = 80;
    const totalTicks = Math.max(4, Math.round((safeDur * 1000) / stepMs));
    let ticks = 0;
    const timer = window.setInterval(() => {
      ticks += 1;
      const preview = drawRandomNumbers({
        min: minVal,
        max: maxVal,
        count: pickQty,
        allowDuplicates: allowDup,
        exclude: allowDup ? [] : usedNums,
      });
      setDrawnNums(preview);
      playSound('tick', muted);
      if (ticks >= totalTicks) {
        window.clearInterval(timer);
        setIsRolling(false);
        recordAction();
        setDrawnNums(poolCheck);
        if (!allowDup) setUsedNums((prev) => [...prev, ...poolCheck]);
        setNumHistory((prev) => [poolCheck.join(', '), ...prev].slice(0, 8));
        playSound('win', muted);
      }
    }, stepMs);
  };

  const resetNumbers = () => {
    setUsedNums([]);
    setDrawnNums([]);
    setNumHistory([]);
    playSound('click', muted);
  };

  const handlePickFromList = () => {
    if (isRolling || remainingListPool.length === 0) return;
    const finalChosen = shuffleArray(remainingListPool).slice(
      0,
      Math.min(listPickQty, remainingListPool.length),
    );
    const safeDur = clampDurationSeconds(suspenseSec, 0, 20);
    if (safeDur <= 0.15) {
      recordAction();
      setPickedList(finalChosen);
      if (removeAfterPick) setUsedListItems((prev) => [...prev, ...finalChosen]);
      setListHistory((prev) => [finalChosen.join(', '), ...prev].slice(0, 8));
      playSound('coin', muted);
      return;
    }

    setIsRolling(true);
    const stepMs = 85;
    const totalTicks = Math.max(4, Math.round((safeDur * 1000) / stepMs));
    let ticks = 0;
    const timer = window.setInterval(() => {
      ticks += 1;
      setPickedList(
        shuffleArray(remainingListPool).slice(0, Math.min(listPickQty, remainingListPool.length)),
      );
      playSound('tick', muted);
      if (ticks >= totalTicks) {
        window.clearInterval(timer);
        setIsRolling(false);
        recordAction();
        setPickedList(finalChosen);
        if (removeAfterPick) setUsedListItems((prev) => [...prev, ...finalChosen]);
        setListHistory((prev) => [finalChosen.join(', '), ...prev].slice(0, 8));
        playSound('win', muted);
      }
    }, stepMs);
  };

  const resetListPool = () => {
    setUsedListItems([]);
    setPickedList([]);
    setListHistory([]);
    playSound('click', muted);
  };

  const handleRosterChange = (raw: string) => {
    const parsed = parseRosterText(raw);
    if (parsed.length > 0) {
      setStudents(parsed);
      saveClassroomRoster(parsed);
    }
  };

  const handleGeneratePairs = () => {
    if (students.length < 2) return;
    recordAction();
    setPairs(createRandomPairs(students));
    setCopied(false);
    playSound('win', muted);
  };

  const handleCopyResult = (text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopied(true);
    playSound('click', muted);
    window.setTimeout(() => setCopied(false), 1600);
  };

  const availableNumberCount = Math.max(
    0,
    Math.abs(Math.floor(maxVal) - Math.ceil(minVal)) + 1 - (allowDup ? 0 : usedNums.length),
  );

  return (
    <div className="w-full flex flex-col gap-4">
      {/* Mode selector bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-hairline bg-surface px-4 py-2.5">
        <div role="tablist" aria-label="Chế độ bốc ngẫu nhiên" className="flex flex-wrap items-center gap-1.5">
          {[
            {id: 'numbers' as const, label: 'Số ngẫu nhiên', icon: Hash},
            {id: 'list' as const, label: 'Danh sách / Câu hỏi', icon: ListChecks},
            {id: 'pairs' as const, label: 'Ghép cặp thảo luận', icon: Users},
          ].map(({id, label, icon: Icon}) => (
            <button
              key={id}
              role="tab"
              aria-selected={tab === id}
              type="button"
              onClick={() => setTab(id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                tab === id
                  ? 'bg-ink text-white'
                  : 'bg-surface-muted text-ink-muted hover:text-ink'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs text-ink-muted">
          <div className="flex items-center gap-1.5">
            <label htmlFor="rand-suspense-sec">Thời gian quay (s):</label>
            <input
              id="rand-suspense-sec"
              type="number"
              min={0}
              max={20}
              step={0.5}
              value={suspenseSec}
              disabled={isRolling}
              onChange={(e) =>
                setSuspenseSec(clampDurationSeconds(Number(e.target.value), 0, 20))
              }
              className="w-14 rounded-md border border-hairline bg-paper px-1.5 py-1 font-mono text-center font-semibold text-ink"
            />
          </div>
          <span className="tabular-nums">
            Tổng lượt bốc: <strong className="text-ink">{drawsCount}</strong>
          </span>
        </div>
      </div>

      {tab === 'numbers' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Presenter surface */}
          <div className="lg:col-span-8 flex flex-col gap-3">
            <div className="rounded-2xl border border-hairline bg-surface p-8 min-h-[280px] flex flex-col items-center justify-center text-center gap-5 shadow-xs">
              <span className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Kết quả trình chiếu ({Math.min(minVal, maxVal)} – {Math.max(minVal, maxVal)})
              </span>

              {drawnNums.length === 0 ? (
                <p className="text-base text-ink-muted max-w-sm">
                  Thiết lập khoảng số ở khung bên phải rồi nhấn <strong>Chọn số ngẫu nhiên</strong> để hiển thị cho cả lớp.
                </p>
              ) : (
                <div
                  data-testid="random-number-result"
                  className="flex flex-wrap items-center justify-center gap-3 animate-pop-in"
                >
                  {drawnNums.map((num, i) => (
                    <div
                      key={`${num}-${i}-${drawsCount}`}
                      className="min-w-[88px] px-5 py-4 rounded-2xl border-2 border-ink bg-paper font-mono text-4xl sm:text-5xl font-bold text-ink tabular-nums shadow-xs"
                    >
                      {num}
                    </div>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={handleDrawNumbers}
                  disabled={isRolling || (!allowDup && availableNumberCount === 0)}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-accent hover:bg-accent-hover disabled:opacity-50 text-white text-sm font-semibold cursor-pointer"
                >
                  <Shuffle className="w-4 h-4" />
                  <span>{isRolling ? 'Đang quay số...' : 'Chọn số ngẫu nhiên'}</span>
                </button>
                <button
                  type="button"
                  onClick={resetNumbers}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-hairline bg-surface hover:bg-surface-muted text-xs font-medium text-ink cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Làm mới</span>
                </button>
              </div>
            </div>

            {numHistory.length > 0 && (
              <div className="rounded-xl border border-hairline bg-surface px-4 py-3 text-xs text-ink-muted">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="font-semibold text-ink">
                    Lịch sử gọi số ({allowDup ? `${numHistory.length} lượt` : `Đã dùng ${usedNums.length}/${usedNums.length + availableNumberCount}`})
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopyResult(drawnNums.join(', '))}
                    className="inline-flex items-center gap-1 text-accent hover:underline cursor-pointer"
                  >
                    {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    <span>{copied ? 'Đã chép' : 'Chép kết quả'}</span>
                  </button>
                </div>
                <p className="font-mono text-ink leading-relaxed">{numHistory.join('  ·  ')}</p>
              </div>
            )}
          </div>

          {/* Educational Setup panel */}
          <div className="lg:col-span-4 rounded-xl border border-hairline bg-surface p-4 space-y-4">
            <h3 className="text-sm font-semibold text-ink border-b border-hairline pb-2">
              Thiết lập khoảng số
            </h3>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="rand-min" className="text-xs font-medium text-ink-muted block mb-1">
                  Từ số
                </label>
                <input
                  id="rand-min"
                  type="number"
                  value={minVal}
                  onChange={(e) => {
                    setMinVal(Number(e.target.value));
                    setUsedNums([]);
                  }}
                  className="w-full rounded-lg border border-hairline bg-paper px-3 py-2 text-sm font-mono text-ink"
                />
              </div>
              <div>
                <label htmlFor="rand-max" className="text-xs font-medium text-ink-muted block mb-1">
                  Đến số
                </label>
                <input
                  id="rand-max"
                  type="number"
                  value={maxVal}
                  onChange={(e) => {
                    setMaxVal(Number(e.target.value));
                    setUsedNums([]);
                  }}
                  className="w-full rounded-lg border border-hairline bg-paper px-3 py-2 text-sm font-mono text-ink"
                />
              </div>
            </div>

            <div>
              <label htmlFor="rand-qty" className="text-xs font-medium text-ink-muted block mb-1">
                Số lượng bốc mỗi lượt
              </label>
              <div className="flex flex-wrap gap-1.5">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setPickQty(n)}
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                      pickQty === n ? 'bg-ink text-white' : 'bg-surface-muted text-ink-muted hover:text-ink'
                    }`}
                  >
                    {n}
                  </button>
                ))}
                <input
                  id="rand-qty"
                  type="number"
                  min={1}
                  max={20}
                  value={pickQty}
                  onChange={(e) => setPickQty(Math.max(1, Math.min(20, Number(e.target.value) || 1)))}
                  aria-label="Tùy chỉnh số lượng bốc"
                  className="w-16 rounded-md border border-hairline bg-paper px-2 py-1 text-xs font-mono text-center text-ink"
                />
              </div>
            </div>

            <label className="inline-flex items-center gap-2 text-xs text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={!allowDup}
                onChange={(e) => {
                  setAllowDup(!e.target.checked);
                  setUsedNums([]);
                }}
                className="accent-accent w-4 h-4 rounded cursor-pointer"
              />
              <span>Không lặp lại số đã gọi</span>
            </label>

            <div className="pt-2 border-t border-hairline text-xs text-ink-muted flex justify-between">
              <span>Số khả dụng còn lại:</span>
              <strong className="text-ink tabular-nums">
                {allowDup ? 'Không giới hạn' : availableNumberCount}
              </strong>
            </div>
          </div>
        </div>
      )}

      {tab === 'list' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-7 flex flex-col gap-3">
            <div className="rounded-2xl border border-hairline bg-surface p-8 min-h-[280px] flex flex-col items-center justify-center text-center gap-5 shadow-xs">
              <span className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                {listSource === 'roster' ? 'Học sinh được chọn' : 'Nội dung / Câu hỏi được chọn'}
              </span>

              {pickedList.length === 0 ? (
                <p className="text-base text-ink-muted max-w-md">
                  Nhấn <strong>Chọn ngẫu nhiên</strong> để bốc từ danh sách {activePool.length} mục.
                </p>
              ) : (
                <div
                  data-testid="random-list-result"
                  className="w-full flex flex-col items-center gap-2.5 animate-pop-in"
                >
                  {pickedList.map((item, i) => (
                    <div
                      key={`${item}-${i}-${drawsCount}`}
                      className="w-full max-w-lg rounded-xl border-2 border-ink bg-paper px-5 py-4 font-display text-xl sm:text-2xl font-bold text-ink leading-snug"
                    >
                      {item}
                    </div>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={handlePickFromList}
                  disabled={isRolling || remainingListPool.length === 0}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-accent hover:bg-accent-hover disabled:opacity-50 text-white text-sm font-semibold cursor-pointer"
                >
                  <Shuffle className="w-4 h-4" />
                  <span>{isRolling ? 'Đang chọn...' : 'Chọn ngẫu nhiên'}</span>
                </button>
                <button
                  type="button"
                  onClick={resetListPool}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-hairline bg-surface hover:bg-surface-muted text-xs font-medium text-ink cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Nạp lại toàn bộ</span>
                </button>
              </div>
            </div>

            {listHistory.length > 0 && (
              <div className="rounded-xl border border-hairline bg-surface px-4 py-3 text-xs text-ink-muted">
                <span className="font-semibold text-ink mr-2">
                  Đã gọi ({usedListItems.length}/{activePool.length}):
                </span>
                <span className="text-ink">{listHistory.join(' · ')}</span>
              </div>
            )}
          </div>

          <div className="lg:col-span-5 rounded-xl border border-hairline bg-surface p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 border-b border-hairline pb-2">
              <h3 className="text-sm font-semibold text-ink">Nguồn dữ liệu</h3>
              <div className="inline-flex rounded-md bg-surface-muted p-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setListSource('roster');
                    resetListPool();
                  }}
                  className={`px-2.5 py-1 text-xs font-medium rounded cursor-pointer ${
                    listSource === 'roster' ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted'
                  }`}
                >
                  Danh sách lớp
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setListSource('custom');
                    resetListPool();
                  }}
                  className={`px-2.5 py-1 text-xs font-medium rounded cursor-pointer ${
                    listSource === 'custom' ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted'
                  }`}
                >
                  Câu hỏi / Chủ đề
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="rand-list-textarea" className="text-xs font-medium text-ink-muted block mb-1.5">
                {listSource === 'roster'
                  ? `Tên học sinh (${students.length} bạn, tự đồng bộ)`
                  : `Danh sách mục (${activePool.length} mục, mỗi dòng 1 mục)`}
              </label>
              <textarea
                id="rand-list-textarea"
                rows={7}
                value={listSource === 'roster' ? students.join('\n') : customText}
                onChange={(e) =>
                  listSource === 'roster'
                    ? handleRosterChange(e.target.value)
                    : setCustomText(e.target.value)
                }
                className="w-full rounded-lg border border-hairline bg-paper px-3 py-2 text-sm text-ink leading-relaxed focus:outline-none focus:ring-2 focus:ring-accent/35 resize-y"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <label htmlFor="rand-list-qty" className="text-ink-muted">Số mục/lượt:</label>
                {[1, 2, 3].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setListPickQty(n)}
                    className={`px-2.5 py-1 rounded font-semibold cursor-pointer ${
                      listPickQty === n ? 'bg-ink text-white' : 'bg-surface-muted text-ink-muted'
                    }`}
                  >
                    {n}
                  </button>
                ))}
                <input
                  id="rand-list-qty"
                  type="number"
                  min={1}
                  max={20}
                  value={listPickQty}
                  aria-label="Tùy chỉnh số mục mỗi lượt"
                  onChange={(e) => setListPickQty(Math.max(1, Math.min(20, Number(e.target.value) || 1)))}
                  className="w-12 rounded-md border border-hairline bg-paper px-1.5 py-1 font-mono text-center font-semibold text-ink"
                />
              </div>
              <span className="text-xs text-ink-muted tabular-nums">
                Còn lại: <strong className="text-ink">{remainingListPool.length}</strong>
              </span>
            </div>

            <label className="inline-flex items-center gap-2 text-xs text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={removeAfterPick}
                onChange={(e) => {
                  setRemoveAfterPick(e.target.checked);
                  setUsedListItems([]);
                }}
                className="accent-accent w-4 h-4 rounded cursor-pointer"
              />
              <span>Loại mục vừa chọn để không bị trùng</span>
            </label>
          </div>
        </div>
      )}

      {tab === 'pairs' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-8 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-hairline bg-surface px-4 py-3">
              <div>
                <h3 className="text-sm font-semibold text-ink">Ghép cặp học tập (Think – Pair – Share)</h3>
                <p className="text-xs text-ink-muted">
                  Tự ghép nhóm 2 bạn từ danh sách lớp. Nếu số lượng lẻ, bạn cuối ghép thành nhóm 3.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleGeneratePairs}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-accent hover:bg-accent-hover text-white text-xs font-semibold cursor-pointer"
                >
                  <Shuffle className="w-3.5 h-3.5" />
                  <span>Ghép cặp mới</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleCopyResult(pairs.map((p, i) => `Cặp ${i + 1}: ${p.join(' & ')}`).join('\n'))
                  }
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-hairline text-xs font-medium text-ink hover:bg-surface-muted cursor-pointer"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Đã chép' : 'Sao chép'}</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {pairs.map((group, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-hairline bg-surface p-4 flex flex-col gap-2"
                >
                  <span className="text-xs font-semibold text-ink-muted uppercase tracking-wide">
                    Cặp {idx + 1} {group.length === 3 ? '· Nhóm 3' : ''}
                  </span>
                  <div className="font-display font-bold text-base text-ink leading-snug">
                    {group.join('  ×  ')}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-4 rounded-xl border border-hairline bg-surface p-4 space-y-2.5">
            <label htmlFor="rand-pairs-roster" className="text-sm font-semibold text-ink block">
              Danh sách lớp ({students.length} bạn)
            </label>
            <textarea
              id="rand-pairs-roster"
              rows={9}
              value={students.join('\n')}
              onChange={(e) => handleRosterChange(e.target.value)}
              className="w-full rounded-lg border border-hairline bg-paper px-3 py-2 text-sm text-ink leading-relaxed focus:outline-none focus:ring-2 focus:ring-accent/35 resize-y"
            />
            <p className="text-xs text-ink-muted">Mỗi dòng 1 tên học sinh.</p>
          </div>
        </div>
      )}
    </div>
  );
}
