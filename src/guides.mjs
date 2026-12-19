export const sample = [4, 1, 3, 2];

// Optional event tags keep each highlighted line beside the instruction it explains.
export const guides = {
  bubble: {
    steps: [
      'Scan from left to right. Swap neighboring values only if the left one is larger.',
      'Each pass moves the largest remaining value to the end of the active range. Skip that position on the next pass.',
      'Stop after a pass with no swaps. Every neighboring pair is then in order, so the entire array is sorted.',
    ],
    stable: true,
    ties: 'Equal values keep their original order because the swap requires a strict greater-than comparison.',
    tradeoff: 'Useful for tracing swaps by hand. On long inputs, repeated passes and many exchanges make it slow. Insertion Sort often needs less work on nearly sorted data.',
    best: 'O(n)', average: 'O(n²)', worst: 'O(n²)', space: 'O(1)',
    reason: 'Sorted input takes one pass. In reverse order, the passes make (n − 1) + (n − 2) + … + 1 comparisons. Each swap uses only temporary storage for two values.',
    example: { comparisons: 6, moves: 4, unit: 'swaps', note: 'Watch 4 reach the end on the first pass.' },
    notation: 'The end index shrinks after each pass. The loop includes both endpoints.',
    lines: [
      ['for end from n − 1 down to 1'],
      ['  swapped ← false'],
      ['  for i from 0 to end − 1'],
      ['    if A[i] > A[i + 1]', 'compare'],
      ['      swap A[i] and A[i + 1]', 'swap'],
      ['      swapped ← true'],
      ['  if not swapped'],
      ['    stop'],
    ],
  },
  insertion: {
    steps: [
      'Start with the first value. A section containing one value is already sorted.',
      'Hold the next value aside. Shift larger neighbors one place right, moving the gap left.',
      'Insert the held value when the left neighbor is smaller or equal, or when the gap reaches the start. The sorted section grows by one.',
    ],
    stable: true,
    ties: 'Equal values stay in their original order. The scan stops at an equal neighbor and inserts the held value after it.',
    tradeoff: 'A good fit for small or nearly sorted arrays. A value far from its destination forces many shifts, which makes large, disordered inputs expensive.',
    best: 'O(n)', average: 'O(n²)', worst: 'O(n²)', space: 'O(1)',
    reason: 'Sorted input needs one comparison per insertion and no shifts. In reverse order, every value shifts the entire sorted section. Only the held value and a few indices need extra storage.',
    example: { comparisons: 6, moves: 4, unit: 'shifts', note: 'The last insertion shifts 4 and 3 to make room for 2.' },
    notation: 'The gap marks the open index. Each shift moves one neighbor, while inserting the held value is a separate step.',
    lines: [
      ['for i from 1 to n − 1'],
      ['  held ← A[i]', 'pick'],
      ['  gap ← i'],
      ['  while gap > 0'],
      ['    if A[gap − 1] ≤ held', 'compare'],
      ['      break'],
      ['    A[gap] ← A[gap − 1]', 'shift'],
      ['    gap ← gap − 1'],
      ['  A[gap] ← held', 'insert'],
    ],
  },
  merge: {
    steps: [
      'Split the active range in half. Repeat on each half until every range contains at most one value.',
      'Copy the two sorted halves into the left and right rows. The smallest unused value must be at the front of one of them.',
      'Write the smaller front value to the next open index. Once a row is empty, copy the rest of the other row. Each merge produces a larger sorted range.',
    ],
    stable: true,
    ties: 'When both front values are equal, the left row wins. Its value appeared earlier in the original array, so equal values keep their order.',
    tradeoff: 'Useful when equal records must retain their order or predictable performance matters. The two temporary rows require memory proportional to the input size.',
    best: 'O(n log n)', average: 'O(n log n)', worst: 'O(n log n)', space: 'O(n)',
    reason: 'Halving gives about log₂ n levels. Each level writes all n values, even on sorted input. The largest merge needs n temporary slots, plus O(log n) nested calls.',
    example: { comparisons: 5, moves: 8, unit: 'writes', note: 'The final merge combines [1, 4] with [2, 3].' },
    notation: 'Start with sort(0, n). The upper bound hi is excluded. L[0] and R[0] are the first unused values in each row. Taking a value advances that row.',
    lines: [
      ['sort(lo, hi)'],
      ['  if hi − lo < 2 then return'],
      ['  mid ← floor((lo + hi) / 2)', 'split'],
      ['  sort(lo, mid)'],
      ['  sort(mid, hi)'],
      ['  L, R ← copy sorted halves', 'merge'],
      ['  for i from lo to hi − 1'],
      ['    if R empty or'],
      ['       (L not empty and'],
      ['        L[0] ≤ R[0])', 'compare'],
      ['      A[i] ← take front(L)', 'write-left'],
      ['    else'],
      ['      A[i] ← take front(R)', 'write-right'],
    ],
  },
  quick: {
    steps: [
      'Choose the last value in the current range as the pivot. Start the boundary at the first index.',
      'Scan up to the pivot. Each smaller value goes to the boundary, then the boundary advances. The other checked values are greater than or equal to the pivot.',
      'Place the pivot at the boundary. It is now in its final position. Sort the two remaining ranges independently, skipping the pivot.',
    ],
    stable: false,
    ties: 'Equal values can trade places. Label two equal keys A and B. With [2A, 2B], the last key is the pivot. Neither key is smaller, so the pivot swap produces [2B, 2A].',
    tradeoff: 'A good fit for randomly ordered arrays when stability is optional. This last-pivot version performs poorly on sorted, reverse-sorted or all-equal inputs.',
    best: 'O(n log n)', average: 'O(n log n)', worst: 'O(n²)', space: 'O(log n) average, O(n) worst',
    reason: 'Balanced partitions give about log₂ n levels of scans. Repeatedly fixing just one value leaves n − 1, then n − 2, and so on. Partitioning uses constant space, but nested calls use stack space.',
    example: { comparisons: 4, moves: 2, unit: 'swaps', note: 'The first pivot, 2, finishes at index 1.' },
    notation: 'Start with sort(0, n). The upper bound hi is excluded. The boundary is b. Skip swaps when both indices are the same.',
    lines: [
      ['sort(lo, hi)'],
      ['  if hi − lo < 2 then return'],
      ['  pivot ← A[hi − 1]', 'pivot'],
      ['  b ← lo'],
      ['  for i from lo to hi − 2'],
      ['    if A[i] < pivot', 'compare'],
      ['      swap A[b] and A[i]', 'swap'],
      ['      b ← b + 1'],
      ['  swap A[b] and A[hi − 1]', 'pivot-swap'],
      ['  mark b as fixed', 'place'],
      ['  sort(lo, b)'],
      ['  sort(b + 1, hi)'],
    ],
  },
};

export function eventTag({ operation, partition }) {
  if (!operation) return null;
  if (operation.type === 'write') return 'write-' + operation.side;
  if (operation.type === 'swap' && partition?.pivot === operation.left) return 'pivot-swap';
  return operation.type;
}

export function showGuide(key, name) {
  const guide = guides[key];
  const setText = (id, text) => { document.getElementById(id).textContent = text; };
  setText('guide-title', `How ${name} works`);
  setText('stability', guide.stable ? 'Stable.' : 'Unstable.');
  for (const id of ['ties', 'tradeoff', 'best', 'average', 'worst', 'space', 'reason']) {
    setText(id, guide[id]);
  }
  setText('notation', 'A holds n values, starting at index 0. ← means assign. ' + guide.notation);
  setText('sample', sample.join(', '));
  const { comparisons, moves, unit, note } = guide.example;
  setText('prediction', `Expect ${comparisons} comparisons and ${moves} ${unit}. ${note}`);
  document.querySelector('#method').replaceChildren(...guide.steps.map(text => {
    const item = document.createElement('li');
    item.textContent = text;
    return item;
  }));
  document.querySelector('#listing').replaceChildren(...guide.lines.map(([text, tag], index) => {
    const line = document.createElement('span');
    line.dataset.line = index + 1;
    if (tag) line.dataset.event = tag;
    line.textContent = text + '\n';
    return line;
  }));
}

export function highlightStep(frame) {
  const tag = eventTag(frame);
  const listing = document.getElementById('listing');
  listing.querySelector('[aria-current]')?.removeAttribute('aria-current');
  const line = tag && listing.querySelector(`[data-event="${tag}"]`);
  line?.setAttribute('aria-current', 'step');
  document.getElementById('line-status').textContent = line
    ? `Step ${frame.step} · Line ${line.dataset.line}`
    : frame.done ? 'Already sorted' : 'Ready';
}
