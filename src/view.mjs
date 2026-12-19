const symbols = {
  idle: '→', compare: '≶', swap: '⇄', sorted: '✓', pick: '↑', shift: '→',
  insert: '↓', split: '↔', merge: '⇣', write: '↓',
  pivot: 'P', place: '✓',
};

const partitionLabels = {
  pivot: ['P', 'pivot'], less: ['&lt;', 'smaller than pivot'],
  greater: ['≥', 'greater than or equal to pivot'], unseen: ['?', 'unchecked'],
  sorted: ['✓', 'final position'], outside: ['', 'outside active range'],
  candidate: ['&lt;', 'smaller, awaiting swap'],
};

function partitionKind(index, { start, end, boundary, scan, pivot }, fixed, operation) {
  if (fixed.includes(index)) return 'sorted';
  if (index < start || index >= end) return 'outside';
  if (index === pivot) return 'pivot';
  if (index < boundary) return 'less';
  if (index < scan) return 'greater';
  if (operation.type === 'compare' && index === operation.left) return 'candidate';
  return 'unseen';
}

function outputIndex(merge) {
  return merge.start + merge.used.left + merge.used.right;
}

function rangeLabel(start, end) {
  return end === start + 1 ? `[${start}]` : `[${start}–${end - 1}]`;
}

// Scale both sides by the same factor, even if max - min would overflow.
export function layoutBars({ values, operation, done, held = null, prefixLength = 0, merge, partition, fixed }) {
  let high = Math.max(0, held ?? 0);
  let low = Math.min(0, held ?? 0);
  const scaleValues = merge ? [...values, ...merge.left, ...merge.right] : values;
  for (const value of scaleValues) {
    if (value === null) continue;
    high = Math.max(high, value);
    low = Math.min(low, value);
  }
  const scale = Math.max(high, -low) || 1;
  const range = high / scale - low / scale || 1;
  const baseline = low === 0 ? 100 : (high / scale / range) * 100;
  const bars = values.map((value, index) => {
    const active = operation && (index === operation.left || index === operation.right);
    if (merge && value === null) {
      return { value, index, height: 0, kind: 'open', target: index === outputIndex(merge) };
    }
    if (value === null) return { value, index, kind: 'gap', held, height: 0 };
    const ordered = index < prefixLength || (held !== null && index === prefixLength);
    let kind = done || ordered ? 'sorted' : 'idle';
    if (partition) {
      kind = partitionKind(index, partition, fixed, operation);
    } else if (merge) {
      if (index < merge.start || index >= merge.end) kind = 'outside';
      else if (operation.type === 'split') kind = index < merge.mid ? 'left-half' : 'right-half';
      else kind = 'sorted';
    } else if (active && !done) kind = operation.type;
    return {
      value, index,
      height: Math.abs(value) / scale / range * 100,
      kind, inserted: active && operation.type === 'insert', written: active && operation.type === 'write',
      marker: partition ? partitionLabels[kind] : null,
      highlighted: partition && active ? operation.type : null,
    };
  });
  return { baseline, bars };
}

function describeMerge({ merge, operation, done }) {
  const { start, mid, end, used } = merge;
  const { type, a, b, side, value, left } = operation;
  const range = rangeLabel(start, end);
  if (type === 'split') {
    return [`Split ${range} into ${rangeLabel(start, mid)} and ${rangeLabel(mid, end)}`,
      end - start === 2 ? 'Each half has one value, so both are sorted.'
        : 'Sort each half separately before merging them.'];
  }
  if (type === 'merge') {
    return [`Merge into ${range}`, 'Both rows are sorted. Compare their first unused values.'];
  }
  if (type === 'compare') {
    return [`Compare ${a} with ${b}`, a === b
      ? 'Equal values. Take the left one first to keep their order.'
      : `Take ${Math.min(a, b)} from the ${a < b ? 'left' : 'right'} row for index ${outputIndex(merge)}.`];
  }
  const action = `Write ${value} from the ${side} row to [${left}]`;
  if (done) return ['Array sorted', `Wrote ${value} at index ${left} to finish the last merge.`];
  if (outputIndex(merge) === end) return [action, `The values in ${range} are now in order.`];
  const empty = used.left === merge.left.length ? 'left' : used.right === merge.right.length ? 'right' : null;
  return [action, empty ? `The ${empty} row is empty. Copy the remaining values.`
    : 'Both rows still have values. Compare the next pair.'];
}

function describePartition({ start, end, pivot, boundary, scan }, operation, done) {
  const { type, left, right, a, b } = operation;
  if (type === 'pivot') {
    return [`Choose ${a} as pivot`, `Use the last value in ${rangeLabel(start, end)}. Start scanning at index ${start}.`];
  }
  if (type === 'compare') {
    const reason = a === b ? 'Equal to the pivot. Keep it in the ≥ group.'
      : a > b ? `${a} belongs in the ≥ group. No swap is needed.`
      : scan === left ? `Move ${a} to the smaller group at index ${boundary} next.`
      : `${a} is already on the smaller side. Advance the boundary.`;
    return [`Compare ${a} with pivot ${b}`, reason];
  }
  if (type === 'swap') {
    return [`Swap ${a} and ${b}`, pivot === left
      ? `Move pivot ${b} from index ${right} to the boundary at ${left}.`
      : `${b} joins the smaller group at [${left}]. ${a} moves to [${right}].`];
  }
  if (done) return ['Array sorted', `Pivot ${a} is fixed at index ${pivot}. All positions are final.`];
  return [`Fix pivot ${a} at index ${pivot}`, 'This pivot stays here. Continue with the remaining ranges.'];
}

export function describe({ values, operation, done, held = null, prefixLength, merge, partition }) {
  if (partition) return describePartition(partition, operation, done);
  if (merge) return describeMerge({ merge, operation, done });
  if (!operation) {
    if (!values.length) return ['Empty array', 'There are no values to sort.'];
    if (done) return ['Already sorted', 'No comparisons are needed.'];
    if (prefixLength) return ['First value in order', 'Next, hold the value at index 1 and find where it belongs.'];
    return ['Ready to start', 'Choose Play or Next Step to begin.'];
  }

  const { type, a, b, left, right } = operation;
  if (type === 'pick') {
    return [`Hold ${held} aside`, `Index ${left} is open. Compare ${held} with its left neighbor.`];
  }
  if (type === 'compare' && held !== null) {
    const reason = a > held ? `${a} is larger. Shift it one place right.`
      : a === held ? `Equal values keep their order. Insert at index ${right}.`
      : `${a} is smaller. Insert ${held} at index ${right}.`;
    return [`Compare ${a} with held value ${held}`, reason];
  }
  if (type === 'shift') {
    return [`Shift ${a} right from [${left}] to [${right}]`, left === 0
      ? `The gap is at the start. Insert ${held} at index 0 next.`
      : `The gap moves to index ${left}. Keep holding ${held}.`];
  }
  if (type === 'insert') {
    return done ? ['Array sorted', `Inserted ${a} at index ${left}. All values are in order.`]
      : [`Insert ${a} at index ${left}`, `The first ${prefixLength} values are now in order.`];
  }
  const action = type === 'swap' ? `Swapped ${a} and ${b}` : `Compared ${a} and ${b}`;
  if (done) return ['Array sorted', `${action} at indices ${left} and ${right}. All values are in order.`];
  if (type === 'swap') {
    return [action, `${b} is now at index ${left} and ${a} at index ${right}.`];
  }
  const result = a === b ? `Both values are ${a}. They keep their order.`
    : a > b ? `${a} is larger than ${b}. This pair is out of order.`
    : `${a} is smaller than ${b}. This pair is in order.`;
  return [`Compare indices ${left} and ${right}`, result];
}

function barMarkup({ value, index, height, kind, held, inserted, written, target, marker, highlighted }) {
  if (kind === 'open') {
    return `<li class="open" aria-label="Index ${index}, ${target ? 'next write' : 'empty'}">
      <div aria-hidden="true" class="slot ${target ? 'target' : ''}">${target ? '↓' : ''}</div>
      <span aria-hidden="true" class="index">[${index}]</span>
    </li>`;
  }
  if (kind === 'gap') {
    return `<li class="gap" aria-label="Index ${index}, open position for held value ${held}">
      <div aria-hidden="true" class="slot"><span class="value">${held}</span>↓</div>
      <span aria-hidden="true" class="index">[${index}]</span>
    </li>`;
  }
  const direction = value < 0 ? 'negative' : value === 0 ? 'zero' : 'positive';
  const status = marker ? marker[1] : inserted ? 'inserted' : written ? 'just written' : {
    idle: '', compare: 'comparing', swap: 'swapped', sorted: 'in order', shift: 'shifted right',
    'left-half': 'left half', 'right-half': 'right half', outside: 'outside current range',
  }[kind];
  return `<li aria-label="Index ${index}, value ${value} ${status}" class="${highlighted ? 'active-' + highlighted : ''}">
    <div aria-hidden="true" class="bar ${kind} ${direction}${inserted || written ? ' placed' : ''}" style="height:${height}%">
      <span class="value">${value}</span>
    </div>
    <span aria-hidden="true" class="index">[${index}]${marker ? `<b>${marker[0]}</b>` : ''}</span>
  </li>`;
}

function renderPartition({ partition, values, operation, done }) {
  const panel = document.querySelector('#partition');
  if (!partition) {
    panel.textContent = done ? 'No partition needed.' : 'Choose a pivot → Partition the range → Repeat on each side';
    return;
  }
  const { start, end, boundary, pivot } = partition;
  const position = operation.type === 'place' ? 'Final index' : 'Boundary';
  panel.innerHTML = `<span>Range <b>${rangeLabel(start, end)}</b></span>
    <span>Pivot <b>${values[pivot]} at [${pivot}]</b></span>
    <span>${position} <b>[${boundary}]</b></span>`;
}

function renderSources({ merge, operation, done }) {
  const sources = document.querySelector('#sources');
  if (!merge) {
    sources.textContent = done ? 'No split is needed.' : 'Split into halves → Sort each half → Merge in order';
    return;
  }
  const { start, mid, end, used } = merge;
  // Keep the scrollable lists mounted so keyboard focus survives each tick.
  if (!sources.querySelector('ol')) {
    sources.innerHTML = ['left', 'right'].map(side =>
      `<div class="source-row ${side}-half"><strong></strong><ol role="list"></ol></div>`
    ).join('');
  }
  for (const side of ['left', 'right']) {
    const container = sources.querySelector(`.${side}-half`);
    const row = container.querySelector('ol');
    const label = side === 'left' ? `Left ${rangeLabel(start, mid)}` : `Right ${rangeLabel(mid, end)}`;
    container.querySelector('strong').textContent = label;
    row.setAttribute('aria-label', label);
    row.innerHTML = merge[side].map((value, i) => {
      const consumed = i < used[side];
      const comparing = operation.type === 'compare' && i === used[side];
      const written = operation.side === side && i === used[side] - 1;
      const kind = written ? 'written' : comparing ? 'compare' : '';
      const status = written ? 'just written' : consumed ? 'used' : comparing ? 'comparing' : '';
      return `<li class="${kind}${consumed ? ' used' : ''}" aria-label="${value} ${status}">${value}</li>`;
    }).join('');
    row.tabIndex = row.scrollWidth > row.clientWidth ? 0 : -1;
    if (row.tabIndex < 0) continue;
    const active = row.querySelector('.compare, .written, li:not(.used)') || row.lastElementChild;
    row.scrollLeft = active.offsetLeft - 8;
  }
}

export function render(state, playing = false) {
  const { baseline, bars } = layoutBars(state);
  const chart = document.querySelector('#bars');
  chart.style.setProperty('--baseline', `${baseline}%`);
  chart.style.setProperty('--columns', bars.length || 1);
  const labels = bars.map(bar => bar.value ?? bar.held ?? '');
  if (state.merge) labels.push(...state.merge.left, ...state.merge.right);
  chart.style.setProperty('--digits', Math.max(2, ...labels.map(value => String(value).length)));
  chart.classList.toggle('signed', baseline < 100);
  chart.innerHTML = bars.length ? bars.map(barMarkup).join('') : '<li>No values</li>';
  const merging = document.body.dataset.algorithm === 'merge';
  const quick = document.body.dataset.algorithm === 'quick';
  if (merging) renderSources(state);
  if (quick) renderPartition(state);

  // Scroll only the plot, keeping the playback controls in place.
  const viewport = chart.parentElement;
  if (!state.operation || (state.done && !merging && !quick && state.operation.type !== 'insert')) {
    viewport.scrollLeft = 0;
  } else if (chart.clientWidth > viewport.clientWidth) {
    const cell = chart.clientWidth / bars.length;
    let { left, right } = state.operation;
    if (state.partition && (right - left + 1) * cell > viewport.clientWidth) {
      // The pivot remains visible in the summary. Follow the scan or swap destination.
      right = left;
    }
    if (state.merge) {
      const target = Math.min(outputIndex(state.merge), state.merge.end - 1);
      // Keep the last write and next destination visible together when possible.
      left = state.operation.type === 'write' && 2 * cell <= viewport.clientWidth ? left : target;
      right = target;
    }
    const start = Math.min(left, right) * cell;
    const end = (Math.max(left, right) + 1) * cell;
    if (start < viewport.scrollLeft) viewport.scrollLeft = Math.floor(start);
    else if (end > viewport.scrollLeft + viewport.clientWidth) {
      viewport.scrollLeft = Math.ceil(end - viewport.clientWidth);
    }
  }

  const step = state.step;
  const [title, explanation] = playing && !state.operation
    ? ['Playing', quick ? 'Choosing the last value as pivot.' : merging ? 'Starting with the first split.'
      : state.prefixLength ? 'Starting with the value at index 1.' : 'Starting with the first comparison.']
    : describe(state);
  const kind = state.done ? 'sorted' : state.operation?.type || 'idle';
  document.querySelector('#comparisons').textContent = state.comparisons;
  document.querySelector('#moves').textContent = state.swaps + state.shifts + state.writes;
  document.querySelector('#step').textContent = `Step ${step}`;
  document.querySelector('#symbol').textContent = symbols[kind];
  document.querySelector('#symbol').className = kind;
  // Avoid queuing a screen-reader announcement for every automatic step.
  const status = document.querySelector('#announcement');
  const message = playing ? 'Playing. Pause to review the current step.'
    : `Step ${step}. ${title}. ${explanation}`;
  if (status.textContent !== message) status.textContent = message;
  document.querySelector('#action').textContent = title;
  document.querySelector('#explanation').textContent = explanation;
  // Keep focus on the last step so a keyboard user can still hear the result.
  document.querySelector('#next').setAttribute('aria-disabled', String(playing || state.done));
  const play = document.querySelector('#play');
  play.setAttribute('aria-disabled', String(state.done));
  play.classList.toggle('playing', playing);
  play.querySelector('span').textContent = playing ? 'Pause' : 'Play';
}
