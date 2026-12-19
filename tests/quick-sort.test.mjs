import assert from 'node:assert/strict';
import test from 'node:test';
import { quickSort } from '../src/quick-sort.mjs';
import { createStepper } from '../src/stepper.mjs';
import { layoutBars, describe } from '../src/view.mjs';
import { createPlayback } from '../src/playback.mjs';
import { mergeSort } from '../src/merge-sort.mjs';

const numeric = (a, b) => a - b;

for (const [name, input] of [
  ['empty', []],
  ['single value', [0]],
  ['two reversed', [2, 1]],
  ['sorted', [1, 2, 3, 4, 5]],
  ['reverse sorted', [5, 4, 3, 2, 1]],
  ['all equal', [7, 7, 7, 7]],
  ['duplicate pivots', [4, 2, 4, 1, 4, 2, 4]],
  ['signed decimals and zero pivot', [3, -2.5, 0, 3.5, -1, 0]],
  ['maximum size', Array.from({ length: 20 }, (_, i) => (i * 7) % 13 - 5)],
]) {
  test('quick sort partitions and replay: ' + name, () => {
    const expected = input.slice().sort(numeric);
    const generator = quickSort(Object.freeze(input));
    const stepper = createStepper(input, quickSort);
    const replay = input.slice();
    let comparisons = 0;
    let swaps = 0;
    let pivots = 0;
    let placements = 0;
    let key;
    let event = generator.next();
    while (!event.done) {
      const { type, left, right, partition } = event.value;
      const { start, end, pivot, boundary, scan } = partition;
      assert.ok(start >= 0 && start < end - 1 && end <= input.length);
      assert.ok(start <= boundary && boundary <= scan && scan <= end);
      if (type === 'pivot') {
        pivots++;
        assert.equal(pivot, end - 1);
        assert.equal(boundary, start);
        assert.equal(scan, start);
        key = replay[pivot];
      } else if (type === 'compare') {
        comparisons++;
        assert.equal(right, pivot);
        assert.ok(start <= left && left < pivot);
      } else if (type === 'swap') {
        swaps++;
        assert.ok(start <= left && left < right && right < end);
        [replay[left], replay[right]] = [replay[right], replay[left]];
      } else {
        assert.equal(type, 'place');
        placements++;
        assert.equal(pivot, boundary);
        assert.equal(scan, end);
        assert.equal(replay[pivot], expected[pivot]);
      }
      const frame = stepper.next();
      assert.deepEqual(frame.values, replay);
      assert.equal(frame.values[pivot], key);
      assert.ok(replay.slice(start, boundary).every(v => v < key));
      assert.ok(replay.slice(boundary, scan).every(v => v >= key));
      for (const index of frame.fixed) assert.equal(replay[index], expected[index]);
      if (type === 'place') assert.ok(frame.fixed.includes(pivot));
      event = generator.next();
    }
    assert.deepEqual(event.value, expected);
    assert.equal(placements, pivots);
    const last = stepper.current;
    assert.ok(last.done);
    assert.deepEqual(last.values, expected);
    assert.equal(last.step, comparisons + swaps + pivots + placements);
    assert.equal(last.comparisons, comparisons);
    assert.equal(last.swaps, swaps);
    assert.ok(layoutBars(last).bars.every(bar => bar.kind === 'sorted'));
    assert.equal(stepper.next(), last);
  });
}

test('pivot, candidate, exchanged groups and placement are distinct frames', () => {
  const session = createStepper([4, 1, 3], quickSort);
  const kinds = () => layoutBars(session.next()).bars.map(bar => bar.kind);
  assert.deepEqual(kinds(), ['unseen', 'unseen', 'pivot']);
  assert.deepEqual(kinds(), ['greater', 'unseen', 'pivot']);
  const comparison = session.next();
  assert.deepEqual(layoutBars(comparison).bars.map(b => b.kind), ['greater', 'candidate', 'pivot']);
  assert.deepEqual(kinds(), ['less', 'greater', 'pivot']);
  assert.deepEqual(kinds(), ['less', 'pivot', 'greater']);
  assert.deepEqual(kinds(), ['sorted', 'sorted', 'sorted']);
  assert.equal(describe(session.current)[0], 'Array sorted');
  assert.deepEqual(comparison.values, [4, 1, 3]);
  assert.equal(comparison.partition.boundary, 0);
});

test('worst case uses 190 comparisons for 20 sorted or equal values, without self-swaps', () => {
  for (const input of [Array.from({ length: 20 }, (_, i) => i), Array(20).fill(3)]) {
    const session = createStepper(input, quickSort);
    while (!session.current.done) session.next();
    assert.equal(session.current.comparisons, 190);
    assert.equal(session.current.swaps, input[0] === 3 ? 19 : 0);
  }
});

test('reset and switching algorithms cancel playback and clear all partition state', () => {
  const input = [4, 2, 1, 3];
  const session = createStepper(input, quickSort);
  const timers = new Set();
  const clock = {
    setTimeout(fn) { timers.add(fn); return fn; },
    clearTimeout(fn) { timers.delete(fn); },
  };
  let frame;
  const player = createPlayback(session, state => { frame = state; }, clock);
  for (const reset of [true, false]) {
    do { player.next(); } while (!frame.fixed.length);
    player.play();
    if (reset) player.reset();
    else player.load(createStepper(input, mergeSort));
    assert.equal(timers.size, 0);
    assert.equal(frame.partition, null);
    assert.deepEqual(frame.fixed, []);
    assert.deepEqual(frame.values, input);
  }
  player.next();
  assert.equal(frame.operation.type, 'split');
});
