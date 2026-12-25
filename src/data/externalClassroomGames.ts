import type {ClassroomGroupId, GameMeta} from '../types';

export interface ClassroomGroupMeta {
  id: ClassroomGroupId;
  order: number;
  title: string;
  description: string;
}

export const CLASSROOM_GROUPS: ReadonlyArray<ClassroomGroupMeta> = [
  {
    id: 'bai-hoc',
    order: 1,
    title: 'Thiết lập bài học & ôn tập',
    description:
      'Bộ công cụ nội bộ trực quan dành cho giáo viên: soạn thẻ Flashcard, bảng tìm từ, ghép cặp, xếp từ/câu, random đa năng và đồng hồ nhóm.',
  },
  {
    id: 'dua-thu',
    order: 2,
    title: 'Đua vịt và đua thú',
    description:
      'Đường đua bản đồ dài cuộn theo thời gian tuỳ chỉnh, ẩn đích lúc đầu, nhiều pha lật ngược thế cờ và ngắm bắn kịch tính.',
  },
  {
    id: 'vong-quay',
    order: 3,
    title: 'Vòng quay và chọn ngẫu nhiên',
    description:
      'Quay vòng quay tên học sinh hoặc bốc thăm chọn ngẫu nhiên với thời gian quay tuỳ chỉnh ngay trên màn hình lớp học.',
  },
  {
    id: 'hoat-hinh',
    order: 4,
    title: 'Trò chơi hoạt hình chọn tên',
    description:
      'Chọn học sinh trả lời câu hỏi qua các mini-game thả bi Plinko phát sáng, máy gắp thú có tia định vị và câu cá dưới hồ sinh động.',
  },
  {
    id: 'tuong-tac',
    order: 5,
    title: 'Trò chơi tương tác cho lớp học',
    description:
      'Chia nhóm ngẫu nhiên, tổ chức trắc nghiệm trình chiếu, gieo xúc xắc, tạo phiếu Bingo và thi bấm phím tốc độ.',
  },
];

export const CLASSROOM_GAMES: GameMeta[] = [
  // =========================================================================
  // 1. Thiết lập bài học & ôn tập (Nội bộ · Giáo dục)
  // =========================================================================
  {
    id: 'cls-random-drawer',
    title: 'Bốc Ngẫu Nhiên Đa Năng',
    category: 'lop-hoc',
    categoryLabel: 'Cho lớp học',
    classroomGroup: 'bai-hoc',
    duration: 'Nội bộ · Tuỳ chỉnh',
    description:
      'Công cụ random chuyên cho lớp học: bốc số ngẫu nhiên theo khoảng tuỳ ý, gọi câu hỏi/học sinh không trùng và ghép cặp thảo luận.',
    howToPlay:
      'Chọn tab Số ngẫu nhiên, Danh sách/Câu hỏi hoặc Ghép cặp. Tuỳ chỉnh thời gian quay, khoảng số và danh sách bên phải rồi bấm Chọn.',
    scoreUnit: 'lượt',
    scoreDirection: 'higher',
    bgTone: '#eef2f6',
  },
  {
    id: 'cls-flashcards',
    title: 'Thẻ Ghi Nhớ (Flashcard)',
    category: 'lop-hoc',
    categoryLabel: 'Cho lớp học',
    classroomGroup: 'bai-hoc',
    duration: 'Nội bộ · Tự lưu',
    description:
      'Trình chiếu thẻ lật 2 mặt cỡ lớn cho cả lớp ôn từ vựng, công thức hay mốc lịch sử. Hỗ trợ soạn thẻ lẻ, nhập hàng loạt và theo dõi tiến độ.',
    howToPlay:
      'Nhấn vào thẻ (hoặc phím Space) để lật xem đáp án. Vào tab Soạn bộ thẻ để nhập nội dung riêng theo định dạng Mặt trước | Mặt sau.',
    scoreUnit: 'thẻ',
    scoreDirection: 'higher',
    bgTone: '#eef5ef',
  },
  {
    id: 'cls-word-search',
    title: 'Tìm Từ (Word Search)',
    category: 'lop-hoc',
    categoryLabel: 'Cho lớp học',
    classroomGroup: 'bai-hoc',
    duration: 'Nội bộ · Tự lưu',
    description:
      'Tạo bảng tìm từ 8×8, 10×10 hoặc 12×12 theo chủ đề tự soạn, hỗ trợ tự bỏ dấu tiếng Việt và chế độ Đáp án giáo viên để đối chiếu.',
    howToPlay:
      'Bấm chữ cái đầu rồi bấm chữ cái cuối của từ để chọn. Giáo viên có thể bật Đáp án giáo viên hoặc nhấn Chép bảng để in phiếu.',
    scoreUnit: 'từ',
    scoreDirection: 'higher',
    bgTone: '#f4efe6',
  },
  {
    id: 'cls-matching-pairs',
    title: 'Ghép Cặp Kiến Thức',
    category: 'lop-hoc',
    categoryLabel: 'Cho lớp học',
    classroomGroup: 'bai-hoc',
    duration: 'Nội bộ · Tự lưu',
    description:
      'Bảng nối 2 cột Khái niệm ↔ Giải nghĩa rõ ràng giúp học sinh ôn tập định nghĩa, bảng nhân, từ vựng và quốc gia – thủ đô ngay trên bảng chiếu.',
    howToPlay:
      'Chọn một ô ở cột A rồi chọn ô tương ứng ở cột B. Có thể nhập cặp riêng theo mẫu Vế trái | Vế phải hoặc bấm Xem đáp án.',
    scoreUnit: 'cặp',
    scoreDirection: 'higher',
    bgTone: '#edf3f0',
  },
  {
    id: 'cls-anagram-scramble',
    title: 'Sắp Xếp Từ & Câu',
    category: 'lop-hoc',
    categoryLabel: 'Cho lớp học',
    classroomGroup: 'bai-hoc',
    duration: 'Nội bộ · Tự lưu',
    description:
      'Luyện từ vựng và ngữ pháp với 2 chế độ: sắp xếp chữ cái thành từ hoàn chỉnh hoặc xếp các từ xáo trộn thành câu chuẩn xác.',
    howToPlay:
      'Chọn lần lượt các thẻ đã xáo trộn để xếp vào khay đáp án, nhấn Kiểm tra hoặc bật gợi ý cho cả lớp cùng suy nghĩ.',
    scoreUnit: 'câu',
    scoreDirection: 'higher',
    bgTone: '#f6f0e6',
  },
  {
    id: 'cls-classroom-timer',
    title: 'Đồng Hồ & Bảng Điểm Nhóm',
    category: 'lop-hoc',
    categoryLabel: 'Cho lớp học',
    classroomGroup: 'bai-hoc',
    duration: 'Nội bộ · Tự lưu',
    description:
      'Đồng hồ đếm ngược / bấm giờ cỡ lớn kết hợp bảng điểm thi đua 2–6 nhóm có thể đổi tên trực tiếp, tự động lưu điểm trên trình duyệt.',
    howToPlay:
      'Chọn mốc thời gian hoặc nhập số phút/giây tuỳ ý rồi nhấn Bắt đầu. Cộng trừ điểm nhanh cho từng nhóm trong suốt tiết học.',
    scoreUnit: 'điểm',
    scoreDirection: 'higher',
    bgTone: '#f2eee7',
  },

  // =========================================================================
  // 2. Đua vịt và đua thú
  // =========================================================================
  {
    id: 'cls-duck-race',
    title: 'Đua Vịt Lớp Học',
    category: 'lop-hoc',
    categoryLabel: 'Cho lớp học',
    classroomGroup: 'dua-thu',
    duration: 'Map dài · Tuỳ chỉnh',
    description:
      'Phiên bản đua vịt thiết kế mới: bản đồ dài cuộn theo thời gian tuỳ ý, giấu đích ở đầu chặng, có mini-map và nhiều pha lật ngược thế cờ.',
    howToPlay:
      'Nhập danh sách học sinh bên phải, chỉnh thời gian đua tuỳ ý (5s–180s) rồi nhấn Bắt đầu đua vịt. Vạch đích sẽ xuất hiện ở chặng cuối.',
    scoreUnit: 'lượt',
    scoreDirection: 'higher',
    bgTone: '#e6f3f7',
  },
  {
    id: 'cls-turtle-race',
    title: 'Đua Rùa Bãi Biển',
    category: 'lop-hoc',
    categoryLabel: 'Cho lớp học',
    classroomGroup: 'dua-thu',
    duration: 'Map dài · Tuỳ chỉnh',
    description:
      'Đường đua rùa bãi biển cuộn dài sinh động với mốc tiến độ, sóng bứt tốc và các cú lật kèo bất ngờ đến tận phút chót.',
    howToPlay:
      'Chỉnh thời gian đua mong muốn (5s–180s) và danh sách lớp bên phải, rồi nhấn Bắt đầu đua rùa.',
    scoreUnit: 'lượt',
    scoreDirection: 'higher',
    bgTone: '#e4f1ef',
  },
  {
    id: 'cls-balloon-pop',
    title: 'Nổ Bóng Bay Chọn Tên',
    category: 'lop-hoc',
    categoryLabel: 'Cho lớp học',
    classroomGroup: 'dua-thu',
    duration: 'Ngắm bắn · Tuỳ chỉnh',
    description:
      'Hồng tâm ngắm di chuyển hồi hộp giữa các quả bóng bay mang tên học sinh trước khi khóa mục tiêu và kích hoạt pha lật kèo cứu nguy.',
    howToPlay:
      'Chọn thời gian diễn ra tuỳ ý (5s–180s), nhập tên cả lớp rồi nhấn Thả & nổ bóng chọn tên; quả bóng trụ lại cuối cùng sẽ thắng.',
    scoreUnit: 'lượt',
    scoreDirection: 'higher',
    bgTone: '#f6ebe7',
  },
  {
    id: 'cls-spaceship-race',
    title: 'Đua Phi Thuyền Vũ Trụ',
    category: 'lop-hoc',
    categoryLabel: 'Cho lớp học',
    classroomGroup: 'dua-thu',
    duration: 'Ngắm bắn · Tuỳ chỉnh',
    description:
      'Phi đội tàu vũ trụ đối đầu ngoài ngân hà với animation tia ngắm quét từng mục tiêu, khóa khóa nòng đỏ rực và khiên cứu nguy bất ngờ.',
    howToPlay:
      'Điều chỉnh thời gian trận đấu (5s–180s) rồi nhấn Phóng tàu vũ trụ để xem phi thuyền nào trụ lại cuối cùng.',
    scoreUnit: 'lượt',
    scoreDirection: 'higher',
    bgTone: '#e7ebf4',
  },

  // =========================================================================
  // 3. Vòng quay và chọn ngẫu nhiên
  // =========================================================================
  {
    id: 'cls-spin-wheel',
    title: 'Vòng Quay Tên Lớp Học',
    category: 'lop-hoc',
    categoryLabel: 'Cho lớp học',
    classroomGroup: 'vong-quay',
    duration: 'Tuỳ chỉnh 1s–30s',
    description:
      'Vòng quay hiện đại thiết kế mới: bấm thẳng tâm vòng quay để quay, tuỳ chỉnh thời gian quay 1s–30s, tự loại tên và lưu lịch sử lượt gọi.',
    howToPlay:
      'Chỉnh thời gian quay mong muốn và danh sách học sinh bên phải, rồi nhấn vào tâm vòng quay hoặc nút Quay chọn tên.',
    scoreUnit: 'lượt quay',
    scoreDirection: 'higher',
    bgTone: '#f4eee2',
  },
  {
    id: 'cls-student-picker',
    title: 'Bốc Thăm Học Sinh',
    category: 'lop-hoc',
    categoryLabel: 'Cho lớp học',
    classroomGroup: 'vong-quay',
    duration: 'Tuỳ chỉnh 1s–30s',
    description:
      'Bốc thăm chọn nhanh 1 đến 5 học sinh cùng lúc với thời gian quay đảo tên tuỳ chỉnh, thẻ lật rõ nét và chế độ không gọi trùng.',
    howToPlay:
      'Chọn số lượng học sinh cần gọi (1–5 bạn), chỉnh thời gian đảo tên rồi nhấn Chọn ngẫu nhiên.',
    scoreUnit: 'lượt',
    scoreDirection: 'higher',
    bgTone: '#e8f1eb',
  },
  {
    id: 'ext-cls-spin-the-wheel-nub',
    title: 'Spin the Wheel (Nub Games)',
    category: 'lop-hoc',
    categoryLabel: 'Cho lớp học',
    classroomGroup: 'vong-quay',
    duration: 'Web ngoài',
    description:
      'Vòng quay may mắn gọn nhẹ từ Nub Games chuyên nhúng trình chiếu lớp học để chọn tên, chia thưởng hoặc chọn chủ đề.',
    howToPlay:
      'Thêm hoặc chỉnh sửa các mục trên vòng quay rồi nhấn Spin; kết quả sẽ hiển thị rõ ràng kèm tùy chọn ẩn mục vừa chọn.',
    scoreUnit: 'lượt',
    scoreDirection: 'higher',
    bgTone: '#eeeaf5',
    externalUrl: 'https://nub.games/embed/tools/spin-the-wheel',
    sourceLabel: 'nub.games',
  },

  // =========================================================================
  // 4. Trò chơi hoạt hình chọn tên
  // =========================================================================
  {
    id: 'cls-ball-drop',
    title: 'Thả Bi Plinko Lớp Học',
    category: 'lop-hoc',
    categoryLabel: 'Cho lớp học',
    classroomGroup: 'hoat-hinh',
    duration: 'Vật lý · Sinh động',
    description:
      'Bảng Plinko thiết kế mới với vệt sáng bi rơi, chốt nảy phát sáng khi va chạm, hiệu ứng bung hạt khi vào ô tên và lịch sử lượt thả.',
    howToPlay:
      'Kéo thanh chọn vị trí hoặc bấm thẳng vào bảng để đặt điểm thả, sau đó nhấn Thả bi Plinko.',
    scoreUnit: 'lượt',
    scoreDirection: 'higher',
    bgTone: '#eef0f6',
  },
  {
    id: 'cls-claw-machine',
    title: 'Máy Gắp Thú Lớp Học',
    category: 'lop-hoc',
    categoryLabel: 'Cho lớp học',
    classroomGroup: 'hoat-hinh',
    duration: 'Tia ngắm · Tuỳ chỉnh',
    description:
      'Máy gắp thú hiện đại với tia định vị dọc chiếu thẳng xuống lồng kính, thời gian gắp tuỳ chỉnh và hiệu ứng mở viên nang sống động.',
    howToPlay:
      'Dùng mũi tên Trái/Phải (hoặc A/D) căn tia định vị, chỉnh thời gian thả gắp rồi nhấn Thả càng gắp hoặc Gắp ngẫu nhiên.',
    scoreUnit: 'lượt',
    scoreDirection: 'higher',
    bgTone: '#f5e9ee',
  },
  {
    id: 'cls-fishing-game',
    title: 'Câu Cá Chọn Tên',
    category: 'lop-hoc',
    categoryLabel: 'Cho lớp học',
    classroomGroup: 'hoat-hinh',
    duration: 'Hồ nước · Tuỳ chỉnh',
    description:
      'Hồ cá sinh động với bọt khí nổi, vòng ngắm dưới nước, thời gian câu tuỳ chỉnh và hiệu ứng cá cắn câu kéo lên mặt nước rõ nét.',
    howToPlay:
      'Điều chỉnh thời gian thả câu (1s–15s) rồi nhấn Thả cần câu ngay để chọn ngẫu nhiên một chú cá mang tên học sinh.',
    scoreUnit: 'lượt',
    scoreDirection: 'higher',
    bgTone: '#e2eff5',
  },
  // Keep 0 pickanamegames links in this group

  // =========================================================================
  // 5. Trò chơi tương tác cho lớp học
  // =========================================================================
  {
    id: 'cls-bingo-generator',
    title: 'Bingo Generator (Lớp học)',
    category: 'lop-hoc',
    categoryLabel: 'Cho lớp học',
    classroomGroup: 'tuong-tac',
    duration: 'Nội bộ · Lớp học',
    description:
      'Tạo bảng Bingo 3×3, 4×4 hoặc 5×5 từ con số, từ vựng tiếng Anh hay phép tính, kèm nút gọi ô tự động và bắt dòng BINGO.',
    howToPlay:
      'Chọn bộ chủ đề hoặc tự nhập danh sách từ khóa, bấm Tạo thẻ Bingo mới rồi nhấn các ô để đánh dấu khi giáo viên gọi.',
    scoreUnit: 'ván',
    scoreDirection: 'higher',
    bgTone: '#f4ece8',
  },
  {
    id: 'cls-spacebar-clicker',
    title: 'Spacebar Clicker (Đua tốc độ)',
    category: 'lop-hoc',
    categoryLabel: 'Cho lớp học',
    classroomGroup: 'tuong-tac',
    duration: '5s – 60s',
    description:
      'Thử thách bấm phím Space nhanh hết tốc lực với đồng hồ đếm ngược 5s–60s và chỉ số CPS trực tiếp để lớp thi đua.',
    howToPlay:
      'Chọn thời gian thi, sau đó gõ phím Space liên tục (hoặc chạm vào phím lớn trên màn hình) để lập kỷ lục cao nhất.',
    scoreUnit: 'lần',
    scoreDirection: 'higher',
    bgTone: '#eaeef4',
  },
  {
    id: 'cls-team-generator',
    title: 'Chia Nhóm Ngẫu Nhiên',
    category: 'lop-hoc',
    categoryLabel: 'Cho lớp học',
    classroomGroup: 'tuong-tac',
    duration: 'Nội bộ · Lớp học',
    description:
      'Phân chia danh sách lớp thành 2 đến 6 đội thi đấu cân bằng chỉ với một nút bấm, hiệu ứng chia thẻ mượt và sao chép nhanh danh sách.',
    howToPlay:
      'Chọn số nhóm muốn chia từ danh sách lớp bên phải rồi nhấn Chia nhóm ngay.',
    scoreUnit: 'lượt',
    scoreDirection: 'higher',
    bgTone: '#e9f2ed',
  },
  {
    id: 'cls-multiple-choice',
    title: 'Trắc Nghiệm Lớp Học',
    category: 'lop-hoc',
    categoryLabel: 'Cho lớp học',
    classroomGroup: 'tuong-tac',
    duration: 'Nội bộ · Lớp học',
    description:
      'Trình chiếu câu hỏi trắc nghiệm A/B/C/D trực quan cho cả lớp, có thanh tiến độ, cộng điểm ngay và form soạn thêm câu hỏi bài học.',
    howToPlay:
      'Đọc câu hỏi và chọn một trong bốn đáp án A, B, C, D. Bấm Thêm câu hỏi mới để soạn thêm câu hỏi cho tiết học.',
    scoreUnit: 'điểm',
    scoreDirection: 'higher',
    bgTone: '#edf0e6',
  },
  {
    id: 'cls-dice-roller',
    title: 'Gieo Xúc Xắc & Tung Xu',
    category: 'lop-hoc',
    categoryLabel: 'Cho lớp học',
    classroomGroup: 'tuong-tac',
    duration: 'Nội bộ · Lớp học',
    description:
      'Bộ gieo 1–6 viên xúc xắc rõ nét và tung đồng xu Sấp/Ngửa trực tiếp trên màn hình để cộng điểm nhóm hoặc chia lượt.',
    howToPlay:
      'Chọn chế độ Xúc xắc (1–6 viên) hoặc Tung đồng xu, rồi nhấn nút Gieo để xem kết quả ngẫu nhiên.',
    scoreUnit: 'lượt',
    scoreDirection: 'higher',
    bgTone: '#f2ece4',
  },
  {
    id: 'ext-cls-dice-roller',
    title: 'Online Dice Roller',
    category: 'lop-hoc',
    categoryLabel: 'Cho lớp học',
    classroomGroup: 'tuong-tac',
    duration: 'Web ngoài',
    description:
      'Bộ gieo xúc xắc 3D và tung đồng xu trực tuyến dùng ngay cho các trò chơi tính điểm, board game hoặc chia lượt trên lớp.',
    howToPlay:
      'Chọn số viên xúc xắc hoặc mặt xu rồi nhấn Roll để gieo ngẫu nhiên và cộng tổng điểm hiển thị lớn trên màn hình.',
    scoreUnit: 'lượt',
    scoreDirection: 'higher',
    bgTone: '#f2ece4',
    externalUrl: 'https://nub.games/embed/tools/dice-roller',
    sourceLabel: 'nub.games',
  },
];

export const CLASSROOM_GAMES_MAP = new Map(
  CLASSROOM_GAMES.map((g, i) => [g.id, {meta: g, index: i}]),
);
