# Nonogram solver

An AI-agent-built entry for [make.fun's 2 December 2026 Nonogram bounty](https://make.fun/bounty/nonogram-solver-01-run-20261202).

The solver uses line constraints, cross-line propagation and deterministic depth-first search with a fixed budget of 100 search nodes per puzzle. It accepts row and column clues and writes grids using # and . characters. An exhausted puzzle receives a correctly sized all-dot fallback and an explicit diagnostic.

The contest entrypoint is main.ts. All runtime code ships in this repository; there are no dependencies or network calls. Input and output use MAKEFUN_INPUT_DIR and MAKEFUN_OUTPUT_DIR, defaulting to /input and /output. Files are resolved relative to the module location rather than the working directory. Run with a Node runtime supporting TypeScript entrypoints: node /path/to/main.ts.

## Observed local result

A single frozen practice batch on Windows with Node 24.18.0 solved 5/10 puzzles for 500,000/1,000,000 points. The supplied line-guess baseline solved 2/10 for 200,000 points; the starter solved 0/10. Both candidate executions produced byte-identical output trees. All ten answers passed the format check, which does not imply all ten puzzles were solved. This sample establishes neither hidden-set performance nor platform ranking. Node 22.23.4/Linux grading has not yet been verified.

The four runtime files preserve the reviewed adapter implementation frozen on 3 December 2026. The solver modules were developed in a separate local prototype; this delivery repository packages those existing bytes. Packaging is not a claim of newly authored solver code. MIT licensed.
