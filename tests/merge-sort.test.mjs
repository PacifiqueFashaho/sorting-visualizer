import assert from 'node:assert/strict';
import test from 'node:test';
import { mergeSort } from '../src/merge-sort.mjs';
import { createStepper } from '../src/stepper.mjs';
import { describe, layoutBars } from '../src/view.mjs';
import { createPlayback } from '../src/playback.mjs';
import { bubbleSort } from '../src/bubble-sort.mjs';

const numeric = (a, b) => a - b;

for (const [name, input] of [
  ['empty', []],
  ['one value', [0]],
  ['sorted', [1, 2, 3, 4]],
  ['reverse', [4, 3, 2, 1]],
  ['all equal', [3, 3, 3, 3, 3]],
  ['odd length with signed decimals', [0, -1.5, 2, 2, 3.75, -4, 0]],
  ['maximum length', Array.from({ length: 20 }, (_, i) => (i * 7) % 13 - 5)],
]) {
  test('merge sort preserves every value and sorts each merged range: ' + name, () => {
    const session = createStepper(Object.freeze(input), mergeSort);
    const expected = input.slice().sort(numeric);
    const events = mergeSort(input);
    let splits = 0;
    let merges = 0;
    let writes = 0;
    let comparisons = 0;
    const stack = [];
    let event = events.next();
    while (!event.done) {
      const before = session.current;
      assert.equal(before.done, false);
      const frame = session.next();
      const { merge, values, operation } = frame;
      const { start, mid, end, left, right, used } = merge;
      assert.equal(operation.type, event.value.type);
      assert.equal(frame.step, before.step + 1);
      assert.ok(0 <= start && start < mid && mid < end && end <= input.length);
      assert.equal(mid, Math.floor((start + end) / 2));
      const present = values.filter(value => value !== null);
      if (operation.type === 'split') {
        splits++;
        stack.push([start, mid, end]);
        assert.deepEqual(values, before.values);
        assert.deepEqual([...left, ...right], values.slice(start, end));
      } else {
        present.push(...left.slice(used.left), ...right.slice(used.right));
        const cursor = start + used.left + used.right;
        assert.ok(values.slice(cursor, end).every(value => value === null));
        assert.deepEqual(values.slice(start, cursor),
          input.slice(start, end).sort(numeric).slice(0, cursor - start));
        if (operation.type === 'merge') {
          merges++;
          assert.deepEqual(stack.pop(), [start, mid, end]);
          assert.deepEqual(left, input.slice(start, mid).sort(numeric));
          assert.deepEqual(right, input.slice(mid, end).sort(numeric));
        } else if (operation.type === 'compare') {
          comparisons++;
          assert.ok(used.left < left.length && used.right < right.length);
          assert.equal(operation.a, left[used.left]);
          assert.equal(operation.b, right[used.right]);
          assert.deepEqual(values, before.values);
        } else {
          writes++;
          assert.equal(operation.type, 'write');
          assert.equal(operation.left, cursor - 1);
          assert.equal(operation.value, merge[operation.side][used[operation.side] - 1]);
          assert.equal(before.merge.used[operation.side] + 1, used[operation.side]);
        }
      }
      assert.deepEqual(present.sort(numeric), expected);
      event = events.next();
    }
    assert.deepEqual(stack, []);
    assert.equal(splits, Math.max(0, input.length - 1));
    assert.equal(merges, splits);
    assert.deepEqual(event.value, expected);
    const last = session.current;
    assert.equal(last.done, true);
    assert.deepEqual(last.values, expected);
    assert.equal(last.writes, writes);
    assert.equal(last.comparisons, comparisons);
    assert.equal(last.step, comparisons + writes + splits + merges);
    assert.equal(session.next(), last);
  });
}

test('split, open slots, comparison and writes preserve scale and identify the target', () => {
  const session = createStepper([4, -2], mergeSort);
  const initial = layoutBars(session.current);
  const split = session.next();
  assert.deepEqual(layoutBars(split).bars.map(b => b.kind), ['left-half', 'right-half']);
  const merging = layoutBars(session.next());
  assert.equal(merging.baseline, initial.baseline);
  assert.deepEqual(merging.bars.map(b => b.target), [true, false]);
  const compare = session.next();
  assert.match(describe(compare)[1], /right row/);
  const write = session.next();
  assert.deepEqual(write.values, [-2, null]);
  assert.equal(layoutBars(write).bars[1].target, true);
  assert.match(describe(write)[1], /right row is empty/);
  assert.deepEqual(compare.merge.used, { left: 0, right: 0 });
  const last = session.next();
  assert.equal(last.comparisons, 1);
  assert.equal(last.writes, 2);
  assert.equal(last.done, true);
  assert.equal(describe(last)[0], 'Array sorted');
});

test('equal keys come from the left first and the remaining row needs no comparison', () => {
  const session = createStepper([0, -0], mergeSort);
  session.next();
  session.next();
  assert.match(describe(session.next())[1], /left one first/);
  assert.equal(session.next().operation.side, 'left');
  assert.deepEqual(session.next().values, [0, -0]);
  assert.equal(session.current.comparisons, 1);
});

test('reset and switching algorithms discard unfinished merges and timers', () => {
  const input = [2, 1, 0];
  const session = createStepper(input, mergeSort);
  const timers = new Set();
  const clock = {
    setTimeout(fn) { timers.add(fn); return fn; },
    clearTimeout(fn) { timers.delete(fn); },
  };
  let current;
  const player = createPlayback(session, frame => { current = frame; }, clock);
  for (const action of ['reset', 'switch']) {
    for (let i = 0; i < 5; i++) player.next();
    assert.ok(current.values.includes(null));
    player.play();
    if (action === 'reset') player.reset();
    else player.load(createStepper(input, bubbleSort));
    assert.deepEqual(current.values, input);
    assert.equal(current.merge, null);
    assert.equal(current.writes, 0);
    assert.equal(timers.size, 0);
  }
  player.next();
  assert.equal(current.operation.type, 'compare');
});
