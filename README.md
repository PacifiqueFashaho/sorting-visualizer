# SortLab

[![CI status on main](https://github.com/PacifiqueFashaho/sorting-visualizer/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/PacifiqueFashaho/sorting-visualizer/actions/workflows/ci.yml)
[![Latest GitHub release](https://img.shields.io/github/v/release/PacifiqueFashaho/sorting-visualizer)](https://github.com/PacifiqueFashaho/sorting-visualizer/releases/latest)
[![MIT License](https://img.shields.io/github/license/PacifiqueFashaho/sorting-visualizer)](LICENSE)
[![Open the SortLab live demo on GitHub Pages](https://img.shields.io/badge/GitHub%20Pages-live%20demo-0969da)](https://pacifiquefashaho.me/sorting-visualizer/)

**[Try the live demo](https://pacifiquefashaho.me/sorting-visualizer/)**

SortLab is an interactive sorting visualizer built with HTML, CSS and JavaScript. Step through Bubble Sort, Insertion Sort, Merge Sort and Quick Sort on the same array. Each operation updates the chart, an explanation, the counters and a highlighted line of pseudocode.

## Run locally

Use a modern browser and Node.js. The local server and tests have been checked with Node.js 24.24.0. Everything uses browser APIs or Node built-ins. There are no packages to install or build steps.

1. Open a terminal in the directory containing this README.
2. Run `node serve.mjs`.
3. Open [SortLab on localhost](http://127.0.0.1:4173/). Press **Ctrl+C** in the terminal to stop the server.

Use the HTTP address because browsers can block module imports when you open `index.html` directly. If port 4173 is already in use, check whether the preview is already running. The server listens only on the local loopback interface and serves the application files listed in [serve.mjs](serve.mjs).

## Try one array four ways

1. Select **Custom**, enter `4, 1, 3, 2` and choose **Load array**.
2. Choose **Bubble Sort** and press **Next Step** twice. The first step compares 4 and 1. The second swaps them.
3. Choose **Play**, then **Pause** at an interesting step. Follow **How it works** to see the corresponding pseudocode line and the algorithm guide. **Back to chart** returns to the visualization.
4. Run to completion and switch algorithms. Each switch starts from the same original array, so you can compare the results below.

| Algorithm | What to watch | Comparisons | Other operations counted |
| --- | --- | ---: | ---: |
| Bubble Sort | Each pass puts the largest remaining value at the right end. | 6 | 4 swaps |
| Insertion Sort | The held value sits above the gap as larger values shift right. | 6 | 4 shifts |
| Merge Sort | Two source rows feed the next open slot. Crossed-out values have already been written. | 5 | 8 writes |
| Quick Sort | The last value is the pivot. The boundary separates smaller values from the other checked values. | 4 | 2 swaps |

All four finish at `[1, 2, 3, 4]`. The step number includes events such as picking up a value, splitting a range or fixing a pivot. A swap, a shift and a write represent different amounts of work. The counters describe the execution trace and cannot be used as a timing benchmark.

## Controls

| Control | Behavior |
| --- | --- |
| Algorithm selector | Stops playback, restores the loaded input and clears the counters. |
| Size and Random | Choose 1–20 values, then generate integers from 1 through 99. Repeats are possible. |
| Custom | Load 1–20 finite numbers separated by commas, spaces or newlines. Try `3.5, -2, 0, -2, 4`. Missing entries such as `1,,3` produce an error. |
| Next Step | Apply exactly one event while paused. The final event completes the run. |
| Play / Pause | Start automatic stepping or hold the current frame for inspection. |
| Speed | Choose 0.5×, 1×, 1.5×, 2× or 4×. At 1× the target interval is one second per event. |
| Reset | Stop and restore the most recently loaded array. Reset and algorithm changes preserve speed. |

Loading a valid array starts a new paused run. Opening the editor leaves playback running, so pause first to preserve a particular frame. Invalid submissions and cancellation leave the existing run intact. A single value starts complete.

### Keyboard and accessibility

- Use **Tab** and **Shift+Tab** to move between controls. Use the **arrow keys** to change the selected algorithm, size or speed.
- Use **Enter** or **Space** on buttons, **Enter** on links and **Escape** to cancel the custom array dialog.
- Values are labeled and indices start at zero. Negative bars extend below the baseline. On narrow screens, focus a scrollable chart, source row or code block and use the arrow keys to inspect it.
- Patterns, symbols and operation descriptions supplement color. Manual steps update a live status message. During automatic playback, pause to hear the current operation without queuing an announcement for every frame.

## Algorithm costs

Here *n* is the number of values. Average time assumes a random ordering of distinct values. A stable sort preserves the relative order of items with equal keys.

| Implementation | Best time | Average time | Worst time | Auxiliary space | Stable |
| --- | --- | --- | --- | --- | --- |
| [Bubble](src/bubble-sort.mjs), early exit | O(n) | O(n²) | O(n²) | O(1) | Yes |
| [Insertion](src/insertion-sort.mjs), right shifts | O(n) | O(n²) | O(n²) | O(1) | Yes |
| [Merge](src/merge-sort.mjs), top down | O(n log n) | O(n log n) | O(n log n) | O(n) | Yes |
| [Quick](src/quick-sort.mjs), last pivot | O(n log n) | O(n log n) | O(n²) | O(log n) average, O(n) worst | No |

These bounds describe the core algorithms, including recursive calls. SortLab also copies the input and maintains O(n) display state. Try a sorted array to see Bubble Sort stop after one pass and Quick Sort repeatedly choose the largest remaining pivot. The last-pivot rule also gives quadratic behavior on all-equal input.

## Design

- [main.mjs](src/main.mjs) connects the controls to a sorting session. [arrays.mjs](src/arrays.mjs) validates custom input and generates random values.
- Each sorting generator works on a copy and yields events as needed. [stepper.mjs](src/stepper.mjs) applies one event to a new display snapshot and looks ahead one event to detect completion. It keeps the held value, merge rows and partition boundaries separate from the bar positions.
- [playback.mjs](src/playback.mjs) shares the manual stepper and schedules one timeout at a time. Pausing, resetting or loading a new run cancels the pending timeout.
- [view.mjs](src/view.mjs) renders the snapshot. [guides.mjs](src/guides.mjs) maps event types to pseudocode lines and provides the explanations, examples and trade-offs.

## Testing

Run the complete suite from the project root.

```sh
node --test
```

Run a single suite with a file path, for example `node --test tests/merge-sort.test.mjs`. The [tests](tests/) check sorted output, intermediate states, duplicate ordering, invalid inputs, timer behavior, chart layout calculations and the guide examples. They use Node's built-in test runner.

For a browser smoke test, try the shared example above with keyboard controls. Pause during a merge, reset, then switch algorithms while playing. Check that the array and counters reset, speed is preserved and focus stays usable. Repeat with a narrow window and a 20-value array.

## Limitations

- The 20-value cap keeps individual operations readable. Long labels and large arrays may require horizontal scrolling inside the chart.
- Values use JavaScript floating-point numbers. Very large integers and long decimals may round. The chart scales to the largest magnitudes, so very small nonzero bars may be hard to see.
- Playback moves forward only. Reset and step again to revisit an earlier point. Reloading the page discards the current run.
- The automated tests do not launch a browser or verify how a screen reader speaks the page.
