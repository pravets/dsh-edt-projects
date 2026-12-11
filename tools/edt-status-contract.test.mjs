// Тесты Remote-контракта и сервиса: регистрация дескрипторов, кодеки,
// поведение потока и корректная отмена.
import test from 'node:test';
import assert from 'node:assert/strict';

import { z } from 'zod';
import {
  EDT_STATUS_NAMESPACE,
  EDT_STATUS_PACKAGE,
  createEdtStatusContract,
} from '../packages/dsh-edt-projects/lib/edt-status-contract.mjs';
import { EdtStatusService } from '../packages/dsh-edt-projects/lib/edt-status-service.mjs';
import { bindTypertRemote } from '../packages/dsh-edt-projects/lib/typert-binding.mjs';

/** Минимальный снимок, проходящий схему. */
const snapshot = (overrides = {}) => ({
  schemaVersion: 1,
  workspace: { id: 'w1', sessionId: 's1' },
  readAt: '2026-12-04T10:00:00.000Z',
  activation: { enabled: true, reason: 'project-file', inherited: false },
  route: {
    kind: 'linked-worktree',
    cwd: 'C:/git/trade/build/feature-1',
    workspaceOverride: false,
    workspace: { state: 'worktree', status: 'ready' },
    repositories: [],
  },
  edt: { process: 'alive', health: 'ready', warnings: [], toolsKnown: true },
  servers: [],
  diagnostics: [],
  capabilities: { commands: [] },
  ...overrides,
});

/** Контекст-заглушка для Service: регистрация сервиса и логгер. */
const ctxStub = () => ({
  logger: { warn() {}, info() {} },
  // Service регистрируется через ctx.reflect.provide(name, instance, check).
  reflect: { provide() {} },
});

test('контракт объявляет namespace и два метода без мутаций', () => {
  const contract = createEdtStatusContract();
  assert.equal(EDT_STATUS_NAMESPACE, 'edtStatus');
  assert.equal(EDT_STATUS_PACKAGE, 'dsh-edt-projects');
  assert.deepEqual(
    contract.invocations.map((item) => `${item.namespace}/${item.method}`).sort(),
    ['edtStatus/follow', 'edtStatus/read'],
  );
  for (const invocation of contract.invocations) {
    assert.equal(invocation.service, 'edtStatus');
    assert.equal(invocation.invocation.kind, 'direct');
    // Сигнал отмены объявлен: длинный поток можно остановить.
    assert.deepEqual(invocation.cancellation, { parameter: 'signal' });
  }
});

test('у каждого параметра и результата строгий кодек', () => {
  const contract = createEdtStatusContract();
  for (const invocation of contract.invocations) {
    for (const parameter of invocation.parameters) {
      assert.equal(parameter.codec.mode, 'strict', `${invocation.method}:${parameter.name}`);
      assert.equal(typeof parameter.codec.create, 'function');
      assert.equal(typeof parameter.codec.typeSymbol, 'string');
    }
    assert.equal(invocation.result.mode, 'strict');
  }
});

test('запрос требует оба идентификатора', () => {
  const contract = createEdtStatusContract();
  const schema = contract.invocations[0].parameters[0].codec.create();
  assert.equal(schema.safeParse({ workspaceId: 'w1', sessionId: 's1' }).success, true);
  assert.equal(schema.safeParse({ workspaceId: 'w1' }).success, false);
  assert.equal(schema.safeParse({ workspaceId: '', sessionId: 's1' }).success, false);
});

test('схема снимка принимает реальный снимок и отвергает мусор', () => {
  const contract = createEdtStatusContract();
  const schema = contract.invocations[0].result.create();
  assert.equal(schema.safeParse(snapshot()).success, true);
  // Неизвестное состояние процесса — ошибка, а не «показывать как есть».
  assert.equal(schema.safeParse(snapshot({ edt: { process: 'weird', health: 'ready', warnings: [], toolsKnown: true } })).success, false);
  // Кадр потока — отдельная форма.
  const frameSchema = contract.invocations[1].result.create();
  assert.equal(frameSchema.safeParse({ type: 'baseline', status: snapshot() }).success, true);
  assert.equal(frameSchema.safeParse({ type: 'nope', status: snapshot() }).success, false);
});

test('схемы контракта валидируются тем же zod', () => {
  const contract = createEdtStatusContract();
  for (const schema of contract.schemas) {
    assert.equal(typeof schema.create, 'function');
    assert.equal(schema.create() instanceof z.ZodType, true);
  }
});

test('read отдаёт снимок провайдера', async () => {
  const service = new EdtStatusService(ctxStub(), {
    provider: async () => snapshot(),
  });
  const status = await service.read({ workspaceId: 'w1', sessionId: 's1' });
  assert.equal(status.workspace.id, 'w1');
});

test('read пробрасывает отмену и ошибку провайдера', async () => {
  const service = new EdtStatusService(ctxStub(), {
    provider: async () => {
      throw new Error('boom');
    },
  });
  await assert.rejects(() => service.read({ workspaceId: 'w1', sessionId: 's1' }), /boom/);

  const controller = new AbortController();
  controller.abort();
  const cancelled = new EdtStatusService(ctxStub(), { provider: async () => snapshot() });
  await assert.rejects(() => cancelled.read({ workspaceId: 'w1', sessionId: 's1' }, controller.signal));
});

test('follow отдаёт baseline и только изменившиеся снимки', async () => {
  let phase = 'gui';
  let wake;
  const changed = new Promise((resolve) => {
    wake = resolve;
  });
  const provider = Object.assign(async () => snapshot({ edt: { process: 'alive', health: 'unknown', phase, warnings: [], toolsKnown: true } }), {
    changed,
  });
  const service = new EdtStatusService(ctxStub(), { provider });
  const controller = new AbortController();
  const frames = [];
  const iterator = service.follow({ workspaceId: 'w1', sessionId: 's1' }, controller.signal);

  const first = await iterator.next();
  assert.equal(first.value.type, 'baseline');
  assert.equal(first.value.status.edt.phase, 'gui');

  // Событие без изменения данных не должно порождать кадр: ждём изменения
  // фазы, иначе поток будет «мигать».
  const next = iterator.next();
  phase = 'ready';
  wake();
  const second = await next;
  assert.equal(second.value.type, 'changed');
  assert.equal(second.value.status.edt.phase, 'ready');

  controller.abort();
  await iterator.return();
  assert.equal(service.generations.size, 0, 'поколение освобождено после отмены');
});

test('follow не рассылает кадры, если снимок не изменился', async () => {
  let wake;
  const provider = Object.assign(async () => snapshot(), {
    changed: new Promise((resolve) => {
      wake = resolve;
    }),
  });
  const service = new EdtStatusService(ctxStub(), { provider });
  const controller = new AbortController();
  const iterator = service.follow({ workspaceId: 'w1', sessionId: 's1' }, controller.signal);
  await iterator.next();
  const pending = iterator.next();
  wake();
  // Снимок тот же — кадра нет; отмена завершает ожидание.
  controller.abort();
  const done = await pending;
  assert.equal(done.done, true);
});

test('dispose отменяет все поколения', async () => {
  const provider = Object.assign(async () => snapshot(), { changed: new Promise(() => {}) });
  const service = new EdtStatusService(ctxStub(), { provider });
  const iterator = service.follow({ workspaceId: 'w1', sessionId: 's1' });
  await iterator.next();
  assert.equal(service.generations.size, 1);
  service.dispose();
  assert.equal(service.generations.size, 0);
  const done = await iterator.next();
  assert.equal(done.done, true);
});

test('сервис публикует typertRemote, который примет Gateway', () => {
  const provider = Object.assign(async () => snapshot(), { changed: new Promise(() => {}) });
  const service = new EdtStatusService(ctxStub(), { provider });

  // Gateway.validateBinding читает это свойство и сверяет три поля. Без него
  // вызов падает с «Service "edtStatus" has no visible typertRemote binding».
  const binding = service.typertRemote;
  assert.ok(binding !== undefined, 'сервис не публикует typertRemote');
  assert.equal(binding.service, service, 'binding указывает не на этот сервис');
  assert.equal(binding.serviceKey, 'edtStatus', 'serviceKey не совпадает с ключом сервиса');
  assert.equal(binding.namespace, EDT_STATUS_NAMESPACE, 'namespace не совпадает с контрактом');
  assert.equal(Object.isFrozen(binding), true, 'binding должен быть заморожен');
});

test('binding отклоняет имя, ломающее namespace', () => {
  const provider = Object.assign(async () => snapshot(), { changed: new Promise(() => {}) });
  const service = new EdtStatusService(ctxStub(), { provider });
  assert.throws(() => bindTypertRemote(service, 'edt/status'), /must not contain/);
  assert.throws(() => bindTypertRemote(service, ''), /non-empty string/);
});
