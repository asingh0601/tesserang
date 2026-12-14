// Settings for `ng test tesserang`: every spec file runs in its own environment, so a spec that stubs a global (matchMedia, timers,
// focus) cannot change the result of another file, and the waits on real timers get more room on a busy machine.
export default {
  test: {
    isolate: true,
    testTimeout: 20000,
  },
};
