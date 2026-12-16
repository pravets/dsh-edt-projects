// Гарантии панели: (1) чтение ничего не запускает и не монтирует,
// (2) цель разрешается без возобновления холодной сессии.
//
// Тесты построены так, чтобы падение было однозначным: мутирующие операции
// подменены на бросающие заглушки, а «возобновление» сессии детектируется по
// обращению к запрещённым источникам.
import test from 'node:test';
import assert from 'node:assert/strict';

import { readProjectStatus, statusChanged } from '../packages/dsh-edt-projects/lib/project-status-provider.mjs';
import { TargetError, resolvePanelTarget, storedSessionCwd } from '../packages/dsh-edt-projects/lib/target-resolve.mjs';
import { buildProjectStatus } from '../packages/dsh-edt-projects/lib/project-status.mjs';
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

/** Порт, который падает при любой попытке изменить окружение. */
function readOnlyPorts(overrides = {}) {
  const forbidden = (name) => () => {
    throw new Error(`панель вызвала мутацию: ${name}`);
  };
  return {
    projectContextForCwd: (cwd) => ({
      cwd,
      repositories: [{ root: cwd, mainRoot: 'C:/git/trade', isWorktree: true }],
      effective: { config: {}, errors: [] },
      activation: { enabled: true, reason: 'project-file' },
      workspace: { state: 'worktree', buildDir: `${cwd}/build` },
    }),
    describeWorkspace: () => ({
      state: 'worktree',
      status: 'ready',
      buildDir: 'C:/git/trade/build/feature-1/build',
      wsDir: 'C:/git/trade/build/feature-1/build/feature-1',
      wsName: 'feature-1',
      port: 20123,
      pid: 4242,
      phase: 'ready',
      since: '2026-12-04T10:00:00.000Z',
      imported: 2,
      warnings: [],
    }),
    configuredEntries: () => [
      { name: 'edt', configured: true, state: 'configured', scope: 'session', transport: 'streamable-http' },
    ],
    liveServerRows: () => [
      { name: 'edt', configured: true, state: 'mounted', scope: 'session', transport: 'streamable-http', tools: 99 },
    ],
    logsDirOf: (workspace) => `${workspace.buildDir}/logs`,
    cwdOf: () => 'C:/git/trade/build/feature-1',
    alive: () => true,
    workspaceRegistry: {
      get: (id) =>
        id === 'w1'
          ? { workspaceId: 'w1', title: 'trade', path: 'C:/git/trade', sessionIds: ['s1', 's2'] }
          : undefined,
    },
    agents: { get: (id) => (id === 's1' ? { id: 's1', session: { header: { cwd: 'C:/git/trade/build/feature-1' } } } : undefined) },
    sessionPersistence: { stat: async () => ({ header: { id: 's2', cwd: 'C:/git/trade' } }) },
    sessionProjections: { getProjectionsFromCache: () => undefined },
    // Если бы панель вызывала мутации, они были бы здесь.
    mount: forbidden('mount'),
    unmount: forbidden('unmount'),
    reload: forbidden('reload'),
    ensureWorkspace: forbidden('ensureWorkspace'),
    ...overrides,
  };
}

test('чтение живого агента не вызывает мутаций', async () => {
  const status = await readProjectStatus({ workspaceId: 'w1', sessionId: 's1' }, readOnlyPorts());
  assert.equal(status.route.kind, 'linked-worktree');
  assert.equal(status.edt.toolsKnown, true);
  assert.equal(status.edt.process, 'alive');
  assert.equal(status.servers.length, 1);
});

test('чтение холодной сессии не возобновляет её', async () => {
  let resumed = false;
  const ports = readOnlyPorts({
    // Стандартный Typert Agent lookup делает именно это — и он запрещён.
    agents: { get: () => undefined },
    sessionPersistence: {
      stat: async () => {
        return { header: { id: 's2', cwd: 'C:/git/trade' } };
      },
      open: async () => {
        resumed = true;
        throw new Error('sessionPersistence.open не должен вызываться');
      },
    },
  });

  const status = await readProjectStatus({ workspaceId: 'w1', sessionId: 's2' }, ports);
  assert.equal(resumed, false, 'панель не открывала тело лога');
  assert.equal(status.edt.toolsKnown, false);
  assert.ok(status.diagnostics.some((item) => item.source === 'session'));
});

test('каталог берётся из кэша проекций, когда origin ещё не записан, не из тела лога', () => {
  const cwd = storedSessionCwd(
    { id: 's2' },
    { sessionProjections: { getProjectionsFromCache: () => ({ values: { workingDirectory: 'C:/git/trade' } }) } },
  );
  assert.equal(cwd, 'C:/git/trade');
});

test('битый кэш проекций не роняет чтение', () => {
  const cwd = storedSessionCwd(
    { id: 's2', cwd: 'C:/old' },
    {
      sessionProjections: {
        getProjectionsFromCache: () => {
          throw new Error('corrupt');
        },
      },
    },
  );
  assert.equal(cwd, 'C:/old');
});

test('несуществующий Workspace — явная ошибка выбора', async () => {
  await assert.rejects(
    () => readProjectStatus({ workspaceId: 'nope', sessionId: 's1' }, readOnlyPorts()),
    (error) => error instanceof TargetError && error.code === 'workspace-not-found',
  );
});

test('сессия из чужого Workspace не читается', async () => {
  await assert.rejects(
    () => readProjectStatus({ workspaceId: 'w1', sessionId: 'stranger' }, readOnlyPorts()),
    (error) => error instanceof TargetError && error.code === 'session-not-in-workspace',
  );
});

test('пустые идентификаторы отклоняются до любых чтений', async () => {
  for (const request of [
    { workspaceId: '', sessionId: 's1' },
    { workspaceId: 'w1', sessionId: '' },
  ]) {
    await assert.rejects(
      () => resolvePanelTarget(request, readOnlyPorts()),
      (error) => error instanceof TargetError && error.code === 'bad-request',
    );
  }
});

test('сбой одного источника не отменяет остальные секции', async () => {
  const ports = readOnlyPorts({
    describeWorkspace: () => {
      throw new Error('read failed');
    },
  });
  const status = await readProjectStatus({ workspaceId: 'w1', sessionId: 's1' }, ports);
  assert.equal(status.route.workspace.state, 'error');
  assert.equal(status.servers.length, 1, 'серверы остаются доступными');
  assert.ok(status.diagnostics.some((item) => item.source === 'workspace'));
});

test('без живого агента eager-сервер называется «настроен», а не «подключён»', async () => {
  const status = await readProjectStatus(
    { workspaceId: 'w1', sessionId: 's2' },
    readOnlyPorts({ agents: { get: () => undefined } }),
  );
  const edt = status.servers.find((server) => server.name === 'edt');
  assert.equal(edt?.state, 'configured');
  assert.equal(edt?.tools, undefined, 'число инструментов без агента неизвестно');
});

test('statusChanged игнорирует производные времени чтения на реальных снимках', () => {
  const baseInput = {
    context: { cwd: 'C:/git/trade/wt', repositories: [{ root: 'C:/git/trade/wt', mainRoot: 'C:/git/trade', isWorktree: true }] },
    activation: { enabled: true, reason: 'project-file' },
    workspace: { state: 'worktree', status: 'ready', phase: 'gui', since: '2026-12-04T10:00:00.000Z' },
    liveAgent: true,
    diagnostics: [],
  };
  const first = buildProjectStatus(baseInput);
  const second = { ...first, readAt: '2026-12-04T10:00:05.000Z' };
  second.edt = {
    ...second.edt,
    dataUpdatedAt: '2026-12-04T10:00:05.000Z',
    elapsedMs: (first.edt.elapsedMs ?? 0) + 5000,
    updatedAgoMs: 5000,
  };
  assert.equal(statusChanged(first, second), false);
  assert.equal(statusChanged(first, { ...second, edt: { ...second.edt, phase: 'ready' } }), true);
  assert.equal(statusChanged(undefined, first), true);
});

test('холодный cwd проходит через resolveContextCwd: чужой репозиторий не переключает проект', async () => {
  const root = mkdtempSync(join(tmpdir(), 'edt-target-'));
  try {
    const main = join(root, 'trade');
    const wt = join(root, 'trade-wt');
    const other = join(root, 'other');
    for (const dir of [main, join(main, 'sub'), other]) {
      mkdirSync(join(dir, '.git'), { recursive: true });
      writeFileSync(join(dir, '.git', 'config'), '[core]\n\trepositoryformatversion = 0\n');
    }
    mkdirSync(join(main, '.git', 'worktrees', 'trade-wt'), { recursive: true });
    mkdirSync(join(wt, 'sub'), { recursive: true });
    writeFileSync(join(wt, '.git'), `gitdir: ${join(main, '.git', 'worktrees', 'trade-wt').replaceAll('\\', '/')}\n`);
    writeFileSync(join(main, '.git', 'worktrees', 'trade-wt', 'commondir'), '../..\n');
    writeFileSync(join(main, '.git', 'worktrees', 'trade-wt', 'gitdir'), `${join(wt, '.git').replaceAll('\\', '/')}\n`);

    // cd в чужой репозиторий оставляет исходный checkout.
    assert.equal(
      storedSessionCwd(
        { id: 's2', cwd: join(main, 'sub') },
        { sessionProjections: { getProjectionsFromCache: () => ({ values: { workingDirectory: other } }) } },
      ),
      join(main, 'sub'),
    );
    // Linked worktree того же проекта заменяет исходный checkout.
    assert.equal(
      storedSessionCwd(
        { id: 's2', cwd: main },
        {
          sessionProjections: {
            getProjectionsFromCache: () => ({ values: { workingDirectory: join(wt, 'sub') } }),
          },
        },
      ).toLowerCase(),
      realpathSync.native(wt).toLowerCase(),
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('при броске describeWorkspace строки серверов сохраняются через fallback workspace', async () => {
  let receivedWorkspace;
  const ports = readOnlyPorts({
    describeWorkspace: () => {
      throw new Error('edt state unreadable');
    },
    liveServerRows: (_agent, _alive, workspace) => {
      receivedWorkspace = workspace;
      return [{ name: 'bsl', configured: true, state: 'mounted', scope: 'session', tools: 10 }];
    },
  });
  const status = await readProjectStatus({ workspaceId: 'w1', sessionId: 's1' }, ports);
  assert.deepEqual(receivedWorkspace, { state: 'error', reason: 'read-failed' });
  assert.equal(status.servers.length, 1);
  assert.equal(status.servers[0].name, 'bsl');
});

test('асинхронный describeWorkspace ожидается и попадает в снимок (и в fallback при reject)', async () => {
  let receivedWorkspace;
  const ports = readOnlyPorts({
    describeWorkspace: async () => ({
      state: 'worktree',
      status: 'ready',
      buildDir: 'C:/git/trade/build/feature-1/build',
      port: 20123,
      pid: 4242,
      healthProbe: true,
      markerReady: true,
      warnings: [],
    }),
    liveServerRows: (_agent, _alive, workspace) => {
      receivedWorkspace = workspace;
      return [{ name: 'edt', configured: true, state: 'mounted', scope: 'session', tools: 99 }];
    },
  });
  const ok = await readProjectStatus({ workspaceId: 'w1', sessionId: 's1' }, ports);
  assert.equal(receivedWorkspace?.state, 'worktree');
  assert.equal(ok.route.workspace.state, 'worktree');
  assert.equal(ok.edt.process, 'alive');
  assert.equal(ok.edt.health, 'ready');
  assert.equal(ok.edt.markerReady, true);

  const failing = readOnlyPorts({
    describeWorkspace: async () => {
      throw new Error('async edt read failed');
    },
  });
  const fallback = await readProjectStatus({ workspaceId: 'w1', sessionId: 's1' }, failing);
  assert.equal(fallback.route.workspace.state, 'error');
  assert.equal(fallback.servers.length, 1);
});
