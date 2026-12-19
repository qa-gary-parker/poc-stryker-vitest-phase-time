// Runs the suite with coverage once, then Stryker RUNS times per arm, and writes results/.
// Phase times come from the arrival time of Stryker's own log lines; per-mutant times from `duration` in mutation.json.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import os from 'node:os';

const RUNS = 5;
const ARMS = [
  { name: 'default', flags: [] },
  { name: 'timeout-1s', flags: ['--timeoutMS', '1000'] },
  { name: 'one-worker', flags: ['--concurrency', '1'] },
  { name: 'one-worker-timeout-1s', flags: ['--concurrency', '1', '--timeoutMS', '1000'] },
  // The event recorder writes one file per mutant result; the file times give the time from one result to the next
  { name: 'one-worker-events', flags: ['--concurrency', '1', '--reporters', 'clear-text,json,html,event-recorder'] },
];
const EVENTS = join('reports', 'mutation', 'events');
const STRYKER = join('node_modules', '@stryker-mutator', 'core', 'bin', 'stryker.js');
const STATUSES = ['Killed', 'Survived', 'NoCoverage', 'TimeoutTimer', 'TimeoutHitLimit'];

const repo = process.cwd();
const clean = (text) => text.replace(/\x1b\[[0-9;]*m/g, '').replaceAll(repo, '.').replaceAll(os.homedir(), '~');
const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'));
const round = (n, digits = 0) => Math.round(n * 10 ** digits) / 10 ** digits;
const pct = (n, d) => round((100 * n) / d, 2);
const median = (xs) => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
};
const stats = (xs) => ({ median: round(median(xs)), min: round(Math.min(...xs)), max: round(Math.max(...xs)) });

// A timeout with a reason was stopped by the hit counter; one without ran until the timer ended it
const kind = (m) => (m.status !== 'Timeout' ? m.status : m.statusReason?.startsWith('Hit limit reached') ? 'TimeoutHitLimit' : 'TimeoutTimer');
const mutantsOf = (report) => Object.entries(report.files).flatMap(([file, f]) => f.mutants.map((m) => ({ ...m, file, kind: kind(m) })));
const keyOf = (m) => `${m.file}:${m.location.start.line}:${m.location.start.column} ${m.mutatorName} ${m.id}`;

// One entry per mutant result, in the order Stryker reported them. `at` is ms since the plan was ready.
function eventTimes(mutants) {
  const byId = new Map(mutants.map((m) => [m.id, m]));
  const files = readdirSync(EVENTS).sort();
  const ns = (f) => statSync(join(EVENTS, f), { bigint: true }).mtimeNs;
  const start = ns(files.find((f) => f.includes('onMutationTestingPlanReady')));
  return files.filter((f) => f.includes('onMutantTested')).map((f) => {
    const m = byId.get(readJson(join(EVENTS, f)).id);
    return { id: m.id, kind: m.kind, at: round(Number(ns(f) - start) / 1e6, 1), duration: round(m.duration, 1) };
  });
}
// Per kind: the time from the previous result to this one (`between`), and the part of it that `duration` does not cover (`outside`)
function perMutant(events) {
  const rows = events.map((e, i) => ({ kind: e.kind, between: e.at - (events[i - 1]?.at ?? 0), duration: e.duration }));
  return Object.fromEntries(STATUSES.map((k) => {
    const mine = rows.filter((r) => r.kind === k);
    const sum = (pick) => round(mine.reduce((n, r) => n + pick(r), 0));
    return [k, { mutants: mine.length, betweenMs: sum((r) => r.between), durationMs: sum((r) => r.duration), outsideMs: sum((r) => r.between - r.duration), outsideMedianMs: mine.length ? round(median(mine.map((r) => r.between - r.duration))) : 0 }];
  }));
}

function strykerRun(flags) {
  return new Promise((resolve) => {
    const marks = {};
    let out = '';
    const start = performance.now();
    const child = spawn(process.execPath, [STRYKER, 'run', ...flags], { env: { ...process.env, FORCE_COLOR: '0', NO_COLOR: '1' } });
    const onData = (chunk) => {
      const at = performance.now() - start;
      const text = clean(chunk.toString());
      out += text;
      for (const line of text.split('\n')) {
        if (line.includes('Starting initial test run')) marks.initialRunStart ??= at;
        else if (line.includes('Initial test run succeeded')) marks.initialRunEnd ??= at;
        // The first line after the initial run that is not a log line is the clear-text report: the mutants are done
        else if (marks.initialRunEnd !== undefined && line.trim() && !/^\d\d:\d\d:\d\d \(\d+\) /.test(line)) marks.reportStart ??= at;
        else if (line.includes('Done in')) marks.done ??= at;
      }
    };
    child.stdout.on('data', onData);
    child.stderr.on('data', onData);
    child.on('close', (exitCode) => resolve({ exitCode, out, marks, total: performance.now() - start }));
  });
}

// Writes results/summary.md from the summary; `node scripts/measure.mjs --report` does only this, from results/summary.json
function writeReport(summary) {
  const { subject, arms, statusFlips: flips, runsPerArm: RUNS } = summary;
  const s = (ms) => (ms / 1000).toFixed(1);
  const range = (x) => `${s(x.median)} (${s(x.min)} to ${s(x.max)})`;
  const m = summary.mutants;
  const files = Object.keys(m.byFile);
  const ev = arms['one-worker-events'];
  const betweenAll = STATUSES.reduce((n, k) => n + ev.perMutant[k].betweenMs.median, 0);
  const survivorsByMutator = Object.entries(m.survivors.reduce((acc, x) => ({ ...acc, [x.mutator]: (acc[x.mutator] ?? 0) + 1 }), {})).sort((a, b) => b[1] - a[1]);
  // A replacement that holds a backtick needs a double-backtick code span
  const code = (text) => {
    const short = text.replace(/\s+/g, ' ').replaceAll('|', '\\|').slice(0, 60);
    return short.includes('`') ? `\`\` ${short} \`\`` : `\`${short}\``;
  };
  writeFileSync('results/summary.md', [
    '# Stryker 10.1.1 on a Vitest 5.1.2 suite: score and time',
    '',
    `${subject.sourceFiles} source files, ${subject.sourceLines} lines, ${subject.tests} tests in ${subject.testFiles} files. Coverage: ${subject.coverage.lines}% lines, ${subject.coverage.branches}% branches. ${RUNS} Stryker runs per arm, ${RUNS * ARMS.length} in total.`,
    '',
    flips.length ? `${flips.length} mutants changed status between runs: see \`statusFlips\` in summary.json.` : `Every mutant had the same status in all ${RUNS * ARMS.length} runs.`,
    '',
    '## Mutants',
    '',
    '| Mutants | Killed | Survived | No coverage | Timeout: timer | Timeout: hit limit | Mutation score |',
    '|---|---|---|---|---|---|---|',
    `| ${m.total} | ${m.killed} | ${m.survived} | ${m.noCoverage} | ${m.timeoutTimer} | ${m.timeoutHitLimit} | ${m.score}% |`,
    '',
    '| File | Killed | Survived | Timeout: timer | Timeout: hit limit |',
    '|---|---|---|---|---|',
    ...files.map((f) => `| ${f} | ${m.byFile[f].Killed} | ${m.byFile[f].Survived} | ${m.byFile[f].TimeoutTimer} | ${m.byFile[f].TimeoutHitLimit} |`),
    '',
    '## Per-mutant time by status',
    '',
    'Sum of `duration` in mutation.json, in ms. Median of the runs (lowest to highest).',
    '',
    `| Status | Mutants | ${ARMS.map((a) => a.name).join(' | ')} |`,
    `|---|---|${ARMS.map(() => '---').join('|')}|`,
    ...STATUSES.filter((k) => arms.default.durations[k].mutants).map((k) => `| ${k} | ${arms.default.durations[k].mutants} | ${ARMS.map((a) => { const x = arms[a.name].durations[k].ms; return `${x.median} (${x.min} to ${x.max})`; }).join(' | ')} |`),
    `| All | ${m.total} | ${ARMS.map((a) => { const x = arms[a.name].durationsTotal; return `${x.median} (${x.min} to ${x.max})`; }).join(' | ')} |`,
    `| TimeoutTimer, share of All (medians) | | ${ARMS.map((a) => `${pct(arms[a.name].durations.TimeoutTimer.ms.median, arms[a.name].durationsTotal.median)}%`).join(' | ')} |`,
    '',
    '## Wall-clock time by phase',
    '',
    'Seconds. Median of the runs (lowest to highest).',
    '',
    '| Arm | Workers | timeoutMS | Setup | Initial test run | Mutation phase | Reports | Exit | Total |',
    '|---|---|---|---|---|---|---|---|---|',
    ...ARMS.map((a) => { const x = arms[a.name]; return `| ${a.name} | ${x.workers} | ${x.timeoutMS} | ${['setup', 'initialRun', 'mutation', 'report', 'exit', 'total'].map((p) => range(x.phases[p])).join(' | ')} |`; }),
    '',
    '## One worker: what the mutation phase is made of',
    '',
    'Seconds, medians. "Outside the mutants" is the mutation phase minus the sum of the per-mutant times of the same run.',
    '',
    '| Arm | Mutation phase | Timer timeouts | Hit-limit timeouts | Killed | Survived | Outside the mutants |',
    '|---|---|---|---|---|---|---|',
    ...ARMS.filter((a) => arms[a.name].workers === 1).map((a) => { const x = arms[a.name]; return `| ${a.name} | ${s(x.phases.mutation.median)} | ${s(x.durations.TimeoutTimer.ms.median)} | ${s(x.durations.TimeoutHitLimit.ms.median)} | ${s(x.durations.Killed.ms.median)} | ${s(x.durations.Survived.ms.median)} | ${range(x.mutationOutsideMutants)} |`; }),
    '',
    '## One worker with the event recorder: time per mutant',
    '',
    'The time from one mutant result to the next, from the event files of the `one-worker-events` arm. "Outside `duration`" is that time minus the `duration` of the mutant. Medians of the runs; the share and the mean per mutant are worked out from the sums in this table.',
    '',
    '| Status | Mutants | Result to result, sum (s) | Share of the sum | Result to result per mutant, mean (ms) | `duration`, sum (s) | Outside `duration`, sum (s) | Outside `duration` per mutant, median (ms) |',
    '|---|---|---|---|---|---|---|---|',
    ...STATUSES.filter((k) => ev.perMutant[k].mutants).map((k) => { const x = ev.perMutant[k]; return `| ${k} | ${x.mutants} | ${s(x.betweenMs.median)} | ${pct(x.betweenMs.median, betweenAll)}% | ${round(x.betweenMs.median / x.mutants)} | ${s(x.durationMs.median)} | ${s(x.outsideMs.median)} | ${x.outsideMedianMs.median} (${x.outsideMedianMs.min} to ${x.outsideMedianMs.max}) |`; }),
    `| All | ${m.total} | ${s(betweenAll)} | 100% | ${round(betweenAll / m.total)} | ${s(STATUSES.reduce((n, k) => n + ev.perMutant[k].durationMs.median, 0))} | ${s(STATUSES.reduce((n, k) => n + ev.perMutant[k].outsideMs.median, 0))} | |`,
    '',
    '## Timeouts',
    '',
    '| Mutant | Mutator | Replacement | Stopped by |',
    '|---|---|---|---|',
    ...m.timeouts.map((x) => `| ${x.file}:${x.line}:${x.column} | ${x.mutator} | ${code(x.replacement)} | ${x.kind === 'TimeoutTimer' ? 'timer' : x.reason} |`),
    '',
    '## Survivors',
    '',
    `By mutator: ${survivorsByMutator.map(([name, n]) => `${name} ${n}`).join(', ')}.`,
    '',
    ...m.survivors.map((x) => `- ${x.file}:${x.line}:${x.column}, ${x.mutator}: ${code(x.replacement)}`),
    '',
  ].join('\n'));
}

if (process.argv.includes('--report')) {
  writeReport(readJson('results/summary.json'));
  process.exit(0);
}

rmSync('results/coverage-summary.json', { force: true });
for (const arm of ARMS) rmSync(join('results', arm.name), { recursive: true, force: true });
rmSync('coverage', { recursive: true, force: true });
mkdirSync('results', { recursive: true });

const test = spawnSync('npx', ['vitest', 'run', '--coverage'], { encoding: 'utf8', env: { ...process.env, FORCE_COLOR: '0', NO_COLOR: '1' } });
writeFileSync('results/test.txt', clean(test.stdout + test.stderr));
if (test.status !== 0) throw new Error('the suite failed, see results/test.txt');
writeFileSync('results/coverage-summary.json', clean(readFileSync('coverage/coverage-summary.json', 'utf8')));
const total = readJson('coverage/coverage-summary.json').total;
const sourceFiles = readdirSync('src').filter((f) => f.endsWith('.ts'));
const subject = {
  sourceFiles: sourceFiles.length,
  sourceLines: sourceFiles.reduce((n, f) => n + readFileSync(join('src', f), 'utf8').trimEnd().split('\n').length, 0),
  testFiles: readdirSync('tests').filter((f) => f.endsWith('.test.ts')).length,
  tests: Number(clean(test.stdout).match(/Tests\s+(\d+) passed/)?.[1]),
  coverage: Object.fromEntries(['lines', 'statements', 'branches', 'functions'].map((k) => [k, total[k].pct])),
};

const arms = Object.fromEntries(ARMS.map((a) => [a.name, { flags: a.flags.join(' '), runs: [] }]));
const statuses = {}; // mutant key -> kind in each run, in run order
let first;

// One run of every arm per round, so a slow spell on the machine does not land on one arm
for (let i = 1; i <= RUNS; i++) {
  for (const arm of ARMS) {
    const out = join('results', arm.name, `run-${i}`);
    mkdirSync(out, { recursive: true });
    rmSync('reports', { recursive: true, force: true });
    const loadAvg = round(os.loadavg()[0], 2);
    const res = await strykerRun(arm.flags);
    writeFileSync(join(out, 'stryker.txt'), res.out);
    const { initialRunStart, initialRunEnd, reportStart, done } = res.marks;
    if (res.exitCode !== 0 || [initialRunStart, initialRunEnd, reportStart, done].includes(undefined)) throw new Error(`${arm.name} run ${i}: Stryker failed, see ${out}/stryker.txt`);

    const report = readJson('reports/mutation/mutation.json');
    report.projectRoot = '.';
    writeFileSync(join(out, 'mutation.json'), `${JSON.stringify(report, null, 2)}\n`);
    if (i === 1 && arm.name === 'default') writeFileSync('results/default/mutation.html', clean(readFileSync('reports/mutation/mutation.html', 'utf8')));

    const mutants = mutantsOf(report);
    first ??= mutants;
    for (const m of mutants) (statuses[keyOf(m)] ??= []).push(`${arm.name}/run-${i}=${m.kind}`);
    const dryRun = res.out.match(/Ran (\d+) tests in .*\(net ([\d.]+) ms, overhead ([\d.]+) ms\)/);
    const durations = Object.fromEntries(STATUSES.map((s) => {
      const ms = mutants.filter((m) => m.kind === s);
      return [s, { mutants: ms.length, ms: round(ms.reduce((n, m) => n + m.duration, 0)) }];
    }));
    const run = {
      workers: Number(res.out.match(/Creating (\d+) test runner process/)[1]),
      timeoutMS: report.config.timeoutMS,
      loadAvg,
      phases: {
        setup: round(initialRunStart),
        initialRun: round(initialRunEnd - initialRunStart),
        mutation: round(reportStart - initialRunEnd),
        report: round(done - reportStart),
        exit: round(res.total - done),
        total: round(res.total),
      },
      dryRun: { tests: Number(dryRun[1]), netMs: round(Number(dryRun[2]), 1), overheadMs: round(Number(dryRun[3]), 1) },
      durations,
      durationsTotal: round(mutants.reduce((n, m) => n + m.duration, 0)),
    };
    // With one worker the mutants run one after another, so what the per-mutant times do not cover is Stryker's own work
    if (run.workers === 1) run.mutationOutsideMutants = run.phases.mutation - run.durationsTotal;
    if (existsSync(EVENTS)) {
      const events = eventTimes(mutants);
      writeFileSync(join(out, 'events.json'), `${JSON.stringify(events)}\n`);
      run.perMutant = perMutant(events);
    }
    arms[arm.name].runs.push(run);
    console.log(`${arm.name} run ${i}: ${run.phases.total} ms, mutation phase ${run.phases.mutation} ms, mutant time ${run.durationsTotal} ms`);
  }
}

for (const arm of Object.values(arms)) {
  const col = (pick) => stats(arm.runs.map(pick));
  arm.workers = arm.runs[0].workers;
  arm.timeoutMS = arm.runs[0].timeoutMS;
  arm.phases = Object.fromEntries(Object.keys(arm.runs[0].phases).map((p) => [p, col((r) => r.phases[p])]));
  arm.durations = Object.fromEntries(STATUSES.map((s) => [s, { mutants: arm.runs[0].durations[s].mutants, ms: col((r) => r.durations[s].ms) }]));
  arm.durationsTotal = col((r) => r.durationsTotal);
  if (arm.workers === 1) arm.mutationOutsideMutants = col((r) => r.mutationOutsideMutants);
  if (arm.runs[0].perMutant) {
    arm.perMutant = Object.fromEntries(STATUSES.map((k) => [k, {
      mutants: arm.runs[0].perMutant[k].mutants,
      ...Object.fromEntries(['betweenMs', 'durationMs', 'outsideMs', 'outsideMedianMs'].map((f) => [f, col((r) => r.perMutant[k][f])])),
    }]));
  }
}

const count = (k) => first.filter((m) => m.kind === k).length;
const detected = count('Killed') + count('TimeoutTimer') + count('TimeoutHitLimit');
const flips = Object.entries(statuses).filter(([, runs]) => new Set(runs.map((r) => r.split('=')[1])).size > 1).map(([mutant, runs]) => ({ mutant, runs }));
const describe = (m) => ({ file: m.file, line: m.location.start.line, column: m.location.start.column, mutator: m.mutatorName, replacement: m.replacement });
const byPlace = (a, b) => a.file.localeCompare(b.file) || a.line - b.line || a.column - b.column;
const files = [...new Set(first.map((m) => m.file))].sort();
const summary = {
  runsPerArm: RUNS,
  subject,
  // Counts are from the first run; `statusFlips` lists every mutant whose status differs in any other run
  mutants: {
    total: first.length,
    killed: count('Killed'),
    survived: count('Survived'),
    noCoverage: count('NoCoverage'),
    timeout: count('TimeoutTimer') + count('TimeoutHitLimit'),
    timeoutTimer: count('TimeoutTimer'),
    timeoutHitLimit: count('TimeoutHitLimit'),
    score: pct(detected, first.length),
    byFile: Object.fromEntries(files.map((f) => [f, Object.fromEntries(['Killed', 'Survived', 'TimeoutTimer', 'TimeoutHitLimit'].map((k) => [k, first.filter((m) => m.file === f && m.kind === k).length]))])),
    timeouts: first.filter((m) => m.status === 'Timeout').map((m) => ({ ...describe(m), kind: m.kind, reason: m.statusReason ?? null })).sort(byPlace),
    survivors: first.filter((m) => m.kind === 'Survived' || m.kind === 'NoCoverage').map(describe).sort(byPlace),
  },
  statusFlips: flips,
  arms,
};
writeFileSync('results/summary.json', `${JSON.stringify(summary, null, 2)}\n`);

writeReport(summary);

const pkg = (name) => readJson(join('node_modules', name, 'package.json')).version;
writeFileSync('results/env.json', `${JSON.stringify({
  date: new Date().toISOString().slice(0, 10),
  node: process.version,
  os: `${os.type()} ${os.release()} ${os.arch()}`,
  cpu: `${os.cpus()[0]?.model} x ${os.cpus().length}`,
  vitest: pkg('vitest'),
  '@vitest/coverage-v8': pkg('@vitest/coverage-v8'),
  '@stryker-mutator/core': pkg('@stryker-mutator/core'),
  '@stryker-mutator/vitest-runner': pkg('@stryker-mutator/vitest-runner'),
}, null, 2)}\n`);
rmSync('reports', { recursive: true, force: true });
rmSync('coverage', { recursive: true, force: true });
