// Клиентская сторона Remote-контракта панели.
//
// Файл рукописный: официальный Typert-генератор не применим к внешнему
// пакету (он ищет @Remote только внутри своего workspace). Экспортируем ровно
// то, что загрузчик модулей и ctx.remote.$mount() ожидают от ./remote:
// TYPERT_REMOTE с дескрипторами и индексом методов.
//
// Кодеки те же, что у Host-контракта: strict, без ослабления. Поэтому клиент
// и Host валидируют одни и те же формы.

import { z } from 'zod';
import { createTypertRemoteInfo } from '@deepseek-ai/dsh-typert-protocol/remote-info';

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

const codec = (typeSymbol, create) => ({ mode: 'strict', typeSymbol, create });

const PACKAGE = 'dsh-edt-projects';
const NAMESPACE = 'edtStatus';
const requestCodec = (endpoint) => codec(`${PACKAGE}#${NAMESPACE}/${endpoint}:request`, requestSchema);

const spec = {
  package: PACKAGE,
  methods: {
    [`${NAMESPACE}/read`]: {
      service: 'edtStatus',
      description: 'Read the 1C project status for one Workspace Session.',
      invocation: { kind: 'direct' },
      parameters: [{ name: 'request', wire: 'request', source: 'json', codec: requestCodec('read') }],
      cancellation: { parameter: 'signal' },
      result: codec(`${PACKAGE}#${NAMESPACE}/read:result`, statusSchema),
    },
    [`${NAMESPACE}/follow`]: {
      service: 'edtStatus',
      description: 'Follow the 1C project status while the panel is visible.',
      mode: 'stream',
      invocation: { kind: 'direct' },
      parameters: [{ name: 'request', wire: 'request', source: 'json', codec: requestCodec('follow') }],
      cancellation: { parameter: 'signal' },
      result: codec(`${PACKAGE}#${NAMESPACE}/follow:result`, frameSchema),
    },
  },
};

/** Контракт для ctx.remote.$mount(); экспорт по умолчанию — требование загрузчика. */
export const TYPERT_REMOTE = createTypertRemoteInfo(spec, z);

export default TYPERT_REMOTE;
