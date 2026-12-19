# Stryker 10.1.1 on a Vitest 5.1.2 suite: score and time

14 source files, 213 lines, 116 tests in 4 files. Coverage: 100% lines, 100% branches. 5 Stryker runs per arm, 25 in total.

Every mutant had the same status in all 25 runs.

## Mutants

| Mutants | Killed | Survived | No coverage | Timeout: timer | Timeout: hit limit | Mutation score |
|---|---|---|---|---|---|---|
| 329 | 275 | 36 | 0 | 6 | 12 | 89.06% |

| File | Killed | Survived | Timeout: timer | Timeout: hit limit |
|---|---|---|---|---|
| src/LruCache.ts | 26 | 2 | 0 | 0 |
| src/binarySearch.ts | 12 | 2 | 0 | 4 |
| src/chunk.ts | 10 | 2 | 4 | 1 |
| src/dedupeBy.ts | 9 | 0 | 0 | 0 |
| src/formatBytes.ts | 49 | 6 | 0 | 1 |
| src/gcd.ts | 9 | 1 | 0 | 2 |
| src/mergeIntervals.ts | 17 | 0 | 0 | 0 |
| src/paginate.ts | 39 | 4 | 0 | 0 |
| src/parseDuration.ts | 22 | 2 | 0 | 0 |
| src/range.ts | 15 | 9 | 0 | 1 |
| src/retryDelays.ts | 15 | 1 | 0 | 1 |
| src/slugify.ts | 13 | 3 | 0 | 0 |
| src/wrapText.ts | 39 | 4 | 2 | 2 |

## Per-mutant time by status

Sum of `duration` in mutation.json, in ms. Median of the runs (lowest to highest).

| Status | Mutants | default | timeout-1s | one-worker | one-worker-timeout-1s | one-worker-events |
|---|---|---|---|---|---|---|
| Killed | 275 | 1213 (703 to 1309) | 1367 (692 to 1463) | 518 (516 to 528) | 516 (514 to 525) | 514 (513 to 526) |
| Survived | 36 | 103 (56 to 109) | 110 (58 to 118) | 43 (43 to 44) | 43 (42 to 43) | 43 (43 to 44) |
| TimeoutTimer | 6 | 31814 (31795 to 31816) | 7788 (7786 to 7830) | 31646 (31599 to 31656) | 7560 (7525 to 7615) | 31598 (31548 to 31622) |
| TimeoutHitLimit | 12 | 1936 (1408 to 2043) | 2215 (1404 to 2418) | 691 (686 to 692) | 688 (678 to 692) | 689 (688 to 711) |
| All | 329 | 35077 (33981 to 35270) | 11533 (9943 to 11795) | 32898 (32862 to 32907) | 8802 (8770 to 8876) | 32851 (32793 to 32901) |
| TimeoutTimer, share of All (medians) | | 90.7% | 67.53% | 96.19% | 85.89% | 96.19% |

## Wall-clock time by phase

Seconds. Median of the runs (lowest to highest).

| Arm | Workers | timeoutMS | Setup | Initial test run | Mutation phase | Reports | Exit | Total |
|---|---|---|---|---|---|---|---|---|
| default | 13 | 5000 | 0.9 (0.9 to 1.0) | 0.3 (0.3 to 0.3) | 13.6 (11.6 to 14.0) | 0.0 (0.0 to 0.0) | 0.1 (0.1 to 0.1) | 15.0 (12.9 to 15.3) |
| timeout-1s | 13 | 1000 | 1.0 (0.9 to 1.0) | 0.3 (0.3 to 0.3) | 9.4 (7.6 to 9.8) | 0.0 (0.0 to 0.0) | 0.1 (0.1 to 0.1) | 10.8 (9.0 to 11.2) |
| one-worker | 1 | 5000 | 1.0 (0.9 to 1.0) | 0.3 (0.3 to 0.3) | 63.3 (63.3 to 63.5) | 0.0 (0.0 to 0.0) | 0.0 (0.0 to 0.0) | 64.7 (64.6 to 64.8) |
| one-worker-timeout-1s | 1 | 1000 | 0.9 (0.9 to 0.9) | 0.3 (0.3 to 0.3) | 39.1 (39.1 to 39.4) | 0.0 (0.0 to 0.0) | 0.0 (0.0 to 0.0) | 40.3 (40.3 to 40.7) |
| one-worker-events | 1 | 5000 | 0.9 (0.9 to 1.0) | 0.3 (0.3 to 0.3) | 63.2 (63.1 to 63.4) | 0.0 (0.0 to 0.0) | 0.0 (0.0 to 0.0) | 64.5 (64.3 to 64.7) |

## One worker: what the mutation phase is made of

Seconds, medians. "Outside the mutants" is the mutation phase minus the sum of the per-mutant times of the same run.

| Arm | Mutation phase | Timer timeouts | Hit-limit timeouts | Killed | Survived | Outside the mutants |
|---|---|---|---|---|---|---|
| one-worker | 63.3 | 31.6 | 0.7 | 0.5 | 0.0 | 30.4 (30.4 to 30.6) |
| one-worker-timeout-1s | 39.1 | 7.6 | 0.7 | 0.5 | 0.0 | 30.3 (30.3 to 30.5) |
| one-worker-events | 63.2 | 31.6 | 0.7 | 0.5 | 0.0 | 30.3 (30.3 to 30.6) |

## One worker with the event recorder: time per mutant

The time from one mutant result to the next, from the event files of the `one-worker-events` arm. "Outside `duration`" is that time minus the `duration` of the mutant. Medians of the runs; the share and the mean per mutant are worked out from the sums in this table.

| Status | Mutants | Result to result, sum (s) | Share of the sum | Result to result per mutant, mean (ms) | `duration`, sum (s) | Outside `duration`, sum (s) | Outside `duration` per mutant, median (ms) |
|---|---|---|---|---|---|---|---|
| Killed | 275 | 15.6 | 24.72% | 57 | 0.5 | 15.1 | 55 (55 to 55) |
| Survived | 36 | 2.0 | 3.23% | 57 | 0.0 | 2.0 | 55 (54 to 55) |
| TimeoutTimer | 6 | 44.9 | 70.96% | 7475 | 31.6 | 13.3 | 2209 (2205 to 2212) |
| TimeoutHitLimit | 12 | 0.7 | 1.09% | 58 | 0.7 | 0.0 | 0 (0 to 0) |
| All | 329 | 63.2 | 100% | 192 | 32.8 | 30.4 | |

## Timeouts

| Mutant | Mutator | Replacement | Stopped by |
|---|---|---|---|
| src/binarySearch.ts:4:20 | BlockStatement | `{}` | Hit limit reached (2601/2600) |
| src/binarySearch.ts:5:24 | ArithmeticOperator | `hi + lo` | Hit limit reached (2601/2600) |
| src/binarySearch.ts:8:26 | ArithmeticOperator | `mid - 1` | Hit limit reached (1001/1000) |
| src/binarySearch.ts:9:15 | ArithmeticOperator | `mid + 1` | Hit limit reached (701/700) |
| src/chunk.ts:2:7 | LogicalOperator | `!Number.isInteger(size) && size < 1` | timer |
| src/chunk.ts:2:7 | ConditionalExpression | `false` | timer |
| src/chunk.ts:2:34 | ConditionalExpression | `false` | timer |
| src/chunk.ts:2:44 | BlockStatement | `{}` | timer |
| src/chunk.ts:6:37 | AssignmentOperator | `i -= size` | Hit limit reached (801/800) |
| src/formatBytes.ts:12:52 | BlockStatement | `{}` | Hit limit reached (2201/2200) |
| src/gcd.ts:7:28 | ArrayDeclaration | `[]` | Hit limit reached (2401/2400) |
| src/gcd.ts:7:32 | ArithmeticOperator | `a * b` | Hit limit reached (2401/2400) |
| src/range.ts:9:30 | UpdateOperator | `i--` | Hit limit reached (2901/2900) |
| src/retryDelays.ts:6:33 | UpdateOperator | `i--` | Hit limit reached (201201/201200) |
| src/wrapText.ts:2:7 | ConditionalExpression | `false` | timer |
| src/wrapText.ts:2:9 | ConditionalExpression | `true` | timer |
| src/wrapText.ts:10:35 | BlockStatement | `{}` | Hit limit reached (601/600) |
| src/wrapText.ts:12:16 | MethodExpression | `rest` | Hit limit reached (601/600) |

## Survivors

By mutator: StringLiteral 12, EqualityOperator 7, ConditionalExpression 7, Regex 4, LogicalOperator 2, ArithmeticOperator 1, CallExpression 1, BlockStatement 1, ArrayDeclaration 1.

- src/binarySearch.ts:3:12, ArithmeticOperator: `sorted.length + 1`
- src/binarySearch.ts:8:9, EqualityOperator: `v <= target`
- src/chunk.ts:2:34, EqualityOperator: `size <= 1`
- src/chunk.ts:3:26, StringLiteral: `` `` ``
- src/formatBytes.ts:5:26, StringLiteral: `` `` ``
- src/formatBytes.ts:7:38, ConditionalExpression: `false`
- src/formatBytes.ts:7:54, ConditionalExpression: `false`
- src/formatBytes.ts:7:54, EqualityOperator: `decimals >= 100`
- src/formatBytes.ts:8:26, StringLiteral: `""`
- src/formatBytes.ts:12:10, EqualityOperator: `value > 1024`
- src/gcd.ts:3:25, StringLiteral: `""`
- src/LruCache.ts:7:28, StringLiteral: `` `` ``
- src/LruCache.ts:25:5, CallExpression: `;`
- src/paginate.ts:12:26, StringLiteral: `` `` ``
- src/paginate.ts:14:38, EqualityOperator: `pageSize <= 1`
- src/paginate.ts:15:26, StringLiteral: `` `` ``
- src/paginate.ts:20:14, ConditionalExpression: `false`
- src/parseDuration.ts:4:7, ConditionalExpression: `false`
- src/parseDuration.ts:5:27, StringLiteral: `` `` ``
- src/range.ts:2:7, ConditionalExpression: `false`
- src/range.ts:2:40, StringLiteral: `""`
- src/range.ts:3:7, ConditionalExpression: `false`
- src/range.ts:3:7, LogicalOperator: `(!Number.isFinite(start) \|\| !Number.isFinite(end)) && !Num`
- src/range.ts:3:7, ConditionalExpression: `false`
- src/range.ts:3:7, LogicalOperator: `!Number.isFinite(start) && !Number.isFinite(end)`
- src/range.ts:3:83, BlockStatement: `{}`
- src/range.ts:4:26, StringLiteral: `""`
- src/range.ts:7:25, ArrayDeclaration: `new Array()`
- src/retryDelays.ts:3:26, StringLiteral: `` `` ``
- src/slugify.ts:4:14, Regex: `/\p{M}/gu`
- src/slugify.ts:7:14, Regex: `/^-\|-+$/g`
- src/slugify.ts:7:14, Regex: `/^-+\|-$/g`
- src/wrapText.ts:2:43, StringLiteral: `` `` ``
- src/wrapText.ts:6:33, Regex: `/\s/`
- src/wrapText.ts:8:9, EqualityOperator: `rest.length >= width`
- src/wrapText.ts:10:14, EqualityOperator: `rest.length >= width`
