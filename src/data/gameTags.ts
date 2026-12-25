import type {GameCategory, GameMeta} from '../types';
import {normalizeSearchText} from '../utils/search';

export const GAME_TAG_SUGGESTIONS: string[] = [
  'Một người chơi',
  'Nhiều người chơi',
  'Máy tính',
  'Điện thoại',
  'Lửa và nước',
  'Khối vuông',
  'ASMR',
  'Vịt',
  'Heo',
  'Vệ sinh',
  'Puzzle',
  '3D',
  'Phản xạ',
  'Vô tri',
  'Mèo',
  'Trà sữa',
  'Văn phòng',
  'Cờ bàn',
  'Đua xe',
  'Cho lớp học',
];

const CATEGORY_DEFAULT_TAGS: Record<GameCategory, string[]> = {
  'vo-tri': ['Vô tri', 'Giải trí nhanh', 'Thư giãn'],
  asmr: ['ASMR', 'Thư giãn', 'Âm thanh êm'],
  'phan-xa': ['Phản xạ', 'Nhanh tay', 'Hành động'],
  'xep-hinh': ['Puzzle', 'Trí tuệ', 'Tư duy'],
  'may-rui': ['May rủi', 'Nhân phẩm', 'Giải trí nhanh'],
  'hai-nguoi': ['Nhiều người chơi', '2 người chơi', 'Đối kháng'],
  'lop-hoc': ['Cho lớp học', 'Giáo dục', 'Tương tác'],
};

const KEYWORD_TAG_RULES: Array<[RegExp, string[]]> = [
  [/fireboy|watergirl|lua va nuoc|fire\s*&?\s*water|element/i, ['Lửa và nước', 'Co-op', 'Phiêu lưu']],
  [/block|cube|bloxd|tetris|rubik|voxel|minecraft|xep gach|xep khoi|khoi vuong|2048/i, ['Khối vuông', 'Puzzle', 'Xếp khối']],
  [/duck|vit/i, ['Vịt', 'Động vật', 'Vui nhộn']],
  [/pig|heo/i, ['Heo', 'Động vật', 'Chăm sóc']],
  [/soap|wash|clean|lau|rua|xit|tam|spa|giay ve sinh|cuon giay|bom bot|donut|cat co|nho co/i, ['Vệ sinh', 'ASMR', 'Dọn dẹp']],
  [/cat|meo|hoang thuong|pet|dog|cho vang|sheep|cuu|cow|bo sua/i, ['Thú cưng', 'Động vật', 'Mèo']],
  [/chess|checkers|carrom|caro|ludo|board|mahjong|solitaire|o an quan|tictactoe|tic tac toe|gomoku/i, ['Cờ bàn', 'Chiến thuật', 'Puzzle']],
  [/race|racing|kart|drift|car|bike|motor|dua|bus|taxi|driver|highway/i, ['Đua xe', 'Tốc độ']],
  [/food|cook|cake|pizza|burger|boba|tra sua|tra da|nuoc mia|banh mi|com tam|am thuc|ca kho|edamame|suika|fruit|bun|milk/i, ['Ẩm thực', 'Thư giãn']],
  [/office|deadline|cong so|thang may|van phong|typing|go phim|deal|con dau/i, ['Văn phòng', 'Hài hước']],
  [/snake|ran san|worm/i, ['Rắn săn mồi', 'Arcade']],
  [/piano|music|sound|beat|drum|rhythm|chuong|gong|chime|keyboard|keycap/i, ['Âm nhạc', 'ASMR']],
  [/fish|cau ca|vot ca|pond|water|ocean|bubble|bong bong|rain|mua/i, ['Nước', 'Thư giãn']],
  [/wordle|anagram|flashcard|word|quiz|do vui|math|toan|so 1|mat khau/i, ['Từ vựng', 'Puzzle']],
  [/spinner|pop it|fidget|slime|squish|clay|butter|bubble wrap|go mo/i, ['ASMR', 'Xả stress']],
];

export function buildGameTags(game: GameMeta): string[] {
  const tags: string[] = [];
  const seen = new Set<string>();
  const add = (tag: string) => {
    const clean = tag.trim();
    if (!clean) return;
    const key = clean.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    tags.push(clean);
  };

  const isMulti = Boolean(game.supports4P || game.supports2P || game.category === 'hai-nguoi');
  if (!isMulti || game.supports2P || game.category === 'lop-hoc') {
    add('Một người chơi');
  }
  if (isMulti) {
    add('Nhiều người chơi');
    if (game.supports4P) add('4 người chơi');
    if (game.supports2P || game.category === 'hai-nguoi') add('2 người chơi');
  }

  // Devices
  add('Máy tính');
  if (!game.supports4P) {
    add('Điện thoại');
  }

  if (game.duration.includes('3D') || game.title.includes('3D')) {
    add('3D');
  }

  for (const catTag of CATEGORY_DEFAULT_TAGS[game.category] ?? []) {
    add(catTag);
  }

  const hay = normalizeSearchText(`${game.id} ${game.title} ${game.description} ${game.categoryLabel}`);
  for (const [pattern, matched] of KEYWORD_TAG_RULES) {
    if (pattern.test(hay)) {
      for (const m of matched) add(m);
    }
  }

  const fallbacks = ['Chơi ngay', 'Miễn phí', 'Web Game', 'Giải trí', 'Game Vô Tri'];
  for (const fb of fallbacks) {
    if (tags.length >= 6) break;
    add(fb);
  }

  return tags;
}
