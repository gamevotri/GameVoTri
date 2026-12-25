import {useState} from 'react';
import {RotateCcw, Users} from 'lucide-react';
import {DEFAULT_CLASSROOM_STUDENTS, formatRosterText, parseRosterText} from './classroomLogic';

interface RosterEditorProps {
  students: string[];
  onChangeStudents: (next: string[]) => void;
  disabled?: boolean;
  removeWinnerAfterRound?: boolean;
  onToggleRemoveWinner?: (next: boolean) => void;
  compact?: boolean;
}

export function RosterEditor({
  students,
  onChangeStudents,
  disabled = false,
  removeWinnerAfterRound,
  onToggleRemoveWinner,
  compact = false,
}: RosterEditorProps) {
  const [draft, setDraft] = useState(() => formatRosterText(students));
  const [open, setOpen] = useState(!compact);

  const handleTextChange = (val: string) => {
    setDraft(val);
    const parsed = parseRosterText(val);
    if (parsed.length >= 2) {
      onChangeStudents(parsed);
    }
  };

  const handleResetSample = () => {
    const sample = [...DEFAULT_CLASSROOM_STUDENTS];
    setDraft(formatRosterText(sample));
    onChangeStudents(sample);
  };

  // Keep textarea synced if parent removes a winner cleanly
  const syncedText = formatRosterText(students);
  if (!disabled && parseRosterText(draft).join('|') !== students.join('|')) {
    // Only snap when draft already matches valid roster count change from outside
    if (students.length > 0 && draft.trim().length > 0 && parseRosterText(draft).length > students.length) {
      setDraft(syncedText);
    }
  }

  return (
    <div className="rounded-xl border border-hairline bg-surface p-4 flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-sm font-semibold text-ink whitespace-nowrap">
          <Users className="w-4 h-4 text-accent shrink-0" />
          <span>Danh sách lớp ({students.length})</span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            disabled={disabled}
            onClick={handleResetSample}
            title="Khôi phục danh sách mẫu 12 bạn"
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-hairline text-xs font-medium text-ink-muted hover:text-ink hover:bg-surface-muted disabled:opacity-50 cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3 h-3 shrink-0" />
            <span>Mẫu 12</span>
          </button>
          {compact && (
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              className="text-xs font-medium text-accent hover:underline cursor-pointer whitespace-nowrap"
            >
              {open ? 'Thu gọn' : 'Chỉnh sửa'}
            </button>
          )}
        </div>
      </div>

      {open && (
        <>
          <label className="sr-only" htmlFor="classroom-roster-textarea">
            Nhập danh sách tên học sinh, mỗi dòng một tên
          </label>
          <textarea
            id="classroom-roster-textarea"
            value={draft}
            disabled={disabled}
            onChange={(e) => handleTextChange(e.target.value)}
            rows={compact ? 4 : 9}
            placeholder="Nhập tên học sinh (mỗi dòng hoặc dấu phẩy)..."
            className="w-full rounded-lg border border-hairline bg-paper px-3 py-2 text-sm text-ink leading-relaxed focus:outline-none focus:ring-2 focus:ring-accent/35 disabled:opacity-60 resize-y"
          />
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
            <span>Mỗi dòng 1 tên (tối thiểu 2 bạn). Tự lưu chung cho toàn bộ trò lớp học.</span>
          </div>
        </>
      )}

      {typeof removeWinnerAfterRound === 'boolean' && onToggleRemoveWinner && (
        <label className="inline-flex items-center gap-2 text-xs text-ink cursor-pointer select-none pt-1 border-t border-hairline">
          <input
            type="checkbox"
            checked={removeWinnerAfterRound}
            onChange={(e) => onToggleRemoveWinner(e.target.checked)}
            className="accent-accent w-4 h-4 rounded cursor-pointer"
          />
          <span>Tự loại người vừa thắng khỏi lượt sau</span>
        </label>
      )}
    </div>
  );
}
