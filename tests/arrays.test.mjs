import assert from 'node:assert/strict';
import test from 'node:test';
import { MAX_SIZE, parseArray, randomArray } from '../src/arrays.mjs';
import { createStepper } from '../src/stepper.mjs';
import { bubbleSort } from '../src/bubble-sort.mjs';

test('custom values preserve order, duplicates, signs, zero and decimals', () => {
  assert.deepEqual(parseArray('  -2.5, 0, +4   -2.5\n.75\t1e-3 '), [-2.5, 0, 4, -2.5, 0.75, 0.001]);
  assert.deepEqual(parseArray('0'), [0]);
  assert.deepEqual(parseArray('0 , 0, 0'), [0, 0, 0]);
});

test('empty inputs and comma gaps never introduce zeros', () => {
  for (const text of ['', '  \n ', ',', ' ,1', '1,,2', '1,  , 4', '1, ']) {
    assert.throws(() => parseArray(text), /number/);
  }
});

test('malformed, nonfinite and underflowing numbers identify the offending position', () => {
  for (const token of ['12px', '3.1.2', 'NaN', '-Infinity', '1e400', '2e-500', '0x12', '1/2', '--2', '<b>']) {
    assert.throws(() => parseArray('1, ' + token + ', 3'), /Value 2/);
  }
});

test('twenty numbers fit but twenty-one do not', () => {
  const full = Array(20).fill('3');
  assert.equal(parseArray(full.join(',')).length, 20);
  assert.throws(() => parseArray([...full, '4'].join(' ')), /at most 20/);
});

test('random arrays use the requested size with inclusive limits of 1 and 99', () => {
  assert.deepEqual(randomArray(1, () => 0), [1]);
  assert.deepEqual(randomArray(MAX_SIZE, () => 1 - Number.EPSILON), Array(MAX_SIZE).fill(99));
  const draws = [0, 0.5, 0.5, 0.99];
  assert.deepEqual(randomArray(4, () => draws.shift()), [1, 50, 50, 99]);
});

test('invalid random sizes are rejected before generation', () => {
  for (const size of [-1, 0, 1.2, 21, Infinity, NaN, '5']) {
    assert.throws(() => randomArray(size), RangeError);
  }
});

test('largest descending input completes within the expected operation bound', () => {
  const descending = Array.from({ length: MAX_SIZE }, (_, i) => MAX_SIZE - i);
  const session = createStepper(parseArray(descending.join(', ')), bubbleSort);
  for (let n = 0; n < 380; n++) session.next();
  assert.equal(session.current.done, true);
  assert.equal(session.current.comparisons, 190);
  assert.equal(session.current.swaps, 190);
  assert.deepEqual(session.current.values, descending.reverse());
});
