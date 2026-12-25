import {useEffect, useRef, useState} from 'react';
import {Minus, Pause, Play, Plus, RotateCcw, Trophy} from 'lucide-react';
import {playSound} from '../../lib/sound';
import type {MiniGameProps} from '../../types';
import {
  DEFAULT_SCOREBOARD_TEAMS,
  EDU_STORAGE_KEYS,
  loadJson,
  saveJson,
  type ScoreboardTeam,
} from './eduStorage';
import {formatTimerSeconds} from './eduToolsLogic';

const TIMER_PRESETS_SEC = [60, 180, 300, 600, 900];

export function EduTimerScoreboard({muted, onScore, onPlayStart}: MiniGameProps) {
  const [timerMode, setTimerMode] = useState<'countdown' | 'stopwatch'>('countdown');
  const [customMinutes, setCustomMinutes] = useState(3);
  const [customSeconds, setCustomSeconds] = useState(0);
  const [initialSec, setInitialSec] = useState(180);
  const [displaySec, setDisplaySec] = useState(180);
  const [running, setRunning] = useState(false);

  const [teams, setTeams] = useState<ScoreboardTeam[]>(() => {
    const loaded = loadJson<ScoreboardTeam[]>(EDU_STORAGE_KEYS.scoreboard, DEFAULT_SCOREBOARD_TEAMS);
    return Array.isArray(loaded) && loaded.length >= 2 ? loaded : DEFAULT_SCOREBOARD_TEAMS;
  });

  const startedRef = useRef(false);
  const mutedRef = useRef(muted);
  mutedRef.current = muted;

  useEffect(() => {
    saveJson(EDU_STORAGE_KEYS.scoreboard, teams);
  }, [teams]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setDisplaySec((prev) => {
        if (timerMode === 'stopwatch') {
          return prev + 1;
        }
        if (prev <= 1) {
          window.clearInterval(id);
          setRunning(false);
          playSound('win', mutedRef.current);
          return 0;
        }
        if (prev <= 4) {
          playSound('tick', mutedRef.current);
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, timerMode]);

  const markStarted = () => {
    if (!startedRef.current) {
      startedRef.current = true;
      onPlayStart();
    }
  };

  const applyCountdown = (totalSec: number) => {
    const safe = Math.max(5, Math.min(7200, Math.round(totalSec)));
    setRunning(false);
    setTimerMode('countdown');
    setInitialSec(safe);
    setDisplaySec(safe);
    setCustomMinutes(Math.floor(safe / 60));
    setCustomSeconds(safe % 60);
    playSound('click', muted);
  };

  const toggleStart = () => {
    markStarted();
    if (timerMode === 'countdown' && displaySec === 0) {
      setDisplaySec(initialSec);
    }
    setRunning((r) => !r);
    playSound('click', muted);
  };

  const resetTimer = () => {
    setRunning(false);
    setDisplaySec(timerMode === 'countdown' ? initialSec : 0);
    playSound('click', muted);
  };

  const adjustScore = (id: string, delta: number) => {
    markStarted();
    setTeams((prev) => {
      const next = prev.map((t) => (t.id === id ? {...t, score: t.score + delta} : t));
      const maxScore = Math.max(...next.map((t) => t.score));
      onScore(Math.max(0, maxScore), 'higher');
      return next;
    });
    playSound(delta >= 0 ? 'coin' : 'click', muted);
  };

  const addTeam = () => {
    if (teams.length >= 6) return;
    setTeams((prev) => [
      ...prev,
      {id: `team-${Date.now()}`, name: `Nhóm ${prev.length + 1}`, score: 0},
    ]);
  };

  const removeLastTeam = () => {
    if (teams.length <= 2) return;
    setTeams((prev) => prev.slice(0, -1));
  };

  const resetScores = () => {
    setTeams((prev) => prev.map((t) => ({...t, score: 0})));
    playSound('click', muted);
  };

  const maxScore = Math.max(...teams.map((t) => t.score));
  const progressPct =
    timerMode === 'countdown' && initialSec > 0
      ? Math.max(0, Math.min(100, (displaySec / initialSec) * 100))
      : 100;
  const isUrgent = timerMode === 'countdown' && displaySec > 0 && displaySec <= 30;
  const isFinished = timerMode === 'countdown' && displaySec === 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start w-full">
      {/* Timer Panel */}
      <div className="lg:col-span-6 rounded-2xl border-2 border-ink bg-surface p-5 sm:p-6 shadow-xs flex flex-col items-center gap-4">
        <div className="w-full flex items-center justify-between gap-2">
          <div className="inline-flex rounded-lg bg-surface-muted p-0.5 border border-hairline">
            <button
              type="button"
              onClick={() => {
                setRunning(false);
                setTimerMode('countdown');
                setDisplaySec(initialSec);
              }}
              className={`px-3 py-1 text-xs font-semibold rounded-md cursor-pointer ${
                timerMode === 'countdown' ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted'
              }`}
            >
              Đếm ngược
            </button>
            <button
              type="button"
              onClick={() => {
                setRunning(false);
                setTimerMode('stopwatch');
                setDisplaySec(0);
              }}
              className={`px-3 py-1 text-xs font-semibold rounded-md cursor-pointer ${
                timerMode === 'stopwatch' ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted'
              }`}
            >
              Bấm giờ tăng
            </button>
          </div>
          <span className="text-xs font-medium text-ink-muted">Đồng hồ lớp học</span>
        </div>

        <div
          data-testid="classroom-timer-display"
          className={`w-full rounded-2xl border py-8 text-center transition-colors ${
            isFinished
              ? 'bg-rose-50 border-rose-400'
              : isUrgent
                ? 'bg-amber-50 border-amber-400'
                : 'bg-paper border-hairline'
          }`}
        >
          <span
            className={`font-mono text-5xl sm:text-6xl font-bold tabular-nums tracking-tight ${
              isFinished ? 'text-rose-700' : isUrgent ? 'text-accent' : 'text-ink'
            }`}
          >
            {formatTimerSeconds(displaySec)}
          </span>
          {isFinished && (
            <p className="text-xs font-semibold text-rose-700 mt-2">Hết giờ thảo luận!</p>
          )}
        </div>

        {timerMode === 'countdown' && (
          <div className="w-full h-2.5 rounded-full bg-surface-muted overflow-hidden border border-hairline">
            <div
              className={`h-full transition-all duration-700 ${
                isUrgent ? 'bg-accent' : 'bg-emerald-600'
              }`}
              style={{width: `${progressPct}%`}}
            />
          </div>
        )}

        <div className="flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={toggleStart}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-semibold cursor-pointer"
          >
            {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
            <span>{running ? 'Tạm dừng' : 'Bắt đầu'}</span>
          </button>
          <button
            type="button"
            onClick={resetTimer}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-hairline bg-surface hover:bg-surface-muted text-xs font-semibold text-ink cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Đặt lại</span>
          </button>
        </div>

        {timerMode === 'countdown' && (
          <div className="w-full pt-3 border-t border-hairline space-y-3">
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              {TIMER_PRESETS_SEC.map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => applyCountdown(sec)}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                    initialSec === sec ? 'bg-ink text-white' : 'bg-surface-muted text-ink-muted hover:text-ink'
                  }`}
                >
                  {sec / 60} phút
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2 text-xs">
              <label htmlFor="timer-custom-min" className="text-ink-muted">Tùy chỉnh:</label>
              <input
                id="timer-custom-min"
                type="number"
                min={0}
                max={120}
                value={customMinutes}
                onChange={(e) => setCustomMinutes(Math.max(0, Math.min(120, Number(e.target.value) || 0)))}
                className="w-14 rounded-md border border-hairline bg-paper px-2 py-1 font-mono text-center text-ink"
              />
              <span className="text-ink-muted">phút</span>
              <input
                id="timer-custom-sec"
                type="number"
                min={0}
                max={59}
                value={customSeconds}
                onChange={(e) => setCustomSeconds(Math.max(0, Math.min(59, Number(e.target.value) || 0)))}
                aria-label="Số giây tùy chỉnh"
                className="w-14 rounded-md border border-hairline bg-paper px-2 py-1 font-mono text-center text-ink"
              />
              <span className="text-ink-muted">giây</span>
              <button
                type="button"
                onClick={() => applyCountdown(customMinutes * 60 + customSeconds)}
                className="px-3 py-1 rounded-md bg-ink text-white font-semibold cursor-pointer"
              >
                Đặt
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Group Scoreboard */}
      <div className="lg:col-span-6 rounded-2xl border-2 border-ink bg-surface p-5 sm:p-6 shadow-xs flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-lg font-bold text-ink">Bảng điểm nhóm thi đua</h3>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={removeLastTeam}
              disabled={teams.length <= 2}
              aria-label="Bớt một nhóm"
              className="p-1.5 rounded-md border border-hairline text-ink hover:bg-surface-muted disabled:opacity-40 cursor-pointer"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={addTeam}
              disabled={teams.length >= 6}
              aria-label="Thêm một nhóm"
              className="p-1.5 rounded-md border border-hairline text-ink hover:bg-surface-muted disabled:opacity-40 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={resetScores}
              className="px-2.5 py-1.5 rounded-md border border-hairline text-xs font-medium text-ink-muted hover:text-ink cursor-pointer"
            >
              Về 0
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {teams.map((team) => {
            const isLeader = maxScore > 0 && team.score === maxScore;
            return (
              <div
                key={team.id}
                className={`rounded-xl border p-3.5 flex flex-col gap-2.5 ${
                  isLeader
                    ? 'bg-amber-50 border-amber-400'
                    : 'bg-paper border-hairline'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  {isLeader && <Trophy className="w-3.5 h-3.5 text-accent shrink-0" />}
                  <input
                    type="text"
                    value={team.name}
                    aria-label={`Tên nhóm ${team.name}`}
                    onChange={(e) => {
                      const val = e.target.value;
                      setTeams((prev) =>
                        prev.map((t) => (t.id === team.id ? {...t, name: val} : t)),
                      );
                    }}
                    className="flex-1 bg-transparent font-display font-bold text-sm text-ink focus:outline-none focus:underline min-w-0"
                  />
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span
                    data-testid={`team-score-${team.id}`}
                    className="font-mono text-3xl font-bold text-ink tabular-nums"
                  >
                    {team.score}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => adjustScore(team.id, -1)}
                      aria-label={`Trừ 1 điểm cho ${team.name}`}
                      className="px-2 py-1 rounded-md border border-hairline bg-surface hover:bg-surface-muted text-xs font-mono font-bold text-ink cursor-pointer"
                    >
                      −1
                    </button>
                    <button
                      type="button"
                      onClick={() => adjustScore(team.id, 1)}
                      aria-label={`Cộng 1 điểm cho ${team.name}`}
                      className="px-2.5 py-1 rounded-md bg-ink hover:bg-[#2f2d29] text-white text-xs font-mono font-bold cursor-pointer"
                    >
                      +1
                    </button>
                    <button
                      type="button"
                      onClick={() => adjustScore(team.id, 5)}
                      aria-label={`Cộng 5 điểm cho ${team.name}`}
                      className="px-2 py-1 rounded-md bg-accent hover:bg-accent-hover text-white text-xs font-mono font-bold cursor-pointer"
                    >
                      +5
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        <p className="text-xs text-ink-muted">
          Nhấn trực tiếp vào tên nhóm để đổi tên theo tổ hoặc đội thi. Điểm tự động lưu trên trình duyệt.
        </p>
      </div>
    </div>
  );
}
