import { bubbleSort } from './bubble-sort.mjs';
import { insertionSort } from './insertion-sort.mjs';
import { mergeSort } from './merge-sort.mjs';
import { quickSort } from './quick-sort.mjs';
import { createStepper } from './stepper.mjs';
import { createPlayback } from './playback.mjs';
import { render } from './view.mjs';
import { showGuide, highlightStep } from './guides.mjs';
import { MAX_SIZE, parseArray, randomArray } from './arrays.mjs';

const algorithms = {
  bubble: {
    sort: bubbleSort, name: 'Bubble Sort', moves: 'Swaps', ordered: 'Sorted',
    summary: 'Compare neighboring values and swap them if the left one is larger.',
  },
  insertion: {
    sort: insertionSort, name: 'Insertion Sort', moves: 'Shifts', ordered: 'In order',
    summary: 'Shift larger values right to make room for the held value.',
  },
  merge: {
    sort: mergeSort, name: 'Merge Sort', moves: 'Writes', ordered: 'Merged',
    summary: 'Split into smaller halves, then merge the sorted halves in order.',
  },
  quick: {
    sort: quickSort, name: 'Quick Sort', moves: 'Swaps', ordered: 'Fixed',
    summary: 'Choose the last value as the pivot. Move smaller values to its left.',
  },
};

let original = [42, 18, 64, 32, 54, 12, 46, 26];
let sort = selectedSort();
const initial = createStepper(original, sort);
const playback = createPlayback(initial, display);

function display(frame, playing) {
  render(frame, playing);
  highlightStep(frame);
}
const speed = document.querySelector('#speed');
const size = document.querySelector('#size');
const editor = document.querySelector('#editor');
const values = document.querySelector('#values');
const error = document.querySelector('#array-error');

for (let n = 1; n <= MAX_SIZE; n++) size.add(new Option(n, n));
size.value = original.length;

function load(numbers) {
  original = numbers;
  size.value = numbers.length;
  playback.load(createStepper(numbers, sort));
  document.querySelector('#loaded').textContent = `Loaded array: ${numbers.join(', ')}.`;
}

function selectedSort() {
  const key = document.querySelector('input[name="algorithm"]:checked').value;
  const { name, summary, moves, ordered, sort } = algorithms[key];
  document.body.dataset.algorithm = key;
  document.title = `${name} · SortLab`;
  document.querySelector('#title').textContent = name;
  document.querySelector('.panel').setAttribute('aria-label', `Step through ${name}`);
  document.querySelector('#summary').textContent = summary;
  document.querySelector('#move-label').textContent = moves;
  document.querySelector('#ordered').textContent = ordered;
  showGuide(key, name);
  return sort;
}

document.querySelector('.algorithms').addEventListener('change', () => {
  sort = selectedSort();
  playback.load(createStepper(original, sort));
});

function clearError() {
  error.textContent = '';
  values.removeAttribute('aria-invalid');
}

document.querySelector('#random').addEventListener('click', () => {
  load(randomArray(Number(size.value)));
});
document.querySelector('#custom').addEventListener('click', () => {
  clearError();
  values.value = original.join(', ');
  editor.showModal();
  values.select();
});
document.querySelector('#cancel').addEventListener('click', () => editor.close());
values.addEventListener('input', clearError);
document.querySelector('#array-form').addEventListener('submit', event => {
  event.preventDefault();
  let numbers;
  try {
    numbers = parseArray(values.value);
  } catch (problem) {
    error.textContent = problem.message;
    values.setAttribute('aria-invalid', 'true');
    values.focus();
    return;
  }
  editor.close();
  load(numbers);
});

document.querySelector('#play').addEventListener('click', () => {
  if (playback.playing) playback.pause();
  else playback.play();
});
document.querySelector('#next').addEventListener('click', playback.next);
document.querySelector('#reset').addEventListener('click', playback.reset);
speed.addEventListener('change', () => playback.setSpeed(Number(speed.value)));
playback.setSpeed(Number(speed.value));
display(initial.current);
