// Чистые функции представления: тон состояния, тексты, форматирование.
//
// Вынесены из JSX, чтобы их можно было проверять тестами без React и DOM, и
// чтобы правила «что считать ошибкой» жили в одном месте.

import { HEALTH_STATES, PROCESS_STATES, ROUTE_KINDS } from './status-schema.js';

/** Соответствие «код состояния процесса → ключ локали». */
const PROCESS_KEYS = {
  [PROCESS_STATES[0]]: 'processAlive',
  [PROCESS_STATES[1]]: 'processNotRunning',
  [PROCESS_STATES[2]]: 'processUnknown',
};

/** Соответствие «готовность → ключ локали». */
const HEALTH_KEYS = {
  [HEALTH_STATES[0]]: 'healthReady',
  [HEALTH_STATES[1]]: 'healthNotReady',
  [HEALTH_STATES[2]]: 'healthUnknown',
};

/** Ключ локали для вида маршрута. */
export const ROUTE_KEY = {
  [ROUTE_KINDS[0]]: 'routeMain',
  [ROUTE_KINDS[1]]: 'routeWorktree',
  [ROUTE_KINDS[2]]: 'routeNone',
};

/** Ключ локали для причины включённости. */
export const REASON_KEY = {
  enabled: 'reasonEnabled',
  disabled: 'reasonDisabled',
  'project-file': 'reasonProjectFile',
  allowlist: 'reasonAllowlist',
  'not-selected': 'reasonNotSelected',
};

/** Ключ локали для текста состояния сервера. */
export const SERVER_STATE_KEY = {
  mounted: 'stateMounted',
  configured: 'stateConfigured',
  provisioned: 'stateProvisioned',
  lazy: 'stateLazy',
  unavailable: 'stateUnavailable',
  failed: 'stateFailed',
  starting: 'stateStarting',
  unknown: 'stateUnknown',
};

/** Тон процесса: живой — успех, остановленный — нейтрально, неизвестный — предупреждение. */
export function processTone(process) {
  if (process === 'alive') return 'success';
  if (process === 'not-running') return 'idle';
  return 'warn';
}

/** Тон health: готов — успех, не готов — ошибка, неизвестно — предупреждение. */
export function healthTone(health) {
  if (health === 'ready') return 'success';
  if (health === 'not-ready') return 'error';
  return 'warn';
}

/** Видимый текст состояния процесса. */
export function processLabel(t, process) {
  return t(PROCESS_KEYS[process] ?? 'processUnknown');
}

/** Видимый текст готовности. */
export function healthLabel(t, health) {
  return t(HEALTH_KEYS[health] ?? 'healthUnknown');
}

/**
 * Тон состояния MCP-сервера.
 *
 * `lazy` — нормальный рабочий режим, а не ошибка: сервер подключится по
 * требованию. `failed` — единственное красное состояние.
 */
export function serverTone(server) {
  if (server?.state === 'failed' || server?.connection === 'failed') return 'error';
  if (server?.state === 'unavailable') return 'idle';
  if (server?.state === 'starting' || server?.connection === 'reconnecting') return 'warn';
  if (server?.state === 'mounted') return 'success';
  // `configured`/`provisioned`/`lazy` — штатные режимы: нейтральный тон, а не
  // ошибка и не «подключён».
  return 'idle';
}

/**
 * Человеческое описание состояния сервера одной строкой.
 * @param t - переводчик.
 * @param server - запись снимка.
 */
export function serverStateText(t, server) {
  const state = server?.state ?? 'unknown';
  if (state === 'mounted') {
    return server?.connection === undefined ? t('stateMounted') : `${t('stateMounted')} · ${server.connection}`;
  }
  return t(SERVER_STATE_KEY[state] ?? 'stateUnknown');
}

/** Форматирует длительность фазы через локаль. */
export function elapsedText(t, ms) {
  if (!Number.isFinite(ms) || ms < 0) return undefined;
  const totalSeconds = Math.round(ms / 1000);
  if (totalSeconds < 60) return t('elapsedSeconds', { value: totalSeconds });
  return t('elapsedMinutes', { value: Math.round(totalSeconds / 60) });
}

/**
 * Время для ячейки: только часы/минуты/секунды, дата — в подсказке.
 * @param iso - ISO-строка или undefined.
 * @param localeTag - тег языка.
 */
export function formatMoment(iso, localeTag = 'en') {
  if (typeof iso !== 'string' || iso === '') return undefined;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return undefined;
  return date.toLocaleTimeString(localeTag, { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}
