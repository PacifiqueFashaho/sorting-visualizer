import test from 'node:test';
import assert from 'node:assert/strict';
import { bubbleSort } from '../src/bubble-sort.mjs';
import { insertionSort } from '../src/insertion-sort.mjs';
import { mergeSort } from '../src/merge-sort.mjs';
import { quickSort } from '../src/quick-sort.mjs';
import { createStepper } from '../src/stepper.mjs';
import { guides, sample, eventTag } from '../src/guides.mjs';

const algorithms = { bubble: bubbleSort, insertion: insertionSort, merge: mergeSort, quick: quickSort };

for (const [key, sort] of Object.entries(algorithms)) {
  const guide = guides[key];
  test(key + ' example matches the visualizer counters and result', () => {
    const session = createStepper(sample, sort);
    while (!session.current.done) session.next();
    const { comparisons, moves, unit } = guide.example;
    assert.equal(session.current.comparisons, comparisons);
    assert.equal(session.current[unit], moves);
    assert.deepEqual(session.current.values, [1, 2, 3, 4]);
  });

  test(key + ' stability explanation agrees with the order of equal keys', () => {
    // Both zeros compare equal, but deepEqual distinguishes their identities.
    const session = createStepper([0, -0], sort);
    while (!session.current.done) session.next();
    assert.deepEqual(session.current.values, guide.stable ? [0, -0] : [-0, 0]);
  });

  test(key + ' maps each operation to exactly one pseudocode line', () => {
    const tags = guide.lines.map(([, tag]) => tag).filter(Boolean);
    const seen = new Set();
    assert.equal(new Set(tags).size, tags.length);
    for (const input of [[], [1], sample, [1, 2, 3], [2, 2], [3, -1, 0, -1, 2.5]]) {
      const session = createStepper(input, sort);
      assert.equal(eventTag(session.current), null);
      while (!session.current.done) {
        const tag = eventTag(session.next());
        assert.ok(tags.includes(tag), 'Missing pseudocode for ' + tag);
        seen.add(tag);
      }
      assert.equal(eventTag(session.reset()), null);
    }
    assert.deepEqual(seen, new Set(tags));
  });
}
