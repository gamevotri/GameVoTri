import type {GameCategory} from '../types';
import {makeUniqueBgTone} from '../components/illustrations/bgSystem';
import type {Mini100Meta, MiniMotif} from './mini100';

export type Pack2Key = 'reflex2' | 'physics' | 'logic' | 'drawing' | 'toys';

export interface Mini200Meta extends Omit<Mini100Meta, 'pack'> {
  pack: Pack2Key;
}

type Raw2 = [number, string, string, GameCategory, Pack2Key, MiniMotif, string, string, string];

const RAW_200: Raw2[] = [
  // 6. Reaction & Reflex – Phản xạ (101–120)
  [101, 'Quick Draw', 'Chạm vào màn hình ngay khi tín hiệu vàng xuất hiện.', 'phan-xa', 'reflex2', 'button', 'ms', '1 phút', '#f2ece1'],
  [102, 'Tap the Beat', 'Chạm đúng theo những nhịp tròn xuất hiện ngẫu nhiên.', 'phan-xa', 'reflex2', 'rings', 'điểm', '30 giây', '#ebeaf2'],
  [103, 'Color Signal', 'Chỉ chạm khi màu tín hiệu được yêu cầu hiện lên.', 'phan-xa', 'reflex2', 'palette', 'điểm', '30 giây', '#efe9ec'],
  [104, 'Blink Blink', 'Ghi nhớ nhanh vị trí các ô vừa nhấp nháy rồi chạm lại.', 'phan-xa', 'reflex2', 'grid', 'cấp', '1–2 phút', '#e8edf2'],
  [105, 'Fast Fingers', 'Chạm liên tục vào nút đỏ trong 10 giây càng nhiều càng tốt.', 'phan-xa', 'reflex2', 'button', 'lần', '10 giây', '#f3e7e5'],
  [106, "Don't Touch Blue", 'Chạm vào mọi ô màu khác, tuyệt đối tránh ô xanh dương.', 'phan-xa', 'reflex2', 'grid', 'điểm', '30 giây', '#e5eef5'],
  [107, 'Red Light', 'Tăng tốc khi xanh lá, dừng ngay tay khi màn hình đổi đỏ.', 'phan-xa', 'reflex2', 'circles', 'điểm', 'Sinh tồn', '#f4e6e3'],
  [108, 'Tiny Reflex', 'Chạm nhanh vào mục tiêu bé xíu xuất hiện bất ngờ.', 'phan-xa', 'reflex2', 'target', 'điểm', '25 giây', '#efeae2'],
  [109, 'Follow Me', 'Chạm lặp lại đúng theo chuỗi ô vừa sáng đèn.', 'phan-xa', 'reflex2', 'grid', 'cấp', '1–3 phút', '#e8eee9'],
  [110, 'Instant Match', 'Chọn thật nhanh hình giống hệt mẫu đang hiện bên trên.', 'phan-xa', 'reflex2', 'poly', 'điểm', '30 giây', '#f0ece4'],
  [111, 'Flash Count', 'Đếm chính xác số lần ô vuông nhấp nháy sáng.', 'phan-xa', 'reflex2', 'math', 'câu', '1–2 phút', '#ece9e1'],
  [112, 'Tap or Skip', 'Nhấn Chạm với hình tròn xanh, Bỏ qua với hình vuông đỏ.', 'phan-xa', 'reflex2', 'cards', 'điểm', '30 giây', '#e8edf2'],
  [113, 'Fast Switch', 'Đổi ngay hướng mũi tên đúng theo tín hiệu vừa hiện.', 'phan-xa', 'reflex2', 'arrows', 'điểm', '30 giây', '#e7efe9'],
  [114, 'Catch the Dot', 'Chạm trúng chấm tròn đang chạy liên tục quanh sân.', 'phan-xa', 'reflex2', 'dots', 'điểm', '30 giây', '#f2ece1'],
  [115, 'Stop & Go', 'Giữ nút chạy khi đèn xanh, nhả tay ngay khi đèn đỏ.', 'phan-xa', 'reflex2', 'bars', 'm', 'Sinh tồn', '#e8f0eb'],
  [116, 'Which One First', 'Quan sát hai chấm và chọn đúng bên sáng lên trước.', 'phan-xa', 'reflex2', 'dots', 'câu', '1 phút', '#eeeae2'],
  [117, 'Tiny Target', 'Bắn trúng tâm mục tiêu thu nhỏ dần sau mỗi phát.', 'phan-xa', 'reflex2', 'target', 'điểm', 'Tùy hứng', '#f2e8e4'],
  [118, 'Double Tap', 'Chạm đúp thật nhanh hai lần mỗi khi biểu tượng bật lên.', 'phan-xa', 'reflex2', 'rings', 'điểm', '25 giây', '#f1ebe2'],
  [119, 'Quick Sequence', 'Bấm thật nhanh chuỗi ký hiệu mũi tên xuất hiện trên màn hình.', 'phan-xa', 'reflex2', 'arrows', 'chuỗi', '30 giây', '#e9edf2'],
  [120, 'Wait for It', 'Kiên nhẫn đợi tín hiệu xanh rồi mới nhấn nút.', 'phan-xa', 'reflex2', 'clock', 'ms', '1 phút', '#ecebe4'],

  // 7. Physics & Motion – Vật lý và chuyển động (121–140)
  [121, 'Ball Balance', 'Nghiêng thanh gỗ giữ quả bóng thăng bằng càng lâu càng tốt.', 'phan-xa', 'physics', 'bars', 'giây', 'Sinh tồn', '#efeae2'],
  [122, 'Gravity Flip', 'Chạm để đảo chiều trọng lực đưa bóng luồn qua cột.', 'phan-xa', 'physics', 'arrows', 'điểm', 'Sinh tồn', '#e6edf2'],
  [123, 'Pendulum', 'Canh thả con lắc rơi trúng chính giữa mục tiêu xanh.', 'phan-xa', 'physics', 'clock', 'điểm', 'Tùy hứng', '#f0ece4'],
  [124, 'Stack It', 'Thả đúng nhịp để xếp chồng các khối gỗ cao nhất có thể.', 'phan-xa', 'physics', 'blocks', 'tầng', 'Tùy hứng', '#ede8df'],
  [125, 'Domino Drop', 'Bày thêm quân rồi gõ đổ chuỗi domino nối tiếp nhau.', 'vo-tri', 'physics', 'domino', 'quân', 'Vô hạn', '#f2ebe2'],
  [126, 'Balloon Float', 'Thổi gió nhẹ giữ quả bóng bay lơ lửng né chướng ngại.', 'phan-xa', 'physics', 'circles', 'giây', 'Sinh tồn', '#dcecf2'],
  [127, 'Magnet Mania', 'Kéo nam châm hút gom toàn bộ các bi sắt nhỏ vào vòng.', 'vo-tri', 'physics', 'dots', 'bi', 'Vô hạn', '#e8edf2'],
  [128, 'Tiny Cannon', 'Chỉnh góc bắn đại bác nhỏ đưa bi trúng bia đỏ.', 'phan-xa', 'physics', 'target', 'điểm', 'Tùy hứng', '#f2e8e4'],
  [129, 'Swing Shot', 'Thả bóng đúng lúc khi dây văng hướng về rổ.', 'phan-xa', 'physics', 'hoop', 'điểm', 'Tùy hứng', '#f3ece2'],
  [130, 'Water Drop', 'Nghiêng hứng các giọt nước rơi gọn vào chiếc cốc.', 'phan-xa', 'physics', 'waves', 'giọt', '30 giây', '#dfecf2'],
  [131, 'Rolling Ring', 'Lăn chiếc vòng uốn lượn vượt dốc mà không trượt khỏi đường.', 'phan-xa', 'physics', 'rings', 'điểm', 'Sinh tồn', '#eaece6'],
  [132, 'Box Balance', 'Thả các hộp vuông chồng lên bệ gỗ không để nghiêng đổ.', 'xep-hinh', 'physics', 'blocks', 'hộp', 'Tùy hứng', '#f1ebe2'],
  [133, 'Bubble Physics', 'Chạm tạo hàng loạt bong bóng nổi va chạm mềm mại.', 'vo-tri', 'physics', 'circles', 'bóng', 'Vô hạn', '#e4eff2'],
  [134, 'Spring Bounce', 'Kéo nén lò xo xuống bằng ngón tay rồi thả để bắn bóng lên cao ăn vòng sáng.', 'phan-xa', 'physics', 'bars', 'điểm', 'Tùy hứng', '#ebeef2'],
  [135, 'Gravity Maze', 'Vuốt trượt trực tiếp trên bảng mê cung để đổi chiều trọng lực đưa bi về đích.', 'xep-hinh', 'physics', 'maze', 'màn', '1–3 phút', '#e7efe9'],
  [136, 'Pendulum Swing', 'Kéo nhẹ và thả để ngắm con lắc đung đưa nhịp nhàng.', 'vo-tri', 'physics', 'clock', 'nhịp', 'Vô hạn', '#f0ece4'],
  [137, 'Magnetic Balls', 'Hút và đẩy đàn bóng màu quay quanh con trỏ của bạn.', 'vo-tri', 'physics', 'dots', 'lần', 'Vô hạn', '#e6ebf2'],
  [138, 'Rolling Dice', 'Lăn xúc xắc vật lý xem tổng điểm xoay ra trên mặt bàn.', 'may-rui', 'physics', 'dice', 'lượt', 'Tùy hứng', '#efeae2'],
  [139, 'Tiny Seesaw', 'Đặt thêm trọng lượng để cân bằng chiếc bập bênh tí hon.', 'xep-hinh', 'physics', 'bars', 'màn', '1–2 phút', '#f2ece1'],
  [140, 'Chain Reaction', 'Chạm tạo một vòng nổ lan truyền dây chuyền phá hết bóng.', 'vo-tri', 'physics', 'firework', 'bóng', '1–2 phút', '#dfe6ee'],

  // 8. Logic & Observation – Quan sát và logic (141–160)
  [141, 'Spot the Shadow', 'Chọn hình màu khớp chính xác với chiếc bóng đen phía trên.', 'xep-hinh', 'logic', 'shadow', 'câu', '1–2 phút', '#efebe3'],
  [142, 'Hidden Number', 'Tinh mắt tìm con số đang ẩn lẫn giữa bảng ký tự.', 'xep-hinh', 'logic', 'math', 'câu', '1–2 phút', '#e8edf2'],
  [143, 'Color Sequence', 'Ghi nhớ chuỗi màu sáng đèn và bấm lại thật chuẩn.', 'xep-hinh', 'logic', 'palette', 'cấp', '1–3 phút', '#f2ebe6'],
  [144, 'Shape Sequence', 'Nhớ đúng thứ tự các hình vừa lướt qua rồi chọn lại.', 'xep-hinh', 'logic', 'poly', 'cấp', '1–3 phút', '#eaece6'],
  [145, 'Find the Center', 'Chạm chính xác vào điểm tâm giữa của hình tròn.', 'xep-hinh', 'logic', 'target', 'điểm', 'Tùy hứng', '#f0ece4'],
  [146, 'Count the Dots', 'Nhìn nhanh bảng chấm tròn rồi chọn đúng số lượng.', 'xep-hinh', 'logic', 'dots', 'câu', '1–2 phút', '#ece9e2'],
  [147, 'Which Is Different', 'Tìm duy nhất hình khác biệt về màu sắc hoặc góc xoay.', 'xep-hinh', 'logic', 'grid', 'câu', '1–2 phút', '#ebeef0'],
  [148, 'Broken Pattern', 'Chỉ ra ô duy nhất làm hỏng quy luật họa tiết.', 'xep-hinh', 'logic', 'pattern', 'câu', '1–2 phút', '#f1ebe4'],
  [149, 'Tiny Sudoku', 'Hoàn thành bảng Sudoku mini 4×4 không trùng hàng cột.', 'xep-hinh', 'logic', 'grid', 'bảng', '2–4 phút', '#e9edf2'],
  [150, 'Number Pair', 'Chọn hai ô số có tổng bằng đúng con số mục tiêu.', 'xep-hinh', 'logic', 'math', 'cặp', '1–3 phút', '#eaeef2'],
  [151, 'Hidden Object', 'Quét mắt tìm ngôi sao nhỏ giấu giữa đám hình khối.', 'xep-hinh', 'logic', 'shadow', 'màn', '1–2 phút', '#eeeae2'],
  [152, 'Shape Rotation', 'Chọn hình đúng sau khi xoay 90° theo chiều kim đồng hồ.', 'xep-hinh', 'logic', 'poly', 'câu', '1–2 phút', '#e8ecee'],
  [153, 'Same or Not', 'So sánh thật nhanh xem hai bảng màu có giống hệt nhau không.', 'xep-hinh', 'logic', 'cards', 'câu', '1 phút', '#f2ece5'],
  [154, 'Missing Color', 'Tìm màu còn thiếu để hoàn thiện dải cầu vồng 5 ô.', 'xep-hinh', 'logic', 'palette', 'câu', '1 phút', '#f0e9ec'],
  [155, 'Line Count', 'Đếm nhanh xem có bao nhiêu đoạn thẳng trong khung hình.', 'xep-hinh', 'logic', 'bars', 'câu', '1 phút', '#e8edf2'],
  [156, 'Which Is Closer', 'Chọn chấm nằm gần điểm đỏ mục tiêu hơn.', 'xep-hinh', 'logic', 'dots', 'câu', '1 phút', '#e7efe9'],
  [157, 'Tiny Riddle', 'Đọc câu đố mẹo ngắn tiếng Việt và chọn đáp án đúng.', 'xep-hinh', 'logic', 'cards', 'câu', '1–2 phút', '#f2ede4'],
  [158, 'Order Matters', 'Chạm lần lượt các hình từ nhỏ nhất tới lớn nhất.', 'xep-hinh', 'logic', 'circles', 'màn', '1–2 phút', '#ece9e2'],
  [159, 'Pattern Memory', 'Ghi nhớ 3 giây rồi tô lại đúng họa tiết ô vuông.', 'xep-hinh', 'logic', 'grid', 'cấp', '1–3 phút', '#eaece8'],
  [160, 'Find the Exit', 'Lần theo đường trống từ ô xuất phát ra cửa thoát xanh.', 'xep-hinh', 'logic', 'maze', 'màn', '1–3 phút', '#e6eee9'],

  // 9. Drawing & Interaction – Vẽ và tương tác (161–180)
  [161, 'One Line', 'Kéo vẽ một nét liên tục nối đủ các điểm không nhấc tay.', 'vo-tri', 'drawing', 'neon', 'hình', 'Tùy hứng', '#eaeef2'],
  [162, 'Draw a Circle', 'Vẽ một vòng tròn tay không và xem điểm độ tròn (%).', 'phan-xa', 'drawing', 'rings', '%', 'Tùy hứng', '#f0ece4'],
  [163, 'Pixel Painter', 'Chạm tô màu từng ô vuông tạo bức tranh pixel nhỏ xinh.', 'vo-tri', 'drawing', 'grid', 'ô', 'Vô hạn', '#efeae2'],
  [164, 'Neon Trace', 'Vẽ tô dọc theo đường sáng neon trên nền tối mượt mà.', 'vo-tri', 'drawing', 'neon', 'nét', 'Vô hạn', '#dce4ed'],
  [165, 'Connect the Stars', 'Chạm nối các ngôi sao theo thứ tự số thành chòm sao.', 'xep-hinh', 'drawing', 'firework', 'chòm', '1–2 phút', '#dfe6ee'],
  [166, 'Dot Art', 'Chạm rải từng chấm màu tròn tạo tranh điểm họa.', 'vo-tri', 'drawing', 'dots', 'chấm', 'Vô hạn', '#f2ede6'],
  [167, 'Shape Scribble', 'Kéo chuột vẽ tự do bằng những hình tam giác, tròn, vuông.', 'vo-tri', 'drawing', 'poly', 'hình', 'Vô hạn', '#f1ebe4'],
  [168, 'Mirror Drawing', 'Vẽ một nét bên trái, nửa phải tự động vẽ đối xứng tức thì.', 'vo-tri', 'drawing', 'kaleido', 'nét', 'Vô hạn', '#e9e6f0'],
  [169, 'Color Splash', 'Chạm tạo từng vết màu nước loang rộng trên giấy trắng.', 'vo-tri', 'drawing', 'waves', 'vệt', 'Vô hạn', '#f2ebe6'],
  [170, 'Line Art', 'Kéo thả nối các đường thẳng sắc nét tối giản.', 'vo-tri', 'drawing', 'bars', 'nét', 'Vô hạn', '#edeae4'],
  [171, 'Erase the Picture', 'Chà xóa lớp phủ xám để hé lộ bức tranh rực rỡ bên dưới.', 'asmr', 'drawing', 'pattern', '%', 'Xả stress', '#e8edf2'],
  [172, 'Tiny Mosaic', 'Tô từng ô khảm sắc màu ghép nên bức tranh mini.', 'vo-tri', 'drawing', 'grid', 'ô', 'Vô hạn', '#f2ece1'],
  [173, 'Finger Paint', 'Vẽ màu mượt mà tự do với bảng cọ ấm áp.', 'vo-tri', 'drawing', 'palette', 'nét', 'Vô hạn', '#f4efe6'],
  [174, 'Wave Maker', 'Kéo tạo những đường sóng uốn lượn đầy màu sắc.', 'vo-tri', 'drawing', 'waves', 'sóng', 'Vô hạn', '#dfecf2'],
  [175, 'Circle Painter', 'Vẽ liên hoàn những vòng tròn nhiều kích cỡ chồng lên nhau.', 'vo-tri', 'drawing', 'circles', 'vòng', 'Vô hạn', '#ecebe6'],
  [176, 'Pixel Flip', 'Chạm lật trắng/đen từng ô pixel để sáng tạo ký hiệu.', 'vo-tri', 'drawing', 'grid', 'ô', 'Vô hạn', '#eaece8'],
  [177, 'Cut the Shape', 'Vuốt lưỡi dao ngang màn hình để chém tách các khối hình đúng theo góc cắt.', 'asmr', 'drawing', 'blocks', 'mảnh', 'Xả stress', '#f2e8e4'],
  [178, 'Line Connect', 'Nối lần lượt các chấm 1 → 8 để hoàn thành đường viền.', 'xep-hinh', 'drawing', 'dots', 'hình', '1–2 phút', '#e6eee9'],
  [179, 'Random Doodle', 'Kéo uốn các nút thắt trên dây màu trừu tượng để tự nắn nét nghệ thuật riêng.', 'vo-tri', 'drawing', 'neon', 'tranh', 'Vô hạn', '#efeae2'],
  [180, 'Color Fill', 'Chọn màu rồi chạm đổ kín từng ô bảng vuông.', 'vo-tri', 'drawing', 'palette', 'ô', 'Vô hạn', '#f1ebe6'],

  // 10. Silly & Mini Toys – Trò chơi vui nhộn (181–200)
  [181, 'Button Masher', 'Bấm điên cuồng chiếc nút tròn để xem số nhảy liên tục.', 'vo-tri', 'toys', 'button', 'lần', 'Vô hạn', '#f3e7e5'],
  [182, 'Satisfying Click', 'Chạm 4 nút cơ học với 4 âm thanh tách giòn khác nhau.', 'asmr', 'toys', 'button', 'lần', 'Vô hạn', '#ebe8e0'],
  [183, 'Pop Pop Pop', 'Bắn vỡ liên tục các bong bóng màu bật lên trên màn hình.', 'asmr', 'toys', 'circles', 'bóng', 'Vô hạn', '#e4eff2'],
  [184, 'Tiny Whack', 'Gõ nhanh các chú thú ló đầu ra khỏi lỗ bất ngờ.', 'phan-xa', 'toys', 'face', 'điểm', '30 giây', '#e8efe9'],
  [185, 'Wobble Box', 'Vuốt lùa các viên bi màu văng tung tóe trong hộp hoặc lắc hộp tưng tưng.', 'vo-tri', 'toys', 'blocks', 'lần', 'Vô hạn', '#f2ede4'],
  [186, 'Shape Rain', 'Chạm bắt cơn mưa hình khối rực rỡ đang rơi xuống.', 'phan-xa', 'toys', 'dots', 'hình', '30 giây', '#eae6f2'],
  [187, 'Face Mixer', 'Kéo đặt mắt, mũi, miệng ngay trên khuôn mặt và phối màu da ngộ nghĩnh.', 'vo-tri', 'toys', 'face', 'mặt', 'Vô hạn', '#f5ede6'],
  [188, 'Rubber Bounce', 'Kéo thả quả bóng cao su đàn hồi nảy bồng bềnh trong khung.', 'vo-tri', 'toys', 'circles', 'lần', 'Vô hạn', '#edf0ea'],
  [189, 'Splat!', 'Vẩy ngón tay bắn vệt màu dài theo hướng vuốt hoặc chạm tạo đốm sơn tung tóe.', 'vo-tri', 'toys', 'firework', 'vệt', 'Vô hạn', '#f2ebe6'],
  [190, 'Tiny Explosion', 'Chạm tạo vụ nổ pháo giấy hoạt hình bùm bùm giữa sân.', 'vo-tri', 'toys', 'firework', 'lần', 'Vô hạn', '#f3e9e4'],
  [191, 'Jelly Jump', 'Kéo giãn khối thạch đàn hồi bằng ngón tay rồi thả ra cho nảy rung bần bật.', 'asmr', 'toys', 'blocks', 'lần', 'Vô hạn', '#e9eff5'],
  [192, 'Wiggle Worm', 'Di chuột dẫn chú sâu tròn nhiều màu uốn lượn theo tay.', 'vo-tri', 'toys', 'snake', 'bước', 'Vô hạn', '#e7f0ea'],
  [193, 'Star Catcher', 'Hứng trọn những ngôi sao vàng rơi xuống giỏ.', 'phan-xa', 'toys', 'firework', 'sao', '30 giây', '#f3efe0'],
  [194, 'Mini Bubble Wrap', 'Vuốt lướt qua lưới bóng nổ mini để bóp giòn liên hoàn cực đã tay.', 'asmr', 'toys', 'pattern', 'hạt', 'Vô hạn', '#e6eef2'],
  [195, 'Spinny Thing', 'Vẩy ngón tay quay chong chóng tốc độ cao với quán tính mượt mà.', 'vo-tri', 'toys', 'wheel', 'vòng', 'Vô hạn', '#efeae2'],
  [196, 'Silly Switch', 'Bật tắt dãy công tắc cơ học vui nhộn nghe tiếng cạch đã tai.', 'asmr', 'toys', 'bars', 'lần', 'Vô hạn', '#eceae4'],
  [197, 'Squish It', 'Kéo bóp méo khối tròn mềm theo ngón tay rồi thả để xem nó nảy phồng lại.', 'asmr', 'toys', 'circles', 'lần', 'Vô hạn', '#f4ece6'],
  [198, 'Tiny Tornado', 'Xoay tay tạo cơn lốc nhỏ cuốn hàng chục hạt bay vòng tròn.', 'vo-tri', 'toys', 'kaleido', 'giây', 'Vô hạn', '#e8edf2'],
  [199, 'Confetti Pop', 'Chạm bắn pháo giấy rực rỡ tung bay khắp khung chơi.', 'vo-tri', 'toys', 'firework', 'lần', 'Vô hạn', '#f2e8eb'],
  [200, 'What Happens?', 'Nhấn chiếc nút bí ẩn số 200 để xem điều bất ngờ.', 'vo-tri', 'toys', 'button', 'lần', 'Vô hạn', '#ede9f5'],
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

export const MINI_200_GAMES: Mini200Meta[] = RAW_200.map(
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
    scoreDirection: scoreUnit === 'ms' ? 'lower' : 'higher',
    bgTone: makeUniqueBgTone(38 + num),
    pack,
    motif,
  }),
);

export const MINI_200_MAP = new Map<string, Mini200Meta>(
  MINI_200_GAMES.map((g) => [g.id, g]),
);
