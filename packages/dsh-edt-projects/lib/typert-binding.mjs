// Binding сервиса для Typert Gateway.
//
// Gateway не верит, что сервис «сам по себе» доступен по сети: перед вызовом он
// читает у сервиса свойство `typertRemote` и проверяет три поля:
//
//   service    === сам сервис
//   serviceKey === ключ, под которым сервис зарегистрирован
//   namespace  === namespace эндпоинта (у нас `edtStatus`)
//
// Без этого свойства вызов падает с
//   gateway/binding-invalid: Service "edtStatus" has no visible typertRemote binding.
//
// Официального экспорта для этого binding в протоколе нет: сопутствующие пакеты
// (dsh-tmux-context, dsh-repeat-tool-reminder) объявляют его локально, и мы
// делаем то же самое — маленькую функцию вместо копии класса Service.

/** Проверяет, что имя пригодно как ключ сервиса и namespace. */
function validateName(what, value) {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new TypeError(`typert-binding: ${what} must be a non-empty string`);
  }
  if (value.includes('/')) {
    throw new TypeError(`typert-binding: ${what} must not contain "/", got ${JSON.stringify(value)}`);
  }
}

/**
 * Создаёт замороженный binding для Gateway.
 * @param service - экземпляр сервиса, обычно `this`.
 * @param serviceKey - точный ключ сервиса в Cordis.
 * @param options.namespace - namespace на проводе; по умолчанию равен ключу.
 * @returns замороженный объект binding.
 */
export function bindTypertRemote(service, serviceKey, options = {}) {
  validateName('service key', serviceKey);
  const namespace = options.namespace ?? serviceKey;
  validateName('namespace', namespace);

  // Gateway принимает только binding, указывающий на сам сервис: так плагин не
  // может опубликовать чужой namespace.
  return Object.freeze({
    service,
    serviceKey,
    namespace,
  });
}
