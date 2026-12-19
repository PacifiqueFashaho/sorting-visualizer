// Events refer to positions in the current array, even when values repeat.
export function createStepper(input, sort) {
  const initial = input.slice();
  let events;
  let pending;
  let state;

  function reset() {
    events = sort(initial.slice());
    pending = events.next();
    state = {
      values: initial.slice(), operation: null,
      comparisons: 0, swaps: 0, shifts: 0, step: 0, done: pending.done,
      writes: 0, merge: null,
      partition: null, fixed: [],
      held: null, prefixLength: pending.value?.type === 'pick' ? 1 : 0,
    };
    return state;
  }

  function next() {
    if (pending.done) return state;
    const { type, index, start, mid, end, left = index ?? start, right = index ?? end - 1 } = pending.value;
    const values = state.values.slice();
    const partition = pending.value.partition ?? null;
    let fixed = state.fixed;
    let { held, prefixLength, merge } = state;
    const operation = { type, left, right, a: values[left] ?? held, b: values[right] ?? held };

    // Null marks an open slot. Zero is always a valid array value.
    switch (type) {
      case 'pivot':
        break;
      case 'place': {
        // Singleton children are already in their final positions.
        fixed = [...fixed, index];
        if (index - partition.start === 1) fixed.push(index - 1);
        if (partition.end - index === 2) fixed.push(index + 1);
        break;
      }
      case 'split':
      case 'merge': {
        merge = {
          start, mid, end,
          left: values.slice(start, mid), right: values.slice(mid, end),
          used: { left: 0, right: 0 },
        };
        // During a merge the two source rows own all unwritten values.
        if (type === 'merge') values.fill(null, start, end);
        break;
      }
      case 'compare':
        if (merge) {
          operation.a = merge.left[left - merge.start];
          operation.b = merge.right[right - merge.mid];
        }
        break;
      case 'write': {
        const { side, value } = pending.value;
        operation.side = side;
        operation.value = value;
        values[index] = value;
        merge = { ...merge, used: { ...merge.used, [side]: merge.used[side] + 1 } };
        break;
      }
      case 'swap':
        [values[left], values[right]] = [values[right], values[left]];
        break;
      case 'pick':
        held = values[index];
        values[index] = null;
        break;
      case 'shift':
        values[right] = values[left];
        values[left] = null;
        break;
      case 'insert':
        values[index] = held;
        held = null;
        prefixLength++;
        break;
      default:
        throw new Error(`Unsupported operation: ${type}`);
    }

    // Peek only to detect completion. Apply the pending event on the next click.
    pending = events.next();
    state = {
      values, operation, held, prefixLength, merge, partition, fixed, step: state.step + 1,
      comparisons: state.comparisons + Number(type === 'compare'),
      swaps: state.swaps + Number(type === 'swap'),
      shifts: state.shifts + Number(type === 'shift'),
      writes: state.writes + Number(type === 'write'),
      done: pending.done,
    };
    return state;
  }

  reset();
  return { next, reset, get current() { return state; } };
}
