import type {GameCategory} from '../types';
import {makeUniqueBgTone} from '../components/illustrations/bgSystem';
import type {Mini100Meta, MiniMotif} from './mini100';

export type Pack3Key = 'luck' | 'asmr2';

export interface Mini300Meta extends Omit<Mini100Meta, 'pack'> {
  pack: Pack3Key;
}

export type Toy3DMode =
  | 'box'
  | 'wheel'
  | 'dice'
  | 'coin'
  | 'egg'
  | 'planet'
  | 'cube'
  | 'hat'
  | 'bottle'
  | 'arrow'
  | 'pebble'
  | 'blocks'
  | 'bowl'
  | 'jelly'
  | 'soap';

export interface Toy3DConfig {
  mode: Toy3DMode;
  variant?:
    | 'default'
    | 'symbol'
    | 'color'
    | 'number'
    | 'single'
    | 'identical'
    | 'magic'
    | 'slime'
    | 'bounce'
    | 'drip'
    | 'sand'
    | 'foam'
    | 'chalk'
    | 'mint'
    | 'carve'
    | 'grid'
    | 'marshmallow'
    | 'cloud'
    | 'crystal'
    | 'bells'
    | 'wood'
    | 'galaxy';
  label?: string;
}

export const THREE_UPGRADE_MAP: Record<string, Toy3DConfig> = {
  // Pack 1 upgrades
  'm-081': {mode: 'coin', label: 'Đồng xu 3D'},
  'm-082': {mode: 'dice', variant: 'default', label: 'Xúc xắc 3D'},
  'm-083': {mode: 'wheel', variant: 'color', label: 'Vòng quay 3D'},
  // Pack 2 upgrades
  'm-124': {mode: 'blocks', label: 'Xếp khối 3D'},
  'm-132': {mode: 'blocks', variant: 'default', label: 'Cân bằng hộp 3D'},
  'm-138': {mode: 'dice', variant: 'default', label: 'Xúc xắc vật lý 3D'},
  // Pack 3: Random & Luck (201–250)
  'm-201': {mode: 'box', label: 'Hộp may mắn 3D'},
  'm-202': {mode: 'wheel', variant: 'color', label: 'Color Roulette 3D'},
  'm-203': {mode: 'dice', variant: 'default', label: 'Dice Party 3D'},
  'm-204': {mode: 'coin', label: 'Coin Flip 3D'},
  'm-210': {mode: 'wheel', variant: 'default', label: 'Wheel of Fate 3D'},
  'm-212': {mode: 'egg', label: 'Surprise Egg 3D'},
  'm-215': {mode: 'box', variant: 'single', label: 'Mystery Gift 3D'},
  'm-216': {mode: 'wheel', variant: 'number', label: 'Number Roulette 3D'},
  'm-218': {mode: 'hat', label: 'Magic Hat 3D'},
  'm-219': {mode: 'box', variant: 'identical', label: 'Which Box? 3D'},
  'm-220': {mode: 'planet', label: 'Random Planet 3D'},
  'm-222': {mode: 'arrow', label: 'Lucky Arrow 3D'},
  'm-223': {mode: 'dice', variant: 'symbol', label: 'Mystery Dice 3D'},
  'm-228': {mode: 'bottle', label: 'Mystery Bottle 3D'},
  'm-236': {mode: 'wheel', variant: 'magic', label: 'Magic Wheel 3D'},
  'm-246': {mode: 'planet', variant: 'galaxy', label: 'Random Galaxy 3D'},
  'm-249': {mode: 'cube', label: 'Mystery Cube 3D'},
  // Pack 3: ASMR & Satisfying (251–300)
  'm-251': {mode: 'jelly', label: 'Squish Pop 3D'},
  'm-252': {mode: 'jelly', variant: 'color', label: 'Jelly Press 3D'},
  'm-253': {mode: 'jelly', variant: 'slime', label: 'Slime Stretch 3D'},
  'm-257': {mode: 'jelly', variant: 'marshmallow', label: 'Marshmallow 3D'},
  'm-258': {mode: 'jelly', variant: 'bounce', label: 'Rubber Bounce 3D'},
  'm-259': {mode: 'jelly', variant: 'cloud', label: 'Puffy Clouds 3D'},
  'm-260': {mode: 'jelly', variant: 'drip', label: 'Jelly Drip 3D'},
  'm-261': {mode: 'soap', label: 'Perfect Slice 3D'},
  'm-262': {mode: 'soap', variant: 'default', label: 'Soap Cutting 3D'},
  'm-263': {mode: 'soap', variant: 'sand', label: 'Kinetic Sand 3D'},
  'm-264': {mode: 'soap', variant: 'mint', label: 'Clean Cut 3D'},
  'm-266': {mode: 'soap', variant: 'foam', label: 'Foam Cube 3D'},
  'm-267': {mode: 'soap', variant: 'chalk', label: 'Chalk Cut 3D'},
  'm-269': {mode: 'soap', variant: 'carve', label: 'Soap Carve 3D'},
  'm-270': {mode: 'soap', variant: 'grid', label: 'Slice the Grid 3D'},
  'm-282': {mode: 'pebble', label: 'Pebble Stack 3D'},
  'm-283': {mode: 'bowl', variant: 'wood', label: 'Wood Tap 3D'},
  'm-287': {mode: 'bowl', variant: 'crystal', label: 'Crystal Tap 3D'},
  'm-294': {mode: 'bowl', variant: 'bells', label: 'Crystal Bells 3D'},
  'm-297': {mode: 'bowl', label: 'Singing Bowl 3D'},
};

type Raw3 = [number, string, string, GameCategory, Pack3Key, MiniMotif, string, string, string];

const RAW_300: Raw3[] = [
  // Random & Luck Games (201–250)
  [201, 'Lucky Box', 'Chọn một chiếc hộp 3D trong nhiều hộp để mở quà bất ngờ.', 'may-rui', 'luck', 'blocks', 'lượt', '3D · Tùy hứng', '#f3eae2'],
  [202, 'Color Roulette', 'Quay vòng quay 3D và chờ kim dừng ở một màu ngẫu nhiên.', 'may-rui', 'luck', 'wheel', 'lượt', '3D · Tùy hứng', '#f2ece1'],
  [203, 'Dice Party', 'Tung 1 đến 3 viên xúc xắc 3D trong khay gỗ lót nỉ.', 'may-rui', 'luck', 'dice', 'lượt', '3D · Tùy hứng', '#efeae2'],
  [204, 'Coin Flip', 'Tung đồng xu kim loại 3D để nhận kết quả Ngửa hoặc Sấp.', 'may-rui', 'luck', 'coin', 'lượt', '3D · Tùy hứng', '#f3ede0'],
  [205, 'Mystery Door', 'Chọn một trong ba cánh cửa gỗ để khám phá điều bất ngờ.', 'may-rui', 'luck', 'cards', 'lượt', 'Tùy hứng', '#eae6df'],
  [206, 'Lucky Number', 'Nhấn nút để quay ra một con số may mắn ngẫu nhiên.', 'may-rui', 'luck', 'math', 'lượt', 'Tùy hứng', '#e8edf2'],
  [207, 'Random Button', 'Bấm nút để kích hoạt một hiệu ứng âm thanh và hình ảnh bất kỳ.', 'vo-tri', 'luck', 'button', 'lần', 'Vô hạn', '#f2e8e4'],
  [208, 'Card Draw', 'Vuốt ném hoặc chạm lá bài Tây để rút liên tiếp từ bộ 52 lá.', 'may-rui', 'luck', 'cards', 'lá', 'Tùy hứng', '#e9edf2'],
  [209, 'Mystery Color', 'Nhận ngay một màu sắc bất ngờ kèm mã hex để dùng liền.', 'vo-tri', 'luck', 'palette', 'màu', 'Vô hạn', '#efe9ec'],
  [210, 'Wheel of Fate', 'Quay bánh xe định mệnh 3D với nhiều kết quả thú vị.', 'may-rui', 'luck', 'wheel', 'lượt', '3D · Tùy hứng', '#f2ece4'],
  [211, 'Pick a Cup', 'Đoán chiếc cốc đang úp viên ngọc đỏ phía bên dưới.', 'may-rui', 'luck', 'target', 'điểm', 'Tùy hứng', '#efeae0'],
  [212, 'Surprise Egg', 'Chạm lắc và tách đôi quả trứng 3D khám phá vật thể bên trong.', 'may-rui', 'luck', 'circles', 'quả', '3D · Tùy hứng', '#f3ece4'],
  [213, 'Random Animal', 'Nhấn nút để triệu hồi ngẫu nhiên một bạn động vật đáng yêu.', 'vo-tri', 'luck', 'face', 'lần', 'Vô hạn', '#e8f0eb'],
  [214, 'Lucky Star', 'Chạm vào bầu trời sao để nhận một lời nhắn bất ngờ.', 'may-rui', 'luck', 'firework', 'lần', 'Vô hạn', '#dfe6ee'],
  [215, 'Mystery Gift', 'Mở hộp quà 3D thắt nơ lụa với phần thưởng ngẫu nhiên bên trong.', 'may-rui', 'luck', 'blocks', 'quà', '3D · Tùy hứng', '#f4eae5'],
  [216, 'Number Roulette', 'Quay vòng số 3D và xem kim chỉ dừng lại ở con số nào.', 'may-rui', 'luck', 'wheel', 'lượt', '3D · Tùy hứng', '#eceae2'],
  [217, 'Random Weather', 'Chuyển đổi ngay giữa nắng ấm, mưa rào, sương mù và tuyết rơi.', 'vo-tri', 'luck', 'waves', 'lần', 'Vô hạn', '#e4eef4'],
  [218, 'Magic Hat', 'Chạm vào chiếc mũ ảo thuật 3D để rút ra vật phẩm bí ẩn.', 'may-rui', 'luck', 'poly', 'lượt', '3D · Tùy hứng', '#e9e6f0'],
  [219, 'Which Box?', 'Chọn một trong ba chiếc hộp 3D giống hệt nhau để thử vận may.', 'may-rui', 'luck', 'blocks', 'lượt', '3D · Tùy hứng', '#f0ebe2'],
  [220, 'Random Planet', 'Tạo và xoay ngắm một hành tinh 3D có vành đai ngẫu nhiên.', 'vo-tri', 'luck', 'circles', 'hành tinh', '3D · Vô hạn', '#dfe4ee'],
  [221, 'Yes or No?', 'Đặt câu hỏi trong đầu và nhấn để nhận đáp án Yes hoặc No.', 'may-rui', 'luck', 'cards', 'lần', 'Tùy hứng', '#f1ebe4'],
  [222, 'Lucky Arrow', 'Xoay mũi tên đồng 3D và xem nó dừng ở phương hướng nào.', 'may-rui', 'luck', 'arrows', 'lượt', '3D · Tùy hứng', '#e8edf2'],
  [223, 'Mystery Dice', 'Tung viên xúc xắc 3D khắc biểu tượng thay vì các chấm số.', 'may-rui', 'luck', 'dice', 'lượt', '3D · Tùy hứng', '#efeae2'],
  [224, 'Random Face', 'Sinh hàng loạt khuôn mặt hài hước từ nét mắt miệng ngẫu nhiên.', 'vo-tri', 'luck', 'face', 'mặt', 'Vô hạn', '#f4ece6'],
  [225, 'Color Picker', 'Bấm chọn tức thì một sắc màu ngẫu nhiên kèm mã hex.', 'vo-tri', 'luck', 'palette', 'màu', 'Vô hạn', '#f0ece8'],
  [226, 'Lucky Slot', 'Quay ba ô biểu tượng slot mini và canh bộ ba trùng khớp.', 'may-rui', 'luck', 'bars', 'lượt', 'Tùy hứng', '#f3e8e2'],
  [227, 'Random Shape', 'Kéo xoay đa giác có quán tính và kéo nắn cánh thành ngôi sao hoặc bấm tạo mới.', 'vo-tri', 'luck', 'poly', 'hình', 'Vô hạn', '#ebeae4'],
  [228, 'Mystery Bottle', 'Xoay chai thủy tinh xanh 3D trên bàn gỗ xem miệng chai chỉ ai.', 'may-rui', 'luck', 'clock', 'lượt', '3D · Tùy hứng', '#e4efe8'],
  [229, 'Pick a Star', 'Chọn một ngôi sao phát sáng để mở hiệu ứng bất ngờ.', 'may-rui', 'luck', 'firework', 'lần', 'Tùy hứng', '#dfe6ee'],
  [230, 'Random Sound', 'Nhấn nút để phát một hiệu ứng âm thanh tổng hợp bất kỳ.', 'vo-tri', 'luck', 'sound', 'lần', 'Vô hạn', '#e8eef0'],
  [231, 'Tiny Lottery', 'Rút bộ 6 con số may mắn không trùng nhau từ 1 đến 45.', 'may-rui', 'luck', 'dots', 'vé', 'Tùy hứng', '#f3ede0'],
  [232, 'Mystery Orb', 'Chạm vào quả cầu pha lê để đổi màu và nghe âm thanh kỳ ảo.', 'vo-tri', 'luck', 'rings', 'lần', 'Vô hạn', '#e8e4f0'],
  [233, 'Random Planet Name', 'Tạo tên gọi một hành tinh viễn tưởng nghe cực ngầu.', 'vo-tri', 'luck', 'poly', 'tên', 'Vô hạn', '#e2e6ee'],
  [234, 'Lucky Tile', 'Lật một ô trong bảng 9 ô để tìm biểu tượng vàng ẩn bên dưới.', 'may-rui', 'luck', 'grid', 'lượt', 'Tùy hứng', '#f2ece1'],
  [235, 'Random Symbol', 'Nhận một biểu tượng hình học và sắc độ hoàn toàn ngẫu nhiên.', 'vo-tri', 'luck', 'pattern', 'lần', 'Vô hạn', '#efe9ec'],
  [236, 'Magic Wheel', 'Quay bánh xe ma thuật 3D và ngắm hoạt ảnh rực rỡ khi dừng.', 'may-rui', 'luck', 'wheel', 'lượt', '3D · Tùy hứng', '#e9e6f0'],
  [237, 'Mystery Potion', 'Pha trộn ba nguyên liệu ngẫu nhiên tạo bình dung dịch đổi màu.', 'vo-tri', 'luck', 'waves', 'bình', 'Vô hạn', '#e6f0ec'],
  [238, 'Random Pattern', 'Tạo một họa tiết hình học lặp ngẫu nhiên mỗi lần bấm.', 'vo-tri', 'luck', 'pattern', 'mẫu', 'Vô hạn', '#eaece8'],
  [239, 'Which One?', 'Để hệ thống chọn giúp bạn một trong nhiều lựa chọn đang phân vân.', 'may-rui', 'luck', 'bars', 'lượt', 'Tùy hứng', '#ecebe4'],
  [240, 'Lucky Drop', 'Thả quả bóng rơi qua chốt đinh và xem đáp vào ô điểm nào.', 'may-rui', 'luck', 'dots', 'lượt', 'Tùy hứng', '#f1ebe2'],
  [241, 'Mystery Tunnel', 'Chọn một trong ba đường hầm màu để ngắm hoạt ảnh cuối đường.', 'vo-tri', 'luck', 'rings', 'lượt', 'Vô hạn', '#dfe6ee'],
  [242, 'Random Firework', 'Bắn loạt pháo hoa với hình dáng và bảng màu hoàn toàn bất kỳ.', 'vo-tri', 'luck', 'firework', 'pháo', 'Vô hạn', '#dfe4ee'],
  [243, 'Lucky Fish', 'Chạm mặt hồ thả câu và vuốt ngược cần lên thật nhanh khi cá cắn mồi.', 'may-rui', 'luck', 'waves', 'cá', 'Tùy hứng', '#dfecf2'],
  [244, 'Random Flag', 'Hiển thị ngẫu nhiên một lá cờ tối giản của các quốc gia.', 'vo-tri', 'luck', 'cards', 'lần', 'Vô hạn', '#efeae4'],
  [245, 'Mystery Machine', 'Kéo tụt cần gạt đỏ bên phải xuống để quay tổ hợp hành động vui bất ngờ.', 'vo-tri', 'luck', 'button', 'lượt', 'Vô hạn', '#ebeae2'],
  [246, 'Random Galaxy', 'Khám phá thiên hà 3D đầy sao xoay vòng theo chuột của bạn.', 'vo-tri', 'luck', 'dots', 'thiên hà', '3D · Vô hạn', '#dde2ec'],
  [247, 'Lucky Balloon', 'Chọn chích vỡ một quả bóng bay để nhận hiệu ứng bất ngờ.', 'may-rui', 'luck', 'circles', 'quả', 'Tùy hứng', '#f3e8e6'],
  [248, 'Random Portal', 'Mở cánh cổng không gian đổi ngay khung cảnh màu sắc mới.', 'vo-tri', 'luck', 'rings', 'cổng', 'Vô hạn', '#e8e4f0'],
  [249, 'Mystery Cube', 'Xoay tung khối lập phương 3D khắc 6 mặt biểu tượng bất ngờ.', 'may-rui', 'luck', 'blocks', 'lượt', '3D · Tùy hứng', '#ecebe4'],
  [250, 'Surprise Generator', 'Một nút bấm duy nhất tạo ngay màu sắc, hình khối và âm thanh mới.', 'vo-tri', 'luck', 'firework', 'lần', 'Vô hạn', '#f2e8e4'],

  // ASMR & Satisfying Games (251–300)
  // 1. Squishy & Soft (251–260)
  [251, 'Squish Pop', 'Bóp khay 6 bánh mochi pastel 3D mềm mịn kèm âm thanh squish êm tai.', 'asmr', 'asmr2', 'circles', 'lần', '3D · Xả stress', '#f4e6ea'],
  [252, 'Jelly Press', 'Ấn vào bánh flan caramel 3D bóng mượt có quả anh đào và lá bạc hà.', 'asmr', 'asmr2', 'blocks', 'lần', '3D · Xả stress', '#f2e8e4'],
  [253, 'Slime Stretch', 'Kéo giãn slime hạt xốp floam 3D bên cạnh lọ thủy tinh dẻo mềm.', 'asmr', 'asmr2', 'waves', 'lần', '3D · Xả stress', '#e4f0ec'],
  [254, 'Bubble Wrap', 'Bóp và vuốt nổ tấm 20 bóng khí 3D bóng loáng giòn rụm cả tấm.', 'asmr', 'asmr2', 'dots', 'bóng', '3D · Xả stress', '#e6f0f4'],
  [255, 'Soft Crush', 'Chạm nghiền 9 khối cát xốp 3D vỡ vụn thành hàng chục mảnh nhỏ.', 'asmr', 'asmr2', 'blocks', 'khối', '3D · Xả stress', '#f2ece2'],
  [256, 'Foam Squeeze', 'Bóp miếng bọt biển 2 lớp 3D lỗ khí nổi khối trào bọt xà phòng.', 'asmr', 'asmr2', 'grid', 'lần', '3D · Xả stress', '#f3efe0'],
  [257, 'Marshmallow Tap', 'Bóp túi 14 viên marshmallow mềm 3D trong suốt kèm nút đổ ra và gom lại.', 'asmr', 'asmr2', 'circles', 'lần', '3D · Xả stress', '#f3eee8'],
  [258, 'Rubber Bounce', 'Ấn thả bóng cao su gai 3D nảy đàn hồi trên đĩa sứ đồng tâm.', 'asmr', 'asmr2', 'rings', 'lần', '3D · Xả stress', '#e8edf2'],
  [259, 'Puffy Clouds', 'Chạm đám mây bông mềm 3D bên cầu vồng và những ngôi sao quay quanh.', 'asmr', 'asmr2', 'circles', 'lần', '3D · Xả stress', '#e4eef4'],
  [260, 'Jelly Drip', 'Chạm tháp thạch 2 tầng phủ siro mật ong 3D nhỏ giọt lấp lánh.', 'asmr', 'asmr2', 'waves', 'lần', '3D · Xả stress', '#efe6f0'],

  // 2. Cutting & Slicing (261–270)
  [261, 'Perfect Slice', 'Cắt khối 3D thành từng lát đều nhau bằng dao thép sắc bén.', 'asmr', 'asmr2', 'bars', 'lát', '3D · Xả stress', '#f2ebe2'],
  [262, 'Soap Cutting', 'Cắt bánh xà phòng pastel nhiều lớp 3D kèm tiếng giòn sột soạt.', 'asmr', 'asmr2', 'blocks', 'lát', '3D · Xả stress', '#ece6f2'],
  [263, 'Kinetic Sand', 'Dùng dao cắt khối cát động lực học 3D mượt mà trên thớt gỗ.', 'asmr', 'asmr2', 'blocks', 'lát', '3D · Xả stress', '#f2e8da'],
  [264, 'Clean Cut', 'Cắt dứt khoát từng mặt phẳng sắc lẹm tạo lát rơi gọn gàng.', 'asmr', 'asmr2', 'bars', 'lát', '3D · Xả stress', '#e8eee9'],
  [265, 'Fruit Slice', 'Vuốt ngang màn hình chém đôi trái cây theo đúng góc nhát dao của bạn.', 'asmr', 'asmr2', 'circles', 'quả', 'Xả stress', '#f4e8e2'],
  [266, 'Foam Cube', 'Cắt rời từng lát bọt biển 3D xốp mềm đầy màu sắc.', 'asmr', 'asmr2', 'blocks', 'lát', '3D · Xả stress', '#e8f0ec'],
  [267, 'Chalk Cut', 'Cắt từng đoạn phấn màu 3D giòn tan nghe vui tai cực kỳ.', 'asmr', 'asmr2', 'bars', 'lát', '3D · Xả stress', '#f0eef2'],
  [268, 'Paper Shred', 'Nắm kéo từng dải giấy xuống dưới để xé xoẹt dứt khoát cực sướng tay.', 'asmr', 'asmr2', 'bars', 'dải', 'Xả stress', '#f2eee4'],
  [269, 'Soap Carve', 'Chạm dao gọt bánh xà phòng 3D thành từng mảnh mỏng gọn.', 'asmr', 'asmr2', 'blocks', 'lát', '3D · Xả stress', '#e6f0ec'],
  [270, 'Slice the Grid', 'Cắt đều khối vật liệu 3D thành các lát vuông ngay ngắn.', 'asmr', 'asmr2', 'grid', 'lát', '3D · Xả stress', '#f2ece1'],

  // 3. Water & Liquid (271–280)
  [271, 'Water Drop', 'Chạm để thả giọt nước rơi xuống mặt hồ tạo tiếng tí tách.', 'asmr', 'asmr2', 'waves', 'giọt', 'Thư giãn', '#dfecf2'],
  [272, 'Liquid Pour', 'Nhấn giữ để rót nước êm dịu giữa hai chiếc cốc thủy tinh.', 'asmr', 'asmr2', 'waves', 'ml', 'Thư giãn', '#e2eef4'],
  [273, 'Color Drip', 'Nhỏ giọt màu vào nước và ngắm sắc tố loang ra mượt mà.', 'asmr', 'asmr2', 'palette', 'giọt', 'Thư giãn', '#ebeaf2'],
  [274, 'Water Ripple', 'Chạm mặt hồ để tạo hàng loạt vòng sóng tròn đồng tâm.', 'asmr', 'asmr2', 'rings', 'sóng', 'Thư giãn', '#dceaf2'],
  [275, 'Bubble Bath', 'Tạo và bấm vỡ lớp bong bóng xà phòng bồng bềnh trên mặt nước.', 'asmr', 'asmr2', 'circles', 'bóng', 'Thư giãn', '#e4f0f4'],
  [276, 'Liquid Mix', 'Kéo ngón tay khuấy đều hai dòng chất lỏng pastel hòa quyện trực tiếp trên khay.', 'asmr', 'asmr2', 'palette', 'lần', 'Thư giãn', '#eee8f0'],
  [277, 'Rain Window', 'Chạm và vuốt gom những giọt mưa lăn dài trên khung kính.', 'asmr', 'asmr2', 'waves', 'giọt', 'Thư giãn', '#dde7ef'],
  [278, 'Ink Flow', 'Chạm nhỏ mực màu loang nhẹ như tranh thủy mặc trong nước.', 'asmr', 'asmr2', 'waves', 'giọt', 'Thư giãn', '#e2e6ee'],
  [279, 'Pour Perfect', 'Rót nước thật khéo cho dừng sát vạch miệng cốc mà không tràn.', 'asmr', 'asmr2', 'bars', 'điểm', 'Tùy hứng', '#dfecf2'],
  [280, 'Floating Bubbles', 'Chạm vào từng bong bóng lơ lửng để nghe tiếng nổ khẽ.', 'asmr', 'asmr2', 'circles', 'bóng', 'Thư giãn', '#e4eff4'],

  // 4. Texture & Material (281–290)
  [281, 'Sand Swipe', 'Vuốt nhẹ tay qua khay cát mịn để cào ra những đường vân zen.', 'asmr', 'asmr2', 'waves', 'nét', 'Thư giãn', '#f2ebdc'],
  [282, 'Pebble Stack', 'Xếp chồng những viên sỏi cuội 3D nhẵn bóng lên khay cát zen.', 'asmr', 'asmr2', 'circles', 'viên', '3D · Thư giãn', '#ecebe4'],
  [283, 'Wood Tap', 'Gõ vào các khối mõ gỗ 3D phát ra âm trầm ấm khác nhau.', 'asmr', 'asmr2', 'blocks', 'lần', '3D · Thư giãn', '#efe6d8'],
  [284, 'Glass Touch', 'Chạm vào các tấm kính màu để nghe tiếng ting thanh mảnh.', 'asmr', 'asmr2', 'grid', 'lần', 'Thư giãn', '#e4eef2'],
  [285, 'Velvet Brush', 'Vuốt nhẹ lên mặt vải nhung mềm tạo vệt bóng êm mắt.', 'asmr', 'asmr2', 'pattern', 'nét', 'Thư giãn', '#efe6ea'],
  [286, 'Paper Fold', 'Vuốt góc hoặc chạm tờ giấy origami để gấp mở qua từng nếp sột soạt.', 'asmr', 'asmr2', 'cards', 'nếp', 'Thư giãn', '#f2ede4'],
  [287, 'Crystal Tap', 'Gõ nhẹ thanh tinh thể pha lê 3D ngân vang trong trẻo.', 'asmr', 'asmr2', 'poly', 'lần', '3D · Thư giãn', '#e8e8f4'],
  [288, 'Gravel Crunch', 'Xoa ngón tay gạt lũ đá cuội dạt sang hai bên kèm tiếng lạo xạo thư giãn.', 'asmr', 'asmr2', 'dots', 'lần', 'Thư giãn', '#eae8e2'],
  [289, 'Soft Brush', 'Dùng cọ mềm quét sạch lớp bụi phấn trên bề mặt gỗ mịn.', 'asmr', 'asmr2', 'bars', 'nét', 'Thư giãn', '#f1ebe2'],
  [290, 'Texture Match', 'Chạm 6 chất liệu 3D thật (gỗ, đá, kính, bọt biển, nhung, nút bần) kèm mẫu vân trực quan.', 'asmr', 'asmr2', 'grid', 'lần', '3D · Thư giãn', '#eeeae2'],

  // 5. Relaxing Sounds (291–300)
  [291, 'Rain Drops', 'Chạm vào kính để tạo thêm tiếng giọt mưa tí tách êm dịu.', 'asmr', 'asmr2', 'dots', 'giọt', 'Thư giãn', '#dfe7ef'],
  [292, 'Wind Chimes', 'Vuốt ngang dãy ống đồng để gảy chuông gió ngũ cung kêu leng keng thư thái.', 'asmr', 'asmr2', 'bars', 'tiếng', 'Thư giãn', '#e9efe9'],
  [293, 'Tiny Piano', 'Vuốt lướt hoặc gõ từng phím đàn gỗ mini tạo giai điệu ngũ cung êm ái.', 'asmr', 'asmr2', 'bars', 'nốt', 'Thư giãn', '#f2ede4'],
  [294, 'Crystal Bells', 'Chạm chuông pha lê 3D ngân vang tần số nhẹ nhàng thanh tịnh.', 'asmr', 'asmr2', 'rings', 'lần', '3D · Thư giãn', '#e6e8f4'],
  [295, 'Ocean Waves', 'Kéo ngón tay qua mặt biển để đẩy từng đợt sóng dâng cao ngay dưới tay bạn.', 'asmr', 'asmr2', 'waves', 'sóng', 'Thư giãn', '#dceaf2'],
  [296, 'Night Crickets', 'Bật tắt từng đốm sáng đêm cùng tiếng côn trùng rỉ rả dịu êm.', 'asmr', 'asmr2', 'dots', 'phút', 'Thư giãn', '#dfe3ec'],
  [297, 'Singing Bowl', 'Gõ và xoay chày gỗ quanh chuông bát đồng 3D ngân vang sâu lắng.', 'asmr', 'asmr2', 'rings', 'lần', '3D · Thư giãn', '#f0e8da'],
  [298, 'Paper Crinkle', 'Chà ngón tay vò nhàu tờ giấy kraft từ 0% đến 100% kèm tiếng giòn tan.', 'asmr', 'asmr2', 'cards', 'lần', 'Thư giãn', '#efeae0'],
  [299, 'Soft Tapping', 'Gõ chày gỗ lên 6 chất liệu 3D thật gồm gỗ, đá, gốm men rạn, bọt biển, nhung và nút bần.', 'asmr', 'asmr2', 'sound', 'lần', '3D · Thư giãn', '#eeeae2'],
  [300, 'Ambient Mixer', 'Phối âm tiếng mưa, lửa trại, sóng biển, chuông gió và đêm yên.', 'asmr', 'asmr2', 'sound', 'phối', 'Thư giãn', '#e4ece8'],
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

export const MINI_300_GAMES: Mini300Meta[] = RAW_300.map(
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
    scoreDirection: 'higher',
    bgTone: makeUniqueBgTone(38 + num),
    pack,
    motif,
  }),
);

export const MINI_300_MAP = new Map<string, Mini300Meta>(
  MINI_300_GAMES.map((g) => [g.id, g]),
);
