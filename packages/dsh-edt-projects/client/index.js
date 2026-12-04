// Панель состояния 1С: launcher в боковой навигации и страница в main.
//
// Регистрация только через слоты DSH; runtime-импортов Harness Client-пакетов
// нет, кроме `react` из таблицы загрузчика. Данные приходят из своего
// Remote-контракта, состояние навигации — из root-хуков слотов (`sessions`,
// `workspaces`, `panelInfo`), поэтому чужие UI-пакеты не импортируются.
//
// Панель read-only: здесь нет ни одного вызова, меняющего окружение.

import React from 'react';
import { useProjectStatus } from './useProjectStatus.js';
import { EdtStatusPage } from './components/EdtStatusPage.jsx';
import { EdtStatusIcon } from './components/EdtStatusIcon.jsx';
import { createTranslator, en, ru } from './locales.js';
import { currentTarget, sessionOptionsOf } from './target.js';

const h = React.createElement;

/** Namespace панели в локали DSH. */
export const NS = 'edtStatus';

/** Идентификатор панели: одинаковый в sidebar.panellist и main. */
export const PANEL_ID = 'edt-status';

/** Сервисы, без которых панель не работает. */
export const inject = ['slots', 'locale', 'remote', 'remote.edtStatus'];

/**
 * Регистрирует панель и её страницу.
 * @param ctx - браузерный Cordis Context.
 */
export function apply(ctx) {
  // Стиль собирается в lib/client.js и устанавливается один раз на странице.
  globalThis.__dshEdtPanelStyle?.();
  ctx.effect(() => ctx.locale.register(NS, { en, ru }), 'edt-status: dictionaries');

  ctx.slots.inject('sidebar.panellist', () =>
    ctx.slots.register(
      {
        name: 'sidebar.panellist',
        id: PANEL_ID,
        order: 40,
        label: () => ctx.locale.bind(NS)('panel'),
        locale: NS,
      },
      EdtStatusIcon,
    ),
  );

  ctx.slots.inject('main', () =>
    ctx.slots.register(
      {
        name: 'main',
        key: PANEL_ID,
        locale: NS,
        // Namespace Remote приходит замыканием: странице не нужен ни Context,
        // ни чужие сервисы.
        inject: () => ({ remote: ctx.remote }),
      },
      EdtStatusPanel,
    ),
  );
}

/**
 * Страница панели.
 *
 * `usePanelInfo`, `useSessions`, `useWorkspaces` — root standard hooks: это
 * контрактный способ читать навигацию без импорта чужих UI-пакетов.
 */
function EdtStatusPanel(props) {
  const { t: translate, usePanelInfo, useSessions, useWorkspaces, remote } = props;
  const activePanelId = usePanelInfo((info) => info.activePanelId);
  const translator = createTranslator(translate ?? ((key) => key));

  const sessions = useSessions((state) => state);
  const workspaces = useWorkspaces((state) => state);
  const initialTarget = React.useMemo(() => currentTarget(sessions, workspaces), [sessions, workspaces]);

  const { target, status, error, loading, refresh, selectTarget } = useProjectStatus({
    remote,
    active: activePanelId === PANEL_ID,
    initialTarget,
  });

  const workspaceOptions = React.useMemo(
    () => workspaces.items.map((item) => ({ id: item.workspaceId, title: item.title, path: item.path })),
    [workspaces],
  );
  const sessionOptions = React.useMemo(
    () => sessionOptionsOf(sessions, workspaces, target?.workspaceId),
    [sessions, workspaces, target?.workspaceId],
  );

  return h(EdtStatusPage, {
    t: translator,
    status,
    error,
    loading,
    target,
    workspaces: workspaceOptions,
    sessions: sessionOptions.items,
    sessionsPhase: sessionOptions.phase,
    onRefresh: refresh,
    onSelectTarget: selectTarget,
  });
}
