#!/usr/bin/env node
// Zarwa local bridge — connects the web terminal (/terminal) to this computer.
//
//   npm run bridge -- pair <code>      save the pairing code from /admin?tab=terminal ("ربط جهازي")
//   npm run bridge                     run (keep the window open)
//   npm run bridge -- check            check config, connection and local tools (changes nothing)
//   npm run bridge -- submit [message] send the project's current changes for the principal's approval
//   npm run bridge -- install-service  macOS: run in the background and start at login
//   npm run bridge -- uninstall-service
//
// How it is protected
// * Outbound only: listens to a Supabase Realtime "doorbell" and calls RPCs; nothing listens here.
// * The platform checks access, quota, ban and session before a job exists (web-terminal-exec).
// * Every job is HMAC-signed by the Edge Function with this device's key; unsigned, wrongly signed or
//   stale jobs are refused, so database access alone cannot run anything here.
// * Kill switch: a cancelled job kills the whole process group immediately.
// * Other users (not the principal) only get what the principal enabled for them on the platform AND
//   what this file allows: shell is off for them unless shell.allowOthers is true;
//   Antigravity in "ask" mode for them unless the config says otherwise; their Claude may edit files
//   in workdir but gets no Bash and cannot touch .git or .claude.
// * Approval gate: nothing typed in /terminal can commit, push, switch branches or deploy. Jobs run
//   with a git shim on PATH and a reference-transaction hook that refuses every ref update, and
//   Claude is told so (and has those commands disallowed). Files a job changed are sent as a
//   terminal_deploy_requests row; when the principal approves in /admin?tab=terminal this bridge
//   commits and pushes exactly the reviewed files, and when they reject it restores them.
// * Projects: besides workdir (ذروة العلم, project "main") the principal can add projects in
//   /admin?tab=terminal → «المشاريع». This bridge creates or clones each one into
//   ~/zarwa-projects/<slug> (projectsRoot) and remembers it in config.projects; a job runs in its
//   project's folder only if the project is in that local list. The folder is never taken from the
//   database, and the project is part of the signed job.

import { spawn, spawnSync, execFileSync } from 'node:child_process';
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { chmodSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, readlinkSync, realpathSync, rmdirSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import { homedir, hostname, platform } from 'node:os';
import { basename, dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createClient } from '@supabase/supabase-js';

const VERSION = '2.4.2';
const DIR = process.env.ZARWA_BRIDGE_DIR || join(homedir(), '.zarwa-bridge');
const CONFIG = join(DIR, 'config.json');
const PLIST = join(homedir(), 'Library', 'LaunchAgents', 'com.zarwa.bridge.plist');
const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '..');
// A job may wait in the queue while another one runs (they run one at a time), so it can reach the
// bridge up to an hour after it was signed (the platform drops queued jobs after 60 minutes). Replays
// are refused by job id: every job that reached this bridge is remembered on disk (SEEN) for 3 hours.
const MAX_AGE_MS = 70 * 60 * 1000;
const SEEN = join(DIR, 'seen-jobs.json');
const SEEN_KEEP_MS = 3 * 60 * 60 * 1000;
// approval requests that could not reach the platform (flaky network); resent from the main loop
const RETRY_FILE = join(DIR, 'pending-approvals.json');
const RETRY_KEEP_MS = 7 * 24 * 60 * 60 * 1000;

const log = (...a) => console.log(new Date().toLocaleTimeString('en-GB'), ...a);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const hmacHex = (key, msg) => createHmac('sha256', Buffer.from(key, 'utf8')).update(Buffer.from(msg, 'utf8')).digest('hex');

// ---------------------------------------------------------------- config
function findBin(names) {
  for (const n of names) {
    if (n.startsWith('/') && existsSync(n)) return n;
    try {
      const p = execFileSync('/bin/sh', ['-lc', `command -v ${n}`], { encoding: 'utf8' }).trim();
      if (p) return p;
    } catch {}
  }
  return null;
}

function loadConfig() {
  if (!existsSync(CONFIG)) {
    console.error('Not paired yet. In /admin?tab=terminal press "ربط جهازي", then run:\n  npm run bridge -- pair <code>');
    process.exit(1);
  }
  return JSON.parse(readFileSync(CONFIG, 'utf8'));
}

function pair(code) {
  let p;
  try {
    p = JSON.parse(Buffer.from(code, 'base64url').toString('utf8'));
  } catch {
    console.error('Invalid pairing code');
    process.exit(1);
  }
  if (!p.u || !p.k || !p.d || !p.s || !p.g) {
    console.error('Incomplete pairing code');
    process.exit(1);
  }
  const old = existsSync(CONFIG) ? JSON.parse(readFileSync(CONFIG, 'utf8')) : {};
  const cfg = {
    supabaseUrl: p.u,
    anonKey: p.k,
    deviceId: p.d,
    deviceSecret: p.s,
    deviceKey: p.g,
    workdir: old.workdir ?? REPO,
    claude: old.claude ?? {
      bin: findBin(['claude', join(homedir(), '.local/bin/claude'), join(homedir(), '.claude/local/claude')]),
      // Both may edit files in workdir; changes only leave this computer after the principal approves.
      permissionMode: 'acceptEdits',
      othersPermissionMode: 'acceptEdits',
      model: null,
    },
    antigravity: old.antigravity ?? {
      bin: findBin([
        'antigravity-ide',
        join(homedir(), '.antigravity-ide/antigravity-ide/bin/antigravity-ide'),
        '/Applications/Antigravity IDE.app/Contents/Resources/app/bin/antigravity-ide',
        'antigravity',
      ]),
      // app: "desktop" = /Applications/Antigravity.app (replies stream back); "ide" = Antigravity IDE CLI.
      // ide chat modes: agent (can act), edit, ask (answers only). Others get ask.
      app: 'desktop',
      model: null, // a label such as "Gemini 3.8 Flash (High)"; null = the app's default
      allowOthers: true, // others need the Antigravity grant in /admin?tab=terminal; set false for principal only
      mode: 'agent',
      othersMode: 'ask',
    },
    shell: old.shell ?? { bin: process.env.SHELL || '/bin/zsh', allowOthers: false },
    maxMinutes: old.maxMinutes ?? { principal: 60, others: 45 }, // Antigravity needs minutes, not seconds: at 5 it was cut off mid-task ("User cancelled")
    projectsRoot: old.projectsRoot ?? join(homedir(), 'zarwa-projects'),
    projects: old.projects ?? {},
  };
  mkdirSync(DIR, { recursive: true, mode: 0o700 });
  writeFileSync(CONFIG, JSON.stringify(cfg, null, 2));
  chmodSync(CONFIG, 0o600);
  console.log(`Paired. Config: ${CONFIG}`);
  console.log(`Working directory: ${cfg.workdir}`);
  console.log(`Claude Code: ${cfg.claude.bin ?? 'not found'}`);
  console.log(`Antigravity: ${cfg.antigravity.bin ?? 'not found'}`);
  console.log('Start it with: npm run bridge');
}

// A flaky network (seen on mobile-carrier links, and on routes to Cloudflare that drop about one
// connection in three) hangs a request instead of failing it fast. Bound each attempt at 8s and try
// up to 3 times (storage uploads get 60s): a fresh connection usually gets through, so one bad route costs seconds, not the
// 20-30s that made the platform think this computer was offline.
const FETCH_ATTEMPTS = 3;
const FETCH_TIMEOUT_MS = 5000;
// Some networks here drop connections to *.supabase.co for minutes at a time while the site's own
// domain (Vercel) stays reachable. vercel.json forwards /sb/* to the Supabase project, so after a
// failed direct request the bridge goes through the site for a while, then tries direct again.
// Realtime (websocket) stays direct: it is only a doorbell, the poll is what counts.
const SUPABASE_PROXY = process.env.ZARWA_SUPABASE_PROXY ?? 'https://www.afaqalilm.com/sb';
const PROXY_STICKY_MS = 10 * 60 * 1000;
let proxyUntil = 0;
const viaProxy = (href) => {
  const m = SUPABASE_PROXY && href.match(/^https:\/\/[a-z0-9]+\.supabase\.co(\/.*)?$/);
  return m ? SUPABASE_PROXY + (m[1] ?? '') : null;
};
async function resilientFetch(url, opts = {}) {
  // image uploads (up to 10 MB) legitimately take longer than an RPC
  const href = typeof url === 'string' ? url : String(url?.url ?? url);
  const proxied = typeof url === 'string' || url instanceof URL ? viaProxy(href) : null;
  // so do large RPC bodies (an approval request carries the diff, up to 500 KB) on a slow link
  const bigBody = typeof opts.body === 'string' && opts.body.length > 20000;
  const timeoutMs = href.includes('/storage/v1/') ? 60000 : bigBody ? 45000 : FETCH_TIMEOUT_MS;
  for (let attempt = 1; ; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    // direct first; after a direct failure (this call or a recent one) go through the site
    const useProxy = proxied && (attempt > 1 || Date.now() < proxyUntil);
    try {
      return await fetch(useProxy ? proxied : url, { ...opts, signal: opts.signal ?? controller.signal });
    } catch (e) {
      if (proxied && !useProxy && !opts.signal?.aborted) {
        if (Date.now() >= proxyUntil) log(`supabase.co unreachable: using ${SUPABASE_PROXY} for 10 min`);
        proxyUntil = Date.now() + PROXY_STICKY_MS;
      }
      // a caller's own abort (Ctrl+C, shutdown) is final
      if (attempt >= FETCH_ATTEMPTS || opts.signal?.aborted) throw e;
      await sleep(500 * attempt);
    } finally {
      clearTimeout(timer);
    }
  }
}

// ---------------------------------------------------------------- platform API
const makeApi = (cfg) => {
  const client = createClient(cfg.supabaseUrl, cfg.anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: resilientFetch },
  });
  const authKey = hmacHex(cfg.deviceSecret, 'zarwa-bridge-auth');
  const rpc = async (fn, args) => {
    const { data, error } = await client.rpc(fn, { p_device_id: cfg.deviceId, p_auth_key: authKey, ...args });
    if (error) {
      const e = new Error(`${fn}: ${error.message}`);
      e.unauthorized = /not authorized/.test(error.message);
      throw e;
    }
    return data;
  };
  return { client, rpc, authKey };
};

// the project joins the payload only when it is not "main" (same rule as web-terminal-exec)
const payloadOf = (job, deviceId) =>
  [job.id, deviceId, job.kind, job.input, job.resume_session ?? '', job.is_principal ? '1' : '0', String(job.issued_at), job.user_email ?? '',
    ...(job.project && job.project !== 'main' ? [job.project] : [])].join('\n');

// ---------------------------------------------------------------- projects
const PROJECT_SLUG = /^[a-z0-9][a-z0-9-]{1,39}$/;
const GITHUB_URL = /^https:\/\/github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;
const projectsRoot = (cfg) => cfg.projectsRoot || join(homedir(), 'zarwa-projects');

// The config a job of this project runs with: the same settings, another working directory.
function projectCfg(cfg, slug) {
  if (!slug || slug === 'main') return { ...cfg, project: 'main' };
  const entry = PROJECT_SLUG.test(slug) ? cfg.projects?.[slug] : null;
  if (!entry?.dir || !existsSync(entry.dir)) throw new Error(`project ${slug} is not set up on this computer`);
  return { ...cfg, workdir: entry.dir, project: slug };
}

function saveConfig(cfg) {
  const { project: _p, ...plain } = cfg;
  writeFileSync(CONFIG, JSON.stringify(plain, null, 2));
  chmodSync(CONFIG, 0o600);
}

/** Job ids that already reached this bridge (survives restarts), so a signed job can never run twice. */
function seenJobs() {
  let saved = {};
  try {
    saved = JSON.parse(readFileSync(SEEN, 'utf8'));
  } catch {}
  const now = Date.now();
  const ids = new Map(Object.entries(saved).filter(([, at]) => now - Number(at) < SEEN_KEEP_MS));
  return {
    has: (id) => ids.has(id),
    add(id) {
      const t = Date.now();
      ids.set(id, t);
      for (const [k, at] of ids) if (t - at >= SEEN_KEEP_MS) ids.delete(k);
      try {
        writeFileSync(SEEN, JSON.stringify(Object.fromEntries(ids)));
        chmodSync(SEEN, 0o600);
      } catch (e) {
        log('could not save seen jobs:', e.message);
      }
    },
  };
}

function verify(job, cfg) {
  const expected = Buffer.from(hmacHex(cfg.deviceKey, payloadOf(job, cfg.deviceId)), 'hex');
  const given = Buffer.from(String(job.signature || ''), 'hex');
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return 'bad signature';
  if (Math.abs(Date.now() - Number(job.issued_at)) > MAX_AGE_MS) return 'job is too old';
  if (job.kind === 'shell' && !job.is_principal && !cfg.shell.allowOthers) return 'shell is disabled for other users on this computer';
  if (job.project && job.project !== 'main' && !cfg.projects?.[job.project]) return `project ${job.project} is not set up on this computer`;
  return null;
}

// ---------------------------------------------------------------- running a job
class Output {
  constructor(rpc, jobId) {
    this.rpc = rpc;
    this.jobId = jobId;
    this.queue = [];
    this.preview = '';
    this.status = 'running';
    this.chain = Promise.resolve();
    this.flushing = false;
    this.lastRpcAt = 0;
    this.timer = setInterval(() => this.flush(), 200);
  }
  push(stream, data) {
    if (!data) return;
    const last = this.queue[this.queue.length - 1];
    if (last && last.stream === stream && last.data.length < 8000) last.data += data;
    else this.queue.push({ stream, data: String(data) });
    if (this.preview.length < 2000) this.preview += String(data).replace(/\x1b\[[0-9;]*m/g, '').slice(0, 2000 - this.preview.length);
    if (this.lastRpcAt === 0 && !this.flushing) queueMicrotask(() => this.flush());
  }
  flush(force = false) {
    if (this.flushing && !force) return this.chain;
    // Skip empty heartbeats unless 3s passed since last RPC, so real output never queues behind idle polls.
    if (!force && !this.queue.length && Date.now() - this.lastRpcAt < 3000) return this.chain;
    this.chain = this.chain.then(async () => {
      if (!force && !this.queue.length && Date.now() - this.lastRpcAt < 3000) return;
      this.flushing = true;
      const chunks = this.queue.splice(0, 200).map((c) => ({ stream: c.stream, data: c.data.slice(0, 20000) }));
      try {
        this.lastRpcAt = Date.now();
        this.status = await this.rpc('bridge_output', { p_job_id: this.jobId, p_chunks: chunks });
        if (this.status === 'cancelled') this.onCancel?.();
      } catch (e) {
        log('output error:', e.message);
        this.queue.unshift(...chunks);
      } finally {
        this.flushing = false;
      }
    });
    return this.chain;
  }
  async close() {
    clearInterval(this.timer);
    let tries = 0;
    do {
      await this.flush(true);
    } while (this.queue.length && ++tries < 20);
  }
}

function runProcess(bin, args, { cwd, env, minutes, out, onStdoutLine }) {
  return new Promise((done) => {
    const child = spawn(bin, args, { cwd, env, detached: true, stdio: ['ignore', 'pipe', 'pipe'] });
    let killed = null;
    let buf = '';
    const kill = (why) => {
      if (killed || child.exitCode !== null) return;
      killed = why;
      try {
        process.kill(-child.pid, 'SIGTERM');
      } catch {}
      setTimeout(() => {
        try {
          process.kill(-child.pid, 'SIGKILL');
        } catch {}
      }, 2000).unref();
    };
    out.onCancel = () => kill('cancelled');
    const timer = setTimeout(() => kill('timeout'), minutes * 60 * 1000);
    child.stdout.on('data', (d) => {
      if (!onStdoutLine) return out.push('out', d.toString('utf8'));
      buf += d.toString('utf8');
      let i;
      while ((i = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, i);
        buf = buf.slice(i + 1);
        if (line.trim()) onStdoutLine(line);
      }
    });
    child.stderr.on('data', (d) => out.push('err', d.toString('utf8')));
    child.on('error', (e) => {
      clearTimeout(timer);
      done({ code: -1, killed, error: e.message });
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      if (buf.trim() && onStdoutLine) onStdoutLine(buf);
      done({ code, killed });
    });
  });
}

const summarizeTool = (name, input = {}) => {
  const v = input.command ?? input.file_path ?? input.path ?? input.pattern ?? input.url ?? input.description ?? '';
  const s = typeof v === 'string' && v ? v : JSON.stringify(input);
  return `${name}: ${s.length > 200 ? s.slice(0, 200) + '…' : s}`;
};

// ---------------------------------------------------------------- approval gate
const GUARD = join(DIR, 'guard');
const NO_HOOKS = join(GUARD, 'no-hooks'); // the bridge's own commit/push run no repository hooks
const REAL_GIT = findBin(['/usr/bin/git', 'git']) ?? 'git';
const BLOCKED_GIT = ['commit', 'push', 'pull', 'fetch', 'checkout', 'switch', 'branch', 'merge', 'rebase', 'reset', 'tag', 'stash',
  'cherry-pick', 'revert', 'am', 'update-ref', 'symbolic-ref', 'filter-branch', 'worktree', 'remote', 'config'];
const BLOCKED_TOOLS = ['vercel', 'netlify', 'supabase', 'gh'];
const GATE_NOTE =
  'You are running from the Zarwa web terminal. Do not run git commit, git push, git checkout/switch/branch or any deploy ' +
  'command (vercel, supabase, gh): they are blocked. Just edit the files; when you finish, your changes are sent ' +
  "automatically to the platform principal for approval and pushed only after they approve.";

// The principal reads this on the approval request: a one-line summary and a per-file explanation.
const REPORT_NOTE =
  'If you changed any files, end your final reply with this report, written in the language of the request:\n' +
  'SUMMARY: <one short sentence: what changed and why>\n' +
  'DETAILS:\n- <file path>: <what changed in it and why>\n- ... (one line per changed file, then any risk or follow-up)';

// Splits the agent's final reply into the report (SUMMARY/DETAILS); falls back to the whole reply.
function reportFrom(reply) {
  const text = String(reply ?? '').replace(/\x1b\[[0-9;]*m/g, '').trim();
  if (!text) return { summary: null, details: null };
  const m = text.match(/(?:^|\n)\s*\**SUMMARY\**\s*[:：]\s*(.+)/i);
  const d = text.match(/(?:^|\n)\s*\**DETAILS\**\s*[:：]?\s*\n([\s\S]+)$/i);
  const summary = (m?.[1] ?? text.split(/\n/).find((l) => l.trim()) ?? '').replace(/\*+/g, '').trim().slice(0, 600) || null;
  let details = (d?.[1] ?? (m ? text.slice(0, m.index).trim() : text)).trim();
  if (!details || details === summary) details = null;
  return { summary, details: details?.slice(0, 30000) ?? null };
}

// Writes the git/deploy shims and the hook that refuses ref updates; returns the env for a job.
function guardEnv(extra = {}) {
  const bin = join(GUARD, 'bin');
  const hooks = join(GUARD, 'hooks');
  for (const d of [bin, hooks, NO_HOOKS]) mkdirSync(d, { recursive: true, mode: 0o700 });
  const refuse = (what) => `echo "zarwa: ${what} is blocked from the web terminal; changes go to the principal for approval." >&2\nexit 1\n`;
  writeFileSync(
    join(bin, 'git'),
    `#!/bin/sh
# Zarwa approval gate: no commits, pushes, branch changes or config overrides from /terminal jobs
sub=""
while [ $# -gt 0 ]; do
  case "$1" in
    -c|--config-env) case "$2" in *[Hh][Oo][Oo][Kk][Ss]*) ${refuse('overriding git hooks').trim()};; esac; shift 2;;
    -c*|--config-env=*) case "$1" in *[Hh][Oo][Oo][Kk][Ss]*) ${refuse('overriding git hooks').trim()};; esac; shift;;
    -C|--git-dir|--work-tree|--namespace|--exec-path) shift 2;;
    --git-dir=*|--work-tree=*|--namespace=*|--exec-path=*) ${refuse('this git option').trim()};;
    -*) shift;;
    *) sub="$1"; break;;
  esac
done
case " ${BLOCKED_GIT.join(' ')} " in *" $sub "*)
  ro=0
  if [ "$sub" = branch ]; then
    # listing branches only reads: allow it (creating, deleting or renaming stays blocked)
    ro=1
    for a in "$@"; do
      case "$a" in branch|-a|-r|-l|-v|-vv|--all|--remotes|--list|--show-current|--verbose|--no-color) ;; *) ro=0;; esac
    done
  fi
  [ $ro = 1 ] || { ${refuse('git $sub').trim()}; };;
esac
exec ${JSON.stringify(REAL_GIT)} "$@"
`,
  );
  for (const t of BLOCKED_TOOLS) writeFileSync(join(bin, t), `#!/bin/sh\n${refuse(t)}`);
  const hook = `#!/bin/sh\n[ "$1" = prepared ] || exit 0\n${refuse('changing git history or branches')}`;
  for (const h of ['reference-transaction', 'pre-commit', 'pre-push', 'pre-merge-commit', 'pre-rebase']) writeFileSync(join(hooks, h), hook);
  for (const f of [join(bin, 'git'), ...BLOCKED_TOOLS.map((t) => join(bin, t)), ...['reference-transaction', 'pre-commit', 'pre-push', 'pre-merge-commit', 'pre-rebase'].map((h) => join(hooks, h))])
    chmodSync(f, 0o755);
  return {
    ...process.env,
    ...extra,
    PATH: `${bin}:${process.env.PATH ?? '/usr/bin:/bin'}`,
    GIT_CONFIG_COUNT: '1',
    GIT_CONFIG_KEY_0: 'core.hooksPath',
    GIT_CONFIG_VALUE_0: hooks,
    ZARWA_TERMINAL_JOB: '1',
  };
}

// The Antigravity agent runs commands from its own process, outside the shims above. This hook in the
// project refuses ref updates (commit, branch, reset…) and pushes made from inside Antigravity's
// language server; everything else (you, your editor, the bridge's approved push) is unaffected.
const REPO_HOOK_MARK = '# zarwa-bridge approval gate';
function installRepoGuard(cfg) {
  let hooksDir;
  try {
    hooksDir = resolve(cfg.workdir, git(cfg, ['rev-parse', '--git-path', 'hooks']).stdout.trim());
  } catch {
    return;
  }
  const body = `#!/bin/sh
${REPO_HOOK_MARK}: no commit/push from the Antigravity agent; changes go to the principal for approval.
[ "$(basename "$0")" = reference-transaction ] && [ "$1" != prepared ] && exit 0
p=$PPID
while [ -n "$p" ] && [ "$p" -gt 1 ]; do
  case "$(ps -o comm= -p "$p" 2>/dev/null)" in
    *[Aa]ntigravity*language_serve*) echo "zarwa: git from the Antigravity agent is blocked; changes go to the principal for approval." >&2; exit 1;;
  esac
  p=$(ps -o ppid= -p "$p" 2>/dev/null | tr -d ' ')
done
exit 0
`;
  mkdirSync(hooksDir, { recursive: true });
  for (const name of ['reference-transaction', 'pre-push']) {
    const file = join(hooksDir, name);
    if (existsSync(file) && !readFileSync(file, 'utf8').includes(REPO_HOOK_MARK)) {
      log(`note: ${file} exists and is not ours; left unchanged`);
      continue;
    }
    writeFileSync(file, body);
    chmodSync(file, 0o755);
  }
}

// The bridge's own git (not shimmed). Throws with git's output on failure.
function git(cfg, args, { allowFail = false, timeout = 60000 } = {}) {
  const r = spawnSync(REAL_GIT, ['-c', 'core.quotepath=off', ...args], { cwd: cfg.workdir, encoding: 'utf8', timeout, maxBuffer: 64 * 1024 * 1024 });
  const output = `${r.stdout ?? ''}${r.stderr ?? ''}`.trim();
  if (!allowFail && (r.status !== 0 || r.error)) {
    const e = new Error(`git ${args[0] === '-c' ? args[2] : args[0]}: ${r.error?.message ?? output}`);
    e.output = output;
    throw e;
  }
  return { code: r.status, stdout: r.stdout ?? '', output };
}

// path → status code (porcelain XY) for every changed or untracked path
function gitStatus(cfg) {
  const raw = git(cfg, ['status', '--porcelain=v1', '-z', '-uall']).stdout.split('\0');
  const map = new Map();
  for (let i = 0; i < raw.length; i++) {
    const e = raw[i];
    if (e.length < 4) continue;
    const xy = e.slice(0, 2);
    map.set(e.slice(3), xy);
    if (xy[0] === 'R' || xy[0] === 'C') map.set(raw[++i], 'D '); // -z: "R  new\0old\0"
  }
  return map;
}

function fingerprint(cfg, path) {
  const full = join(cfg.workdir, path);
  try {
    const st = lstatSync(full);
    if (st.isSymbolicLink()) return 'link:' + readlinkSync(full);
    if (!st.isFile()) return 'other';
    return createHash('sha256').update(readFileSync(full)).digest('hex') + (st.mode & 0o111 ? ':x' : '');
  } catch {
    return 'deleted';
  }
}

const snapshot = (cfg) => new Map([...gitStatus(cfg).keys()].map((p) => [p, fingerprint(cfg, p)]));
const changedSince = (cfg, before) => {
  const now = snapshot(cfg);
  return [...now.keys()].filter((p) => before.get(p) !== now.get(p));
};
const filesHash = (cfg, paths) =>
  createHash('sha256').update([...paths].sort().map((p) => `${p}\0${fingerprint(cfg, p)}`).join('\n')).digest('hex');
const currentBranch = (cfg) => git(cfg, ['rev-parse', '--abbrev-ref', 'HEAD']).stdout.trim();

function describeChanges(cfg, paths) {
  const status = gitStatus(cfg);
  paths = [...new Set(paths)].filter((p) => status.has(p)).sort();
  if (!paths.length) return null;
  const untracked = paths.filter((p) => status.get(p) === '??');
  const tracked = paths.filter((p) => status.get(p) !== '??');
  const counts = new Map();
  if (tracked.length) {
    for (const line of git(cfg, ['diff', 'HEAD', '--numstat', '--', ...tracked]).stdout.split('\n')) {
      const [a, d, p] = line.split('\t');
      if (p) counts.set(p, { added: a === '-' ? null : Number(a), removed: d === '-' ? null : Number(d) });
    }
  }
  let preview = tracked.length ? git(cfg, ['diff', 'HEAD', '--no-color', '--', ...tracked]).stdout : '';
  for (const p of untracked) {
    const d = git(cfg, ['diff', '--no-index', '--no-color', '--', '/dev/null', p], { allowFail: true }).stdout;
    preview += d;
    counts.set(p, { added: (d.match(/^\+(?!\+\+)/gm) ?? []).length, removed: 0 });
  }
  const LIMIT = 500000;
  if (preview.length > LIMIT) preview = preview.slice(0, LIMIT) + `\n… (diff truncated: ${preview.length - LIMIT} more characters)\n`;
  const kind = (xy) => (xy === '??' || xy.includes('A') ? 'added' : xy.includes('D') ? 'deleted' : xy.includes('R') ? 'renamed' : 'modified');
  return {
    paths,
    changed_files: paths.map((p) => ({ path: p, change: kind(status.get(p)), ...(counts.get(p) ?? {}) })),
    diff_preview: preview,
    diff_hash: filesHash(cfg, paths),
    branch: currentBranch(cfg),
  };
}

const commitMessageFor = (prompt, paths) => {
  const first = String(prompt ?? '').split('\n').map((l) => l.trim()).find(Boolean);
  if (!first) return `Update ${paths.length === 1 ? paths[0] : `${paths.length} files`} from the web terminal`;
  return first.length > 72 ? first.slice(0, 71) + '…' : first;
};

// Sends paths (merged with this computer's pending request, if any) for approval.
async function submitChanges(cfg, rpc, { jobId = null, prompt = '', paths = null, message = null, reply = null }) {
  let list = paths ?? [...gitStatus(cfg).keys()];
  const proj = cfg.project && cfg.project !== 'main' ? { p_project: cfg.project } : {};
  const pending = await rpc('bridge_deploy_pending', proj);
  if (pending?.changed_files) list = [...list, ...pending.changed_files.map((f) => f.path)];
  const d = describeChanges(cfg, list);
  if (!d) return null;
  const res = await rpc('bridge_deploy_submit', {
    p_job_id: jobId,
    p_prompt: prompt || null,
    p_commit_message: message || commitMessageFor(prompt, d.paths),
    p_changed_files: d.changed_files,
    p_diff_preview: d.diff_preview,
    p_diff_hash: d.diff_hash,
    p_branch: d.branch,
    ...proj,
    ...(() => {
      const r = reportFrom(reply);
      return r.summary || r.details ? { p_summary: r.summary, p_details: r.details } : {};
    })(),
  });
  log(`  approval request ${String(res.id).slice(0, 8)}${res.merged ? ' (updated)' : ''}: ${d.paths.length} file(s)${proj.p_project ? ` in ${proj.p_project}` : ''}`);
  return { ...res, paths: d.paths };
}

// Approval requests must not be lost to a network blip: the agent's work stays on disk, and without a
// request the admin never sees it. Try a few times now; if the platform is still unreachable, save
// the request (not the config: no secrets) and resend it from the main loop until it gets through.
function loadRetries() {
  try {
    const now = Date.now();
    return JSON.parse(readFileSync(RETRY_FILE, 'utf8')).filter((r) => r && Array.isArray(r.paths) && now - Number(r.at) < RETRY_KEEP_MS);
  } catch {
    return [];
  }
}
function saveRetries(list) {
  try {
    writeFileSync(RETRY_FILE, JSON.stringify(list, null, 2));
    chmodSync(RETRY_FILE, 0o600);
  } catch (e) {
    log('could not save pending approvals:', e.message);
  }
}
async function submitOrQueue(cfg, rpc, args) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await submitChanges(cfg, rpc, args);
    } catch (e) {
      if (e.unauthorized || attempt >= 3) {
        const list = loadRetries();
        list.push({ at: Date.now(), project: cfg.project ?? 'main', jobId: args.jobId ?? null, prompt: args.prompt ?? '', paths: args.paths ?? null, message: args.message ?? null, reply: args.reply ?? null });
        saveRetries(list);
        log(`  approval request queued for retry (${e.message})`);
        return { queued: true, error: e.message };
      }
      await sleep(attempt * 5000);
    }
  }
}
async function processRetries(baseCfg, rpc) {
  const list = loadRetries();
  if (!list.length) return;
  const left = [];
  for (const r of list) {
    try {
      const sub = await submitChanges(projectCfg(baseCfg, r.project), rpc, r);
      log(`  queued approval request${r.jobId ? ` for ${String(r.jobId).slice(0, 8)}` : ''} sent: ${sub ? `${sub.paths.length} file(s)` : 'no changes left'}`);
    } catch (e) {
      if (/is not set up on this computer/.test(e.message)) log(`  dropped queued approval: ${e.message}`);
      else left.push(r);
    }
  }
  saveRetries(left);
}

function reportSubmitted(out, sub) {
  if (!sub) return;
  if (sub.queued) {
    out.push('sys', `\n\x1b[33m● The changes are saved on the computer, but the network dropped while sending the approval request. The bridge resends it automatically as soon as the connection is back; nothing is lost.\x1b[0m\n`);
    return;
  }
  out.push('sys', `\n\x1b[33m● ${sub.paths.length} changed file(s): ${sub.paths.slice(0, 6).join(', ')}${sub.paths.length > 6 ? ', …' : ''}\x1b[0m\n`);
  out.push(
    'sys',
    `\x1b[33m● Changes are ready and ${sub.merged ? 'were added to the pending approval request' : 'an approval request was sent to the admin'}. They will be pushed as soon as the admin approves.\x1b[0m\n`,
  );
}

// The scheduler asked for one combined approval request for a batched project (the team finished the day).
async function processBatches(baseCfg, rpc) {
  let claims;
  try {
    claims = (await rpc('bridge_batch_claim', {})) ?? [];
  } catch {
    return; // migration not applied yet
  }
  for (const c of claims) {
    try {
      const cfg = projectCfg(baseCfg, c.slug);
      const note = String(c.note ?? '').trim();
      const sub = await submitChanges(cfg, rpc, {
        prompt: note,
        message: `Team day: ${note.split('\n')[0] || 'collective work'}`.slice(0, 72),
        reply: note ? `SUMMARY: ${note.split('\n')[0]}\nDETAILS:\n${note}` : null,
      });
      log(`batch ${c.slug}: ${sub ? `${sub.paths.length} file(s) sent for approval` : 'no changes'}`);
      await rpc('bridge_batch_done', { p_project: c.slug });
    } catch (e) {
      log(`batch ${c.slug} failed:`, e.message); // claimed; retried after 10 minutes
    }
  }
}

// Carries out the principal's decisions: approved → commit + push the reviewed files; rejected → restore them.
async function processDecisions(baseCfg, rpc) {
  for (;;) {
    const [req] = (await rpc('bridge_deploy_claim', {})) ?? [];
    if (!req) return;
    const files = (req.changed_files ?? []).map((f) => f.path);
    const finish = (status, logText, sha = null) =>
      rpc('bridge_deploy_finish', { p_id: req.id, p_status: status, p_log: logText, p_commit_sha: sha }).catch((e) => log('deploy finish error:', e.message));
    // the request's project decides the folder (ذروة العلم when the column is missing or "main")
    let cfg;
    try {
      cfg = projectCfg(baseCfg, req.project);
    } catch (e) {
      log(`  deploy ${req.id.slice(0, 8)}: ${e.message}`);
      await finish(req.status === 'rejected' ? 'rejected' : 'failed', `${e.message}; nothing was changed.`);
      continue;
    }
    const unchanged = files.length > 0 && filesHash(cfg, files) === req.diff_hash;

    if (req.status === 'rejected') {
      if (!unchanged) {
        log(`  deploy ${req.id.slice(0, 8)} rejected; files changed since the request, left untouched`);
        await finish('rejected', 'The files changed after the request, so they were left untouched on the computer.');
        continue;
      }
      try {
        git(cfg, ['reset', '-q', 'HEAD', '--', ...files], { allowFail: true });
        const inHead = new Set(git(cfg, ['ls-tree', '-r', '--name-only', '-z', 'HEAD', '--', ...files]).stdout.split('\0').filter(Boolean));
        const restore = files.filter((p) => inHead.has(p));
        const remove = files.filter((p) => !inHead.has(p));
        if (restore.length) git(cfg, ['checkout', 'HEAD', '--', ...restore]);
        if (remove.length) {
          git(cfg, ['clean', '-fdq', '--', ...remove]);
          // and the folders that held only those files
          for (const p of remove) {
            for (let d = dirname(p); d && d !== '.'; d = dirname(d)) {
              try {
                rmdirSync(join(cfg.workdir, d));
              } catch {
                break;
              }
            }
          }
        }
        log(`  deploy ${req.id.slice(0, 8)} rejected; restored ${files.length} file(s)`);
        await finish('rejected', `Reverted on the computer: ${files.join(', ')}`);
      } catch (e) {
        log(`  deploy ${req.id.slice(0, 8)} revert failed: ${e.message}`);
        await finish('rejected', `Revert failed: ${e.message}`);
      }
      continue;
    }

    // approved (claimed as "pushing")
    const steps = [];
    try {
      if (!unchanged) throw new Error('The files changed after the request was made. Send a new request (submit) and review it again.');
      const branch = currentBranch(cfg);
      if (req.branch && branch !== req.branch) throw new Error(`The computer is on branch ${branch}, the request was made on ${req.branch}.`);
      const ahead = git(cfg, ['rev-list', '--count', '@{u}..HEAD'], { allowFail: true });
      if (ahead.code === 0 && Number(ahead.stdout.trim()) > 0)
        throw new Error(`${ahead.stdout.trim()} local commit(s) are not pushed yet; push or remove them on the computer first, so only the approved change is pushed.`);
      const g = (args, opts) => {
        const r = git(cfg, ['-c', `core.hooksPath=${NO_HOOKS}`, ...args], opts);
        steps.push(`$ git ${args[0]}\n${r.output}`.trim());
        return r;
      };
      g(['add', '-A', '--', ...files]);
      const trailers = [`Requested-by: ${req.user_email ?? 'unknown'} via the web terminal`, `Approved-in: /admin?tab=terminal (request ${req.id})`].join('\n');
      g(['commit', '-q', '-m', req.commit_message, '-m', trailers, '--', ...files]);
      const sha = git(cfg, ['rev-parse', 'HEAD']).stdout.trim();
      // a project without a GitHub remote keeps its commits on this computer
      if (!git(cfg, ['remote'], { allowFail: true }).stdout.trim()) {
        log(`  deploy ${req.id.slice(0, 8)} committed ${sha.slice(0, 7)} on ${branch} (no remote)`);
        await finish('deployed', [`Committed ${sha.slice(0, 7)} on ${branch}. This project has no GitHub remote, so it stays on the computer.`, ...steps].join('\n\n'), sha);
        continue;
      }
      // first push of a new branch (a new or empty repository) sets its upstream
      const hasUpstream = git(cfg, ['rev-parse', '--abbrev-ref', '@{u}'], { allowFail: true }).code === 0;
      try {
        g(hasUpstream ? ['push'] : ['push', '-u', 'origin', 'HEAD'], { timeout: 180000 });
      } catch (e) {
        steps.push(e.output ?? e.message);
        git(cfg, ['reset', '-q', '--soft', 'HEAD~1'], { allowFail: true });
        git(cfg, ['reset', '-q', 'HEAD', '--', ...files], { allowFail: true });
        throw new Error('git push failed; the commit was undone and the changes are still on the computer.');
      }
      log(`  deploy ${req.id.slice(0, 8)} pushed ${sha.slice(0, 7)} to ${branch}${cfg.project !== 'main' ? ` (${cfg.project})` : ''}`);
      await finish('deployed', [`Pushed ${sha.slice(0, 7)} to ${branch}.`, ...steps].join('\n\n'), sha);
    } catch (e) {
      log(`  deploy ${req.id.slice(0, 8)} failed: ${e.message}`);
      await finish('failed', [e.message, ...steps].join('\n\n'));
    }
  }
}

// ---------------------------------------------------------------- live preview ("Local View")
// For projects with preview_enabled, run the project's own dev server on this computer and open a
// Cloudflare quick tunnel to it (cloudflared, no account). The https://*.trycloudflare.com link is
// reported with bridge_project_preview and shown in /terminal as a small live window. The dev server
// serves only the project folder; the link is random and changes when the tunnel restarts.
const CLOUDFLARED = [process.env.ZARWA_CLOUDFLARED, join(homedir(), '.zarwa', 'bin', 'cloudflared'),
  '/opt/homebrew/bin/cloudflared', '/usr/local/bin/cloudflared'].find((p) => p && existsSync(p)) ?? null;
const PREVIEW_BASE_PORT = 5300;
const previews = new Map(); // slug -> { port, dev, tunnel, url, status, busy, failures, retryAt, pkgStamp }

const pkgStampOf = (dir) => {
  try {
    const st = statSync(join(dir, 'package.json'));
    const lock = ['package-lock.json', 'bun.lockb', 'pnpm-lock.yaml', 'yarn.lock'].map((f) => join(dir, f)).find((f) => existsSync(f));
    return `${st.mtimeMs}:${lock ? statSync(lock).mtimeMs : 0}`;
  } catch { return null; }
};

function stopPreview(slug) {
  const p = previews.get(slug);
  if (!p) return;
  for (const child of [p.tunnel, p.dev]) {
    try { if (child && child.exitCode === null) process.kill(-child.pid, 'SIGTERM'); } catch { try { child?.kill('SIGTERM'); } catch {} }
  }
  previews.delete(slug);
}
const stopAllPreviews = () => { for (const slug of [...previews.keys()]) stopPreview(slug); };
process.on('exit', stopAllPreviews);
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { stopAllPreviews(); process.exit(0); });

async function reportPreview(rpc, slug, url, status) {
  const p = previews.get(slug);
  if (p && p.reported === `${url}|${status}`) return;
  if (p) p.reported = `${url}|${status}`;
  try { await rpc('bridge_project_preview', { p_slug: slug, p_url: url, p_status: status }); } catch (e) { log(`preview ${slug}: report failed: ${e.message}`); }
}

const waitForPort = (port, ms) => new Promise((resolve) => {
  const until = Date.now() + ms;
  const tryOnce = () => fetch(`http://127.0.0.1:${port}/`).then(() => resolve(true)).catch(() => {
    if (Date.now() > until) resolve(false); else setTimeout(tryOnce, 1000);
  });
  tryOnce();
});

async function ensurePreview(cfg, rpc, slug, index) {
  const dir = cfg.projects?.[slug]?.dir;
  if (!dir || !existsSync(dir)) return;
  let p = previews.get(slug);
  if (!p) { p = { port: PREVIEW_BASE_PORT + index, failures: 0, retryAt: 0 }; previews.set(slug, p); }
  if (p.busy || Date.now() < p.retryAt) return;
  const running = p.dev && p.dev.exitCode === null && p.tunnel && p.tunnel.exitCode === null && p.url;
  const stamp = pkgStampOf(dir);
  if (running && stamp === p.pkgStamp) return;
  if (!CLOUDFLARED) return reportPreview(rpc, slug, null, 'cloudflared غير مثبّت على جهاز الجسر');

  let pkg = null;
  try { pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')); } catch {}
  const dev = pkg?.scripts?.dev;
  if (!dev) return reportPreview(rpc, slug, null, 'بانتظار أول نسخة من المشروع (package.json وأمر dev)');

  p.busy = true;
  try {
    // restart from scratch when packages changed (or something died)
    for (const child of [p.tunnel, p.dev]) { try { if (child && child.exitCode === null) process.kill(-child.pid, 'SIGTERM'); } catch {} }
    p.url = null;
    if (!existsSync(join(dir, 'node_modules')) || stamp !== p.pkgStamp) {
      await reportPreview(rpc, slug, null, 'يثبّت المكتبات (npm install)…');
      log(`preview ${slug}: npm install`);
      const r = spawnSync('npm', ['install', '--no-audit', '--no-fund'], { cwd: dir, encoding: 'utf8', timeout: 10 * 60 * 1000, env: { ...process.env, CI: '1' } });
      if (r.status !== 0) throw new Error(`npm install failed: ${(r.stderr || r.stdout || '').trim().split('\n').slice(-3).join(' ')}`);
    }
    p.pkgStamp = pkgStampOf(dir);

    // start the dev server on a fixed local port (vite / next / anything that honours PORT)
    const port = p.port;
    const args = /\bvite\b/.test(dev) ? ['run', 'dev', '--', '--port', String(port), '--strictPort', '--host', '127.0.0.1']
      : /\bnext\b/.test(dev) ? ['run', 'dev', '--', '-p', String(port), '-H', '127.0.0.1']
      : ['run', 'dev'];
    await reportPreview(rpc, slug, null, 'يشغّل المشروع…');
    log(`preview ${slug}: npm ${args.join(' ')}`);
    p.dev = spawn('npm', args, {
      cwd: dir, detached: true, stdio: 'ignore',
      env: { ...process.env, PORT: String(port), BROWSER: 'none', __VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS: '.trycloudflare.com' },
    });
    p.dev.on('exit', (code) => { log(`preview ${slug}: dev server stopped (${code})`); p.url = null; });
    if (!(await waitForPort(port, 90_000))) throw new Error('the dev server did not start within 90 s');

    // the tunnel: its log prints the public https link once it is up
    // --http-host-header: the dev server sees "localhost" (Vite and others refuse unknown hosts such as the tunnel's)
    p.tunnel = spawn(CLOUDFLARED, ['tunnel', '--no-autoupdate', '--http-host-header', 'localhost', '--url', `http://127.0.0.1:${port}`],
      { detached: true, stdio: ['ignore', 'pipe', 'pipe'] });
    const url = await new Promise((resolve) => {
      const t = setTimeout(() => resolve(null), 60_000);
      const scan = (buf) => {
        const m = /https:\/\/[a-z0-9-]+\.trycloudflare\.com/.exec(String(buf));
        if (m) { clearTimeout(t); resolve(m[0]); }
      };
      p.tunnel.stdout.on('data', scan);
      p.tunnel.stderr.on('data', scan);
      p.tunnel.on('exit', () => { clearTimeout(t); resolve(null); });
    });
    p.tunnel.on('exit', (code) => { log(`preview ${slug}: tunnel closed (${code})`); p.url = null; });
    if (!url) throw new Error('cloudflared did not give a link within 60 s');
    // a fresh quick-tunnel link needs a few seconds before it answers; only report it once it does
    let reachable = false;
    for (let i = 0; i < 30 && !reachable; i++) {
      await new Promise((r) => setTimeout(r, 2000));
      try { const st = (await fetch(url, { signal: AbortSignal.timeout(10_000) })).status; reachable = st >= 200 && st < 400; } catch {}
    }
    if (!reachable) throw new Error('the preview link did not answer correctly within 60 s');
    p.url = url;
    p.failures = 0;
    log(`preview ${slug}: ${url}`);
    await reportPreview(rpc, slug, url, 'يعمل');
  } catch (e) {
    p.failures += 1;
    p.retryAt = Date.now() + Math.min(5 * 60_000, 15_000 * 2 ** (p.failures - 1));
    log(`preview ${slug}: ${e.message}`);
    await reportPreview(rpc, slug, null, `متوقف: ${String(e.message).slice(0, 300)}`);
  } finally {
    p.busy = false;
  }
}

/** Starts/stops previews to match what the platform asks for. Never blocks the job loop. */
async function syncPreviews(cfg, rpc) {
  let wanted;
  try { wanted = (await rpc('bridge_preview_projects', {})) ?? []; } catch { return; } // feature not deployed yet
  const slugs = wanted.map((w) => w.slug).filter((s) => PROJECT_SLUG.test(s) && cfg.projects?.[s]);
  for (const slug of [...previews.keys()]) if (!slugs.includes(slug)) stopPreview(slug);
  slugs.forEach((slug, i) => { ensurePreview(cfg, rpc, slug, i).catch((e) => log(`preview ${slug}: ${e.message}`)); });
}

// Creates or clones the projects the principal added in /admin?tab=terminal and writes their links.
async function setupProjects(cfg, rpc) {
  for (;;) {
    const [p] = (await rpc('bridge_project_claim', {})) ?? [];
    if (!p) return;
    const done = (status, detail, path = null) =>
      rpc('bridge_project_finish', { p_id: p.id, p_status: status, p_detail: detail, p_path: path }).catch((e) => log('project finish error:', e.message));
    try {
      if (!PROJECT_SLUG.test(p.slug)) throw new Error('invalid project name');
      if (p.repo_url && !GITHUB_URL.test(p.repo_url)) throw new Error('only https://github.com/<owner>/<repo> links are accepted');
      const root = projectsRoot(cfg);
      const dir = join(root, p.slug);
      const known = cfg.projects?.[p.slug]?.dir === dir && existsSync(dir);
      const steps = [];
      const pc = { ...cfg, workdir: dir, project: p.slug };
      const g = (args, opts) => {
        const r = git(pc, ['-c', `core.hooksPath=${NO_HOOKS}`, ...args], opts);
        if (r.output) steps.push(r.output);
        return r;
      };
      if (!known) {
        if (existsSync(dir)) throw new Error(`${dir} already exists and is not a project of this bridge; rename or move it first`);
        mkdirSync(root, { recursive: true });
        if (p.source === 'github') {
          log(`project ${p.slug}: cloning ${p.repo_url}`);
          const r = spawnSync(REAL_GIT, ['clone', '--quiet', p.repo_url.replace(/\.git$/, '') + '.git', dir], {
            encoding: 'utf8', timeout: 15 * 60 * 1000, env: { ...process.env, GIT_TERMINAL_PROMPT: '0' },
          });
          if (r.status !== 0) {
            throw new Error(`git clone failed: ${`${r.stderr ?? ''}${r.stdout ?? ''}`.trim() || r.error?.message || 'unknown error'}. For a private repository, sign in to GitHub on this computer once (git push in Terminal.app asks for it).`);
          }
          steps.push(`Cloned ${p.repo_url}`);
        } else {
          log(`project ${p.slug}: creating ${dir}`);
          mkdirSync(dir);
          g(['init', '-q', '-b', 'main']);
          if (p.repo_url) g(['remote', 'add', 'origin', p.repo_url.replace(/\.git$/, '') + '.git']);
          steps.push(`Created ${dir}`);
        }
        // an empty repository (new, or an empty GitHub one) gets a first commit, so approvals work on it
        if (git(pc, ['rev-parse', '--verify', '-q', 'HEAD'], { allowFail: true }).code !== 0) {
          git(pc, ['symbolic-ref', 'HEAD', 'refs/heads/main'], { allowFail: true });
          writeFileSync(join(dir, 'README.md'), `# ${p.name}\n\n${p.description ? p.description + '\n' : ''}`);
          writeFileSync(join(dir, '.gitignore'), 'node_modules/\ndist/\n.env\n.env.*\n!.env.example\n.DS_Store\n');
          g(['add', 'README.md', '.gitignore']);
          g(['-c', 'user.name=Zarwa bridge', '-c', 'user.email=bridge@zarwa.local', 'commit', '-q', '-m', 'Initial commit']);
          steps.push('First commit created (README.md, .gitignore); it is pushed with the first approved change.');
        }
      }
      // the linked database: public values only, in .env.local (never committed: excluded locally)
      const envFile = join(dir, '.env.local');
      const MARK = '# zarwa-bridge: linked database';
      const kept = existsSync(envFile)
        ? readFileSync(envFile, 'utf8').split(MARK)[0].replace(/\s+$/, '')
        : '';
      if (p.db_url && p.db_public_key) {
        const block = [MARK, `VITE_SUPABASE_URL=${p.db_url}`, `VITE_SUPABASE_PUBLISHABLE_KEY=${p.db_public_key}`, `SUPABASE_URL=${p.db_url}`, ''].join('\n');
        writeFileSync(envFile, (kept ? kept + '\n\n' : '') + block, { mode: 0o600 });
        const exclude = join(dir, '.git', 'info', 'exclude');
        if (existsSync(join(dir, '.git')) && !(existsSync(exclude) && readFileSync(exclude, 'utf8').includes('.env.local'))) {
          mkdirSync(dirname(exclude), { recursive: true });
          writeFileSync(exclude, (existsSync(exclude) ? readFileSync(exclude, 'utf8') : '') + '\n.env.local\n');
        }
        steps.push(`Database linked in .env.local (${p.db_url}). Secret keys: add them to ${envFile} on this computer yourself.`);
      } else if (existsSync(envFile) && readFileSync(envFile, 'utf8').includes(MARK)) {
        writeFileSync(envFile, kept ? kept + '\n' : '');
        steps.push('Database link removed from .env.local');
      }
      installRepoGuard(pc);
      cfg.projects = { ...(cfg.projects ?? {}), [p.slug]: { dir, name: p.name } };
      saveConfig(cfg);
      log(`project ${p.slug}: ready (${dir})`);
      await done('ready', steps.join('\n').slice(0, 4000) || 'Ready', dir);
    } catch (e) {
      log(`project ${p.slug}: ${e.message}`);
      await done('error', e.message);
    }
  }
}

async function runShell(cfg, job, out) {
  const env = guardEnv({ FORCE_COLOR: '1', CLICOLOR_FORCE: '1', TERM: 'xterm-256color' });
  // the login profile (macOS path_helper) reorders PATH: put the gate's shims first again
  const r = await runProcess(cfg.shell.bin, ['-lc', `PATH=${JSON.stringify(join(GUARD, 'bin'))}:"$PATH"; export PATH\n${job.input}`], {
    cwd: cfg.workdir,
    env,
    minutes: job.is_principal ? cfg.maxMinutes.principal : cfg.maxMinutes.others,
    out,
  });
  return r;
}

async function runClaude(cfg, job, out) {
  if (!cfg.claude.bin) return { code: -1, error: 'Claude Code is not installed on this computer' };
  const mode = job.is_principal ? cfg.claude.permissionMode : cfg.claude.othersPermissionMode;
  const args = ['-p', job.input, '--output-format', 'stream-json', '--verbose', '--permission-mode', mode, '--append-system-prompt', `${GATE_NOTE}\n\n${REPORT_NOTE}`];
  const deny = [
    ...BLOCKED_GIT.filter((c) => c !== 'config').map((c) => `Bash(git ${c}:*)`),
    ...BLOCKED_TOOLS.map((t) => `Bash(${t}:*)`),
    'Edit(.git/**)',
  ];
  // others: files only, no commands, and no project settings/hooks that could widen that
  if (!job.is_principal) deny.push('Bash', 'Edit(.claude/**)', 'Edit(.vscode/**)');
  args.push('--disallowedTools', ...deny);
  if (!job.is_principal) args.push('--setting-sources', 'user');
  const model = job.model ?? cfg.claude.model;
  if (model && model !== 'default') args.push('--model', model);
  if (job.resume_session) args.push('--resume', job.resume_session);
  const meta = {};
  out.push('sys', `\x1b[2mClaude Code · ${CLAUDE_MODELS.find((m) => m.id === model)?.label ?? model ?? 'default model'} · ${mode}${job.resume_session ? ' · continuing' : ''}\x1b[0m\n`);
  const r = await runProcess(cfg.claude.bin, args, {
    cwd: cfg.workdir,
    env: guardEnv(),
    minutes: job.is_principal ? cfg.maxMinutes.principal : cfg.maxMinutes.others,
    out,
    onStdoutLine: (line) => {
      let m;
      try {
        m = JSON.parse(line);
      } catch {
        return out.push('out', line + '\n');
      }
      if (m.session_id) meta.session = m.session_id;
      if (m.type === 'rate_limit_event') {
        const w = m.rate_limit_info?.unifiedWindows ?? {};
        const windows = {};
        for (const [k, v] of Object.entries(w)) if (typeof v?.utilization === 'number') windows[k] = { used: v.utilization, resets: String(v.resetsAt ?? '') };
        if (Object.keys(windows).length) meta.limitsAfter = { at: Date.now(), windows };
      }
      if (m.type === 'assistant') {
        for (const b of m.message?.content ?? []) {
          if (b.type === 'text' && b.text) out.push('out', b.text.replace(/\n*$/, '\n'));
          else if (b.type === 'tool_use') out.push('sys', `\x1b[36m⚙ ${summarizeTool(b.name, b.input)}\x1b[0m\n`);
        }
      } else if (m.type === 'user') {
        for (const b of m.message?.content ?? []) {
          if (b.type === 'tool_result' && b.is_error) {
            const t = Array.isArray(b.content) ? b.content.map((x) => x.text ?? '').join(' ') : String(b.content ?? '');
            out.push('err', `✗ ${t.slice(0, 400)}\n`);
          }
        }
      } else if (m.type === 'result') {
        meta.cost = m.total_cost_usd ?? null;
        const u = m.usage ?? {};
        // every token the model read (cached or not) plus what it wrote
        meta.tokensIn = (u.input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0) + (u.cache_read_input_tokens ?? 0);
        meta.tokensOut = u.output_tokens ?? 0;
        if (typeof m.result === 'string') meta.reply = m.result;
        meta.isError = !!m.is_error;
        if (m.is_error && m.result) out.push('err', `${m.result}\n`);
      }
    },
  });
  return { ...r, ...meta, code: meta.isError ? 1 : r.code };
}


// ---------------------------------------------------------------- Antigravity
// The Antigravity desktop app (/Applications/Antigravity.app) has no CLI. Its agent runs in a local
// language server that the app's own window talks to over Connect/JSON on 127.0.0.1 with a CSRF
// token passed on its command line; the bridge uses that same local API to start a conversation in
// workdir, send the task with the user's default model, and stream the steps back. This interface
// is undocumented, so an Antigravity update may change it; `antigravity.app: "ide"` in the config
// falls back to the Antigravity IDE CLI (task delivered, reply stays in the app).
// The agent there runs any command and writes anywhere (tool limits are ignored), so it is for the
// for granted users only while antigravity.allowOthers is true (set it false for principal only).
const AG_APP = '/Applications/Antigravity.app';
const AG_API = 'exa.language_server_pb.LanguageServerService';
const AG_NOTE = GATE_NOTE.replace('Just edit the files; when you finish, your changes are sent automatically', 'Just edit the files; when you finish, your changes are sent');
let agConn = null;

function findAgServer() {
  const ps = execFileSync('/bin/ps', ['-axo', 'pid=,args='], { encoding: 'utf8' });
  const line = ps.split('\n').find((l) => l.includes(`${AG_APP}/Contents/Resources/bin/language_server`));
  if (!line) return null;
  const pid = line.trim().split(/\s+/)[0];

  // Antigravity 2.35+ no longer passes --csrf_token on the command line (it reads it from stdin);
  // it writes the running server's port(s) and token to ~/.gemini/antigravity/daemon/hub_<port>.json
  // instead, one file per server it has started. Match by pid since old files are left behind.
  try {
    const daemonDir = join(homedir(), '.gemini', 'antigravity', 'daemon');
    for (const f of readdirSync(daemonDir)) {
      if (!f.startsWith('hub_') || !f.endsWith('.json')) continue;
      let info;
      try {
        info = JSON.parse(readFileSync(join(daemonDir, f), 'utf8'));
      } catch {
        continue;
      }
      if (String(info.pid) === pid && info.csrfToken) {
        const ports = [info.httpPort, info.httpsPort].filter(Boolean).map(String);
        if (ports.length) return { token: info.csrfToken, ports };
      }
    }
  } catch {}

  // Older Antigravity: token is on the command line, ports found via lsof.
  const token = line.match(/--csrf_token[=\s]+(\S+)/)?.[1];
  if (!token) return null;
  let ports = [];
  try {
    ports = execFileSync('/usr/sbin/lsof', ['-a', '-p', pid, '-iTCP', '-sTCP:LISTEN', '-nP', '-Fn'], { encoding: 'utf8' })
      .split('\n')
      .filter((l) => l.startsWith('n127.0.0.1:'))
      .map((l) => l.split(':').pop());
  } catch {}
  return token ? { token, ports } : null;
}

async function agCall(method, body, conn = agConn, timeout = 30000) {
  const res = await fetch(`${conn.base}/${AG_API}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-codeium-csrf-token': conn.token },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(timeout),
  });
  const text = await res.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    data = { message: text.slice(0, 200) };
  }
  if (!res.ok) throw new Error(`Antigravity ${method}: ${data.message ?? res.status}`);
  return data;
}

// Finds (or starts) the running app's local server.
async function agConnect(out) {
  if (agConn) {
    try {
      await agCall('GetUserStatus', {}, agConn, 5000);
      return agConn;
    } catch {
      agConn = null;
    }
  }
  for (let attempt = 0; attempt < 2; attempt++) {
    const found = findAgServer();
    for (const port of found?.ports ?? []) {
      const conn = { base: `http://127.0.0.1:${port}`, token: found.token };
      try {
        await agCall('GetUserStatus', {}, conn, 3000);
        return (agConn = conn);
      } catch {}
    }
    if (attempt === 0) {
      out?.push('sys', '\x1b[2mStarting Antigravity…\x1b[0m\n');
      spawnSync('/usr/bin/open', ['-g', '-a', AG_APP]);
      for (let i = 0; i < 30 && !findAgServer()?.ports?.length; i++) await sleep(1000);
      await sleep(3000);
    }
  }
  throw new Error('Antigravity is not running or not reachable. Open the Antigravity app on the computer and sign in.');
}

// Models Claude Code accepts on this account (aliases follow the newest version of each)
const CLAUDE_MODELS = [
  { id: 'opus', label: 'Claude Opus (latest)' },
  { id: 'sonnet', label: 'Claude Sonnet (latest)' },
  { id: 'haiku', label: 'Claude Haiku (latest)' },
  { id: 'fable', label: 'Claude Fable (needs usage credits)' },
];

async function agModelList() {
  const data = await agCall('GetCascadeModelConfigData', {});
  return {
    data,
    list: (data.clientModelConfigs ?? []).filter((c) => c.modelOrAlias?.model && !c.disabled).map((c) => ({ id: c.modelOrAlias.model, label: c.label })),
  };
}

function extractAgQuotas(data) {
  const out = {};
  for (const c of data?.clientModelConfigs ?? []) {
    const q = c.quotaInfo;
    const id = c.modelOrAlias?.model;
    if (!id || !q || q.remainingFraction == null) continue;
    out[id] = { label: c.label ?? id, used: Math.max(0, Math.min(1, 1 - Number(q.remainingFraction))), resets: String(q.resetTime ?? '') };
  }
  return out;
}

// Remaining share of each model's quota in the Antigravity plan (quotaInfo on the model configs)
async function agQuotas() {
  return extractAgQuotas(await agCall('GetCascadeModelConfigData', {}));
}

async function agModel(cfg, override) {
  const data = await agCall('GetCascadeModelConfigData', {});
  const list = data.clientModelConfigs ?? [];
  const want = override ?? cfg.antigravity?.model;
  const pick = (want && list.find((c) => c.label === want || c.modelOrAlias?.model === want)) || null;
  const id = pick?.modelOrAlias?.model ?? data.defaultOverrideModelConfig?.modelOrAlias?.model ?? list[0]?.modelOrAlias?.model;
  if (!id) throw new Error('Antigravity: no model available for this account');
  return { id, label: list.find((c) => c.modelOrAlias?.model === id)?.label ?? id, quotas: extractAgQuotas(data) };
}

const IMAGE_EXT = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif' };
const agText = (s) =>
  String(s ?? '')
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, (_, alt) => `[image${alt ? `: ${alt}` : ''}]`)
    .replace(/\]\((?:file|conversation):\/\/[^)]+\)/g, ']')
    .replace(/\n*$/, '\n');
// image files an answer points at (markdown images and file:// links)
const imagesIn = (text) =>
  [...String(text ?? '').matchAll(/!\[[^\]]*\]\(([^)\s]+)\)|\]\((file:\/\/[^)\s]+)\)/g)]
    .map((m) => decodeURIComponent((m[1] ?? m[2]).replace(/^file:\/\//, '')))
    .filter((p) => p.startsWith('/') && IMAGE_EXT[extname(p).toLowerCase()]);

// Uploads an image the agent made (only from the project or Antigravity's own folders) so the
// terminal page can show it; the OSC 1337 marker tells the page where it is.
async function uploadImage(cfg, api, jobId, file, out) {
  const type = IMAGE_EXT[extname(file).toLowerCase()];
  let real;
  try {
    real = realpathSync(file);
  } catch {
    return;
  }
  const roots = [realpathSync(cfg.workdir), join(homedir(), '.gemini', 'antigravity')];
  if (!type || !roots.some((r) => real.startsWith(r + '/')) || statSync(real).size > 10 * 1024 * 1024) return;
  try {
    const res = await resilientFetch(`${cfg.supabaseUrl}/functions/v1/web-terminal-exec`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${cfg.anonKey}`, apikey: cfg.anonKey },
      body: JSON.stringify({ action: 'bridge-upload', device_id: cfg.deviceId, auth_key: api.authKey, job_id: jobId, name: basename(real), content_type: type }),
    });
    const d = await res.json();
    if (!d.ok) throw new Error(d.error ?? `HTTP ${res.status}`);
    const token = new URL(d.signed_url).searchParams.get('token');
    const { error } = await api.client.storage.from('terminal-media').uploadToSignedUrl(d.path, token, readFileSync(real), { contentType: type });
    if (error) throw error;
    out.push('sys', `\x1b]1337;ZarwaImage=${d.path}\x07\x1b[35m▣ image: ${basename(real)} (shown below the terminal)\x1b[0m\n`);
  } catch (e) {
    out.push('err', `Could not upload ${basename(real)}: ${e.message}\n`);
  }
}
// `git branch` that only lists (-a, --list, --show-current…) reads and is allowed; anything else stays blocked.
const READONLY_GIT_BRANCH =
  /(^|[;&|(\s])git\s+branch(?:\s+(?:-a|-r|-l|-v|-vv|--all|--remotes|--list|--show-current|--verbose|--no-color))*\s*(?=$|[;&|)])/g;
const isBlockedCommand = (cmd) => BLOCKED_COMMAND.test(cmd.replace(READONLY_GIT_BRANCH, '$1'));
const BLOCKED_COMMAND = new RegExp(`(^|[;&|(\\s])(git\\s+(${BLOCKED_GIT.filter((c) => c !== 'config').join('|')})\\b|(${BLOCKED_TOOLS.join('|')})\\s)`);

// Prints one finished step; returns true for a step that ends the agent's turn.
function showAgStep(step, out) {
  const t = step.type ?? '';
  if (t.endsWith('PLANNER_RESPONSE')) {
    const r = step.plannerResponse ?? {};
    const text = r.modifiedResponse ?? r.response;
    if (text) out.push('out', agText(text));
    return !(r.toolCalls?.length);
  }
  if (t.endsWith('ASK_QUESTION')) return false; // asked and answered through askInTerminal
  if (t.endsWith('CODE_ACTION')) {
    const spec = step.codeAction?.actionSpec ?? {};
    const [kind, v] = Object.entries(spec)[0] ?? [];
    const uri = v?.path?.absoluteUri ?? v?.absoluteUri ?? v?.targetFile?.absoluteUri ?? '';
    const tool = step.metadata?.toolCall;
    let target = uri ? decodeURIComponent(uri.replace('file://', '')) : '';
    if (!target && tool?.argumentsJson) {
      try {
        const a = JSON.parse(tool.argumentsJson);
        target = a.TargetFile ?? a.Path ?? a.AbsolutePath ?? '';
      } catch {}
    }
    out.push('sys', `\x1b[36m⚙ ${tool?.name ?? kind ?? 'edit'}${target ? `: ${target}` : ''}\x1b[0m\n`);
  } else if (t.endsWith('RUN_COMMAND')) {
    const c = step.runCommand ?? {};
    out.push('sys', `\x1b[36m⚙ $ ${String(c.commandLine ?? c.proposedCommandLine ?? '').slice(0, 300)}${c.exitCode ? ` (exit ${c.exitCode})` : ''}\x1b[0m\n`);
  } else if (t.endsWith('ERROR_MESSAGE')) {
    const e = step.errorMessage?.error ?? {};
    out.push('err', `${e.userErrorMessage ?? 'Error'}${e.shortError ? `: ${e.shortError}` : ''}\n`);
    return true;
  } else if (t.endsWith('USER_INPUT') || t.endsWith('CHECKPOINT') || t.endsWith('EPHEMERAL_MESSAGE')) {
    // nothing to show
  } else if (step.metadata?.toolCall?.name) {
    out.push('sys', `\x1b[36m⚙ ${step.metadata.toolCall.name}\x1b[0m\n`);
  }
  return false;
}

function agVersion(cfg) {
  try {
    if (cfg.antigravity?.app === 'ide')
      return cfg.antigravity?.bin ? 'Antigravity IDE ' + execFileSync(cfg.antigravity.bin, ['--version'], { encoding: 'utf8' }).split('\n')[0].trim() : null;
    if (!existsSync(AG_APP)) return null;
    return 'Antigravity ' + execFileSync('/usr/bin/defaults', ['read', `${AG_APP}/Contents/Info`, 'CFBundleShortVersionString'], { encoding: 'utf8' }).trim();
  } catch {
    return 'installed';
  }
}

// The agent asked a question (ask_question): show it in /terminal (OSC 1337 ZarwaAsk carries it for the
// page to render in Arabic with buttons), wait for the job owner's answer (bridge_job_reply) or for an
// answer given inside the app, then hand the answer to the agent.
async function askInTerminal({ api, job, out, cascadeId, stepIndex, questions, stopped }) {
  const { rpc } = api;
  const stillWaiting = async () => {
    const [st] = (await agCall('GetCascadeTrajectorySteps', { cascadeId, stepOffset: stepIndex }).catch(() => ({ steps: [] }))).steps ?? [];
    return st?.status === 'CORTEX_STEP_STATUS_WAITING';
  };
  const responses = [];
  await rpc('bridge_job_input', { p_job_id: job.id, p_mode: 'await' });
  try {
    for (const [i, q] of questions.entries()) {
      const options = (q.options ?? []).map((o) => ({ id: String(o.id), text: String(o.text ?? '') }));
      const multi = !!(q.isMultiSelect ?? q.is_multi_select);
      const card = Buffer.from(JSON.stringify({ question: q.question, options: options.map((o) => o.text), multi, n: i + 1, of: questions.length })).toString('base64url');
      out.push('out', `\n\x1b[1;33m?\x1b[0m ${questions.length > 1 ? `(${i + 1}/${questions.length}) ` : ''}${q.question}\n`);
      options.forEach((o, k) => out.push('out', `  \x1b[36m${k + 1})\x1b[0m ${o.text}\n`));
      out.push('sys', `\x1b[2mAnswer with ${multi ? 'numbers (e.g. 1,3)' : 'a number'} or your own words; "skip" skips.\x1b[0m\n\x1b]1337;ZarwaAsk=${card}\x07`);
      let text = null;
      for (let tick = 0; text === null; tick++) {
        if (stopped()) return 'stopped';
        if (tick % 3 === 2 && !(await stillWaiting())) {
          out.push('sys', '\x1b]1337;ZarwaAskDone\x07\x1b[2m(answered in the Antigravity app)\x1b[0m\n');
          return 'app';
        }
        text = await rpc('bridge_job_input', { p_job_id: job.id, p_mode: 'take' }).catch(() => null);
        if (text === null) await sleep(1000);
      }
      const t = text.trim();
      const nums = t.split(/[\s,،]+/).filter(Boolean).map(Number);
      let entry;
      if (/^(skip|تخطي|تخطى)$/i.test(t)) entry = { question: q.question, options, skipped: true };
      else if (options.length && nums.length && nums.every((n) => Number.isInteger(n) && n >= 1 && n <= options.length) && (multi || nums.length === 1))
        entry = { question: q.question, options, isMultiSelect: multi, selectedOptionIds: nums.map((n) => options[n - 1].id) };
      else entry = { question: q.question, options, isMultiSelect: multi, writeInResponse: t };
      responses.push(entry);
      const shown = entry.skipped ? 'skipped' : entry.selectedOptionIds ? nums.map((n) => options[n - 1].text).join(', ') : t;
      out.push('sys', `\x1b]1337;ZarwaAskDone\x07\x1b[2m→ ${shown}\x1b[0m\n`);
    }
  } finally {
    await rpc('bridge_job_input', { p_job_id: job.id, p_mode: 'done' }).catch(() => {});
  }
  const all = await agCall('GetAllCascadeTrajectories', { excludeSubtrajectories: true });
  const trajectoryId = all?.trajectorySummaries?.[cascadeId]?.trajectoryId;
  await agCall('HandleCascadeUserInteraction', { cascadeId, interaction: { trajectoryId, stepIndex, askQuestion: { responses } } });
  return 'answered';
}

async function runAntigravity(cfg, job, out, api) {
  const ag = cfg.antigravity ?? {};
  if (ag.app === 'ide') return runAntigravityIde(cfg, job, out);
  if (!job.is_principal && !ag.allowOthers)
    return { code: -1, error: 'Antigravity on this computer is for the principal only: its agent runs commands without limits.' };
  if (!existsSync(AG_APP)) return { code: -1, error: 'Antigravity is not installed on this computer' };
  await agConnect(out);
  const model = await agModel(cfg, job.model);
  out.push('sys', `\x1b[2mAntigravity · ${model.label}${job.resume_session ? ' · continuing' : ''}\x1b[0m\n`);

  let cascadeId = job.resume_session;
  let offset = 0;
  if (cascadeId) {
    try {
      offset = ((await agCall('GetCascadeTrajectorySteps', { cascadeId, stepOffset: 0 })).steps ?? []).length;
    } catch {
      cascadeId = null;
    }
  }
  if (!cascadeId) {
    cascadeId = (await agCall('StartCascade', { source: 'CORTEX_TRAJECTORY_SOURCE_JETBOX', workspaceUris: [pathToFileURL(cfg.workdir).href] })).cascadeId;
    offset = 0;
  }
  const quotaOf = async () => {
    try {
      const q = (await agQuotas())[model.id];
      return q ? { at: Date.now(), windows: { quota: { used: q.used, resets: q.resets } } } : null;
    } catch {
      return null;
    }
  };
  const q0 = model.quotas?.[model.id];
  const limitsBefore = q0 ? { at: Date.now(), windows: { quota: { used: q0.used, resets: q0.resets } } } : null;
  await agCall('SendUserCascadeMessage', {
    cascadeId,
    items: [{ text: `${job.input}\n\n(${AG_NOTE})\n\n${REPORT_NOTE}` }],
    cascadeConfig: { plannerConfig: { conversational: {}, planModel: model.id, requestedModel: { model: model.id } } },
  });

  let stop = null;
  out.onCancel = () => (stop = 'cancelled');
  const deadline = Date.now() + (job.is_principal ? cfg.maxMinutes.principal : cfg.maxMinutes.others) * 60000;
  const finished = new Set(['CORTEX_STEP_STATUS_DONE', 'CORTEX_STEP_STATUS_ERROR', 'CORTEX_STEP_STATUS_CANCELED', 'CORTEX_STEP_STATUS_INTERRUPTED']);
  let next = offset; // first step not printed yet
  let turnOver = false;
  let waitingShown = false;
  const children = new Map(); // subagent conversation id → role, until it reports back
  let childNoticeShown = false;
  const images = new Set();
  const uploaded = new Set();
  const asked = new Set(); // step indexes whose question was already put to the user
  // tokens: the model usage the language server records on each step (no usage → estimated from text)
  const usage = { in: 0, out: 0, seen: false, chars: job.input.length, reply: '' };
  const done = async (r) => ({
    ...r,
    limitsBefore,
    limitsAfter: await quotaOf(),
    model: model.id,
    session: cascadeId,
    reply: usage.reply,
    tokensIn: usage.seen ? usage.in : Math.ceil(usage.chars / 4),
    tokensOut: usage.seen ? usage.out : Math.ceil(usage.reply.length / 4),
    tokensEstimated: !usage.seen,
  });
  for (;;) {
    if (!stop && Date.now() > deadline) stop = 'timeout';
    if (stop) {
      await agCall('CancelCascadeInvocation', { cascadeId }).catch(() => {});
      return await done({ code: 1, killed: stop });
    }
    await sleep(1200);
    let steps;
    try {
      steps = (await agCall('GetCascadeTrajectorySteps', { cascadeId, stepOffset: next })).steps ?? [];
    } catch (e) {
      out.push('err', `${e.message}\n`);
      await agConnect(out).catch(() => {});
      continue;
    }
    for (const step of steps) {
      const cmd = step.runCommand?.proposedCommandLine ?? step.runCommand?.commandLine ?? '';
      if (cmd && isBlockedCommand(cmd)) {
        out.push('err', `Blocked: "${cmd.slice(0, 120)}" (no commit, push or deploy from the web terminal). The agent was stopped.\n`);
        stop = 'cancelled';
        break;
      }
      if (!finished.has(step.status)) {
        if (step.status === 'CORTEX_STEP_STATUS_WAITING' && step.askQuestion?.questions?.length && !asked.has(next)) {
          asked.add(next);
          try {
            await askInTerminal({ api, job, out, cascadeId, stepIndex: next, questions: step.askQuestion.questions, stopped: () => stop || Date.now() > deadline });
          } catch (e) {
            out.push('err', `Could not pass the answer to Antigravity (${e.message}); answer it inside the app.\n`);
          }
        } else if (step.status === 'CORTEX_STEP_STATUS_WAITING' && !step.askQuestion && !waitingShown) {
          out.push('sys', '\x1b[33mThe agent is waiting for a confirmation inside the Antigravity app.\x1b[0m\n');
          waitingShown = true;
        }
        break;
      }
      turnOver = showAgStep(step, out);
      const mu = step.metadata?.modelUsage;
      if (mu) {
        usage.seen = true;
        usage.in += Number(mu.inputTokens ?? 0) || 0;
        usage.out += (Number(mu.outputTokens ?? 0) || 0) + (Number(mu.thinkingOutputTokens ?? 0) || 0);
      }
      const said = step.plannerResponse?.modifiedResponse ?? step.plannerResponse?.response;
      if (said) {
        usage.reply = said;
        usage.chars += said.length;
      }
      const sub = step.invokeSubagent;
      if (sub) sub.results?.forEach((r, i) => r.conversationId && children.set(r.conversationId, sub.subagents?.[i]?.role ?? 'subagent'));
      // a follow-up message to a subagent (send_message) means waiting for its answer again
      const to = step.generic?.args?.Recipient;
      if (to && /^[0-9a-f-]{36}$/.test(to)) children.set(to, step.generic?.result?.payload?.recipientName ?? 'subagent');
      const sys = step.systemMessage?.message ?? '';
      for (const id of [...children.keys()])
        if (sys.includes(`sender=${id}`)) {
          out.push('sys', `\x1b[2m✓ ${children.get(id)} finished\x1b[0m\n`);
          children.delete(id);
        }
      for (const f of imagesIn(step.plannerResponse?.modifiedResponse ?? step.plannerResponse?.response)) images.add(f);
      next++;
    }
    for (const f of images) {
      if (uploaded.has(f)) continue;
      uploaded.add(f);
      await uploadImage(cfg, api, job.id, f, out);
    }
    if (stop) continue;
    if (turnOver) {
      const all = await agCall('GetAllCascadeTrajectories', { excludeSubtrajectories: true }).catch(() => null);
      const status = all?.trajectorySummaries?.[cascadeId]?.status;
      if (!status || status === 'CASCADE_RUN_STATUS_IDLE') {
        // background subagents (image generation…) report back later and the agent then continues
        if (!children.size) return await done({ code: 0 });
        if (!childNoticeShown) {
          out.push('sys', `\x1b[2mwaiting for ${[...children.values()].join(', ')}…\x1b[0m\n`);
          childNoticeShown = true;
        }
      }
    }
  }
}

// Antigravity IDE (config antigravity.app = "ide"): the CLI opens the task in the IDE's agent panel;
// it has no headless output, so the reply stays in the app.
async function runAntigravityIde(cfg, job, out) {
  const ag = cfg.antigravity ?? {};
  if (!ag.bin) return { code: -1, error: 'Antigravity IDE is not installed on this computer' };
  const mode = job.is_principal ? ag.mode ?? 'agent' : ag.othersMode ?? 'ask';
  out.push('sys', `\x1b[2mAntigravity IDE · ${mode} · ${cfg.workdir}\x1b[0m\n`);
  const r = await runProcess(ag.bin, ['chat', '--mode', mode, '--reuse-window', `${job.input}\n\n(${AG_NOTE})`], {
    cwd: cfg.workdir,
    env: process.env,
    minutes: 2,
    out,
  });
  if (r.code === 0) {
    out.push('out', `Sent to the Antigravity IDE agent on ${hostname()} (${mode} mode).\nIts reply appears in the app, not here. When it has finished editing, type: submit\n`);
  }
  return r;
}

// `submit [message]` / `request-push` in /terminal: send everything changed in the project for approval
async function runSubmit(cfg, rpc, job, out) {
  const message = job.input === '-' ? null : job.input;
  const sub = await submitChanges(cfg, rpc, { jobId: job.id, prompt: message ?? '', message });
  if (!sub) out.push('out', 'No changes in the project; nothing to send for approval.\n');
  else reportSubmitted(out, sub);
  return { code: 0 };
}

async function handle(baseCfg, rpc, job, state) {
  log(`job ${job.id.slice(0, 8)} ${job.kind}${job.project && job.project !== 'main' ? ` [${job.project}]` : ''} from ${job.user_email}: ${job.input.slice(0, 80)}`);
  let problem = state.seen.has(job.id) ? 'job already ran' : verify(job, baseCfg);
  state.seen.add(job.id);
  // the job runs in its project's folder, with the same settings
  let cfg = baseCfg;
  if (!problem) {
    try {
      cfg = projectCfg(baseCfg, job.project);
    } catch (e) {
      problem = e.message;
    }
  }
  if (problem) {
    log(`  refused: ${problem}`);
    await rpc('bridge_finish', { p_job_id: job.id, p_status: 'rejected', p_error: `Refused by the computer: ${problem}` }).catch(() => {});
    return;
  }
  const out = new Output(rpc, job.id);
  state.running.set(job.id, { out, workdir: cfg.workdir });
  let r;
  // the model the principal chose for this agent in /admin?tab=terminal (null = the agent's default)
  if (job.kind === 'claude' || job.kind === 'antigravity') {
    const settingsReq = rpc('bridge_agent_settings', {})
      .then((s) => { state.agentSettings = s; return s; })
      .catch(() => state.agentSettings ?? null);
    const s = await Promise.race([settingsReq, sleep(2500).then(() => state.agentSettings ?? null)]);
    job.model = s?.[job.kind] ?? null;
  }
  // files the job changes are sent for approval afterwards
  let before = null;
  if (job.kind === 'claude' || job.kind === 'shell' || (job.kind === 'antigravity' && cfg.antigravity?.app !== 'ide')) {
    try {
      before = snapshot(cfg);
    } catch (e) {
      log('  snapshot failed:', e.message);
    }
  }
  const lastClaude = state.limits?.claude;
  try {
    if (job.kind === 'submit') r = await runSubmit(cfg, rpc, job, out);
    else if (job.kind === 'claude') r = await runClaude(cfg, job, out);
    else if (job.kind === 'antigravity') r = await runAntigravity(cfg, job, out, state.api);
    else r = await runShell(cfg, job, out);
  } catch (e) {
    r = { code: -1, error: e.message };
  }
  state.running.delete(job.id);
  // another job still editing the same folder: its half-done files would be mixed into this request
  // (and their fingerprint would be stale by the time it is approved), so requests wait for the last one
  const sharedFolder = [...state.running.values()].some((x) => x.workdir === cfg.workdir);
  if (job.kind === 'claude' && r.limitsAfter) {
    // the previous reading counts as "before" only if nothing else had long to use the plan in between
    if (lastClaude && Date.now() - lastClaude.at < 15 * 60 * 1000) r.limitsBefore = lastClaude;
    state.limits = { ...(state.limits ?? {}), claude: r.limitsAfter };
    state.onLimits?.();
  }
  if (job.kind === 'antigravity') state.refreshAg?.();
  if (r.killed === 'timeout') out.push('err', '\nTime limit reached; process stopped.\n');
  if (before) {
    try {
      const changed = changedSince(cfg, before);
      // batched projects (collective work): changes stay here and go in ONE request at the end of the day
      const batched = changed.length && job.project && job.project !== 'main'
        && (await rpc('bridge_project_mode', { p_project: job.project }).catch(() => 'per_job')) === 'batched';
      if (batched) {
        out.push('sys', `\n\x1b[33m● ${changed.length} changed file(s) saved in the project (live preview). They go to the admin in one combined approval request when the team finishes today's tasks.\x1b[0m\n`);
      } else if (changed.length && sharedFolder) {
        const message = job.kind === 'shell' ? commitMessageFor('', changed) : null;
        const waiting = state.deferred.get(cfg.workdir) ?? [];
        waiting.push({ cfg, jobId: job.id, prompt: job.input, paths: changed, message, reply: r.reply ?? null });
        state.deferred.set(cfg.workdir, waiting);
        out.push('sys', `\n\x1b[33m● ${changed.length} changed file(s). Another task is still running in this project, so the approval request is sent as soon as it finishes.\x1b[0m\n`);
      } else if (changed.length) {
        const message = job.kind === 'shell' ? commitMessageFor('', changed) : null;
        reportSubmitted(out, await submitOrQueue(cfg, rpc, { jobId: job.id, prompt: job.input, paths: changed, message, reply: r.reply ?? null }));
      }
    } catch (e) {
      log('  approval request failed:', e.message);
      out.push('err', `Could not create the approval request: ${e.message}\n`);
    }
  }
  // the last job in this folder sends the requests that waited for it (they merge into the pending one)
  if (!sharedFolder && state.deferred.has(cfg.workdir)) {
    const waiting = state.deferred.get(cfg.workdir);
    state.deferred.delete(cfg.workdir);
    for (const w of waiting) {
      // files no longer changed drop out in describeChanges; a failure is queued for retry
      await submitOrQueue(w.cfg, rpc, { jobId: w.jobId, prompt: w.prompt, paths: w.paths, message: w.message, reply: w.reply });
    }
  }
  if (r.tokensIn != null) {
    const k = (n) => (n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n));
    out.push('sys', `\x1b[2m${r.tokensEstimated ? '~' : ''}${k(r.tokensIn)} tokens in · ${k(r.tokensOut ?? 0)} out${r.tokensEstimated ? ' (estimated)' : ''}\x1b[0m\n`);
  }
  await out.close();
  const status = r.error ? 'error' : 'done';
  await rpc('bridge_finish', {
    p_job_id: job.id,
    p_status: status,
    p_exit_code: r.code ?? null,
    p_claude_session: r.session ?? null,
    p_error: r.error ?? (r.killed ? (r.killed === 'cancelled' ? 'Stopped' : 'Time limit') : null),
    p_cost: r.cost ?? null,
    p_preview: out.preview,
    ...(r.tokensIn != null || r.tokensOut != null
      ? { p_tokens_in: r.tokensIn ?? 0, p_tokens_out: r.tokensOut ?? 0, p_tokens_estimated: !!r.tokensEstimated }
      : {}),
    ...(r.limitsBefore && r.limitsAfter ? { p_limits: { before: r.limitsBefore, after: r.limitsAfter, ...(r.model ? { model: r.model } : {}) } } : {}),
  }).catch((e) => log('finish error:', e.message));
  log(`  ${r.killed ?? status} (exit ${r.code})${r.tokensIn != null ? ` · ${r.tokensIn + (r.tokensOut ?? 0)} tokens${r.tokensEstimated ? ' (estimated)' : ''}` : ''}`);
}

// ---------------------------------------------------------------- main loop
async function main() {
  const cfg = loadConfig();
  const api = makeApi(cfg);
  const { client, rpc } = api;
  // running: job id → { out, workdir }. Up to maxParallel jobs run at once (default 2, so two team
  // members' Antigravity tasks don't queue behind each other); deferred: approval requests waiting for
  // the other job in the same folder to finish.
  const state = { seen: seenJobs(), running: new Map(), deferred: new Map(), wake: null, kick: false, first: true, api };
  const maxParallel = Math.max(1, Number(cfg.maxParallel ?? 2) || 1);
  const info = {
    version: VERSION,
    host: hostname(),
    platform: platform(),
    workdir: cfg.workdir,
    claude: cfg.claude.bin ? (() => { try { return execFileSync(cfg.claude.bin, ['--version'], { encoding: 'utf8' }).trim(); } catch { return 'installed'; } })() : null,
    antigravity: agVersion(cfg),
    // offered in /admin?tab=terminal ("model per agent")
    models: { claude: cfg.claude.bin ? CLAUDE_MODELS : [], antigravity: [] },
    // locks that only this computer can open (shown in the admin panel)
    policy: { antigravityOthers: !!cfg.antigravity?.allowOthers, shellOthers: !!cfg.shell?.allowOthers },
    projectsRoot: projectsRoot(cfg),
    projects: Object.keys(cfg.projects ?? {}),
    // latest plan readings: Claude from its last run, Antigravity per model
    limits: {},
  };
  state.onLimits = () => (info.limits = { ...info.limits, claude: state.limits?.claude ?? null });
  const refreshAgModels = async () => {
    if (cfg.antigravity?.app === 'ide' || !existsSync(AG_APP)) return;
    try {
      await agConnect();
      info.models.antigravity = (await agModelList()).list;
      info.limits = { ...info.limits, antigravity: { at: Date.now(), models: await agQuotas() } };
    } catch {}
  };
  refreshAgModels();
  setInterval(refreshAgModels, 10 * 60 * 1000).unref();
  state.refreshAg = refreshAgModels;

  // Doorbell: new job → poll now; cancelled current job → kill now. A dropped channel (CHANNEL_ERROR /
  // TIMED_OUT, seen during network blips) otherwise just sits dead — rejoin it with the same backoff
  // the poll loop uses, so instant wake-ups recover on their own instead of falling back to the
  // 5-30s heartbeat poll until the process is restarted by hand.
  let realtimeDelay = 5000;
  const connectRealtime = () => {
    // scoped per attempt: the library can fire several error statuses for the same failed join,
    // and this must only schedule one retry for them, while still letting the NEXT attempt retry too
    let handled = false;
    const channel = client.channel(`bridge-${cfg.deviceId}`);
    channel
      .on('broadcast', { event: 'job' }, ({ payload }) => {
        if (payload?.status === 'cancelled' && state.running.has(payload.job)) state.running.get(payload.job).out.onCancel?.();
        else state.wake?.();
      })
      .on('broadcast', { event: 'deploy' }, () => state.wake?.())
      .on('broadcast', { event: 'project' }, () => state.wake?.())
      .subscribe((s) => {
        log(`realtime: ${s}`);
        if (s === 'SUBSCRIBED') {
          realtimeDelay = 5000;
        } else if ((s === 'CHANNEL_ERROR' || s === 'TIMED_OUT' || s === 'CLOSED') && !handled) {
          handled = true;
          try {
            client.removeChannel(channel);
          } catch {}
          setTimeout(connectRealtime, realtimeDelay).unref();
          realtimeDelay = Math.min(realtimeDelay * 2, 30000);
        }
      });
  };
  connectRealtime();

  installRepoGuard(cfg);
  for (const slug of Object.keys(cfg.projects ?? {})) {
    try {
      installRepoGuard(projectCfg(cfg, slug));
    } catch (e) {
      log(`project ${slug}: ${e.message}`);
    }
  }
  log(`Zarwa bridge ${VERSION} · ${info.host} · ${cfg.workdir}${info.projects.length ? ` · projects: ${info.projects.join(', ')}` : ''}`);
  let delay = 5000;
  let failures = 0; // connection errors in a row
  for (;;) {
    state.kick = false;
    try {
      // at capacity: don't claim another job (bridge_poll marks what it returns as running)
      const jobs = state.running.size < maxParallel ? await rpc('bridge_poll', { p_info: info, p_reset: state.first }) : null;
      if (state.first) log(`online — waiting for commands from /terminal (up to ${maxParallel} at once)`);
      state.first = false;
      delay = 5000;
      if (failures) log(`connection back after ${failures} failed poll(s)`);
      failures = 0;
      // Start incoming jobs immediately before deploy/project/preview housekeeping so a queued message never waits on them.
      if (jobs?.length) {
        const job = jobs[0];
        handle(cfg, rpc, job, state)
          .catch((e) => {
            state.running.delete(job.id);
            log(`job ${job.id.slice(0, 8)} crashed:`, e.message);
          })
          .finally(() => {
            // a free slot, and maybe approvals that waited for the agents to stop
            state.kick = true;
            state.wake?.();
          });
        continue; // there may be more queued
      }
      // commits, restores and batch requests only while no agent is editing files
      if (!state.running.size) {
        await processDecisions(cfg, rpc);
        await processBatches(cfg, rpc);
        await processRetries(cfg, rpc);
      }
      try {
        await setupProjects(cfg, rpc);
        info.projects = Object.keys(cfg.projects ?? {});
        await syncPreviews(cfg, rpc);
      } catch (e) {
        // the platform may not have the projects feature yet (migration not applied)
        if (!state.projectsWarned) log('projects:', e.message);
        state.projectsWarned = true;
      }
    } catch (e) {
      if (e.unauthorized) {
        log('This computer is not authorized (unpaired or revoked). Pair again from /admin?tab=terminal.');
        delay = 30000;
      } else {
        failures++;
        // log the first failures and then one in ten, so a long outage doesn't flood bridge.log
        if (failures <= 3 || failures % 10 === 0) log(`connection error (#${failures}):`, e.message);
        // retry soon (2s, 4s, then every 8s): the platform counts this computer as online only while
        // it keeps polling, so a long backoff turns a short network blip into "Bridge offline"
        delay = Math.min(2000 * 2 ** (failures - 1), 8000);
      }
    }
    // wait for the heartbeat interval or the doorbell, whichever comes first
    if (state.kick) continue;
    await new Promise((r) => {
      const t = setTimeout(r, delay);
      state.wake = () => {
        clearTimeout(t);
        r();
      };
    });
    state.wake = null;
  }
}

async function check() {
  const cfg = loadConfig();
  console.log(`workdir      ${cfg.workdir} ${existsSync(cfg.workdir) ? '✓' : '✗ missing'}`);
  for (const [slug, p] of Object.entries(cfg.projects ?? {})) console.log(`project      ${slug} · ${p.dir} ${existsSync(p.dir) ? '✓' : '✗ missing'}`);
  console.log(`shell        ${cfg.shell.bin} · others allowed: ${cfg.shell.allowOthers}`);
  try {
    console.log(`claude       ${execFileSync(cfg.claude.bin, ['--version'], { encoding: 'utf8' }).trim()} · ${cfg.claude.permissionMode} / others ${cfg.claude.othersPermissionMode}`);
  } catch {
    console.log('claude       ✗ not found');
  }
  if (cfg.antigravity?.app === 'ide') console.log(`antigravity  ${agVersion(cfg) ?? '✗ not found'} · ${cfg.antigravity?.mode} / others ${cfg.antigravity?.othersMode}`);
  else {
    try {
      await agConnect();
      const m = await agModel(cfg);
      console.log(`antigravity  ${agVersion(cfg)} ✓ reachable · model ${m.label} · others ${cfg.antigravity?.allowOthers ? 'allowed' : 'not allowed'}`);
    } catch (e) {
      console.log(`antigravity  ${agVersion(cfg) ?? '✗ not installed'} · ${e.message}`);
    }
  }
  const { rpc } = makeApi(cfg);
  try {
    // finishing a random job id authenticates the device without touching any job
    await rpc('bridge_finish', { p_job_id: crypto.randomUUID(), p_status: 'error' });
    console.log('platform     ✓ connected and authorized');
  } catch (e) {
    console.log(`platform     ✗ ${e.message}`);
  }
}

function installService() {
  if (platform() !== 'darwin') {
    console.error('macOS only');
    process.exit(1);
  }
  const cfg = loadConfig();
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  mkdirSync(dirname(PLIST), { recursive: true });
  writeFileSync(
    PLIST,
    `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>Label</key><string>com.zarwa.bridge</string>
  <key>ProgramArguments</key><array><string>${esc(process.execPath)}</string><string>${esc(fileURLToPath(import.meta.url))}</string></array>
  <key>WorkingDirectory</key><string>${esc(cfg.workdir)}</string>
  <key>EnvironmentVariables</key><dict><key>PATH</key><string>${esc(process.env.PATH || '/usr/bin:/bin')}</string></dict>
  <key>RunAtLoad</key><true/>
  <key>KeepAlive</key><true/>
  <key>StandardOutPath</key><string>${esc(join(DIR, 'bridge.log'))}</string>
  <key>StandardErrorPath</key><string>${esc(join(DIR, 'bridge.log'))}</string>
</dict></plist>
`,
  );
  try {
    execFileSync('launchctl', ['unload', PLIST], { stdio: 'ignore' });
  } catch {}
  execFileSync('launchctl', ['load', PLIST]);
  console.log(`Running in the background and at login. Log: ${join(DIR, 'bridge.log')}`);
}

function uninstallService() {
  if (existsSync(PLIST)) {
    try {
      execFileSync('launchctl', ['unload', PLIST]);
    } catch {}
    unlinkSync(PLIST);
  }
  console.log('Background service removed.');
}

// `npm run bridge -- submit [message]`: approval request for the current changes, made on the computer itself
async function submitCli(message) {
  const cfg = loadConfig();
  const { rpc } = makeApi(cfg);
  const sub = await submitChanges(cfg, rpc, { prompt: message ?? '', message });
  if (!sub) console.log('No changes in the project.');
  else console.log(`Approval request ${sub.merged ? 'updated' : 'sent'} (${sub.paths.length} file(s): ${sub.paths.join(', ')}). Approve it in /admin?tab=terminal.`);
}

const [cmd, arg] = process.argv.slice(2);
if (cmd === 'pair') pair(arg ?? '');
else if (cmd === 'submit') submitCli(process.argv.slice(3).join(' ').trim() || null).catch((e) => (console.error(e.message), process.exit(1)));
else if (cmd === 'check') check();
else if (cmd === 'install-service') installService();
else if (cmd === 'uninstall-service') uninstallService();
else if (!cmd || cmd === 'run') main();
else console.log('usage: npm run bridge [-- pair <code> | check | submit [message] | install-service | uninstall-service]');

