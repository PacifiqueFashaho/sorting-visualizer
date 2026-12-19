import test from 'node:test';
import assert from 'node:assert/strict';
import { bubbleSort } from '../src/bubble-sort.mjs';
import { createStepper } from '../src/stepper.mjs';
import { createPlayback } from '../src/playback.mjs';

// A timer queue lets each test inspect delays and fire one callback at a time.
function setup(input = [3, 1, 2]) {
  const timers = new Map();
  let id = 0;
  const clock = {
    setTimeout(callback, delay) {
      timers.set(id, { callback, delay });
      return id++;
    },
    clearTimeout(key) { timers.delete(key); },
  };
  const frames = [];
  const stepper = createStepper(input, bubbleSort);
  const player = createPlayback(stepper, (frame, playing) => {
    frames.push({ frame, playing });
  }, clock);

  function tick(expectedDelay = 1000) {
    assert.equal(timers.size, 1, 'exactly one pending timer');
    const [[key, { callback, delay }]] = timers;
    assert.equal(delay, expectedDelay);
    timers.delete(key);
    callback();
  }
  return { player, stepper, frames, timers, tick };
}

test('repeated Play and manual Next during playback cannot duplicate steps', () => {
  const { player, frames, tick, stepper } = setup();
  player.play();
  player.play();
  player.next();
  assert.equal(stepper.current.operation, null);
  assert.equal(frames.length, 1);
  tick();
  assert.equal(stepper.current.operation.type, 'compare');
  tick();
  assert.equal(stepper.current.operation.type, 'swap');
  assert.equal(frames.length, 3);
});

test('pause between comparison and swap allows manual stepping, then resume', () => {
  const { player, stepper, timers, tick, frames } = setup();
  player.play();
  tick();
  const before = stepper.current;
  player.pause();
  player.pause();
  assert.deepEqual(frames.at(-1), { frame: before, playing: false });
  assert.equal(timers.size, 0);
  player.next();
  assert.deepEqual(stepper.current.values, [1, 3, 2]);
  assert.equal(timers.size, 0);
  player.play();
  tick();
  assert.equal(stepper.current.comparisons, 2);
  assert.equal(stepper.current.swaps, 1);
});

test('changing speed replaces a pending timer without consuming a step', () => {
  const { player, stepper, tick, timers } = setup();
  player.setSpeed(0.5);
  assert.equal(timers.size, 0);
  player.play();
  tick(2000);
  const snapshot = stepper.current;
  const oldTimer = timers.keys().next().value;
  player.setSpeed(4);
  assert.equal(timers.has(oldTimer), false);
  assert.equal(stepper.current, snapshot);
  tick(250);
  player.setSpeed(1.5);
  tick(1000 / 1.5);
  player.pause();
  player.setSpeed(2);
  assert.equal(timers.size, 0);
  player.play();
  tick(500);
});

test('invalid speeds leave the active timer intact', () => {
  const { player, timers, tick } = setup();
  player.play();
  const original = new Map(timers);
  for (const invalid of [0, -1, 5, NaN, Infinity, '2']) {
    assert.throws(() => player.setSpeed(invalid), RangeError);
    assert.deepEqual(timers, original);
  }
  tick();
});

test('reset cancels playback, clears counters and preserves the selected speed', () => {
  const { player, stepper, timers, tick, frames } = setup();
  const start = stepper.current;
  player.setSpeed(2);
  player.play();
  tick(500);
  tick(500);
  player.reset();
  assert.equal(timers.size, 0);
  assert.deepEqual(frames.at(-1), { frame: start, playing: false });
  player.play();
  tick(500);
  assert.equal(stepper.current.operation.type, 'compare');
});

test('automatic frames match manual stepping through either kind of final event', () => {
  for (const input of [[2, 1], [1, 2], [0, -3, 0, 1.5], [42, 18, 64, 32, 54, 12, 46, 26]]) {
    const { player, frames, tick, timers } = setup(input);
    const manual = createStepper(input, bubbleSort);
    player.play();
    while (!manual.current.done) {
      tick();
      const frame = manual.next();
      assert.deepEqual(frames.at(-1), { frame, playing: !frame.done });
    }
    assert.equal(player.playing, false);
    const count = frames.length;
    player.next();
    player.play();
    player.setSpeed(4);
    assert.equal(frames.length, count);
    assert.equal(timers.size, 0);
    player.reset();
    player.play();
    tick(250);
  }
});

test('empty and single-value arrays cannot start a timer', () => {
  for (const input of [[], [0]]) {
    const { player, timers, frames } = setup(input);
    player.play();
    player.next();
    assert.equal(player.playing, false);
    assert.equal(timers.size, 0);
    assert.equal(frames.length, 0);
  }
});

test('loading while playing cancels the timer and replaces the reset point', () => {
  const { player, timers, frames, tick } = setup();
  player.setSpeed(4);
  player.play();
  tick(250);
  const input = [0, -2.5, -2.5];
  player.load(createStepper(input, bubbleSort));
  const loaded = frames.at(-1);
  assert.equal(timers.size, 0);
  assert.equal(loaded.playing, false);
  assert.deepEqual(loaded.frame.values, input);
  assert.equal(loaded.frame.comparisons + loaded.frame.swaps, 0);
  assert.equal(loaded.frame.operation, null);
  player.play();
  tick(250);
  tick(250);
  assert.deepEqual(frames.at(-1).frame.values, [-2.5, 0, -2.5]);
  player.reset();
  assert.deepEqual(frames.at(-1), loaded);
});

test('a new array can replace a completed run, including a single element', () => {
  const { player, timers, frames, tick } = setup([1, 2]);
  player.play();
  tick();
  assert.equal(frames.at(-1).frame.done, true);
  player.load(createStepper([5], bubbleSort));
  player.play();
  assert.equal(timers.size, 0);
  assert.equal(frames.at(-1).frame.done, true);
  player.load(createStepper([3, 2], bubbleSort));
  player.next();
  assert.equal(frames.at(-1).frame.operation.type, 'compare');
});
