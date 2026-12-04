// Typert Remote-контракт панели 1С.
//
// Пакет внешний (живёт в node_modules профиля), поэтому официальный
// генератор Typert неприменим: он распознаёт @Remote только когда пакет
// протокола входит в анализируемый workspace. Поддерживаемый путь для такого
// пакета — собрать дескрипторы вручную и зарегистрировать их через
// ctx.typert.register(); клиентскую сторону отдаёт рукописный ./remote.
//
// Здесь только чтение. Ни одна функция модуля не монтирует серверы, не
// запускает EDT и не возобновляет сессии.

import { z } from 'zod';

/** Namespace Remote-контракта панели. */
export const EDT_STATUS_NAMESPACE = 'edtStatus';

/** Пакет-владелец контракта (совпадает с name в package.json бандла). */
export const EDT_STATUS_PACKAGE = 'dsh-edt-projects';

const requestSchema = () =>
  z.object({
    workspaceId: z.string().min(1),
    sessionId: z.string().min(1),
  });

const diagnosticSchema = () =>
  z.object({
    source: z.string(),
    kind: z.string(),
    message: z.string(),
  });

const importSchema = () =>
  z.object({
    current: z.number(),
    total: z.number(),
    project: z.string().optional(),
  });

const memoryWarningSchema = () =>
  z.object({
    usedMb: z.number().optional(),
    totalMb: z.number().optional(),
    text: z.string().optional(),
  });

const workspaceRouteSchema = () =>
  z.object({
    state: z.string(),
    status: z.string().optional(),
    reason: z.string().optional(),
    message: z.string().optional(),
    buildDir: z.string().optional(),
    wsDir: z.string().optional(),
    wsName: z.string().optional(),
    logsDir: z.string().optional(),
    port: z.number().optional(),
    pid: z.number().optional(),
    startedAt: z.string().optional(),
  });

const statusSchema = () =>
  z.object({
    schemaVersion: z.number(),
    workspace: z.object({
      id: z.string().optional(),
      title: z.string().optional(),
      path: z.string().optional(),
      sessionId: z.string().optional(),
    }),
    readAt: z.string(),
    activation: z.object({
      enabled: z.boolean(),
      reason: z.string(),
      entry: z.string().optional(),
      inherited: z.boolean(),
    }),
    route: z.object({
      kind: z.enum(['main-checkout', 'linked-worktree', 'no-repository']),
      cwd: z.string().optional(),
      root: z.string().optional(),
      mainRoot: z.string().optional(),
      workspaceOverride: z.boolean(),
      workspace: workspaceRouteSchema(),
      repositories: z.array(
        z.object({
          root: z.string().optional(),
          mainRoot: z.string().optional(),
          isWorktree: z.boolean(),
        }),
      ),
    }),
    edt: z.object({
      process: z.enum(['alive', 'not-running', 'unknown']),
      health: z.enum(['ready', 'not-ready', 'unknown']),
      phase: z.string().optional(),
      since: z.string().optional(),
      updated: z.string().optional(),
      elapsedMs: z.number().optional(),
      updatedAgoMs: z.number().optional(),
      detail: z.string().optional(),
      import: importSchema().optional(),
      importedCount: z.number().optional(),
      memoryWarning: memoryWarningSchema().optional(),
      warnings: z.array(z.string()),
      dataUpdatedAt: z.string().optional(),
      tools: z.number().optional(),
      toolsKnown: z.boolean(),
      reason: z.string().optional(),
    }),
    servers: z.array(
      z.object({
        name: z.string(),
        configured: z.boolean(),
        state: z.string(),
        scope: z.string(),
        transport: z.string().optional(),
        root: z.string().optional(),
        endpoint: z.string().optional(),
        tools: z.number().optional(),
        connection: z.string().optional(),
        error: z.string().optional(),
      }),
    ),
    diagnostics: z.array(diagnosticSchema()),
    capabilities: z.object({ commands: z.array(z.string()) }),
  });

const frameSchema = () =>
  z.union([
    z.object({ type: z.literal('baseline'), status: statusSchema() }),
    z.object({ type: z.literal('changed'), status: statusSchema() }),
    z.object({ type: z.literal('reset'), status: statusSchema() }),
  ]);

/** Zod-схемы, публикуемые в реестр вместе с контрактом. */
export const EDT_STATUS_SCHEMAS = [
  { name: 'ProjectStatus', create: statusSchema },
  { name: 'ProjectStatusFrame', create: frameSchema },
];

/** Один строгий кодек для значения, реально проверяемого на границе. */
const strictCodec = (typeSymbol, create) => ({
  mode: 'strict',
  typeSymbol,
  create,
});

/** Параметры обеих методов: один объект-запрос с двумя идентификаторами. */
const REQUEST_PARAMETER = {
  name: 'request',
  wire: 'request',
  source: 'json',
  codec: strictCodec(`${EDT_STATUS_PACKAGE}#edtStatus/read:request`, requestSchema),
};

/**
 * Собирает `TypertRemoteSpec` для клиентской стороны и дескрипторы для
 * регистрации на Host.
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
    parameters: [REQUEST_PARAMETER],
    cancellation: { parameter: 'signal' },
    result: strictCodec(`${EDT_STATUS_PACKAGE}#edtStatus/read:result`, statusSchema),
  };
  const follow = {
    id: `${EDT_STATUS_PACKAGE}#${EDT_STATUS_NAMESPACE}/follow`,
    service: 'edtStatus',
    namespace: EDT_STATUS_NAMESPACE,
    method: 'follow',
    mode: 'stream',
    invocation: { kind: 'direct' },
    parameters: [REQUEST_PARAMETER],
    cancellation: { parameter: 'signal' },
    result: strictCodec(`${EDT_STATUS_PACKAGE}#edtStatus/follow:result`, frameSchema),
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
