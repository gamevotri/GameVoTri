import type * as THREE from 'three';

export type Asmr3DMode =
  | 'marshmallow'
  | 'squish'
  | 'jelly'
  | 'slime'
  | 'bounce'
  | 'cloud'
  | 'drip'
  | 'foam'
  | 'bubblewrap'
  | 'crush'
  | 'textures'
  | 'tapping';

export interface AsmrSwatch {
  id: string;
  label: string;
  color: string;
  dataUrl: string;
}

export interface Asmr3DState {
  status: string;
  primaryLabel: string;
  secondaryLabel: string;
  count: number;
  subText?: string;
  swatches?: AsmrSwatch[];
  activeSwatchId?: string;
}

export interface Asmr3DCtx {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  isSoftwareGl: boolean;
  muted: boolean;
  getMuted: () => boolean;
  bumpScore: (override?: number) => void;
  setStatus: (status: string, subText?: string) => void;
  setSwatches: (swatches: AsmrSwatch[], activeId?: string) => void;
  setActiveSwatch: (id: string) => void;
  clickTargets: THREE.Object3D[];
}

export interface Asmr3DInstance {
  primaryAction: () => void;
  secondaryAction: () => void;
  onPointerDown?: (hit: THREE.Intersection | null, ndc: THREE.Vector2) => void;
  onPointerMove?: (hit: THREE.Intersection | null, ndc: THREE.Vector2, isDown: boolean) => void;
  onPointerUp?: () => void;
  onSwatchClick?: (id: string) => void;
  update: (dt: number, elapsed: number, pointerNdc: THREE.Vector2) => void;
  primaryLabel: string;
  secondaryLabel: string;
  initialStatus: string;
}

export const ASMR_3D_MAP: Record<string, Asmr3DMode> = {
  'm-251': 'squish',
  'm-252': 'jelly',
  'm-253': 'slime',
  'm-254': 'bubblewrap',
  'm-255': 'crush',
  'm-256': 'foam',
  'm-257': 'marshmallow',
  'm-258': 'bounce',
  'm-259': 'cloud',
  'm-260': 'drip',
  'm-290': 'textures',
  'm-299': 'tapping',
};
