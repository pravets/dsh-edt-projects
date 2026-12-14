// Безопасный JSON-снимок состояния 1С-проекта для панели и для агентских
// инструментов.
//
// Модуль намеренно ничего не запускает и не монтирует: он только читает уже
// существующие источники (contextFor/describeWorkspace/stateOf/readProgress и
// карты смонтированных серверов) и перекладывает их в плоский контракт.
// Побочная нейтральность — не соглашение, а проверяемое свойство: тесты
// подменяют операции ядра на бросающие заглушки.
//
// Вторая задача — не отдать наружу секреты. Всё, что приходит из настроек
// (headers, env, tokens, credential-шаблоны) в снимок не попадает вообще;
// произвольные сообщения ошибок проходят через sanitizeDiagnostic().

import { STATUS_SCHEMA_VERSION } from '../client/status-schema.js';

export { STATUS_SCHEMA_VERSION };

/**
 * Строгая форма прогресса импорта, которую пишет workspace-run.mjs:
 * `N/total` и необязательный проект после длинного тире.
 */
const IMPORT_DETAIL = /^(\d+)\/(\d+)(?:\s+—\s+(.+))?$/;

const isText = (value) => typeof value === 'string' && value.trim() !== '';
const asText = (value) => (isText(value) ? value.trim() : undefined);

const MAX_DIAGNOSTIC_CHARS = 400;

/** Ключи чувствительных полей, значения которых маскируются в тексте ошибок. */
const SECRET_FIELD_NAMES =
  'access[_-]?token|refresh[_-]?token|token|api[_-]?key|api[_-]?secret|apikey|secret|password|passwd|pwd|authorization|auth|credential|private[_-]?key|client[_-]?secret';

/**
 * Убирает из строки секреты и обрезает длину.
 *
 * Маскируются: bearer/basic-схемы, `key=value` и JSON `"key":"value"` для
 * чувствительных имён, `${credential:...}`-шаблоны и userinfo в URL.
 * Многострочные простыни и кадры стека (`at fn (…)`) отбрасываются: панели
 * нужен человеческий текст, а не трасса.
 */
export function sanitizeDiagnostic(value) {
  const raw = typeof value === 'string' ? value : value instanceof Error ? value.message : '';
  if (!isText(raw)) return undefined;
  const firstBlock = raw.split(/\r?\n\s*\r?\n/)[0] ?? raw;
  const singleLine = firstBlock.replace(/\s+/g, ' ').trim();
  if (singleLine === '') return undefined;
  const withoutStack = singleLine.replace(/\s+at\s+\S.*$/, '').trim() || singleLine;
  const masked = withoutStack
    .replace(/\$\{credential:[^}]*\}/gi, '${credential:***}')
    .replace(/\b(bearer|basic)\s+[A-Za-z0-9._~+/-]+=*/gi, '$1 ***')
    .replace(
      new RegExp(
        `(["']?)(\\b(?:${SECRET_FIELD_NAMES})\\b)\\1(\\s*[=:]\\s*)(?!bearer\\b|basic\\b|\\*\\*\\*)("[^"]*"|'[^']*'|[^\\s,;]+)`,
        'gi',
      ),
      (_match, quote, name, separator) =>
        `${quote}${name}${quote}${separator}${separator.includes(':') ? '"***"' : '***'}`,
    )
    .replace(/\/\/([^/?#\s@]+)@/g, '//***@');
  return masked.length > MAX_DIAGNOSTIC_CHARS ? `${masked.slice(0, MAX_DIAGNOSTIC_CHARS - 1)}…` : masked;
}

/**
 * Безопасное представление MCP-endpoint: без query, userinfo и фрагмента
 * строки подключения.
 */
export function sanitizeEndpoint(value) {
  const raw = asText(value);
  if (raw === undefined) return undefined;
  try {
    const url = new URL(raw);
    url.username = '';
    url.password = '';
    url.search = '';
    url.hash = '';
    // В пути тоже могут быть `token=...` или JSON-фрагменты.
    let decodedPath = url.pathname;
    try {
      decodedPath = decodeURIComponent(decodedPath);
    } catch {
      // Некорректный percent-encoding в пути — маскируем исходный текст.
    }
    const maskedPath = sanitizeDiagnostic(decodedPath) ?? '/';
    url.pathname = maskedPath.split('/').map((segment) => encodeURIComponent(segment)).join('/');
    return url.toString();
  } catch {
    // stdio-команды и относительные пути не URL: показываем как есть, но с
    // маскировкой секретных фрагментов.
    return sanitizeDiagnostic(raw);
  }
}

/**
 * Разбирает detail фазы импорта. Возвращает undefined, если текст не той
 * формы: панель не должна вычислять «примерный» прогресс.
 */
export function parseImportDetail(detail) {
  const raw = asText(detail);
  if (raw === undefined) return undefined;
  const match = IMPORT_DETAIL.exec(raw);
  if (match === null) return undefined;
  const current = Number.parseInt(match[1], 10);
  const total = Number.parseInt(match[2], 10);
  if (!Number.isInteger(current) || !Number.isInteger(total) || total <= 0) return undefined;
  const project = asText(match[3]);
  return {
    current: Math.min(Math.max(current, 0), total),
    total,
    ...(project === undefined ? {} : { project: sanitizeDiagnostic(project) }),
  };
}

/** Читает дату из существующего поля и возвращает миллисекунды или undefined. */
export function parseInstant(value) {
  const raw = asText(value);
  if (raw === undefined) return undefined;
  const parsed = Date.parse(raw);
  return Number.isNaN(parsed) ? undefined : parsed;
}

/** Секунды от момента до readAt; отрицательные значения обрезаются. */
export function elapsedSince(since, readAtMs) {
  const started = parseInstant(since);
  if (started === undefined || !Number.isFinite(readAtMs)) return undefined;
  return Math.max(0, Math.round((readAtMs - started) / 1000));
}

/**
 * Описание одной причины включённости для человека.
 * Причины приходят из activationFor: enabled/disabled/project-file/allowlist.
 */
export function activationDisplay(activation) {
  const reason = asText(activation?.reason) ?? 'not-selected';
  return {
    enabled: activation?.enabled === true,
    reason,
    ...(asText(activation?.entry) === undefined ? {} : { entry: activation.entry.trim() }),
    inherited: activation?.inherited === true,
  };
}

/** Собирает секцию маршрута: это worktree или основной checkout, где EDT. */
export function routeSection(context, workspace, deps = {}) {
  const repositories = Array.isArray(context?.repositories) ? context.repositories : [];
  const worktree = repositories.find((repo) => repo?.isWorktree === true);
  const selected = worktree ?? repositories[0];
  return {
    kind:
      repositories.length === 0
        ? 'no-repository'
        : selected?.isWorktree === true
          ? 'linked-worktree'
          : 'main-checkout',
    cwd: asText(context?.cwd),
    ...(asText(context?.workspace?.root) === undefined ? {} : { root: context.workspace.root }),
    ...(asText(context?.workspace?.mainRoot ?? worktree?.mainRoot) === undefined
      ? {}
      : { mainRoot: context?.workspace?.mainRoot ?? worktree.mainRoot }),
    workspaceOverride: context?.workspaceOverride === true,
    workspace: {
      state: workspace?.state ?? 'off',
      ...(workspace?.status === undefined ? {} : { status: workspace.status }),
      ...(workspace?.reason === undefined ? {} : { reason: workspace.reason }),
      ...(asText(workspace?.message) === undefined ? {} : { message: sanitizeDiagnostic(workspace.message) }),
      ...(asText(workspace?.buildDir) === undefined ? {} : { buildDir: workspace.buildDir }),
      ...(asText(workspace?.wsDir) === undefined ? {} : { wsDir: workspace.wsDir }),
      ...(asText(workspace?.wsName) === undefined ? {} : { wsName: workspace.wsName }),
      ...(asText(workspace?.buildDir) === undefined ? {} : { logsDir: deps.logsDirOf?.(workspace) }),
      ...(Number.isInteger(workspace?.port) ? { port: workspace.port } : {}),
      ...(Number.isInteger(workspace?.pid) ? { pid: workspace.pid } : {}),
      ...(asText(workspace?.startedAt) === undefined ? {} : { startedAt: workspace.startedAt }),
    },
    repositories: repositories.map((repo) => ({
      root: asText(repo.root),
      ...(asText(repo.mainRoot) === undefined ? {} : { mainRoot: repo.mainRoot }),
      isWorktree: repo.isWorktree === true,
    })),
  };
}

/**
 * Секция EDT: процесс, health и наличие tools — три независимых факта.
 * `process` берётся из живого pid, `health` — из маркера готовности/пробы,
 * `dataUpdatedAt` — когда панель последний раз успешно прочитала файлы.
 */
export function edtSection(workspace, servers, readAtIso, deps = {}) {
  if (workspace?.state !== 'worktree') {
    return {
      process: 'unknown',
      health: 'unknown',
      warnings: [],
      ...(workspace?.state === 'off' ? { reason: workspace?.reason } : {}),
    };
  }
  const phase = asText(workspace.phase);
  const sinceMs = parseInstant(workspace.since);
  const updatedMs = parseInstant(workspace.updated);
  const readAtMs = parseInstant(readAtIso);
  const importProgress = phase === 'importing' ? parseImportDetail(workspace.detail) : undefined;
  const warning = workspace.warning;
  const edtServer = Array.isArray(servers) ? servers.find((server) => server.name === 'edt') : undefined;

  // Живость процесса утверждается только после проверки `alive`. Без неё
  // наличие pid означает «процесс был запущен», а не «работает сейчас»:
  // иначе панель выдавала бы догадку за факт.
  const aliveCheck = typeof deps.alive === 'function';
  const process = !aliveCheck
    ? workspace.pid !== undefined || workspace.status === 'starting'
      ? 'unknown'
      : 'not-running'
    : workspace.pid !== undefined
      ? deps.alive(workspace.pid) === true
        ? 'alive'
        : 'not-running'
      : workspace.status === 'starting'
        ? 'unknown'
        : 'not-running';

  // Готовность `/health` — результат свежей HTTP-пробы, а не ready-маркера
  // на диске: EDT мог перестать отвечать после записи маркера. Маркер
  // сохраняется отдельным фактом `markerReady`.
  const health = workspace.healthProbe === true
    ? 'ready'
    : workspace.healthProbe === false
      ? 'not-ready'
      : 'unknown';

  return {
    process,
    health,
    ...(typeof workspace.markerReady === 'boolean' ? { markerReady: workspace.markerReady } : {}),
    ...(servers === undefined ? {} : { tools: edtServer?.tools }),
    ...(phase === undefined ? {} : { phase }),
    ...(asText(workspace.since) === undefined ? {} : { since: workspace.since }),
    ...(asText(workspace.updated) === undefined ? {} : { updated: workspace.updated }),
    ...(sinceMs === undefined || readAtMs === undefined
      ? {}
      : { elapsedMs: Math.max(0, readAtMs - sinceMs) }),
    ...(updatedMs === undefined || readAtMs === undefined
      ? {}
      : { updatedAgoMs: Math.max(0, readAtMs - updatedMs) }),
    ...(asText(workspace.detail) === undefined ? {} : { detail: sanitizeDiagnostic(workspace.detail) }),
    ...(importProgress === undefined ? {} : { import: importProgress }),
    ...(Number.isInteger(workspace.imported) ? { importedCount: workspace.imported } : {}),
    ...(warning == null
      ? {}
      : {
          memoryWarning: {
            ...(Number.isFinite(warning.used) ? { usedMb: warning.used } : {}),
            ...(Number.isFinite(warning.total) ? { totalMb: warning.total } : {}),
            ...(asText(warning.text) === undefined ? {} : { text: sanitizeDiagnostic(warning.text) }),
          },
        }),
    warnings: Array.isArray(workspace.warnings)
      ? workspace.warnings.map((line) => sanitizeDiagnostic(line)).filter(Boolean)
      : [],
    dataUpdatedAt: readAtIso,
  };
}

/**
 * Секция серверов. `entries` — уже собранные ядром безопасные записи;
 * сюда попадает только allowlist полей, поэтому raw-настройки протечь не
 * могут даже при будущих правках ядра.
 */
export function serversSection(entries) {
  if (!Array.isArray(entries)) return [];
  return entries.map((entry) => ({
    name: asText(entry?.name) ?? 'unknown',
    configured: entry?.configured !== false,
    state: asText(entry?.state) ?? 'unknown',
    scope: asText(entry?.scope) ?? 'unavailable',
    ...(asText(entry?.transport) === undefined ? {} : { transport: entry.transport }),
    ...(asText(entry?.root) === undefined ? {} : { root: entry.root }),
    ...(sanitizeEndpoint(entry?.endpoint) === undefined ? {} : { endpoint: sanitizeEndpoint(entry.endpoint) }),
    ...(Number.isInteger(entry?.tools) ? { tools: entry.tools } : {}),
    ...(asText(entry?.connection) === undefined ? {} : { connection: entry.connection }),
    ...(sanitizeDiagnostic(entry?.error ?? entry?.connectionError) === undefined
      ? {}
      : { error: sanitizeDiagnostic(entry.error ?? entry.connectionError) }),
  }));
}

/**
 * Собирает полный снимок из уже посчитанных секций.
 *
 * Модуль не ходит за данными сам: источники передаёт ядро. Так снимок можно
 * тестировать без файловой системы и без процессов, а ядро остаётся
 * единственным владельцем правил чтения.
 */
export function buildProjectStatus(input) {
  const readAt = new Date();
  const readAtIso = readAt.toISOString();
  const servers = serversSection(input.servers);
  const workspace = input.workspace ?? { state: 'off' };
  const diagnostics = Array.isArray(input.diagnostics)
    ? input.diagnostics
        .map((item) => ({
          source: asText(item?.source) ?? 'plugin',
          kind: asText(item?.kind) ?? 'warning',
          ...(asText(item?.code) === undefined ? {} : { code: item.code.trim() }),
          message: sanitizeDiagnostic(item?.message),
        }))
        .filter((item) => item.message !== undefined)
    : [];

  const route = routeSection(input.context, workspace, input.deps);
  const noLiveAgent = input.liveAgent !== true;

  return {
    schemaVersion: STATUS_SCHEMA_VERSION,
    workspace: {
      id: asText(input.target?.workspaceId),
      title: asText(input.workspaceTitle),
      path: asText(input.sessionCwd) ?? asText(input.context?.cwd),
      sessionId: asText(input.target?.sessionId),
    },
    readAt: readAtIso,
    activation: activationDisplay(input.activation),
    route,
    edt: {
      ...edtSection(workspace, servers, readAtIso, input.deps),
      // Без живого агента ноль tools не означает «сервер не смонтирован»:
      // это отдельное состояние, чтобы панель не врала.
      ...(noLiveAgent ? { toolsKnown: false } : { toolsKnown: true }),
    },
    servers,
    diagnostics: noLiveAgent
      ? [
          {
            source: 'session',
            kind: 'info',
            code: 'no-live-agent',
            message: 'Нет живого агента для этой сессии: соединение и число инструментов неизвестны.',
          },
          ...diagnostics,
        ]
      : diagnostics,
  };
}
