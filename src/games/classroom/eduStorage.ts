import type {FlashcardItem, MatchingPairItem, ScrambleItem} from './eduToolsLogic';

export const EDU_STORAGE_KEYS = {
  flashcards: 'gamevotri_edu_flashcards_v1',
  wordSearch: 'gamevotri_edu_wordsearch_v1',
  matching: 'gamevotri_edu_matching_v1',
  scramble: 'gamevotri_edu_scramble_v1',
  scoreboard: 'gamevotri_edu_scoreboard_v1',
} as const;

export function loadJson<T>(key: string, fallback: T): T {
  try {
    if (typeof window === 'undefined') return fallback;
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function saveJson<T>(key: string, value: T): void {
  try {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

export interface ScoreboardTeam {
  id: string;
  name: string;
  score: number;
}

export const DEFAULT_SCOREBOARD_TEAMS: ScoreboardTeam[] = [
  {id: 'team-1', name: 'Nhóm 1', score: 0},
  {id: 'team-2', name: 'Nhóm 2', score: 0},
  {id: 'team-3', name: 'Nhóm 3', score: 0},
  {id: 'team-4', name: 'Nhóm 4', score: 0},
];

export const FLASHCARD_PRESETS: Record<string, {label: string; cards: FlashcardItem[]}> = {
  english: {
    label: 'Từ vựng Tiếng Anh',
    cards: [
      {id: 'en-1', front: 'Library', back: 'Thư viện', hint: 'Nơi đọc và mượn sách'},
      {id: 'en-2', front: 'Environment', back: 'Môi trường', hint: 'Thiên nhiên quanh ta'},
      {id: 'en-3', front: 'Notebook', back: 'Quyển vở ghi chép', hint: 'Dụng cụ học tập'},
      {id: 'en-4', front: 'Experiment', back: 'Thí nghiệm', hint: 'Hoạt động trong phòng lab'},
      {id: 'en-5', front: 'Homework', back: 'Bài tập về nhà', hint: 'Làm sau giờ học'},
      {id: 'en-6', front: 'Calendar', back: 'Tờ lịch', hint: 'Xem ngày tháng năm'},
      {id: 'en-7', front: 'Journey', back: 'Hành trình / Chuyến đi', hint: 'Di chuyển từ nơi này đến nơi khác'},
      {id: 'en-8', front: 'Solution', back: 'Giải pháp / Lời giải', hint: 'Cách tháo gỡ vấn đề'},
    ],
  },
  math: {
    label: 'Công thức Toán học',
    cards: [
      {id: 'mt-1', front: 'Diện tích hình chữ nhật', back: 'S = a × b', hint: 'a: chiều dài, b: chiều rộng'},
      {id: 'mt-2', front: 'Chu vi hình chữ nhật', back: 'C = (a + b) × 2', hint: 'Tổng hai cạnh nhân đôi'},
      {id: 'mt-3', front: 'Diện tích hình tam giác', back: 'S = (a × h) / 2', hint: 'Đáy nhân chiều cao chia 2'},
      {id: 'mt-4', front: 'Diện tích hình tròn', back: 'S = π × r²', hint: 'π ≈ 3,14'},
      {id: 'mt-5', front: 'Định lý Pytago', back: 'a² + b² = c²', hint: 'Áp dụng cho tam giác vuông'},
      {id: 'mt-6', front: 'Vận tốc trung bình', back: 'v = s / t', hint: 'Quãng đường chia thời gian'},
    ],
  },
  history: {
    label: 'Lịch sử & Địa lý VN',
    cards: [
      {id: 'hs-1', front: 'Năm 938', back: 'Chiến thắng Bạch Đằng', hint: 'Ngô Quyền đánh quân Nam Hán'},
      {id: 'hs-2', front: 'Năm 1010', back: 'Dời đô về Thăng Long', hint: 'Vua Lý Thái Tổ'},
      {id: 'hs-3', front: 'Đỉnh núi cao nhất Việt Nam', back: 'Fansipan (3.143 m)', hint: 'Thuộc dãy Hoàng Liên Sơn'},
      {id: 'hs-4', front: 'Con sông dài nhất chảy qua VN', back: 'Sông Mê Kông (Cửu Long)', hint: 'Đổ ra biển Đông ở Nam Bộ'},
      {id: 'hs-5', front: 'Văn Miếu - Quốc Tử Giám', back: 'Trường đại học đầu tiên của VN', hint: 'Xây dựng tại Hà Nội'},
      {id: 'hs-6', front: 'Ngày Quốc khánh Việt Nam', back: '02/09/1945', hint: 'Tuyên ngôn Độc lập'},
    ],
  },
};

export const WORD_SEARCH_PRESETS: Record<string, {label: string; words: string[]}> = {
  school: {
    label: 'Chủ đề Trường học',
    words: ['BOOK', 'PENCIL', 'RULER', 'CLASS', 'BOARD', 'SCHOOL', 'TEACHER', 'STUDENT'],
  },
  animals: {
    label: 'Động vật Tiếng Anh',
    words: ['TIGER', 'ZEBRA', 'PANDA', 'RABBIT', 'DOLPHIN', 'MONKEY', 'EAGLE', 'WHALE'],
  },
  science: {
    label: 'Khoa học tự nhiên',
    words: ['ATOM', 'PLANT', 'WATER', 'EARTH', 'SOLAR', 'LIGHT', 'SOUND', 'ENERGY'],
  },
  vietnam: {
    label: 'Địa danh Việt Nam',
    words: ['HANOI', 'DANANG', 'SAIGON', 'DALAT', 'SAPA', 'HALONG', 'HOIAN', 'PHUQUOC'],
  },
};

export const MATCHING_PRESETS: Record<string, {label: string; pairs: MatchingPairItem[]}> = {
  vocab: {
    label: 'Từ vựng Anh – Việt',
    pairs: [
      {id: 'v-1', left: 'Knowledge', right: 'Kiến thức'},
      {id: 'v-2', left: 'Practice', right: 'Thực hành'},
      {id: 'v-3', left: 'Question', right: 'Câu hỏi'},
      {id: 'v-4', left: 'Answer', right: 'Câu trả lời'},
      {id: 'v-5', left: 'Success', right: 'Thành công'},
      {id: 'v-6', left: 'Mistake', right: 'Sai sót'},
    ],
  },
  math: {
    label: 'Phép tính – Kết quả',
    pairs: [
      {id: 'm-1', left: '7 × 8', right: '56'},
      {id: 'm-2', left: '9 × 6', right: '54'},
      {id: 'm-3', left: '72 ÷ 9', right: '8'},
      {id: 'm-4', left: '15 + 27', right: '42'},
      {id: 'm-5', left: '100 − 36', right: '64'},
      {id: 'm-6', left: '12 × 5', right: '60'},
    ],
  },
  geography: {
    label: 'Quốc gia – Thủ đô',
    pairs: [
      {id: 'g-1', left: 'Việt Nam', right: 'Hà Nội'},
      {id: 'g-2', left: 'Nhật Bản', right: 'Tokyo'},
      {id: 'g-3', left: 'Hàn Quốc', right: 'Seoul'},
      {id: 'g-4', left: 'Pháp', right: 'Paris'},
      {id: 'g-5', left: 'Anh', right: 'London'},
      {id: 'g-6', left: 'Thái Lan', right: 'Bangkok'},
    ],
  },
};

export const SCRAMBLE_LETTER_PRESETS: Record<string, {label: string; items: ScrambleItem[]}> = {
  english: {
    label: 'Từ vựng Tiếng Anh',
    items: [
      {id: 'sl-1', answer: 'TEACHER', hint: 'Người giảng dạy trên lớp'},
      {id: 'sl-2', answer: 'LIBRARY', hint: 'Nơi đọc và mượn sách'},
      {id: 'sl-3', answer: 'SCIENCE', hint: 'Môn khoa học tự nhiên'},
      {id: 'sl-4', answer: 'PLANET', hint: 'Hành tinh trong vũ trụ'},
      {id: 'sl-5', answer: 'RAINBOW', hint: 'Cầu vồng sau cơn mưa'},
      {id: 'sl-6', answer: 'HISTORY', hint: 'Môn lịch sử'},
    ],
  },
  vietnamese: {
    label: 'Chủ đề Giáo dục (Không dấu)',
    items: [
      {id: 'sv-1', answer: 'TOANHOC', hint: 'Môn học về con số và hình khối'},
      {id: 'sv-2', answer: 'VANDOC', hint: 'Kỹ năng đọc hiểu văn bản'},
      {id: 'sv-3', answer: 'THUVIEN', hint: 'Nơi lưu giữ nhiều đầu sách'},
      {id: 'sv-4', answer: 'PHONGLAB', hint: 'Nơi thực hành thí nghiệm'},
      {id: 'sv-5', answer: 'GIAOVIEN', hint: 'Thầy cô đứng lớp'},
    ],
  },
};

export const SCRAMBLE_SENTENCE_PRESETS: Record<string, {label: string; items: ScrambleItem[]}> = {
  english: {
    label: 'Xếp câu Tiếng Anh',
    items: [
      {id: 'ss-1', answer: 'I like learning English every day', hint: 'Tôi thích học tiếng Anh mỗi ngày'},
      {id: 'ss-2', answer: 'Practice makes you better', hint: 'Luyện tập giúp bạn giỏi hơn'},
      {id: 'ss-3', answer: 'Reading books opens new worlds', hint: 'Đọc sách mở ra những thế giới mới'},
      {id: 'ss-4', answer: 'Please open your notebook now', hint: 'Hãy mở vở ghi chép của em ra'},
    ],
  },
  vietnamese: {
    label: 'Tục ngữ & Câu hay',
    items: [
      {id: 'sn-1', answer: 'Học đi đôi với hành', hint: 'Kết hợp lý thuyết và thực tế'},
      {id: 'sn-2', answer: 'Có công mài sắt có ngày nên kim', hint: 'Sự kiên trì sẽ đem lại thành công'},
      {id: 'sn-3', answer: 'Tiên học lễ hậu học văn', hint: 'Đạo đức luôn được đặt lên hàng đầu'},
      {id: 'sn-4', answer: 'Đi một ngày đàng học một sàng khôn', hint: 'Trải nghiệm giúp mở mang hiểu biết'},
    ],
  },
};
