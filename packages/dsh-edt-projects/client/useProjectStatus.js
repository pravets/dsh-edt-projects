// Состояние панели: выбор проекта, чтение снимка, поток изменений, отмена.
//
// Правила, закодированные здесь:
//   1. Поздний ответ не перезаписывает новый выбор: у потока и разового чтения
//      раздельные поколения (createGenerationControl), оба привязаны к цели.
//   2. Скрытая панель не держит ни поток, ни таймер: поколение закрывается.
//   3. Смена проекта не трогает активный чат — только локальный state.
//   4. Ошибка повторного чтения той же цели не стирает последний успешный снимок,
//      но смена цели очищает и снимок, и ошибку.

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
  const streamGeneration = useRef(createGenerationControl());
  const readGeneration = useRef(createGenerationControl());
  const userChose = useRef(false);

  const stopAll = useCallback(() => {
    streamGeneration.current.stop();
    readGeneration.current.stop();
  }, []);

  // Начальный выбор следует за текущим чатом, пока пользователь не выбрал
  // проект в панели вручную. Смена чата очищает прежний снимок и ошибку.
  useEffect(() => {
    if (userChose.current || initialTarget === undefined) return;
    const same =
      target?.workspaceId === initialTarget.workspaceId && target?.sessionId === initialTarget.sessionId;
    if (same) return;
    stopAll();
    setStatus(undefined);
    setError(undefined);
    setLoading(false);
    setTarget(initialTarget);
    // Сравниваем по идентификаторам, чтобы объектная идентичность initialTarget
    // не перезапускала эффект на каждый рендер.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialTarget?.workspaceId, initialTarget?.sessionId, stopAll]);

  /** Перечитывает снимок один раз (кнопка «Обновить»), не отменяя подписку. */
  const refresh = useCallback(async () => {
    if (target === undefined || target.sessionId === '') return;
    const control = readGeneration.current;
    const request = control.begin();
    setLoading(true);
    try {
      const next = await api.read(target, request.signal);
      if (!control.accepts(request)) return;
      setStatus(next);
      setError(undefined);
      setLoading(false);
    } catch (reason) {
      if (!control.accepts(request)) return;
      setError(failureMessage(reason));
      setLoading(false);
    }
  }, [api, target]);

  // Поток живёт только пока панель видима; при повторном показе открывается
  // новая генерация с новым baseline.
  useEffect(() => {
    if (!active || target === undefined || target.sessionId === '') {
      setLoading(false);
      return undefined;
    }
    const control = streamGeneration.current;
    const request = control.begin();
    let handle;
    let fallback;
    let disposed = false;

    const apply = (next) => {
      if (disposed || request.signal.aborted) return;
      setStatus(next);
      setError(undefined);
      setLoading(false);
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
        // чтобы экран не замер навсегда. Результат проверяется по поколению
        // самого poll, а не отменённого потока.
        setError(failureMessage(reason));
        setLoading(false);
        fallback = setInterval(() => {
          const pollControl = readGeneration.current;
          const poll = pollControl.begin();
          api
            .read(target, poll.signal)
            .then((next) => {
              if (disposed || !pollControl.accepts(poll)) return;
              setStatus(next);
              setError(undefined);
              setLoading(false);
            })
            .catch(() => {});
        }, FALLBACK_POLL_MS);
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
  useEffect(() => stopAll, [stopAll]);

  /** Выбирает другой проект; активный чат при этом не меняется. */
  const selectTarget = useCallback((next) => {
    userChose.current = true;
    stopAll();
    setStatus(undefined);
    setError(undefined);
    setLoading(false);
    setTarget(next);
  }, [stopAll]);

  return { target, status, error, loading, refresh, selectTarget };
}
