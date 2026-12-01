import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stepLight, lightSettled } from '../src/scripts/pomegranate-motion.mjs';

const simulate = (hz, seconds, target, initial = { value: 0, velocity: 0 }) => {
 let state = initial;
 for (let i = 0; i < hz * seconds; i++) state = stepLight(state, target, 1 / hz);
 return state;
};

test('light response matches at 30, 60 and 120 fps', () => {
 const a = simulate(30, .5, 1);
 for (const hz of [60, 120]) {
  const b = simulate(hz, .5, 1);
  assert.ok(Math.abs(a.value - b.value) < 1e-10);
  assert.ok(Math.abs(a.velocity - b.velocity) < 1e-10);
 }
});

test('a pointer jump starts with zero speed and settles without crossing its target', () => {
 let state = { value: 0, velocity: 0 };
 const first = stepLight(state, 1, 1 / 60);
 assert.ok(first.value > 0 && first.value < .02, 'No large first-frame jump');
 for (let i = 0; i < 180; i++) {
  const next = stepLight(state, 1, 1 / 60);
  assert.ok(next.value >= state.value && next.value <= 1);
  state = next;
 }
 assert.ok(lightSettled(state, 1), 'Rendering can stop after settling');
});

test('direction reversal keeps velocity continuous and returns to neutral', () => {
 const moving = simulate(60, .2, 1);
 const reversed = stepLight(moving, -1, 1 / 120);
 assert.ok(Math.abs(reversed.value - moving.value) < .04);
 const settled = simulate(60, 3, 0, reversed);
 assert.ok(lightSettled(settled, 0));
 assert.deepEqual(stepLight(settled, 0, 0), settled);
});
