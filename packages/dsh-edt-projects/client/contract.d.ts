// Типы контракта панели для ./remote.
//
// Рукописно, потому что официальный Typert-генератор не применим к внешнему
// пакету. Схемы валидируются общим `client/status-schema.js`; здесь только
// TypeScript-типы для потребителя `ctx.remote.$mount()`.

import type { TypertRemoteInfo } from '@deepseek-ai/dsh-typert-protocol';

/** Запрос снимка панели: Workspace и сессия, а не путь и не Agent. */
export interface EdtStatusRequest {
  readonly workspaceId: string;
  readonly sessionId: string;
}

/** Тип проекта: основной checkout, worktree или отсутствие репозитория. */
export type ProjectRouteKind = 'main-checkout' | 'linked-worktree' | 'no-repository';

/** Состояние живости процесса EDT. */
export type ProjectProcessState = 'alive' | 'not-running' | 'unknown';

/** Состояние ответа HTTP-пробы `/health`. */
export type ProjectHealthState = 'ready' | 'not-ready' | 'unknown';

/** Одна диагностическая запись, уже очищенная от секретов. */
export interface ProjectStatusDiagnostic {
  readonly source: string;
  readonly kind: string;
  /** Машинный код известного состояния (например, `no-live-agent`). */
  readonly code?: string;
  readonly message: string;
}

/** Один MCP-сервер в снимке. */
export interface ProjectStatusServer {
  readonly name: string;
  readonly configured: boolean;
  readonly state: string;
  readonly scope: string;
  readonly transport?: string;
  readonly root?: string;
  readonly endpoint?: string;
  readonly tools?: number;
  readonly connection?: string;
  readonly error?: string;
}

/** Прогресс импорта `N/total`. */
export interface ProjectStatusImport {
  readonly current: number;
  readonly total: number;
  readonly project?: string;
}

/** Полный снимок состояния. Поля совпадают с JSON, который отдаёт Host. */
export interface ProjectStatus {
  readonly schemaVersion: number;
  readonly workspace: {
    readonly id?: string;
    readonly title?: string;
    readonly path?: string;
    readonly sessionId?: string;
  };
  readonly readAt: string;
  readonly activation: {
    readonly enabled: boolean;
    readonly reason: string;
    readonly entry?: string;
    readonly inherited: boolean;
  };
  readonly route: {
    readonly kind: ProjectRouteKind;
    readonly cwd?: string;
    readonly root?: string;
    readonly mainRoot?: string;
    readonly workspaceOverride: boolean;
    readonly workspace: {
      readonly state: string;
      readonly status?: string;
      readonly reason?: string;
      readonly message?: string;
      readonly buildDir?: string;
      readonly wsDir?: string;
      readonly wsName?: string;
      readonly logsDir?: string;
      readonly port?: number;
      readonly pid?: number;
      readonly startedAt?: string;
    };
    readonly repositories: ReadonlyArray<{
      readonly root?: string;
      readonly mainRoot?: string;
      readonly isWorktree: boolean;
    }>;
  };
  readonly edt: {
    readonly process: ProjectProcessState;
    readonly health: ProjectHealthState;
    /** Наличие ready-маркера на диске (отдельно от HTTP-пробы `/health`). */
    readonly markerReady?: boolean;
    readonly phase?: string;
    readonly since?: string;
    readonly updated?: string;
    readonly elapsedMs?: number;
    readonly updatedAgoMs?: number;
    readonly detail?: string;
    readonly import?: ProjectStatusImport;
    readonly importedCount?: number;
    readonly memoryWarning?: {
      readonly usedMb?: number;
      readonly totalMb?: number;
      readonly text?: string;
    };
    readonly warnings: readonly string[];
    readonly dataUpdatedAt?: string;
    readonly tools?: number;
    readonly toolsKnown: boolean;
    readonly reason?: string;
  };
  readonly servers: readonly ProjectStatusServer[];
  readonly diagnostics: readonly ProjectStatusDiagnostic[];
}

/** Кадр потока изменений. */
export type ProjectStatusFrame =
  | { readonly type: 'baseline'; readonly status: ProjectStatus }
  | { readonly type: 'changed'; readonly status: ProjectStatus };

/** Remote-контракт пакета. */
export declare const TYPERT_REMOTE: TypertRemoteInfo;

export default TYPERT_REMOTE;
