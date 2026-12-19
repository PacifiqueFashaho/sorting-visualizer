/**
 * Yield adjacent comparisons and swaps for an array of finite numbers.
 * Replay each swap on a separate copy of the input to follow the sort.
 * The generator's return value is the sorted copy.
 */
export function* bubbleSort(input) {
  const values = input.slice();

  // Each pass places the largest remaining value at end.
  for (let end = values.length - 1; end > 0; end--) {
    let swapped = false;
    for (let left = 0; left < end; left++) {
      const right = left + 1;
      yield { type: 'compare', left, right };

      if (values[left] > values[right]) {
        [values[left], values[right]] = [values[right], values[left]];
        swapped = true;
        yield { type: 'swap', left, right };
      }
    }
    if (!swapped) break;
  }

  return values;
}
