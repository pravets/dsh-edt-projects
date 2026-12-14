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
  const [initialLoading, setInitialLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const loading = initialLoading || refreshing;
  const streamGeneration = useRef(createGenerationControl());
  const readGeneration = useRef(createGenerationControl());
  const userChose = useRef(false);

  const stopAll = useCallback(() => {
    streamGeneration.current.stop();
    readGeneration.current.stop();
  }, []);

  useEffect(() => {
    if (!active) {
      // При скрытии панели отменяем и активное разовое чтение.
      readGeneration.current.stop();
      setRefreshing(false);
    }
  }, [active]);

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
    setInitialLoading(false);
    setRefreshing(false);
    setTarget(initialTarget);
    // Сравниваем по идентификаторам, чтобы объектная идентичность initialTarget
    // не перезапускала эффект на каждый рендер.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialTarget?.workspaceId, initialTarget?.sessionId, stopAll]);

  /** Перечитывает снимок один раз (кнопка «Обновить»), не отменяя подписку. */
  const refresh = useCallback(async () => {
    if (!active || target === undefined || target.sessionId === '') return;
    const control = readGeneration.current;
    const request = control.begin();
    setRefreshing(true);
    try {
      const next = await api.read(target, request.signal);
      if (!control.accepts(request)) return;
      setStatus(next);
      setError(undefined);
    } catch (reason) {
      if (!control.accepts(request)) return;
      setError(failureMessage(reason));
    } finally {
      if (control.accepts(request)) setRefreshing(false);
    }
  }, [active, api, target]);

  const streamTarget = useMemo(
    () => (target?.workspaceId === undefined || target?.sessionId === undefined || target.sessionId === ''
      ? undefined
      : { workspaceId: target.workspaceId, sessionId: target.sessionId }),
    [target?.workspaceId, target?.sessionId],
  );

  // Поток живёт только пока панель видима; при повторном показе открывается
  // новая генерация с новым baseline.
  useEffect(() => {
    if (!active || streamTarget === undefined) {
      setInitialLoading(false);
      return undefined;
    }
    const control = streamGeneration.current;
    const request = control.begin();
    let handle;
    let fallback;
    let disposed = false;
    let pollInFlight = false;

    const apply = (next) => {
      if (disposed || request.signal.aborted) return;
      setStatus(next);
      setError(undefined);
      setInitialLoading(false);
    };

    setInitialLoading(true);
    (async () => {
      try {
        handle = api.follow(streamTarget, request.signal);
        for await (const frame of handle) {
          if (disposed || !control.accepts(request)) break;
          if (frame !== undefined && frame.status !== undefined) apply(frame.status);
        }
      } catch (reason) {
        if (disposed || request.signal.aborted) return;
        // Поток мог не открыться вовсе: сообщаем и переходим на редкое чтение,
        // чтобы экран не замер навсегда. Тик не прерывает уже идущее чтение.
        setError(failureMessage(reason));
        setInitialLoading(false);
        fallback = setInterval(() => {
          if (disposed || pollInFlight) return;
          pollInFlight = true;
          const pollControl = readGeneration.current;
          const poll = pollControl.begin();
          api
            .read(streamTarget, poll.signal)
            .then((next) => {
              if (disposed || !pollControl.accepts(poll)) return;
              setStatus(next);
              setError(undefined);
            })
            .catch(() => {})
            .finally(() => {
              pollInFlight = false;
              if (!disposed && pollControl.accepts(poll)) setInitialLoading(false);
            });
        }, FALLBACK_POLL_MS);
      }
    })();

    return () => {
      disposed = true;
      if (fallback !== undefined) clearInterval(fallback);
      handle?.dispose?.();
      control.stop();
    };
  }, [active, api, streamTarget]);

  // Полная остановка при размонтировании панели.
  useEffect(() => stopAll, [stopAll]);

  /** Выбирает другой проект; активный чат при этом не меняется. */
  const selectTarget = useCallback((next) => {
    userChose.current = true;
    stopAll();
    setStatus(undefined);
    setError(undefined);
    setInitialLoading(false);
    setRefreshing(false);
    setTarget(next);
  }, [stopAll]);

  return { target, status, error, loading, refresh, selectTarget };
}
