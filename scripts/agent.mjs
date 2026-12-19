// Runs the coding agent once in an empty folder and copies its src/ and tests/ into this repo.
// The agent sees Vitest only: no Stryker package, config or script.
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';

const MODEL = 'claude-sonnet-5-5';
const MAX_TURNS = 60;
const TIMEOUT_MIN = 30;
const TOOLS = 'Read,Write,Edit,Glob,Grep,Bash(npm test:*),Bash(npx vitest:*)';

if (existsSync('src') || existsSync('tests')) throw new Error('src/ or tests/ exists already: the agent ran. Delete both to run it again.');

const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
const dir = realpathSync(mkdtempSync(join(tmpdir(), 'agent-')));
const agentPkg = JSON.stringify({
  name: 'toolkit', version: '1.0.0', private: true, type: 'module',
  scripts: { test: 'vitest run' },
  devDependencies: { vitest: pkg.devDependencies.vitest },
}, null, 2) + '\n';
writeFileSync(join(dir, 'package.json'), agentPkg);
cpSync('vitest.config.ts', join(dir, 'vitest.config.ts'));
execFileSync('npm', ['install', '--silent'], { cwd: dir, stdio: 'inherit' });

const prompt = readFileSync('prompts/spec.md', 'utf8');
const cli = execFileSync('claude', ['--version'], { encoding: 'utf8' }).trim();
const start = Date.now();
const run = spawnSync('claude', [
  '-p', '--safe-mode', '--model', MODEL, '--max-turns', String(MAX_TURNS),
  '--output-format', 'stream-json', '--verbose', '--no-session-persistence',
  '--permission-mode', 'acceptEdits', '--allowedTools', TOOLS,
], { cwd: dir, input: prompt, encoding: 'utf8', maxBuffer: 1 << 30, timeout: TIMEOUT_MIN * 60_000, killSignal: 'SIGKILL' });
const seconds = Math.round((Date.now() - start) / 1000);

const events = (run.stdout ?? '').split('\n').filter(Boolean).flatMap((l) => { try { return [JSON.parse(l)]; } catch { return []; } });
const result = events.findLast((e) => e.type === 'result') ?? {};
if (run.error || result.is_error !== false) throw new Error(`agent run failed: ${run.error?.message ?? result.subtype ?? run.stderr}`);
const toolUses = events.filter((e) => e.type === 'assistant').flatMap((e) => e.message.content.filter((c) => c.type === 'tool_use'));
const commands = toolUses.filter((t) => t.name === 'Bash').map((t) => t.input.command);
const written = [...new Set(toolUses.filter((t) => t.name === 'Write' || t.name === 'Edit').map((t) => relative(dir, t.input.file_path)))].sort();

if (readFileSync(join(dir, 'package.json'), 'utf8') !== agentPkg) throw new Error('the agent changed package.json');
if (readFileSync(join(dir, 'vitest.config.ts'), 'utf8') !== readFileSync('vitest.config.ts', 'utf8')) throw new Error('the agent changed vitest.config.ts');
const outside = written.filter((f) => !f.startsWith('src/') && !f.startsWith('tests/'));
if (outside.length) throw new Error(`the agent wrote outside src/ and tests/: ${outside.join(', ')}`);
execFileSync('npm', ['test'], { cwd: dir, stdio: 'inherit' });

cpSync(join(dir, 'src'), 'src', { recursive: true });
cpSync(join(dir, 'tests'), 'tests', { recursive: true });
const list = (d) => readdirSync(d, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => join(e.parentPath, e.name)).sort();
writeFileSync('results/agent.json', JSON.stringify({
  date: new Date().toISOString().slice(0, 10),
  model: MODEL, models: Object.keys(result.modelUsage ?? {}), cli, maxTurns: MAX_TURNS, tools: TOOLS,
  prompt: 'prompts/spec.md',
  seconds, turns: result.num_turns, costUsd: result.total_cost_usd,
  permissionDenials: (result.permission_denials ?? []).length,
  testRuns: commands.filter((c) => /npm test|vitest/.test(c)).length,
  files: [...list('src'), ...list('tests')],
}, null, 2) + '\n');
rmSync(dir, { recursive: true, force: true });
console.log(`agent done in ${seconds} s`);
