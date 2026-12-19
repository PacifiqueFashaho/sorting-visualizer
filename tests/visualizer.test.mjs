import assert from 'node:assert/strict';
import test from 'node:test';
import { bubbleSort } from '../src/bubble-sort.mjs';
import { createStepper } from '../src/stepper.mjs';
import { describe, layoutBars } from '../src/view.mjs';

test('one event per step, with no visible swap during a comparison', () => {
  const session = createStepper([3, 1, 2], bubbleSort);
  const comparison = session.next();
  assert.deepEqual(comparison.values, [3, 1, 2]);
  assert.deepEqual([comparison.comparisons, comparison.swaps], [1, 0]);
  assert.deepEqual(layoutBars(comparison).bars.map(bar => bar.kind), ['compare', 'compare', 'idle']);
  assert.match(describe(comparison)[1], /out of order/);

  const swap = session.next();
  assert.deepEqual(swap.values, [1, 3, 2]);
  assert.deepEqual([swap.comparisons, swap.swaps], [1, 1]);
  assert.deepEqual(layoutBars(swap).bars.map(bar => bar.kind), ['swap', 'swap', 'idle']);
  assert.deepEqual(comparison.values, [3, 1, 2], 'previous frame is still intact');
  assert.match(describe(swap)[1], /1 is now at index 0 and 3 at index 1/);
});

test('equal values highlight by position and keep their order', () => {
  const session = createStepper([4, 4, 4], bubbleSort);
  const first = session.next();
  assert.deepEqual(layoutBars(first).bars.map(bar => bar.kind), ['compare', 'compare', 'idle']);
  assert.match(describe(first)[1], /keep their order/);
  const last = session.next();
  assert.equal(last.swaps, 0);
  assert.equal(last.done, true);
});

test('empty and single-value inputs are complete before stepping', () => {
  for (const input of [[], [0], [-5]]) {
    const session = createStepper(input, bubbleSort);
    const start = session.current;
    assert.equal(start.done, true);
    assert.equal(session.next(), start);
    assert.equal(start.operation, null);
    assert.equal(layoutBars(start).bars.length, input.length);
    assert.match(describe(start)[0], /Empty array|Already sorted/);
  }
});

test('signed bars have one baseline and proportional heights', () => {
  for (const [values, baseline, heights] of [
    [[-2, 0, 1.5, 2], 50, [50, 0, 37.5, 50]],
    [[-4, -1], 0, [100, 25]],
    [[2, 4], 100, [50, 100]],
    [[0, 0], 100, [0, 0]],
    [[-Number.MAX_VALUE, Number.MAX_VALUE], 50, [50, 50]],
  ]) {
    const layout = layoutBars({ values });
    assert.equal(layout.baseline, baseline);
    assert.deepEqual(layout.bars.map(bar => bar.height), heights);
    assert.deepEqual(layout.bars.map(bar => bar.value), values);
  }
});

test('the last comparison or swap completes immediately and retains its explanation', () => {
  for (const input of [[1, 2], [2, 1], [-1, 0, -1, 0.5], [42, 18, 64, 32, 54, 12, 46, 26]]) {
    const session = createStepper(input, bubbleSort);
    const events = [...bubbleSort(input)];
    const replay = input.slice();
    for (const [index, event] of events.entries()) {
      const { type, left, right } = event;
      if (type === 'swap') [replay[left], replay[right]] = [replay[right], replay[left]];
      const frame = session.next();
      assert.equal(frame.done, index === events.length - 1);
      assert.equal(frame.comparisons + frame.swaps, index + 1);
      assert.equal(frame.operation.type, type);
      assert.deepEqual(layoutBars(frame).bars.map(bar => bar.value), replay);
    }
    const last = session.current;
    assert.equal(session.next(), last);
    assert.deepEqual(last.values, input.slice().sort((a, b) => a - b));
    assert.ok(layoutBars(last).bars.every(bar => bar.kind === 'sorted'));
    assert.match(describe(last)[1], last.operation.type === 'swap' ? /Swapped/ : /Compared/);
  }
});

test('reset discards pending events and restarts from the original input', () => {
  const input = [2, 1];
  const session = createStepper(input, bubbleSort);
  const initial = session.current;
  const first = session.next();
  input[0] = 99;
  assert.deepEqual(session.reset(), initial);
  assert.deepEqual(session.next(), first);
  assert.equal(session.next().done, true);
  assert.deepEqual(session.reset(), initial);
});

test('the renderer can follow nonadjacent operations from a different generator', () => {
  function* example() {
    yield { type: 'compare', left: 0, right: 2 };
    yield { type: 'swap', left: 0, right: 2 };
  }
  const session = createStepper([3, 2, 1], example);
  assert.deepEqual(layoutBars(session.next()).bars.map(bar => bar.kind), ['compare', 'idle', 'compare']);
  assert.deepEqual(session.next().values, [1, 2, 3]);
});
