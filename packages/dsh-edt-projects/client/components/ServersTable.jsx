// Тонкие отображающие компоненты панели: бейдж состояния и таблица серверов.
//
// Все правила «что считать успехом/ошибкой» и тексты состояний живут в
// presentation.js — здесь только разметка.
import React from 'react';
import {
  SERVER_STATE_KEY,
  serverStateText,
  serverTone,
} from '../presentation.js';

const h = React.createElement;

/** Тон бейджа: три уровня плюс нейтральный. */
const TONE = {
  success: 'success',
  warn: 'warn',
  error: 'error',
  idle: 'idle',
};

/** Символ состояния: смысл несут и текст, и форма, а не только цвет. */
const MARK = {
  success: '●',
  warn: '▲',
  error: '✕',
  idle: '○',
};

/**
 * Бейдж состояния.
 * @param props.tone - `success | warn | error | idle`.
 * @param props.label - видимый текст (никогда не пустой).
 * @param props.title - подсказка с подробностями.
 */
export function StatusBadge({ tone = 'idle', label, title }) {
  const resolved = TONE[tone] ?? 'idle';
  return h(
    'span',
    {
      className: `edt-badge edt-badge--${resolved}`,
      title: title ?? label,
    },
    h('span', { className: 'edt-badge__mark', 'aria-hidden': true }, MARK[resolved]),
    h('span', { className: 'edt-badge__label' }, label),
  );
}

/**
 * Таблица серверов.
 * @param props.t - переводчик.
 * @param props.servers - записи снимка.
 */
export function ServersTable({ t, servers }) {
  if (!Array.isArray(servers) || servers.length === 0) {
    return h('div', { className: 'edt-note', role: 'status' }, t('noStatistics'));
  }
  return h(
    'table',
    { className: 'edt-table' },
    h(
      'thead',
      null,
      h(
        'tr',
        null,
        h('th', { scope: 'col' }, t('serverName')),
        h('th', { scope: 'col' }, t('serverState')),
        h('th', { scope: 'col' }, t('serverTransport')),
        h('th', { scope: 'col' }, t('serverTools')),
        h('th', { scope: 'col' }, t('serverConnection')),
      ),
    ),
    h(
      'tbody',
      null,
      servers.map((server) =>
        h(
          'tr',
          { key: server.name },
          h(
            'th',
            { scope: 'row' },
            h('span', { className: 'edt-table__name' }, server.name),
            server.configured ? null : h('span', { className: 'edt-table__muted' }, ` · ${t('notConfigured')}`),
          ),
          h(
            'td',
            null,
            h(StatusBadge, {
              tone: serverTone(server),
              label: t(SERVER_STATE_KEY[server.state] ?? 'stateUnknown'),
              title: serverStateText(t, server),
            }),
          ),
          h('td', { className: 'edt-table__mono' }, server.transport ?? '—'),
          h('td', null, server.tools === undefined ? '—' : String(server.tools)),
          h(
            'td',
            null,
            server.connection === undefined
              ? '—'
              : h('span', { className: 'edt-table__connection' }, server.connection),
            server.error === undefined
              ? null
              : h('span', { className: 'edt-table__error', title: server.error }, server.error),
          ),
        ),
      ),
    ),
  );
}
