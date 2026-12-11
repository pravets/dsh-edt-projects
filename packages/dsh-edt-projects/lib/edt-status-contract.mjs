// Typert Remote-контракт панели 1С.
//
// Пакет внешний (живёт в node_modules профиля), поэтому официальный
// генератор Typert неприменим: он распознаёт @Remote только когда пакет
// протокола входит в анализируемый workspace. Поддерживаемый путь для такого
// пакета — собрать дескрипторы вручную и зарегистрировать их через
// ctx.typert.register(); схемы и кодеки общие с клиентом и живут в
// `client/status-schema.js`.
//
// Здесь только чтение. Ни одна функция модуля не монтирует серверы, не
// запускает EDT и не возобновляет сессии.

import {
  EDT_STATUS_NAMESPACE,
  EDT_STATUS_PACKAGE,
  EDT_STATUS_SCHEMAS,
  frameSchema,
  requestParameter,
  statusSchema,
  strictCodec,
} from '../client/status-schema.js';

export { EDT_STATUS_NAMESPACE, EDT_STATUS_PACKAGE, EDT_STATUS_SCHEMAS };

/**
 * Собирает дескрипторы для регистрации на Host и схемы для реестра.
 *
 * Методы не объявляют `resources` через декораторы: ресурсы выводятся
 * стандартными резолверами по полям `workspaceId`/`sessionId` внутри
 * `request`, поэтому доступ проверяется и на Workspace, и на Session.
 */
export function createEdtStatusContract() {
  const read = {
    id: `${EDT_STATUS_PACKAGE}#${EDT_STATUS_NAMESPACE}/read`,
    service: 'edtStatus',
    namespace: EDT_STATUS_NAMESPACE,
    method: 'read',
    invocation: { kind: 'direct' },
    parameters: [requestParameter('read', 'Workspace and Session to read.')],
    cancellation: { parameter: 'signal' },
    result: strictCodec(`${EDT_STATUS_PACKAGE}#${EDT_STATUS_NAMESPACE}/read:result`, statusSchema),
  };
  const follow = {
    id: `${EDT_STATUS_PACKAGE}#${EDT_STATUS_NAMESPACE}/follow`,
    service: 'edtStatus',
    namespace: EDT_STATUS_NAMESPACE,
    method: 'follow',
    mode: 'stream',
    invocation: { kind: 'direct' },
    parameters: [requestParameter('follow', 'Workspace and Session to follow.')],
    cancellation: { parameter: 'signal' },
    result: strictCodec(`${EDT_STATUS_PACKAGE}#${EDT_STATUS_NAMESPACE}/follow:result`, frameSchema),
  };

  return {
    /** Дескрипторы для ctx.typert.register(). */
    invocations: [read, follow],
    /** Схемы для реестра. */
    schemas: EDT_STATUS_SCHEMAS,
    /** Рефлексия пакета: панель не экспортирует других поверхностей. */
    model: {
      services: [
        {
          key: 'edtStatus',
          exportName: 'EdtStatusService',
          summary: 'Read-only 1C project status for the sidebar panel.',
          description: 'Reads plugin state without mounting servers or starting EDT.',
          tags: [],
          members: [
            {
              kind: 'method',
              name: 'read',
              signature: 'read(request: EdtStatusRequest, signal?: AbortSignal): Promise<ProjectStatus>',
            },
            {
              kind: 'method',
              name: 'follow',
              signature: 'follow(request: EdtStatusRequest, signal: AbortSignal): AsyncIterable<ProjectStatusFrame>',
            },
          ],
          types: [],
        },
      ],
      events: [],
      objects: [],
    },
  };
}
