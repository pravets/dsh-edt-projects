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
import { createStatusApi, failureMessage, asRemoteError } from '../packages/dsh-edt-projects/client/api.js';
import { useProjectStatus, FALLBACK_POLL_MS } from '../packages/dsh-edt-projects/client/useProjectStatus.js';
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

test('сообщение об ошибке не теряет код и не дублирует префикс', () => {
  assert.equal(failureMessage({ code: 'edt/denied', message: 'нет доступа' }), 'edt/denied: нет доступа');
  assert.equal(
    failureMessage(asRemoteError({ code: 'edt/no-target', message: 'нет сессии' })),
    'edt/no-target: нет сессии',
  );
  assert.equal(failureMessage(new Error('boom')), 'boom');
  assert.equal(failureMessage(undefined), 'Неизвестная ошибка');
});

test('useProjectStatus: fallback-poll применяет снимок, loading сбрасывается, refresh не убивает follow', async () => {
  // Хук использует React-хуки; подменяем их на минимальный stateful-раннер.
  const React = (await import('react')).default;
  const internals = React.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED;
  const originalDispatcher = internals.ReactCurrentDispatcher.current;
  const states = [];
  const refs = [];
  let cursor = 0;
  let refCursor = 0;
  let effects = [];
  const cleanups = [];
  const runRender = (fn) => {
    cursor = 0;
    refCursor = 0;
    return fn();
  };
  internals.ReactCurrentDispatcher.current = {
    useState(init) {
      const idx = cursor++;
      if (states.length <= idx) states.push(typeof init === 'function' ? init() : init);
      const set = (next) => {
        states[idx] = typeof next === 'function' ? next(states[idx]) : next;
      };
      return [states[idx], set];
    },
    useRef(init) {
      cursor += 1;
      const idx = refCursor++;
      if (refs.length <= idx) refs.push({ current: init });
      return refs[idx];
    },
    useMemo(fn) {
      const idx = cursor++;
      if (states.length <= idx) states.push(fn());
      return states[idx];
    },
    useCallback(fn) {
      cursor += 1;
      return fn;
    },
    useEffect(fn) {
      effects.push(fn);
    },
  };

  const target = { workspaceId: 'w1', sessionId: 's1' };
  let followCalls = 0;
  let followDisposed = 0;
  const remote = {
    edtStatus: {
      follow: () => {
        followCalls += 1;
        let sent = false;
        return {
          async *[Symbol.asyncIterator]() {
            yield { type: 'baseline', status: { marker: 'from-stream' } };
          },
          dispose: () => {
            followDisposed += 1;
          },
        };
      },
      read: async () => ({ ok: true, value: { marker: 'from-read' } }),
    },
  };

  try {
    const first = runRender(() => useProjectStatus({ remote, active: true, initialTarget: target }));
    const initialEffects = effects.splice(0);
    for (const fn of initialEffects) {
      const cleanup = fn();
      if (typeof cleanup === 'function') cleanups.push(cleanup);
    }
    await new Promise((resolve) => setTimeout(resolve, 5));

    const second = runRender(() => useProjectStatus({ remote, active: true, initialTarget: target }));
    effects.splice(0);
    assert.equal(second.loading, false, 'loading сброшен после первого принятого снимка');
    assert.deepEqual(second.status, { marker: 'from-stream' });

    await second.refresh();
    assert.equal(followDisposed, 0, 'refresh не отменяет подписку follow');
    assert.equal(followCalls, 1);
    assert.equal(states[2].marker, 'from-read', 'refresh записал новый снимок');
    assert.equal(states[3], undefined, 'ошибка очищена после успешного refresh');
    assert.equal(states[4], false);
    for (const cleanup of cleanups) cleanup();
  } finally {
    internals.ReactCurrentDispatcher.current = originalDispatcher;
  }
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
