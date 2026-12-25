import type {GameMeta} from '../types';

/**
 * Các game web ngoài được thêm trực tiếp theo URL riêng lẻ.
 */
export const CUSTOM_EXTERNAL_GAMES: GameMeta[] = [
  {
    id: 'ext-custom-bloxd-io',
    title: 'Bloxd.io',
    category: 'phan-xa',
    categoryLabel: 'Phản xạ',
    duration: 'Web ngoài · 3D',
    description:
      'Thế giới khối vuông 3D trực tuyến lấy cảm hứng từ Minecraft với hàng loạt chế độ hấp dẫn như BedWars, SkyWars, Parkour, Sinh tồn và PvP.',
    howToPlay:
      'Dùng phím WASD để di chuyển, Space để nhảy, chuột trái để đập khối hoặc tấn công, chuột phải để đặt khối và chọn chế độ chơi ngay tại sảnh.',
    scoreUnit: 'lượt',
    scoreDirection: 'higher',
    bgTone: '#e3f0f5',
    externalUrl: 'https://bloxd.io/',
    coverImage: 'https://bloxd.io/textures/miscImages/bloxd_io_free_online_games.jpg',
    sourceLabel: 'bloxd.io',
  },
];

export const EXTERNAL_CUSTOM_MAP = new Map(
  CUSTOM_EXTERNAL_GAMES.map((g, i) => [g.id, {meta: g, index: i}]),
);
