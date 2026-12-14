// Страница панели: секции, состояния и доступная разметка.
//
// Правила экрана:
//   - у каждого состояния (загрузка, ошибка, пусто, частичные данные) есть
//     собственный текст, а не общий «что-то пошло не так»;
//   - бейджи всегда несут текст, цвет — только дополнение;
//   - опасных действий нет вовсе: панель только читает.

import React from 'react';
import { ServersTable, StatusBadge } from './ServersTable.jsx';
import {
  REASON_KEY,
  ROUTE_KEY,
  elapsedText,
  formatMoment,
  healthLabel,
  healthTone,
  processLabel,
  processTone,
} from '../presentation.js';

const h = React.createElement;

/** Строка «ключ — значение»; пустое значение показывает явный прочерк. */
function Field({ label, value, mono = false, title }) {
  return h(
    'div',
    { className: 'edt-field' },
    h('span', { className: 'edt-field__label' }, label),
    value === undefined || value === ''
      ? h('span', { className: 'edt-field__value edt-field__value--empty' }, '—')
      : h(
          'span',
          {
            className: mono ? 'edt-field__value edt-field__value--mono' : 'edt-field__value',
            title: title ?? String(value),
          },
          String(value),
        ),
  );
}

/** Заголовок секции. */
function Section({ title, children }) {
  return h(
    'section',
    { className: 'edt-section' },
    h('h2', { className: 'edt-section__title' }, title),
    children,
  );
}

/** Блок «нет данных» с объяснением. */
function EmptyNote({ title, hint }) {
  return h(
    'div',
    { className: 'edt-note', role: 'status' },
    h('p', { className: 'edt-note__title' }, title),
    hint === undefined ? null : h('p', { className: 'edt-note__hint' }, hint),
  );
}

/**
 * Страница состояния.
 * @param props.t - переводчик.
 * @param props.status - снимок или undefined.
 * @param props.error - текст ошибки чтения.
 * @param props.loading - идёт чтение.
 * @param props.target - выбранная цель.
 * @param props.workspaces - зарегистрированные Workspace.
 * @param props.sessions - сессии выбранного Workspace.
 * @param props.compact - узкая правая колонка: без селекторов, следует за чатом.
 * @param props.onRefresh - перечитать.
 * @param props.onSelectTarget - сменить проект.
 */
export function EdtStatusPage(props) {
  const { t, status, error, loading, target, workspaces, sessions, compact = false, onRefresh, onSelectTarget } = props;
  const localeTag = t('panel') === '1С' ? 'ru' : 'en';
  const activation = status?.activation;
  const route = status?.route;
  const edt = status?.edt;
  const workspaceSelection = target?.workspaceId ?? '';
  const sessionSelection = target?.sessionId ?? '';

  const onWorkspaceChange = (event) => {
    const workspaceId = event.target.value;
    if (workspaceId === '') {
      onSelectTarget(undefined);
      return;
    }
    // Сессию выбирает пользователь: подставлять первую нельзя, иначе панель
    // покажет состояние не того проекта.
    onSelectTarget({ workspaceId, sessionId: '' });
  };
  const onSessionChange = (event) => {
    const sessionId = event.target.value;
    if (workspaceSelection === '' || sessionId === '') return;
    onSelectTarget({ workspaceId: workspaceSelection, sessionId });
  };

  return h(
    'div',
    { className: 'edt-page' },
    h(
      'header',
      { className: 'edt-page__header' },
      h(
        'div',
        null,
        h('h1', { className: 'edt-page__title' }, t('title')),
        h('p', { className: 'edt-page__intro' }, t('intro')),
      ),
      h(
        'div',
        { className: 'edt-page__actions' },
        status === undefined
          ? null
          : h(
              'span',
              { className: 'edt-page__updated' },
              `${t('lastUpdated')}: ${formatMoment(status.readAt, localeTag) ?? t('noStatistics')}`,
            ),
        h(
          'button',
          {
            type: 'button',
            className: 'edt-button',
            onClick: onRefresh,
            disabled: loading || target === undefined || target.sessionId === '',
            'aria-busy': loading ? 'true' : undefined,
          },
          loading ? t('refreshing') : t('refresh'),
        ),
      ),
    ),

    h(
      'div',
      { className: 'edt-picker' },
      // В правой колонке панель следует за чатом: селекторы занимали бы место и
      // позволяли уйти от сессии, которой принадлежит вкладка.
      compact
        ? h('p', { className: 'edt-page__follow' }, t('followSession'))
        : [
            h(
              'label',
              { className: 'edt-picker__field', key: 'workspace' },
              h('span', { className: 'edt-picker__label' }, t('workspaceLabel')),
              workspaces.length === 0
                ? h('span', { className: 'edt-picker__empty' }, t('noWorkspace'))
                : h(
                    'select',
                    {
                      className: 'edt-select',
                      value: workspaceSelection,
                      onChange: onWorkspaceChange,
                      'aria-label': t('workspaceLabel'),
                    },
                    h('option', { value: '' }, t('selectWorkspace')),
                    workspaces.map((item) =>
                      h('option', { key: item.id, value: item.id }, item.title ?? item.path ?? item.id),
                    ),
                  ),
            ),
            h(
              'label',
              { className: 'edt-picker__field', key: 'session' },
              h('span', { className: 'edt-picker__label' }, t('sessionLabel')),
              sessions.length === 0
                ? h('span', { className: 'edt-picker__empty' }, t('noSession'))
                : h(
                    'select',
                    {
                      className: 'edt-select',
                      value: sessionSelection,
                      onChange: onSessionChange,
                      'aria-label': t('sessionLabel'),
                    },
                    h('option', { value: '' }, t('selectSession')),
                    sessions.map((item) => h('option', { key: item.id, value: item.id }, item.title)),
                  ),
            ),
          ],
    ),

    // Загрузка — отдельный статус, чтобы не путать её с пустым состоянием.
    loading && status === undefined
      ? h('div', { className: 'edt-note', role: 'status', 'aria-busy': 'true' }, t('loading'))
      : null,

    // Ошибка без данных: предлагаем повторить.
    error !== undefined && status === undefined
      ? h(
          'div',
          { className: 'edt-note edt-note--error', role: 'alert' },
          h('p', { className: 'edt-note__title' }, t('readError')),
          h('p', { className: 'edt-note__hint' }, error),
          h('button', { type: 'button', className: 'edt-button', onClick: onRefresh }, t('retry')),
        )
      : null,

    // Частичные данные: снимок есть, но обновление упало.
    error !== undefined && status !== undefined
      ? h(
          'div',
          { className: 'edt-note edt-note--warn', role: 'status' },
          h('p', { className: 'edt-note__title' }, t('stale')),
          h('p', { className: 'edt-note__hint' }, error),
        )
      : null,

    // Устаревшие данные EDT: ready-маркер есть, но процесс уже не запущен.
    status?.route?.workspace?.status === 'stale'
      ? h(EmptyNote, { title: t('staleEdt'), hint: t('staleEdtHint') })
      : null,

    target === undefined || target.sessionId === '' ? h(EmptyNote, { title: t('noSelection') }) : null,

    status === undefined
      ? null
      : h(
          React.Fragment,
          null,

          h(
            Section,
            { title: t('sectionProject') },
            h(
              'div',
              { className: 'edt-grid' },
              h(Field, { label: t('workspaceLabel'), value: status.workspace.title ?? status.workspace.id }),
              h(Field, { label: t('cwd'), value: status.workspace.path, mono: true }),
              h(Field, {
                label: t('activation'),
                value: `${t(REASON_KEY[activation.reason] ?? 'reasonNotSelected')}${
                  activation.inherited ? ` · ${t('inherited')}` : ''
                }`,
              }),
            ),
            activation.enabled
              ? null
              : h(EmptyNote, { title: t('pluginsOff'), hint: t('pluginsOffHint') }),
          ),

          h(
            Section,
            { title: t('sectionRoute') },
            h(
              'div',
              { className: 'edt-grid' },
              h(Field, { label: t('status'), value: t(ROUTE_KEY[route.kind] ?? 'routeNone') }),
              h(Field, { label: t('root'), value: route.root ?? route.cwd, mono: true }),
              route.kind === 'linked-worktree'
                ? h(Field, { label: t('mainRoot'), value: route.mainRoot, mono: true })
                : null,
              route.workspaceOverride ? h(Field, { label: t('state'), value: t('worktreeOverride') }) : null,
            ),
            route.kind === 'no-repository'
              ? h(EmptyNote, { title: t('noWorktree'), hint: t('noWorktreeHint') })
              : null,
          ),

          h(
            Section,
            { title: t('sectionEdt') },
            route.workspace.state !== 'worktree'
              ? h(EmptyNote, { title: t('noWorktree'), hint: t('noWorktreeHint') })
              : h(
                  React.Fragment,
                  null,
                  h(
                    'div',
                    { className: 'edt-badges' },
                    h(StatusBadge, {
                      tone: processTone(edt.process),
                      label: `${t('process')}: ${processLabel(t, edt.process)}`,
                    }),
                    h(StatusBadge, {
                      tone: healthTone(edt.health),
                      label: `${t('health')}: ${healthLabel(t, edt.health)}`,
                    }),
                    edt.markerReady === undefined
                      ? null
                      : h(StatusBadge, {
                          tone: edt.markerReady ? 'idle' : 'warn',
                          label: `${t('markerReady')}: ${edt.markerReady ? t('markerPresent') : t('markerAbsent')}`,
                        }),
                    edt.phase === undefined
                      ? null
                      : h(StatusBadge, { tone: 'idle', label: `${t('phase')}: ${edt.phase}` }),
                  ),
                  h(
                    'div',
                    { className: 'edt-grid' },
                    h(Field, {
                      label: t('phaseElapsed'),
                      value: elapsedText(t, edt.elapsedMs) ?? t('noStatistics'),
                    }),
                    h(Field, {
                      label: t('importProgress'),
                      value:
                        edt.import === undefined
                          ? t('noStatistics')
                          : `${edt.import.current}/${edt.import.total}${
                              edt.import.project === undefined ? '' : ` — ${edt.import.project}`
                            }`,
                    }),
                    h(Field, {
                      label: t('importedProjects'),
                      value: edt.importedCount === undefined ? t('noStatistics') : edt.importedCount,
                    }),
                    h(Field, { label: t('port'), value: route.workspace.port }),
                    h(Field, { label: t('pid'), value: route.workspace.pid }),
                    h(Field, {
                      label: t('toolsCount'),
                      value:
                        edt.toolsKnown === false
                          ? t('processUnknown')
                          : edt.tools === undefined
                            ? t('noStatistics')
                            : edt.tools,
                    }),
                  ),
                  edt.memoryWarning === undefined
                    ? null
                    : h(
                        'div',
                        { className: 'edt-note edt-note--warn', role: 'status' },
                        h('p', { className: 'edt-note__title' }, t('memoryWarning')),
                        edt.memoryWarning.text === undefined
                          ? null
                          : h('p', { className: 'edt-note__hint' }, edt.memoryWarning.text),
                      ),
                  Array.isArray(edt.warnings) && edt.warnings.length > 0
                    ? h(
                        'ul',
                        { className: 'edt-list' },
                        edt.warnings.map((line, index) => h('li', { key: index }, line)),
                      )
                    : null,
                ),
            h(
              'details',
              { className: 'edt-details' },
              h('summary', null, t('sectionDetails')),
              h(
                'div',
                { className: 'edt-grid' },
                h(Field, { label: t('workspaceDir'), value: route.workspace.wsDir, mono: true }),
                h(Field, { label: t('buildDir'), value: route.workspace.buildDir, mono: true }),
                h(Field, { label: t('logs'), value: route.workspace.logsDir, mono: true }),
                h(Field, { label: t('startedAt'), value: route.workspace.startedAt }),
                h(Field, { label: t('lastUpdated'), value: formatMoment(status.readAt, localeTag) }),
              ),
            ),
          ),

          h(Section, { title: t('sectionServers') }, h(ServersTable, { t, servers: status.servers })),

          status.diagnostics.length === 0
            ? null
            : h(
                Section,
                { title: t('sectionDiagnostics') },
                h(
                  'ul',
                  { className: 'edt-list' },
                  status.diagnostics.map((item, index) =>
                    h(
                      'li',
                      { key: index, className: `edt-list__item edt-list__item--${item.kind}` },
                      item.code === 'no-live-agent'
                        ? `${t('noAgent')}: ${t('noAgentHint')}`
                        : item.message,
                    ),
                  ),
                ),
              ),

          h('p', { className: 'edt-page__footnote' }, t('capabilitiesNote')),
        ),
  );
}
