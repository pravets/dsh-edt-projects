// Выбор цели панели без React.
//
// Отдельный модуль, а не экспорт из client/index.js: index подключает React и
// JSX, и тогда чистую логику нельзя было бы проверить тестами без DOM.

/**
 * Цель текущего разговора: сессия, удерживаемая в main view, и её Workspace.
 *
 * Ничего не открывает и не выбирает — только читает существующее состояние.
 * @param sessions - снимок `ctx.sessions.list`.
 * @param workspaces - снимок `ctx.workspaces.list`.
 * @returns `{ workspaceId, sessionId }` или undefined.
 */
export function currentTarget(sessions, workspaces) {
  if (!Array.isArray(sessions?.ids) || !Array.isArray(workspaces?.items)) return undefined;
  const sessionId = sessions.ids.find((id) => (sessions.byId?.[id]?.retainedBy?.mainView ?? 0) > 0);
  if (sessionId === undefined) return undefined;
  const workspace = workspaces.items.find((item) =>
    Array.isArray(item?.sessionIds) && item.sessionIds.includes(sessionId),
  );
  if (workspace === undefined) return undefined;
  return { workspaceId: workspace.workspaceId, sessionId };
}

/**
 * Сессии выбранного Workspace с человеческими заголовками.
 * @returns `{ items: [{ id, title }], phase }`.
 */
export function sessionOptionsOf(sessions, workspaces, workspaceId) {
  const phase = sessions?.phase;
  if (workspaceId === undefined) return { items: [], phase };
  const workspace = workspaces?.items?.find((item) => item.workspaceId === workspaceId);
  if (workspace === undefined) return { items: [], phase };
  return {
    items: workspace.sessionIds.map((id) => ({
      id,
      title: sessions?.byId?.[id]?.displayTitle ?? id,
    })),
    phase,
  };
}
