// Единый источник zod-схем, enum-значений и кодеков Remote-контракта панели.
//
// Модуль чистый (зависит только от zod), поэтому импортируется и Host
// (`lib/edt-status-contract.mjs`), и браузерным клиентом (`client/contract.js`)
// и попадает в оба бандла через `npm run build:client`. Третьей рукописной копии
// схемы больше нет.

import { z } from 'zod';

/** Версия схемы снимка: меняется только вместе с формой полей. */
export const STATUS_SCHEMA_VERSION = 1;

/** Namespace Remote-контракта панели. */
export const EDT_STATUS_NAMESPACE = 'edtStatus';

/** Пакет-владелец контракта (совпадает с name в package.json бандла). */
export const EDT_STATUS_PACKAGE = 'dsh-edt-projects';

/** Состояния живости процесса EDT. */
export const PROCESS_STATES = ['alive', 'not-running', 'unknown'];

/** Состояния ответа HTTP-пробы `/health`. */
export const HEALTH_STATES = ['ready', 'not-ready', 'unknown'];

/** Виды маршрута проекта. */
export const ROUTE_KINDS = ['main-checkout', 'linked-worktree', 'no-repository'];

/** Типы кадров потока изменений. */
export const FRAME_TYPES = ['baseline', 'changed'];

export const requestSchema = () =>
  z.strictObject({
    workspaceId: z.string().min(1),
    sessionId: z.string().min(1),
  });

export const diagnosticSchema = () =>
  z.object({
    source: z.string(),
    kind: z.string(),
    code: z.string().optional(),
    message: z.string(),
  });

export const importSchema = () =>
  z.object({
    current: z.number(),
    total: z.number(),
    project: z.string().optional(),
  });

export const memoryWarningSchema = () =>
  z.object({
    usedMb: z.number().optional(),
    totalMb: z.number().optional(),
    text: z.string().optional(),
  });

export const workspaceRouteSchema = () =>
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

export const statusSchema = () =>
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
      kind: z.enum(ROUTE_KINDS),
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
      process: z.enum(PROCESS_STATES),
      health: z.enum(HEALTH_STATES),
      markerReady: z.boolean().optional(),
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
  });

export const frameSchema = () =>
  z.union([
    z.object({ type: z.literal('baseline'), status: statusSchema() }),
    z.object({ type: z.literal('changed'), status: statusSchema() }),
  ]);

/** Безопасная проекция zod-схемы в JSON Schema для потребителей Remote. */
export function toJsonSchema(schema) {
  try {
    return z.toJSONSchema(schema, { io: 'input' });
  } catch {
    return undefined;
  }
}

/**
 * Один строгий кодек для значения, реально проверяемого на границе.
 * @param typeSymbol - символ типа в реестре Typert.
 * @param create - фабрика zod-схемы.
 * @param description - описание значения для потребителей.
 */
export const strictCodec = (typeSymbol, create, description) => {
  const jsonSchema = toJsonSchema(create());
  return {
    mode: 'strict',
    typeSymbol,
    create,
    ...(description === undefined ? {} : { description }),
    ...(jsonSchema === undefined
      ? { jsonSchemaError: `JSON Schema is not available for ${typeSymbol}` }
      : { jsonSchema }),
  };
};

/**
 * Параметр `request` для методов `edtStatus/read` и `edtStatus/follow`.
 * Обычный и strict-режимы используют один строгий объектный парсер, поэтому
 * `input({ strict: true })` и `jsonSchema` всегда доступны потребителю.
 */
export const requestParameter = (endpoint, description) => {
  const typeSymbol = `${EDT_STATUS_PACKAGE}#${EDT_STATUS_NAMESPACE}/${endpoint}:request`;
  const codec = strictCodec(typeSymbol, requestSchema, description);
  return {
    name: 'request',
    wire: 'request',
    source: 'json',
    codec,
    strictCodec: codec,
  };
};

/** Zod-схемы, публикуемые в реестр вместе с контрактом. */
export const EDT_STATUS_SCHEMAS = [
  { name: 'ProjectStatus', create: statusSchema },
  { name: 'ProjectStatusFrame', create: frameSchema },
];
