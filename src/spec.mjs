const MAX_DIMENSION = 70;

// Structural validity only. Mismatched totals between axes are legal specs,
// whose satisfiability is decided by the solver, not an input-format error.
export function assertSpec(spec) {
  if (spec === null || typeof spec !== 'object') throw new TypeError('spec must be an object');
  const { width, height, rows, columns } = spec;
  for (const dimension of [width, height]) {
    if (!Number.isInteger(dimension) || dimension < 1 || dimension > MAX_DIMENSION) {
      throw new RangeError(`dimensions must be integers in 1..${MAX_DIMENSION}`);
    }
  }
  for (const [axis, count, length] of [[rows, height, width], [columns, width, height]]) {
    if (!Array.isArray(axis) || axis.length !== count) throw new TypeError('clue axis has incorrect shape');
    for (const runs of axis) {
      if (!Array.isArray(runs)) throw new TypeError('clue line must be an array');
      let required = Math.max(0, runs.length - 1);
      for (const run of runs) {
        if (!Number.isSafeInteger(run) || run < 1) throw new TypeError('clue runs must be positive safe integers');
        required += run;
        if (required > length) throw new RangeError('clue runs and separators exceed line length');
      }
    }
  }
}
