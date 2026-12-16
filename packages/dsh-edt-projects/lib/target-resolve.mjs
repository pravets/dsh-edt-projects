// Разрешение цели панели: (workspaceId, sessionId) -> каталог проекта.
//
// Главное правило модуля — не активировать ничего. Стандартный Typert
// Agent lookup и ctx.sessions.get() могут возобновить холодную сессию, поэтому
// здесь читается только:
//   - реестр Workspace (существует ли и принадлежит ли ему сессия);
//   - реестр живых агентов (ctx.agents.get) — без создания;
//   - заголовок сохранённой сессии и кэш проекций (workingDirectory).
//
// Отсутствие живого агента — нормальное состояние, а не ошибка: панель
// показывает его явно и продолжает читать файлы окружения.

import { resolveContextCwd } from './repo.mjs';

/** Ошибка выбора цели: панель показывает её как «проект не найден», не падая. */
export class TargetError extends Error {
  /**
   * @param code - машинный код для UI (workspace-not-found, session-not-in-workspace, ...).
   * @param message - человекочитаемое объяснение.
   */
  constructor(code, message) {
    super(message);
    this.name = 'TargetError';
    this.code = code;
  }
}

/**
 * Каталог сессии по сохранённому заголовку и кэшу проекций.
 *
 * Кэш проекций — fold-ярлык, а не авторитет: значение может отставать, но не
 * бывает из чужого лога. Тело лога не читается, поэтому холодная сессия не
 * активируется. Исходный `header.cwd` и рабочий каталог из кэша сводятся тем
 * же `resolveContextCwd`, что и у живого агента: `cd` в чужой репозиторий
 * проект не переключает, а linked worktree того же проекта — переключает.
 * @returns каталог или undefined, если источников нет.
 */
export function storedSessionCwd(header, deps = {}) {
  if (header === undefined || header === null) return undefined;
  let work;
  const projections = deps.sessionProjections;
  if (projections !== undefined && typeof projections.getProjectionsFromCache === 'function') {
    try {
      const block = projections.getProjectionsFromCache(header, ['workingDirectory'], {
        acceptLowerFormatVersion: true,
      });
      const value = block?.values?.workingDirectory;
      if (typeof value === 'string' && value !== '') work = value;
    } catch {
      // Битый кэш — не повод падать: остаётся заголовок сессии.
    }
  }
  const origin = typeof header.cwd === 'string' && header.cwd !== '' ? header.cwd : undefined;
  if (origin === undefined && work === undefined) return undefined;
  return resolveContextCwd({ origin, work });
}

/**
 * Собирает цель панели.
 *
 * Возвращает `live: true` только когда агент уже существует. Ни одна ветка не
 * создаёт Workspace, сессию или агента.
 * @param request - `{ workspaceId, sessionId }` из Remote-вызова.
 * @param deps - `workspaceRegistry`, `agents`, `sessionPersistence`, `sessionProjections`.
 * @returns `{ workspaceId, sessionId, agent, cwd, live, workspace }`.
 * @throws {TargetError} когда Workspace не существует, сессия ему не принадлежит
 *   или у сессии нет ни живого агента, ни сохранённого каталога.
 */
export async function resolvePanelTarget(request, deps = {}) {
  const workspaceId = typeof request?.workspaceId === 'string' ? request.workspaceId.trim() : '';
  const sessionId = typeof request?.sessionId === 'string' ? request.sessionId.trim() : '';
  if (workspaceId === '') throw new TargetError('bad-request', 'workspaceId is required');
  if (sessionId === '') throw new TargetError('bad-request', 'sessionId is required');

  const registry = deps.workspaceRegistry;
  const workspace = registry?.get?.(workspaceId);
  if (workspace === undefined) {
    throw new TargetError('workspace-not-found', `Workspace ${workspaceId} не зарегистрирован`);
  }
  if (!Array.isArray(workspace.sessionIds) || !workspace.sessionIds.includes(sessionId)) {
    throw new TargetError('session-not-in-workspace', `Сессия ${sessionId} не принадлежит этому Workspace`);
  }

  const agent = deps.agents?.get?.(sessionId);
  if (agent !== undefined) {
    return {
      workspaceId,
      sessionId,
      workspace,
      agent,
      live: true,
      cwd: deps.cwdOf(agent),
    };
  }

  // Живого агента нет: читаем только сохранённый заголовок. `stat` в DSH
  // читает лишь header артефакта и fs.stat, не открывая и не возобновляя сессию.
  let header;
  try {
    header = await deps.sessionPersistence?.stat?.(sessionId, { signal: deps.signal });
  } catch {
    header = undefined;
  }
  const storedHeader = header?.header ?? header;
  const cwd = storedSessionCwd(storedHeader, deps);
  if (typeof cwd !== 'string' || cwd === '') {
    throw new TargetError('session-unavailable', `Сессия ${sessionId} не имеет сохранённого каталога`);
  }

  return { workspaceId, sessionId, workspace, agent: undefined, live: false, cwd };
}
