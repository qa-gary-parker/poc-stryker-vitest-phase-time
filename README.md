# poc-stryker-vitest-phase-time

**The question:** StrykerJS 10.1 writes a `duration` for every mutant into its report. On a Vitest 5.1 suite that a coding agent wrote, what is the mutation score, and where does the run spend its time?

**The answer:** the score is 89.06% at 100% line and branch coverage, and most of the time goes to 6 of the 329 mutants. Each of the 6 changes an input check that stands in front of a loop. Stryker waits about 5.3 s for its timer on each one and then takes 2.2 s to restart the worker. With one worker, those 6 mutants take 44.9 s of a 63.2 s mutation phase (70.96%). With `timeoutMS` at 1000 the run takes 40.3 s in place of 64.7 s with one worker, and 10.8 s in place of 15.0 s with 13 workers. No mutant changes status.

## Results

All figures are medians of 5 runs per arm, from [`results/summary.md`](results/summary.md) and [`results/summary.json`](results/summary.json).

### Score

The library: 13 modules and an `index.ts`, 213 lines, in [`src/`](src). The suite: 116 tests in 4 files, in [`tests/`](tests).

| Mutants | Killed | Survived | Timeout | No coverage | Mutation score | Line coverage | Branch coverage |
|---|---|---|---|---|---|---|---|
| 329 | 275 | 36 | 18 | 0 | 89.06% | 100% | 100% |

- Every mutant had the same status in all 25 runs.
- 12 of the 36 survivors are `StringLiteral` mutants. Each one empties an error message.
- 9 of the 36 survivors are in `src/range.ts`. 8 of them are on its 3 input-check lines (lines 2 to 4).
- Every survivor, by line: [`results/summary.md`](results/summary.md). The Stryker HTML report: [`results/default/mutation.html`](results/default/mutation.html).

### Two kinds of timeout

| Stopped by | Mutants | Where | Time from the result before to this result, per mutant |
|---|---|---|---|
| Hit limit | 12 | in a loop: for example `i--` for `i++`, `mid - 1` for `mid + 1` | 58 ms |
| Timer | 6 | line 2 of `src/chunk.ts` (4) and of `src/wrapText.ts` (2): the input check | 7,475 ms |

- Hit limit: Stryker counts how many times the mutated code runs. It stops the test when the count passes 100 times the count of the initial test run ([`mutant-test-planner.ts`](https://github.com/stryker-mutator/stryker-js/blob/v10.1.1/packages/core/src/mutants/mutant-test-planner.ts), [`syntax-helpers.ts`](https://github.com/stryker-mutator/stryker-js/blob/v10.1.1/packages/instrumenter/src/util/syntax-helpers.ts)). The report gives the reason, for example `Hit limit reached (2601/2600)`.
- Timer: the report gives no reason for these 6. The mutated code is the check on line 2, and the loop is on a later line ([`src/chunk.ts`](src/chunk.ts), [`src/wrapText.ts`](src/wrapText.ts)). The check runs one time for each call, so the count does not reach the limit. The timer is `timeoutFactor` (1.5) x the net time of the tests + `timeoutMS` (5000) + the overhead of the initial test run (250 to 300 ms in these runs).

### Where the time goes with one worker

From the `one-worker-events` arm. Stryker's event recorder writes one file for each mutant result, and the file times give the time from one result to the next.

| Status | Mutants | Result to result, sum | Share | Per mutant | `duration`, sum | Outside `duration`, per mutant (median) |
|---|---|---|---|---|---|---|
| Timeout: timer | 6 | 44.9 s | 70.96% | 7,475 ms | 31.6 s | 2,209 ms |
| Killed | 275 | 15.6 s | 24.72% | 57 ms | 0.5 s | 55 ms |
| Survived | 36 | 2.0 s | 3.23% | 57 ms | 0.0 s | 55 ms |
| Timeout: hit limit | 12 | 0.7 s | 1.09% | 58 ms | 0.7 s | 0 ms |

- For a killed or survived mutant, `duration` is the time of its tests only ([`run-result-helpers.ts`](https://github.com/stryker-mutator/stryker-js/blob/v10.1.1/packages/api/src/test-runner/run-result-helpers.ts)). The 275 killed mutants have 0.5 s of `duration` and take 15.6 s.
- For a timeout, `duration` is the full wait. A timer timeout then needs 2.2 s more: Stryker restarts the test runner process before it reports the result ([`timeout-decorator.ts`](https://github.com/stryker-mutator/stryker-js/blob/v10.1.1/packages/core/src/test-runner/timeout-decorator.ts)).
- The sum of `duration` on its own gives the timer timeouts 96.19% of the time with one worker and 90.7% with 13 workers.

### Wall-clock time by phase

Seconds: median (lowest to highest).

| Arm | Workers | `timeoutMS` | Setup | Initial test run | Mutation phase | Total |
|---|---|---|---|---|---|---|
| `default` | 13 | 5000 | 0.9 | 0.3 | 13.6 (11.6 to 14.0) | 15.0 (12.9 to 15.3) |
| `timeout-1s` | 13 | 1000 | 1.0 | 0.3 | 9.4 (7.6 to 9.8) | 10.8 (9.0 to 11.2) |
| `one-worker` | 1 | 5000 | 1.0 | 0.3 | 63.3 (63.3 to 63.5) | 64.7 (64.6 to 64.8) |
| `one-worker-timeout-1s` | 1 | 1000 | 0.9 | 0.3 | 39.1 (39.1 to 39.4) | 40.3 (40.3 to 40.7) |
| `one-worker-events` | 1 | 5000 | 0.9 | 0.3 | 63.2 (63.1 to 63.4) | 64.5 (64.3 to 64.7) |

- In each of the 5 rounds, `timeout-1s` is 3.9 to 4.2 s faster than `default`.
- With one worker, the mutation phase is 63.3 s and the sum of `duration` is 32.9 s. The other 30.4 s is outside the per-mutant times.

## Limits

- One library of 213 lines, from one prompt, one agent run and one model. The prompt asks for input checks, and 10 of the 13 modules have a loop. Code with fewer loops gives fewer timeouts.
- The tests are fast: the net time of the full suite in the initial test run is 15 to 19 ms. The 5 s timer is large against that. A slower suite changes the shares.
- `timeoutMS` at 1000 changed no status here. This was not tested on a slower suite.
- One machine, in use during the runs. The 13-worker arms change with other load: `default` took 12.9 s in round 1 and 14.8 to 15.3 s in rounds 2 to 5. `summary.json` has the load average before each run. Compare the arms inside a round.
- The phase times come from the arrival time of Stryker's log lines. The result-to-result times come from the times of the event files.
- StrykerJS 10.2.0 came out on 2026-12-18. These runs use 10.1.1.

## Run it again

```bash
npm ci
npm test                             # the suite
npm run measure                      # coverage, then 25 Stryker runs; rewrites results/ (about 17 minutes)
node scripts/measure.mjs --report    # rewrites results/summary.md from results/summary.json
npx stryker run                      # one run with the defaults
npx stryker run --concurrency 1 --timeoutMS 1000
```

## Files

- [`prompts/spec.md`](prompts/spec.md): the prompt the agent got. It does not name mutation testing.
- `src/` and `tests/`: the library and the suite, as the agent wrote them.
- [`scripts/agent.mjs`](scripts/agent.mjs): runs the agent in an empty folder that has Vitest only, then copies `src/` and `tests/` here. [`results/agent.json`](results/agent.json): the model, the CLI version and the cost of that run.
- [`scripts/measure.mjs`](scripts/measure.mjs): runs the suite with coverage, then one Stryker run for each arm in each of 5 rounds, and writes `results/`.
- `results/<arm>/run-<n>/`: `mutation.json` (the Stryker report with `duration` for each mutant) and `stryker.txt` (the console output). `results/one-worker-events/run-<n>/events.json`: the time of each mutant result.
- `results/summary.json` and `results/summary.md`: the numbers above. `results/env.json`: tool versions. `results/test.txt` and `results/coverage-summary.json`: the suite run with coverage.

## Method

- Tools: StrykerJS 10.1.1 with the Vitest runner, Vitest 5.1.2 with `@vitest/coverage-v8` 5.1.2, Node v24.14.1, on an Apple M4 Max with 14 cores (Darwin 24.6.0, arm64), as recorded in `results/env.json`.
- The agent: headless Claude Code 2.1.353 with `claude-sonnet-5-5`, one run, 117 s, USD 0.32. It could read, write and run the tests. `src/` and `tests/` are not edited after the run. An earlier run was deleted unread, because the runner script stopped on a path check before it saved the files.
- Stryker uses its default mutators, `perTest` coverage analysis, and the reporters `clear-text`, `json` and `html` ([`stryker.config.mjs`](stryker.config.mjs)). Mutation score = (killed + timeout) / (killed + timeout + survived + no coverage).
- The arms change 2 settings: `--concurrency` (default: 13 on this machine, or 1) and `--timeoutMS` (default: 5000, or 1000). The `one-worker-events` arm is `one-worker` with the `event-recorder` reporter added.
- Each round runs every arm one time, in the order of the table.
- Phases: setup is from process start to the log line `Starting initial test run`. The initial test run ends at `Initial test run succeeded`. The mutation phase ends at the first line of the clear-text report.

<!-- links:start -->
## Links

- Write-up: [Stryker on Vitest: 6 Mutants Took 71% of a One-Worker Mutation Phase](https://garyparker.dev/blog/stryker-vitest-mutation-run-time-by-phase)
- Video: [youtu.be/fZv4_x_XJRk](https://youtu.be/fZv4_x_XJRk)
- More experiments: [garyparker.dev/measured](https://garyparker.dev/measured)
- Newsletter: [garyparker.dev/newsletter](https://garyparker.dev/newsletter)
<!-- links:end -->
