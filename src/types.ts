export type GameCategory = 'vo-tri' | 'asmr' | 'phan-xa' | 'xep-hinh' | 'may-rui' | 'hai-nguoi' | 'lop-hoc';

export type ClassroomGroupId = 'bai-hoc' | 'dua-thu' | 'vong-quay' | 'hoat-hinh' | 'tuong-tac';

export type FilterKey = 'all' | GameCategory | 'bon-nguoi' | 'favorites';

export type SortKey = 'featured' | 'most-played' | 'most-liked' | 'title';

export type RankingMode = 'score' | 'plays' | 'likes';

export interface GameStatEntry {
  gameId: string;
  plays: number;
  likes: number;
  score: number;
}

export type GameState = 'TITLE_MENU' | 'PLAYING' | 'GAME_OVER';

export interface GameMeta {
  id: string;
  title: string;
  category: GameCategory;
  categoryLabel: string;
  duration: string;
  description: string;
  howToPlay: string;
  scoreUnit: string;
  scoreDirection: 'higher' | 'lower';
  featured?: boolean;
  bgTone: string;
  externalUrl?: string;
  coverImage?: string;
  sourceLabel?: string;
  sourceRepoUrl?: string;
  collectionCredit?: string;
  classroomGroup?: ClassroomGroupId;
  supports2P?: boolean;
  supports4P?: boolean;
  tags?: string[];
}

export interface MiniGameProps {
  muted: boolean;
  highScore: number | undefined;
  onScore: (score: number, direction?: 'higher' | 'lower') => void;
  onPlayStart: () => void;
}
