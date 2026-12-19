// Lomuto partitioning on half-open ranges [start, end).
export function* quickSort(input) {
  const values = input.slice();

  function* sort(start, end) {
    if (end - start < 2) return;
    let pivot = end - 1;
    let boundary = start;
    // Before placement: [start, boundary) < pivot, [boundary, scan) >= pivot.
    // Snapshot indices, not the array, so playback can replay each exchange.
    const partition = scan => ({ start, end, pivot, boundary, scan });
    yield { type: 'pivot', index: pivot, partition: partition(start) };

    for (let scan = start; scan < end - 1; scan++) {
      const smaller = values[scan] < values[pivot];
      const needsSwap = smaller && boundary !== scan;
      if (smaller && !needsSwap) boundary++;
      yield {
        type: 'compare', left: scan, right: pivot,
        partition: partition(needsSwap ? scan : scan + 1),
      };
      if (needsSwap) {
        const left = boundary++;
        [values[left], values[scan]] = [values[scan], values[left]];
        yield { type: 'swap', left, right: scan, partition: partition(scan + 1) };
      }
    }

    if (boundary !== pivot) {
      const right = pivot;
      [values[boundary], values[right]] = [values[right], values[boundary]];
      pivot = boundary;
      yield { type: 'swap', left: boundary, right, partition: partition(end) };
    }
    yield { type: 'place', index: pivot, partition: partition(end) };
    yield* sort(start, pivot);
    yield* sort(pivot + 1, end);
  }

  yield* sort(0, values.length);
  return values;
}
