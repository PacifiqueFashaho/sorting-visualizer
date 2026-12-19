/**
 * Each pass inserts one held value into the sorted prefix.
 * During a comparison, right is the open position for the held value.
 */
export function* insertionSort(input) {
  const values = input.slice();
  for (let index = 1; index < values.length; index++) {
    const held = values[index];
    let gap = index;
    yield { type: 'pick', index };

    while (gap > 0) {
      yield { type: 'compare', left: gap - 1, right: gap };
      // Stopping on equality preserves the original order of equal values.
      if (values[gap - 1] <= held) break;
      values[gap] = values[gap - 1];
      yield { type: 'shift', left: gap - 1, right: gap };
      gap--;
    }

    values[gap] = held;
    yield { type: 'insert', index: gap };
  }
  return values;
}
