// Host-сервис панели 1С: read + follow, только чтение.
//
// Сервис наследует cordis Service, поэтому регистрируется в контексте под
// ключом `edtStatus` и снимается вместе с владеющей fiber. Gateway находит его
// по `descriptor.service`.
//
// Ни одного метода-мутации здесь нет: mount/unmount/reload/ensureWorkspace в
// этот класс не передаются, поэтому панель не может изменить окружение даже
// при ошибке в UI.

import { Service } from '@deepseek-ai/cordis';
import { bindTypertRemote } from './typert-binding.mjs';
import { statusChanged } from './project-status-provider.mjs';

/** Ключ сервиса в Cordis Context. */
export const EDT_STATUS_SERVICE_KEY = 'edtStatus';

/**
 * Сервис снимка состояния.
 *
 * @param ctx - контекст Cordis (владелец жизненного цикла сервиса).
 * @param options.provider - функция `(target, options) => Promise<ProjectStatus>`;
 *   у неё есть свойство `changed` (Promise ближайшего изменения).
 * @param options.logger - логгер (по умолчанию `ctx.logger`).
 */
export class EdtStatusService extends Service {
  /** Сервисы, которые нужны сервису до активации. */
  static inject = [];

  /**
   * Видимый binding для Gateway.
   *
   * Без него вызов падает с «Service "edtStatus" has no visible typertRemote
   * binding»: Gateway ищет это свойство у самого сервиса и сверяет, что
   * service/serviceKey/namespace указывают на него же.
   */
  typertRemote;

  constructor(ctx, options = {}) {
    super(ctx, EDT_STATUS_SERVICE_KEY);
    this.provider = options.provider;
    this.log = options.logger ?? ctx.logger;
    /** Активные поколения потока: их AbortController. */
    this.generations = new Set();
    // namespace по умолчанию совпадает с ключом сервиса, поэтому клиент
    // видит ровно `remote.edtStatus`.
    this.typertRemote = bindTypertRemote(this, EDT_STATUS_SERVICE_KEY);
  }

  /**
   * Прочитать снимок один раз.
   * @param request - `{ workspaceId, sessionId }`.
   * @param signal - отмена вызова.
   * @returns ProjectStatus.
   */
  async read(request, signal) {
    signal?.throwIfAborted?.();
    const status = await this.provider(request, { signal });
    signal?.throwIfAborted?.();
    return status;
  }

  /**
   * Поток изменений: baseline сразу, затем только реально изменившиеся снимки.
   *
   * Сам поток не читает файлы по таймеру: он ждёт событие поставщика. Если
   * поставщик событий не дал (ошибка чтения, нет наблюдателя), генерация
   * завершается — клиент остаётся с последним снимком и кнопкой «Обновить».
   * @param request - `{ workspaceId, sessionId }`.
   * @param signal - отмена поколения.
   * @returns асинхронная последовательность кадров.
   */
  async *follow(request, signal) {
    const control = new AbortController();
    const onAbort = () => control.abort();
    signal?.addEventListener?.('abort', onAbort, { once: true });
    this.generations.add(control);

    const readOnce = async () => {
      try {
        return await this.provider(request, { signal: control.signal });
      } catch (error) {
        this.log?.warn?.(`edt-status: ${error instanceof Error ? error.message : String(error)}`);
        throw error;
      }
    };

    try {
      const baseline = await readOnce();
      yield { type: 'baseline', status: baseline };
      let previous = baseline;
      while (!control.signal.aborted) {
        await waitForEvent(this.provider.changed, control.signal);
        if (control.signal.aborted) return;
        let next;
        try {
          next = await readOnce();
        } catch {
          // Ошибка чтения не рвёт поток: клиент получит её через обновление
          // снимка при следующем событии, а последний успешный кадр остаётся.
          continue;
        }
        if (!statusChanged(previous, next)) continue;
        previous = next;
        yield { type: 'changed', status: next };
      }
    } finally {
      signal?.removeEventListener?.('abort', onAbort);
      this.generations.delete(control);
      control.abort();
    }
  }

  /** Отменяет все поколения (выгрузка плагина, смена профиля). */
  dispose() {
    for (const control of this.generations) control.abort();
    this.generations.clear();
  }
}

/**
 * Ждёт ближайшего события поставщика или отмены.
 * @param event - Promise события; undefined означает «событий не будет».
 * @param signal - отмена поколения.
 */
async function waitForEvent(event, signal) {
  if (signal.aborted) return;
  if (event === undefined) {
    // Наблюдателя нет: не крутим пустой цикл, ждём только отмену.
    await new Promise((resolve) => signal.addEventListener('abort', resolve, { once: true }));
    return;
  }
  await Promise.race([
    event,
    new Promise((resolve) => signal.addEventListener('abort', resolve, { once: true })),
  ]);
}
