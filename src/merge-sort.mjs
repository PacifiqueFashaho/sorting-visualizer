// Ranges are half-open: [start, mid) and [mid, end).
export function* mergeSort(input) {
  const values = input.slice();

  function* sort(start, end) {
    if (end - start < 2) return;
    const mid = Math.floor((start + end) / 2);
    yield { type: 'split', start, mid, end };
    yield* sort(start, mid);
    yield* sort(mid, end);

    // Read from copies so that writing a smaller right value never
    // overwrites an unread value on the left.
    const left = values.slice(start, mid);
    const right = values.slice(mid, end);
    yield { type: 'merge', start, mid, end };
    let i = 0;
    let j = 0;
    for (let index = start; index < end; index++) {
      if (i < left.length && j < right.length) {
        yield { type: 'compare', left: start + i, right: mid + j };
      }
      // Taking the left item on ties makes the merge stable.
      const takeLeft = j === right.length || (i < left.length && left[i] <= right[j]);
      values[index] = takeLeft ? left[i++] : right[j++];
      yield { type: 'write', index, side: takeLeft ? 'left' : 'right', value: values[index] };
    }
  }

  yield* sort(0, values.length);
  return values;
}
