import type {GameMeta} from '../types';

const CREDIT_PLAYPAGER = 'playpager.com';

/**
 * 7 trò chơi HTML5 cổ điển nhúng trực tiếp từ playpager.com/embed/.
 */
export const PLAYPAGER_EMBED_GAMES: GameMeta[] = [
  {
    id: 'ext-pp-chess',
    title: 'Cờ Vua Playpager',
    category: 'hai-nguoi',
    categoryLabel: '2 người',
    duration: 'Web ngoài',
    description:
      'Bàn cờ vua cổ điển gọn gàng từ Playpager với tùy chọn đấu với máy theo nhiều cấp độ hoặc chơi 2 người luân phiên trên cùng màn hình.',
    howToPlay:
      'Chạm quân cờ để xem các ô đi hợp lệ rồi chọn ô đích. Có thể đổi chế độ đấu máy hoặc 2 người trong cài đặt bàn cờ.',
    scoreUnit: 'ván',
    scoreDirection: 'higher',
    bgTone: '#efe8db',
    externalUrl: 'https://playpager.com/embed/chess/index.html',
    sourceLabel: CREDIT_PLAYPAGER,
    collectionCredit: CREDIT_PLAYPAGER,
    supports2P: true,
  },
  {
    id: 'ext-pp-sudoku',
    title: 'Sudoku Playpager',
    category: 'xep-hinh',
    categoryLabel: 'Trí tuệ',
    duration: 'Web ngoài',
    description:
      'Bảng số Sudoku 9×9 kinh điển với nhiều mức độ từ dễ đến khó, hỗ trợ ghi chú số nháp và kiểm tra lỗi nhanh.',
    howToPlay:
      'Điền các số từ 1 đến 9 sao cho mỗi hàng, mỗi cột và mỗi ô vuông 3×3 không bị trùng số.',
    scoreUnit: 'ván',
    scoreDirection: 'higher',
    bgTone: '#e8eef3',
    externalUrl: 'https://playpager.com/embed/sudoku/index.html',
    sourceLabel: CREDIT_PLAYPAGER,
    collectionCredit: CREDIT_PLAYPAGER,
  },
  {
    id: 'ext-pp-solitaire',
    title: 'Xếp Bài Solitaire',
    category: 'xep-hinh',
    categoryLabel: 'Trí tuệ',
    duration: 'Web ngoài',
    description:
      'Trò chơi xếp bài Klondike Solitaire quen thuộc trên bàn nỉ xanh, giao diện thoáng mắt, kéo thả mượt mà bằng chuột hoặc chạm.',
    howToPlay:
      'Sắp xếp các lá bài theo thứ tự giảm dần xen kẽ màu đỏ – đen ở dưới và gom dần từ Át lên Già theo từng chất ở bốn ô trên cùng.',
    scoreUnit: 'điểm',
    scoreDirection: 'higher',
    bgTone: '#e5efe9',
    externalUrl: 'https://playpager.com/embed/solitaire/index.html',
    sourceLabel: CREDIT_PLAYPAGER,
    collectionCredit: CREDIT_PLAYPAGER,
  },
  {
    id: 'ext-pp-cubes',
    title: 'Xếp Khối Cubes',
    category: 'xep-hinh',
    categoryLabel: 'Trí tuệ',
    duration: 'Web ngoài',
    description:
      'Ghép và xoay các khối lập phương màu sắc vào đúng vị trí để hoàn thành câu đố không gian vừa thư giãn vừa thử thách trí óc.',
    howToPlay:
      'Chọn và kéo từng khối hình để lắp khít khung mục tiêu hoặc ăn trọn hàng/cột theo luật từng màn chơi.',
    scoreUnit: 'điểm',
    scoreDirection: 'higher',
    bgTone: '#eceaf4',
    externalUrl: 'https://playpager.com/embed/cubes/index.html',
    sourceLabel: CREDIT_PLAYPAGER,
    collectionCredit: CREDIT_PLAYPAGER,
  },
  {
    id: 'ext-pp-wordpuzzle',
    title: 'Đố Chữ Word Puzzle',
    category: 'xep-hinh',
    categoryLabel: 'Trí tuệ',
    duration: 'Web ngoài',
    description:
      'Trò chơi ghép chữ tiếng Anh nhẹ nhàng giúp luyện vốn từ và khả năng quan sát qua các ô chữ đan xen.',
    howToPlay:
      'Chọn hoặc sắp xếp các chữ cái thành từ tiếng Anh có nghĩa để ghi điểm và mở khóa thêm nhiều ô chữ.',
    scoreUnit: 'điểm',
    scoreDirection: 'higher',
    bgTone: '#f3ede1',
    externalUrl: 'https://playpager.com/embed/wordpuzzle/index.html',
    sourceLabel: CREDIT_PLAYPAGER,
    collectionCredit: CREDIT_PLAYPAGER,
  },
  {
    id: 'ext-pp-checkers',
    title: 'Cờ Đam Checkers',
    category: 'hai-nguoi',
    categoryLabel: '2 người',
    duration: 'Web ngoài',
    description:
      'Bàn cờ đam 8×8 cổ điển với luật nhảy ăn quân liên hoàn và phong hậu khi chạm hàng cuối. Hỗ trợ đấu máy hoặc 2 người.',
    howToPlay:
      'Di chuyển quân chéo về phía trước vào ô trống tối màu; nhảy qua quân đối thủ để ăn quân và phong Vua ở hàng cuối.',
    scoreUnit: 'ván',
    scoreDirection: 'higher',
    bgTone: '#f1ebe4',
    externalUrl: 'https://playpager.com/embed/checkers/index.html',
    sourceLabel: CREDIT_PLAYPAGER,
    collectionCredit: CREDIT_PLAYPAGER,
    supports2P: true,
  },
  {
    id: 'ext-pp-reversi',
    title: 'Cờ Lật Reversi',
    category: 'hai-nguoi',
    categoryLabel: '2 người',
    duration: 'Web ngoài',
    description:
      'Cờ lật Othello / Reversi chiến thuật trên bàn cờ xanh lá: kẹp quân đối phương để lật màu hàng loạt chỉ trong một nước đi.',
    howToPlay:
      'Đặt quân của bạn sao cho kẹp ít nhất một quân đối phương theo hàng ngang, dọc hoặc chéo để lật chúng thành màu của bạn.',
    scoreUnit: 'ván',
    scoreDirection: 'higher',
    bgTone: '#e6efe7',
    externalUrl: 'https://playpager.com/embed/reversi/index.html',
    sourceLabel: CREDIT_PLAYPAGER,
    collectionCredit: CREDIT_PLAYPAGER,
    supports2P: true,
  },
];

export const EXTERNAL_PLAYPAGER_MAP = new Map(
  PLAYPAGER_EMBED_GAMES.map((g, i) => [g.id, {meta: g, index: i}]),
);
