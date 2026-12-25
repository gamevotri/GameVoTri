import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateComboBonus,
  clampDt,
  computeMedal,
  formatTimer,
  HitstopController,
  lerpColorHex,
  ParticlePool,
  ShakeController,
} from './gameFx';

test('clampDt caps large frame spikes and ignores negative/NaN values', () => {
  assert.equal(clampDt(0.016), 0.016);
  assert.equal(clampDt(1.5), 0.05);
  assert.equal(clampDt(-0.2), 0);
  assert.equal(clampDt(Number.NaN), 0);
});

test('calculateComboBonus scales up by streak and respects max multiplier', () => {
  assert.equal(calculateComboBonus(10, 0), 10);
  assert.equal(calculateComboBonus(10, 4), 20);
  assert.equal(calculateComboBonus(10, 8), 30);
  assert.equal(calculateComboBonus(10, 40), 40);
  assert.equal(calculateComboBonus(0, 12), 0);
});

test('computeMedal returns expected tier for score thresholds', () => {
  assert.equal(computeMedal(2).tier, 'none');
  assert.equal(computeMedal(5).tier, 'bronze');
  assert.equal(computeMedal(12).tier, 'silver');
  assert.equal(computeMedal(24).tier, 'gold');
  assert.equal(computeMedal(42).tier, 'platinum');
});

test('ShakeController clamps trauma and decays back to zero', () => {
  const shake = new ShakeController(10, 2);
  shake.add(1.8);
  assert.equal(shake.trauma, 1);
  shake.update(0.1, 1.2);
  assert.ok(shake.trauma < 1 && shake.trauma > 0);
  shake.update(1.0, 2.2);
  assert.equal(shake.trauma, 0);
  assert.equal(shake.offsetX, 0);
  assert.equal(shake.offsetY, 0);
});

test('HitstopController freezes simulation until duration elapses', () => {
  const hitstop = new HitstopController();
  hitstop.trigger(0.05);
  assert.equal(hitstop.tick(0.02), false);
  assert.equal(hitstop.tick(0.02), false);
  assert.equal(hitstop.tick(0.02), true);
  assert.equal(hitstop.tick(0.016), true);
});

test('ParticlePool reuses ring buffer slots and expires particles over time', () => {
  const pool = new ParticlePool(8);
  pool.burst(100, 100, ['#e04626'], {count: 6, life: 0.2});
  pool.spawnRing(50, 50, '#2d6a54', 32, 0.2);
  pool.spawnText(50, 40, '+10', '#1a1917', 14, 0.3);
  assert.equal(pool.items.filter((p) => p.active).length, 8);
  pool.update(0.25);
  assert.equal(pool.items.filter((p) => p.active).length, 1); // only text remains
  pool.update(0.1);
  assert.equal(pool.items.filter((p) => p.active).length, 0);
});

test('formatTimer and lerpColorHex format properly', () => {
  assert.equal(formatTimer(0), '0:00');
  assert.equal(formatTimer(65), '1:05');
  assert.equal(lerpColorHex('#000000', '#ffffff', 0.5), 'rgb(128, 128, 128)');
});
