// Тесты снимка состояния: форма, санитизация, отсутствие «выдуманных» данных.
//
// Проверяется публичное поведение buildProjectStatus и помощников, без
// файловой системы и процессов.
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  STATUS_SCHEMA_VERSION,
  buildProjectStatus,
  elapsedSince,
  parseImportDetail,
  parseInstant,
  sanitizeDiagnostic,
  sanitizeEndpoint,
} from '../packages/dsh-edt-projects/lib/project-status.mjs';

/** Минимальный контекст проекта для снимка. */
const context = () => ({
  cwd: 'C:/git/trade/build/feature-1',
  repositories: [{ root: 'C:/git/trade/build/feature-1', mainRoot: 'C:/git/trade', isWorktree: true }],
  effective: { config: {}, errors: [] },
  activation: { enabled: true, reason: 'project-file' },
});

/** Описание окружения worktree, готового к работе. */
const workspace = () => ({
  state: 'worktree',
  status: 'ready',
  root: 'C:/git/trade/build/feature-1',
  buildDir: 'C:/git/trade/build/feature-1/build',
  wsDir: 'C:/git/trade/build/feature-1/build/feature-1',
  wsName: 'feature-1',
  mainRoot: 'C:/git/trade',
  port: 20123,
  pid: 4242,
  phase: 'ready',
  since: '2026-12-04T10:00:00.000Z',
  updated: '2026-12-04T10:05:00.000Z',
  imported: 3,
  warnings: [],
});

test('снимок содержит версию схемы и обе секции', () => {
  const status = buildProjectStatus({
    target: { workspaceId: 'w1', sessionId: 's1' },
    workspaceTitle: 'trade',
    sessionCwd: context().cwd,
    context: context(),
    activation: context().activation,
    workspace: workspace(),
    servers: [
      { name: 'edt', configured: true, state: 'mounted', scope: 'session', transport: 'streamable-http', tools: 99 },
    ],
    liveAgent: true,
    diagnostics: [],
    // Живость процесса проверяется явно: панель не угадывает её по pid.
    deps: { alive: (pid) => pid === 4242 },
  });

  assert.equal(status.schemaVersion, STATUS_SCHEMA_VERSION);
  assert.equal(status.workspace.id, 'w1');
  assert.equal(status.workspace.sessionId, 's1');
  assert.equal(status.activation.enabled, true);
  assert.equal(status.activation.reason, 'project-file');
  assert.equal(status.route.kind, 'linked-worktree');
  assert.equal(status.edt.toolsKnown, true);
  assert.equal(status.edt.process, 'alive');
  assert.equal(status.edt.health, 'unknown', 'без свежей HTTP-пробы health неизвестен, даже если маркер ready');
  // Команды в первой версии отсутствуют: панель только читает.
  assert.equal('capabilities' in status, false);
});

test('health отражает свежую HTTP-пробу, а ready-маркер — отдельный факт', () => {
  const healthy = buildProjectStatus({
    context: context(),
    activation: context().activation,
    workspace: { ...workspace(), healthProbe: true, markerReady: true },
    liveAgent: true,
    diagnostics: [],
    deps: { alive: () => true },
  });
  assert.equal(healthy.edt.health, 'ready');
  assert.equal(healthy.edt.markerReady, true);

  const hung = buildProjectStatus({
    context: context(),
    activation: context().activation,
    workspace: { ...workspace(), healthProbe: false, markerReady: true },
    liveAgent: true,
    diagnostics: [],
    deps: { alive: () => true },
  });
  assert.equal(hung.edt.health, 'not-ready');
  assert.equal(hung.edt.markerReady, true);
});

test('живой процесс, health и число tools — независимые факты', () => {
  const status = buildProjectStatus({
    target: { workspaceId: 'w1', sessionId: 's1' },
    context: context(),
    activation: context().activation,
    // Процесс жив, но готовности ещё нет, и tools неизвестны.
    workspace: { ...workspace(), status: 'starting', phase: 'gui' },
    servers: [{ name: 'edt', configured: true, state: 'starting', scope: 'session', tools: 0 }],
    liveAgent: true,
    diagnostics: [],
    deps: { alive: () => true },
  });

  assert.equal(status.edt.process, 'alive');
  assert.equal(status.edt.health, 'unknown');
  assert.equal(status.edt.tools, 0, 'ноль tools не превращается в undefined');
});

test('без живого агента соединение и tools помечены как неизвестные', () => {
  const status = buildProjectStatus({
    target: { workspaceId: 'w1', sessionId: 's1' },
    context: context(),
    activation: context().activation,
    workspace: workspace(),
    servers: [{ name: 'bsl', configured: true, state: 'lazy', scope: 'session' }],
    liveAgent: false,
    diagnostics: [],
  });

  assert.equal(status.edt.toolsKnown, false);
  assert.ok(status.diagnostics.some((item) => item.source === 'session'));
});

test('импорт разбирается только в строгой форме, иначе нет данных', () => {
  assert.deepEqual(parseImportDetail('3/10 — Проект_А'), { current: 3, total: 10, project: 'Проект_А' });
  assert.deepEqual(parseImportDetail('0/5'), { current: 0, total: 5 });
  assert.equal(parseImportDetail('импорт не удался (3/10)'), undefined);
  assert.equal(parseImportDetail(''), undefined);
  assert.equal(parseImportDetail('3/0'), undefined);
  assert.equal(parseImportDetail(undefined), undefined);
});

test('прогресс импорта появляется в снимке только для фазы importing', () => {
  const importing = buildProjectStatus({
    target: { workspaceId: 'w1', sessionId: 's1' },
    context: context(),
    activation: context().activation,
    workspace: { ...workspace(), status: 'starting', phase: 'importing', detail: '2/7 — Проект_Б' },
    servers: [],
    liveAgent: true,
    diagnostics: [],
  });
  assert.deepEqual(importing.edt.import, { current: 2, total: 7, project: 'Проект_Б' });

  const ready = buildProjectStatus({
    target: { workspaceId: 'w1', sessionId: 's1' },
    context: context(),
    activation: context().activation,
    workspace: { ...workspace(), detail: '2/7 — Проект_Б' },
    servers: [],
    liveAgent: true,
    diagnostics: [],
  });
  assert.equal(ready.edt.import, undefined, 'в готовой фазе старый detail не выдаётся за прогресс');
});

test('длительность считается от since и не уходит в минус', () => {
  assert.equal(elapsedSince('2026-12-04T10:00:00.000Z', Date.parse('2026-12-04T10:00:30.000Z')), 30);
  assert.equal(elapsedSince('2026-12-04T10:00:30.000Z', Date.parse('2026-12-04T10:00:00.000Z')), 0);
  assert.equal(elapsedSince('не дата', Date.parse('2026-12-04T10:00:00.000Z')), undefined);
  assert.equal(parseInstant(''), undefined);
});

test('секреты в диагностике маскируются', () => {
  assert.equal(
    sanitizeDiagnostic('Authorization: Bearer abc.def.ghi'),
    'Authorization: Bearer ***',
  );
  assert.match(sanitizeDiagnostic('url?token=secret-value'), /token=\*\*\*/);
  assert.match(sanitizeDiagnostic('api_key=abcdef'), /api_key=\*\*\*/);
  assert.match(sanitizeDiagnostic('use ${credential:github} here'), /credential:\*\*\*/);
  assert.match(sanitizeDiagnostic('http://user:pass@host/mcp'), /\/\/\*\*\*@host\/mcp/);
});

test('секреты в JSON-полях диагностики маскируются', () => {
  const cleaned = sanitizeDiagnostic('failed: {"token":"***REDACTED_SECRET_ASSIGNMENT***","api_key":"abcd","password":"xyz"}');
  assert.equal(cleaned.includes('***REDACTED_SECRET_ASSIGNMENT***'), false);
  assert.equal(cleaned.includes('abcd'), false);
  assert.equal(cleaned.includes('xyz'), false);
  assert.match(cleaned, /"token":"\*\*\*"/);
  assert.match(cleaned, /"api_key":"\*\*\*"/);
  assert.match(cleaned, /"password":"\*\*\*"/);
});

test('однострочный stack-трейс обрезается до кадров', () => {
  assert.equal(
    sanitizeDiagnostic('Error: boom\n    at fn (file:///x.js:1:1)\n    at main (file:///x.js:2:1)'),
    'Error: boom',
  );
  assert.equal(
    sanitizeDiagnostic('Error: boom at fn (file:///x.js:1:1) at main (file:///x.js:2:1)'),
    'Error: boom',
  );
});

test('warning:null считается отсутствием предупреждения', () => {
  const status = buildProjectStatus({
    context: context(),
    activation: context().activation,
    workspace: { ...workspace(), warning: null },
    liveAgent: true,
    diagnostics: [],
  });
  assert.equal(status.edt.memoryWarning, undefined);
});

test('linked worktree с выключенным EDT остаётся linked-worktree', () => {
  const status = buildProjectStatus({
    context: context(),
    activation: { enabled: false, reason: 'disabled' },
    workspace: { state: 'off', reason: 'disabled' },
    liveAgent: true,
    diagnostics: [],
  });
  assert.equal(status.route.kind, 'linked-worktree');
  assert.equal(status.route.mainRoot, 'C:/git/trade');
  assert.deepEqual(status.edt.warnings, []);
});

test('off и error снимки проходят опубликованную схему ProjectStatus', async () => {
  const { createEdtStatusContract } = await import('../packages/dsh-edt-projects/lib/edt-status-contract.mjs');
  const schema = createEdtStatusContract().invocations[0].result.create();
  for (const state of ['off', 'error']) {
    const status = buildProjectStatus({
      context: { ...context(), repositories: [] },
      activation: { enabled: false, reason: 'not-selected' },
      workspace: { state, reason: 'disabled' },
      liveAgent: true,
      diagnostics: [],
    });
    assert.deepEqual(status.edt.warnings, []);
    const parsed = schema.safeParse(status);
    assert.equal(parsed.success, true, `${state}: ${JSON.stringify(parsed.error?.issues)}`);
  }
});

test('connectionError попадает в снимок после маскирования', () => {
  const status = buildProjectStatus({
    context: context(),
    activation: context().activation,
    workspace: workspace(),
    servers: [
      { name: 'bsl', configured: true, state: 'mounted', scope: 'session', connection: 'reconnecting', connectionError: 'ECONNREFUSED token=abc' },
    ],
    liveAgent: true,
    diagnostics: [],
  });
  assert.equal(status.servers[0].error, 'ECONNREFUSED token=***');
});

test('без живого агента диагностика несёт машинный код для локализации', () => {
  const status = buildProjectStatus({
    context: context(),
    activation: context().activation,
    workspace: workspace(),
    liveAgent: false,
    diagnostics: [],
  });
  const note = status.diagnostics.find((item) => item.source === 'session');
  assert.equal(note?.code, 'no-live-agent');
  assert.equal(note?.kind, 'info');
});

test('стек-трейс не попадает в снимок целиком', () => {
  const message = 'Ошибка подключения\n\n    at Object.<anonymous> (file:///x.js:1:1)';
  const cleaned = sanitizeDiagnostic(message);
  assert.equal(cleaned, 'Ошибка подключения');
});

test('endpoint показывается без query, userinfo и секретов в пути', () => {
  assert.equal(
    sanitizeEndpoint('http://user:pass@127.0.0.1:8765/mcp?token=abc'),
    'http://127.0.0.1:8765/mcp',
  );
  assert.equal(sanitizeEndpoint('http://127.0.0.1:8765/mcp'), 'http://127.0.0.1:8765/mcp');
  assert.equal(sanitizeEndpoint('https://example.test/mcp/token=private'), 'https://example.test/mcp/token%3D***');
  assert.equal(sanitizeEndpoint('https://example.test/mcp/api%20key=private'), 'https://example.test/mcp/api%20key%3Dprivate');
  assert.equal(sanitizeEndpoint(undefined), undefined);
});

test('сырые настройки и заголовки в снимок не попадают', () => {
  const status = buildProjectStatus({
    target: { workspaceId: 'w1', sessionId: 's1' },
    context: context(),
    activation: context().activation,
    workspace: workspace(),
    servers: [
      {
        name: 'edt',
        configured: true,
        state: 'mounted',
        scope: 'session',
        // Эти поля приходят из настроек и не должны попасть в JSON.
        headers: { Authorization: 'Bearer secret' },
        raw: { headers: { Authorization: 'Bearer secret' } },
        env: { TOKEN: 'secret' },
        stack: 'Error: boom',
        tools: 5,
      },
    ],
    liveAgent: true,
    diagnostics: [{ source: 'config', kind: 'warning', message: 'token=secret' }],
  });

  const serialized = JSON.stringify(status);
  assert.equal(serialized.includes('Bearer secret'), false);
  assert.equal(serialized.includes('"headers"'), false);
  assert.equal(serialized.includes('"env"'), false);
  assert.equal(serialized.includes('"stack"'), false);
  assert.equal(serialized.includes('token=secret'), false);
});

test('ошибки конфига становятся диагностикой, а не падением', () => {
  const status = buildProjectStatus({
    target: { workspaceId: 'w1', sessionId: 's1' },
    context: { ...context(), effective: { config: {}, errors: ['bad json in .dsh-1c.json'] } },
    activation: { enabled: false, reason: 'not-selected' },
    workspace: { state: 'off' },
    servers: [],
    liveAgent: true,
    diagnostics: [{ source: 'config', kind: 'warning', message: 'bad json in .dsh-1c.json' }],
  });
  assert.equal(status.activation.enabled, false);
  assert.equal(status.route.workspace.state, 'off');
  assert.equal(status.edt.process, 'unknown');
  assert.equal(status.diagnostics.length, 1);
});

test('не-worktree маршрут не показывает EDT-статистику', () => {
  const status = buildProjectStatus({
    target: { workspaceId: 'w1', sessionId: 's1' },
    context: { ...context(), repositories: [] },
    activation: context().activation,
    workspace: { state: 'off' },
    servers: [],
    liveAgent: true,
    diagnostics: [],
  });
  assert.equal(status.route.kind, 'no-repository');
  assert.equal(status.edt.phase, undefined);
  assert.equal(status.edt.importedCount, undefined);
});
