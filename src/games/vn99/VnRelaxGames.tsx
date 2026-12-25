import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {RotateCcw, Check, X as XIcon} from 'lucide-react';
import {playSound} from '../../lib/sound';
import {playReveal, playSquish, playWindChime, playWoodblock} from '../../lib/asmrAudio';
import type {MiniGameProps} from '../../types';
import {FieldMow3DStage, TapField3DStage} from './Vn3DStageWidgets';
import {Clicker3DStage, CountSheep3DStage, FishPot3DStage, Rps3DStage} from './Vn3DMiniStages';

interface VnRelaxProps extends MiniGameProps {
  gameId: string;
}

const Shell: React.FC<{
  children: React.ReactNode;
  accent?: string;
  headerLeft?: React.ReactNode;
  headerRight?: React.ReactNode;
}> = ({children, headerLeft, headerRight}) => (
  <div className="w-full max-w-[780px] mx-auto bg-[#FAF7F2] border border-[#E5E0D5] rounded-2xl p-4 sm:p-6 shadow-sm select-none">
    {(headerLeft || headerRight) && (
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4 pb-3 border-b border-[#E5E0D5]">
        <div className="flex items-center gap-3 text-sm font-medium text-[#141414]">{headerLeft}</div>
        <div className="flex items-center gap-2 text-sm text-[#5C5852]">{headerRight}</div>
      </div>
    )}
    {children}
  </div>
);

const Btn: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & {variant?: 'primary' | 'secondary' | 'danger'}
> = ({variant = 'primary', className = '', ...props}) => {
  const styles =
    variant === 'primary'
      ? 'bg-[#141414] text-[#FAF7F2] hover:bg-[#2a2825]'
      : variant === 'danger'
        ? 'bg-[#E04626] text-white hover:bg-[#c53a1e]'
        : 'bg-white text-[#141414] border border-[#D8D2C5] hover:bg-[#F3EFE6]';
  return (
    <button
      {...props}
      className={`px-4 py-2 rounded-xl text-sm font-medium transition active:scale-95 disabled:opacity-45 cursor-pointer ${styles} ${className}`}
    />
  );
};


// -------------------- 04. Đoán Từ 5 Chữ (Wordle) --------------------
const WORD_LIST = [
  'BANHY', 'CAFFE', 'TRADA', 'PHOBA', 'BUNBO', 'CHAOX', 'CHUOT', 'CUONG', 'DUAHA', 'GAXEM',
  'MANGT', 'NGONL', 'QUANG', 'SACHO', 'THANG', 'TIENG', 'TRANG', 'VUIVE', 'XINHA', 'BONGD',
  'CAPHE', 'CHUOI', 'DIENT', 'HANHH', 'KEMBO', 'LOAIV', 'MANHH', 'NAMMA', 'NHANH', 'PHONG',
  'QUATT', 'RANGC', 'SOIQU', 'TANGX', 'THOIT', 'TINHT', 'TOANG', 'TRONG', 'VUONC', 'XUONG',
  // Better clean everyday 5-letter ASCII words
  'BANMI', 'TRASU', 'COMTA', 'CHOBO', 'BONGX', 'CUOID', 'DAUTU', 'DIEMC', 'GIANB', 'HOCSI',
  'KHOAI', 'MUONG', 'NGUOI', 'NUOIC', 'PHONG', 'QUYET', 'SANGO', 'TANCA', 'THUON', 'TOONG',
  'TUONG', 'VIETN', 'XEPCA', 'YEUEM', 'BINHX', 'CAUCH', 'CHAYX', 'DENDO', 'DUONG', 'GIAYP',
  'HOAMI', 'KHACH', 'LIXIT', 'MAYBA', 'NGAYX', 'NHACX', 'PHIMX', 'QUANX', 'RUAXE', 'SACHX',
].filter((w, i, arr) => w.length === 5 && /^[A-Z]{5}$/.test(w) && arr.indexOf(w) === i);

const CLEAN_WORDS = [
  'TRADA', 'BUNBO', 'PHOBO', 'BANMI', 'TRANG', 'VUIVE', 'NGUOI', 'DUONG', 'NHANH', 'THANG',
  'CHUOI', 'CUONG', 'PHONG', 'TIENG', 'TRONG', 'XUONG', 'KHOAI', 'MUONG', 'QUYET', 'TANCA',
  'TOONG', 'TUONG', 'GIAYP', 'HOAMI', 'KHACH', 'MAYBA', 'SANGO', 'CAPHE', 'CHUOT', 'LOAIV',
  'APPLE', 'HOUSE', 'MUSIC', 'WATER', 'HAPPY', 'SMILE', 'LIGHT', 'BEACH', 'GREEN', 'CLOUD',
  'BRAVE', 'DREAM', 'SWEET', 'FRESH', 'CHAIR', 'BREAD', 'STONE', 'TIGER', 'PLANT', 'CLOCK',
];

const WordleGame: React.FC<MiniGameProps> = ({muted, onScore, onPlayStart}) => {
  const [target, setTarget] = useState(() => CLEAN_WORDS[Math.floor(Math.random() * CLEAN_WORDS.length)]);
  const [guesses, setGuesses] = useState<string[]>([]);
  const [current, setCurrent] = useState('');
  const [status, setStatus] = useState<'play' | 'win' | 'error'>('play');
  const [msg, setMsg] = useState('Nhập từ 5 chữ cái không dấu (vd: TRADA, PHOBO, BUNBO, SMILE, HAPPY).');

  const reset = () => {
    setTarget(CLEAN_WORDS[Math.floor(Math.random() * CLEAN_WORDS.length)]);
    setGuesses([]);
    setCurrent('');
    setStatus('play');
    setMsg('Từ mới đã sẵn sàng! Gõ 5 chữ cái rồi nhấn Enter.');
  };

  const evaluate = (guess: string) => {
    const res: ('correct' | 'present' | 'absent')[] = Array(5).fill('absent');
    const remain = target.split('');
    for (let i = 0; i < 5; i++) {
      if (guess[i] === target[i]) {
        res[i] = 'correct';
        remain[i] = '';
      }
    }
    for (let i = 0; i < 5; i++) {
      if (res[i] === 'correct') continue;
      const idx = remain.indexOf(guess[i]);
      if (idx !== -1) {
        res[i] = 'present';
        remain[idx] = '';
      }
    }
    return res;
  };

  const submit = useCallback(() => {
    if (status !== 'play') return;
    if (current.length !== 5) {
      setMsg('Cần nhập đủ đúng 5 chữ cái!');
      playSound('bonk', muted);
      return;
    }
    onPlayStart();
    const next = [...guesses, current];
    setGuesses(next);
    setCurrent('');
    if (current === target) {
      const pts = Math.max(10, (7 - next.length) * 20);
      setStatus('win');
      setMsg(`Chính xác! Từ bí mật là ${target} (+${pts} điểm).`);
      onScore(pts, 'higher');
      playSound('win', muted);
    } else if (next.length >= 6) {
      setStatus('error');
      setMsg(`Hết lượt rồi! Từ bí mật là ${target}.`);
      playSound('error', muted);
    } else {
      playSound('click', muted);
      setMsg(`Còn ${6 - next.length} lượt đoán.`);
    }
  }, [current, guesses, muted, onPlayStart, onScore, status, target]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (status !== 'play') return;
      if (e.key === 'Enter') {
        e.preventDefault();
        submit();
      } else if (e.key === 'Backspace') {
        setCurrent((c) => c.slice(0, -1));
      } else if (/^[a-zA-Z]$/.test(e.key)) {
        setCurrent((c) => (c.length < 5 ? c + e.key.toUpperCase() : c));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [status, submit]);

  const rows = Array.from({length: 6}, (_, i) => i);
  const hint = WORD_LIST.length > 0 ? '' : '';

  return (
    <Shell
      headerLeft={<span>Lượt: <strong>{guesses.length}/6</strong>{hint}</span>}
      headerRight={<Btn variant="secondary" onClick={reset} className="px-3 py-1 text-xs"><RotateCcw className="w-3.5 h-3.5 inline mr-1" />Từ mới</Btn>}
    >
      <div className="flex flex-col items-center gap-2 mb-4">
        {rows.map((r) => {
          const g = guesses[r];
          const colors = g ? evaluate(g) : null;
          return (
            <div key={r} className="flex gap-2">
              {Array.from({length: 5}, (_, c) => {
                const ch = g ? g[c] : r === guesses.length ? current[c] ?? '' : '';
                const st = colors?.[c];
                const bg =
                  st === 'correct'
                    ? 'bg-[#16A34A] text-white border-[#16A34A]'
                    : st === 'present'
                      ? 'bg-[#D97706] text-white border-[#D97706]'
                      : st === 'absent'
                        ? 'bg-[#6E6A63] text-white border-[#6E6A63]'
                        : 'bg-white text-[#141414] border-[#D8D2C5]';
                return (
                  <div
                    key={c}
                    className={`w-12 h-12 rounded-xl border-2 flex items-center justify-center text-xl font-bold ${bg}`}
                  >
                    {ch}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
      <p className="text-center text-sm text-[#5C5852] mb-3">{msg}</p>
      <div className="flex justify-center gap-2 max-w-xs mx-auto">
        <input
          value={current}
          onChange={(e) => setCurrent(e.target.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 5))}
          onKeyDown={(e) => e.key === 'Enter' && submit()}
          placeholder="Gõ 5 chữ..."
          disabled={status !== 'play'}
          className="flex-1 px-3 py-2 rounded-xl border border-[#D8D2C5] bg-white text-center font-bold tracking-widest uppercase"
        />
        <Btn onClick={submit} disabled={status !== 'play'}>Đoán</Btn>
      </div>
      <div className="text-center text-xs text-[#8A857C] mt-3">
        Gợi ý nhóm từ: ẩm thực Việt không dấu (TRADA, BUNBO, PHOBO, BANMI, CAPHE) &amp; từ tiếng Anh thông dụng.
      </div>
    </Shell>
  );
};

// -------------------- 08. Săn Đậu Đỏ --------------------
const RedBeanGame: React.FC<MiniGameProps> = ({muted, onScore, onPlayStart}) => {
  const [running, setRunning] = useState(false);
  const [timeLeft, setTimeLeft] = useState(30);
  const [score, setScore] = useState(0);
  const [beans, setBeans] = useState<{id: number; red: boolean; picked: boolean; x: number; y: number}[]>([]);

  const genBowl = () => {
    const arr = Array.from({length: 20}, (_, i) => ({
      id: i + Math.random(),
      red: i < 8,
      picked: false,
      x: 10 + (i % 5) * 19 + (Math.random() - 0.5) * 8,
      y: 12 + Math.floor(i / 5) * 21 + (Math.random() - 0.5) * 8,
    })).sort(() => Math.random() - 0.5);
    return arr;
  };

  const start = () => {
    onPlayStart();
    setScore(0);
    setTimeLeft(30);
    setBeans(genBowl());
    setRunning(true);
  };

  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          playSound('win', muted);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [running, muted]);

  useEffect(() => {
    if (!running && score > 0 && timeLeft === 0) onScore(score, 'higher');
  }, [running, score, timeLeft, onScore]);

  const pick = (b: {id: number; red: boolean; picked: boolean}) => {
    if (!running || b.picked) return;
    if (b.red) {
      playSound('coin', muted);
      const nextScore = score + 1;
      setScore(nextScore);
      setBeans((prev) => {
        const upd = prev.map((it) => (it.id === b.id ? {...it, picked: true} : it));
        const redsLeft = upd.some((it) => it.red && !it.picked);
        return redsLeft ? upd : genBowl();
      });
    } else {
      playSound('bonk', muted);
      setTimeLeft((t) => Math.max(0, t - 2));
    }
  };

  return (
    <Shell
      headerLeft={<span>Đã nhặt: <strong className="text-[#DC2626]">{score}</strong> hạt đỏ</span>}
      headerRight={<span>Còn lại: <strong>{timeLeft}s</strong></span>}
    >
      <div className="relative h-[320px] rounded-full max-w-[380px] mx-auto bg-[#F1E8D8] border-8 border-[#C4A47C] shadow-inner overflow-hidden">
        {!running ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#FAF7F2]/80">
            <div className="text-lg font-bold">{timeLeft === 0 ? `Hết giờ! Bạn nhặt được ${score} hạt đỏ` : 'Chọn nhanh hạt ĐẬU ĐỎ'}</div>
            <div className="text-xs text-[#6E6A63]">Nhầm hạt xanh bị trừ 2 giây!</div>
            <Btn onClick={start}>{timeLeft === 0 ? 'Chơi lại' : 'Bắt đầu 30s'}</Btn>
          </div>
        ) : (
          beans.map((b) =>
            b.picked ? null : (
              <button
                key={b.id}
                onClick={() => pick(b)}
                style={{left: `${b.x}%`, top: `${b.y}%`}}
                className={`absolute -translate-x-1/2 -translate-y-1/2 w-10 h-7 rounded-full shadow-md transition active:scale-75 cursor-pointer border ${
                  b.red
                    ? 'bg-[#B91C1C] border-[#7F1D1D] hover:brightness-110'
                    : 'bg-[#16A34A] border-[#14532D] hover:brightness-110'
                }`}
                aria-label={b.red ? 'Hạt đậu đỏ' : 'Hạt đậu xanh'}
              />
            ),
          )
        )}
      </div>
    </Shell>
  );
};

// -------------------- 10. Trà Sữa Tiến Hóa (2048) --------------------
const BOBA_LEVELS: Record<number, {name: string; bg: string; fg: string}> = {
  0: {name: '', bg: '#EFEAE0', fg: '#141414'},
  2: {name: 'Đá viên', bg: '#E0F2FE', fg: '#0C4A6E'},
  4: {name: 'Lá trà', bg: '#DCFCE7', fg: '#14532D'},
  8: {name: 'Sữa tươi', bg: '#FEF9C3', fg: '#713F12'},
  16: {name: 'Trân châu', bg: '#E7E5E4', fg: '#1C1917'},
  32: {name: 'Pudding', bg: '#FFEDD5', fg: '#7C2D12'},
  64: {name: 'Kem cheese', bg: '#FCE7F3', fg: '#831843'},
  128: {name: 'Hồng trà', bg: '#FECACA', fg: '#7F1D1D'},
  256: {name: 'Matcha', bg: '#BBF7D0', fg: '#14532D'},
  512: {name: 'Ô long', bg: '#FED7AA', fg: '#7C2D12'},
  1024: {name: 'Full top', bg: '#DDD6FE', fg: '#4C1D95'},
  2048: {name: 'Hoàng Kim', bg: '#F59E0B', fg: '#FFFFFF'},
};

const MilkTea2048: React.FC<MiniGameProps> = ({muted, onScore, onPlayStart}) => {
  const spawn = (grid: number[]) => {
    const empties = grid.map((v, i) => (v === 0 ? i : -1)).filter((i) => i >= 0);
    if (!empties.length) return grid;
    const next = [...grid];
    next[empties[Math.floor(Math.random() * empties.length)]] = Math.random() < 0.85 ? 2 : 4;
    return next;
  };
  const initGrid = () => spawn(spawn(Array(16).fill(0)));
  const [grid, setGrid] = useState<number[]>(initGrid);
  const [score, setScore] = useState(0);

  const slideRow = (row: number[]) => {
    const arr = row.filter((v) => v !== 0);
    let gained = 0;
    for (let i = 0; i < arr.length - 1; i++) {
      if (arr[i] === arr[i + 1]) {
        arr[i] *= 2;
        gained += arr[i];
        arr.splice(i + 1, 1);
      }
    }
    while (arr.length < 4) arr.push(0);
    return {arr, gained};
  };

  const move = useCallback(
    (dir: 'L' | 'R' | 'U' | 'D') => {
      onPlayStart();
      let changed = false;
      let totalGain = 0;
      const next = [...grid];
      for (let i = 0; i < 4; i++) {
        const idxs =
          dir === 'L' ? [i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 3]
            : dir === 'R' ? [i * 4 + 3, i * 4 + 2, i * 4 + 1, i * 4]
              : dir === 'U' ? [i, i + 4, i + 8, i + 12]
                : [i + 12, i + 8, i + 4, i];
        const orig = idxs.map((k) => grid[k]);
        const {arr, gained} = slideRow(orig);
        totalGain += gained;
        idxs.forEach((k, p) => {
          if (next[k] !== arr[p]) changed = true;
          next[k] = arr[p];
        });
      }
      if (!changed) return;
      const after = spawn(next);
      setGrid(after);
      const ns = score + totalGain;
      setScore(ns);
      if (totalGain > 0) {
        playSound('coin', muted);
        onScore(ns, 'higher');
      } else {
        playSound('click', muted);
      }
    },
    [grid, muted, onPlayStart, onScore, score],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const m: Record<string, 'L' | 'R' | 'U' | 'D'> = {
        ArrowLeft: 'L', a: 'L', ArrowRight: 'R', d: 'R', ArrowUp: 'U', w: 'U', ArrowDown: 'D', s: 'D',
      };
      if (m[e.key]) {
        e.preventDefault();
        move(m[e.key]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [move]);

  return (
    <Shell
      headerLeft={<span>Điểm: <strong className="text-[#B45309]">{score}</strong></span>}
      headerRight={<Btn variant="secondary" className="px-3 py-1 text-xs" onClick={() => {setGrid(initGrid()); setScore(0);}}>Chơi lại</Btn>}
    >
      <div className="grid grid-cols-4 gap-2 max-w-[360px] mx-auto bg-[#D8D0C0] p-2.5 rounded-2xl">
        {grid.map((v, idx) => {
          const info = BOBA_LEVELS[v] ?? {name: `${v}`, bg: '#141414', fg: '#FFF'};
          return (
            <div
              key={idx}
              style={{backgroundColor: info.bg, color: info.fg}}
              className="aspect-square rounded-xl flex flex-col items-center justify-center p-1 transition-all"
            >
              {v > 0 && (
                <>
                  <span className="text-base font-bold leading-none">{v}</span>
                  <span className="text-[10px] font-medium mt-1 text-center leading-tight">{info.name}</span>
                </>
              )}
            </div>
          );
        })}
      </div>
      <div className="flex justify-center gap-2 mt-4">
        <Btn variant="secondary" onClick={() => move('L')}>←</Btn>
        <Btn variant="secondary" onClick={() => move('U')}>↑</Btn>
        <Btn variant="secondary" onClick={() => move('D')}>↓</Btn>
        <Btn variant="secondary" onClick={() => move('R')}>→</Btn>
      </div>
    </Shell>
  );
};

// -------------------- 12. Kéo Co Đại Chiến --------------------
const TugOfWarGame: React.FC<MiniGameProps> = ({muted, onScore, onPlayStart}) => {
  const [pos, setPos] = useState(50);
  const [running, setRunning] = useState(false);
  const [wins, setWins] = useState(0);
  const [result, setResult] = useState('');

  const start = () => {
    onPlayStart();
    setPos(50);
    setResult('');
    setRunning(true);
  };

  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => {
      setPos((p) => {
        const next = p + 1.15;
        if (next >= 96) {
          setRunning(false);
          setResult('Bạn thua rồi! AI kéo khỏe quá.');
          playSound('error', muted);
          return 96;
        }
        return next;
      });
    }, 80);
    return () => clearInterval(t);
  }, [running, muted]);

  const pull = useCallback(() => {
    if (!running) return;
    playSound('click', muted);
    setPos((p) => {
      const next = p - 3.6;
      if (next <= 4) {
        setRunning(false);
        setWins((w) => {
          const nw = w + 1;
          onScore(nw, 'higher');
          return nw;
        });
        setResult('Thắng rồi! Cờ đỏ về phe bạn!');
        playSound('win', muted);
        return 4;
      }
      return next;
    });
  }, [running, muted, onScore]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        if (running) pull();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pull, running]);

  return (
    <Shell headerLeft={<span>Thắng: <strong>{wins}</strong></span>} headerRight={<span>Nhấn Space hoặc chạm Kéo</span>}>
      <div className="relative h-28 bg-[#EFEAE0] rounded-2xl border border-[#D8D2C5] flex items-center px-4 overflow-hidden mb-5">
        <div className="absolute left-1/2 top-0 bottom-0 w-0.5 bg-[#9A958C]" />
        <div className="w-full h-3 bg-[#A67C52] rounded-full relative">
          <div
            style={{left: `${pos}%`}}
            className="absolute -top-6 -translate-x-1/2 transition-all duration-75"
          >
            <div className="w-1 h-12 bg-[#141414] mx-auto" />
            <div className="w-6 h-4 bg-[#E04626] -mt-12 ml-1 rounded-sm" />
          </div>
        </div>
        <div className="absolute left-3 bottom-2 text-xs font-bold text-[#15803D]">BẠN ←</div>
        <div className="absolute right-3 bottom-2 text-xs font-bold text-[#DC2626]">→ AI</div>
      </div>
      {result && <p className="text-center font-semibold text-sm mb-3">{result}</p>}
      <div className="flex justify-center">
        {!running ? (
          <Btn onClick={start}>{result ? 'Đấu lại' : 'Bắt đầu kéo co'}</Btn>
        ) : (
          <Btn variant="danger" onClick={pull} className="px-10 py-4 text-lg">KÉO! (SPACE)</Btn>
        )}
      </div>
    </Shell>
  );
};

// -------------------- 13. Đàn Vịt Nối Đuôi --------------------
const DucklingPondGame: React.FC<MiniGameProps> = ({muted, onScore, onPlayStart}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [count, setCount] = useState(0);
  const stateRef = useRef({
    px: 280, py: 180, tx: 280, ty: 180,
    trail: [] as {x: number; y: number}[],
    followers: 0,
    wild: [{x: 120, y: 120}, {x: 440, y: 240}, {x: 200, y: 280}],
    started: false,
  });

  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    let raf = 0;
    const loop = () => {
      const s = stateRef.current;
      s.px += (s.tx - s.px) * 0.08;
      s.py += (s.ty - s.py) * 0.08;
      s.trail.unshift({x: s.px, y: s.py});
      if (s.trail.length > (s.followers + 1) * 14) s.trail.length = (s.followers + 1) * 14;

      s.wild.forEach((w) => {
        if (Math.hypot(s.px - w.x, s.py - w.y) < 26) {
          s.followers += 1;
          setCount(s.followers);
          onScore(s.followers, 'higher');
          playSound('coin', muted);
          w.x = 40 + Math.random() * 480;
          w.y = 40 + Math.random() * 280;
        }
      });

      ctx.fillStyle = '#CFE9F2';
      ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.arc(100 + i * 130, 80 + (i % 2) * 180, 26, 0, Math.PI * 2);
        ctx.stroke();
      }
      // Wild ducklings
      s.wild.forEach((w) => {
        ctx.fillStyle = '#FACC15';
        ctx.beginPath(); ctx.arc(w.x, w.y, 10, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#EA580C';
        ctx.beginPath(); ctx.arc(w.x + 8, w.y, 4, 0, Math.PI * 2); ctx.fill();
      });
      // Trailing followers
      for (let i = 1; i <= s.followers; i++) {
        const pt = s.trail[Math.min(i * 12, s.trail.length - 1)];
        if (!pt) continue;
        ctx.fillStyle = '#FDE047';
        ctx.beginPath(); ctx.arc(pt.x, pt.y, 9, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#CA8A04'; ctx.lineWidth = 1.5; ctx.stroke();
      }
      // Leader duck
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath(); ctx.arc(s.px, s.py, 15, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#94A3B8'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#F97316';
      ctx.beginPath(); ctx.arc(s.px + 12, s.py, 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#141414';
      ctx.beginPath(); ctx.arc(s.px + 5, s.py - 5, 2.5, 0, Math.PI * 2); ctx.fill();

      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [muted, onScore]);

  const move = (clientX: number, clientY: number) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    if (!stateRef.current.started) {
      stateRef.current.started = true;
      onPlayStart();
    }
    stateRef.current.tx = ((clientX - rect.left) / rect.width) * 560;
    stateRef.current.ty = ((clientY - rect.top) / rect.height) * 360;
  };

  return (
    <Shell headerLeft={<span>Đàn vịt con: <strong className="text-[#CA8A04]">{count}</strong></span>} headerRight={<span>Di chuột hoặc chạm để bơi</span>}>
      <canvas
        ref={canvasRef}
        width={560}
        height={360}
        onPointerMove={(e) => move(e.clientX, e.clientY)}
        onPointerDown={(e) => move(e.clientX, e.clientY)}
        className="w-full rounded-xl border border-[#B5D6E3] cursor-pointer touch-none"
      />
    </Shell>
  );
};

// -------------------- 14. Bong Bóng Nước Lung Linh --------------------
const WaterBubbleGame: React.FC<MiniGameProps> = ({muted, onScore, onPlayStart}) => {
  const cvRef = useRef<HTMLCanvasElement>(null);
  const [popped, setPopped] = useState(0);
  const dataRef = useRef({
    bubbles: [] as {x: number; y: number; r: number; vx: number; vy: number; hue: number}[],
    ripples: [] as {x: number; y: number; r: number; a: number; hue: number}[],
    started: false,
  });

  useEffect(() => {
    const cv = cvRef.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    let raf = 0;
    const loop = () => {
      const d = dataRef.current;
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(0, 0, cv.width, cv.height);
      d.bubbles.forEach((b) => {
        b.x += b.vx; b.y += b.vy;
        if (b.x < b.r || b.x > cv.width - b.r) b.vx *= -1;
        if (b.y < b.r || b.y > cv.height - b.r) b.vy *= -1;
        const g = ctx.createRadialGradient(b.x - b.r * 0.3, b.y - b.r * 0.3, 2, b.x, b.y, b.r);
        g.addColorStop(0, `hsla(${b.hue},90%,88%,0.9)`);
        g.addColorStop(1, `hsla(${b.hue},85%,55%,0.35)`);
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill();
      });
      d.ripples = d.ripples.filter((rp) => {
        rp.r += 2.6; rp.a -= 0.03;
        if (rp.a <= 0) return false;
        ctx.strokeStyle = `hsla(${rp.hue},90%,75%,${rp.a})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2); ctx.stroke();
        return true;
      });
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const tap = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 560;
    const y = ((e.clientY - rect.top) / rect.height) * 340;
    const d = dataRef.current;
    if (!d.started) { d.started = true; onPlayStart(); }
    const hitIdx = d.bubbles.findIndex((b) => Math.hypot(b.x - x, b.y - y) <= b.r + 8);
    if (hitIdx >= 0) {
      const b = d.bubbles.splice(hitIdx, 1)[0];
      d.ripples.push({x: b.x, y: b.y, r: b.r, a: 1, hue: b.hue});
      playWindChime(muted);
      setPopped((p) => {
        const np = p + 1;
        onScore(np, 'higher');
        return np;
      });
    } else {
      const hue = Math.random() * 360;
      d.bubbles.push({x, y, r: 16 + Math.random() * 18, vx: (Math.random() - 0.5) * 2.2, vy: (Math.random() - 0.5) * 2.2, hue});
      d.ripples.push({x, y, r: 8, a: 0.7, hue});
      playSquish(muted);
    }
  };

  return (
    <Shell headerLeft={<span>Đã nổ: <strong className="text-[#0EA5E9]">{popped}</strong> bóng</span>} headerRight={<span>Chạm chỗ trống tạo bóng, chạm bóng để nổ</span>}>
      <canvas ref={cvRef} width={560} height={340} onPointerDown={tap} className="w-full rounded-xl cursor-pointer touch-none" />
    </Shell>
  );
};

// -------------------- 15. Lau Kính Khám Phá --------------------
const FOG_QUOTES = [
  'Hôm nay bạn đã rất giỏi rồi!',
  'Uống ngụm nước đi nào, đừng quên nha!',
  'Mọi deadline rồi cũng sẽ qua… chắc vậy!',
  'Cười lên chút cho đời bớt vô tri!',
  'Chúc bạn chiều nay trúng trà sữa miễn phí!',
];

const WipeGlassGame: React.FC<MiniGameProps> = ({muted, onScore, onPlayStart}) => {
  const cvRef = useRef<HTMLCanvasElement>(null);
  const [idx, setIdx] = useState(0);
  const [pct, setPct] = useState(0);
  const [cleared, setCleared] = useState(0);
  const wiping = useRef(false);

  const paintFog = useCallback(() => {
    const cv = cvRef.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(0, 0, cv.width, cv.height);
    for (let i = 0; i < 60; i++) {
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.beginPath();
      ctx.arc(Math.random() * cv.width, Math.random() * cv.height, 20 + Math.random() * 40, 0, Math.PI * 2);
      ctx.fill();
    }
    setPct(0);
  }, []);

  useEffect(() => { paintFog(); }, [idx, paintFog]);

  const wipe = (clientX: number, clientY: number) => {
    const cv = cvRef.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    const rect = cv.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * cv.width;
    const y = ((clientY - rect.top) / rect.height) * cv.height;
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath(); ctx.arc(x, y, 32, 0, Math.PI * 2); ctx.fill();
    const data = ctx.getImageData(0, 0, cv.width, cv.height).data;
    let empty = 0;
    for (let i = 3; i < data.length; i += 64) if (data[i] < 40) empty++;
    const p = Math.min(100, Math.round((empty / (data.length / 64)) * 100));
    setPct(p);
    if (p >= 82) {
      playReveal(muted, 'rare');
      setCleared((c) => {
        const nc = c + 1;
        onScore(nc, 'higher');
        return nc;
      });
      setIdx((i) => (i + 1) % FOG_QUOTES.length);
    }
  };

  return (
    <Shell headerLeft={<span>Đã lau: <strong>{cleared}</strong> tấm · Sạch <strong>{pct}%</strong></span>} headerRight={<Btn variant="secondary" className="px-3 py-1 text-xs" onClick={paintFog}>Phủ sương lại</Btn>}>
      <div className="relative h-[300px] rounded-2xl overflow-hidden border border-[#CBD5E1] bg-gradient-to-br from-[#FEF3C7] via-[#FDE68A] to-[#FBCFE8] flex items-center justify-center p-6 text-center">
        <div className="text-2xl sm:text-3xl font-bold text-[#141414]">{FOG_QUOTES[idx]}</div>
        <canvas
          ref={cvRef}
          width={560}
          height={300}
          onPointerDown={(e) => { onPlayStart(); wiping.current = true; wipe(e.clientX, e.clientY); }}
          onPointerMove={(e) => { if (wiping.current) wipe(e.clientX, e.clientY); }}
          onPointerUp={() => { wiping.current = false; }}
          onPointerLeave={() => { wiping.current = false; }}
          className="absolute inset-0 w-full h-full cursor-pointer touch-none"
        />
      </div>
    </Shell>
  );
};

// -------------------- 16. Xếp Gạch Siêu Tốc (8x8 Block Blast) --------------------
const SHAPES: number[][][] = [
  [[0, 0]],
  [[0, 0], [0, 1]],
  [[0, 0], [1, 0]],
  [[0, 0], [0, 1], [0, 2]],
  [[0, 0], [1, 0], [2, 0]],
  [[0, 0], [0, 1], [1, 0], [1, 1]],
  [[0, 0], [1, 0], [1, 1]],
  [[0, 0], [0, 1], [0, 2], [1, 1]],
];
const SHAPE_COLORS = ['#6366F1', '#EC4899', '#F59E0B', '#10B981', '#0EA5E9', '#EF4444'];

const BlockBlastGame: React.FC<MiniGameProps> = ({muted, onScore, onPlayStart}) => {
  const newHand = () =>
    Array.from({length: 3}, () => ({
      cells: SHAPES[Math.floor(Math.random() * SHAPES.length)],
      color: SHAPE_COLORS[Math.floor(Math.random() * SHAPE_COLORS.length)],
      used: false,
    }));
  const [board, setBoard] = useState<(string | null)[]>(Array(64).fill(null));
  const [hand, setHand] = useState(newHand);
  const [sel, setSel] = useState<number>(0);
  const [score, setScore] = useState(0);

  const canPlace = (r: number, c: number, cells: number[][]) =>
    cells.every(([dr, dc]) => {
      const nr = r + dr; const nc = c + dc;
      return nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && !board[nr * 8 + nc];
    });

  const place = (r: number, c: number) => {
    const piece = hand[sel];
    if (!piece || piece.used || !canPlace(r, c, piece.cells)) return;
    onPlayStart();
    const next = [...board];
    piece.cells.forEach(([dr, dc]) => { next[(r + dr) * 8 + (c + dc)] = piece.color; });
    let clearedLines = 0;
    const rowsToClear: number[] = [];
    const colsToClear: number[] = [];
    for (let i = 0; i < 8; i++) {
      if (Array.from({length: 8}, (_, j) => next[i * 8 + j]).every(Boolean)) rowsToClear.push(i);
      if (Array.from({length: 8}, (_, j) => next[j * 8 + i]).every(Boolean)) colsToClear.push(i);
    }
    rowsToClear.forEach((ri) => { for (let j = 0; j < 8; j++) next[ri * 8 + j] = null; clearedLines++; });
    colsToClear.forEach((ci) => { for (let j = 0; j < 8; j++) next[j * 8 + ci] = null; clearedLines++; });
    setBoard(next);
    const ns = score + piece.cells.length + clearedLines * 10;
    setScore(ns);
    onScore(ns, 'higher');
    playSound(clearedLines > 0 ? 'win' : 'click', muted);

    const nh = hand.map((h, i) => (i === sel ? {...h, used: true} : h));
    if (nh.every((h) => h.used)) {
      setHand(newHand()); setSel(0);
    } else {
      setHand(nh);
      setSel(nh.findIndex((h) => !h.used));
    }
  };

  return (
    <Shell
      headerLeft={<span>Điểm: <strong className="text-[#6366F1]">{score}</strong></span>}
      headerRight={<Btn variant="secondary" className="px-3 py-1 text-xs" onClick={() => {setBoard(Array(64).fill(null)); setHand(newHand()); setSel(0); setScore(0);}}>Bảng mới</Btn>}
    >
      <div className="grid grid-cols-8 gap-1 max-w-[340px] mx-auto bg-[#E5E0D5] p-2 rounded-2xl mb-4">
        {board.map((col, idx) => (
          <button
            key={idx}
            onClick={() => place(Math.floor(idx / 8), idx % 8)}
            style={{backgroundColor: col ?? '#FAF7F2'}}
            className="aspect-square rounded-md border border-[#D8D2C5]/60 hover:brightness-95 cursor-pointer"
          />
        ))}
      </div>
      <div className="flex justify-center gap-3 flex-wrap">
        {hand.map((h, idx) => (
          <button
            key={idx}
            disabled={h.used}
            onClick={() => setSel(idx)}
            className={`p-3 rounded-xl border-2 transition cursor-pointer ${
              h.used ? 'opacity-25 border-transparent' : sel === idx ? 'border-[#141414] bg-white' : 'border-[#E5E0D5] bg-white/70'
            }`}
          >
            <div className="grid grid-cols-3 gap-1 w-14 h-14">
              {Array.from({length: 9}, (_, k) => {
                const kr = Math.floor(k / 3); const kc = k % 3;
                const on = h.cells.some(([dr, dc]) => dr === kr && dc === kc);
                return <div key={k} style={{backgroundColor: on ? h.color : 'transparent'}} className="rounded-sm" />;
              })}
            </div>
          </button>
        ))}
      </div>
    </Shell>
  );
};

// -------------------- 18. Thử Thách Stroop --------------------
const STROOP_COLORS = [
  {name: 'ĐỎ', hex: '#DC2626'},
  {name: 'XANH LÁ', hex: '#16A34A'},
  {name: 'XANH DƯƠNG', hex: '#2563EB'},
  {name: 'VÀNG', hex: '#D97706'},
];

const StroopGame: React.FC<MiniGameProps> = ({muted, onScore, onPlayStart}) => {
  const roll = () => ({
    word: STROOP_COLORS[Math.floor(Math.random() * 4)].name,
    ink: STROOP_COLORS[Math.floor(Math.random() * 4)],
  });
  const [running, setRunning] = useState(false);
  const [timeLeft, setTimeLeft] = useState(45);
  const [score, setScore] = useState(0);
  const [pair, setPair] = useState(roll);

  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => {
      setTimeLeft((p) => {
        if (p <= 1) { setRunning(false); playSound('win', muted); return 0; }
        return p - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [running, muted]);

  useEffect(() => {
    if (!running && timeLeft === 0 && score > 0) onScore(score, 'higher');
  }, [running, timeLeft, score, onScore]);

  const answer = (hex: string) => {
    if (!running) return;
    if (hex === pair.ink.hex) {
      playSound('coin', muted); setScore((s) => s + 1);
    } else {
      playSound('bonk', muted); setScore((s) => Math.max(0, s - 1));
    }
    setPair(roll());
  };

  return (
    <Shell headerLeft={<span>Điểm: <strong>{score}</strong></span>} headerRight={<span>Còn lại: <strong>{timeLeft}s</strong></span>}>
      <div className="text-center py-8">
        {!running ? (
          <div className="space-y-3">
            <div className="text-lg font-bold">{timeLeft === 0 ? `Kết thúc! Bạn đạt ${score} điểm` : 'Chọn theo MÀU MỰC của chữ, không đọc nghĩa!'}</div>
            <Btn onClick={() => { onPlayStart(); setScore(0); setTimeLeft(45); setPair(roll()); setRunning(true); }}>
              {timeLeft === 0 ? 'Chơi lại' : 'Bắt đầu 45s'}
            </Btn>
          </div>
        ) : (
          <>
            <div className="text-5xl font-black tracking-wide mb-8" style={{color: pair.ink.hex}}>{pair.word}</div>
            <div className="grid grid-cols-2 gap-3 max-w-sm mx-auto">
              {STROOP_COLORS.map((c) => (
                <button
                  key={c.hex}
                  onClick={() => answer(c.hex)}
                  style={{backgroundColor: c.hex}}
                  className="py-3 rounded-xl text-white font-bold shadow hover:brightness-110 active:scale-95 transition cursor-pointer"
                >
                  {c.name}
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </Shell>
  );
};

// -------------------- 19. Lật Thẻ Tìm Cặp --------------------
const MEME_PAIRS = [
  {k: 'tra', t: 'Trà sữa'},
  {k: 'dep', t: 'Tổ ong'},
  {k: 'banh', t: 'Bánh mì'},
  {k: 'meo', t: 'Hoàng thượng'},
  {k: 'vit', t: 'Vịt vô tri'},
  {k: 'dead', t: 'Deadline'},
  {k: 'pho', t: 'Phở bò'},
  {k: 'lixi', t: 'Lì xì'},
];

const MemeVectorIcon: React.FC<{kind: string; size?: number}> = ({kind, size = 34}) => {
  switch (kind) {
    case 'tra':
      return (
        <svg width={size} height={size} viewBox="0 0 36 36" aria-hidden="true">
          <path d="M10 11h16l-2 21H12L10 11z" fill="#D99B52" stroke="#141414" strokeWidth="2" />
          <path d="M8 11h20v3H8z" fill="#F8FAFC" stroke="#141414" strokeWidth="2" />
          <path d="M21 3l3 1v7h-3z" fill="#141414" />
          <circle cx="15" cy="27" r="2" fill="#1C1917" />
          <circle cx="20" cy="26" r="2" fill="#1C1917" />
          <circle cx="17" cy="23" r="2" fill="#1C1917" />
        </svg>
      );
    case 'dep':
      return (
        <svg width={size} height={size} viewBox="0 0 36 36" aria-hidden="true">
          <rect x="9" y="5" width="18" height="26" rx="9" fill="#FACC15" stroke="#141414" strokeWidth="2" />
          <path d="M10 14h16v6H10z" fill="#FEF08A" stroke="#141414" strokeWidth="1.8" />
          <circle cx="15" cy="10" r="1.5" fill="#141414" />
          <circle cx="21" cy="10" r="1.5" fill="#141414" />
          <circle cx="15" cy="25" r="1.5" fill="#141414" />
          <circle cx="21" cy="25" r="1.5" fill="#141414" />
        </svg>
      );
    case 'banh':
      return (
        <svg width={size} height={size} viewBox="0 0 36 36" aria-hidden="true">
          <ellipse cx="18" cy="18" rx="14" ry="8" fill="#D97706" stroke="#141414" strokeWidth="2" />
          <path d="M11 14l4 8M17 13l4 10M23 14l3 7" stroke="#FEF3C7" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'meo':
      return (
        <svg width={size} height={size} viewBox="0 0 36 36" aria-hidden="true">
          <path d="M9 14L10 6l6 5h4l6-5 1 8a10 10 0 1 1-18 0z" fill="#F59E0B" stroke="#141414" strokeWidth="2" />
          <circle cx="14" cy="18" r="1.6" fill="#141414" />
          <circle cx="22" cy="18" r="1.6" fill="#141414" />
          <polygon points="18,20 16,22 20,22" fill="#EC4899" />
        </svg>
      );
    case 'vit':
      return (
        <svg width={size} height={size} viewBox="0 0 36 36" aria-hidden="true">
          <circle cx="17" cy="18" r="10" fill="#FACC15" stroke="#141414" strokeWidth="2" />
          <ellipse cx="26" cy="19" rx="6" ry="3.2" fill="#F97316" stroke="#141414" strokeWidth="2" />
          <circle cx="19" cy="15" r="1.8" fill="#141414" />
        </svg>
      );
    case 'dead':
      return (
        <svg width={size} height={size} viewBox="0 0 36 36" aria-hidden="true">
          <path d="M18 4c3 6 9 8 9 16a9 9 0 1 1-18 0c0-5 3-8 5-11 0 3 2 4 4 4-1-4 0-7 0-9z" fill="#EF4444" stroke="#141414" strokeWidth="2" />
          <path d="M18 16c2 3 4 4 4 7a4 4 0 1 1-8 0c0-3 2-5 4-7z" fill="#FDE047" />
        </svg>
      );
    case 'pho':
      return (
        <svg width={size} height={size} viewBox="0 0 36 36" aria-hidden="true">
          <path d="M6 17h24a12 12 0 0 1-24 0z" fill="#FFFFFF" stroke="#141414" strokeWidth="2" />
          <path d="M11 17c2-4 12-4 14 0" fill="#FDE68A" stroke="#B45309" strokeWidth="1.8" />
          <path d="M22 7l8 8M25 6l7 7" stroke="#78350F" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    default:
      return (
        <svg width={size} height={size} viewBox="0 0 36 36" aria-hidden="true">
          <rect x="9" y="6" width="18" height="24" rx="3" fill="#DC2626" stroke="#141414" strokeWidth="2" />
          <path d="M9 13l9 4 9-4" fill="none" stroke="#FACC15" strokeWidth="2" />
          <circle cx="18" cy="17" r="3" fill="#FACC15" />
        </svg>
      );
  }
};

const MemoryPairsGame: React.FC<MiniGameProps> = ({muted, onScore, onPlayStart}) => {
  const build = () => [...MEME_PAIRS, ...MEME_PAIRS].sort(() => Math.random() - 0.5).map((m, i) => ({...m, id: i}));
  const [cards, setCards] = useState(build);
  const [open, setOpen] = useState<number[]>([]);
  const [matched, setMatched] = useState<string[]>([]);
  const [turns, setTurns] = useState(0);

  const flip = (idx: number) => {
    if (open.length === 2 || open.includes(idx) || matched.includes(cards[idx].k)) return;
    if (turns === 0 && open.length === 0) onPlayStart();
    playSound('click', muted);
    const next = [...open, idx];
    setOpen(next);
    if (next.length === 2) {
      const nt = turns + 1;
      setTurns(nt);
      if (cards[next[0]].k === cards[next[1]].k) {
        const nm = [...matched, cards[next[0]].k];
        setMatched(nm);
        setOpen([]);
        playSound('coin', muted);
        if (nm.length === MEME_PAIRS.length) {
          playSound('win', muted);
          onScore(nt, 'lower');
        }
      } else {
        setTimeout(() => setOpen([]), 600);
      }
    }
  };

  return (
    <Shell
      headerLeft={<span>Lượt lật: <strong>{turns}</strong> · Đã ghép: <strong>{matched.length}/8</strong></span>}
      headerRight={<Btn variant="secondary" className="px-3 py-1 text-xs" onClick={() => {setCards(build()); setOpen([]); setMatched([]); setTurns(0);}}>Trộn lại</Btn>}
    >
      <div className="grid grid-cols-4 gap-2.5 max-w-[380px] mx-auto">
        {cards.map((c, idx) => {
          const shown = open.includes(idx) || matched.includes(c.k);
          return (
            <button
              key={c.id}
              onClick={() => flip(idx)}
              className={`aspect-square rounded-xl border-2 flex flex-col items-center justify-center transition cursor-pointer ${
                shown ? 'bg-white border-[#141414]' : 'bg-[#E5E0D5] border-[#D0C9BA] hover:bg-[#DBD4C5]'
              }`}
            >
              {shown ? (
                <>
                  <MemeVectorIcon kind={c.k} size={32} />
                  <span className="text-[10px] font-medium mt-0.5">{c.t}</span>
                </>
              ) : (
                <span className="text-lg font-bold text-[#8A857C]">?</span>
              )}
            </button>
          );
        })}
      </div>
      {matched.length === MEME_PAIRS.length && (
        <p className="text-center text-sm font-bold text-[#16A34A] mt-4">Hoàn thành cả 8 cặp trong {turns} lượt!</p>
      )}
    </Shell>
  );
};

// -------------------- 20. Cắt Cỏ ASMR --------------------
const LawnMowerGame: React.FC<MiniGameProps> = ({muted, onScore, onPlayStart}) => {
  const cvRef = useRef<HTMLCanvasElement>(null);
  const [pct, setPct] = useState(0);
  const [found, setFound] = useState<string[]>([]);
  const items = useMemo(() => [
    {k: 'dep', x: 110, y: 90, name: 'Dép mất tích'},
    {k: 'lixi', x: 420, y: 120, name: 'Bao lì xì'},
    {k: 'vit', x: 260, y: 240, name: 'Vịt đồ chơi'},
    {k: 'tra', x: 460, y: 250, name: 'Ly trà sữa'},
  ], []);
  const mowedRef = useRef<Set<string>>(new Set());

  const paintGrass = useCallback(() => {
    const cv = cvRef.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#15803D';
    ctx.fillRect(0, 0, cv.width, cv.height);
    for (let i = 0; i < 450; i++) {
      ctx.fillStyle = i % 2 ? '#22C55E' : '#166534';
      ctx.fillRect(Math.random() * cv.width, Math.random() * cv.height, 4, 10);
    }
    mowedRef.current.clear();
    setPct(0); setFound([]);
  }, []);

  useEffect(() => { paintGrass(); }, [paintGrass]);

  const cut = (clientX: number, clientY: number) => {
    const cv = cvRef.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    const rect = cv.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * cv.width;
    const y = ((clientY - rect.top) / rect.height) * cv.height;
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath(); ctx.arc(x, y, 28, 0, Math.PI * 2); ctx.fill();
    items.forEach((it) => {
      if (Math.hypot(x - it.x, y - it.y) < 34 && !found.includes(it.name)) {
        setFound((f) => [...f, it.name]);
        playSound('coin', muted);
      }
    });
    const d = ctx.getImageData(0, 0, cv.width, cv.height).data;
    let empty = 0;
    for (let i = 3; i < d.length; i += 64) if (d[i] < 40) empty++;
    const p = Math.min(100, Math.round((empty / (d.length / 64)) * 100));
    setPct(p);
    onScore(p, 'higher');
  };

  return (
    <Shell headerLeft={<span>Đã cắt: <strong className="text-[#16A34A]">{pct}%</strong> · Nhặt: {found.length}/4</span>} headerRight={<Btn variant="secondary" className="px-3 py-1 text-xs" onClick={paintGrass}>Mọc cỏ lại</Btn>}>
      <div className="relative h-[300px] rounded-2xl overflow-hidden border border-[#86EFAC] bg-[#D9C6A5]">
        {items.map((it) => (
          <div key={it.name} style={{left: `${(it.x / 560) * 100}%`, top: `${(it.y / 300) * 100}%`}} className="absolute -translate-x-1/2 -translate-y-1/2">
            <MemeVectorIcon kind={it.k} size={36} />
          </div>
        ))}
        <canvas
          ref={cvRef}
          width={560}
          height={300}
          onPointerDown={(e) => { onPlayStart(); cut(e.clientX, e.clientY); }}
          onPointerMove={(e) => { if (e.buttons) cut(e.clientX, e.clientY); }}
          className="absolute inset-0 w-full h-full cursor-pointer touch-none"
        />
      </div>
    </Shell>
  );
};

// -------------------- 21. Mật Khẩu Hack Não (10 quy tắc) --------------------
const PW_RULES: {label: string; check: (s: string) => boolean}[] = [
  {label: '1. Dài ít nhất 8 ký tự', check: (s) => s.length >= 8},
  {label: '2. Có ít nhất 1 chữ số (0–9)', check: (s) => /\d/.test(s)},
  {label: '3. Có ít nhất 1 chữ IN HOA', check: (s) => /[A-Z]/.test(s)},
  {label: '4. Có ít nhất 1 ký tự đặc biệt (!@#$%...)', check: (s) => /[^a-zA-Z0-9\s]/.test(s)},
  {label: '5. Tổng các chữ số cộng lại bằng đúng 15', check: (s) => (s.match(/\d/g) ?? []).reduce((a, b) => a + Number(b), 0) === 15},
  {label: '6. Chứa tên 1 món ăn sáng (pho / banhmi / xoi / bun)', check: (s) => /pho|banhmi|xoi|bun/i.test(s)},
  {label: '7. Chứa từ khóa "deptrai" hoặc "dethuong" hoặc "toong"', check: (s) => /deptrai|dethuong|toong/i.test(s)},
  {label: '8. Có nhắc tới nỗi sợ "deadline"', check: (s) => /deadline/i.test(s)},
  {label: '9. Chứa năm hiện tại hoặc 2026', check: (s) => /202\d/.test(s)},
  {label: '10. Không chứa khoảng trắng và dài tối thiểu 24 ký tự', check: (s) => !/\s/.test(s) && s.length >= 24},
];

const PasswordHackGame: React.FC<MiniGameProps> = ({muted, onScore, onPlayStart}) => {
  const [pw, setPw] = useState('');
  const passed = PW_RULES.filter((r) => r.check(pw)).length;

  useEffect(() => {
    if (pw.length > 0) onPlayStart();
    if (passed > 0) onScore(passed, 'higher');
    if (passed === 10) playSound('win', muted);
  }, [passed, pw, muted, onPlayStart, onScore]);

  return (
    <Shell headerLeft={<span>Đã vượt: <strong className="text-[#16A34A]">{passed}/10</strong> quy tắc</span>}>
      <input
        value={pw}
        onChange={(e) => setPw(e.target.value)}
        placeholder="Nhập mật khẩu hack não..."
        className="w-full px-4 py-3 rounded-xl border-2 border-[#141414] bg-white text-base font-mono mb-4"
      />
      <div className="space-y-2 max-h-[320px] overflow-y-auto pr-1">
        {PW_RULES.map((r, i) => {
          const ok = r.check(pw);
          return (
            <div key={i} className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-sm ${ok ? 'bg-[#DCFCE7] border-[#86EFAC] text-[#14532D]' : 'bg-white border-[#E5E0D5] text-[#5C5852]'}`}>
              {ok ? <Check className="w-4 h-4 shrink-0 text-[#16A34A]" /> : <XIcon className="w-4 h-4 shrink-0 text-[#DC2626]" />}
              <span>{r.label}</span>
            </div>
          );
        })}
      </div>
      {passed === 10 && <p className="text-center font-bold text-[#16A34A] mt-4">XUẤT SẮC! Bạn đã mở khóa toàn bộ 10 quy tắc bá đạo!</p>}
    </Shell>
  );
};

// -------------------- 22. Bóp Đậu Edamame --------------------
const EdamameGame: React.FC<MiniGameProps> = ({muted, onScore, onPlayStart}) => {
  const [beans, setBeans] = useState([false, false, false]);
  const [total, setTotal] = useState(0);

  const pop = (i: number) => {
    if (beans[i]) return;
    onPlayStart();
    playWoodblock(muted);
    const nt = total + 1;
    setTotal(nt);
    onScore(nt, 'higher');
    const next = [...beans]; next[i] = true;
    setBeans(next);
    if (next.every(Boolean)) setTimeout(() => setBeans([false, false, false]), 350);
  };

  return (
    <Shell headerLeft={<span>Đã bóp: <strong className="text-[#16A34A]">{total}</strong> hạt đậu</span>}>
      <div className="py-10 flex flex-col items-center">
        <div className="relative flex items-center justify-center gap-5 px-10 py-6 rounded-full bg-[#15803D] border-4 border-[#14532D] shadow-lg">
          {beans.map((popped, i) => (
            <button
              key={i}
              onClick={() => pop(i)}
              className={`w-16 h-16 rounded-full border-2 transition-all cursor-pointer ${
                popped
                  ? 'bg-[#166534] border-[#14532D] scale-75 opacity-40'
                  : 'bg-[#86EFAC] border-[#22C55E] hover:scale-105 active:-translate-y-4 shadow-inner'
              }`}
              aria-label={`Hạt đậu ${i + 1}`}
            />
          ))}
        </div>
        <p className="text-sm text-[#5C5852] mt-6">Chạm từng hạt đậu xanh để tách bật ra khỏi vỏ!</p>
      </div>
    </Shell>
  );
};

// -------------------- 37. Đố Vui Ẩm Thực Việt --------------------
const FOOD_QUIZ = [
  {icons: ['banh', 'pho', 'tra'], clue: 'Ổ giòn kẹp thịt pate & dưa leo', a: 'Bánh mì', opts: ['Bánh mì', 'Bánh bao', 'Xôi xéo', 'Bánh giò']},
  {icons: ['pho', 'meo', 'tra'], clue: 'Bánh phở mềm, nước dùng xương bò & hành ngò', a: 'Phở bò', opts: ['Bún chả', 'Phở bò', 'Hủ tiếu', 'Miến gà']},
  {icons: ['banh', 'dead', 'dep'], clue: 'Cơm sườn nướng, bì chả & trứng ốp la', a: 'Cơm tấm', opts: ['Cơm chiên', 'Cơm tấm', 'Xôi mặn', 'Cơm cuộn']},
  {icons: ['tra', 'lixi', 'vit'], clue: 'Trà sữa béo mịn cùng trân châu đen dai giòn', a: 'Trà sữa trân châu', opts: ['Cà phê đá', 'Trà đào', 'Trà sữa trân châu', 'Nước mía']},
  {icons: ['banh', 'pho', 'lixi'], clue: 'Vỏ vàng giòn rụm nhân tôm thịt giá đỗ', a: 'Bánh xèo', opts: ['Bánh cuốn', 'Gỏi cuốn', 'Bánh xèo', 'Bánh khọt']},
  {icons: ['pho', 'dead', 'banh'], clue: 'Bún sợi to, giò heo, chả cua & sa tế cay nồng', a: 'Bún bò Huế', opts: ['Bún riêu', 'Bún bò Huế', 'Mì Quảng', 'Bún đậu']},
];

const FoodQuizGame: React.FC<MiniGameProps> = ({muted, onScore, onPlayStart}) => {
  const [idx, setIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [feedback, setFeedback] = useState('');
  const q = FOOD_QUIZ[idx % FOOD_QUIZ.length];

  const pick = (opt: string) => {
    onPlayStart();
    if (opt === q.a) {
      const ns = score + 1;
      setScore(ns);
      onScore(ns, 'higher');
      playSound('coin', muted);
      setFeedback(`Chuẩn xác! Đó là ${q.a}!`);
    } else {
      playSound('bonk', muted);
      setFeedback(`Chưa đúng! Đáp án là ${q.a}.`);
    }
    setTimeout(() => { setIdx((i) => i + 1); setFeedback(''); }, 700);
  };

  return (
    <Shell headerLeft={<span>Đúng: <strong>{score}</strong> câu</span>}>
      <div className="text-center py-6">
        <div className="inline-flex items-center justify-center gap-4 px-6 py-4 rounded-2xl bg-white border border-[#E5E0D5] mb-3">
          {q.icons.map((ic, i) => (
            <MemeVectorIcon key={i} kind={ic} size={42} />
          ))}
        </div>
        <p className="text-sm font-semibold text-ink mb-5">{q.clue}</p>
        <div className="grid grid-cols-2 gap-3 max-w-md mx-auto">
          {q.opts.map((o) => (
            <Btn key={o} variant="secondary" onClick={() => pick(o)} className="py-3 text-base">{o}</Btn>
          ))}
        </div>
        {feedback && <p className="mt-4 text-sm font-bold text-[#EA580C]">{feedback}</p>}
      </div>
    </Shell>
  );
};

// -------------------- Router --------------------
export const VnRelaxGames: React.FC<VnRelaxProps> = ({gameId, ...props}) => {
  switch (gameId) {
    case 'vn-01-oan-tu-ti-bip': return <Rps3DStage {...props} />;
    case 'vn-04-doan-tu-5-chu': return <WordleGame {...props} />;
    case 'vn-08-san-dau-do': return <RedBeanGame {...props} />;
    case 'vn-10-tra-sua-tien-hoa': return <MilkTea2048 {...props} />;
    case 'vn-12-keo-co-dai-chien': return <TugOfWarGame {...props} />;
    case 'vn-13-dan-vit-noi-duoi': return <DucklingPondGame {...props} />;
    case 'vn-14-bong-bong-nuoc-lung-linh': return <WaterBubbleGame {...props} />;
    case 'vn-15-lau-kinh-kham-pha': return <WipeGlassGame {...props} />;
    case 'vn-16-xep-gach-sieu-toc': return <BlockBlastGame {...props} />;
    case 'vn-18-thu-thach-stroop': return <StroopGame {...props} />;
    case 'vn-19-lat-the-tim-cap': return <MemoryPairsGame {...props} />;
    case 'vn-20-cat-co-asmr': return <LawnMowerGame {...props} />;
    case 'vn-21-mat-khau-hack-nao': return <PasswordHackGame {...props} />;
    case 'vn-22-bop-dau-edamame': return <EdamameGame {...props} />;
    case 'vn-25-don-canh-hoa-mai':
      return <TapField3DStage {...props} variant="apricot" durationSec={45} unit="hoa" />;
    case 'vn-26-tra-da-than-toc':
      return <Clicker3DStage {...props} variant="icedtea" durationSec={15} unit="ly" btnLabel="GỌI TRÀ ĐÁ" />;
    case 'vn-27-nuoc-mia-sieu-toc':
      return <Clicker3DStage {...props} variant="sugarcane" durationSec={25} unit="ly" btnLabel="ÉP MÍA" />;
    case 'vn-28-quat-mat-ngay-he':
      return <Clicker3DStage {...props} variant="fan" durationSec={20} unit="nhịp" btnLabel="QUẠT MÁT" />;
    case 'vn-29-cuu-noi-ca-kho': return <FishPot3DStage {...props} />;
    case 'vn-30-dem-cuu-vao-giac': return <CountSheep3DStage {...props} />;
    case 'vn-34-dai-tiec-bong-bay':
      return <TapField3DStage {...props} variant="balloon" durationSec={30} unit="bóng" />;
    case 'vn-35-nho-co-than-toc':
      return <FieldMow3DStage {...props} />;
    case 'vn-36-san-dom-dom-dem-he':
      return <TapField3DStage {...props} variant="firefly" durationSec={35} unit="con" />;
    case 'vn-37-do-vui-am-thuc-viet': return <FoodQuizGame {...props} />;
    case 'vn-38-mua-tim-livestream':
      return <Clicker3DStage {...props} variant="heart" durationSec={20} unit="tim" btnLabel="THẢ TIM" />;
    default: return <Rps3DStage {...props} />;
  }
};
