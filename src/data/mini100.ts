import type {GameCategory, GameMeta} from '../types';
import {makeUniqueBgTone} from '../components/illustrations/bgSystem';

export type MiniMotif =
  | 'grid'
  | 'target'
  | 'bars'
  | 'circles'
  | 'clock'
  | 'blocks'
  | 'dots'
  | 'maze'
  | 'pipe'
  | 'math'
  | 'shadow'
  | 'pong'
  | 'bird'
  | 'bricks'
  | 'snake'
  | 'golf'
  | 'hoop'
  | 'car'
  | 'rocket'
  | 'stairs'
  | 'rings'
  | 'waves'
  | 'firework'
  | 'domino'
  | 'poly'
  | 'kaleido'
  | 'neon'
  | 'coin'
  | 'dice'
  | 'wheel'
  | 'cards'
  | 'face'
  | 'palette'
  | 'sound'
  | 'arrows'
  | 'pattern'
  | 'button';

export interface Mini100Meta extends GameMeta {
  num: number; // 1..100
  pack: 'reaction' | 'puzzle' | 'arcade' | 'visual' | 'random';
  motif: MiniMotif;
}

type RawEntry = [
  number,
  string,
  string,
  GameCategory,
  'reaction' | 'puzzle' | 'arcade' | 'visual' | 'random',
  MiniMotif,
  string,
  string,
  string,
];

// [num, title, desc, category, pack, motif, scoreUnit, duration, bgTone]
const RAW_100: RawEntry[] = [
  // 1. Reaction Games – Phản xạ (1-20)
  [1, 'Color Tap', 'Chạm vào ô màu được chỉ định càng nhanh càng tốt.', 'phan-xa', 'reaction', 'grid', 'điểm', '30 giây', '#efe9ec'],
  [2, 'Falling Blocks', 'Né những hình vuông rơi xuống liên tục từ trên cao.', 'phan-xa', 'reaction', 'blocks', 'điểm', '30 giây', '#e8edf2'],
  [3, 'Perfect Timing', 'Chạm vào màn hình đúng thời điểm vòng tròn khớp tâm.', 'phan-xa', 'reaction', 'rings', 'điểm', 'Tùy hứng', '#efeae0'],
  [4, 'Light Catcher', 'Bắt những chấm sáng xuất hiện rồi vụt tắt thật nhanh.', 'phan-xa', 'reaction', 'dots', 'điểm', '30 giây', '#e6edf4'],
  [5, 'Stop the Bar', 'Nhấn nút khi thanh chạy lướt qua đúng vùng mục tiêu.', 'phan-xa', 'reaction', 'bars', 'điểm', 'Tùy hứng', '#f0ece4'],
  [6, 'Odd One Out', 'Tìm và chạm nhanh vào hình khác biệt trong lưới.', 'phan-xa', 'reaction', 'grid', 'điểm', '30 giây', '#ebeee7'],
  [7, 'Line Dodger', 'Né các đường thẳng di chuyển cắt ngang sân.', 'phan-xa', 'reaction', 'bars', 'điểm', 'Sinh tồn', '#e8edf2'],
  [8, 'Red Alert', 'Chỉ chạm vào tất cả hình tròn màu đỏ, bỏ qua màu khác.', 'phan-xa', 'reaction', 'circles', 'điểm', '30 giây', '#f3e7e5'],
  [9, 'Safe Zone', 'Giữ quả bóng luôn nằm trong vùng an toàn di động.', 'phan-xa', 'reaction', 'target', 'giây', 'Sinh tồn', '#e8f0eb'],
  [10, 'Quick Touch', 'Chạm liên tục vào các mục tiêu xuất hiện và biến mất.', 'phan-xa', 'reaction', 'target', 'điểm', '25 giây', '#f2ece1'],
  [11, 'Switch Direction', 'Đổi hướng quả bóng đúng lúc để chạm mốc xanh.', 'phan-xa', 'reaction', 'arrows', 'điểm', 'Sinh tồn', '#e7edf0'],
  [12, 'Flying Catch', 'Bắt trọn những vật thể bay ngang qua màn hình.', 'phan-xa', 'reaction', 'dots', 'điểm', '30 giây', '#dcecf2'],
  [13, 'Number Rush', 'Chạm theo đúng thứ tự các con số xuất hiện trên bảng.', 'phan-xa', 'reaction', 'math', 'ms', '1 phút', '#ece9df'],
  [14, 'Shrinking Circle', 'Chạm nhanh vào các vòng tròn trước khi chúng thu hẹp hết.', 'phan-xa', 'reaction', 'rings', 'điểm', 'Sinh tồn', '#f0e9e8'],
  [15, 'Tiny Passage', 'Đưa chấm nhỏ vượt qua từng khe hở di chuyển.', 'phan-xa', 'reaction', 'bird', 'điểm', 'Sinh tồn', '#e4eff2'],
  [16, 'Color Rush', 'Chọn nhanh nút trùng với màu đang hiện trên màn hình.', 'phan-xa', 'reaction', 'palette', 'điểm', '30 giây', '#f2ebe4'],
  [17, 'Color Reaction', 'Chờ màn hình đổi sang xanh rồi chạm nhanh để đo ms.', 'phan-xa', 'reaction', 'button', 'ms', '1 phút', '#e7efe9'],
  [18, 'Flash Touch', 'Chạm trúng ô đang nhấp nháy sáng giữa lưới vuông.', 'phan-xa', 'reaction', 'grid', 'điểm', '30 giây', '#efeae2'],
  [19, 'Stop the Clock', 'Dừng kim đồng hồ đúng vị trí mục tiêu trên mặt số.', 'phan-xa', 'reaction', 'clock', 'điểm', 'Tùy hứng', '#ede8df'],
  [20, 'Danger Tiles', 'Chạm nhanh các ô an toàn, tuyệt đối tránh ô phát sáng.', 'phan-xa', 'reaction', 'grid', 'điểm', '30 giây', '#f4e6e3'],

  // 2. Mini Puzzle – Giải đố (21-40)
  [21, 'Color Connect', 'Nối các cặp điểm cùng màu trên bảng lưới nhỏ.', 'xep-hinh', 'puzzle', 'dots', 'bảng', '1–3 phút', '#eceef2'],
  [22, 'Tiny Blocks', 'Xếp gọn 4 khối màu vào đúng ô trống trên khay.', 'xep-hinh', 'puzzle', 'blocks', 'bảng', '1–3 phút', '#f0ebe2'],
  [23, 'Missing Piece', 'Quan sát quy luật và tìm ô còn thiếu trong khung 3×3.', 'xep-hinh', 'puzzle', 'grid', 'câu', '2 phút', '#e8edf2'],
  [24, 'Rotate & Fit', 'Xoay từng mảnh ghép cho đến khi cả bảng đứng thẳng.', 'xep-hinh', 'puzzle', 'poly', 'bảng', '1–3 phút', '#eaece6'],
  [25, 'Memory Match', 'Lật thẻ tìm đủ các cặp hình hình học giống nhau.', 'xep-hinh', 'puzzle', 'cards', 'cặp', '1–2 phút', '#f1ebe2'],
  [26, 'Number Order', 'Sắp xếp nhanh các con số ngẫu nhiên theo thứ tự tăng dần.', 'xep-hinh', 'puzzle', 'math', 'giây', '1 phút', '#e9edf2'],
  [27, 'Mini Maze', 'Tìm đường từ điểm xuất phát ra khỏi mê cung nhỏ.', 'xep-hinh', 'puzzle', 'maze', 'màn', '1–3 phút', '#e7efe9'],
  [28, 'Color Crush', 'Chạm vào cụm khối cùng màu liền kề để xóa sạch bảng.', 'xep-hinh', 'puzzle', 'blocks', 'điểm', 'Tùy hứng', '#f2e8eb'],
  [29, 'Size Matters', 'Tìm hình có kích thước khác biệt nhẹ giữa nhóm.', 'xep-hinh', 'puzzle', 'circles', 'câu', '1 phút', '#edeae2'],
  [30, 'Ball Path', 'Đặt cầu chuyển hướng để dẫn bóng chạy về đích.', 'xep-hinh', 'puzzle', 'pipe', 'màn', '1–3 phút', '#e6edf2'],
  [31, 'Pipe Puzzle', 'Xoay các đoạn ống nước nối kín từ trái sang phải.', 'xep-hinh', 'puzzle', 'pipe', 'màn', '2–5 phút', '#e5eef0'],
  [32, 'Perfect Fit', 'Chọn đúng mảnh ghép vừa khít với khuôn rỗng bên trên.', 'xep-hinh', 'puzzle', 'poly', 'câu', '1–2 phút', '#f0ece1'],
  [33, 'Flip Finder', 'Tinh mắt tìm duy nhất hình mũi tên bị lật ngược hướng.', 'xep-hinh', 'puzzle', 'arrows', 'câu', '1 phút', '#e8ecee'],
  [34, 'Mirror Match', 'Chạm tô màu nửa phải sao cho đối xứng hoàn hảo nửa trái.', 'xep-hinh', 'puzzle', 'grid', 'màn', '1–3 phút', '#efe9ec'],
  [35, 'Color Spectrum', 'Sắp xếp lại dải ô màu theo đúng thứ tự chuyển sắc.', 'xep-hinh', 'puzzle', 'palette', 'màn', '1–3 phút', '#f2ece5'],
  [36, 'Spot the Mistake', 'Tìm vị trí duy nhất bị sai kết quả trong bảng phép tính.', 'xep-hinh', 'puzzle', 'math', 'câu', '1–2 phút', '#eaeef2'],
  [37, 'Shape Builder', 'Chọn đủ các mảnh hình học để lắp thành hình lớn.', 'xep-hinh', 'puzzle', 'poly', 'màn', '1–3 phút', '#eeeae2'],
  [38, 'No Crossing', 'Đổi vị trí các điểm nối để không còn đường nào cắt nhau.', 'xep-hinh', 'puzzle', 'dots', 'màn', '2–4 phút', '#e6ece8'],
  [39, 'Math Minute', 'Giải thật nhiều phép cộng trừ nhân nhanh trong 60 giây.', 'xep-hinh', 'puzzle', 'math', 'câu', '60 giây', '#e9edf2'],
  [40, 'Shadow Guess', 'Nhìn bóng đen bí ẩn và đoán đúng hình gốc tương ứng.', 'xep-hinh', 'puzzle', 'shadow', 'câu', '1–2 phút', '#efebe3'],

  // 3. Mini Arcade – Arcade (41-60)
  [41, 'Tiny Pong', 'Đánh bóng qua lại cực mượt với đối thủ máy.', 'phan-xa', 'arcade', 'pong', 'điểm', '1–3 phút', '#e7edf2'],
  [42, 'Sky Hopper', 'Điều khiển nhân vật bay vọt qua các khe chướng ngại.', 'phan-xa', 'arcade', 'bird', 'điểm', '1–3 phút', '#dcecf2'],
  [43, 'Brick Break', 'Hứng bóng đập vỡ toàn bộ những hàng gạch màu.', 'phan-xa', 'arcade', 'bricks', 'điểm', '2–5 phút', '#f2eae4'],
  [44, 'Little Snake', 'Chú rắn mini ăn mồi tăng tốc trong khung gọn gàng.', 'phan-xa', 'arcade', 'snake', 'điểm', '1–3 phút', '#e7f0ea'],
  [45, 'Dodge Dot', 'Di chuyển chấm xanh né đám chấm đỏ đang bật nảy.', 'phan-xa', 'arcade', 'dots', 'giây', 'Sinh tồn', '#f2e8e6'],
  [46, 'Pocket Golf', 'Kéo lực và căn góc đưa bóng golf lọt vào lỗ.', 'phan-xa', 'arcade', 'golf', 'lỗ', '1–3 phút', '#e4efe7'],
  [47, 'Hoop Shot', 'Canh lực ném bóng rổ vòng cung gọn gàng qua vành rổ.', 'phan-xa', 'arcade', 'hoop', 'điểm', '1–2 phút', '#f3ece2'],
  [48, 'One Jump', 'Nhảy vượt chướng ngại vật liên hoàn chỉ bằng một nút.', 'phan-xa', 'arcade', 'stairs', 'điểm', 'Sinh tồn', '#ece9e1'],
  [49, 'Star Blaster', 'Lái phi thuyền né và bắn tan những khối thiên thạch.', 'phan-xa', 'arcade', 'rocket', 'điểm', '1–3 phút', '#e3e8f0'],
  [50, 'Falling Down', 'Điều khiển bóng rơi nhanh qua các khoảng hở của sàn.', 'phan-xa', 'arcade', 'bars', 'điểm', 'Sinh tồn', '#e8edf0'],
  [51, 'Mini Hockey', 'Gạt bóng hockey trượt thẳng vào khung thành đối phương.', 'phan-xa', 'arcade', 'pong', 'bàn', '1–3 phút', '#e5eef2'],
  [52, 'Traffic Dash', 'Lách xe qua 3 làn đường tránh chướng ngại vật tới gần.', 'phan-xa', 'arcade', 'car', 'điểm', 'Sinh tồn', '#ecebe6'],
  [53, 'Bounce Box', 'Đỡ bóng nảy giữa các tường để ăn trọn mục tiêu.', 'phan-xa', 'arcade', 'circles', 'điểm', '1–3 phút', '#f0ece4'],
  [54, 'Stair Jumper', 'Nhảy liên tục lên các bậc thang trước khi chúng rơi.', 'phan-xa', 'arcade', 'stairs', 'bậc', 'Sinh tồn', '#e8eee9'],
  [55, 'Ring Flyer', 'Lái máy bay mini bay xuyên qua giữa các vòng sáng.', 'phan-xa', 'arcade', 'rings', 'vòng', '1–3 phút', '#dcebf2'],
  [56, 'Target Pop', 'Ngắm và bắn bi vào các bia mục tiêu đứng yên.', 'phan-xa', 'arcade', 'target', 'điểm', '1–2 phút', '#f2e8e4'],
  [57, 'Push Away', 'Đẩy quả bóng ra xa khỏi vùng đỏ nguy hiểm ở góc sân.', 'phan-xa', 'arcade', 'target', 'giây', 'Sinh tồn', '#f3e7e5'],
  [58, 'Keep It Up', 'Đỡ liên tục không để quả bóng rơi chạm đất.', 'phan-xa', 'arcade', 'circles', 'lần', 'Sinh tồn', '#ebeef2'],
  [59, 'Slice Rush', 'Vuốt dao cắt đôi các hình khối bay ngang màn hình.', 'phan-xa', 'arcade', 'poly', 'điểm', '30 giây', '#f3ece4'],
  [60, 'One Screen Escape', 'Lách qua khối tuần tra và chạm tới cửa thoát màu xanh.', 'phan-xa', 'arcade', 'maze', 'màn', '1–3 phút', '#e7efe9'],

  // 4. Color & Visual – Màu sắc và hình ảnh (61-80)
  [61, 'Color Shift', 'Chạm để chuyển đổi mượt mà qua hàng loạt bảng màu dịu.', 'vo-tri', 'visual', 'palette', 'lần', 'Vô hạn', '#efeae2'],
  [62, 'Color Oddity', 'Tìm duy nhất ô màu hơi khác sắc độ giữa 9 ô vuông.', 'xep-hinh', 'visual', 'grid', 'cấp', '1–3 phút', '#ebeef0'],
  [63, 'Mix It', 'Khuấy xoáy ngón tay trực tiếp trong chén màu hoặc chỉnh thanh tỉ lệ pha màu.', 'vo-tri', 'visual', 'palette', 'màu', 'Vô hạn', '#f2ebe6'],
  [64, 'Light to Dark', 'Xếp lại 5 sắc độ từ sáng nhất tới tối nhất thật chuẩn.', 'xep-hinh', 'visual', 'bars', 'màn', '1–2 phút', '#ece9e2'],
  [65, 'Glow Chaser', 'Đuổi theo và chạm vào đốm sáng đang lướt để lại vệt màu.', 'phan-xa', 'visual', 'dots', 'điểm', '30 giây', '#e2e8f0'],
  [66, 'Ripple Touch', 'Chạm lên mặt nước màu tạo những vòng sóng lan tỏa êm dịu.', 'vo-tri', 'visual', 'waves', 'sóng', 'Vô hạn', '#dfecf2'],
  [67, 'Circle Wave', 'Gõ nhịp tạo hàng loạt vòng tròn đồng tâm nở rộng.', 'vo-tri', 'visual', 'rings', 'vòng', 'Vô hạn', '#e8eef2'],
  [68, 'Color Eraser', 'Vuốt xóa sạch các ô màu rực rỡ cho đến khi trắng tinh.', 'vo-tri', 'visual', 'grid', 'ô', 'Xả stress', '#f2ede6'],
  [69, 'Beat the Color', 'Chạm vào hình đúng thời điểm nó đổi sang màu mục tiêu.', 'phan-xa', 'visual', 'circles', 'điểm', '30 giây', '#efe9ec'],
  [70, 'Perfect Circles', 'Chạm đúng nhịp để xếp các vòng tròn đồng tâm đẹp mắt.', 'vo-tri', 'visual', 'rings', 'điểm', 'Tùy hứng', '#ebeae4'],
  [71, 'Firework Pop', 'Chạm bất kỳ đâu trên bầu trời đêm để bắn pháo hoa rực rỡ.', 'vo-tri', 'visual', 'firework', 'pháo', 'Vô hạn', '#dfe6ee'],
  [72, 'Particle Play', 'Dẫn dắt hàng chục hạt phát sáng bay lượn theo tay bạn.', 'vo-tri', 'visual', 'dots', 'lần', 'Vô hạn', '#e1e7f0'],
  [73, 'Domino Effect', 'Chạm quân đầu tiên để ngắm cả dãy domino đổ rào rào.', 'vo-tri', 'visual', 'domino', 'lượt', 'Xả stress', '#f0ebe2'],
  [74, 'Polygon Spin', 'Vẩy ngón tay xoay vòng đa giác có quán tính và kéo nắn cánh thành ngôi sao.', 'vo-tri', 'visual', 'poly', 'vòng', 'Vô hạn', '#e9edf2'],
  [75, 'Color Harmony', 'Ghép cặp hai màu hòa hợp nhất từ bảng sắc độ gợi ý.', 'xep-hinh', 'visual', 'palette', 'câu', '1–2 phút', '#f1ece5'],
  [76, 'Kaleido', 'Vẽ một nét duy nhất tạo ngay kính vạn hoa 8 cánh đối xứng.', 'vo-tri', 'visual', 'kaleido', 'nét', 'Vô hạn', '#e9e6f0'],
  [77, 'Bouncy Colors', 'Thả thêm hàng loạt bóng màu nảy va chạm vui mắt.', 'vo-tri', 'visual', 'circles', 'bóng', 'Vô hạn', '#edf0ea'],
  [78, 'Fill the Screen', 'Chọn màu lan tỏa để phủ kín toàn bộ bảng trong ít bước.', 'xep-hinh', 'visual', 'grid', 'bảng', '1–3 phút', '#f0e9e4'],
  [79, 'Neon Draw', 'Vẽ những đường sáng neon rực rỡ trên nền tối mượt mà.', 'vo-tri', 'visual', 'neon', 'nét', 'Vô hạn', '#dce4ed'],
  [80, 'Shape Dissolve', 'Chạm vào các khối hình để làm chúng tan thành bụi màu.', 'vo-tri', 'visual', 'blocks', 'khối', 'Xả stress', '#f2ebe6'],

  // 5. Random & Silly – Ngẫu nhiên và vui nhộn (81-100)
  [81, 'Heads or Tails', 'Tung đồng xu kim loại xem Ngửa hay Sấp để hết phân vân.', 'may-rui', 'random', 'coin', 'lượt', 'Tùy hứng', '#f3ede0'],
  [82, 'Dice Roll', 'Tung từ 1 đến 3 viên xúc xắc với tổng điểm lưu lại.', 'may-rui', 'random', 'dice', 'lượt', 'Tùy hứng', '#efeae2'],
  [83, 'Lucky Wheel', 'Quay vòng quay sắc màu xem hôm nay vận may ghé ô nào.', 'may-rui', 'random', 'wheel', 'lượt', 'Tùy hứng', '#f2ece1'],
  [84, 'Pick One', 'Xáo trộn và rút ngẫu nhiên một trong bốn thẻ bí ẩn.', 'may-rui', 'random', 'cards', 'lượt', 'Tùy hứng', '#e9edf2'],
  [85, 'Shape Generator', 'Kéo tự do từng hình khối để tự sắp xếp bố cục Bauhaus hoặc bấm tạo mẫu mới.', 'vo-tri', 'random', 'poly', 'hình', 'Vô hạn', '#eeeae2'],
  [86, 'Mood Face', 'Kéo trực tiếp nét miệng và lông mày trên mặt để nặn mọi biểu cảm hài hước.', 'vo-tri', 'random', 'face', 'mặt', 'Vô hạn', '#f4ece6'],
  [87, 'Random Palette', 'Sinh bảng 5 màu hài hòa ngẫu nhiên kèm mã hex sao chép nhanh.', 'vo-tri', 'random', 'palette', 'bảng', 'Vô hạn', '#efebe5'],
  [88, 'Sound Button', 'Bộ 8 nút âm thanh vui nhộn tạo tiếng tít, boing, vỗ tay.', 'vo-tri', 'random', 'sound', 'lần', 'Vô hạn', '#e8eef0'],
  [89, 'More or Less', 'Đoán nhanh bên trái hay bên phải có nhiều chấm tròn hơn.', 'phan-xa', 'random', 'dots', 'câu', '1 phút', '#ece9e2'],
  [90, 'Biggest Wins', 'Nhanh mắt chạm đúng vật thể lớn nhất trong 5 hình.', 'phan-xa', 'random', 'circles', 'câu', '1 phút', '#f0ece4'],
  [91, 'Arrow Guess', 'Đoán trước hướng mũi tên sắp hiện ra để giữ chuỗi thắng.', 'may-rui', 'random', 'arrows', 'chuỗi', 'Tùy hứng', '#e8edf2'],
  [92, 'Mystery Button', 'Bấm một nút bí ẩn để đón loạt hiệu ứng kỳ quặc ngẫu nhiên.', 'vo-tri', 'random', 'button', 'lần', 'Vô hạn', '#f2e8e4'],
  [93, 'Weird Shapes', 'Kéo nặn đất sét bằng ngón tay hoặc từng điểm neo để tạo hình uốn lượn tùy thích.', 'vo-tri', 'random', 'poly', 'hình', 'Vô hạn', '#ebeae4'],
  [94, 'Count It', 'Chớp mắt nhìn các hình hiện lên rồi đoán đúng số lượng.', 'xep-hinh', 'random', 'dots', 'câu', '1–2 phút', '#e9eee9'],
  [95, 'Motion Spot', 'Tìm duy nhất hình đang chuyển động khác nhịp cả nhóm.', 'phan-xa', 'random', 'circles', 'câu', '1 phút', '#e8eef2'],
  [96, 'Yes or No', 'Lưỡng lự mãi? Hỏi một câu rồi để thẻ trả lời giúp bạn.', 'may-rui', 'random', 'cards', 'lần', 'Tùy hứng', '#f1ebe4'],
  [97, 'Silhouette', 'Đoán tên đồ vật hoặc con vật giấu sau chiếc bóng đen.', 'xep-hinh', 'random', 'shadow', 'câu', '1–2 phút', '#edeae2'],
  [98, 'Face Factory', 'Kéo di chuyển vị trí mắt, miệng, kính, mũ ngay trên mặt hoặc đổi kiểu bá đạo.', 'vo-tri', 'random', 'face', 'mặt', 'Vô hạn', '#f5ede6'],
  [99, 'Pattern Pop', 'Kéo trượt mượt mà các họa tiết chấm bi, sọc chéo, caro hoặc chạm đổi mẫu.', 'vo-tri', 'random', 'pattern', 'mẫu', 'Vô hạn', '#eaece8'],
  [100, 'Surprise Me', 'Kéo dẫn vùng tỏa sáng rực rỡ theo ngón tay và chạm tạo vụ nổ bất ngờ.', 'vo-tri', 'random', 'firework', 'lần', 'Vô hạn', '#e8e6f0'],
];

const CATEGORY_LABEL: Record<GameCategory, string> = {
  'vo-tri': 'Vô tri',
  asmr: 'ASMR',
  'phan-xa': 'Phản xạ',
  'xep-hinh': 'Trí tuệ',
  'may-rui': 'May rủi',
  'hai-nguoi': '2 người',
  'lop-hoc': 'Cho lớp học',
};

export const MINI_100_GAMES: Mini100Meta[] = RAW_100.map(
  ([num, title, desc, category, pack, motif, scoreUnit, duration]) => ({
    id: `m-${String(num).padStart(3, '0')}`,
    num,
    title,
    description: desc,
    howToPlay: desc,
    category,
    categoryLabel: CATEGORY_LABEL[category],
    duration,
    scoreUnit,
    scoreDirection: scoreUnit === 'ms' || num === 26 ? 'lower' : 'higher',
    bgTone: makeUniqueBgTone(38 + num),
    pack,
    motif,
  }),
);

export const MINI_100_MAP = new Map<string, Mini100Meta>(
  MINI_100_GAMES.map((g) => [g.id, g]),
);
