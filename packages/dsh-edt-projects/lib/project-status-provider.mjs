// Поставщик снимка для панели: сводит существующие чтения плагина в ProjectStatus.
//
// Модуль не знает, как читать файлы состояния и как монтировать серверы — он
// получает это портом (адаптером из lib/index.js). Так правила остаются в
// одном месте, а снимок можно тестировать без процессов и без файловой системы.
//
// Контракт порта:
//   projectContextForCwd(cwd) -> { cwd, repositories, effective, activation, workspace, workspaceOverride? }
//   describeWorkspace(plan, deps) -> описание окружения (см. lib/index.js)
//   configuredEntries(context) -> [{ name, state, configured, transport, root, endpoint }]
//   liveServerRows(agent, deps, workspace) -> строки snapshot() для живого агента;
//     уже прочитанное описание `workspace` (или его ошибка) передаётся внутрь,
//     чтобы повторное чтение EDT не обнуляло строки остальных серверов
//   logsDirOf(workspace) -> каталог логов
//   alive(pid, images?) -> признак живого процесса

import { buildProjectStatus } from './project-status.mjs';
import { resolvePanelTarget } from './target-resolve.mjs';

/**
 * Собирает ProjectStatus для выбранной цели.
 *
 * Ничего не монтирует, не запускает и не возобновляет. Ошибки отдельных
 * источников превращаются в diagnostics, а не в отказ панели.
 * @param target - `{ workspaceId, sessionId }`.
 * @param ports - адаптер к существующим чтениям плагина.
 * @param options - `{ now, deps }` для подмены времени и проверки живости в тестах.
 * @returns ProjectStatus.
 * @throws {TargetError} только когда цель не разрешается.
 */
export async function readProjectStatus(target, ports, options = {}) {
  const resolved = await resolvePanelTarget(target, {
    workspaceRegistry: ports.workspaceRegistry,
    agents: ports.agents,
    sessionPersistence: ports.sessionPersistence,
    sessionProjections: ports.sessionProjections,
    cwdOf: ports.cwdOf,
    signal: options.signal,
  });

  const diagnostics = [];
  let context;
  try {
    context = ports.projectContextForCwd(resolved.cwd, resolved.agent);
  } catch (error) {
    diagnostics.push({
      source: 'config',
      kind: 'error',
      message: error instanceof Error ? error.message : String(error),
    });
    context = { cwd: resolved.cwd, repositories: [], activation: { enabled: false, reason: 'not-selected' } };
  }

  let workspace;
  try {
    // Порт может быть асинхронным (например, из-за HTTP-пробы `/health`).
    workspace = await ports.describeWorkspace(context.workspace, { alive: options.alive ?? ports.alive });
  } catch (error) {
    diagnostics.push({
      source: 'workspace',
      kind: 'error',
      message: error instanceof Error ? error.message : String(error),
    });
    workspace = { state: 'error', reason: 'read-failed' };
  }

  let servers;
  try {
    servers = resolved.agent === undefined
      ? ports.configuredEntries(context)
      : ports.liveServerRows(resolved.agent, options.alive ?? ports.alive, workspace);
  } catch (error) {
    diagnostics.push({
      source: 'servers',
      kind: 'error',
      message: error instanceof Error ? error.message : String(error),
    });
    servers = [];
  }

  if (Array.isArray(context.effective?.errors)) {
    for (const message of context.effective.errors) {
      diagnostics.push({ source: 'config', kind: 'warning', message });
    }
  }

  return buildProjectStatus({
    target: resolved,
    workspaceTitle: resolved.workspace?.title,
    sessionCwd: resolved.cwd,
    context,
    activation: context.activation,
    workspace,
    servers,
    liveAgent: resolved.live,
    diagnostics,
    deps: { logsDirOf: ports.logsDirOf, alive: options.alive ?? ports.alive },
  });
}

/**
 * Признак изменения снимка: панель не должна перерисовываться на каждый шум
 * файловой системы, но обязана замечать любой видимый факт.
 * @param left - предыдущий снимок.
 * @param right - новый снимок.
 * @returns true, когда видимые данные различаются.
 */
export function statusChanged(left, right) {
  if (left === undefined || right === undefined) return true;
  return JSON.stringify(comparable(left)) !== JSON.stringify(comparable(right));
}

/** Производные времени чтения поля, не являющиеся новым фактом о проекте. */
const READ_TIME_FIELDS = new Set(['readAt', 'dataUpdatedAt', 'elapsedMs', 'updatedAgoMs']);

function comparable(value) {
  if (Array.isArray(value)) return value.map(comparable);
  if (value === null || typeof value !== 'object') return value;
  return Object.fromEntries(
    Object.entries(value)
      .filter(([key]) => !READ_TIME_FIELDS.has(key))
      .map(([key, entry]) => [key, comparable(entry)]),
  );
}
