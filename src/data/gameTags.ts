import type {GameCategory, GameMeta} from '../types';
import {normalizeSearchText} from '../utils/search';
import {CANONICAL_GAME_TAG_SET} from './tagCatalog';

export {ALL_CANONICAL_GAME_TAGS, CANONICAL_GAME_TAG_SET, GAME_TAG_GROUPS} from './tagCatalog';

export const GAME_TAG_SUGGESTIONS: string[] = [
  'Vô tri',
  'Âm thanh ASMR',
  'Trò chơi phản xạ',
  'Trò chơi giải đố',
  'Trò chơi đua xe',
  'Trò chơi bắn súng',
  'Chế độ hai người',
  'Chế độ bốn người',
  'Trò chơi lớp học',
  'Đồ họa 3D',
  'Heo',
  'Vịt',
  'Mèo',
  'Trà sữa',
  'Khối vuông',
  'Fireboy và Watergirl',
  'Minecraft',
  '2048',
  'Cờ caro',
  'Xả stress',
];

const CATEGORY_DEFAULT_TAGS: Record<GameCategory, string[]> = {
  'vo-tri': ['Vô tri', 'Vui nhộn', 'Giết thời gian', 'Trò chơi giải trí nhanh'],
  asmr: ['Âm thanh ASMR', 'Thư giãn', 'Xả stress', 'Trò chơi thư giãn'],
  'phan-xa': ['Trò chơi phản xạ', 'Cần phản xạ nhanh', 'Nhịp độ nhanh'],
  'xep-hinh': ['Trò chơi giải đố', 'Trò chơi trí tuệ', 'Tư duy logic'],
  'may-rui': ['Trò chơi may rủi', 'Có tính may rủi', 'Kết quả ngẫu nhiên'],
  'hai-nguoi': ['Chế độ hai người', 'Chơi đối kháng', 'Chơi cùng bạn bè'],
  'lop-hoc': ['Trò chơi lớp học', 'Trò chơi giáo dục', 'Chơi cùng cả lớp', 'Trò chơi tương tác'],
};

const KEYWORD_TAG_RULES: Array<[RegExp, string[]]> = [
  // Similar brands / classic archetypes
  [/fireboy|watergirl|lua va nuoc|fire\s*&?\s*water/, ['Fireboy và Watergirl', 'Điều khiển hai nhân vật', 'Chơi hợp tác', 'Trò chơi phiêu lưu']],
  [/minecraft|bloxd|cubecraft|voxel|world craft|craft survival/, ['Minecraft', 'Xây dựng và sinh tồn kiểu Minecraft', 'Thế giới khối vuông', 'Khối vuông']],
  [/among us|impostor|gia mao|noi gian/, ['Among Us', 'Suy luận tìm kẻ giả mạo kiểu Among Us', 'Kẻ giả mạo', 'Tìm kẻ giả mạo']],
  [/\bmario\b/, ['Mario', 'Chạy vượt chướng ngại kiểu Mario', 'Trò chơi vượt chướng ngại vật']],
  [/geometry dash|geo dash/, ['Geometry Dash', 'Nhảy theo nhịp kiểu Geometry Dash', 'Bấm đúng nhịp', 'Nhảy theo nhịp']],
  [/tetris|xep gach/, ['Tetris', 'Xếp gạch kiểu cổ điển', 'Trò chơi xếp khối', 'Xếp các khối']],
  [/suika|dua hau|ghep trai cay/, ['Suika Game', 'Ghép trái cây kiểu Suika', 'Hợp nhất vật phẩm', 'Trái cây']],
  [/\bgta\b|mafia|gangster|crime city/, ['GTA', 'Tội phạm', 'Cảnh sát', 'Trò chơi hành động']],
  [/\b2048\b/, ['2048', 'Hợp nhất vật phẩm', 'Con số', 'Tư duy logic']],
  [/\bpong\b/, ['Pong', 'Đánh bóng bàn', 'Trò chơi đối kháng']],
  [/breakout|arkanoid|brick break|ball and wall|pha gach/, ['Breakout', 'Trò chơi phá gạch', 'Phá vỡ khối gạch']],
  [/duck hunt|san vit|ban vit/, ['Duck Hunt', 'Vịt', 'Bắn trúng mục tiêu']],
  [/little alchemy|alchemy|gia kim/, ['Little Alchemy', 'Kết hợp nguyên liệu', 'Chế tạo vật phẩm']],
  [/sudoku/, ['Sudoku', 'Con số', 'Sắp xếp con số', 'Tư duy logic']],
  [/chess|co vua/, ['Cờ vua', 'Trò chơi cờ bàn', 'Trò chơi chiến thuật']],
  [/caro|gomoku|tictactoe|tic tac toe|x o\b/, ['Cờ caro', 'Trò chơi cờ bàn', 'Đấu một chọi một']],
  [/checkers|co dam/, ['Cờ đam', 'Trò chơi cờ bàn', 'Trò chơi chiến thuật']],
  [/mahjong|mat chuoc/, ['Mạt chược', 'Trò chơi cờ bàn', 'Ghép các cặp']],
  [/solitaire|xep bai/, ['Solitaire', 'Trò chơi xếp bài', 'Trò chơi bài']],
  [/bubble shooter|ban bong/, ['Bubble Shooter', 'Trò chơi bắn bóng', 'Bắn bóng vào mục tiêu']],
  [/fruit ninja|chem trai cay/, ['Fruit Ninja', 'Trái cây', 'Cắt vật thể']],
  [/hill climb/, ['Hill Climb Racing', 'Lái xe vượt địa hình', 'Đua xe địa hình']],
  [/stickman|nguoi que/, ['Stickman', 'Người que']],

  // Genres & core mechanics
  [/block|cube|rubik|xep khoi|khoi vuong/, ['Khối vuông', 'Trò chơi xếp khối', 'Hình học']],
  [/puzzle|jigsaw|ghep hinh/, ['Trò chơi giải đố', 'Trò chơi ghép hình', 'Cần tư duy']],
  [/maze|me cung|labyrinth/, ['Mê cung', 'Thoát khỏi mê cung', 'Tìm đường đi']],
  [/escape|thoat hiem|thoat khoi/, ['Thoát hiểm', 'Thoát khỏi căn phòng']],
  [/memory|lat the|ghi nho|match|flip card/, ['Trò chơi ghi nhớ', 'Lật thẻ tìm cặp', 'Quan sát và ghi nhớ']],
  [/hidden|tim do vat/, ['Trò chơi tìm đồ vật', 'Tìm đồ vật ẩn', 'Cần quan sát']],
  [/diff|khac biet|spot the/, ['Trò chơi tìm điểm khác biệt', 'Tìm hình khác biệt', 'Cần quan sát']],
  [/quiz|trivia|do vui|hoi dap/, ['Trò chơi đố vui', 'Trò chơi hỏi đáp', 'Chọn đáp án nhanh']],
  [/wordle|anagram|word|tu vung|chu cai|spelling/, ['Từ vựng', 'Chữ cái', 'Tìm từ bị ẩn', 'Đoán từ bí mật']],
  [/math|toan|so hoc|number|count|dem so/, ['Toán học', 'Con số', 'Tính toán nhanh']],
  [/flashcard|on tap|kiem tra|lop hoc|giao vien|student/, ['Trò chơi lớp học', 'Trò chơi ôn tập kiến thức', 'Trò chơi dành cho giáo viên', 'Lớp học']],
  [/wheel|vong quay|spin/, ['Trò chơi vòng quay', 'Quay vòng quay', 'Trò chơi chọn ngẫu nhiên']],
  [/dice|xuc xac/, ['Tung xúc xắc', 'Trò chơi may rủi']],
  [/coin flip|tung dong xu/, ['Tung đồng xu', 'Trò chơi may rủi']],
  [/blind box|hop mu|mystery|gift|hop bi an/, ['Chọn hộp bí ẩn', 'Có yếu tố bất ngờ', 'Trò chơi may rủi']],
  [/boc tham|rut tham|chia doi|chon ten/, ['Trò chơi bốc thăm', 'Rút thăm ngẫu nhiên', 'Trò chơi chia nhóm', 'Trò chơi chọn tên']],
  [/shooter|shooting|sniper|gun|bullet|zombie|ban sung/, ['Trò chơi bắn súng', 'Bắn súng', 'Bắn kẻ địch']],
  [/zombie|thay ma/, ['Thây ma', 'Trò chơi sinh tồn']],
  [/tower defense|defense|phong thu|thu thanh|kingdom attack/, ['Trò chơi phòng thủ', 'Trò chơi thủ thành', 'Phòng thủ căn cứ']],
  [/idle|clicker|nhan lien tuc|bam nut|tap\b/, ['Trò chơi nhàn rỗi', 'Trò chơi nhấn liên tục', 'Nhấn liên tục']],
  [/parkour|backflip|stunt|jump|nhay qua|run|runner/, ['Parkour', 'Trò chơi parkour', 'Trò chơi vượt chướng ngại vật', 'Chạy và nhảy']],
  [/endless|vo tan/, ['Trò chơi chạy vô tận']],
  [/survival|sinh ton/, ['Trò chơi sinh tồn', 'Sống sót đến cuối cùng']],
  [/battle|arena|duel|fight|boxing|wrestl|sumo|dau truong|doi khang/, ['Trò chơi đấu trường', 'Trò chơi đối kháng', 'Đánh bại đối thủ']],
  [/racing|race|kart|drift|dua xe|traffic|highway|driver|driving|car\b|taxi|bus\b|jeep|truck/, ['Trò chơi đua xe', 'Đua xe', 'Điều khiển phương tiện', 'Xe đua']],
  [/drift/, ['Drift qua khúc cua']],
  [/motor|bike|xe may/, ['Đua xe mô tô', 'Mô tô']],
  [/\bf1\b|formula/, ['Đua xe công thức']],
  [/park\b|parking|do xe/, ['Đỗ xe đúng chỗ']],
  [/boat|kayak|ship|sail|dua thuyen|thuyen/, ['Đua thuyền', 'Điều khiển tàu thuyền', 'Tàu thủy']],
  [/plane|airplane|jet|flight|fly|bay luon|may bay/, ['Máy bay', 'Điều khiển máy bay', 'Trò chơi bay lượn']],
  [/tank|xe tang/, ['Xe tăng', 'Điều khiển xe tăng']],
  [/soccer|football|bong da|goal|penalty/, ['Trò chơi thể thao', 'Bóng đá', 'Đá bóng vào khung thành']],
  [/basketball|bong ro/, ['Trò chơi thể thao', 'Bóng rổ', 'Ném bóng vào rổ']],
  [/ping pong|table tennis|bong ban/, ['Trò chơi thể thao', 'Bóng bàn', 'Đánh bóng bàn']],
  [/billiard|pool\b|bi-a|bia\b/, ['Trò chơi thể thao', 'Bi-a', 'Đánh bi-a']],
  [/golf|gon\b/, ['Trò chơi thể thao', 'Chơi gôn']],
  [/skate|truot van/, ['Trượt ván', 'Trò chơi thể thao']],
  [/ski|snowboard|truot tuyet/, ['Trượt tuyết', 'Tuyết']],
  [/fishing|cau ca|vot ca/, ['Trò chơi câu cá', 'Câu cá thi đấu', 'Cá']],
  [/snake|ran san|worm/, ['Rắn', 'Trò chơi vượt chướng ngại vật']],
  [/paint|draw|color|to mau|ve tranh|brush/, ['Trò chơi vẽ tranh', 'Trò chơi tô màu', 'Vẽ tranh', 'Tô màu']],
  [/dress|fashion|makeup|salon|beauty|hair|nail|spa|trang diem|thoi trang|phoi do|lam dep/, ['Trò chơi làm đẹp', 'Trò chơi thời trang', 'Trang điểm', 'Thời trang', 'Phối đồ']],
  [/restaurant|cafe|shop|store|market|tycoon|quan ly|nha hang|cua hang/, ['Trò chơi quản lý', 'Quản lý nhà hàng', 'Quản lý cửa hàng']],
  [/farm|nong trai|garden|vuon|plant|trong cay|thu hoach/, ['Trò chơi trồng trọt', 'Nông trại', 'Vườn cây']],
  [/city|thanh pho|build|construct|xay dung/, ['Trò chơi xây dựng', 'Xây dựng thành phố']],
  [/physics|vat ly|balance|pendulum|can bang/, ['Trò chơi vật lý', 'Hiệu ứng vật lý', 'Cân bằng vật thể']],
  [/horror|scary|ghost|kinh di|ma quai|halloween/, ['Trò chơi kinh dị', 'Ma quái', 'Rùng rợn']],

  // Hygiene / ASMR / tactile relaxation
  [/soap|wash|clean|lau|rua|xit|tam|giay ve sinh|don dep|don phong|ve sinh|cut grass|cat co|nho co|window/, ['Trò chơi vệ sinh', 'Trò chơi dọn dẹp', 'Làm sạch', 'Dọn dẹp']],
  [/cut soap|cat xa phong/, ['Xà phòng', 'Cắt xà phòng']],
  [/slime|squish|clay|dat nan|fidget|pop it|spinner|bubble wrap|bop/, ['Đồ chơi giảm căng thẳng', 'Xả stress', 'Bóp vật thể']],
  [/sand|cat\b|pebble|da cuoi|soi\b|gravel/, ['Đổ cát', 'Cát động học', 'Đá cuội']],
  [/piano|guitar|drum|music|rhythm|beat|sound|chuong|gong|chime|go mo|keyboard|keycap/, ['Trò chơi âm nhạc', 'Âm nhạc', 'Nhịp điệu', 'Âm thanh thư giãn']],
  [/rain|mua\b|storm/, ['Tiếng mưa', 'Thời tiết', 'Âm thanh thiên nhiên']],
  [/water|ocean|pond|bubble|bong bong|nuoc\b|bai bien/, ['Nước', 'Tiếng nước', 'Bong bóng']],
  [/keyboard|keycap|typing|go phim/, ['Tiếng bàn phím', 'Chơi bằng bàn phím']],

  // Animals
  [/duck|vit\b/, ['Vịt', 'Động vật nông trại']],
  [/pig|heo\b/, ['Heo', 'Động vật nông trại', 'Tắm cho thú cưng']],
  [/cat|meo\b|hoang thuong|kitten/, ['Mèo', 'Thú cưng dễ thương', 'Chăm sóc thú cưng']],
  [/dog|cho vang|puppy|cho\b/, ['Chó', 'Thú cưng dễ thương', 'Chăm sóc thú cưng']],
  [/chicken|ga\b/, ['Gà', 'Động vật nông trại']],
  [/sheep|cuu\b/, ['Cừu', 'Động vật nông trại']],
  [/cow|bo sua|\bbo\b/, ['Bò', 'Động vật nông trại']],
  [/horse|ngua\b/, ['Ngựa', 'Động vật nông trại']],
  [/rabbit|bunny|tho\b/, ['Thỏ', 'Thú cưng dễ thương']],
  [/hamster/, ['Hamster', 'Thú cưng dễ thương']],
  [/monkey|khi\b/, ['Khỉ', 'Động vật hoang dã']],
  [/frog|ech\b/, ['Ếch', 'Động vật hoang dã']],
  [/shark|ca map/, ['Cá mập', 'Đại dương', 'Động vật dưới nước']],
  [/dolphin|ca heo/, ['Cá heo', 'Đại dương', 'Động vật dưới nước']],
  [/mosquito|muoi\b/, ['Muỗi', 'Côn trùng']],
  [/\bfly\b|ruoi\b/, ['Ruồi', 'Côn trùng']],
  [/cockroach|gian\b/, ['Gián', 'Côn trùng']],
  [/dino|khung long/, ['Khủng long', 'Động vật tiền sử']],
  [/unicorn|ky lan/, ['Kỳ lân', 'Dễ thương']],
  [/capybara/, ['Capybara', 'Dễ thương']],
  [/bird|owl|chim\b/, ['Chim', 'Động vật biết bay']],

  // Food & Drink
  [/boba|tra sua|milk tea/, ['Trà sữa', 'Quán trà sữa', 'Đồ uống']],
  [/coffee|ca phe/, ['Cà phê', 'Quán cà phê', 'Đồ uống']],
  [/banh mi/, ['Bánh mì', 'Món ăn Việt Nam', 'Đồ ăn đường phố']],
  [/cake|bakery|lam banh|donut|banh ngot|cookie/, ['Bánh ngọt', 'Làm bánh', 'Món tráng miệng']],
  [/pizza/, ['Pizza', 'Đồ ăn nhanh']],
  [/burger|hamburger|fast food/, ['Hamburger', 'Đồ ăn nhanh']],
  [/sushi/, ['Sushi', 'Ẩm thực']],
  [/ice cream|kem\b/, ['Kem', 'Món tráng miệng']],
  [/candy|keo\b|sweet/, ['Kẹo ngọt', 'Món tráng miệng']],
  [/cook|kitchen|nau an|pha che|tra da|nuoc mia|com tam|ca kho|edamame|food/, ['Trò chơi nấu ăn', 'Ẩm thực', 'Nấu ăn']],
  [/viet|tet\b|banh chung|mien tay|nong thon|ca phe sua|tra da|nuoc mia|com tam/, ['Văn hóa Việt Nam', 'Đời sống miền quê']],
  [/christmas|noel|eggnog|santa|giang sinh/, ['Giáng sinh', 'Lễ hội']],
  [/halloween|pumpkin|bi ngo/, ['Halloween', 'Lễ hội']],
  [/flag|quoc ky|world|geography|dia ly/, ['Quốc kỳ', 'Địa lý', 'Bản đồ thế giới']],

  // Settings / Characters
  [/office|deadline|cong so|thang may|van phong|con dau/, ['Văn phòng', 'Công việc', 'Hài hước']],
  [/deal|flash sale|san deal|shop/, ['Săn giảm giá', 'Mua sắm']],
  [/ninja/, ['Ninja', 'Trò chơi hành động']],
  [/knight|hiep si/, ['Hiệp sĩ']],
  [/princess|cong chua/, ['Công chúa']],
  [/hero|sieu anh hung/, ['Siêu anh hùng']],
  [/robot/, ['Robot', 'Khoa học viễn tưởng']],
  [/space|star|planet|alien|vu tru|chom sao/, ['Không gian vũ trụ', 'Khoa học viễn tưởng']],
  [/forest|jungle|island|rung|dao hoang/, ['Rừng xanh', 'Thiên nhiên']],
];

export function buildGameTags(game: GameMeta): string[] {
  const tags: string[] = [];
  const seen = new Set<string>();
  const add = (tag: string) => {
    const clean = tag.trim();
    if (!clean) return;
    // Strictly enforce the user's canonical 764-tag CSV list — never emit old or unlisted tags.
    if (!CANONICAL_GAME_TAG_SET.has(clean)) return;
    const key = clean.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    tags.push(clean);
  };

  const isMulti = Boolean(game.supports4P || game.supports2P || game.category === 'hai-nguoi');
  if (!isMulti || game.supports2P || game.category === 'lop-hoc') {
    add('Chế độ một người');
  }
  if (isMulti) {
    add('Trò chơi nhiều người');
    if (game.supports4P) add('Chế độ bốn người');
    if (game.supports2P || game.category === 'hai-nguoi') add('Chế độ hai người');
    add('Chơi chung một thiết bị');
  }

  // Devices
  add('Chơi trên máy tính');
  if (!game.supports4P) {
    add('Chơi trên điện thoại');
  }

  // Visual style
  if (game.duration.includes('3D') || game.title.includes('3D')) {
    add('Đồ họa 3D');
  } else {
    add('Đồ họa 2D');
  }

  // Category default tags
  for (const catTag of CATEGORY_DEFAULT_TAGS[game.category] ?? []) {
    add(catTag);
  }

  // Content keyword tags
  const hay = normalizeSearchText(`${game.id} ${game.title} ${game.description} ${game.categoryLabel}`);
  for (const [pattern, matched] of KEYWORD_TAG_RULES) {
    if (pattern.test(hay)) {
      for (const m of matched) add(m);
    }
  }

  // Canonical fallbacks so every game always has at least 6 relevant tags
  const fallbacks = [
    'Chơi trên trình duyệt',
    'Không cần cài đặt',
    'Không cần đăng nhập',
    'Trò chơi nền web',
    'Giải trí tức thì',
    'Dễ chơi',
  ];
  for (const fb of fallbacks) {
    if (tags.length >= 6) break;
    add(fb);
  }

  return tags;
}
