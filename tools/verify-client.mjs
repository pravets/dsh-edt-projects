// Проверка собранного клиента и контракта без браузера и без профиля.
//
// Запускается в Node: подменяет window/__ModuleLoader__/document и проверяет,
// что модуль регистрирует именно те слоты, которые нужны панели, и что при
// активации он не вызывает ничего, меняющего окружение.
//
// Запуск: node tools/verify-client.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const clientFile = join(root, 'packages', 'dsh-edt-projects', 'lib', 'client.js');
const remoteFile = join(root, 'packages', 'dsh-edt-projects', 'lib', 'remote.js');

/** Минимальная заглушка React: панель не рендерится, проверяется регистрация. */
const reactStub = {
  createElement: (type, props, ...children) => ({ type, props, children }),
  Fragment: Symbol('Fragment'),
  useCallback: (fn) => fn,
  useEffect: () => {},
  useMemo: (fn) => fn(),
  useRef: (value) => ({ current: value }),
  useState: (value) => [typeof value === 'function' ? value() : value, () => {}],
};

/** Заглушки внешних модулей, которые обычно отдаёт загрузчик. */
const modules = {
  react: reactStub,
  'react/jsx-runtime': { jsx: reactStub.createElement, jsxs: reactStub.createElement, Fragment: reactStub.Fragment },
  zod: (await import('zod')),
  // Контракт монтируется через настоящий createTypertRemoteInfo, поэтому
  // подставляем реальную реализацию, а не заглушку.
  '@deepseek-ai/dsh-typert-protocol/remote-info': await import(
    '@deepseek-ai/dsh-typert-protocol/remote-info'
  ),
};

const results = [];
const ok = (message) => results.push({ level: 'ok', message });
const fail = (message) => results.push({ level: 'fail', message });

// --- клиент ---------------------------------------------------------------
/** Собирает контекст-заглушку и запускает apply() собранного модуля. */
function loadClient() {
  const registered = [];
  const effects = [];
  /** Контракты, реально переданные в ctx.remote.$mount(). */
  const mounted = [];
  /** Типы вкладок правой колонки. */
  const tabTypes = [];
  /** Вкладки, открытые кнопкой входа. */
  const openedTabs = [];
  /** Имена зависимостей каждого вложенного ctx.inject([...]). */
  const nestedScopes = [];
  /** Колбэк инъекции слота: возвращает функцию-регистратор. */
  const ctx = {
    locale: {
      register: (ns, dictionaries) => {
        assert.equal(ns, 'edtStatus');
        assert.equal(typeof dictionaries.en, 'object');
        assert.equal(typeof dictionaries.ru, 'object');
        return () => {};
      },
      bind: () => (key) => key,
    },
    slots: {
      inject: (name, callback) => {
        registered.push({ name, callback });
        return () => {};
      },
      register: (options) => {
        registered.push({ options });
        return () => {};
      },
    },
    effect: (fn) => {
      effects.push(fn);
      return () => {};
    },
    // Вложенный scope после $mount: сюда регистрируется всё, что читает
    // remote.edtStatus. Заглушка сразу отдаёт Context с тем же набором тестовых
    // сервисов, чтобы проверить, что регистрация действительно произошла.
    inject: (names, callback) => {
      nestedScopes.push(names);
      const inner = {
        ...ctx,
        inject: () => ({ dispose: async () => {}, then: (resolve) => Promise.resolve().then(resolve) }),
      };
      callback(inner);
      return { dispose: async () => {}, then: (resolve) => Promise.resolve().then(() => resolve()) };
    },
    // Правая колонка: панель регистрирует тип вкладки и открывает её по kind.
    sidebarRightTabs: {
      register: (definition) => {
        tabTypes.push(definition);
        return () => {};
      },
    },
    sidebarRight: {
      mounted: {
        getSnapshot: () => undefined,
        subscribe: () => () => {},
      },
      openTab: (kind) => {
        openedTabs.push(kind);
      },
    },
    sessions: {},
    workspaces: {},
    layout: {},
    // Всё, что меняет окружение, панель не должна даже трогать.
    remote: {
      // Монтирование контракта: без него remote.edtStatus не появится, и
      // Cordis никогда не вызовет apply(). Именно эта связка и ломалась.
      $mount: async (contribution) => {
        mounted.push(contribution);
        return () => {};
      },
      edtStatus: {
        read: async () => {
          throw new Error('read не должен вызываться при загрузке модуля');
        },
        follow: () => {
          throw new Error('follow не должен вызываться при загрузке модуля');
        },
      },
    },
  };

  let factory;
  /** Стили, реально добавленные в head: проверяем, что apply их установил. */
  const appended = [];
  const documentStub = {
    head: {
      appendChild(element) {
        appended.push(element);
      },
    },
    getElementById: (id) => appended.find((element) => element.id === id) ?? null,
    createElement: () => ({ id: '', textContent: '' }),
  };
  globalThis.window = {
    __ModuleLoader__: {
      load: ({ id, factory: made }) => {
        assert.equal(id, 'dsh-edt-projects');
        factory = made;
      },
    },
  };
  globalThis.document = documentStub;

  // Выполняем файл как браузер: он сам вызывает loader.load.
  const code = readFileSync(clientFile, 'utf8');
  new Function('window', 'document', 'globalThis', code)(globalThis.window, documentStub, globalThis);

  assert.equal(typeof factory, 'function', 'загрузчик не получил factory');
  const exports = factory((name) => {
    const module = modules[name];
    if (module === undefined) throw new Error(`неизвестный внешний модуль: ${name}`);
    return module;
  });
  return { exports, registered, effects, ctx, appended, mounted, tabTypes, openedTabs, nestedScopes };
}

try {
  const { exports, registered, effects, ctx, appended, mounted, tabTypes, nestedScopes } = loadClient();
  assert.equal(typeof exports.apply, 'function');
  ok('клиент экспортирует apply()');

  const inject = exports.inject ?? [];
  assert.ok(inject.includes('slots'), 'slots обязателен');
  assert.ok(inject.includes('remote'), 'remote нужен для $mount');
  // remote.<ns> НЕЛЬЗЯ объявлять на верхнем уровне: namespace появляется только
  // после $mount, поэтому зависимость никогда не удовлетворится, и apply() не
  // вызовется. Ровно это и давало «cannot get property remote.edtStatus
  // without inject». Официальный action-cards делает так же.
  const foreignNamespaces = inject.filter((name) => name.startsWith('remote.'));
  assert.equal(
    foreignNamespaces.length,
    0,
    `inject верхнего уровня содержит ${foreignNamespaces.join(', ')}: namespace не существует до $mount`,
  );
  ok(`inject: ${inject.join(', ')}`);

  // apply() асинхронный: он дожидается $mount контракта, иначе страница
  // отрендерится раньше появления remote.edtStatus.
  await exports.apply(ctx);

  // Исполняем зарегистрированные эффекты и ждём их завершения: проверка $mount
  // не должна зависеть от того, какая ветка inject сработала при apply().
  for (const effect of effects) {
    const cleanup = effect();
    if (typeof cleanup === 'function') await cleanup();
  }

  // Вложенный scope обязан создаваться ПОСЛЕ монтирования контракта.
  assert.equal(mounted.length, 1, 'контракт не смонтирован через $mount ровно один раз');
  assert.equal(mounted[0]?.package, 'dsh-edt-projects', '$mount получил чужой контракт');
  assert.ok(
    nestedScopes.some((names) => names.includes('remote.edtStatus')),
    'слоты не зарегистрированы в scope с remote.edtStatus',
  );
  ok(`вложенный scope: ${nestedScopes.map((names) => names.join('+')).join(', ')}`);
  // Инъекции слотов выполняются их владельцами; здесь вызываем сразу, чтобы
  // проверить, что зарегистрировано.
  for (const entry of registered) entry.callback?.();

  // Стиль обязан оказаться в DOM: имя установщика в обёртке и в apply() —
  // единственная связь, и разошедшееся имя раньше проходило молча.
  const style = appended.find((element) => element.id === 'dsh-edt-projects-panel');
  assert.ok(style, 'apply() не установил лист стилей панели');
  assert.ok(style.textContent.includes('.edt-page'), 'лист стилей пуст или без классов панели');
  ok(`стиль установлен: ${style.textContent.length} байт`);

  const slotted = registered.filter((item) => item.options !== undefined).map((item) => item.options);
  const panellist = slotted.find((options) => options.name === 'sidebar.panellist');
  const tabBody = slotted.find((options) => options.name === 'sidebar.right.pane.tab');
  assert.ok(panellist, 'нет регистрации sidebar.panellist');
  assert.ok(tabBody, 'нет регистрации sidebar.right.pane.tab');
  // Панель живёт в правой колонке, привязанной к чату, а не занимает main.
  assert.equal(slotted.some((options) => options.name === 'main'), false, 'панель не должна занимать main');
  assert.equal(tabBody.key, 'dsh-edt-projects');
  assert.ok(typeof panellist.label === 'function', 'у панели нет метки');
  ok(`слоты: sidebar.panellist + sidebar.right.pane.tab, id=${tabBody.key}`);

  // Стиль устанавливается один раз и не падает без DOM.
  const effectsText = effects.map((fn) => fn.toString()).join('\n');
  assert.ok(effects.length > 0, 'apply не зарегистрировал эффектов');
  ok(`эффектов зарегистрировано: ${effects.length}`);

  // Модуль обязан работать на таблице загрузчика: любой require вне неё
  // валит загрузку панели целиком. Именно это случилось с
  // @deepseek-ai/dsh-typert-protocol/remote-info.
  const allowedRequires = new Set([
    'react',
    'react/jsx-runtime',
    'react-dom',
    'zod',
    '@deepseek-ai/cordis',
  ]);
  const bundle = readFileSync(clientFile, 'utf8');
  const required = [...bundle.matchAll(/require\("([^"]+)"\)/g)].map((match) => match[1]);
  for (const specifier of new Set(required)) {
    assert.equal(
      allowedRequires.has(specifier),
      true,
      `require("${specifier}") вне таблицы модулей браузера — загрузка упадёт`,
    );
  }
  ok(`внешние модули только из таблицы: ${[...new Set(required)].join(', ')}`);

  // Никаких вызовов окружения при активации. Ищем вызовы, а не упоминания:
  // строка «Overridden by edt_workspace root» — это текст подсказки.
  //
  // `unmount()`/`mount()` со своим контрактом — это освобождение собственного
  // Remote-подключения, а не запуск или остановка EDT: запрещаем только вызовы
  // агентских инструментов и серверов.
  const forbiddenCalls = [
    /\.edt_pin\s*\(/,
    /\.edt_workspace\s*\(/,
    /\.edt_reload\s*\(/,
    /\bensureWorkspace\s*\(/,
    /\bmountServer\s*\(/,
    /\bunmountServer\s*\(/,
    /\breloadServer\s*\(/,
    /\.edt_servers\s*\(\s*\{?\s*(?:action|operation)/,
  ];
  for (const pattern of forbiddenCalls) {
    assert.equal(pattern.test(bundle), false, `клиент содержит вызов, меняющий окружение: ${pattern}`);
  }
  ok('клиент не вызывает действий, меняющих окружение');
} catch (error) {
  fail(`клиент: ${error instanceof Error ? error.message : String(error)}`);
}

// --- контракт ./remote ----------------------------------------------------
try {
  const remoteCode = readFileSync(remoteFile, 'utf8');
  assert.match(remoteCode, /createTypertRemoteInfo/);
  const mod = await import(pathToFileURL(remoteFile));
  const info = mod.default ?? mod.TYPERT_REMOTE;
  assert.ok(info, 'нет default-экспорта контракта');
  assert.equal(info.package, 'dsh-edt-projects');
  assert.ok(Array.isArray(info.descriptors));
  const endpoints = info.descriptors.map((descriptor) => `${descriptor.namespace}/${descriptor.method}`).sort();
  assert.deepEqual(endpoints, ['edtStatus/follow', 'edtStatus/read']);
  for (const descriptor of info.descriptors) {
    for (const parameter of descriptor.parameters) {
      assert.equal(parameter.codec.mode, 'strict', `${descriptor.method}:${parameter.name} не strict`);
      assert.equal(typeof parameter.strictCodec?.create, 'function', `${descriptor.method}:${parameter.name} без strictCodec`);
      assert.ok(parameter.strictCodec.jsonSchema, `${descriptor.method}:${parameter.name} без jsonSchema`);
      const strictParser = descriptor.input({ strict: true }).create();
      assert.equal(strictParser.safeParse({ request: { workspaceId: 'w1', sessionId: 's1' } }).success, true);
      assert.equal(strictParser.safeParse({ request: { workspaceId: 'w1', sessionId: 's1', extra: 1 } }).success, false);
    }
    assert.equal(descriptor.result.mode, 'strict');
    assert.ok(descriptor.result.jsonSchema, `${descriptor.method}: результат без jsonSchema`);
  }
  ok(`контракт: ${endpoints.join(', ')}; все кодеки strict, strictCodec и jsonSchema на месте`);
} catch (error) {
  fail(`контракт: ${error instanceof Error ? error.message : String(error)}`);
}

for (const item of results) {
  console.log(`  ${item.level === 'ok' ? 'ok  ' : 'FAIL'} ${item.message}`);
}
const failures = results.filter((item) => item.level === 'fail');
if (failures.length > 0) {
  console.error(`\nПроверка клиента: ${failures.length} замечание(й).`);
  process.exitCode = 1;
} else {
  console.log(`\nПроверка клиента: без замечаний (${results.length} проверок).`);
}
