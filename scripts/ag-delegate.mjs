#!/usr/bin/env node
// Hands one coding task to the Antigravity desktop agent (same local API as local-bridge.mjs) and waits
// for it to finish. Claude uses it to delegate bulk/mechanical work; Claude reviews the diff before
// anything is committed. The agent works in an isolated git worktree so main is never touched.
//
//   node scripts/ag-delegate.mjs models
//   node scripts/ag-delegate.mjs run --dir <worktree> --task <file.md> [--model "<label>"] [--minutes 45] [--log <file>]
//   node scripts/ag-delegate.mjs continue --id <cascadeId> --dir <worktree> --task <file.md> ...
//
// Prints a compact step log (one line per step) and the agent's final reply; the full JSON of every
// step goes to --log. Exit code 0 = finished, 1 = error/timeout.
import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync, readdirSync, writeFileSync, appendFileSync, existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const AG_APP = '/Applications/Antigravity.app';
const AG_API = 'exa.language_server_pb.LanguageServerService';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const RULES = `
Rules for this task (from the reviewer, Claude):
- Work ONLY inside this folder: {DIR}. Do not touch any other folder.
- Do not run git commit, push, checkout, branch, reset, stash, or any deploy (vercel, supabase, gh). Just edit files.
- Do not run the dev server. You may run: npx tsc --noEmit -p tsconfig.app.json, npx eslint <files>, npx vite build --outDir /tmp/ag-build --emptyOutDir.
- Do not change the database, .env files, package.json or lockfiles.
- Follow AGENTS.md and docs/DESIGN_SYSTEM.md: design tokens only (bg-background, bg-card, text-foreground, text-muted-foreground, border-border, bg-primary, text-primary-foreground, from-brand-from to-brand-to); no hardcoded colors (no bg-white, text-slate-*, hex, cyan-300 etc.).
- Keep Arabic text natural; do not translate or rewrite content you were not asked to change.
- When finished, reply with: the list of files changed, and one line per file saying what changed. Do not ask questions; if something is unclear, choose the safest option and note it.
`;

function findServer() {
  const ps = execFileSync('/bin/ps', ['-axo', 'pid=,args='], { encoding: 'utf8' });
  const line = ps.split('\n').find((l) => l.includes(`${AG_APP}/Contents/Resources/bin/language_server`));
  if (!line) return null;
  const pid = line.trim().split(/\s+/)[0];
  try {
    const dir = join(homedir(), '.gemini', 'antigravity', 'daemon');
    for (const f of readdirSync(dir)) {
      if (!f.startsWith('hub_') || !f.endsWith('.json')) continue;
      let info;
      try { info = JSON.parse(readFileSync(join(dir, f), 'utf8')); } catch { continue; }
      if (String(info.pid) === pid && info.csrfToken) {
        const ports = [info.httpPort, info.httpsPort].filter(Boolean).map(String);
        if (ports.length) return { token: info.csrfToken, ports };
      }
    }
  } catch {}
  const token = line.match(/--csrf_token[=\s]+(\S+)/)?.[1];
  if (!token) return null;
  let ports = [];
  try {
    ports = execFileSync('/usr/sbin/lsof', ['-a', '-p', pid, '-iTCP', '-sTCP:LISTEN', '-nP', '-Fn'], { encoding: 'utf8' })
      .split('\n').filter((l) => l.startsWith('n127.0.0.1:')).map((l) => l.split(':').pop());
  } catch {}
  return { token, ports };
}

let conn = null;
async function call(method, body, c = conn, timeout = 30000) {
  const res = await fetch(`${c.base}/${AG_API}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-codeium-csrf-token': c.token },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(timeout),
  });
  const text = await res.text();
  let data;
  try { data = JSON.parse(text); } catch { data = { message: text.slice(0, 200) }; }
  if (!res.ok) throw new Error(`${method}: ${data.message ?? res.status}`);
  return data;
}

async function connect() {
  for (let attempt = 0; attempt < 2; attempt++) {
    const found = findServer();
    for (const port of found?.ports ?? []) {
      const c = { base: `http://127.0.0.1:${port}`, token: found.token };
      try { await call('GetUserStatus', {}, c, 3000); return (conn = c); } catch {}
    }
    if (attempt === 0) {
      console.error('Starting Antigravity…');
      spawnSync('/usr/bin/open', ['-g', '-a', AG_APP]);
      for (let i = 0; i < 30 && !findServer()?.ports?.length; i++) await sleep(1000);
      await sleep(3000);
    }
  }
  throw new Error('Antigravity is not running or not signed in. Open the Antigravity app and sign in.');
}

async function models() {
  const data = await call('GetCascadeModelConfigData', {});
  return (data.clientModelConfigs ?? []).filter((c) => c.modelOrAlias?.model && !c.disabled).map((c) => ({
    id: c.modelOrAlias.model,
    label: c.label,
    left: c.quotaInfo?.remainingFraction ?? null,
    isDefault: c.modelOrAlias.model === data.defaultOverrideModelConfig?.modelOrAlias?.model,
  }));
}

const args = Object.fromEntries(
  process.argv.slice(3).reduce((acc, a, i, arr) => (a.startsWith('--') ? [...acc, [a.slice(2), arr[i + 1]]] : acc), []),
);
const short = (s, n = 140) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, n);

// One compact line per finished step.
function describe(step) {
  if (step.runCommand) return `$ ${short(step.runCommand.commandLine ?? step.runCommand.proposedCommandLine)}`;
  if (step.plannerResponse) return null; // printed at the end
  const kind = Object.keys(step).find((k) => !['type', 'status', 'metadata', 'stepIndex', 'subtrajectory'].includes(k));
  const v = step[kind] ?? {};
  const path = v.absolutePathUri ?? v.uri ?? v.filePath ?? v.directoryPathUri ?? v.targetFile ?? v.query ?? v.args?.TargetFile ?? '';
  return `· ${kind ?? step.type}${path ? ` ${short(String(path).replace(/^file:\/\//, ''), 120)}` : ''}`;
}

async function run(continueId) {
  const dir = resolve(args.dir ?? '');
  if (!args.dir || !existsSync(dir)) throw new Error('--dir <worktree> is required and must exist');
  if (!args.task || !existsSync(args.task)) throw new Error('--task <file> is required');
  const task = readFileSync(args.task, 'utf8') + '\n' + RULES.replaceAll('{DIR}', dir);
  const list = await models();
  const want = args.model ?? 'Gemini 4 Neon (Medium)';
  const model = list.find((m) => m.label === want || m.id === want) ?? list.find((m) => m.isDefault) ?? list[0];
  if (!model) throw new Error('no model available');
  const log = args.log;
  if (log) writeFileSync(log, '');

  let cascadeId = continueId;
  let next = 0;
  if (cascadeId) next = ((await call('GetCascadeTrajectorySteps', { cascadeId, stepOffset: 0 })).steps ?? []).length;
  else cascadeId = (await call('StartCascade', { source: 'CORTEX_TRAJECTORY_SOURCE_JETBOX', workspaceUris: [pathToFileURL(dir).href] })).cascadeId;
  console.log(`cascade ${cascadeId} · ${model.label} · ${dir}`);
  await call('SendUserCascadeMessage', {
    cascadeId,
    items: [{ text: task }],
    cascadeConfig: { plannerConfig: { conversational: {}, planModel: model.id, requestedModel: { model: model.id } } },
  });

  const deadline = Date.now() + Number(args.minutes ?? 45) * 60000;
  const finished = new Set(['CORTEX_STEP_STATUS_DONE', 'CORTEX_STEP_STATUS_ERROR', 'CORTEX_STEP_STATUS_CANCELED', 'CORTEX_STEP_STATUS_INTERRUPTED']);
  let reply = '';
  let idleChecks = 0;
  for (;;) {
    if (Date.now() > deadline) {
      await call('CancelCascadeInvocation', { cascadeId }).catch(() => {});
      console.log('TIMEOUT: cancelled');
      return 1;
    }
    await sleep(2000);
    let steps;
    try { steps = (await call('GetCascadeTrajectorySteps', { cascadeId, stepOffset: next })).steps ?? []; }
    catch (e) { console.error(e.message); await connect().catch(() => {}); continue; }
    for (const step of steps) {
      if (!finished.has(step.status)) {
        if (step.status === 'CORTEX_STEP_STATUS_WAITING') {
          // auto-answer questions with "choose the safest option"; anything else needs the app
          if (step.askQuestion?.questions?.length) {
            const all = await call('GetAllCascadeTrajectories', { excludeSubtrajectories: true });
            const trajectoryId = all?.trajectorySummaries?.[cascadeId]?.trajectoryId;
            const responses = step.askQuestion.questions.map((q) => ({ question: q.question, options: q.options ?? [], isMultiSelect: false, writeInResponse: 'Choose the safest option yourself and continue; note it in your final report.' }));
            await call('HandleCascadeUserInteraction', { cascadeId, interaction: { trajectoryId, stepIndex: next, askQuestion: { responses } } }).catch((e) => console.error(e.message));
            console.log(`? auto-answered: ${short(step.askQuestion.questions[0]?.question)}`);
          } else if (!step._shown) {
            console.log('! waiting for a confirmation inside the Antigravity app');
          }
        }
        break;
      }
      if (log) appendFileSync(log, JSON.stringify(step) + '\n');
      if (step.status === 'CORTEX_STEP_STATUS_ERROR') console.log(`✗ error: ${short(JSON.stringify(step.error ?? step).slice(0, 300), 300)}`);
      const said = step.plannerResponse?.modifiedResponse ?? step.plannerResponse?.response;
      if (said) reply = said;
      const line = describe(step);
      if (line) console.log(line);
      next++;
    }
    const all = await call('GetAllCascadeTrajectories', { excludeSubtrajectories: true }).catch(() => null);
    const status = all?.trajectorySummaries?.[cascadeId]?.status;
    if (status === 'CASCADE_RUN_STATUS_IDLE' && !steps.length) {
      if (++idleChecks >= 2) break;
    } else idleChecks = 0;
  }
  console.log('\n--- reply ---\n' + reply.trim());
  console.log(`\ncascade ${cascadeId}`);
  return 0;
}

const cmd = process.argv[2];
try {
  await connect();
  if (cmd === 'models') console.table(await models());
  else if (cmd === 'run') process.exitCode = await run(null);
  else if (cmd === 'continue') process.exitCode = await run(args.id);
  else if (cmd === 'cancel') {
    await call('CancelCascadeInvocation', { cascadeId: args.id });
    console.log('cancelled', args.id);
  } else if (cmd === 'status') {
    // is a cascade still running? (e.g. after the watcher process died) + its last reply
    const all = await call('GetAllCascadeTrajectories', { excludeSubtrajectories: true });
    const steps = (await call('GetCascadeTrajectorySteps', { cascadeId: args.id, stepOffset: 0 })).steps ?? [];
    const last = [...steps].reverse().find((s) => s.plannerResponse);
    console.log(`status: ${all?.trajectorySummaries?.[args.id]?.status ?? 'unknown'} · steps: ${steps.length}`);
    console.log('--- last reply ---\n' + String(last?.plannerResponse?.modifiedResponse ?? last?.plannerResponse?.response ?? '').trim());
  }
  else console.log('usage: models | run --dir <worktree> --task <file> | continue --id <cascadeId> --dir <worktree> --task <file>');
} catch (e) {
  console.error('ERROR:', e.message);
  process.exitCode = 1;
}
