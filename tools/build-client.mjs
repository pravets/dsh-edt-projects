// Сборка браузерной части панели в формат загрузчика DSH.
//
// Официальные клиентские пакеты DSH публикуются как модуль
// `window.__ModuleLoader__.load({ id, factory })`, где зависимости берутся из
// таблицы загрузчика. Здесь тот же формат: отдельная копия React не нужна, а
// бандлер сам отдаёт CommonJS, поэтому ручной трансформации ESM→CJS нет.
//
// Запуск: node tools/build-client.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const bundleDir = join(root, 'packages', 'dsh-edt-projects');
const outFile = join(bundleDir, 'lib', 'client.js');

/** Пакет-владелец клиентского артефакта (id модуля в загрузчике). */
export const CLIENT_MODULE_ID = 'dsh-edt-projects';

/**
 * Зависимости, которые обязана предоставить таблица загрузчика браузера.
 *
 * `@deepseek-ai/dsh-typert-protocol/remote-info` здесь НЕ externals: в таблице
 * модулей его нет (в ней только cordis, react, zod и клиентские пакеты DSH),
 * поэтому ссылка на него валила загрузку панели. Фабрика контракта импортирует
 * только типы, так что она безопасно входит в бандл целиком.
 */
export const EXTERNALS = [
  'react',
  'react/jsx-runtime',
  'react-dom',
  'zod',
  '@deepseek-ai/cordis',
];

/** Собирает lib/client.js. */
export async function buildClient() {
  const { rolldown } = await import('rolldown');
  const bundle = await rolldown({
    input: join(bundleDir, 'client', 'index.js'),
    external: EXTERNALS,
  });
  const { output } = await bundle.generate({ format: 'cjs' });
  const chunk = output.find((item) => item.type === 'chunk');
  if (chunk === undefined) throw new Error('build-client: бандлер не вернул chunk');

  // Стили читаются напрямую: бандлер отбрасывает side-effect import CSS, а
  // панели нужен один стабильный лист на страницу.
  const css = readFileSync(join(bundleDir, 'client', 'styles.css'), 'utf8');
  if (css.trim() === '') throw new Error('build-client: styles.css пуст');

  // Загрузчик вызывает factory(require) и берёт module.exports. Стиль
  // устанавливается отдельной функцией; её имя — единственная связь между
  // обёрткой и кодом панели, поэтому verify-client.mjs проверяет, что после
  // apply() лист действительно появился в DOM.
  const source = [
    'window.__ModuleLoader__.load({',
    `  id: ${JSON.stringify(CLIENT_MODULE_ID)},`,
    '  factory(require) {',
    '    var module = { exports: {} };',
    '    var exports = module.exports;',
    `    var __css = ${JSON.stringify(css)};`,
    '    var __styleId = "dsh-edt-projects-panel";',
    '    function __installPanelStyle() {',
    '      if (typeof document === "undefined") return;',
    '      if (document.getElementById(__styleId) !== null) return;',
    '      var element = document.createElement("style");',
    '      element.id = __styleId;',
    '      element.textContent = __css;',
    '      document.head.appendChild(element);',
    '    }',
    '    exports.__installPanelStyle = __installPanelStyle;',
    '    globalThis.__dshEdtPanelStyle = __installPanelStyle;',
    indent(chunk.code, 4),
    '    return module.exports;',
    '  },',
    '});',
    '',
  ].join('\n');

  mkdirSync(dirname(outFile), { recursive: true });
  writeFileSync(outFile, source, 'utf8');

  // ./remote — тот же контракт, что монтирует клиент. Он собран отдельно,
  // чтобы Host-сборка не тянула браузерный модуль.
  const remoteBundle = await rolldown({
    input: join(bundleDir, 'client', 'contract.js'),
    external: EXTERNALS,
  });
  const remoteOut = (await remoteBundle.generate({ format: 'esm' })).output.find((item) => item.type === 'chunk');
  if (remoteOut === undefined) throw new Error('build-client: контракт не собрался');
  writeFileSync(join(bundleDir, 'lib', 'remote.js'), `${remoteOut.code}\n`, 'utf8');

  return { path: outFile, bytes: Buffer.byteLength(source, 'utf8') };
}

const indent = (text, spaces) =>
  text
    .split('\n')
    .map((line) => (line === '' ? line : `${' '.repeat(spaces)}${line}`))
    .join('\n');

if (process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const result = await buildClient();
  console.log(`client собран: ${result.path} (${result.bytes} байт)`);
}
