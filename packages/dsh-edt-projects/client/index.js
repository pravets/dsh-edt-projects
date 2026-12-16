// Панель состояния 1С в правой колонке DSH, привязанная к текущему чату.
//
// Почему правая колонка, а не раздел навигации: состояние проекта относится к
// сессии, поэтому панель должна открываться рядом с разговором и переключаться
// вместе с ним. Механизм — официальный: тип вкладки регистрируется в
// `sidebarRightTabs`, тело — в keyed-слоте `sidebar.right.pane.tab` с
// `scope: 'session'`. Сессию тело получает как `sessionId` в props, поэтому
// привязка к чату не требует ни собственного селектора, ни чтения навигации.
//
// Панель read-only: здесь нет ни одного вызова, меняющего окружение.

import React from 'react';
import { TYPERT_REMOTE } from './contract.js';
import { useProjectStatus } from './useProjectStatus.js';
import { EdtStatusPage } from './components/EdtStatusPage.jsx';
import { EdtStatusIcon } from './components/EdtStatusIcon.jsx';
import { createTranslator, en, ru } from './locales.js';
import { currentTarget, sessionOptionsOf } from './target.js';

const h = React.createElement;

/** Namespace панели в локали DSH. */
export const NS = 'edtStatus';

/** Kind вкладки правой колонки: имя, которым её открывает пользователь. */
export const PANEL_KIND = 'edt-status';

/**
 * Идентичность реализации: ключ, под которым регистрируются тип, тело и
 * заголовок. Пакет — естественное значение, как у официальных типов.
 */
export const PANEL_ID = 'dsh-edt-projects';

/**
 * Сервисы, без которых панель не работает.
 *
 * ВАЖНО: здесь НЕЛЬЗЯ объявлять `remote.edtStatus`. Этот namespace появляется
 * только после $mount, поэтому как зависимость на верхнем уровне он никогда
 * не удовлетворится. Слоты регистрируются во вложенном `ctx.inject([
 * 'remote.edtStatus'])`, который создаётся уже после монтирования — так же
 * поступает официальный dsh-client-ui-action-cards.
 */
export const inject = [
  'slots',
  'locale',
  'remote',
  'sidebarRight',
  'sidebarRightTabs',
];

/**
 * Регистрирует тип вкладки, её тело и пункт в навигации.
 * @param ctx - браузерный Cordis Context.
 */
export async function apply(ctx) {
  // 1. Контракт монтируется первым и дожидается готовности.
  const unmount = await ctx.remote.$mount(TYPERT_REMOTE);

  // 2. Всё, что читает remote.edtStatus, живёт во вложенном scope: он создаётся
  //    после $mount, поэтому зависимость уже существует.
  const ui = ctx.inject(['remote.edtStatus'], (inner) => registerUi(inner, ctx));

  try {
    await ui;
  } catch (error) {
    await ui.dispose();
    await unmount();
    throw error;
  }

  ctx.effect(
    () => async () => {
      await ui.dispose();
      await unmount();
    },
    'edt-status: mount contract and UI',
  );
}

/**
 * Регистрирует слоты и тип вкладки внутри scope с готовым `remote.edtStatus`.
 * @param ctx - вложенный Context с разрешённой зависимостью.
 * @param root - верхний Context: `$mount` и сервисы правой колонки живут там.
 */
function registerUi(ctx, root) {
  const t = () => ctx.locale.bind(NS);

  ctx.effect(() => ctx.locale.register(NS, { en, ru }), 'edt-status: dictionaries');

  // Тип вкладки: страница, открываемая по kind, без адресных globs.
  ctx.effect(
    () =>
      root.sidebarRightTabs.register({
        id: PANEL_ID,
        kind: PANEL_KIND,
        priority: 'extension',
        title: () => t()('panel'),
        guide: [
          {
            id: 'open',
            order: 60,
            title: () => t()('panel'),
            description: () => t()('intro'),
            icon: EdtStatusIcon,
          },
        ],
      }),
    'edt-status: tab type',
  );

  // Тело вкладки: scope session, поэтому sessionId приходит в props и панель
  // всегда показывает тот чат, чью вкладку рисует. `hooks.tabInfo` даёт живую
  // видимость вкладки (`tab.visible`): скрытая панель не держит поток и таймеры.
  ctx.slots.inject('sidebar.right.pane.tab', () =>
    ctx.slots.register(
      {
        name: 'sidebar.right.pane.tab',
        key: PANEL_ID,
        locale: NS,
        inject: () => ({ remote: ctx.remote }),
      },
      EdtStatusPanel,
    ),
  );

  // Кнопка входа в заголовке текущего сеанса: слот существует только при
  // открытом сеансе, поэтому проверять наличие чата на экране не нужно.
  ctx.slots.inject('conversation.session.header.utilities', () =>
    ctx.slots.register(
      {
        name: 'conversation.session.header.utilities',
        id: 'edt-status',
        order: -10,
        label: () => t()('panel'),
        locale: NS,
      },
      function EdtStatusHeaderAction() {
        return h(EdtStatusHeaderButton, { ctx: root, t: t() });
      },
    ),
  );
}

/**
 * Кнопка входа в заголовке сеанса: открывает вкладку панели для текущего чата.
 * Использует только публичный сервис `ctx.sidebarRight.openTab`.
 */
function EdtStatusHeaderButton({ ctx, t }) {
  return h(
    'button',
    {
      type: 'button',
      className: 'edt-launch',
      title: t('openPanel'),
      'aria-label': t('openPanel'),
      onClick: () => {
        ctx.sidebarRight.openTab(PANEL_KIND);
      },
    },
    h(EdtStatusIcon, { size: 16 }),
  );
}

/**
 * Тело вкладки.
 *
 * `sessionId` приходит от слота и уже привязан к чату: пользователь не
 * выбирает сессию вручную, переключение чата перерисовывает панель.
 */
function EdtStatusPanel(props) {
  const { t: translate, sessionId, remote, useSessions, useWorkspaces, useTabInfo } = props;
  const translator = createTranslator(translate ?? ((key) => key));
  const tabInfo = typeof useTabInfo === 'function' ? useTabInfo() : undefined;
  const active = tabInfo?.tab?.visible ?? true;

  // Начальная цель — сессия этой вкладки, если её Workspace известен.
  const sessions = useSessions((state) => state);
  const workspaces = useWorkspaces((state) => state);
  const target = React.useMemo(() => {
    const inCurrent = currentTarget(sessions, workspaces);
    if (inCurrent?.sessionId === sessionId) return inCurrent;
    const workspace = workspaces.items.find((item) => item.sessionIds.includes(sessionId));
    return workspace === undefined ? undefined : { workspaceId: workspace.workspaceId, sessionId };
  }, [sessions, workspaces, sessionId]);

  const state = useProjectStatus({
    remote,
    active,
    initialTarget: target,
  });

  const workspaceOptions = React.useMemo(
    () => workspaces.items.map((item) => ({ id: item.workspaceId, title: item.title, path: item.path })),
    [workspaces],
  );
  const sessionOptions = React.useMemo(
    () => sessionOptionsOf(sessions, workspaces, state.target?.workspaceId),
    [sessions, workspaces, state.target?.workspaceId],
  );

  return h(EdtStatusPage, {
    t: translator,
    compact: false,
    status: state.status,
    error: state.error,
    loading: state.loading,
    target: state.target,
    workspaces: workspaceOptions,
    sessions: sessionOptions.items,
    onRefresh: state.refresh,
    onSelectTarget: state.selectTarget,
  });
}
