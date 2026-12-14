// API-адаптер панели: один модуль знает, как вызвать Host и как прочитать ошибку.
//
// Страницы и компоненты не вызывают ctx.remote напрямую: здесь же
// нормализуются ошибки, чтобы каждая секция показывала понятный текст, а не
// «что-то пошло не так».

/**
 * Человеческое сообщение из RemoteFailure или исключения.
 * @param error - ошибка карьера, бизнес-ошибка или обычное исключение.
 * @returns короткий текст для панели.
 */
export function failureMessage(error) {
  if (error === undefined || error === null) return 'Неизвестная ошибка';
  if (typeof error === 'string') return error;
  if (typeof error === 'object' && typeof error.message === 'string' && error.message !== '') {
    const code = typeof error.code === 'string' ? error.code : '';
    if (code === '' || error.message.startsWith(`${code}:`)) return error.message;
    return `${code}: ${error.message}`;
  }
  return String(error);
}

/**
 * Превращает RemoteFailure в Error, сохраняя код отдельно от текста.
 *
 * `RemoteFailure` — обычный объект `{ code, message }`, и бросить его напрямую
 * значит потерять код при любом `String(error)`.
 * @param failure - неуспешный результат Remote.
 */
export function asRemoteError(failure) {
  const code = typeof failure?.code === 'string' ? failure.code : 'gateway/internal';
  const message = typeof failure?.message === 'string' ? failure.message : 'Remote call failed';
  const error = new Error(code === '' ? message : `${code}: ${message}`);
  error.name = 'RemoteFailure';
  error.code = code;
  error.details = failure?.details;
  return error;
}

/**
 * Обёртка над namespace `edtStatus`.
 * @param remote - `ctx.remote` браузерного приложения.
 */
export function createStatusApi(remote) {
  return {
    /**
     * Прочитать снимок.
     * @param request - `{ workspaceId, sessionId }`.
     * @param signal - отмена.
     * @returns снимок или бросает с нормализованной ошибкой.
     */
    async read(request, signal) {
      const result = await remote.edtStatus.read(request, signal);
      if (!result.ok) throw asRemoteError(result.error);
      return result.value;
    },

    /**
     * Поток изменений.
     *
     * `RemoteStreamHandle` — асинхронный итератор; при выходе из цикла
     * вызывающий обязан закрыть handle, иначе подписка переживёт экран.
     * @param request - `{ workspaceId, sessionId }`.
     * @param signal - отмена поколения.
     * @returns handle потока.
     */
    follow(request, signal) {
      return remote.edtStatus.follow(request, signal);
    },
  };
}
