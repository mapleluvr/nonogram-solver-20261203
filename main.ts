import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { solve } from './src/solver.mjs';
import { assertSpec } from './src/spec.mjs';

export const NODE_BUDGET = 100;

function parseClue(line, label) {
  const tokens = line.trim().split(/\s+/);
  if (tokens.length === 0 || (tokens.length === 1 && tokens[0] === '')) {
    throw new TypeError(`${label} must contain a clue or a sole zero`);
  }
  if (tokens.some(token => !/^\d+$/.test(token))) {
    throw new TypeError(`${label} contains a non-integer clue`);
  }
  const values = tokens.map(Number);
  if (values.some(value => !Number.isSafeInteger(value))) {
    throw new TypeError(`${label} contains an unsafe clue`);
  }
  if (values.includes(0)) {
    if (values.length !== 1 || values[0] !== 0) {
      throw new TypeError(`${label} may use zero only as its sole empty clue`);
    }
    return [];
  }
  return values;
}

export function parsePuzzleText(text) {
  if (typeof text !== 'string') throw new TypeError('puzzle text must be a string');
  if (text.includes('\r') && /\r(?!\n)/.test(text)) throw new TypeError('puzzle contains a bare carriage return');
  const normalized = text.replace(/\r\n/g, '\n');
  const lines = normalized.split('\n');
  if (lines.at(-1) === '') lines.pop();
  const header = lines[0]?.trim().split(/\s+/) ?? [];
  if (header.length !== 2 || header.some(token => !/^\d+$/.test(token))) {
    throw new TypeError('header must contain width and height integers');
  }
  const [width, height] = header.map(Number);
  if (!Number.isSafeInteger(width) || !Number.isSafeInteger(height)) {
    throw new TypeError('dimensions must be safe integers');
  }
  if (lines.length !== 1 + height + width) {
    throw new TypeError(`expected ${height + width} clue lines, received ${Math.max(0, lines.length - 1)}`);
  }
  const rows = Array.from({ length: height }, (_, i) => parseClue(lines[1 + i], `row ${i + 1}`));
  const columns = Array.from({ length: width }, (_, i) => parseClue(lines[1 + height + i], `column ${i + 1}`));
  const spec = { width, height, rows, columns };
  assertSpec(spec);
  return spec;
}

export function serializeGrid(grid, width, height) {
  if (!Array.isArray(grid) || grid.length !== height) throw new TypeError('grid height does not match puzzle');
  const lines = grid.map(row => {
    if (!Array.isArray(row) || row.length !== width || row.some(cell => cell !== 0 && cell !== 1)) {
      throw new TypeError('grid row has invalid width or cell value');
    }
    return row.map(cell => cell === 1 ? '#' : '.').join('');
  });
  return `${lines.join('\n')}\n`;
}

export function gridForResult(result, spec) {
  if (result?.status === 'solved') return result.grid;
  if (result?.status === 'budget-exhausted' || result?.status === 'unsatisfiable') {
    return Array.from({ length: spec.height }, () => Array(spec.width).fill(0));
  }
  throw new TypeError('unknown solver result status');
}

function runEntry() {
  const inputRoot = process.env.MAKEFUN_INPUT_DIR ?? '/input';
  const outputRoot = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
  const ids = readdirSync(inputRoot, { withFileTypes: true })
    .filter(entry => entry.isDirectory())
    .map(entry => entry.name)
    .sort();

  for (const id of ids) {
    if (!/^[A-Za-z0-9_-]+$/.test(id)) throw new TypeError(`invalid instance id: ${id}`);
    const spec = parsePuzzleText(readFileSync(join(inputRoot, id, 'puzzle.txt'), 'utf8'));
    const result = solve(spec, NODE_BUDGET);
    const fallback = result.status !== 'solved';
    const grid = gridForResult(result, spec);
    const outputDir = join(outputRoot, id);
    mkdirSync(outputDir, { recursive: true });
    writeFileSync(join(outputDir, 'solution.txt'), serializeGrid(grid, spec.width, spec.height), 'utf8');
    process.stderr.write(`${JSON.stringify({ id, status: result.status, nodesVisited: result.nodesVisited, fallback })}\n`);
  }
}

const invokedPath = process.argv[1] ? fileURLToPath(pathToFileURL(process.argv[1])) : '';
if (invokedPath && invokedPath === fileURLToPath(import.meta.url)) runEntry();
