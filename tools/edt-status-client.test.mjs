// Тесты браузерной части: чистые функции выбора цели, локали, форматирование,
// состояние хука useProjectStatus и целостность собранного модуля.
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

/** Минимальный stateful-раннер React-хуков для детерминированных тестов без DOM. */
async function withHookRunner(run) {
  const React = (await import('react')).default;
  // React 19 держит текущий диспетчер в H; React 18 — в ReactCurrentDispatcher.
  const internals = React.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE;
  const legacy = React.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED;
  const dispatcherSlot = internals?.H !== undefined ? internals : legacy;
  const dispatcherKey = internals?.H !== undefined ? 'H' : 'ReactCurrentDispatcher';
  const originalDispatcher = dispatcherSlot[dispatcherKey]?.current ?? dispatcherSlot[dispatcherKey];
  const states = [];
  const refs = [];
  const memoRecords = [];
  const effectSlots = [];
  let cursor = 0;
  let refCursor = 0;
  let effects = [];
  let rendering = false;
  let syncDirty = false;
  let asyncDirty = false;

  const depsChanged = (prev, deps) =>
    prev === undefined ||
    deps === undefined ||
    prev.deps === undefined ||
    deps.length !== prev.deps.length ||
    deps.some((dep, i) => !Object.is(dep, prev.deps[i]));

  const testDispatcher = {
    useState(init) {
      const idx = cursor++;
      if (states.length <= idx) states.push(typeof init === 'function' ? init() : init);
      const set = (next) => {
        states[idx] = typeof next === 'function' ? next(states[idx]) : next;
        if (rendering) syncDirty = true;
        else asyncDirty = true;
      };
      return [states[idx], set];
    },
    useRef(init) {
      cursor += 1;
      const idx = refCursor++;
      if (refs.length <= idx) refs.push({ current: init });
      return refs[idx];
    },
    useMemo(fn, deps) {
      const idx = cursor++;
      if (depsChanged(memoRecords[idx], deps)) memoRecords[idx] = { deps, value: fn() };
      return memoRecords[idx].value;
    },
    useCallback(fn, deps) {
      const idx = cursor++;
      if (depsChanged(memoRecords[idx], deps)) memoRecords[idx] = { deps, value: fn };
      return memoRecords[idx].value;
    },
    useEffect(fn, deps) {
      const idx = cursor++;
      if (!depsChanged(effectSlots[idx], deps)) return;
      effectSlots[idx] = { ...(effectSlots[idx] ?? {}), deps, fn };
      effects.push({ idx, fn });
    },
    useLayoutEffect(fn, deps) {
      const idx = cursor++;
      if (!depsChanged(effectSlots[idx], deps)) return;
      effectSlots[idx] = { ...(effectSlots[idx] ?? {}), deps, fn };
      effects.push({ idx, fn });
    },
  };
  if (dispatcherKey === 'H') dispatcherSlot.H = testDispatcher;
  else dispatcherSlot.ReactCurrentDispatcher.current = testDispatcher;

  const runEffect = (entry) => {
    const slot = effectSlots[entry.idx];
    if (typeof slot?.cleanup === 'function') slot.cleanup();
    const cleanup = entry.fn();
    if (slot) slot.cleanup = typeof cleanup === 'function' ? cleanup : undefined;
  };

  const pass = (props) => {
    rendering = true;
    cursor = 0;
    refCursor = 0;
    const value = useProjectStatus(props);
    const pending = effects.splice(0);
    for (const entry of pending) runEffect(entry);
    rendering = false;
    return value;
  };

  const render = (props) => {
    try {
      let value;
      let guard = 0;
      do {
        syncDirty = false;
        value = pass(props);
      } while (syncDirty && ++guard < 5);
      if (asyncDirty) {
        asyncDirty = false;
        guard = 0;
        do {
          syncDirty = false;
          value = pass(props);
        } while (syncDirty && ++guard < 5);
      }
      return value;
    } finally {
      rendering = false;
    }
  };

  try {
    await run({ render, states, refs });
  } finally {
    for (const slot of effectSlots) {
      if (typeof slot?.cleanup === 'function') slot.cleanup();
    }
    if (dispatcherKey === 'H') dispatcherSlot.H = originalDispatcher ?? null;
    else dispatcherSlot.ReactCurrentDispatcher.current = originalDispatcher;
  }
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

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

test('useProjectStatus: открытый follow не отменяется refresh, кадр не сбрасывает ручной loading, скрытие отменяет read', async () => {
  const target = { workspaceId: 'w1', sessionId: 's1' };
  const followSignals = [];
  let pushFrame;
  let readCalls = 0;
  let releaseRead;
  const remote = {
    edtStatus: {
      follow: (_req, signal) => {
        followSignals.push(signal);
        return {
          async *[Symbol.asyncIterator]() {
            yield { type: 'baseline', status: { marker: 'from-stream' } };
            await new Promise((resolve) => {
              pushFrame = resolve;
            });
            yield { type: 'changed', status: { marker: 'second-frame' } };
          },
          dispose() {},
        };
      },
      read: async () => {
        readCalls += 1;
        await new Promise((resolve) => {
          releaseRead = resolve;
        });
        return { ok: true, value: { marker: 'from-read' } };
      },
    },
  };

  await withHookRunner(async ({ render, states, cleanups }) => {
    const first = render({ remote, active: true, initialTarget: target });
    assert.equal(states[4], true, 'initialLoading включён эффектом');
    await sleep(5);

    const second = render({ remote, active: true, initialTarget: target });
    assert.equal(states[4], false, `first states=${JSON.stringify(states)}`);
    assert.equal(states[5], false, 'refreshing выключен');
    assert.deepEqual(second.status, { marker: 'from-stream' });

    // Ручное чтение в полёте: кадр follow не должен сбросить refreshing.
    const refreshingPromise = second.refresh();
    assert.equal(readCalls, 1);
    assert.equal(states[5], true);
    pushFrame();
    await sleep(5);
    const afterFrame = render({ remote, active: true, initialTarget: target });
    assert.equal(states[4], false);
    assert.equal(states[5], true, 'кадр follow не сбрасывает индикатор ручного refresh');
    assert.equal(afterFrame.loading, true);
    assert.deepEqual(states[2], { marker: 'second-frame' });
    assert.equal(followSignals[0].aborted, false, 'refresh не отменяет открытый follow');

    releaseRead();
    await refreshingPromise;
    const afterRead = render({ remote, active: true, initialTarget: target });
    assert.equal(afterRead.loading, false);
    assert.deepEqual(afterRead.status, { marker: 'from-read' });

    // Скрытие панели отменяет активный read, не дожидаясь размонтирования.
    const pendingRefresh = afterRead.refresh();
    await sleep(0);
    render({ remote, active: false, initialTarget: target });
    releaseRead();
    await pendingRefresh;
    const hidden = render({ remote, active: false, initialTarget: target });
    assert.equal(hidden.loading, false);
    assert.equal(followSignals[0].aborted, true);
  });
});

test('useProjectStatus: fallback-poll запускается после ошибки follow и не прерывает медленное чтение', async () => {
  const target = { workspaceId: 'w1', sessionId: 's1' };
  const timers = [];
  const originalSetInterval = globalThis.setInterval;
  const originalClearInterval = globalThis.clearInterval;
  globalThis.setInterval = (fn, ms) => {
    const handle = { fn, ms, cleared: false };
    timers.push(handle);
    return handle;
  };
  globalThis.clearInterval = (handle) => {
    handle.cleared = true;
  };

  let readCalls = 0;
  let releaseSlowRead;
  const remote = {
    edtStatus: {
      follow: () => ({
        async *[Symbol.asyncIterator]() {
          throw new Error('stream unavailable');
        },
        dispose() {},
      }),
      read: async (_req, signal) => {
        readCalls += 1;
        if (readCalls === 1) {
          await new Promise((resolve, reject) => {
            releaseSlowRead = resolve;
            signal.addEventListener('abort', () => reject(new Error('aborted')), { once: true });
          });
        }
        return { ok: true, value: { marker: 'from-poll' } };
      },
    },
  };

  try {
    await withHookRunner(async ({ render, states }) => {
      const first = render({ remote, active: true, initialTarget: target });
      await sleep(5);
      const failed = render({ remote, active: true, initialTarget: target });
      assert.equal(states[4], false, `fallback states=${JSON.stringify(states)}`);
      assert.match(states[3], /stream unavailable/);
      assert.equal(timers.length, 1);
      assert.equal(timers[0].ms, FALLBACK_POLL_MS);

      // Первый тик запускает медленное чтение (> FALLBACK_POLL_MS).
      const tick = timers[0].fn();
      await sleep(0);
      assert.equal(readCalls, 1);
      // Второй тик, пока первый ещё в полёте, не вызывает begin() и не обрывает read.
      timers[0].fn();
      await sleep(0);
      assert.equal(readCalls, 1, 'медленное чтение не прервано следующим тиком');

      releaseSlowRead();
      await tick;
      await sleep(5);
      assert.equal(states[2].marker, 'from-poll');
      assert.equal(states[3], undefined);
    });
  } finally {
    globalThis.setInterval = originalSetInterval;
    globalThis.clearInterval = originalClearInterval;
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
