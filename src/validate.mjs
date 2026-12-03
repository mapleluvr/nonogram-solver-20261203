import { assertSpec } from './spec.mjs';

// Independent checker: scan run lengths directly. No search, domain masks,
// automaton transitions or propagation helpers are imported from the solver.
function matches(length, cellAt, expected) {
  let run = 0;
  let next = 0;
  for (let i = 0; i <= length; i++) {
    if (i < length && cellAt(i) === 1) run++;
    else if (run > 0) {
      if (expected[next++] !== run) return false;
      run = 0;
    }
  }
  return next === expected.length;
}

export function validate(spec, grid) {
  assertSpec(spec);
  const { width, height, rows, columns } = spec;
  if (!Array.isArray(grid) || grid.length !== height) return false;
  for (let y = 0; y < height; y++) {
    if (!Array.isArray(grid[y]) || grid[y].length !== width) return false;
    for (let x = 0; x < width; x++) {
      if (grid[y][x] !== 0 && grid[y][x] !== 1) return false;
    }
    if (!matches(width, x => grid[y][x], rows[y])) return false;
  }
  for (let x = 0; x < width; x++) {
    if (!matches(height, y => grid[y][x], columns[x])) return false;
  }
  return true;
}
