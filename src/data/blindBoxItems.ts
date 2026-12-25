export type Rarity = 'common' | 'rare' | 'epic' | 'legendary' | 'secret';

export type SeriesKey =
  | 'animals'
  | 'snacks'
  | 'cosmic'
  | 'plants'
  | 'retro'
  | 'myths';

export type BodyKind =
  | 'cat'
  | 'bear'
  | 'bunny'
  | 'round'
  | 'bun'
  | 'cup'
  | 'ghost'
  | 'mushroom'
  | 'bot'
  | 'dragon';

export type AccessoryKind =
  | 'none'
  | 'crown'
  | 'leaf'
  | 'star'
  | 'bow'
  | 'halo'
  | 'hat'
  | 'glasses'
  | 'wings'
  | 'heart'
  | 'antenna'
  | 'flame';

export interface BlindBoxSeries {
  key: SeriesKey;
  name: string;
  shortName: string;
  boxColor: string;
  boxAccent: string;
  desc: string;
}

export interface BlindBoxItem {
  id: string;
  index: number; // 1..150
  name: string;
  series: SeriesKey;
  rarity: Rarity;
  color: string;
  accent: string;
  body: BodyKind;
  accessory: AccessoryKind;
  mood: 'happy' | 'sleepy' | 'derp' | 'cool' | 'blush';
  note: string;
}

export const RARITY_META: Record<
  Rarity,
  {label: string; color: string; bg: string; border: string; weight: number}
> = {
  common: {
    label: 'Thường',
    color: '#5a564f',
    bg: '#f2efe9',
    border: '#d6d0c4',
    weight: 48,
  },
  rare: {
    label: 'Hiếm',
    color: '#2d6a54',
    bg: '#e6f2ed',
    border: '#a5ccbc',
    weight: 28,
  },
  epic: {
    label: 'Sử thi',
    color: '#5b4499',
    bg: '#efeaf8',
    border: '#c2b3e3',
    weight: 15,
  },
  legendary: {
    label: 'Huyền thoại',
    color: '#b87616',
    bg: '#fcf2de',
    border: '#e5c173',
    weight: 7,
  },
  secret: {
    label: 'Secret',
    color: '#c93318',
    bg: '#fce8e4',
    border: '#eb9a8a',
    weight: 2,
  },
};

export const BLIND_BOX_SERIES: BlindBoxSeries[] = [
  {
    key: 'animals',
    name: 'Động Vật Ngủ Gật',
    shortName: 'Thú cưng',
    boxColor: '#f2c9a0',
    boxAccent: '#b56e35',
    desc: 'Mèo, gấu, thỏ, capybara buồn ngủ quanh năm.',
  },
  {
    key: 'snacks',
    name: 'Đồ Ăn Vô Tri',
    shortName: 'Đồ ăn',
    boxColor: '#f5b5aa',
    boxAccent: '#c44a35',
    desc: 'Bánh bao, trà sữa, mì ly có mắt mũi biết dỗi.',
  },
  {
    key: 'cosmic',
    name: 'Sinh Vật Vũ Trụ',
    shortName: 'Vũ trụ',
    boxColor: '#b7c7e8',
    boxAccent: '#385282',
    desc: 'Sao nhỏ, mặt trăng lười và người ngoài hành tinh.',
  },
  {
    key: 'plants',
    name: 'Cây Cảnh Tí Hon',
    shortName: 'Cây cối',
    boxColor: '#b8dbc8',
    boxAccent: '#2d6a54',
    desc: 'Nấm lùn, xương rồng, sen đá thích tắm nắng.',
  },
  {
    key: 'retro',
    name: 'Đồ Dùng Retro',
    shortName: 'Retro',
    boxColor: '#d9d2c5',
    boxAccent: '#4a453d',
    desc: 'TV nhỏ, băng cát-xét, robot bàn học cổ điển.',
  },
  {
    key: 'myths',
    name: 'Thần Thoại Mini',
    shortName: 'Thần thoại',
    boxColor: '#d6c6eb',
    boxAccent: '#5d428f',
    desc: 'Rồng con, kỳ lân, tiểu hồ ly và tinh linh mây.',
  },
];

// 25 unique handcrafted entries per series -> 150 total items.
type SeedItem = [string, Rarity, string, string, BodyKind, AccessoryKind, BlindBoxItem['mood'], string];

const SERIES_SEEDS: Record<SeriesKey, SeedItem[]> = {
  animals: [
    ['Mèo Mướp Ngái Ngủ', 'common', '#e6a85c', '#9e6224', 'cat', 'none', 'sleepy', 'Ngáp 12 lần mỗi sáng.'],
    ['Mèo Đen Mũ Rơm', 'common', '#3d4047', '#f0cf78', 'cat', 'hat', 'happy', 'Núp dưới nắng cả buổi.'],
    ['Mèo Trắng Đeo Nơ', 'common', '#faf5ec', '#e87a6a', 'cat', 'bow', 'blush', 'Ưa được vuốt cằm.'],
    ['Gấu Nâu Mật Ong', 'common', '#a87449', '#f2cf7e', 'bear', 'none', 'happy', 'Ôm hũ mật không buông.'],
    ['Gấu Trúc Mắt Thâm', 'common', '#edeae4', '#2e3033', 'bear', 'leaf', 'sleepy', 'Thức khuya cày tre.'],
    ['Thỏ Bông Tai Dài', 'common', '#f7dfe2', '#d48292', 'bunny', 'none', 'happy', 'Nhảy lóc cóc cả ngày.'],
    ['Thỏ Xám Kính Cận', 'common', '#b5bac2', '#3a404a', 'bunny', 'glasses', 'cool', 'Đọc sách ngược trang.'],
    ['Cún Corgi Mông Tròn', 'common', '#e8a15a', '#faf3e6', 'bear', 'none', 'happy', 'Đi bộ 3 bước là mệt.'],
    ['Vịt Vàng Mũ Lá', 'common', '#f5d45b', '#4d8c63', 'round', 'leaf', 'derp', 'Quác một tiếng rồi quên.'],
    ['Cánh Cụt Lùn', 'common', '#3d5166', '#faf8f3', 'round', 'none', 'happy', 'Trượt bụng siêu nhanh.'],
    ['Capybara Cam Trên Đầu', 'common', '#b3865c', '#e88233', 'bear', 'leaf', 'sleepy', 'Bình thản giữa giông bão.'],
    ['Hamster Phồng Má', 'common', '#e6ba8a', '#f7e6cf', 'round', 'heart', 'blush', 'Giấu 10 hạt hướng dương.'],
    ['Gấu Tuyết Đeo Khăn', 'rare', '#eaf1f5', '#c9493b', 'bear', 'bow', 'happy', 'Thích ngồi sát tủ lạnh.'],
    ['Mèo Tam Thể May Mắn', 'rare', '#f5e8d0', '#d97143', 'cat', 'star', 'happy', 'Vẫy tay gọi trà sữa.'],
    ['Thỏ Matcha Sữa', 'rare', '#a3cc9d', '#497343', 'bunny', 'leaf', 'blush', 'Mềm thơm mùi trà xanh.'],
    ['Cáo Nhỏ Khăn Đỏ', 'rare', '#de7642', '#faf0dc', 'cat', 'hat', 'cool', 'Chuyên đi săn bánh quy.'],
    ['Rái Cá Ôm Sỏi', 'rare', '#8f725c', '#c9b6a3', 'bear', 'heart', 'sleepy', 'Giữ hòn sỏi suốt đời.'],
    ['Ếch Xanh Đội Nón', 'rare', '#6eb578', '#d9a441', 'round', 'hat', 'derp', 'Ngồi trên lá sen ngơ ngác.'],
    ['Sóc Nâu Phi Hành', 'rare', '#c47b47', '#f0cf7e', 'cat', 'glasses', 'happy', 'Mơ bay lên sao Hạt Dẻ.'],
    ['Mèo Tím Phù Thủy', 'epic', '#987ec7', '#f2cf7e', 'cat', 'hat', 'cool', 'Biến cá kho thành kem.'],
    ['Capybara Suối Nước Nóng', 'epic', '#a37850', '#9cd4e6', 'bear', 'crown', 'sleepy', 'Đỉnh cao của sự vô lo.'],
    ['Thỏ Trăng Bạc', 'epic', '#c4d2e8', '#fff0a8', 'bunny', 'star', 'blush', 'Ngủ trong hố mặt trăng.'],
    ['Gấu Hoàng Gia Vàng', 'legendary', '#f2c14e', '#a86714', 'bear', 'crown', 'cool', 'Sở hữu 99 hũ mật.'],
    ['Mèo Thiên Thần Cánh Trắng', 'legendary', '#fffaf0', '#e5b94c', 'cat', 'wings', 'happy', 'Ban phát giấc ngủ trưa.'],
    ['Mèo Vũ Trụ Secret', 'secret', '#2d2447', '#ff8a65', 'cat', 'halo', 'cool', 'Hiếm nhất ổ động vật!'],
  ],
  snacks: [
    ['Bánh Bao Xá Xíu', 'common', '#faf4e8', '#e6c9a8', 'bun', 'none', 'happy', 'Nóng hổi mới ra lò.'],
    ['Bánh Mì Nướng Bơ', 'common', '#e6be7c', '#9e682c', 'bun', 'none', 'blush', 'Thơm lừng góc bếp.'],
    ['Trà Sữa Trân Châu', 'common', '#d6b289', '#3b281c', 'cup', 'none', 'happy', 'Ít đá 70% đường.'],
    ['Trà Chanh Giã Tay', 'common', '#f2e483', '#529668', 'cup', 'leaf', 'cool', 'Chua dịu mát rượi.'],
    ['Cơm Nắm Rong Biển', 'common', '#faf8f3', '#2d3633', 'bun', 'none', 'happy', 'Đủ năng lượng cả sáng.'],
    ['Bánh Flan Caramel', 'common', '#f2cf7e', '#8c5222', 'bun', 'none', 'sleepy', 'Rung rinh như thạch.'],
    ['Mì Ly 3 Phút', 'common', '#e86850', '#f7d97e', 'cup', 'none', 'derp', 'Bạn thân lúc 2 giờ đêm.'],
    ['Sữa Dâu Hộp Nhỏ', 'common', '#f7b2bd', '#d94c65', 'cup', 'heart', 'blush', 'Uống một ngụm thấy yêu đời.'],
    ['Bánh Donut Đường', 'common', '#e8a878', '#f5b2c2', 'round', 'none', 'happy', 'Tròn trịa vừa miệng.'],
    ['Khoai Lang Nướng', 'common', '#965c78', '#f2b857', 'bun', 'flame', 'sleepy', 'Ấm áp chiều mưa.'],
    ['Bánh Quy Bơ Tươi', 'common', '#e3b868', '#875724', 'round', 'star', 'happy', 'Giòn tan khi bẻ đôi.'],
    ['Bánh Su Kem Vani', 'common', '#edd29a', '#fff9eb', 'bun', 'none', 'blush', 'Nhân tràn ra ngoài.'],
    ['Matcha Latte Đá', 'rare', '#8ab882', '#faf5eb', 'cup', 'leaf', 'cool', 'Tỉnh táo suốt giờ học.'],
    ['Bánh Croissant Giòn', 'rare', '#d99a4a', '#f7d99e', 'bun', 'bow', 'happy', 'Nghìn lớp bơ thơm.'],
    ['Cà Phê Muối Huế', 'rare', '#a6744c', '#faf5eb', 'cup', 'none', 'cool', 'Mặn ngọt cân bằng.'],
    ['Takoyaki Bé Xíu', 'rare', '#cf9355', '#6e4220', 'round', 'flame', 'derp', 'Coi chừng nóng nha!'],
    ['Kem Ốc Quế Dâu', 'rare', '#f59fae', '#d9a45c', 'bun', 'heart', 'happy', 'Đừng để bị chảy.'],
    ['Phở Mini Khói Nghi Ngút', 'rare', '#e8dcc8', '#2d6a54', 'cup', 'leaf', 'happy', 'Thêm quẩy càng ngon.'],
    ['Xôi Xoài Thái', 'rare', '#f7cf57', '#faf5eb', 'bun', 'star', 'blush', 'Ngọt thanh nhiệt đới.'],
    ['Bánh Macaron Tím', 'epic', '#bca6e3', '#faf5eb', 'round', 'bow', 'blush', 'Quý tộc giữa đĩa bánh.'],
    ['Lẩu Tokbokki Cay', 'epic', '#e04f38', '#f7cf79', 'cup', 'flame', 'cool', 'Cay xè mà khó dừng.'],
    ['Trà Sữa Hoàng Kim', 'epic', '#e8c45a', '#4f3518', 'cup', 'crown', 'cool', 'Trân châu dát ánh vàng.'],
    ['Bánh Sinh Nhật 3 Tầng', 'legendary', '#fae0e6', '#f2cf7e', 'bun', 'crown', 'happy', 'Ngày nào cũng có tiệc.'],
    ['Sushi Cá Hồi Ngọc', 'legendary', '#f28263', '#fffaf0', 'bun', 'star', 'cool', 'Tươi ngon cấp thần thánh.'],
    ['Bánh Bao Kim Sa Secret', 'secret', '#ffda66', '#d95826', 'bun', 'halo', 'blush', 'Chảy nhân vàng óng ánh!'],
  ],
  cosmic: [
    ['Sao Nhỏ Buồn Ngủ', 'common', '#f2dc79', '#c9a12e', 'round', 'star', 'sleepy', 'Nhấp nháy tiết kiệm điện.'],
    ['Đám Mây Bồng Bềnh', 'common', '#e6eff5', '#9ab4c7', 'round', 'none', 'sleepy', 'Trôi theo gió nhẹ.'],
    ['Hạt Bụi Thiên Hà', 'common', '#9aa6c4', '#4d5873', 'round', 'none', 'derp', 'Lơ lửng suốt tỷ năm.'],
    ['Người Ngoài Hành Tinh Xanh', 'common', '#7fc498', '#356e4b', 'ghost', 'antenna', 'happy', 'Xuống Trái Đất xin trà đá.'],
    ['Tiểu Hành Tinh B', 'common', '#9e978e', '#59534c', 'round', 'none', 'cool', 'Có 3 hố va chạm bé.'],
    ['Sao Băng Lạc Đường', 'common', '#8ab4e0', '#f7d978', 'round', 'star', 'derp', 'Quên không gian cần đáp.'],
    ['Mặt Trăng Lưỡi Liềm', 'common', '#f5e293', '#a68b33', 'ghost', 'none', 'sleepy', 'Làm gối cho các vì sao.'],
    ['Robot Vệ Tinh Mini', 'common', '#c4cdd6', '#4a5a6b', 'bot', 'antenna', 'happy', 'Phát nhạc lo-fi từ quỹ đạo.'],
    ['Bong Bóng Khí Quyển', 'common', '#b2dae8', '#528fa3', 'round', 'heart', 'blush', 'Trong veo phản chiếu bầu trời.'],
    ['Sao Hỏa Đỏ Gạch', 'common', '#d96e52', '#7d3421', 'round', 'glasses', 'cool', 'Hơi nóng nhưng rất chill.'],
    ['Nhóc Plasma Tím', 'common', '#9e7fd4', '#4e357a', 'ghost', 'antenna', 'derp', 'Sạc pin bằng tia chớp.'],
    ['Thiên Thạch Kẹo', 'common', '#e69ab8', '#99476a', 'round', 'none', 'happy', 'Ngọt như kẹo bông gòn.'],
    ['Sao Thổ Đeo Vòng', 'rare', '#e3c08d', '#a67b41', 'round', 'halo', 'cool', 'Phụ kiện thời trang vũ trụ.'],
    ['Phi Hành Gia Mèo', 'rare', '#edeae4', '#3b587d', 'cat', 'antenna', 'happy', 'Lần đầu bước lên cung trăng.'],
    ['Cực Quang Xanh Ngọc', 'rare', '#63c7b2', '#26695b', 'ghost', 'star', 'blush', 'Nhảy múa trên bầu trời đêm.'],
    ['Tàu Con Thoi Giấy', 'rare', '#d1dce8', '#e04626', 'bot', 'wings', 'happy', 'Gấp bằng vở ô ly.'],
    ['Hố Đen Há Đói', 'rare', '#2c2b38', '#9478d9', 'round', 'star', 'derp', 'Nuốt luôn cả bài tập.'],
    ['Sao Thủy Chạy Nhanh', 'rare', '#a3b3bf', '#546470', 'round', 'wings', 'cool', 'Một năm chỉ 88 ngày.'],
    ['Bạch Tuộc Tinh Vân', 'rare', '#bd7ec7', '#6c3475', 'ghost', 'antenna', 'blush', 'Lướt qua các đám mây bụi.'],
    ['Mặt Trời Bé Bỏng', 'epic', '#ffbd4a', '#e05a26', 'round', 'crown', 'happy', 'Tỏa nắng ấm áp mỗi sáng.'],
    ['Kỵ Sĩ Ngân Hà', 'epic', '#5878ab', '#f2cf7e', 'bot', 'star', 'cool', 'Canh giữ dải sao đẹp nhất.'],
    ['Thiên Hà Xoắn Ốc', 'epic', '#735ea8', '#f5c2d9', 'round', 'halo', 'sleepy', 'Ôm trọn nghìn ngôi sao.'],
    ['Nữ Hoàng Sao Đêm', 'legendary', '#3e4273', '#ffda78', 'ghost', 'crown', 'cool', 'Gọi giấc mơ đẹp về.'],
    ['Rồng Tinh Tú', 'legendary', '#4a6eb5', '#9ce6ff', 'dragon', 'wings', 'happy', 'Bay xuyên 7 thiên hà.'],
    ['Hành Tinh Cầu Vồng Secret', 'secret', '#ff8c7a', '#7ce0c3', 'round', 'halo', 'happy', 'Chỉ xuất hiện 2% tỉ lệ!'],
  ],
  plants: [
    ['Nấm Đỏ Chấm Bi', 'common', '#e05845', '#faf4eb', 'mushroom', 'none', 'happy', 'Mọc sau cơn mưa rào.'],
    ['Nấm Kem Bé Tí', 'common', '#eddcc2', '#a88a62', 'mushroom', 'none', 'sleepy', 'Núp dưới tán dương xỉ.'],
    ['Sen Đá Xinh Xắn', 'common', '#8ab89b', '#4d785e', 'round', 'leaf', 'blush', '1 tuần tưới 1 lần thôi.'],
    ['Xương Rồng Đầu Nở Hoa', 'common', '#6ca676', '#ed7a93', 'bun', 'heart', 'happy', 'Gai góc nhưng dịu dàng.'],
    ['Mầm Cây 2 Lá', 'common', '#a8d481', '#518034', 'round', 'leaf', 'happy', 'Đang lớn thêm 1mm.'],
    ['Củ Cải Trắng Ngơ', 'common', '#f7f4ed', '#6ca676', 'bun', 'leaf', 'derp', 'Tròn múp dễ thương.'],
    ['Bắp Cải Tím Cuộn', 'common', '#9c6ba8', '#5e3469', 'round', 'none', 'cool', 'Giàu chất chống buồn ngủ.'],
    ['Bí Ngô Bé Xíu', 'common', '#e88b3d', '#8c4b14', 'bun', 'leaf', 'happy', 'Sẵn sàng cho mùa thu.'],
    ['Cỏ 3 Lá Dịu Dàng', 'common', '#70b376', '#3a7040', 'round', 'leaf', 'blush', 'Mong bạn luôn gặp điều lành.'],
    ['Đậu Hà Lan Cười', 'common', '#8bc263', '#49732a', 'round', 'none', 'happy', 'Sống cùng nhau trong vỏ.'],
    ['Dương Xỉ Xoăn', 'common', '#5b9c73', '#2e5e40', 'ghost', 'leaf', 'sleepy', 'Ưa góc cửa sổ râm mát.'],
    ['Lá Phong Mùa Thu', 'common', '#d9693d', '#8c3614', 'round', 'none', 'sleepy', 'Rơi chậm theo gió heo may.'],
    ['Nấm Xanh Phát Sáng', 'rare', '#5ec2b0', '#c7faf0', 'mushroom', 'star', 'cool', 'Soi đường trong rừng đêm.'],
    ['Hoa Hướng Dương Tí', 'rare', '#f5c742', '#734a1f', 'round', 'crown', 'happy', 'Luôn quay về phía nắng.'],
    ['Cà Rốt Đeo Nơ', 'rare', '#ed813e', '#519657', 'bun', 'bow', 'blush', 'Tốt cho đôi mắt sáng.'],
    ['Cây Bonsai Cổ Thụ', 'rare', '#789e6d', '#6e4e35', 'mushroom', 'none', 'cool', 'Nhỏ nhưng đầy khí chất.'],
    ['Hoa Tulip Hồng Phấn', 'rare', '#f29eb6', '#4f8c5c', 'cup', 'leaf', 'blush', 'Bung nở sớm bình minh.'],
    ['Cỏ 4 Lá May Mắn', 'rare', '#4f9e6b', '#f2cf7e', 'round', 'star', 'happy', 'Nhặt được nhớ ước nhé.'],
    ['Trái Bơ Hột Tròn', 'rare', '#8ab865', '#6e4726', 'bun', 'heart', 'sleepy', 'Mềm béo cực kỳ lành.'],
    ['Nấm Phù Thủy Tím', 'epic', '#9970ba', '#fae09e', 'mushroom', 'hat', 'cool', 'Che mưa cho bọ rùa.'],
    ['Hoa Sen Hồng Ngọc', 'epic', '#eb8fb0', '#faf5eb', 'round', 'halo', 'sleepy', 'Tinh khiết giữa đầm xanh.'],
    ['Xương Rồng Hoàng Đế', 'epic', '#4e8a62', '#f2cf7e', 'bun', 'crown', 'cool', 'Sống khỏe ở mọi sa mạc.'],
    ['Cây Thế Giới Mini', 'legendary', '#5ca67c', '#ffda78', 'mushroom', 'halo', 'happy', 'Che chở cả khu rừng nhỏ.'],
    ['Nấm Hoàng Kim 100 Năm', 'legendary', '#f2c14e', '#fff4cc', 'mushroom', 'crown', 'blush', 'Tỏa hương mật ngọt.'],
    ['Mầm Cây Cầu Vồng Secret', 'secret', '#85e0a3', '#ffb0d4', 'round', 'wings', 'happy', 'Biểu tượng vườn kỳ diệu!'],
  ],
  retro: [
    ['TV Hộp Ăng-ten', 'common', '#8f99a3', '#414a52', 'bot', 'antenna', 'derp', 'Lắc nhẹ là hết nhiễu.'],
    ['Băng Cát-xét Nâu', 'common', '#a87d56', '#3d2d20', 'bot', 'none', 'happy', 'Xoay bằng bút bi cực vui.'],
    ['Đĩa Mềm Xanh', 'common', '#567fa8', '#dde6ed', 'bot', 'none', 'cool', 'Dung lượng 1.44MB huyền thoại.'],
    ['Máy Chơi Game Cầm Tay', 'common', '#d9d4c7', '#42403b', 'bot', 'heart', 'happy', 'Chơi rắn săn mồi xuyên đêm.'],
    ['Điện Thoại Bật Nắp', 'common', '#e39cb2', '#703d4d', 'bot', 'antenna', 'blush', 'Đóng máy cực kỳ ngầu.'],
    ['Đèn Bàn Học Vàng', 'common', '#e6b845', '#6e561c', 'mushroom', 'none', 'sleepy', 'Thức cùng mỗi mùa thi.'],
    ['Bút Chì Gỗ 2B', 'common', '#f2cf66', '#d98b8b', 'cup', 'hat', 'happy', 'Gọt nhọn hoắt như mũi kim.'],
    ['Đồng Hồ Báo Thức', 'common', '#c95240', '#faf5eb', 'round', 'antenna', 'derp', 'Kêu reng reng 6 giờ sáng.'],
    ['Máy Ảnh Phim Cũ', 'common', '#52575e', '#c9a66b', 'bot', 'glasses', 'cool', 'Mỗi tấm ảnh đều là kỷ niệm.'],
    ['Cục Tẩy Trắng Thơm', 'common', '#faf8f3', '#4f82b5', 'bun', 'none', 'blush', 'Cắt nhỏ thành 4 mảnh.'],
    ['Loa Bluetooth Mini', 'common', '#6b857e', '#d6cfc2', 'round', 'none', 'happy', 'Bật nhạc chill cả phòng.'],
    ['Bình Nước Giữ Nhiệt', 'common', '#8cb5c9', '#395563', 'cup', 'none', 'happy', 'Nhớ uống nước đúng giờ.'],
    ['Walkman Bạc', 'rare', '#bfc8d1', '#e04626', 'bot', 'glasses', 'cool', 'Nghe nhạc 90s siêu êm.'],
    ['Đèn Lava Bồng Bềnh', 'rare', '#5d4a8a', '#ff8c66', 'cup', 'flame', 'sleepy', 'Ngắm mãi không chán mắt.'],
    ['Máy Tính Bỏ Túi Hồng', 'rare', '#eba0b5', '#52343d', 'bot', 'bow', 'happy', 'Bấm 5318008 cho vui.'],
    ['Đĩa Than Cổ Điển', 'rare', '#2b2d33', '#d96941', 'round', 'star', 'sleepy', 'Tiếng lách tách cực ấm.'],
    ['Robot Trợ Lý Để Bàn', 'rare', '#7a9eb5', '#f2cf7e', 'bot', 'antenna', 'happy', 'Nhắc bạn nghỉ mắt 5 phút.'],
    ['Búp Bê Matryoshka', 'rare', '#d45f4a', '#f2cf7e', 'bun', 'bow', 'blush', 'Mở ra còn 5 em nữa.'],
    ['Gương Cầm Tay Cũ', 'rare', '#d9be82', '#9cd4e6', 'round', 'crown', 'blush', 'Soi thấy người đáng yêu.'],
    ['Máy Game Thùng Mini', 'epic', '#2c3a4b', '#e04626', 'bot', 'star', 'cool', 'Bỏ 1 xu chơi cả buổi.'],
    ['Máy Đánh Chữ Xanh Mint', 'epic', '#7db5a3', '#2e473f', 'bot', 'glasses', 'happy', 'Gõ lọc cọc siêu giòn.'],
    ['Đồng Hồ Quả Lắc Vàng', 'epic', '#cfa044', '#5c4110', 'bot', 'crown', 'sleepy', 'Tích tắc êm dịu đêm khuya.'],
    ['Robot Hoàng Kim 1999', 'legendary', '#f2c14e', '#40341a', 'bot', 'crown', 'cool', 'Cổ vật phòng máy huyền thoại.'],
    ['Đĩa CD Cầu Vồng', 'legendary', '#c8d6eb', '#ff9ec2', 'round', 'halo', 'happy', 'Lấp lánh 7 sắc dưới đèn.'],
    ['Game Boy Pha Lê Secret', 'secret', '#a3d9e6', '#ffffff', 'bot', 'wings', 'cool', 'Trong suốt nhìn rõ mạch!'],
  ],
  myths: [
    ['Rồng Con Ngủ Ngày', 'common', '#7ab896', '#336348', 'dragon', 'none', 'sleepy', 'Phun ra khói mùi quế.'],
    ['Rồng Đỏ Tí Hon', 'common', '#db604d', '#f2cf7e', 'dragon', 'flame', 'happy', 'Tập bay toàn va vào gối.'],
    ['Kỳ Lân Sữa Dâu', 'common', '#f7dce5', '#d97fa0', 'bunny', 'star', 'blush', 'Bờm mềm như kẹo bông.'],
    ['Ma Bông Đáng Yêu', 'common', '#f2f0eb', '#9aa3ad', 'ghost', 'none', 'happy', 'Không dọa ai, chỉ chào thôi.'],
    ['Ma Nhỏ Đeo Nơ', 'common', '#ebe6f5', '#9e7fd4', 'ghost', 'bow', 'blush', 'Thích ngồi góc cầu thang.'],
    ['Tiểu Hồ Ly Trắng', 'common', '#faf4ec', '#e0694f', 'cat', 'none', 'cool', 'Đuôi xù êm nhất làng.'],
    ['Tinh Linh Mây Trắng', 'common', '#d9ecf5', '#6e9eb5', 'round', 'wings', 'sleepy', 'Gom sương mai uống sáng.'],
    ['Gargoyle Đá Nhỏ', 'common', '#8e969e', '#4b5057', 'dragon', 'wings', 'derp', 'Trông hiền hơn cả mèo.'],
    ['Người Tuyết Tí Hon', 'common', '#edf5fa', '#e88238', 'round', 'hat', 'happy', 'Ước được ăn kem mùa hè.'],
    ['Linh Miêu Gác Đền', 'common', '#c4a87e', '#6e522e', 'cat', 'glasses', 'cool', 'Ngủ gật trong giờ trực.'],
    ['Rùa Thần Đeo Lá', 'common', '#659e83', '#b38c59', 'round', 'leaf', 'sleepy', 'Đi chậm nhưng chẳng trễ.'],
    ['Bé Sét Tí Hon', 'common', '#f7d859', '#9c6e1c', 'ghost', 'antenna', 'happy', 'Tóc lúc nào cũng dựng đứng.'],
    ['Phượng Hoàng Lửa Nhỏ', 'rare', '#ed7a42', '#ffd166', 'dragon', 'flame', 'cool', 'Ấm như lò sưởi mùa đông.'],
    ['Kỳ Lân Bầu Trời', 'rare', '#9ccbe8', '#ffffff', 'bunny', 'wings', 'blush', 'Dẫm lên mây trắng bay đi.'],
    ['Hồ Ly 3 Đuôi Đỏ', 'rare', '#e06753', '#ffe6b8', 'cat', 'heart', 'cool', 'Thích nghe kể chuyện đêm.'],
    ['Tinh Linh Bướm Xanh', 'rare', '#64b8d9', '#e3f7ff', 'ghost', 'wings', 'happy', 'Đậu nhẹ trên đầu ngón tay.'],
    ['Cá Chép Hóa Rồng', 'rare', '#f29552', '#fff0c4', 'dragon', 'crown', 'happy', 'Vượt vũ môn lấy điểm 10.'],
    ['Nhóc Rừng Xanh', 'rare', '#5f9e73', '#d9f0a3', 'mushroom', 'leaf', 'sleepy', 'Gìn giữ tiếng chim hót.'],
    ['Thần Đèn Ngái Ngủ', 'rare', '#6882c7', '#f2cf7e', 'ghost', 'hat', 'sleepy', 'Xoa đèn nhớ gọi nhẹ thôi.'],
    ['Rồng Băng Pha Lê', 'epic', '#7cc6e8', '#e6f9ff', 'dragon', 'crown', 'cool', 'Hơi thở se lạnh dịu dàng.'],
    ['Thiên Sứ Gấu Trúc', 'epic', '#edeae4', '#f2cf7e', 'bear', 'wings', 'blush', 'Mang quà bình yên tới nhà.'],
    ['Nữ Thần Mặt Trăng', 'epic', '#b2a6e3', '#fff0a6', 'ghost', 'halo', 'sleepy', 'Đan áo bằng ánh sao.'],
    ['Kim Long Hoàng Tộc', 'legendary', '#f2bf41', '#c94324', 'dragon', 'crown', 'cool', 'Vảy sáng rực rỡ cả phòng.'],
    ['Bạch Kỳ Lân Huyền Thoại', 'legendary', '#fffdf7', '#e8c458', 'bunny', 'halo', 'happy', 'Ánh sáng thuần khiết nhất.'],
    ['Linh Hồn Ngân Hà Secret', 'secret', '#4f2c7a', '#ffcf70', 'dragon', 'halo', 'cool', 'Trùm cuối của cả 150 món!'],
  ],
};

// Flatten into exactly 150 items (index 1..150)
export const BLIND_BOX_ITEMS: BlindBoxItem[] = (() => {
  const result: BlindBoxItem[] = [];
  let idx = 1;
  for (const s of BLIND_BOX_SERIES) {
    const seeds = SERIES_SEEDS[s.key];
    for (let i = 0; i < seeds.length; i++) {
      const [name, rarity, color, accent, body, accessory, mood, note] = seeds[i];
      result.push({
        id: `${s.key}-${i + 1}`,
        index: idx++,
        name,
        series: s.key,
        rarity,
        color,
        accent,
        body,
        accessory,
        mood,
        note,
      });
    }
  }
  return result;
})();

export const TOTAL_BLIND_BOX_ITEMS = BLIND_BOX_ITEMS.length;

export function rollRarity(): Rarity {
  const r = Math.random() * 100;
  let acc = 0;
  const order: Rarity[] = ['secret', 'legendary', 'epic', 'rare', 'common'];
  for (const key of order) {
    acc += RARITY_META[key].weight;
    if (r < acc) return key;
  }
  return 'common';
}

export function pullBlindBoxItem(seriesFilter?: SeriesKey): BlindBoxItem {
  const pool = seriesFilter
    ? BLIND_BOX_ITEMS.filter((it) => it.series === seriesFilter)
    : BLIND_BOX_ITEMS;
  const rarity = rollRarity();
  const tierPool = pool.filter((it) => it.rarity === rarity);
  const chosenPool = tierPool.length > 0 ? tierPool : pool;
  return chosenPool[Math.floor(Math.random() * chosenPool.length)];
}
