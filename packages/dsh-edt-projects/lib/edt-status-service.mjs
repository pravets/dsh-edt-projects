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
   * Promise ближайшего события захватывается ДО чтения снимка, чтобы изменение,
   * записанное между кадрами, не потерялось.
   * @param request - `{ workspaceId, sessionId }`.
   * @param signal - отмена поколения.
   * @returns асинхронная последовательность кадров.
   */
  async *follow(request, signal) {
    signal?.throwIfAborted?.();
    const control = new AbortController();
    const onAbort = () => control.abort();
    signal?.addEventListener?.('abort', onAbort, { once: true });
    this.generations.add(control);

    const readOnce = async () => {
      try {
        const status = await this.provider(request, { signal: control.signal });
        control.signal.throwIfAborted();
        return status;
      } catch (error) {
        this.log?.warn?.(`edt-status: ${error instanceof Error ? error.message : String(error)}`);
        throw error;
      }
    };

    try {
      let previous;
      let isBaseline = true;
      // Promise события захватываем ДО чтения снимка: если notify() случится
      // во время чтения или пока потребитель обрабатывает кадр, `pending` уже
      // разрешён и следующее ожидание завершится немедленно. Сразу после
      // ожидания берём СВЕЖИЙ Promise — так повторный notify() не зацикливает
      // цикл на уже разрешённом промисе.
      let pending = readProviderChanged(this.provider);
      for (;;) {
        let next;
        try {
          next = await readOnce();
        } catch (error) {
          if (control.signal.aborted) return;
          // Пока baseline не выдан, клиент не знает о причине отказа (например,
          // у холодной сессии нет сохранённого cwd) — пробрасываем ошибку наружу.
          if (isBaseline) throw error;
          if (pending === undefined) return;
          await waitForEvent(pending, control.signal);
          if (control.signal.aborted) return;
          pending = readProviderChanged(this.provider);
          continue;
        }
        if (control.signal.aborted) return;
        const changed = isBaseline || statusChanged(previous, next);
        previous = next;
        if (changed) {
          const frame = { type: isBaseline ? 'baseline' : 'changed', status: next };
          isBaseline = false;
          yield frame;
          if (control.signal.aborted) return;
        }
        if (pending === undefined) return;
        await waitForEvent(pending, control.signal);
        if (control.signal.aborted) return;
        pending = readProviderChanged(this.provider);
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
 * Читает актуальный Promise ближайшего изменения у провайдера.
 *
 * Вызов через дескриптор на прототипе/объекте гарантирует, что accessor
 * вызывается заново при каждом ожидании, а не подменяется значением.
 */
function readProviderChanged(provider) {
  const descriptor = Object.getOwnPropertyDescriptor(provider, 'changed');
  return descriptor !== undefined && typeof descriptor.get === 'function'
    ? descriptor.get.call(provider)
    : provider?.changed;
}

/**
 * Ждёт ближайшего события поставщика или отмены.
 * @param event - Promise события.
 * @param signal - отмена поколения.
 */
async function waitForEvent(event, signal) {
  if (signal.aborted) return;
  let onAbort;
  const aborted = new Promise((resolve) => {
    onAbort = () => resolve();
    signal.addEventListener('abort', onAbort, { once: true });
  });
  try {
    await Promise.race([event, aborted]);
  } finally {
    signal.removeEventListener('abort', onAbort);
  }
}
