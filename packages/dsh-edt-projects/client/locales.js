// Локаль панели: словари, подстановка и переводчик.
//
// Тексты состояний — отдельные ключи, а не склейка слов в компонентах: так
// английский и русский не расходятся, а тест паритета ключей остаётся
// осмысленным. Подстановка `{value}` реализована здесь, чтобы компоненты не
// занимались форматированием.

/** Словарь английских строк. */
export const en = {
  panel: '1C',
  title: '1C project status',
  intro: 'Activation, EDT route and MCP servers for the selected Workspace.',
  refresh: 'Refresh',
  refreshing: 'Refreshing…',
  workspaceLabel: 'Workspace',
  sessionLabel: 'Session',
  selectWorkspace: 'Select a Workspace',
  selectSession: 'Select a Session',
  noWorkspace: 'No Workspace is registered yet.',
  noSession: 'This Workspace has no Sessions.',
  loading: 'Reading project status…',
  readError: 'Could not read the project status',
  retry: 'Retry',
  lastUpdated: 'Updated',
  stale: 'Data may be stale',
  pluginsOff: 'The 1C plugin is off for this project',
  pluginsOffHint: 'Add .dsh-1c.json to the project or enable it in the projects list.',
  noWorktree: 'No EDT workspace for this route',
  noWorktreeHint: 'An EDT workspace is started only for a linked git worktree.',
  noAgent: 'The Session has no live agent',
  noAgentHint: 'Connection state and tool counts are unknown until the Session runs.',
  sectionProject: 'Project',
  sectionRoute: 'Route',
  sectionEdt: 'EDT workspace',
  sectionServers: 'MCP servers',
  sectionDiagnostics: 'Diagnostics',
  sectionDetails: 'Technical details',
  activation: 'Activation',
  reasonEnabled: 'enabled: true in settings',
  reasonDisabled: 'enabled: false in settings',
  reasonProjectFile: '.dsh-1c.json in the project',
  reasonAllowlist: 'Listed in projects',
  reasonNotSelected: 'Not selected: no .dsh-1c.json and not listed in projects',
  inherited: 'inherited from the main checkout',
  routeMain: 'Main checkout',
  routeWorktree: 'Linked worktree',
  routeNone: 'Not a git repository',
  root: 'Root',
  mainRoot: 'Main checkout',
  cwd: 'Working directory',
  worktreeOverride: 'Overridden by edt_workspace root',
  state: 'State',
  status: 'Status',
  process: 'Process',
  health: 'Health endpoint',
  toolsCount: 'Tools',
  port: 'Port',
  pid: 'PID',
  startedAt: 'Started',
  phase: 'Phase',
  phaseElapsed: 'Phase elapsed',
  importProgress: 'Import',
  importedProjects: 'Imported projects',
  memoryWarning: 'Import ran close to the memory limit',
  logs: 'Logs',
  workspaceDir: 'Workspace',
  buildDir: 'Build directory',
  noStatistics: 'No data',
  serverName: 'Server',
  serverState: 'State',
  serverTransport: 'Transport',
  serverTools: 'Tools',
  serverConnection: 'Connection',
  serverError: 'Last error',
  configured: 'configured',
  notConfigured: 'not configured',
  processAlive: 'running',
  processNotRunning: 'not running',
  processUnknown: 'unknown',
  healthReady: 'ready',
  healthNotReady: 'not ready',
  healthUnknown: 'unknown',
  stateMounted: 'mounted',
  stateConfigured: 'configured (mounts with the session)',
  stateProvisioned: 'configured (starts on demand)',
  stateLazy: 'lazy (mounts on demand)',
  stateUnavailable: 'not configured',
  stateFailed: 'failed',
  stateStarting: 'starting',
  stateUnknown: 'unknown',
  elapsedSeconds: '{value} s',
  elapsedMinutes: '{value} min',
  capabilitiesNote: 'This panel is read-only: it does not start, stop or reconfigure anything.',
  noSelection: 'Choose a Workspace and a Session to read the status.',
};

/** Словарь русских строк. */
export const ru = {
  panel: '1С',
  title: 'Состояние 1С-проекта',
  intro: 'Включённость, маршрут к EDT и MCP-серверы выбранного Workspace.',
  refresh: 'Обновить',
  refreshing: 'Обновление…',
  workspaceLabel: 'Workspace',
  sessionLabel: 'Сессия',
  selectWorkspace: 'Выберите Workspace',
  selectSession: 'Выберите сессию',
  noWorkspace: 'Пока нет ни одного зарегистрированного Workspace.',
  noSession: 'В этом Workspace нет сессий.',
  loading: 'Читаю состояние проекта…',
  readError: 'Не удалось прочитать состояние проекта',
  retry: 'Повторить',
  lastUpdated: 'Обновлено',
  stale: 'Данные могут быть устаревшими',
  pluginsOff: 'Плагин 1С для этого проекта выключен',
  pluginsOffHint: 'Добавьте .dsh-1c.json в проект или включите путь в списке projects.',
  noWorktree: 'Для этого маршрута нет EDT-workspace',
  noWorktreeHint: 'EDT-workspace поднимается только для linked git worktree.',
  noAgent: 'У сессии нет живого агента',
  noAgentHint: 'Состояние соединения и число инструментов неизвестны, пока сессия не запущена.',
  sectionProject: 'Проект',
  sectionRoute: 'Маршрут',
  sectionEdt: 'EDT-workspace',
  sectionServers: 'MCP-серверы',
  sectionDiagnostics: 'Диагностика',
  sectionDetails: 'Технические детали',
  activation: 'Включённость',
  reasonEnabled: 'enabled: true в настройках',
  reasonDisabled: 'enabled: false в настройках',
  reasonProjectFile: 'есть .dsh-1c.json проекта',
  reasonAllowlist: 'путь в списке projects',
  reasonNotSelected: 'не выбран: нет .dsh-1c.json и его нет в projects',
  inherited: 'наследовано из основного checkout',
  routeMain: 'Основной checkout',
  routeWorktree: 'Linked worktree',
  routeNone: 'Не git-репозиторий',
  root: 'Корень',
  mainRoot: 'Основной checkout',
  cwd: 'Рабочий каталог',
  worktreeOverride: 'Переопределён параметром edt_workspace root',
  state: 'Состояние',
  status: 'Статус',
  process: 'Процесс',
  health: 'Health-эндпоинт',
  toolsCount: 'Инструменты',
  port: 'Порт',
  pid: 'PID',
  startedAt: 'Запущен',
  phase: 'Фаза',
  phaseElapsed: 'Длительность фазы',
  importProgress: 'Импорт',
  importedProjects: 'Импортировано проектов',
  memoryWarning: 'Импорт шёл на пределе памяти',
  logs: 'Логи',
  workspaceDir: 'Workspace',
  buildDir: 'Каталог build',
  noStatistics: 'Нет данных',
  serverName: 'Сервер',
  serverState: 'Состояние',
  serverTransport: 'Транспорт',
  serverTools: 'Инструменты',
  serverConnection: 'Соединение',
  serverError: 'Последняя ошибка',
  configured: 'настроен',
  notConfigured: 'не настроен',
  processAlive: 'запущен',
  processNotRunning: 'не запущен',
  processUnknown: 'неизвестно',
  healthReady: 'готова',
  healthNotReady: 'не готова',
  healthUnknown: 'неизвестно',
  stateMounted: 'подключён',
  stateConfigured: 'настроен (подключится с сессией)',
  stateProvisioned: 'настроен (запустится по требованию)',
  stateLazy: 'ленивый (по требованию)',
  stateUnavailable: 'не настроен',
  stateFailed: 'ошибка',
  stateStarting: 'запускается',
  stateUnknown: 'неизвестно',
  elapsedSeconds: '{value} с',
  elapsedMinutes: '{value} мин',
  capabilitiesNote: 'Панель только читает: она не запускает, не останавливает и не меняет настройки.',
  noSelection: 'Выберите Workspace и сессию, чтобы прочитать состояние.',
};

/** Словари по коду языка. */
export const DICTIONARIES = { en, ru };

/**
 * Создаёт переводчик для страницы.
 *
 * Использует перевод DSH, если он дан слотом; иначе — собственный словарь по
 * языку интерфейса. Подстановка `{value}` общая для обоих путей.
 * @param translate - функция перевода с ключом (обычно `t` из слотов).
 * @param language - код языка, когда слота локали нет.
 * @returns `(key, params?) => string`.
 */
export function createTranslator(translate, language = 'en') {
  const dictionary = DICTIONARIES[language] ?? en;
  return (key, params) => {
    let text;
    try {
      text = translate(key, params);
    } catch {
      text = undefined;
    }
    if (typeof text !== 'string' || text === '' || text === key) text = dictionary[key] ?? key;
    if (params === undefined) return text;
    return Object.entries(params).reduce(
      (acc, [name, value]) => acc.replaceAll(`{${name}}`, String(value)),
      text,
    );
  };
}
