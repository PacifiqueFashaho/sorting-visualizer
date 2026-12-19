import assert from 'node:assert/strict';
import test from 'node:test';
import { bubbleSort } from '../src/bubble-sort.mjs';

const cases = [
  ['empty', []],
  ['single value', [7]],
  ['already sorted', [1, 2, 3, 4]],
  ['reverse order', [4, 3, 2, 1]],
  ['all equal', [5, 5, 5]],
  ['duplicates, negatives and fractions', [3, -2, 0, 3, 1.5, -2]],
];

for (const [name, input] of cases) {
  test(name, () => {
    const expected = input.slice().sort((a, b) => a - b);
    const replay = input.slice();
    const steps = bubbleSort(Object.freeze(input));
    let step = steps.next();

    while (!step.done) {
      const { type, left, right } = step.value;
      assert.equal(type, 'compare');
      assert.ok(Number.isInteger(left) && left >= 0 && right < replay.length);
      assert.equal(right, left + 1);
      step = steps.next();

      if (replay[left] > replay[right]) {
        assert.deepEqual(step.value, { type: 'swap', left, right });
        [replay[left], replay[right]] = [replay[right], replay[left]];
        step = steps.next();
      }
    }

    assert.deepEqual(replay, expected);
    assert.deepEqual(step.value, expected);
  });
}

test('a sorted array stops after one pass', () => {
  assert.deepEqual([...bubbleSort([1, 2, 3])], [
    { type: 'compare', left: 0, right: 1 },
    { type: 'compare', left: 1, right: 2 },
  ]);
});
