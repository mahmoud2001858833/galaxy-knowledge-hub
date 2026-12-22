import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { lab } from './loadLab.ts';

const sh = promisify(execFile);
const python = async (code: string) => (await sh('python3', ['-I', '-c', code], { timeout: 20_000, maxBuffer: 1e7 })).stdout;
const each = async <T,>(xs: T[], f: (x: T) => Promise<void>, n = 6) => {
  const q = [...xs];
  await Promise.all(Array.from({ length: n }, async () => { while (q.length) await f(q.shift()!); }));
};
/** Python prints 96.0 where the simulator prints 96: the same number. */
const plain = (x: unknown) => { const t = String(x).trim(); return t !== '' && Number.isFinite(Number(t)) ? String(Number(t)) : t; };
const near = (a: number, b: number, e = 1e-6, m = '') => assert.ok(Math.abs(a - b) <= e, `${m} ${a} ≠ ${b}`);

test('spreadsheet follows Excel', async () => {
  const { evaluate, shiftFormula, parseCsv, toCsv, goalSeek } = await lab('it/sheet-engine');
  const base = { A1: '10', A2: '20', A3: '30', A4: '', A5: 'نص', B1: 'أحمد', B2: 'سارة', B3: 'ليلى', C1: '=A1*2', D1: '15%', E1: 'Yes' };
  const v = (f: string, extra = {}) => { const r = evaluate({ ...base, ...extra, Z1: f }).Z1; return r.error ?? r.value; };
  const cases: [string, unknown][] = [
    ['=-2^2', 4], ['=2^3^2', 64], ['=1+2*3', 7], ['=(1+2)*3', 9], ['=10-5-2', 3], ['=50%', 0.5], ['=200*10%', 20], ['=D1*100', 15],
    ['=SUM(A1:A5)', 60], ['=AVERAGE(A1:A5)', 20], ['=COUNT(A1:A5)', 3], ['=COUNTA(A1:A5)', 4], ['=COUNTBLANK(A1:A5)', 1], ['=MIN(A1:A3)', 10], ['=MAX(A1:A3,99)', 99],
    ['=IF(A1>5,"نعم","لا")', 'نعم'], ['=IF(TRUE,1,1/0)', 1], ['=1/0', '#DIV/0!'], ['=IFERROR(1/0,"خطأ")', 'خطأ'], ['=NOPE(1)', '#NAME?'], ['=A5+1', '#VALUE!'],
    ['=E1="yes"', true], ['=A1<>10', false], ['="a"&1+1', 'a2'], ['=ROUND(2.5,0)', 3], ['=ROUND(-2.5,0)', -3], ['=ROUND(1.005,2)', 1.01], ['=ROUNDUP(2.1,0)', 3], ['=ROUNDDOWN(-2.9,0)', -2], ['=INT(-2.5)', -3],
    ['=MOD(-3,2)', 1], ['=SQRT(-1)', '#NUM!'], ['=MEDIAN(A1:A3)', 20], ['=COUNTIF(A1:A3,">15")', 2], ['=SUMIF(A1:A3,">=20")', 50], ['=SUMIF(B1:B3,"سارة",A1:A3)', 20], ['=AVERAGEIF(A1:A3,"<>10")', 25],
    ['=VLOOKUP(20,A1:B3,2,FALSE)', 'سارة'], ['=VLOOKUP(25,A1:B3,2,TRUE)', 'سارة'], ['=VLOOKUP(25,A1:B3,2,FALSE)', '#N/A'], ['=INDEX(B1:B3,MATCH(30,A1:A3,0))', 'ليلى'],
    ['=LEFT("مرحبا",2)', 'مر'], ['=MID("abcdef",2,3)', 'bcd'], ['=LEN("مرحبا")', 5], ['=TRIM("  a   b ")', 'a b'], ['=PROPER("hello world")', 'Hello World'],
    ['=sum(a1;a2)', 30], ['=SUM($A$1:A2)', 30], ['=AND(TRUE,1=1)', true], ['=OR(FALSE,1=2)', false], ['=RANK(20,A1:A3)', 2], ['=IFS(A1>50,"أ",A1>5,"ب")', 'ب'], ['=C1+1', 21],
  ];
  const wrong = cases.map(([f, want]) => [f, v(f), want]).filter(([, got, want]) => (typeof want === 'number' && typeof got === 'number' ? Math.abs(got - want) > 1e-9 : got !== want));
  assert.deepEqual(wrong, []);
  near(v('=STDEV(A1:A3)') as number, 10);
  const c = evaluate({ A1: '=B1', B1: '=A1+1', C1: '=5' });
  assert.equal(c.A1.error, '#CIRC!'); assert.equal(c.C1.value, 5);
  assert.equal(shiftFormula('=A1+$B$2+C$3+$D4', 1, 1), '=B2+$B$2+D$3+$D5');
  assert.equal(shiftFormula('=IF(A1="A1",1,2)', 1, 0), '=IF(A2="A1",1,2)');
  assert.deepEqual(parseCsv('a,"b,""c""",d\n1,2,3').slice(0, 2), [['a', 'b,"c"', 'd'], ['1', '2', '3']]);
  assert.ok(toCsv([['a,b', 'c']]).includes('"a,b"'));
  const g = goalSeek({ A1: '10', B1: '=A1*3+4' }, 'B1', 100, 'A1');
  assert.ok(g.found); near(g.variableValue, 32, 1e-3);
});

test('spreadsheet challenges: solution passes, starter and typed-in numbers fail', async () => {
  const { SHEET_CHALLENGES, verifyChallenge } = await lab('it/sheet-lessons');
  const { evaluate } = await lab('it/sheet-engine');
  assert.ok(SHEET_CHALLENGES.length >= 16);
  for (const c of SHEET_CHALLENGES) {
    const solved = { ...c.cells, ...c.solution };
    assert.ok(verifyChallenge(c, solved).passed, `${c.id}: ${verifyChallenge(c, solved).message}`);
    assert.ok(!verifyChallenge(c, c.cells).passed, `${c.id} starter passes`);
    const values = evaluate(solved);
    const typed = { ...c.cells, ...Object.fromEntries(Object.keys(c.solution).map((k) => [k, String(values[k].value)])) };
    assert.ok(!verifyChallenge(c, typed).passed, `${c.id} accepts a typed value`);
  }
});

test('statistics', async () => {
  const s = await lab('it/statistics');
  const d = s.describe([2, 4, 4, 4, 5, 5, 7, 9]);
  near(d.mean, 5); near(d.populationStdDev, 2); near(d.sampleVariance, 32 / 7); assert.deepEqual(d.modes, [4]); near(d.median, 4.5); near(d.q1, 4); near(d.q3, 5.5);
  assert.deepEqual(s.outliers([1, 2, 3, 4, 100]).values, [100]);
  const r = s.linearRegression([1, 2, 3, 4], [3, 5, 7, 9]); near(r.slope, 2); near(r.intercept, 1); near(r.r2, 1);
  near(s.correlation([1, 2, 3], [3, 2, 1]), -1);
  const h = s.histogram([1, 2, 3, 4, 5, 5], 4); assert.equal(h.reduce((a: number, b: any) => a + b.count, 0), 6);
  assert.equal(s.parseNumberCell('١٢٫٥'), 12.5);
  assert.equal(s.parseTable('الاسم,العلامة\nأحمد,٨٠\nسارة,90\nليلى,').columns.find((c: any) => c.name === 'العلامة').type, 'number');
});

test('database designer produces SQL that a real database accepts', async () => {
  const m = await lab('it/erd-model');
  for (const s of m.sampleModels) {
    let model = s.model ?? s;
    for (const r of model.relations.filter((x: any) => x.kind === 'n-m')) model = m.resolveManyToMany(model, r.id);
    assert.ok(!model.relations.some((r: any) => r.kind === 'n-m'));
    const sql = m.toSql(model, 'sqlite');
    const out = await python(`import sqlite3\nc=sqlite3.connect(':memory:')\nc.execute('PRAGMA foreign_keys=ON')\nc.executescript(${JSON.stringify(sql)})\nt=[r[0] for r in c.execute("select name from sqlite_master where type='table'")]\nfor x in t: c.execute(f'PRAGMA foreign_key_check("{x}")').fetchall()\nprint(len(t), sum(len(c.execute(f'PRAGMA foreign_key_list("{x}")').fetchall()) for x in t))`);
    const [tables, fks] = out.trim().split(' ').map(Number);
    assert.equal(tables, model.tables.length); assert.ok(fks >= model.relations.length, `${fks} keys for ${model.relations.length} relations`);
  }
});

test('network simulator', async () => {
  const { ping, topology, measureConnectivity } = await lab('it/network-sim');
  const { NETWORK_MISSIONS } = await lab('it/network-missions');
  const pc = (id: string, ip: string, gateway?: string) => ({ id, kind: 'pc', name: id, x: 0, y: 0, ip, mask: '255.255.255.0', gateway, on: true });
  const link = (a: string, b: string, up = true) => ({ id: a + b, a, b, medium: 'copper', up });
  const net = (over: any = {}) => ({
    devices: [pc('a', '192.168.1.10', '192.168.1.1'), pc('b', '192.168.1.11', '192.168.1.1'), pc('c', '10.0.0.5', '10.0.0.1'), { id: 's', kind: 'switch', name: 's', x: 0, y: 0, on: true },
      { id: 'r', kind: 'router', name: 'r', x: 0, y: 0, on: true, interfaces: [{ ip: '192.168.1.1', mask: '255.255.255.0' }, { ip: '10.0.0.1', mask: '255.255.255.0' }] }].map((d) => ({ ...d, ...(over[d.id] ?? {}) })),
    links: [link('a', 's'), link('b', 's'), link('s', 'r'), link('r', 'c')],
  });
  assert.ok(ping(net(), 'a', '192.168.1.11').ok);
  const far = ping(net(), 'a', '10.0.0.5'); assert.ok(far.ok, far.reason); assert.ok(far.path.includes('r'));
  for (const [name, over] of [['no gateway', { a: { gateway: undefined } }], ['no return path', { c: { gateway: undefined } }], ['wrong gateway', { a: { gateway: '192.168.1.99' } }], ['router off', { r: { on: false } }], ['target off', { c: { on: false } }]] as const) {
    const r = ping(net(over), 'a', '10.0.0.5'); assert.ok(!r.ok && r.reason, name);
  }
  assert.ok(!ping(net({ s: { on: false } }), 'a', '192.168.1.11').ok);
  assert.ok(!ping(net(), 'a', '192.168.1.200').ok);
  const mesh = topology('mesh', 5); assert.equal(mesh.links.length, 10);
  for (const k of ['star', 'bus', 'ring', 'mesh', 'tree', 'hybrid']) assert.ok(measureConnectivity(topology(k, 6)), k);
  assert.ok(NETWORK_MISSIONS.length >= 10);
  for (const m of NETWORK_MISSIONS) assert.ok(!m.check(m.initial).ok, `${m.id} is already solved`);
});

test('IP maths', async () => {
  const ip = await lab('it/ip-math');
  for (const bad of ['256.1.1.1', '1.1.1', '01.1.1.1', ' 1.1.1.1', '1.1.1.1.', 'a.b.c.d', '']) assert.equal(ip.parseIp(bad), null, bad);
  const s = ip.subnet('192.168.10.77', 26);
  assert.deepEqual([s.network, s.broadcast, s.first, s.last, s.hosts, s.mask, s.scope], ['192.168.10.64', '192.168.10.127', '192.168.10.65', '192.168.10.126', 62, '255.255.255.192', 'private']);
  assert.equal(ip.subnet('200.1.1.1', 0).broadcast, '255.255.255.255');
  assert.equal(ip.subnet('10.0.0.1', 31).hosts, 2); assert.equal(ip.subnet('10.0.0.1', 32).hosts, 1);
  assert.equal(ip.subnet('172.32.0.1', 16).scope, 'public'); assert.equal(ip.subnet('172.31.0.1', 16).scope, 'private');
  assert.equal(ip.prefixFromMask('255.255.0.255'), null); assert.equal(ip.prefixFromMask('255.255.254.0'), 23);
  assert.equal(ip.compressIpv6('2001:0db8:0000:0000:0000:ff00:0042:8329'), '2001:db8::ff00:42:8329');
  assert.equal(ip.compressIpv6('2001:db8:0:1:1:1:1:1'), '2001:db8:0:1:1:1:1:1'); assert.equal(ip.compressIpv6('0:0:0:0:0:0:0:0'), '::');
  assert.equal(ip.expandIpv6('1::2::3'), null);
  const v = ip.vlsm('192.168.1.0', 24, [{ name: 'أ', hosts: 100 }, { name: 'ب', hosts: 50 }, { name: 'ج', hosts: 25 }]);
  assert.ok(v.ok); assert.ok(!ip.vlsm('192.168.1.0', 24, [{ name: 'أ', hosts: 200 }, { name: 'ب', hosts: 100 }]).ok);
  for (let seed = 1; seed <= 300; seed++) for (const l of [1, 2, 3]) { const q = ip.makeQuestion(seed, l); assert.ok(q.answer && q.steps.length); if (q.choices) assert.ok(q.choices.includes(q.answer), q.id); }
});

test('project schedule', async () => {
  const g = await lab('it/gantt-schedule');
  const t = (id: string, days: number, ...after: string[]) => ({ id, name: id, days, after });
  const r = g.schedule([t('a', 3), t('b', 2, 'a'), t('c', 5, 'a'), t('d', 1, 'b', 'c')], '2026-01-04');
  assert.ok(r.ok, r.error); assert.equal(r.totalDays, 9);
  const by = Object.fromEntries(r.tasks.map((x: any) => [x.id, x]));
  assert.deepEqual(['a', 'b', 'c', 'd'].map((k) => by[k].critical), [true, false, true, true]); assert.equal(by.b.slack, 3);
  assert.equal(by.a.start, '2026-01-04'); assert.equal(by.a.end, '2026-01-06'); assert.equal(by.c.end, '2026-01-13', 'skips Friday and Saturday');
  assert.ok(!g.schedule([t('a', 1, 'b'), t('b', 1, 'a')], '2026-01-04').ok); assert.ok(!g.schedule([t('a', 1, 'zz')], '2026-01-04').ok);
  for (const x of g.GANTT_TEMPLATES) assert.ok(g.schedule(x.tasks, '2026-01-04').ok, x.id);
});

test('flowchart challenges run, and their Python gives the same output', async () => {
  const f = await lab('it/flow-engine'); const { FLOW_CHALLENGES, BUG_CHALLENGES, evaluateTests } = await lab('it/flow-challenges');
  assert.ok(FLOW_CHALLENGES.length >= 14 && BUG_CHALLENGES.length >= 6);
  for (const c of [...FLOW_CHALLENGES, ...BUG_CHALLENGES]) {
    const e = evaluateTests(c.solution, c.tests); assert.ok(e.passed, `${c.id} ${JSON.stringify(e.results.find((r: any) => !r.ok))}`);
    assert.ok(!evaluateTests(c.starter, c.tests).passed, `${c.id} starter passes`);
    const l = f.layout(c.solution);
    for (let i = 0; i < l.nodes.length; i++) for (let j = i + 1; j < l.nodes.length; j++) {
      const [a, b] = [l.nodes[i], l.nodes[j]];
      const hit = Math.abs(a.x + a.w / 2 - b.x - b.w / 2) < (a.w + b.w) / 2 - 1 && Math.abs(a.y + a.h / 2 - b.y - b.h / 2) < (a.h + b.h) / 2 - 1;
      assert.ok(!hit, `${c.id}: overlapping symbols ${a.id} ${b.id}`);
    }
  }
  await each(FLOW_CHALLENGES as any[], async (c) => {
    const code = f.toPython(c.solution);
    const out = await python(`import io,sys,contextlib\ndef go(inp):\n    sys.stdin=io.StringIO(inp)\n    o=io.StringIO()\n    import builtins\n    builtins.input=lambda p='': sys.stdin.readline().rstrip('\\n')\n    with contextlib.redirect_stdout(o): exec(${JSON.stringify(code)}, {'__name__':'__main__'})\n    return o.getvalue()\nimport json\nprint(json.dumps([go('\\n'.join(t)) for t in json.loads(${JSON.stringify(JSON.stringify(c.tests.map((t: any) => t.inputs)))})]))`);
    const got = JSON.parse(out);
    c.tests.forEach((t: any, i: number) => assert.deepEqual(got[i].trim().split('\n').map(plain), t.expected.map(plain), `${c.id} in Python:\n${code}`));
  });
  const loop = f.run([{ id: '1', kind: 'while', cond: '1 = 1', condition: '1 == 1', expr: '1 == 1', body: [] }] as any, []);
  assert.ok(loop.stopped || loop.error);
});

test('sorting, searching and path finding', async () => {
  const a = await lab('it/algorithms');
  for (const k of ['bubble', 'selection', 'insertion', 'merge', 'quick', 'shell']) for (let seed = 1; seed < 25; seed++) {
    const data = a.generateDataset(seed % 4 === 0 ? 'equal' : 'random', 1 + (seed % 20), seed); const copy = [...data];
    const s = a.sortSteps(k, data);
    assert.deepEqual(s.at(-1).array, [...copy].sort((x, y) => x - y), k); assert.deepEqual(data, copy);
    for (const st of s) assert.ok(st.line >= 0 && st.line <= a.ALGORITHMS[k].code?.length || st.line >= 0);
  }
  for (const k of ['linear', 'binary']) { const s = a.searchSteps(k, [1, 3, 5, 7, 9], 7); assert.ok(s.length); }
  assert.ok(a.countSortComparisons('bubble', a.generateDataset('reversed', 16)) >= 100);
  const W = -1, g = [[1, 5, 1], [1, W, 1], [1, 1, 1]];
  const costs = ['dijkstra', 'astar'].map((k) => a.gridSearch(k, g, [0, 0], [0, 2]).cost); assert.equal(costs[0], costs[1]); assert.equal(costs[0], 6);
  assert.equal(a.gridSearch('bfs', g, [0, 0], [0, 2]).path.length, 3);
  assert.ok(!a.gridSearch('bfs', [[1, W, 1]], [0, 0], [0, 2]).found);
});

test('robot levels are solvable within par', async () => {
  const { ROBOT_LEVELS } = await lab('it/robot-levels'); const r = await lab('it/robot-engine');
  assert.ok(ROBOT_LEVELS.length >= 20);
  for (const l of ROBOT_LEVELS) {
    const out = r.run(l, l.solution); assert.ok(out.ok, `${l.id} ${out.reason}`); assert.ok(out.commands <= l.par, `${l.id} ${out.commands}>${l.par}`); assert.equal(out.stars, 3);
    assert.ok(!r.run(l, []).ok, `${l.id} already solved`);
    assert.ok(r.decodeShareCode(r.encodeShareCode(l)).ok, l.id);
  }
  for (const bad of ['', '%%%', 'e30=', 'bnVsbA==']) assert.ok(!r.decodeShareCode(bad).ok, bad);
});

test('cyber tools', async () => {
  const c = await lab('it/cyber-tools');
  assert.equal(c.caesar('Hello, xyz', 3), 'Khoor, abc');
  assert.equal(c.vigenere('ATTACKATDAWN', 'LEMON'), 'LXFOPVEFRNHR'); assert.equal(c.vigenere('LXFOPVEFRNHR', 'LEMON', true), 'ATTACKATDAWN');
  assert.equal(c.caesar(c.caesar('مرحبا بكم', 5), -5), 'مرحبا بكم');
  const k = c.rsaKeys(61, 53); for (const m of [2, 65, 1234]) assert.equal(Number(c.rsaDecrypt(c.rsaEncrypt(m, k.e, k.n), k.d, k.n)), m);
  assert.ok(c.validateRsaPrimes(61, 61)); assert.ok(c.validateRsaPrimes(60, 53));
  assert.equal(c.hammingBits('ff', '00'), 8);
  for (const weak of ['123456', 'password', 'P@ssw0rd', 'qwerty123', 'aaaaaaaaaaaa', 'Ahmad2009', 'Mohammad@2008', 'Sara2010!']) assert.ok(c.passwordReport(weak).level <= 1, `${weak} rated ${c.passwordReport(weak).level}`);
  assert.ok(c.passwordReport('حصان-نافذة-Copper-19-ضباب').level >= 3); assert.equal(c.passwordReport('').level, 0);
  assert.ok(new Set(c.PASSPHRASE_WORDS_ALL).size >= 200);
  const p = await lab('it/cyber-phish'); const list: any = Object.values(p).find((x: any) => Array.isArray(x) && x.length >= 16); assert.ok(list);
});

test('risk, test plan and planted bugs', async () => {
  const r = await lab('it/risk-model');
  assert.equal(r.band(1), 'low'); assert.equal(r.band(25), 'critical'); assert.ok(r.LIBRARY.length >= 40); assert.equal(r.CIA_INCIDENTS.length, 12);
  let last = 0; for (let s = 1; s <= 25; s++) { const i = ['low', 'medium', 'high', 'critical'].indexOf(r.band(s)); assert.ok(i >= last); last = i; }
  assert.deepEqual(r.annualLoss({ assetValue: 10000, exposure: 0.4, yearlyRate: 0.5 }), { single: 4000, annual: 2000 });
  const t = await lab('it/test-plan');
  const f = { id: 'x', name: 'العمر', kind: 'integer', min: 1, max: 100, required: true };
  const cases = t.generateCases(f); const vals = cases.map((c: any) => c.value);
  for (const v of ['0', '1', '100', '101', '']) assert.ok(vals.includes(v), `missing ${v}`);
  assert.equal(new Set(vals).size, vals.length);
  for (const e of t.READY_EXAMPLES) for (const fl of e.fields) for (const c of t.generateCases(fl)) assert.equal(t.accepts(fl, c.value).ok, c.type === 'erroneous' ? false : t.accepts(fl, c.value).ok, `${fl.name} ${c.value}`);
  const b = await lab('it/test-bugs'); assert.equal(b.BUG_PROGRAMS.length, 6);
  for (const p of b.BUG_PROGRAMS) { const probe = [...p.sampleInputs, '', '0', '1', '17', '18', '49.99', '50', '99', '100', '101', '-1', 'abc', '2.5', '12a', '10']; assert.ok(probe.some((i) => p.reveals(i)), `${p.id} cannot be revealed`); if (p.id !== 'swapped-message') assert.ok(probe.some((i) => !p.reveals(i)), `${p.id} always fails`); }
});

test('wireframe model', async () => {
  const w = await lab('it/wireframe-model'); const { default: _d, ...tpl } = await lab('it/wireframe-templates');
  const lists: any[] = Object.values(tpl).flat().filter((x: any) => x && (x.screens || x.project)); assert.ok(lists.length >= 4);
  for (const x of lists) { const p = x.project ?? x; assert.ok(w.parseProject(JSON.parse(JSON.stringify(p)))); assert.deepEqual(w.review(p).filter((i: any) => i.level === 'error'), [], x.name ?? x.id); const s = p.screens[0]; const back = w.mirror(w.mirror(s)); assert.deepEqual(back.elements.map((e: any) => e.x), s.elements.map((e: any) => e.x)); }
  for (const bad of [null, 1, [], {}, { screens: 'x' }]) assert.equal(w.parseProject(bad), null);
  assert.equal(w.snap(13), 16);
});

test('machine learning', async () => {
  const m = await lab('it/ai-models');
  const acc = (model: any, data: any[]) => m.metrics(data.map((p) => p.label), data.map((p) => model.predict(p.x, p.y) ?? model.predict(p))).accuracy;
  const blobs = m.makeData('blobs', 200, 0.1, 1); const { train, test: hold } = m.split(blobs, 0.7, 3); assert.equal(train.length + hold.length, blobs.length);
  assert.deepEqual(m.makeData('moons', 50, 0.1, 9), m.makeData('moons', 50, 0.1, 9));
  for (const model of [m.knn(train, 5), m.logisticRegression(train), m.decisionTree(train, 4)]) assert.ok(acc(model, hold) > 0.9);
  assert.ok(acc(m.decisionTree(m.makeData('xor', 200, 0.05, 4), 4), m.makeData('xor', 200, 0.05, 5)) > 0.85);
  const c = m.metrics([0, 0, 0, 1], [0, 0, 0, 0], 1); near(c.accuracy, 0.75); assert.equal(c.recall, 0); assert.ok(Number.isFinite(c.f1));
});

test('IoT simulation stays physical and every mission can be won', async () => {
  const i = await lab('it/iot-sim');
  for (const weather of ['winter', 'spring', 'summer', 'khamsin']) for (const rules of [[], i.DEFAULT_IOT_RULES]) for (const s of i.simulate({ rules, weather }).samples) { assert.ok(s.temp > -10 && s.temp < 75, `${weather} ${s.temp}`); assert.ok(s.humidity >= 0 && s.humidity <= 100 && s.soil >= 0 && s.soil <= 100 && s.tank >= 0); }
  assert.ok(i.IOT_MISSIONS.length >= 8);
  for (const m of i.IOT_MISSIONS) { const go = (rules: any[]) => m.check(i.simulate({ rules, weather: m.weather, faults: m.faults, scenario: m.scenario })); assert.ok(go(m.solution).passed, `${m.id} ${JSON.stringify(go(m.solution))}`); assert.ok(!go([]).passed, `${m.id} won with no rules`); }
  for (const [f, t, w] of [['a/+/c', 'a/b/c', true], ['a/#', 'a/b/c', true], ['a/#', 'a', true], ['a/+', 'a/b/c', false], ['+', 'a/b', false], ['#', 'x/y', true], ['a/b', 'a/B', false]] as const) assert.equal(i.topicMatches(f, t), w, `${f} ${t}`);
});

test('every Python task: the solution passes and the starter fails', async () => {
  const { LESSONS, buildCheck, parseCheck, FREE_SAMPLES } = await lab('it/python-lessons');
  assert.ok(LESSONS.length >= 14);
  await each(LESSONS.flatMap((l: any) => l.tasks) as any[], async (t) => {
    const run = async (code: string) => parseCheck(await python(buildCheck(t, code)));
    const ok = await run(t.solution); assert.ok(ok.passed, `${t.id} ${JSON.stringify(ok)}`);
    assert.ok(!(await run(t.starter)).passed, `${t.id} starter passes`);
    assert.ok(!(await run('def (')).passed);
  }, 8);
  await each([...LESSONS.map((l: any) => l.example), ...FREE_SAMPLES.map((s: any) => s.code)] as string[], async (code) => { await python(`import builtins\nbuiltins.input=lambda p='': '5'\nexec(${JSON.stringify(code)}, {'__name__':'__main__'})`); }, 8);
});

test('every SQL challenge runs and is told apart from a wrong answer', async () => {
  const s = await lab('it/sql-data'); assert.ok(s.CHALLENGES.length >= 24 && s.SCHEMA.length >= 5);
  const run = async (sql: string) => s.parseQueryOutput(await python(s.buildQuery(sql, s.SETUP)));
  const all = await run('SELECT 1');
  assert.equal(all.error, null);
  await each(s.CHALLENGES as any[], async (c) => {
    const r = await run(c.verify ? `${c.solution.replace(/;?\s*$/, ';')}\n${c.verify}` : c.solution); assert.equal(r.error, null, `${c.id} ${r.error}`);
    assert.ok(r.rows.length > 0, `${c.id} returns nothing`); assert.ok(s.compareResults(r, r, c.ordered).ok);
    assert.ok(!s.compareResults(all, r, c.ordered).ok, c.id);
    assert.ok(!s.compareResults({ ...r, rows: r.rows.slice(1) }, r, c.ordered).ok, c.id);
  }, 8);
  assert.ok((await run('SELEC 1')).error);
});
