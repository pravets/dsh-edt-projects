// Состояние панели: выбор проекта, чтение снимка, поток изменений, отмена.
//
// Четыре правила, закодированные здесь:
//   1. Поздний ответ не перезаписывает новый выбор: поколение ответа
//      сверяется с текущим (createGenerationControl).
//   2. Скрытая панель не держит ни поток, ни таймер: поколение закрывается.
//   3. Смена проекта не трогает активный чат — только локальный state.
//   4. Ошибка чтения не стирает последний успешный снимок.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createStatusApi, failureMessage } from './api.js';
import { createGenerationControl } from './generation.js';

/** Период резервного чтения, когда поток недоступен. */
export const FALLBACK_POLL_MS = 5000;

/**
 * Хук панели.
 * @param options.remote - `ctx.remote` браузерного приложения.
 * @param options.active - видна ли панель сейчас.
 * @param options.initialTarget - `{ workspaceId, sessionId }` текущего чата.
 * @returns состояние панели и действия.
 */
export function useProjectStatus(options) {
  const { remote, active, initialTarget } = options;
  const api = useMemo(() => createStatusApi(remote), [remote]);
  const [target, setTarget] = useState(initialTarget);
  const [status, setStatus] = useState(undefined);
  const [error, setError] = useState(undefined);
  const [loading, setLoading] = useState(false);
  const generations = useRef(createGenerationControl());
  const userChose = useRef(false);

  // Начальный выбор следует за текущим чатом, пока пользователь не выбрал
  // проект в панели вручную.
  useEffect(() => {
    if (userChose.current || initialTarget === undefined) return;
    setTarget((current) =>
      current?.workspaceId === initialTarget.workspaceId && current?.sessionId === initialTarget.sessionId
        ? current
        : initialTarget,
    );
  }, [initialTarget?.workspaceId, initialTarget?.sessionId]);

  /** Перечитывает снимок один раз (кнопка «Обновить»). */
  const refresh = useCallback(async () => {
    if (target === undefined || target.sessionId === '') return;
    const control = generations.current;
    const request = control.begin();
    setLoading(true);
    try {
      const next = await api.read(target, request.signal);
      if (!control.accepts(request)) return;
      setStatus(next);
      setError(undefined);
    } catch (reason) {
      if (!control.accepts(request)) return;
      setError(failureMessage(reason));
    } finally {
      if (control.accepts(request)) setLoading(false);
    }
  }, [api, target]);

  // Поток живёт только пока панель видима; при повторном показе открывается
  // новая генерация с новым baseline.
  useEffect(() => {
    if (!active || target === undefined || target.sessionId === '') return undefined;
    const control = generations.current;
    const request = control.begin();
    let handle;
    let fallback;
    let disposed = false;

    const apply = (next) => {
      if (disposed || !control.accepts(request)) return;
      setStatus(next);
      setError(undefined);
    };

    setLoading(true);
    (async () => {
      try {
        handle = api.follow(target, request.signal);
        for await (const frame of handle) {
          if (disposed || !control.accepts(request)) break;
          if (frame !== undefined && frame.status !== undefined) apply(frame.status);
        }
      } catch (reason) {
        if (disposed || request.signal.aborted) return;
        // Поток мог не открыться вовсе: сообщаем и переходим на редкое чтение,
        // чтобы экран не замер навсегда.
        setError(failureMessage(reason));
        fallback = setInterval(() => {
          const poll = generations.current.begin();
          api
            .read(target, poll.signal)
            .then((next) => {
              if (generations.current.accepts(poll)) apply(next);
            })
            .catch(() => {});
        }, FALLBACK_POLL_MS);
      } finally {
        if (!disposed && control.accepts(request)) setLoading(false);
      }
    })();

    return () => {
      disposed = true;
      if (fallback !== undefined) clearInterval(fallback);
      handle?.dispose?.();
      control.stop();
    };
  }, [active, api, target?.workspaceId, target?.sessionId]);

  // Полная остановка при размонтировании панели.
  useEffect(
    () => () => {
      generations.current.stop();
    },
    [],
  );

  /** Выбирает другой проект; активный чат при этом не меняется. */
  const selectTarget = useCallback((next) => {
    userChose.current = true;
    generations.current.stop();
    setStatus(undefined);
    setError(undefined);
    setTarget(next);
  }, []);

  return { target, status, error, loading, refresh, selectTarget };
}
