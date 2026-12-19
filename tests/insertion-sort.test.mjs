import assert from 'node:assert/strict';
import test from 'node:test';
import { insertionSort } from '../src/insertion-sort.mjs';
import { createStepper } from '../src/stepper.mjs';
import { describe, layoutBars } from '../src/view.mjs';

const numeric = (a, b) => a - b;

for (const [name, input, comparisons, shifts] of [
  ['empty', [], 0, 0],
  ['single value', [7], 0, 0],
  ['already sorted', [1, 2, 3, 4], 3, 0],
  ['all equal', [5, 5, 5, 5], 3, 0],
  ['negative numbers and decimals', [2.5, -1, 0, -1], 6, 4],
  ['maximum descending input', Array.from({ length: 20 }, (_, i) => 20 - i), 190, 190],
]) {
  test('insertion sort preserves every value and grows the sorted prefix: ' + name, () => {
    const expected = input.slice().sort(numeric);
    const session = createStepper(Object.freeze(input), insertionSort);
    const generator = insertionSort(input);
    let prefix = Math.min(1, input.length);
    let count = 0;
    for (let event = generator.next(); ; event = generator.next()) {
      if (event.done) {
        assert.deepEqual(event.value, expected);
        break;
      }
      assert.equal(session.current.done, false);
      const frame = session.next();
      assert.equal(frame.step, ++count);
      assert.equal(frame.operation.type, event.value.type);
      const present = frame.values.filter(value => value !== null);
      if (frame.held !== null) {
        assert.equal(present.length, input.length - 1);
        present.push(frame.held);
      }
      assert.deepEqual(present.sort(numeric), expected);
      if (event.value.type === 'insert') {
        prefix++;
        assert.equal(frame.held, null);
        assert.equal(frame.prefixLength, prefix);
        assert.deepEqual(frame.values.slice(0, prefix), input.slice(0, prefix).sort(numeric));
      }
    }
    const last = session.current;
    assert.ok(last.done);
    assert.deepEqual(last.values, expected);
    assert.equal(last.comparisons, comparisons);
    assert.equal(last.shifts, shifts);
    assert.equal(last.swaps, 0);
    assert.equal(last.step, comparisons + shifts + 2 * Math.max(0, input.length - 1));
    assert.equal(session.next(), last);
  });
}

test('the gap moves left as each larger neighbor shifts right', () => {
  const session = createStepper([2, 3, 1], insertionSort);
  const frames = [];
  while (!session.current.done) {
    const { operation, values, held } = session.next();
    frames.push([operation.type, values, held]);
  }
  assert.deepEqual(frames, [
    ['pick',    [2, null, 1], 3],
    ['compare', [2, null, 1], 3],
    ['insert',  [2, 3, 1], null],
    ['pick',    [2, 3, null], 1],
    ['compare', [2, 3, null], 1],
    ['shift',   [2, null, 3], 1],
    ['compare', [2, null, 3], 1],
    ['shift',   [null, 2, 3], 1],
    ['insert',  [1, 2, 3], null],
  ]);
  assert.match(describe(session.current)[1], /Inserted 1 at index 0/);
  assert.equal(layoutBars(session.current).bars[0].inserted, true);
});

test('a held zero stops at an equal neighbor and retains its original order', () => {
  // Signed zeros compare equal, but deepEqual can distinguish their positions.
  const session = createStepper([0, 2, -0], insertionSort);
  while (!session.current.done) {
    const frame = session.next();
    if (frame.operation.type === 'compare' && frame.operation.a === frame.held) {
      assert.match(describe(frame)[1], /Equal values/);
    }
  }
  assert.deepEqual(session.current.values, [0, -0, 2]);
  assert.equal(session.current.shifts, 1);
});

test('holding a negative extreme preserves scale, and reset clears the gap', () => {
  const session = createStepper([4, -4, 7], insertionSort);
  const initial = session.current;
  const before = layoutBars(initial);
  const picked = layoutBars(session.next());
  assert.equal(picked.baseline, before.baseline);
  assert.equal(picked.bars[0].height, before.bars[0].height);
  assert.equal(picked.bars[1].held, -4);
  assert.deepEqual(layoutBars(session.next()).bars.map(bar => bar.kind), ['compare', 'gap', 'idle']);
  assert.deepEqual(layoutBars(session.next()).bars.map(bar => bar.kind), ['gap', 'shift', 'idle']);
  assert.deepEqual(session.reset(), initial);
  assert.equal(session.next().operation.type, 'pick');
});
