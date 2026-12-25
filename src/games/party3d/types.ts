import * as THREE from 'three';

export interface PartyKeys {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
  act: boolean;
}

export interface PlayerPalette {
  id: number;
  short: string;
  name: string;
  hex: number;
  acc: number;
  css: string;
  keysHint: string;
  actKeyHint: string;
}

/**
 * Designed for 4 players today and ready for 6 players next (`>:)`).
 */
export const PLAYER_PALETTES: PlayerPalette[] = [
  {id: 0, short: 'P1', name: 'Xanh', hex: 0x2c6fa8, acc: 0x8cc8f0, css: '#2c6fa8', keysHint: 'WASD', actKeyHint: 'Space/E'},
  {id: 1, short: 'P2', name: 'Đỏ', hex: 0xe04626, acc: 0xf7b28a, css: '#e04626', keysHint: '↑↓←→', actKeyHint: 'Enter//'},
  {id: 2, short: 'P3', name: 'Lá', hex: 0x2d8a5e, acc: 0x93dfb6, css: '#2d8a5e', keysHint: 'IJKL', actKeyHint: 'U/O'},
  {id: 3, short: 'P4', name: 'Vàng', hex: 0xd4931d, acc: 0xffe08a, css: '#c48312', keysHint: 'TFGH', actKeyHint: 'R/Y'},
  {id: 4, short: 'P5', name: 'Tím', hex: 0x7b4eb8, acc: 0xd4b8ff, css: '#7b4eb8', keysHint: 'Bot', actKeyHint: '—'},
  {id: 5, short: 'P6', name: 'Ngọc', hex: 0x1a9199, acc: 0x8de8ed, css: '#1a9199', keysHint: 'Bot', actKeyHint: '—'},
];

export interface PartyInput {
  keys: PartyKeys[];
  taps: boolean[];
  actTaps: boolean[];
  humanCount: number;
  playerCount: number;
}

export interface PartySnapshot {
  scores: number[];
  labels: string[];
  alive?: boolean[];
  unit: string;
  timer?: number;
  status?: string;
  winner?: string | null;
  rankings?: {idx: number; name: string; score: number}[];
  finished?: boolean;
}

export interface PartyInstance {
  update: (dt: number, elapsed: number, input: PartyInput) => PartySnapshot;
  reset: () => void;
}

export interface PartyBuildCtx {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  playerCount: number;
  playFx: (name: 'tap' | 'pop' | 'coin' | 'win' | 'miss' | 'jump') => void;
}

export function makeEmptyKeys(): PartyKeys {
  return {up: false, down: false, left: false, right: false, act: false};
}

export function formatPartyLabel(idx: number, humanCount: number, customSuffix?: string): string {
  const pal = PLAYER_PALETTES[idx];
  const base = idx < humanCount ? `${pal.short} (${pal.name})` : `B${idx + 1} (${pal.name})`;
  return customSuffix ? `${base} ${customSuffix}` : base;
}

export function buildRankings(scores: number[], humanCount: number): {idx: number; name: string; score: number}[] {
  return scores
    .map((score, idx) => ({
      idx,
      name: formatPartyLabel(idx, humanCount),
      score,
    }))
    .sort((a, b) => b.score - a.score);
}

export function setSky(scene: THREE.Scene, bgHex: number, near = 26, far = 86) {
  scene.background = new THREE.Color(bgHex);
  scene.fog = new THREE.Fog(bgHex, near, far);
}
