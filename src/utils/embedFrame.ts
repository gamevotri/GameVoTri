export type EmbedFramePreset = 'auto' | '16:9' | '4:3' | '9:16' | '1:1' | 'full';

export interface EmbedFrameSettings {
  preset: EmbedFramePreset;
  scalePct: number;
  centered: boolean;
}

export const DEFAULT_EMBED_FRAME_SETTINGS: EmbedFrameSettings = {
  preset: 'full',
  scalePct: 100,
  centered: true,
};

export const EMBED_FRAME_PRESETS: ReadonlyArray<{id: EmbedFramePreset; label: string}> = [
  {id: 'auto', label: 'Tự động'},
  {id: '16:9', label: '16:9'},
  {id: '4:3', label: '4:3'},
  {id: '9:16', label: '9:16'},
  {id: '1:1', label: '1:1'},
  {id: 'full', label: 'Đầy khung'},
];

const SCALE_STEPS = [70, 80, 90, 100, 110, 125] as const;

export function stepFrameScale(current: number, delta: -1 | 1): number {
  const idx = SCALE_STEPS.indexOf(current as (typeof SCALE_STEPS)[number]);
  if (idx === -1) {
    return 100;
  }
  const next = Math.max(0, Math.min(SCALE_STEPS.length - 1, idx + delta));
  return SCALE_STEPS[next];
}

export function getPresetAspectRatio(preset: EmbedFramePreset): number | null {
  switch (preset) {
    case 'auto':
    case '16:9':
      return 16 / 9;
    case '4:3':
      return 4 / 3;
    case '9:16':
      return 9 / 16;
    case '1:1':
      return 1;
    case 'full':
      return null;
  }
}

export interface ComputedEmbedBox {
  width: number;
  height: number;
  cssScaleClass: string;
}

function getScaleClass(scalePct: number): string {
  switch (scalePct) {
    case 70:
      return 'scale-[0.7]';
    case 80:
      return 'scale-[0.8]';
    case 90:
      return 'scale-90';
    case 110:
      return 'scale-110';
    case 125:
      return 'scale-125';
    default:
      return 'scale-100';
  }
}

export function computeEmbedFrameBox(
  containerWidth: number,
  containerHeight: number,
  settings: EmbedFrameSettings,
): ComputedEmbedBox {
  const safeW = Math.max(240, Math.round(containerWidth));
  const safeH = Math.max(220, Math.round(containerHeight));
  const ratio = getPresetAspectRatio(settings.preset);

  if (ratio === null) {
    if (settings.scalePct < 100) {
      const factor = settings.scalePct / 100;
      return {
        width: Math.round(safeW * factor),
        height: Math.round(safeH * factor),
        cssScaleClass: 'scale-100',
      };
    }
    return {
      width: safeW,
      height: safeH,
      cssScaleClass: getScaleClass(settings.scalePct),
    };
  }

  let fitW = safeW;
  let fitH = Math.round(fitW / ratio);
  if (fitH > safeH) {
    fitH = safeH;
    fitW = Math.round(fitH * ratio);
  }

  if (settings.scalePct < 100) {
    const factor = settings.scalePct / 100;
    return {
      width: Math.max(200, Math.round(fitW * factor)),
      height: Math.max(180, Math.round(fitH * factor)),
      cssScaleClass: 'scale-100',
    };
  }

  return {
    width: fitW,
    height: fitH,
    cssScaleClass: getScaleClass(settings.scalePct),
  };
}

export interface StageAutoScaleInput {
  availWidth: number;
  availHeight: number;
  contentWidth: number;
  contentHeight: number;
  minScale?: number;
  maxScale?: number;
}

export interface StageAutoScaleBox {
  scale: number;
  scaledWidth: number;
  scaledHeight: number;
}

export function computeStageAutoScale({
  availWidth,
  availHeight,
  contentWidth,
  contentHeight,
  minScale = 0.45,
  maxScale = 2.4,
}: StageAutoScaleInput): StageAutoScaleBox {
  if (
    !Number.isFinite(availWidth) ||
    !Number.isFinite(availHeight) ||
    !Number.isFinite(contentWidth) ||
    !Number.isFinite(contentHeight) ||
    availWidth <= 0 ||
    availHeight <= 0 ||
    contentWidth <= 0 ||
    contentHeight <= 0
  ) {
    return {
      scale: 1,
      scaledWidth: Math.max(0, Math.round(contentWidth || 0)),
      scaledHeight: Math.max(0, Math.round(contentHeight || 0)),
    };
  }

  const rawScale = Math.min(availWidth / contentWidth, availHeight / contentHeight);
  const clamped = Math.max(minScale, Math.min(maxScale, rawScale));
  const scale = Math.round(clamped * 1000) / 1000;

  return {
    scale,
    scaledWidth: Math.round(contentWidth * scale),
    scaledHeight: Math.round(contentHeight * scale),
  };
}

export function resolveEmbedSettingsForStage(
  settings: EmbedFrameSettings,
  isFullscreen: boolean,
): EmbedFrameSettings {
  if (!isFullscreen) {
    return settings;
  }
  return {
    preset: settings.preset === 'auto' ? 'full' : settings.preset,
    scalePct: 100,
    centered: true,
  };
}

