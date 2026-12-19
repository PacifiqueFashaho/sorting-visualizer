// The stepper owns the array. Playback only decides when to advance it.
export function createPlayback(stepper, update, clock = globalThis) {
  let timer = null;
  let speed = 1;

  function notify() {
    update(stepper.current, timer !== null);
  }

  function stop() {
    if (timer !== null) clock.clearTimeout(timer);
    timer = null;
  }

  function schedule() {
    timer = clock.setTimeout(advance, 1000 / speed);
  }

  function advance() {
    const playing = timer !== null;
    timer = null;
    const frame = stepper.next();
    if (playing && !frame.done) schedule();
    notify();
  }

  return {
    get playing() { return timer !== null; },
    play() {
      if (timer !== null || stepper.current.done) return;
      schedule();
      notify();
    },
    pause() {
      if (timer === null) return;
      stop();
      notify();
    },
    next() {
      if (timer === null && !stepper.current.done) advance();
    },
    reset() {
      stop();
      stepper.reset();
      notify();
    },
    load(newStepper) {
      stop();
      stepper = newStepper;
      notify();
    },
    setSpeed(rate) {
      if (!Number.isFinite(rate) || rate < 0.5 || rate > 4) {
        throw new RangeError('Playback speed must be between 0.5 and 4.');
      }
      if (rate === speed) return;
      speed = rate;
      if (timer !== null) {
        stop();
        schedule();
      }
    },
  };
}
