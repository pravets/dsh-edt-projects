// Тесты браузерной части: чистые функции выбора цели, локали, форматирование и
// целостность собранного модуля.
//
// React-хук здесь не рендерится: без DOM-окружения проверяется то, что можно
// проверить детерминированно, а поведение хука проверяется живой проверкой UI.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { currentTarget, sessionOptionsOf } from '../packages/dsh-edt-projects/client/target.js';
import { createTranslator, en, ru } from '../packages/dsh-edt-projects/client/locales.js';
import { createStatusApi, failureMessage } from '../packages/dsh-edt-projects/client/api.js';
import {
  formatMoment,
  serverStateText,
  serverTone,
} from '../packages/dsh-edt-projects/client/presentation.js';

const root = join(import.meta.dirname, '..');

test('ключи en и ru совпадают', () => {
  const enKeys = Object.keys(en).sort();
  const ruKeys = Object.keys(ru).sort();
  assert.deepEqual(ruKeys, enKeys);
  for (const key of enKeys) {
    assert.notEqual(en[key].trim(), '', `en.${key} пуст`);
    assert.notEqual(ru[key].trim(), '', `ru.${key} пуст`);
  }
});

test('переводчик подставляет параметры и откатывается к словарю', () => {
  const fallback = createTranslator(() => undefined, 'ru');
  assert.equal(fallback('panel'), '1С');
  assert.equal(fallback('elapsedSeconds', { value: 12 }), '12 с');

  const remote = createTranslator((key) => (key === 'panel' ? 'Custom' : undefined), 'en');
  assert.equal(remote('panel'), 'Custom');
  assert.equal(remote('title'), en.title, 'неизвестный ключ берётся из словаря');
});

test('сообщение об ошибке не теряет код', () => {
  assert.equal(failureMessage({ code: 'edt/denied', message: 'нет доступа' }), 'edt/denied: нет доступа');
  assert.equal(failureMessage(new Error('boom')), 'boom');
  assert.equal(failureMessage(undefined), 'Неизвестная ошибка');
});

test('API читает ok-результат и бросает ошибку Remote', async () => {
  const okRemote = {
    edtStatus: {
      read: async () => ({ ok: true, value: { marker: 1 } }),
      follow: () => ({ dispose() {} }),
    },
  };
  const api = createStatusApi(okRemote);
  assert.deepEqual(await api.read({ workspaceId: 'w1', sessionId: 's1' }), { marker: 1 });

  const failed = createStatusApi({
    edtStatus: {
      read: async () => ({ ok: false, error: { code: 'edt/no-target', message: 'нет сессии' } }),
    },
  });
  await assert.rejects(() => failed.read({}), /edt\/no-target/);
});

test('выбор цели берёт сессию, удерживаемую в main view', () => {
  const sessions = {
    ids: ['s1', 's2'],
    byId: { s1: { retainedBy: {} }, s2: { retainedBy: { mainView: 1 }, displayTitle: 'Вторая' } },
    phase: 'ready',
  };
  const workspaces = {
    items: [
      { workspaceId: 'w1', title: 'trade', sessionIds: ['s1'] },
      { workspaceId: 'w2', title: 'other', sessionIds: ['s2'] },
    ],
  };
  assert.deepEqual(currentTarget(sessions, workspaces), { workspaceId: 'w2', sessionId: 's2' });

  const empty = { ids: [], byId: {}, phase: 'empty' };
  assert.equal(currentTarget(empty, workspaces), undefined);
});

test('сессии без main view не дают цели', () => {
  const sessions = { ids: ['s1'], byId: { s1: { retainedBy: {} } }, phase: 'ready' };
  const workspaces = { items: [{ workspaceId: 'w1', sessionIds: ['s1'] }] };
  assert.equal(currentTarget(sessions, workspaces), undefined);
});

test('список сессий показывает заголовки и не смешивает Workspace', () => {
  const sessions = {
    ids: ['s1', 's2'],
    byId: { s1: { displayTitle: 'Первая' } },
    phase: 'ready',
  };
  const workspaces = {
    items: [
      { workspaceId: 'w1', sessionIds: ['s1', 's2'] },
      { workspaceId: 'w2', sessionIds: [] },
    ],
  };
  const options = sessionOptionsOf(sessions, workspaces, 'w1');
  assert.deepEqual(options.items, [
    { id: 's1', title: 'Первая' },
    { id: 's2', title: 's2' },
  ]);
  assert.deepEqual(sessionOptionsOf(sessions, workspaces, 'w2').items, []);
});

test('формат момента не падает на мусоре', () => {
  assert.match(formatMoment('2026-12-04T10:11:12.000Z', 'ru'), /\d{2}:\d{2}/);
  assert.equal(formatMoment('не дата', 'ru'), undefined);
  assert.equal(formatMoment(undefined, 'ru'), undefined);
});

test('тон сервера: lazy — норма, failed — ошибка', () => {
  assert.equal(serverTone({ state: 'mounted' }), 'success');
  assert.equal(serverTone({ state: 'lazy' }), 'idle');
  assert.equal(serverTone({ state: 'unavailable' }), 'idle');
  assert.equal(serverTone({ state: 'failed' }), 'error');
  assert.equal(serverTone({ state: 'starting' }), 'warn');
  const t = createTranslator(() => undefined, 'en');
  assert.equal(serverStateText(t, { state: 'mounted', connection: 'connected' }), 'mounted · connected');
});

test('собранный клиент существует и не тянет вторую копию React', () => {
  const file = join(root, 'packages', 'dsh-edt-projects', 'lib', 'client.js');
  assert.equal(existsSync(file), true, 'lib/client.js не собран: запустите npm run build:client');
  const source = readFileSync(file, 'utf8');
  assert.match(source, /window\.__ModuleLoader__\.load\(/);
  assert.match(source, /id: "dsh-edt-projects"/);
  // React приходит из таблицы загрузчика, а не из второго бандла.
  assert.match(source, /require\("react"\)/);
  assert.equal(/react-dom\/client/.test(source), false);
  assert.match(source, /exports\.apply/);
  assert.match(source, /exports\.inject/);
});

test('remote-артефакт экспортирует контракт', () => {
  const file = join(root, 'packages', 'dsh-edt-projects', 'lib', 'remote.js');
  assert.equal(existsSync(file), true, 'lib/remote.js не собран');
  const source = readFileSync(file, 'utf8');
  assert.match(source, /createTypertRemoteInfo/);
  assert.match(source, /export \{/);
});
