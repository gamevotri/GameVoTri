import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_EMBED_FRAME_SETTINGS,
  computeEmbedFrameBox,
  computeStageAutoScale,
  resolveEmbedSettingsForStage,
  stepFrameScale,
} from './embedFrame';

test('DEFAULT_EMBED_FRAME_SETTINGS uses full frame (Đầy khung) by default', () => {
  assert.equal(DEFAULT_EMBED_FRAME_SETTINGS.preset, 'full');
  const box = computeEmbedFrameBox(960, 600, DEFAULT_EMBED_FRAME_SETTINGS);
  assert.equal(box.width, 960);
  assert.equal(box.height, 600);
  assert.equal(box.cssScaleClass, 'scale-100');
});

test('computeEmbedFrameBox fits 16:9 centered cleanly inside wide container', () => {
  const box = computeEmbedFrameBox(960, 600, {
    preset: '16:9',
    scalePct: 100,
    centered: true,
  });
  assert.equal(box.width, 960);
  assert.equal(box.height, 540);
  assert.equal(box.cssScaleClass, 'scale-100');
});

test('computeEmbedFrameBox constrains portrait 9:16 by height', () => {
  const box = computeEmbedFrameBox(960, 600, {
    preset: '9:16',
    scalePct: 100,
    centered: true,
  });
  assert.equal(box.height, 600);
  assert.equal(box.width, 338);
});

test('computeEmbedFrameBox shrinks frame dimensions cleanly when scalePct < 100', () => {
  const box = computeEmbedFrameBox(960, 600, {
    preset: '4:3',
    scalePct: 80,
    centered: true,
  });
  assert.equal(box.height, 480);
  assert.equal(box.width, 640);
  assert.equal(box.cssScaleClass, 'scale-100');
});

test('computeEmbedFrameBox uses full stage and scale class when zooming > 100', () => {
  const box = computeEmbedFrameBox(960, 600, {
    preset: 'full',
    scalePct: 125,
    centered: true,
  });
  assert.equal(box.width, 960);
  assert.equal(box.height, 600);
  assert.equal(box.cssScaleClass, 'scale-125');
});

test('stepFrameScale steps safely within bounds', () => {
  assert.equal(stepFrameScale(100, -1), 90);
  assert.equal(stepFrameScale(100, 1), 110);
  assert.equal(stepFrameScale(70, -1), 70);
  assert.equal(stepFrameScale(125, 1), 125);
});

test('computeStageAutoScale scales local wide and compact games up to fill desktop fullscreen', () => {
  const wide = computeStageAutoScale({
    availWidth: 1400,
    availHeight: 832,
    contentWidth: 984,
    contentHeight: 558,
  });
  assert.equal(wide.scale, 1.423);
  assert.equal(wide.scaledWidth, 1400);
  assert.equal(wide.scaledHeight, 794);

  const compact = computeStageAutoScale({
    availWidth: 1400,
    availHeight: 832,
    contentWidth: 728,
    contentHeight: 500,
  });
  assert.equal(compact.scale, 1.664);
  assert.equal(compact.scaledWidth, 1211);
  assert.equal(compact.scaledHeight, 832);
});

test('computeStageAutoScale downscales cleanly on short viewports and guards invalid sizes', () => {
  const shortViewport = computeStageAutoScale({
    availWidth: 900,
    availHeight: 420,
    contentWidth: 728,
    contentHeight: 600,
  });
  assert.equal(shortViewport.scale, 0.7);
  assert.equal(shortViewport.scaledWidth, 510);
  assert.equal(shortViewport.scaledHeight, 420);

  const invalid = computeStageAutoScale({
    availWidth: 0,
    availHeight: 800,
    contentWidth: 728,
    contentHeight: 500,
  });
  assert.equal(invalid.scale, 1);
  assert.equal(invalid.scaledWidth, 728);
  assert.equal(invalid.scaledHeight, 500);
});

test('resolveEmbedSettingsForStage resets scalePct to 100 and auto preset to full in fullscreen', () => {
  const autoZoomedOut = resolveEmbedSettingsForStage(
    {preset: 'auto', scalePct: 80, centered: false},
    true,
  );
  assert.deepEqual(autoZoomedOut, {preset: 'full', scalePct: 100, centered: true});

  const explicitRatioZoomedIn = resolveEmbedSettingsForStage(
    {preset: '4:3', scalePct: 125, centered: false},
    true,
  );
  assert.deepEqual(explicitRatioZoomedIn, {preset: '4:3', scalePct: 100, centered: true});

  const normalMode = resolveEmbedSettingsForStage(
    {preset: '16:9', scalePct: 80, centered: false},
    false,
  );
  assert.deepEqual(normalMode, {preset: '16:9', scalePct: 80, centered: false});
});

