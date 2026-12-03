import { assertSpec } from './spec.mjs';
import { validate } from './validate.mjs';

// A line DFA accepts exactly its clue sequence with optional leading/trailing
// zeroes and at least one zero between blocks. State count is linear in length;
// we never enumerate the potentially exponential set of line patterns.
function automaton(runs) {
  const zero = [0];
  const one = [-1];
  let current = 0;
  function addState() {
    zero.push(-1); one.push(-1);
    return zero.length - 1;
  }
  for (let block = 0; block < runs.length; block++) {
    for (let filled = 0; filled < runs[block]; filled++) {
      const next = addState();
      one[current] = next;
      current = next;
    }
    if (block + 1 < runs.length) {
      const gap = addState();
      zero[current] = gap;
      zero[gap] = gap;
      current = gap;
    } else zero[current] = current;
  }
  return { zero, one, accept: current, states: zero.length };
}

// Mask bits: 1 = empty allowed, 2 = filled allowed, 3 = unknown.
// Forward/backward reachability retains only values lying on accepting paths.
function supportedDomains(domains, machine) {
  const { zero, one, accept, states } = machine;
  const length = domains.length;
  const forward = new Uint8Array((length + 1) * states);
  forward[0] = 1;
  for (let i = 0; i < length; i++) {
    const offset = i * states;
    const next = offset + states;
    for (let s = 0; s < states; s++) {
      if (!forward[offset + s]) continue;
      if ((domains[i] & 1) && zero[s] !== -1) forward[next + zero[s]] = 1;
      if ((domains[i] & 2) && one[s] !== -1) forward[next + one[s]] = 1;
    }
  }
  if (!forward[length * states + accept]) return null;
  const backward = new Uint8Array((length + 1) * states);
  backward[length * states + accept] = 1;
  const supported = new Uint8Array(length);
  for (let i = length - 1; i >= 0; i--) {
    const offset = i * states;
    const next = offset + states;
    for (let s = 0; s < states; s++) {
      let mask = 0;
      if ((domains[i] & 1) && zero[s] !== -1 && backward[next + zero[s]]) mask |= 1;
      if ((domains[i] & 2) && one[s] !== -1 && backward[next + one[s]]) mask |= 2;
      if (mask) backward[offset + s] = 1;
      if (forward[offset + s]) supported[i] |= mask;
    }
  }
  return supported;
}

function propagate(board, spec, machines) {
  const { width, height } = spec;
  const lineCount = height + width;
  const queue = Array.from({ length: lineCount }, (_, i) => i);
  const queued = new Uint8Array(lineCount).fill(1);
  for (let head = 0; head < queue.length; head++) {
    const line = queue[head];
    queued[line] = 0;
    const row = line < height;
    const length = row ? width : height;
    const start = row ? line * width : line - height;
    const stride = row ? 1 : width;
    const domains = Uint8Array.from({ length }, (_, i) => board[start + i * stride]);
    const supported = supportedDomains(domains, machines[line]);
    if (supported === null) return false;
    for (let i = 0; i < length; i++) {
      const cell = start + i * stride;
      if (board[cell] === supported[i]) continue;
      board[cell] = supported[i];
      // Projecting a line's solutions preserves its own support; only the
      // crossing line needs rechecking when a cell domain is narrowed.
      const crossing = row ? height + i : i;
      if (!queued[crossing]) { queue.push(crossing); queued[crossing] = 1; }
    }
  }
  return true;
}

export function solve(spec, nodeBudget) {
  assertSpec(spec);
  if (!Number.isSafeInteger(nodeBudget) || nodeBudget < 0) {
    throw new RangeError('node budget must be a nonnegative safe integer');
  }
  const { width, height, rows, columns } = spec;
  const machines = [...rows, ...columns].map(automaton);
  const stack = [new Uint8Array(width * height).fill(3)];
  let nodesVisited = 0;
  while (stack.length > 0) {
    if (nodesVisited === nodeBudget) return { status: 'budget-exhausted', nodesVisited };
    const board = stack.pop();
    nodesVisited++;
    if (!propagate(board, spec, machines)) continue;
    const branch = board.indexOf(3);
    if (branch === -1) {
      const grid = Array.from({ length: height }, (_, y) => Array.from({ length: width }, (_, x) => board[y * width + x] === 2 ? 1 : 0));
      if (!validate(spec, grid)) throw new Error('internal error: solver produced invalid grid');
      return { status: 'solved', nodesVisited, grid };
    }
    // Row-major first unknown, empty before filled. Stack push is reversed.
    const filled = board.slice();
    filled[branch] = 2;
    board[branch] = 1;
    stack.push(filled, board);
  }
  // Only an empty frontier proves every branch contradictory. An unfinished
  // frontier is always budget-exhausted, even if its remaining nodes are UNSAT.
  return { status: 'unsatisfiable', nodesVisited };
}
