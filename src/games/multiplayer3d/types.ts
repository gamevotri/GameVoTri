import type * as THREE from 'three';

export interface PlayerKeys {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
  act: boolean;
}

export interface Mp3DInput {
  p1: PlayerKeys;
  p2: PlayerKeys;
  p1Tap: boolean;
  p2Tap: boolean;
  p1ActTap: boolean;
  p2ActTap: boolean;
  vsBot: boolean;
}

export interface Mp3DSnapshot {
  s1: number;
  s2: number;
  unit: string;
  label1: string;
  label2: string;
  timer?: number;
  status?: string;
  winner?: string | null;
  finished?: boolean;
}

export interface Mp3DInstance {
  update: (dt: number, elapsed: number, input: Mp3DInput) => Mp3DSnapshot;
  reset: () => void;
}

export interface Mp3DBuildCtx {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  playFx: (name: 'tap' | 'pop' | 'coin' | 'win' | 'miss' | 'jump') => void;
}

export const P1_HEX = 0x2c6fa8;
export const P1_ACC = 0x8cc8f0;
export const P2_HEX = 0xe04626;
export const P2_ACC = 0xf7b28a;

export function animateRun(
  rig: {leftArm: THREE.Group; rightArm: THREE.Group; leftLeg: THREE.Group; rightLeg: THREE.Group; body: THREE.Group},
  phase: number,
  amp: number,
) {
  rig.leftArm.rotation.x = Math.sin(phase) * amp;
  rig.rightArm.rotation.x = -Math.sin(phase) * amp;
  rig.leftLeg.rotation.x = -Math.sin(phase) * amp * 1.1;
  rig.rightLeg.rotation.x = Math.sin(phase) * amp * 1.1;
  rig.body.position.y = Math.abs(Math.sin(phase * 2)) * 0.08 * amp;
}
