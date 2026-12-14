// Контроллер поколений запросов панели.
//
// Один принцип: у каждого запроса есть поколение, и ответ принимается только
// если его поколение всё ещё актуально. Смена выбора или скрытие панели
// отменяет сигнал, поэтому поздний ответ не может перезаписать новый проект.

/**
 * Создаёт контроллер поколений.
 * @returns `{ begin, stop, accepts }`.
 */
export function createGenerationControl() {
  let current = 0;
  let controller;

  return {
    /** Начинает новое поколение, отменяя предыдущее. */
    begin() {
      controller?.abort();
      current += 1;
      controller = new AbortController();
      return { number: current, signal: controller.signal };
    },

    /** Отменяет текущее поколение (скрытие панели, размонтирование). */
    stop() {
      controller?.abort();
      controller = undefined;
    },

    /**
     * Принимать ли ответ этого поколения.
     * @param request - объект, который вернул `begin()`.
     */
    accepts(request) {
      return request !== undefined && request.number === current && request.signal.aborted === false;
    },
  };
}
