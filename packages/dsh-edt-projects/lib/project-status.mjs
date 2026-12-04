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

/** Версия схемы снимка: меняется только вместе с формой полей. */
export const STATUS_SCHEMA_VERSION = 1;

/** Максимальная длина текста диагностики в снимке. */
const MAX_DIAGNOSTIC_CHARS = 400;

/** Префиксы, которые маскируются в URL query и userinfo. */
const SECRET_QUERY_KEYS = /^(access_token|token|api[_-]?key|apikey|key|secret|password|sig|signature|auth|authorization|code)$/i;

/**
 * Строгая форма прогресса импорта, которую пишет workspace-run.mjs:
 * `N/total` и необязательный проект после длинного тире.
 */
const IMPORT_DETAIL = /^(\d+)\/(\d+)(?:\s+—\s+(.+))?$/;

const isText = (value) => typeof value === 'string' && value.trim() !== '';
const asText = (value) => (isText(value) ? value.trim() : undefined);

/**
 * Убирает из строки секреты и обрезает длину.
 *
 * Маскируются: bearer/basic-схемы, `key=value` для чувствительных имён,
 * `${credential:...}`-шаблоны и userinfo в URL. Стек-трейсы и многострочные
 * простыни отбрасываются целиком до первой пустой строки: панели нужен
 * человеческий текст, а не трасса.
 */
export function sanitizeDiagnostic(value) {
  const raw = typeof value === 'string' ? value : value instanceof Error ? value.message : '';
  if (!isText(raw)) return undefined;
  const firstBlock = raw.split(/\r?\n\s*\r?\n/)[0] ?? raw;
  const singleLine = firstBlock.replace(/\s+/g, ' ').trim();
  if (singleLine === '') return undefined;
  const masked = singleLine
    .replace(/\$\{credential:[^}]*\}/gi, '${credential:***}')
    .replace(/\b(bearer|basic)\s+[A-Za-z0-9._~+/-]+=*/gi, '$1 ***')
    .replace(
      /\b(access[_-]?token|refresh[_-]?token|token|api[_-]?key|apikey|secret|password|authorization|auth)\b(\s*[=:]\s*)(?!bearer\b|basic\b|\*\*\*)("[^"]*"|'[^']*'|[^\s,;]+)/gi,
      '$1$2***',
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
    const queryKeys = [...new URL(raw).searchParams.keys()];
    const hadSecretQuery = queryKeys.some((key) => SECRET_QUERY_KEYS.test(key));
    const base = url.toString();
    return hadSecretQuery ? `${base.replace(/\/$/, '')}` : base;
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
  const worktree = repositories.find((repo) => repo?.isWorktree === true) ?? repositories[0];
  return {
    kind:
      workspace?.state === 'worktree'
        ? 'linked-worktree'
        : repositories.length === 0
          ? 'no-repository'
          : 'main-checkout',
    cwd: asText(context?.cwd),
    ...(asText(context?.workspace?.root) === undefined ? {} : { root: context.workspace.root }),
    ...(asText(context?.workspace?.mainRoot) === undefined ? {} : { mainRoot: context.workspace.mainRoot }),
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

  const health =
    workspace.status === 'ready' ? 'ready' : workspace.status === 'starting' ? 'unknown' : 'not-ready';

  return {
    process,
    health,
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
    ...(warning === undefined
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
    ...(sanitizeDiagnostic(entry?.error) === undefined
      ? {}
      : { error: sanitizeDiagnostic(entry.error) }),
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
            message: 'Нет живого агента для этой сессии: соединение и число инструментов неизвестны.',
          },
          ...diagnostics,
        ]
      : diagnostics,
    capabilities: { commands: [] },
  };
}
