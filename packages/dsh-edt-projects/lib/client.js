window.__ModuleLoader__.load({
  id: "dsh-edt-projects",
  factory(require) {
    var module = { exports: {} };
    var exports = module.exports;
    var __css = "/* Панель состояния 1С: только токены темы DSH, без собственной палитры. */\n\n.edt-page {\n  container-type: inline-size;\n  display: flex;\n  flex-direction: column;\n  gap: 16px;\n  padding: 16px 20px 32px;\n  color: var(--dsw-alias-label-primary);\n  font: var(--dsw-font-sm-13, 13px/1.5 system-ui, sans-serif);\n}\n\n.edt-page__header {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 12px;\n  align-items: start;\n  justify-content: space-between;\n}\n\n.edt-page__title {\n  margin: 0;\n  font-size: 15px;\n  font-weight: 600;\n}\n\n.edt-page__intro,\n.edt-page__footnote {\n  margin: 4px 0 0;\n  color: var(--dsw-alias-label-secondary);\n}\n\n.edt-page__footnote {\n  border-top: 1px solid var(--dsw-alias-border-l2);\n  padding-top: 10px;\n}\n\n.edt-page__actions {\n  display: flex;\n  align-items: center;\n  gap: 10px;\n}\n\n.edt-page__updated {\n  color: var(--dsw-alias-label-tertiary);\n  font-variant-numeric: tabular-nums;\n}\n\n.edt-button {\n  border: 1px solid var(--dsw-alias-border-l3);\n  border-radius: 6px;\n  background: var(--dsw-alias-bg-layer-2);\n  color: var(--dsw-alias-label-primary);\n  cursor: pointer;\n  padding: 4px 10px;\n  font: inherit;\n}\n\n.edt-button:hover {\n  background: var(--dsw-alias-interactive-bg-hover);\n}\n\n.edt-button:focus-visible {\n  outline: 2px solid var(--dsw-alias-brand-primary);\n  outline-offset: 1px;\n}\n\n.edt-button:disabled {\n  cursor: default;\n  opacity: 0.55;\n}\n\n.edt-picker {\n  display: grid;\n  gap: 10px;\n  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));\n}\n\n/* Правая колонка: панель следует за чатом, селекторы не нужны. */\n.edt-page__follow {\n  margin: 0;\n  color: var(--dsw-alias-label-secondary);\n}\n\n.edt-page__follow::before {\n  content: '·';\n  margin-inline-end: 6px;\n  opacity: 0.5;\n}\n\n/* Кнопка входа в левой навигации: иконка в строку списка. */\n.edt-launch {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  width: 24px;\n  height: 24px;\n  padding: 0;\n  border: none;\n  border-radius: 6px;\n  background: transparent;\n  color: var(--dsw-alias-label-secondary);\n  cursor: pointer;\n}\n\n.edt-launch:hover:not(:disabled) {\n  background: var(--dsw-alias-interactive-bg-hover);\n  color: var(--dsw-alias-label-primary);\n}\n\n.edt-launch:disabled {\n  opacity: 0.4;\n  cursor: default;\n}\n\n.edt-launch:focus-visible {\n  outline: 2px solid var(--dsw-alias-border-focus);\n  outline-offset: 2px;\n}\n\n.edt-picker__field {\n  display: flex;\n  flex-direction: column;\n  gap: 4px;\n}\n\n.edt-picker__label {\n  color: var(--dsw-alias-label-secondary);\n}\n\n.edt-picker__empty {\n  color: var(--dsw-alias-label-tertiary);\n}\n\n.edt-select {\n  border: 1px solid var(--dsw-alias-border-l3);\n  border-radius: 6px;\n  background: var(--dsw-alias-bg-layer-1);\n  color: var(--dsw-alias-label-primary);\n  padding: 5px 8px;\n  font: inherit;\n  min-width: 0;\n}\n\n.edt-select:focus-visible {\n  outline: 2px solid var(--dsw-alias-brand-primary);\n  outline-offset: 1px;\n}\n\n.edt-section {\n  border: 1px solid var(--dsw-alias-border-l2);\n  border-radius: 8px;\n  padding: 12px 14px;\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n  background: var(--dsw-alias-bg-layer-1);\n}\n\n.edt-section__title {\n  margin: 0;\n  font-size: 13px;\n  font-weight: 600;\n  color: var(--dsw-alias-label-primary);\n}\n\n.edt-grid {\n  display: grid;\n  gap: 6px 18px;\n  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));\n}\n\n.edt-field {\n  display: flex;\n  gap: 8px;\n  align-items: baseline;\n  min-width: 0;\n}\n\n.edt-field__label {\n  color: var(--dsw-alias-label-tertiary);\n  flex: none;\n}\n\n.edt-field__value {\n  color: var(--dsw-alias-label-primary);\n  min-width: 0;\n  overflow-wrap: anywhere;\n}\n\n.edt-field__value--mono {\n  font-family: var(--dsw-font-mono, ui-monospace, monospace);\n  font-size: 0.95em;\n}\n\n.edt-field__value--empty {\n  color: var(--dsw-alias-label-tertiary);\n}\n\n.edt-badges {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 8px;\n}\n\n.edt-badge {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  border: 1px solid var(--dsw-alias-border-l3);\n  border-radius: 999px;\n  padding: 2px 9px;\n  background: var(--dsw-alias-bg-layer-2);\n  white-space: nowrap;\n}\n\n.edt-badge__mark {\n  font-size: 0.8em;\n  line-height: 1;\n}\n\n.edt-badge--success .edt-badge__mark {\n  color: var(--dsw-alias-state-success-primary);\n}\n\n.edt-badge--warn .edt-badge__mark {\n  color: var(--dsw-alias-state-warn-primary);\n}\n\n.edt-badge--error .edt-badge__mark {\n  color: var(--dsw-alias-state-error-primary);\n}\n\n.edt-badge--idle .edt-badge__mark {\n  color: var(--dsw-alias-state-idle-primary);\n}\n\n.edt-note {\n  border: 1px solid var(--dsw-alias-border-l2);\n  border-radius: 8px;\n  padding: 10px 12px;\n  background: var(--dsw-alias-bg-layer-2);\n  color: var(--dsw-alias-label-secondary);\n}\n\n.edt-note--error {\n  border-color: var(--dsw-alias-state-error-primary);\n}\n\n.edt-note--warn {\n  border-color: var(--dsw-alias-state-warn-primary);\n}\n\n.edt-note__title {\n  margin: 0;\n  color: var(--dsw-alias-label-primary);\n  font-weight: 600;\n}\n\n.edt-note__hint {\n  margin: 4px 0 0;\n}\n\n.edt-details summary {\n  cursor: pointer;\n  color: var(--dsw-alias-label-secondary);\n}\n\n.edt-details[open] summary {\n  margin-bottom: 8px;\n}\n\n.edt-list {\n  margin: 0;\n  padding-left: 18px;\n  color: var(--dsw-alias-label-secondary);\n}\n\n.edt-list__item--error {\n  color: var(--dsw-alias-label-error);\n}\n\n.edt-list__item--warning {\n  color: var(--dsw-alias-label-warning, var(--dsw-alias-label-secondary));\n}\n\n.edt-list__item--info {\n  color: var(--dsw-alias-label-secondary);\n}\n\n.edt-table {\n  width: 100%;\n  border-collapse: collapse;\n  font-size: 0.95em;\n}\n\n.edt-table th,\n.edt-table td {\n  text-align: left;\n  padding: 6px 8px;\n  border-bottom: 1px solid var(--dsw-alias-border-l2);\n  vertical-align: top;\n}\n\n.edt-table thead th {\n  color: var(--dsw-alias-label-tertiary);\n  font-weight: 500;\n}\n\n.edt-table__name {\n  font-family: var(--dsw-font-mono, ui-monospace, monospace);\n}\n\n.edt-table__muted {\n  color: var(--dsw-alias-label-tertiary);\n}\n\n.edt-table__mono {\n  font-family: var(--dsw-font-mono, ui-monospace, monospace);\n}\n\n.edt-table__error {\n  display: block;\n  color: var(--dsw-alias-label-error);\n  margin-top: 2px;\n  overflow-wrap: anywhere;\n}\n\n@container (max-width: 520px) {\n  .edt-page {\n    padding: 12px 12px 24px;\n  }\n\n  .edt-grid {\n    grid-template-columns: 1fr;\n  }\n\n  .edt-table {\n    display: block;\n    overflow-x: auto;\n  }\n}\n\n@media (prefers-reduced-motion: reduce) {\n  .edt-page * {\n    transition: none !important;\n  }\n}\n";
    var __styleId = "dsh-edt-projects-panel";
    function __installPanelStyle() {
      if (typeof document === "undefined") return;
      if (document.getElementById(__styleId) !== null) return;
      var element = document.createElement("style");
      element.id = __styleId;
      element.textContent = __css;
      document.head.appendChild(element);
    }
    exports.__installPanelStyle = __installPanelStyle;
    globalThis.__dshEdtPanelStyle = __installPanelStyle;
    Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
    // \0rolldown/runtime.js
    var __create = Object.create;
    var __defProp = Object.defineProperty;
    var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
    var __getOwnPropNames = Object.getOwnPropertyNames;
    var __getProtoOf = Object.getPrototypeOf;
    var __hasOwnProp = Object.prototype.hasOwnProperty;
    var __copyProps = (to, from, except, desc) => {
    	if (from && typeof from === "object" || typeof from === "function") {
    		for (let key of __getOwnPropNames(from)) if (!__hasOwnProp.call(to, key) && key !== except) {
    			desc = __getOwnPropDesc(from, key);
    			__defProp(to, key, {
    				get: desc && desc.get && !desc.configurable ? desc.get : () => from[key],
    				enumerable: !desc || desc.enumerable
    			});
    		}
    	}
    	return to;
    };
    var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(isNodeMode || !mod || !mod.__esModule || !__hasOwnProp.call(mod, "default") ? __defProp(target, "default", {
    	value: mod,
    	enumerable: true
    }) : target, mod));
    let react = require("react");
    let zod = require("zod");
    react = __toESM(react, 1);
    // node_modules/@deepseek-ai/dsh-typert-protocol/lib/types/remote-info.js
    /** Lazy assembly of generated Remote definitions using caller-supplied Zod; no runtime imports. */
    /**
    * Retain one generated definition per endpoint without constructing parsers or projections.
    * The class instance builds its shared descriptor/method index on first access;
    * input schemas and JSON Schema projections are cached only when requested.
    * @param spec - compiler-produced method facts and Zod factories.
    * @param zod - the generated artifact's Zod runtime for named-input parsers.
    * @returns a lazy, mountable info instance with no registration or transport effects.
    */
    function createTypertRemoteInfo(spec, zod) {
    	return new RemoteInfo(spec, zod);
    }
    var RemoteInfo = class {
    	spec;
    	zod;
    	index;
    	constructor(spec, zod) {
    		this.spec = spec;
    		this.zod = zod;
    	}
    	get package() {
    		return this.spec.package;
    	}
    	get descriptors() {
    		return this.resolve().descriptors;
    	}
    	get methods() {
    		return this.resolve().methods;
    	}
    	resolve() {
    		if (this.index !== void 0) return this.index;
    		const zod = this.zod;
    		const descriptors = [];
    		const methods = Object.create(null);
    		for (const [endpoint, definition] of Object.entries(this.spec.methods)) {
    			const separator = endpoint.indexOf("/");
    			const namespace = endpoint.slice(0, separator);
    			const method = endpoint.slice(separator + 1);
    			const parameters = definition.parameters.map((parameter) => ({
    				...parameter,
    				wire: parameter.wire ?? parameter.name
    			}));
    			const descriptor = {
    				...definition,
    				id: `${this.spec.package}#${endpoint}`,
    				namespace,
    				method,
    				parameters,
    				result: definition.result.description === void 0 ? definition.result : new ResultValue(definition.result)
    			};
    			if (definition.invocation.kind === "direct") {
    				const inputs = [];
    				methods[endpoint] = Object.assign(descriptor, {
    					input(options) {
    						const strict = options?.strict === true;
    						return inputs[strict ? 1 : 0] ??= new NamedInput(parameters, strict, zod);
    					},
    					invoke(remote, input, signal) {
    						const named = input;
    						const values = parameters.map((parameter) => named[parameter.wire]);
    						if (definition.cancellation !== void 0) values.push(signal);
    						const receiver = Reflect.get(remote, namespace);
    						return Reflect.get(receiver, method).apply(receiver, values);
    					}
    				});
    			}
    			descriptors.push(descriptor);
    		}
    		return this.index = {
    			descriptors,
    			methods
    		};
    	}
    };
    function optional(parameter) {
    	return parameter.source === "json" && parameter.acceptsUndefined === true;
    }
    var NamedInput = class {
    	parameters;
    	strict;
    	zod;
    	schema;
    	projection;
    	constructor(parameters, strict, zod) {
    		this.parameters = parameters;
    		this.strict = strict;
    		this.zod = zod;
    	}
    	codec(parameter) {
    		return this.strict ? parameter.strictCodec : parameter.codec;
    	}
    	create = () => this.schema ??= this.zod.strictObject(Object.fromEntries(this.parameters.map((parameter) => {
    		const value = this.codec(parameter).create();
    		return [parameter.wire, optional(parameter) ? value.optional() : value.nonoptional()];
    	})));
    	get jsonSchema() {
    		return this.project().jsonSchema;
    	}
    	get jsonSchemaError() {
    		return this.project().jsonSchemaError;
    	}
    	project() {
    		if (this.projection !== void 0) return this.projection;
    		const unavailable = this.parameters.find((parameter) => this.codec(parameter).jsonSchema === void 0);
    		if (unavailable !== void 0) return this.projection = { jsonSchemaError: this.codec(unavailable).jsonSchemaError ?? `No JSON Schema for parameter ${unavailable.wire}` };
    		return this.projection = { jsonSchema: {
    			type: "object",
    			properties: Object.fromEntries(this.parameters.map((parameter) => [parameter.wire, {
    				...this.codec(parameter).jsonSchema,
    				...parameter.description === void 0 ? {} : { description: parameter.description }
    			}])),
    			required: this.parameters.filter((parameter) => !optional(parameter)).map((parameter) => parameter.wire),
    			additionalProperties: false
    		} };
    	}
    };
    var ResultValue = class {
    	spec;
    	projection;
    	constructor(spec) {
    		this.spec = spec;
    	}
    	get mode() {
    		return this.spec.mode;
    	}
    	get typeSymbol() {
    		return this.spec.typeSymbol;
    	}
    	get create() {
    		return this.spec.create;
    	}
    	get decode() {
    		return this.spec.decode;
    	}
    	get encode() {
    		return this.spec.encode;
    	}
    	get description() {
    		return this.spec.description;
    	}
    	get jsonSchemaError() {
    		return this.spec.jsonSchemaError;
    	}
    	get jsonSchema() {
    		if (this.projection === void 0) {
    			const schema = this.spec.jsonSchema;
    			this.projection = { value: schema === void 0 ? void 0 : {
    				...schema,
    				description: this.spec.description
    			} };
    		}
    		return this.projection.value;
    	}
    };
    // packages/dsh-edt-projects/client/status-schema.js
    /** Namespace Remote-контракта панели. */
    const EDT_STATUS_NAMESPACE = "edtStatus";
    /** Пакет-владелец контракта (совпадает с name в package.json бандла). */
    const EDT_STATUS_PACKAGE = "dsh-edt-projects";
    /** Состояния живости процесса EDT. */
    const PROCESS_STATES = [
    	"alive",
    	"not-running",
    	"unknown"
    ];
    /** Состояния ответа HTTP-пробы `/health`. */
    const HEALTH_STATES = [
    	"ready",
    	"not-ready",
    	"unknown"
    ];
    /** Виды маршрута проекта. */
    const ROUTE_KINDS = [
    	"main-checkout",
    	"linked-worktree",
    	"no-repository"
    ];
    const requestSchema = () => zod.z.strictObject({
    	workspaceId: zod.z.string().min(1),
    	sessionId: zod.z.string().min(1)
    });
    const diagnosticSchema = () => zod.z.object({
    	source: zod.z.string(),
    	kind: zod.z.string(),
    	code: zod.z.string().optional(),
    	message: zod.z.string()
    });
    const importSchema = () => zod.z.object({
    	current: zod.z.number(),
    	total: zod.z.number(),
    	project: zod.z.string().optional()
    });
    const memoryWarningSchema = () => zod.z.object({
    	usedMb: zod.z.number().optional(),
    	totalMb: zod.z.number().optional(),
    	text: zod.z.string().optional()
    });
    const workspaceRouteSchema = () => zod.z.object({
    	state: zod.z.string(),
    	status: zod.z.string().optional(),
    	reason: zod.z.string().optional(),
    	message: zod.z.string().optional(),
    	buildDir: zod.z.string().optional(),
    	wsDir: zod.z.string().optional(),
    	wsName: zod.z.string().optional(),
    	logsDir: zod.z.string().optional(),
    	port: zod.z.number().optional(),
    	pid: zod.z.number().optional(),
    	startedAt: zod.z.string().optional()
    });
    const statusSchema = () => zod.z.object({
    	schemaVersion: zod.z.number(),
    	workspace: zod.z.object({
    		id: zod.z.string().optional(),
    		title: zod.z.string().optional(),
    		path: zod.z.string().optional(),
    		sessionId: zod.z.string().optional()
    	}),
    	readAt: zod.z.string(),
    	activation: zod.z.object({
    		enabled: zod.z.boolean(),
    		reason: zod.z.string(),
    		entry: zod.z.string().optional(),
    		inherited: zod.z.boolean()
    	}),
    	route: zod.z.object({
    		kind: zod.z.enum(ROUTE_KINDS),
    		cwd: zod.z.string().optional(),
    		root: zod.z.string().optional(),
    		mainRoot: zod.z.string().optional(),
    		workspaceOverride: zod.z.boolean(),
    		workspace: workspaceRouteSchema(),
    		repositories: zod.z.array(zod.z.object({
    			root: zod.z.string().optional(),
    			mainRoot: zod.z.string().optional(),
    			isWorktree: zod.z.boolean()
    		}))
    	}),
    	edt: zod.z.object({
    		process: zod.z.enum(PROCESS_STATES),
    		health: zod.z.enum(HEALTH_STATES),
    		markerReady: zod.z.boolean().optional(),
    		phase: zod.z.string().optional(),
    		since: zod.z.string().optional(),
    		updated: zod.z.string().optional(),
    		elapsedMs: zod.z.number().optional(),
    		updatedAgoMs: zod.z.number().optional(),
    		detail: zod.z.string().optional(),
    		import: importSchema().optional(),
    		importedCount: zod.z.number().optional(),
    		memoryWarning: memoryWarningSchema().optional(),
    		warnings: zod.z.array(zod.z.string()),
    		dataUpdatedAt: zod.z.string().optional(),
    		tools: zod.z.number().optional(),
    		toolsKnown: zod.z.boolean(),
    		reason: zod.z.string().optional()
    	}),
    	servers: zod.z.array(zod.z.object({
    		name: zod.z.string(),
    		configured: zod.z.boolean(),
    		state: zod.z.string(),
    		scope: zod.z.string(),
    		transport: zod.z.string().optional(),
    		root: zod.z.string().optional(),
    		endpoint: zod.z.string().optional(),
    		tools: zod.z.number().optional(),
    		connection: zod.z.string().optional(),
    		error: zod.z.string().optional()
    	})),
    	diagnostics: zod.z.array(diagnosticSchema())
    });
    const frameSchema = () => zod.z.union([zod.z.object({
    	type: zod.z.literal("baseline"),
    	status: statusSchema()
    }), zod.z.object({
    	type: zod.z.literal("changed"),
    	status: statusSchema()
    })]);
    /** Безопасная проекция zod-схемы в JSON Schema для потребителей Remote. */
    function toJsonSchema(schema) {
    	try {
    		return zod.z.toJSONSchema(schema, { io: "input" });
    	} catch {
    		return;
    	}
    }
    /**
    * Один строгий кодек для значения, реально проверяемого на границе.
    * @param typeSymbol - символ типа в реестре Typert.
    * @param create - фабрика zod-схемы.
    * @param description - описание значения для потребителей.
    */
    const strictCodec = (typeSymbol, create, description) => {
    	const jsonSchema = toJsonSchema(create());
    	return {
    		mode: "strict",
    		typeSymbol,
    		create,
    		...description === void 0 ? {} : { description },
    		...jsonSchema === void 0 ? { jsonSchemaError: `JSON Schema is not available for ${typeSymbol}` } : { jsonSchema }
    	};
    };
    /**
    * Параметр `request` для методов `edtStatus/read` и `edtStatus/follow`.
    * Обычный и strict-режимы используют один строгий объектный парсер, поэтому
    * `input({ strict: true })` и `jsonSchema` всегда доступны потребителю.
    */
    const requestParameter = (endpoint, description) => {
    	const typeSymbol = `${EDT_STATUS_PACKAGE}#${EDT_STATUS_NAMESPACE}/${endpoint}:request`;
    	const codec = strictCodec(typeSymbol, requestSchema, description);
    	return {
    		name: "request",
    		wire: "request",
    		source: "json",
    		codec,
    		strictCodec: codec
    	};
    };
    /** Контракт для ctx.remote.$mount(); экспорт по умолчанию — требование загрузчика. */
    const TYPERT_REMOTE = createTypertRemoteInfo({
    	package: EDT_STATUS_PACKAGE,
    	methods: {
    		[`${EDT_STATUS_NAMESPACE}/read`]: {
    			service: "edtStatus",
    			description: "Read the 1C project status for one Workspace Session.",
    			invocation: { kind: "direct" },
    			parameters: [requestParameter("read", "Workspace and Session to read.")],
    			cancellation: { parameter: "signal" },
    			result: strictCodec(`${EDT_STATUS_PACKAGE}#${EDT_STATUS_NAMESPACE}/read:result`, statusSchema)
    		},
    		[`${EDT_STATUS_NAMESPACE}/follow`]: {
    			service: "edtStatus",
    			description: "Follow the 1C project status while the panel is visible.",
    			mode: "stream",
    			invocation: { kind: "direct" },
    			parameters: [requestParameter("follow", "Workspace and Session to follow.")],
    			cancellation: { parameter: "signal" },
    			result: strictCodec(`${EDT_STATUS_PACKAGE}#${EDT_STATUS_NAMESPACE}/follow:result`, frameSchema)
    		}
    	}
    }, zod.z);
    // packages/dsh-edt-projects/client/api.js
    /**
    * Человеческое сообщение из RemoteFailure или исключения.
    * @param error - ошибка карьера, бизнес-ошибка или обычное исключение.
    * @returns короткий текст для панели.
    */
    function failureMessage(error) {
    	if (error === void 0 || error === null) return "Неизвестная ошибка";
    	if (typeof error === "string") return error;
    	if (typeof error === "object" && typeof error.message === "string" && error.message !== "") {
    		const code = typeof error.code === "string" ? error.code : "";
    		if (code === "" || error.message.startsWith(`${code}:`)) return error.message;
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
    function asRemoteError(failure) {
    	const code = typeof failure?.code === "string" ? failure.code : "gateway/internal";
    	const message = typeof failure?.message === "string" ? failure.message : "Remote call failed";
    	const error = new Error(code === "" ? message : `${code}: ${message}`);
    	error.name = "RemoteFailure";
    	error.code = code;
    	error.details = failure?.details;
    	return error;
    }
    /**
    * Обёртка над namespace `edtStatus`.
    * @param remote - `ctx.remote` браузерного приложения.
    */
    function createStatusApi(remote) {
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
    		}
    	};
    }
    // packages/dsh-edt-projects/client/generation.js
    /**
    * Создаёт контроллер поколений.
    * @returns `{ begin, stop, accepts }`.
    */
    function createGenerationControl() {
    	let current = 0;
    	let controller;
    	return {
    		/** Начинает новое поколение, отменяя предыдущее. */
    		begin() {
    			controller?.abort();
    			current += 1;
    			controller = new AbortController();
    			return {
    				number: current,
    				signal: controller.signal
    			};
    		},
    		/** Отменяет текущее поколение (скрытие панели, размонтирование). */
    		stop() {
    			controller?.abort();
    			controller = void 0;
    		},
    		/**
    		* Принимать ли ответ этого поколения.
    		* @param request - объект, который вернул `begin()`.
    		*/
    		accepts(request) {
    			return request !== void 0 && request.number === current && request.signal.aborted === false;
    		}
    	};
    }
    // packages/dsh-edt-projects/client/useProjectStatus.js
    /** Период резервного чтения, когда поток недоступен. */
    const FALLBACK_POLL_MS = 5e3;
    /**
    * Хук панели.
    * @param options.remote - `ctx.remote` браузерного приложения.
    * @param options.active - видна ли панель сейчас.
    * @param options.initialTarget - `{ workspaceId, sessionId }` текущего чата.
    * @returns состояние панели и действия.
    */
    function useProjectStatus(options) {
    	const { remote, active, initialTarget } = options;
    	const api = (0, react.useMemo)(() => createStatusApi(remote), [remote]);
    	const [target, setTarget] = (0, react.useState)(initialTarget);
    	const [status, setStatus] = (0, react.useState)(void 0);
    	const [error, setError] = (0, react.useState)(void 0);
    	const [initialLoading, setInitialLoading] = (0, react.useState)(false);
    	const [refreshing, setRefreshing] = (0, react.useState)(false);
    	const loading = initialLoading || refreshing;
    	const streamGeneration = (0, react.useRef)(createGenerationControl());
    	const readGeneration = (0, react.useRef)(createGenerationControl());
    	const userChose = (0, react.useRef)(false);
    	const stopAll = (0, react.useCallback)(() => {
    		streamGeneration.current.stop();
    		readGeneration.current.stop();
    	}, []);
    	(0, react.useEffect)(() => {
    		if (!active) {
    			readGeneration.current.stop();
    			setRefreshing(false);
    		}
    	}, [active]);
    	(0, react.useEffect)(() => {
    		if (userChose.current || initialTarget === void 0) return;
    		if (target?.workspaceId === initialTarget.workspaceId && target?.sessionId === initialTarget.sessionId) return;
    		stopAll();
    		setStatus(void 0);
    		setError(void 0);
    		setInitialLoading(false);
    		setRefreshing(false);
    		setTarget(initialTarget);
    	}, [
    		initialTarget?.workspaceId,
    		initialTarget?.sessionId,
    		stopAll
    	]);
    	/** Перечитывает снимок один раз (кнопка «Обновить»), не отменяя подписку. */
    	const refresh = (0, react.useCallback)(async () => {
    		if (!active || target === void 0 || target.sessionId === "") return;
    		const control = readGeneration.current;
    		const request = control.begin();
    		setRefreshing(true);
    		try {
    			const next = await api.read(target, request.signal);
    			if (!control.accepts(request)) return;
    			setStatus(next);
    			setError(void 0);
    		} catch (reason) {
    			if (!control.accepts(request)) return;
    			setError(failureMessage(reason));
    		} finally {
    			if (control.accepts(request)) setRefreshing(false);
    		}
    	}, [
    		active,
    		api,
    		target
    	]);
    	const streamTarget = (0, react.useMemo)(() => target?.workspaceId === void 0 || target?.sessionId === void 0 || target.sessionId === "" ? void 0 : {
    		workspaceId: target.workspaceId,
    		sessionId: target.sessionId
    	}, [target?.workspaceId, target?.sessionId]);
    	(0, react.useEffect)(() => {
    		if (!active || streamTarget === void 0) {
    			setInitialLoading(false);
    			return;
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
    			setError(void 0);
    			setInitialLoading(false);
    		};
    		setInitialLoading(true);
    		(async () => {
    			try {
    				handle = api.follow(streamTarget, request.signal);
    				for await (const frame of handle) {
    					if (disposed || !control.accepts(request)) break;
    					if (frame !== void 0 && frame.status !== void 0) apply(frame.status);
    				}
    			} catch (reason) {
    				if (disposed || request.signal.aborted) return;
    				setError(failureMessage(reason));
    				setInitialLoading(false);
    				fallback = setInterval(() => {
    					if (disposed || pollInFlight) return;
    					pollInFlight = true;
    					const pollControl = readGeneration.current;
    					const poll = pollControl.begin();
    					api.read(streamTarget, poll.signal).then((next) => {
    						if (disposed || !pollControl.accepts(poll)) return;
    						setStatus(next);
    						setError(void 0);
    					}).catch(() => {}).finally(() => {
    						pollInFlight = false;
    						if (!disposed && pollControl.accepts(poll)) setInitialLoading(false);
    					});
    				}, FALLBACK_POLL_MS);
    			}
    		})();
    		return () => {
    			disposed = true;
    			if (fallback !== void 0) clearInterval(fallback);
    			handle?.dispose?.();
    			control.stop();
    		};
    	}, [
    		active,
    		api,
    		streamTarget
    	]);
    	(0, react.useEffect)(() => stopAll, [stopAll]);
    	return {
    		target,
    		status,
    		error,
    		loading,
    		refresh,
    		selectTarget: (0, react.useCallback)((next) => {
    			userChose.current = true;
    			stopAll();
    			setStatus(void 0);
    			setError(void 0);
    			setInitialLoading(false);
    			setRefreshing(false);
    			setTarget(next);
    		}, [stopAll])
    	};
    }
    // packages/dsh-edt-projects/client/presentation.js
    /** Соответствие «код состояния процесса → ключ локали». */
    const PROCESS_KEYS = {
    	[PROCESS_STATES[0]]: "processAlive",
    	[PROCESS_STATES[1]]: "processNotRunning",
    	[PROCESS_STATES[2]]: "processUnknown"
    };
    /** Соответствие «готовность → ключ локали». */
    const HEALTH_KEYS = {
    	[HEALTH_STATES[0]]: "healthReady",
    	[HEALTH_STATES[1]]: "healthNotReady",
    	[HEALTH_STATES[2]]: "healthUnknown"
    };
    /** Ключ локали для вида маршрута. */
    const ROUTE_KEY = {
    	[ROUTE_KINDS[0]]: "routeMain",
    	[ROUTE_KINDS[1]]: "routeWorktree",
    	[ROUTE_KINDS[2]]: "routeNone"
    };
    /** Ключ локали для причины включённости. */
    const REASON_KEY = {
    	enabled: "reasonEnabled",
    	disabled: "reasonDisabled",
    	"project-file": "reasonProjectFile",
    	allowlist: "reasonAllowlist",
    	"not-selected": "reasonNotSelected"
    };
    /** Ключ локали для текста состояния сервера. */
    const SERVER_STATE_KEY = {
    	mounted: "stateMounted",
    	configured: "stateConfigured",
    	provisioned: "stateProvisioned",
    	lazy: "stateLazy",
    	unavailable: "stateUnavailable",
    	failed: "stateFailed",
    	starting: "stateStarting",
    	unknown: "stateUnknown"
    };
    /** Тон процесса: живой — успех, остановленный — нейтрально, неизвестный — предупреждение. */
    function processTone(process) {
    	if (process === "alive") return "success";
    	if (process === "not-running") return "idle";
    	return "warn";
    }
    /** Тон health: готов — успех, не готов — ошибка, неизвестно — предупреждение. */
    function healthTone(health) {
    	if (health === "ready") return "success";
    	if (health === "not-ready") return "error";
    	return "warn";
    }
    /** Видимый текст состояния процесса. */
    function processLabel(t, process) {
    	return t(PROCESS_KEYS[process] ?? "processUnknown");
    }
    /** Видимый текст готовности. */
    function healthLabel(t, health) {
    	return t(HEALTH_KEYS[health] ?? "healthUnknown");
    }
    /**
    * Тон состояния MCP-сервера.
    *
    * `lazy` — нормальный рабочий режим, а не ошибка: сервер подключится по
    * требованию. `failed` — единственное красное состояние.
    */
    function serverTone(server) {
    	if (server?.state === "failed" || server?.connection === "failed") return "error";
    	if (server?.state === "unavailable") return "idle";
    	if (server?.state === "starting" || server?.connection === "reconnecting") return "warn";
    	if (server?.state === "mounted") return "success";
    	return "idle";
    }
    /**
    * Человеческое описание состояния сервера одной строкой.
    * @param t - переводчик.
    * @param server - запись снимка.
    */
    function serverStateText(t, server) {
    	const state = server?.state ?? "unknown";
    	if (state === "mounted") return server?.connection === void 0 ? t("stateMounted") : `${t("stateMounted")} · ${server.connection}`;
    	return t(SERVER_STATE_KEY[state] ?? "stateUnknown");
    }
    /** Форматирует длительность фазы через локаль. */
    function elapsedText(t, ms) {
    	if (!Number.isFinite(ms) || ms < 0) return void 0;
    	const totalSeconds = Math.round(ms / 1e3);
    	if (totalSeconds < 60) return t("elapsedSeconds", { value: totalSeconds });
    	return t("elapsedMinutes", { value: Math.round(totalSeconds / 60) });
    }
    /**
    * Время для ячейки: только часы/минуты/секунды, дата — в подсказке.
    * @param iso - ISO-строка или undefined.
    * @param localeTag - тег языка.
    */
    function formatMoment(iso, localeTag = "en") {
    	if (typeof iso !== "string" || iso === "") return void 0;
    	const date = new Date(iso);
    	if (Number.isNaN(date.getTime())) return void 0;
    	return date.toLocaleTimeString(localeTag, {
    		hour: "2-digit",
    		minute: "2-digit",
    		second: "2-digit"
    	});
    }
    // packages/dsh-edt-projects/client/components/ServersTable.jsx
    const h$3 = react.default.createElement;
    /** Тон бейджа: три уровня плюс нейтральный. */
    const TONE = {
    	success: "success",
    	warn: "warn",
    	error: "error",
    	idle: "idle"
    };
    /** Символ состояния: смысл несут и текст, и форма, а не только цвет. */
    const MARK = {
    	success: "●",
    	warn: "▲",
    	error: "✕",
    	idle: "○"
    };
    /**
    * Бейдж состояния.
    * @param props.tone - `success | warn | error | idle`.
    * @param props.label - видимый текст (никогда не пустой).
    * @param props.title - подсказка с подробностями.
    */
    function StatusBadge({ tone = "idle", label, title }) {
    	const resolved = TONE[tone] ?? "idle";
    	return h$3("span", {
    		className: `edt-badge edt-badge--${resolved}`,
    		title: title ?? label
    	}, h$3("span", {
    		className: "edt-badge__mark",
    		"aria-hidden": true
    	}, MARK[resolved]), h$3("span", { className: "edt-badge__label" }, label));
    }
    /**
    * Таблица серверов.
    * @param props.t - переводчик.
    * @param props.servers - записи снимка.
    */
    function ServersTable({ t, servers }) {
    	if (!Array.isArray(servers) || servers.length === 0) return h$3("div", {
    		className: "edt-note",
    		role: "status"
    	}, t("noStatistics"));
    	return h$3("table", { className: "edt-table" }, h$3("thead", null, h$3("tr", null, h$3("th", { scope: "col" }, t("serverName")), h$3("th", { scope: "col" }, t("serverState")), h$3("th", { scope: "col" }, t("serverTransport")), h$3("th", { scope: "col" }, t("serverTools")), h$3("th", { scope: "col" }, t("serverConnection")))), h$3("tbody", null, servers.map((server) => h$3("tr", { key: server.name }, h$3("th", { scope: "row" }, h$3("span", { className: "edt-table__name" }, server.name), server.configured ? null : h$3("span", { className: "edt-table__muted" }, ` · ${t("notConfigured")}`)), h$3("td", null, h$3(StatusBadge, {
    		tone: serverTone(server),
    		label: t(SERVER_STATE_KEY[server.state] ?? "stateUnknown"),
    		title: serverStateText(t, server)
    	})), h$3("td", { className: "edt-table__mono" }, server.transport ?? "—"), h$3("td", null, server.tools === void 0 ? "—" : String(server.tools)), h$3("td", null, server.connection === void 0 ? "—" : h$3("span", { className: "edt-table__connection" }, server.connection), server.error === void 0 ? null : h$3("span", {
    		className: "edt-table__error",
    		title: server.error
    	}, server.error))))));
    }
    // packages/dsh-edt-projects/client/components/EdtStatusPage.jsx
    const h$2 = react.default.createElement;
    /** Строка «ключ — значение»; пустое значение показывает явный прочерк. */
    function Field({ label, value, mono = false, title }) {
    	return h$2("div", { className: "edt-field" }, h$2("span", { className: "edt-field__label" }, label), value === void 0 || value === "" ? h$2("span", { className: "edt-field__value edt-field__value--empty" }, "—") : h$2("span", {
    		className: mono ? "edt-field__value edt-field__value--mono" : "edt-field__value",
    		title: title ?? String(value)
    	}, String(value)));
    }
    /** Заголовок секции. */
    function Section({ title, children }) {
    	return h$2("section", { className: "edt-section" }, h$2("h2", { className: "edt-section__title" }, title), children);
    }
    /** Блок «нет данных» с объяснением. */
    function EmptyNote({ title, hint }) {
    	return h$2("div", {
    		className: "edt-note",
    		role: "status"
    	}, h$2("p", { className: "edt-note__title" }, title), hint === void 0 ? null : h$2("p", { className: "edt-note__hint" }, hint));
    }
    /**
    * Страница состояния.
    * @param props.t - переводчик.
    * @param props.status - снимок или undefined.
    * @param props.error - текст ошибки чтения.
    * @param props.loading - идёт чтение.
    * @param props.target - выбранная цель.
    * @param props.workspaces - зарегистрированные Workspace.
    * @param props.sessions - сессии выбранного Workspace.
    * @param props.compact - узкая правая колонка: без селекторов, следует за чатом.
    * @param props.onRefresh - перечитать.
    * @param props.onSelectTarget - сменить проект.
    */
    function EdtStatusPage(props) {
    	const { t, status, error, loading, target, workspaces, sessions, compact = false, onRefresh, onSelectTarget } = props;
    	const localeTag = t("panel") === "1С" ? "ru" : "en";
    	const activation = status?.activation;
    	const route = status?.route;
    	const edt = status?.edt;
    	const workspaceSelection = target?.workspaceId ?? "";
    	const sessionSelection = target?.sessionId ?? "";
    	const onWorkspaceChange = (event) => {
    		const workspaceId = event.target.value;
    		if (workspaceId === "") {
    			onSelectTarget(void 0);
    			return;
    		}
    		onSelectTarget({
    			workspaceId,
    			sessionId: ""
    		});
    	};
    	const onSessionChange = (event) => {
    		const sessionId = event.target.value;
    		if (workspaceSelection === "" || sessionId === "") return;
    		onSelectTarget({
    			workspaceId: workspaceSelection,
    			sessionId
    		});
    	};
    	return h$2("div", { className: "edt-page" }, h$2("header", { className: "edt-page__header" }, h$2("div", null, h$2("h1", { className: "edt-page__title" }, t("title")), h$2("p", { className: "edt-page__intro" }, t("intro"))), h$2("div", { className: "edt-page__actions" }, status === void 0 ? null : h$2("span", { className: "edt-page__updated" }, `${t("lastUpdated")}: ${formatMoment(status.readAt, localeTag) ?? t("noStatistics")}`), h$2("button", {
    		type: "button",
    		className: "edt-button",
    		onClick: onRefresh,
    		disabled: loading || target === void 0 || target.sessionId === "",
    		"aria-busy": loading ? "true" : void 0
    	}, loading ? t("refreshing") : t("refresh")))), h$2("div", { className: "edt-picker" }, compact ? h$2("p", { className: "edt-page__follow" }, t("followSession")) : [h$2("label", {
    		className: "edt-picker__field",
    		key: "workspace"
    	}, h$2("span", { className: "edt-picker__label" }, t("workspaceLabel")), workspaces.length === 0 ? h$2("span", { className: "edt-picker__empty" }, t("noWorkspace")) : h$2("select", {
    		className: "edt-select",
    		value: workspaceSelection,
    		onChange: onWorkspaceChange,
    		"aria-label": t("workspaceLabel")
    	}, h$2("option", { value: "" }, t("selectWorkspace")), workspaces.map((item) => h$2("option", {
    		key: item.id,
    		value: item.id
    	}, item.title ?? item.path ?? item.id)))), h$2("label", {
    		className: "edt-picker__field",
    		key: "session"
    	}, h$2("span", { className: "edt-picker__label" }, t("sessionLabel")), sessions.length === 0 ? h$2("span", { className: "edt-picker__empty" }, t("noSession")) : h$2("select", {
    		className: "edt-select",
    		value: sessionSelection,
    		onChange: onSessionChange,
    		"aria-label": t("sessionLabel")
    	}, h$2("option", { value: "" }, t("selectSession")), sessions.map((item) => h$2("option", {
    		key: item.id,
    		value: item.id
    	}, item.title))))]), loading && status === void 0 ? h$2("div", {
    		className: "edt-note",
    		role: "status",
    		"aria-busy": "true"
    	}, t("loading")) : null, error !== void 0 && status === void 0 ? h$2("div", {
    		className: "edt-note edt-note--error",
    		role: "alert"
    	}, h$2("p", { className: "edt-note__title" }, t("readError")), h$2("p", { className: "edt-note__hint" }, error), h$2("button", {
    		type: "button",
    		className: "edt-button",
    		onClick: onRefresh
    	}, t("retry"))) : null, error !== void 0 && status !== void 0 ? h$2("div", {
    		className: "edt-note edt-note--warn",
    		role: "status"
    	}, h$2("p", { className: "edt-note__title" }, t("stale")), h$2("p", { className: "edt-note__hint" }, error)) : null, status?.route?.workspace?.status === "stale" ? h$2(EmptyNote, {
    		title: t("staleEdt"),
    		hint: t("staleEdtHint")
    	}) : null, target === void 0 || target.sessionId === "" ? h$2(EmptyNote, { title: t("noSelection") }) : null, status === void 0 ? null : h$2(react.default.Fragment, null, h$2(Section, { title: t("sectionProject") }, h$2("div", { className: "edt-grid" }, h$2(Field, {
    		label: t("workspaceLabel"),
    		value: status.workspace.title ?? status.workspace.id
    	}), h$2(Field, {
    		label: t("cwd"),
    		value: status.workspace.path,
    		mono: true
    	}), h$2(Field, {
    		label: t("activation"),
    		value: `${t(REASON_KEY[activation.reason] ?? "reasonNotSelected")}${activation.inherited ? ` · ${t("inherited")}` : ""}`
    	})), activation.enabled ? null : h$2(EmptyNote, {
    		title: t("pluginsOff"),
    		hint: t("pluginsOffHint")
    	})), h$2(Section, { title: t("sectionRoute") }, h$2("div", { className: "edt-grid" }, h$2(Field, {
    		label: t("status"),
    		value: t(ROUTE_KEY[route.kind] ?? "routeNone")
    	}), h$2(Field, {
    		label: t("root"),
    		value: route.root ?? route.cwd,
    		mono: true
    	}), route.kind === "linked-worktree" ? h$2(Field, {
    		label: t("mainRoot"),
    		value: route.mainRoot,
    		mono: true
    	}) : null, route.workspaceOverride ? h$2(Field, {
    		label: t("state"),
    		value: t("worktreeOverride")
    	}) : null), route.kind === "no-repository" ? h$2(EmptyNote, {
    		title: t("noWorktree"),
    		hint: t("noWorktreeHint")
    	}) : null), h$2(Section, { title: t("sectionEdt") }, route.workspace.state !== "worktree" ? h$2(EmptyNote, {
    		title: t("noWorktree"),
    		hint: t("noWorktreeHint")
    	}) : h$2(react.default.Fragment, null, h$2("div", { className: "edt-badges" }, h$2(StatusBadge, {
    		tone: processTone(edt.process),
    		label: `${t("process")}: ${processLabel(t, edt.process)}`
    	}), h$2(StatusBadge, {
    		tone: healthTone(edt.health),
    		label: `${t("health")}: ${healthLabel(t, edt.health)}`
    	}), edt.markerReady === void 0 ? null : h$2(StatusBadge, {
    		tone: edt.markerReady ? "idle" : "warn",
    		label: `${t("markerReady")}: ${edt.markerReady ? t("markerPresent") : t("markerAbsent")}`
    	}), edt.phase === void 0 ? null : h$2(StatusBadge, {
    		tone: "idle",
    		label: `${t("phase")}: ${edt.phase}`
    	})), h$2("div", { className: "edt-grid" }, h$2(Field, {
    		label: t("phaseElapsed"),
    		value: elapsedText(t, edt.elapsedMs) ?? t("noStatistics")
    	}), h$2(Field, {
    		label: t("importProgress"),
    		value: edt.import === void 0 ? t("noStatistics") : `${edt.import.current}/${edt.import.total}${edt.import.project === void 0 ? "" : ` — ${edt.import.project}`}`
    	}), h$2(Field, {
    		label: t("importedProjects"),
    		value: edt.importedCount === void 0 ? t("noStatistics") : edt.importedCount
    	}), h$2(Field, {
    		label: t("port"),
    		value: route.workspace.port
    	}), h$2(Field, {
    		label: t("pid"),
    		value: route.workspace.pid
    	}), h$2(Field, {
    		label: t("toolsCount"),
    		value: edt.toolsKnown === false ? t("processUnknown") : edt.tools === void 0 ? t("noStatistics") : edt.tools
    	})), edt.memoryWarning === void 0 ? null : h$2("div", {
    		className: "edt-note edt-note--warn",
    		role: "status"
    	}, h$2("p", { className: "edt-note__title" }, t("memoryWarning")), edt.memoryWarning.text === void 0 ? null : h$2("p", { className: "edt-note__hint" }, edt.memoryWarning.text)), Array.isArray(edt.warnings) && edt.warnings.length > 0 ? h$2("ul", { className: "edt-list" }, edt.warnings.map((line, index) => h$2("li", { key: index }, line))) : null), h$2("details", { className: "edt-details" }, h$2("summary", null, t("sectionDetails")), h$2("div", { className: "edt-grid" }, h$2(Field, {
    		label: t("workspaceDir"),
    		value: route.workspace.wsDir,
    		mono: true
    	}), h$2(Field, {
    		label: t("buildDir"),
    		value: route.workspace.buildDir,
    		mono: true
    	}), h$2(Field, {
    		label: t("logs"),
    		value: route.workspace.logsDir,
    		mono: true
    	}), h$2(Field, {
    		label: t("startedAt"),
    		value: route.workspace.startedAt
    	}), h$2(Field, {
    		label: t("lastUpdated"),
    		value: formatMoment(status.readAt, localeTag)
    	})))), h$2(Section, { title: t("sectionServers") }, h$2(ServersTable, {
    		t,
    		servers: status.servers
    	})), status.diagnostics.length === 0 ? null : h$2(Section, { title: t("sectionDiagnostics") }, h$2("ul", { className: "edt-list" }, status.diagnostics.map((item, index) => h$2("li", {
    		key: index,
    		className: `edt-list__item edt-list__item--${item.kind}`
    	}, item.code === "no-live-agent" ? `${t("noAgent")}: ${t("noAgentHint")}` : item.message)))), h$2("p", { className: "edt-page__footnote" }, t("capabilitiesNote"))));
    }
    // packages/dsh-edt-projects/client/components/EdtStatusIcon.jsx
    const h$1 = react.default.createElement;
    /**
    * Значок раздела «1С» в боковой навигации.
    * @param props.size - размер в пикселях (по умолчанию 16).
    */
    function EdtStatusIcon({ size = 16 } = {}) {
    	return h$1("svg", {
    		viewBox: "0 0 16 16",
    		width: size,
    		height: size,
    		"aria-hidden": true,
    		focusable: false,
    		style: { display: "block" }
    	}, h$1("rect", {
    		x: 1.5,
    		y: 1.5,
    		width: 13,
    		height: 13,
    		rx: 3,
    		fill: "none",
    		stroke: "currentColor",
    		strokeWidth: 1.4
    	}), h$1("path", {
    		d: "M4.2 5.6h3.1v1.5H4.2zM4.2 8.9h3.1v1.5H4.2zM9.4 5.6c1.2 0 2.1.9 2.1 2.1s-.9 2.1-2.1 2.1",
    		fill: "none",
    		stroke: "currentColor",
    		strokeWidth: 1.3,
    		strokeLinecap: "round"
    	}));
    }
    // packages/dsh-edt-projects/client/locales.js
    /** Словарь английских строк. */
    const en = {
    	panel: "1C",
    	title: "1C project status",
    	intro: "Activation, EDT route and MCP servers for the selected Workspace.",
    	refresh: "Refresh",
    	refreshing: "Refreshing…",
    	workspaceLabel: "Workspace",
    	sessionLabel: "Session",
    	selectWorkspace: "Select a Workspace",
    	selectSession: "Select a Session",
    	noWorkspace: "No Workspace is registered yet.",
    	noSession: "This Workspace has no Sessions.",
    	loading: "Reading project status…",
    	readError: "Could not read the project status",
    	retry: "Retry",
    	lastUpdated: "Updated",
    	stale: "Data may be stale",
    	staleEdt: "Running EDT process is not confirmed",
    	staleEdtHint: "A ready marker is still on disk, but no live EDT process is confirmed for it.",
    	markerReady: "Ready marker",
    	markerPresent: "present",
    	markerAbsent: "absent",
    	pluginsOff: "The 1C plugin is off for this project",
    	pluginsOffHint: "Add .dsh-1c.json to the project or enable it in the projects list.",
    	noWorktree: "No EDT workspace for this route",
    	noWorktreeHint: "An EDT workspace is started only for a linked git worktree.",
    	noAgent: "The Session has no live agent",
    	noAgentHint: "Connection state and tool counts are unknown until the Session runs.",
    	openPanel: "Open the 1C status panel",
    	followSession: "Panel follows the current chat",
    	sectionProject: "Project",
    	sectionRoute: "Route",
    	sectionEdt: "EDT workspace",
    	sectionServers: "MCP servers",
    	sectionDiagnostics: "Diagnostics",
    	sectionDetails: "Technical details",
    	activation: "Activation",
    	reasonEnabled: "enabled: true in settings",
    	reasonDisabled: "enabled: false in settings",
    	reasonProjectFile: ".dsh-1c.json in the project",
    	reasonAllowlist: "Listed in projects",
    	reasonNotSelected: "Not selected: no .dsh-1c.json and not listed in projects",
    	inherited: "inherited from the main checkout",
    	routeMain: "Main checkout",
    	routeWorktree: "Linked worktree",
    	routeNone: "Not a git repository",
    	root: "Root",
    	mainRoot: "Main checkout",
    	cwd: "Working directory",
    	worktreeOverride: "Overridden by edt_workspace root",
    	state: "State",
    	status: "Status",
    	process: "Process",
    	health: "Health endpoint",
    	toolsCount: "Tools",
    	port: "Port",
    	pid: "PID",
    	startedAt: "Started",
    	phase: "Phase",
    	phaseElapsed: "Phase elapsed",
    	importProgress: "Import",
    	importedProjects: "Imported projects",
    	memoryWarning: "Import ran close to the memory limit",
    	logs: "Logs",
    	workspaceDir: "Workspace",
    	buildDir: "Build directory",
    	noStatistics: "No data",
    	serverName: "Server",
    	serverState: "State",
    	serverTransport: "Transport",
    	serverTools: "Tools",
    	serverConnection: "Connection",
    	notConfigured: "not configured",
    	processAlive: "running",
    	processNotRunning: "not running",
    	processUnknown: "unknown",
    	healthReady: "ready",
    	healthNotReady: "not ready",
    	healthUnknown: "unknown",
    	stateMounted: "mounted",
    	stateConfigured: "configured (mounts with the session)",
    	stateProvisioned: "configured (starts on demand)",
    	stateLazy: "lazy (mounts on demand)",
    	stateUnavailable: "not configured",
    	stateFailed: "failed",
    	stateStarting: "starting",
    	stateUnknown: "unknown",
    	elapsedSeconds: "{value} s",
    	elapsedMinutes: "{value} min",
    	capabilitiesNote: "This panel is read-only: it does not start, stop or reconfigure anything.",
    	noSelection: "Choose a Workspace and a Session to read the status."
    };
    /** Словарь русских строк. */
    const ru = {
    	panel: "1С",
    	title: "Состояние 1С-проекта",
    	intro: "Включённость, маршрут к EDT и MCP-серверы выбранного Workspace.",
    	refresh: "Обновить",
    	refreshing: "Обновление…",
    	workspaceLabel: "Workspace",
    	sessionLabel: "Сессия",
    	selectWorkspace: "Выберите Workspace",
    	selectSession: "Выберите сессию",
    	noWorkspace: "Пока нет ни одного зарегистрированного Workspace.",
    	noSession: "В этом Workspace нет сессий.",
    	loading: "Читаю состояние проекта…",
    	readError: "Не удалось прочитать состояние проекта",
    	retry: "Повторить",
    	lastUpdated: "Обновлено",
    	stale: "Данные могут быть устаревшими",
    	staleEdt: "Работающий процесс EDT не подтверждён",
    	staleEdtHint: "Маркер готовности ещё остался на диске, но живой процесс EDT для него не подтверждён.",
    	markerReady: "Маркер готовности",
    	markerPresent: "есть",
    	markerAbsent: "нет",
    	pluginsOff: "Плагин 1С для этого проекта выключен",
    	pluginsOffHint: "Добавьте .dsh-1c.json в проект или включите путь в списке projects.",
    	noWorktree: "Для этого маршрута нет EDT-workspace",
    	noWorktreeHint: "EDT-workspace поднимается только для linked git worktree.",
    	noAgent: "У сессии нет живого агента",
    	noAgentHint: "Состояние соединения и число инструментов неизвестны, пока сессия не запущена.",
    	openPanel: "Открыть панель состояния 1С",
    	followSession: "Панель следует за текущим чатом",
    	sectionProject: "Проект",
    	sectionRoute: "Маршрут",
    	sectionEdt: "EDT-workspace",
    	sectionServers: "MCP-серверы",
    	sectionDiagnostics: "Диагностика",
    	sectionDetails: "Технические детали",
    	activation: "Включённость",
    	reasonEnabled: "enabled: true в настройках",
    	reasonDisabled: "enabled: false в настройках",
    	reasonProjectFile: "есть .dsh-1c.json проекта",
    	reasonAllowlist: "путь в списке projects",
    	reasonNotSelected: "не выбран: нет .dsh-1c.json и его нет в projects",
    	inherited: "наследовано из основного checkout",
    	routeMain: "Основной checkout",
    	routeWorktree: "Linked worktree",
    	routeNone: "Не git-репозиторий",
    	root: "Корень",
    	mainRoot: "Основной checkout",
    	cwd: "Рабочий каталог",
    	worktreeOverride: "Переопределён параметром edt_workspace root",
    	state: "Состояние",
    	status: "Статус",
    	process: "Процесс",
    	health: "Health-эндпоинт",
    	toolsCount: "Инструменты",
    	port: "Порт",
    	pid: "PID",
    	startedAt: "Запущен",
    	phase: "Фаза",
    	phaseElapsed: "Длительность фазы",
    	importProgress: "Импорт",
    	importedProjects: "Импортировано проектов",
    	memoryWarning: "Импорт шёл на пределе памяти",
    	logs: "Логи",
    	workspaceDir: "Workspace",
    	buildDir: "Каталог build",
    	noStatistics: "Нет данных",
    	serverName: "Сервер",
    	serverState: "Состояние",
    	serverTransport: "Транспорт",
    	serverTools: "Инструменты",
    	serverConnection: "Соединение",
    	notConfigured: "не настроен",
    	processAlive: "запущен",
    	processNotRunning: "не запущен",
    	processUnknown: "неизвестно",
    	healthReady: "готова",
    	healthNotReady: "не готова",
    	healthUnknown: "неизвестно",
    	stateMounted: "подключён",
    	stateConfigured: "настроен (подключится с сессией)",
    	stateProvisioned: "настроен (запустится по требованию)",
    	stateLazy: "ленивый (по требованию)",
    	stateUnavailable: "не настроен",
    	stateFailed: "ошибка",
    	stateStarting: "запускается",
    	stateUnknown: "неизвестно",
    	elapsedSeconds: "{value} с",
    	elapsedMinutes: "{value} мин",
    	capabilitiesNote: "Панель только читает: она не запускает, не останавливает и не меняет настройки.",
    	noSelection: "Выберите Workspace и сессию, чтобы прочитать состояние."
    };
    /** Словари по коду языка. */
    const DICTIONARIES = {
    	en,
    	ru
    };
    /**
    * Создаёт переводчик для страницы.
    *
    * Использует перевод DSH, если он дан слотом; иначе — собственный словарь по
    * языку интерфейса. Подстановка `{value}` общая для обоих путей.
    * @param translate - функция перевода с ключом (обычно `t` из слотов).
    * @param language - код языка, когда слота локали нет.
    * @returns `(key, params?) => string`.
    */
    function createTranslator(translate, language = "en") {
    	const dictionary = DICTIONARIES[language] ?? en;
    	return (key, params) => {
    		let text;
    		try {
    			text = translate(key, params);
    		} catch {
    			text = void 0;
    		}
    		if (typeof text !== "string" || text === "" || text === key) text = dictionary[key] ?? key;
    		if (params === void 0) return text;
    		return Object.entries(params).reduce((acc, [name, value]) => acc.replaceAll(`{${name}}`, String(value)), text);
    	};
    }
    // packages/dsh-edt-projects/client/target.js
    /**
    * Цель текущего разговора: сессия, удерживаемая в main view, и её Workspace.
    *
    * Ничего не открывает и не выбирает — только читает существующее состояние.
    * @param sessions - снимок `ctx.sessions.list`.
    * @param workspaces - снимок `ctx.workspaces.list`.
    * @returns `{ workspaceId, sessionId }` или undefined.
    */
    function currentTarget(sessions, workspaces) {
    	if (!Array.isArray(sessions?.ids) || !Array.isArray(workspaces?.items)) return void 0;
    	const sessionId = sessions.ids.find((id) => (sessions.byId?.[id]?.retainedBy?.mainView ?? 0) > 0);
    	if (sessionId === void 0) return void 0;
    	const workspace = workspaces.items.find((item) => Array.isArray(item?.sessionIds) && item.sessionIds.includes(sessionId));
    	if (workspace === void 0) return void 0;
    	return {
    		workspaceId: workspace.workspaceId,
    		sessionId
    	};
    }
    /**
    * Сессии выбранного Workspace с человеческими заголовками.
    * @returns `{ items: [{ id, title }], phase }`.
    */
    function sessionOptionsOf(sessions, workspaces, workspaceId) {
    	const phase = sessions?.phase;
    	if (workspaceId === void 0) return {
    		items: [],
    		phase
    	};
    	const workspace = workspaces?.items?.find((item) => item.workspaceId === workspaceId);
    	if (workspace === void 0) return {
    		items: [],
    		phase
    	};
    	return {
    		items: workspace.sessionIds.map((id) => ({
    			id,
    			title: sessions?.byId?.[id]?.displayTitle ?? id
    		})),
    		phase
    	};
    }
    // packages/dsh-edt-projects/client/index.js
    const h = react.default.createElement;
    /** Namespace панели в локали DSH. */
    const NS = "edtStatus";
    /** Kind вкладки правой колонки: имя, которым её открывает пользователь. */
    const PANEL_KIND = "edt-status";
    /**
    * Идентичность реализации: ключ, под которым регистрируются тип, тело и
    * заголовок. Пакет — естественное значение, как у официальных типов.
    */
    const PANEL_ID = "dsh-edt-projects";
    /**
    * Сервисы, без которых панель не работает.
    *
    * ВАЖНО: здесь НЕЛЬЗЯ объявлять `remote.edtStatus`. Этот namespace появляется
    * только после $mount, поэтому как зависимость на верхнем уровне он никогда
    * не удовлетворится. Слоты регистрируются во вложенном `ctx.inject([
    * 'remote.edtStatus'])`, который создаётся уже после монтирования — так же
    * поступает официальный dsh-client-ui-action-cards.
    */
    const inject = [
    	"slots",
    	"locale",
    	"remote",
    	"sidebarRight",
    	"sidebarRightTabs",
    	"sessions",
    	"workspaces"
    ];
    /**
    * Регистрирует тип вкладки, её тело и пункт в навигации.
    * @param ctx - браузерный Cordis Context.
    */
    async function apply(ctx) {
    	globalThis.__dshEdtPanelStyle?.();
    	const unmount = await ctx.remote.$mount(TYPERT_REMOTE);
    	const ui = ctx.inject(["remote.edtStatus"], (inner) => registerUi(inner, ctx));
    	try {
    		await ui;
    	} catch (error) {
    		await ui.dispose();
    		await unmount();
    		throw error;
    	}
    	ctx.effect(() => async () => {
    		await ui.dispose();
    		await unmount();
    	}, "edt-status: mount contract and UI");
    }
    /**
    * Регистрирует слоты и тип вкладки внутри scope с готовым `remote.edtStatus`.
    * @param ctx - вложенный Context с разрешённой зависимостью.
    * @param root - верхний Context: `$mount` и сервисы правой колонки живут там.
    */
    function registerUi(ctx, root) {
    	const t = () => ctx.locale.bind(NS);
    	ctx.effect(() => ctx.locale.register(NS, {
    		en,
    		ru
    	}), "edt-status: dictionaries");
    	ctx.effect(() => root.sidebarRightTabs.register({
    		id: PANEL_ID,
    		kind: PANEL_KIND,
    		priority: "extension",
    		title: () => t()("panel"),
    		guide: [{
    			id: "open",
    			order: 60,
    			title: () => t()("panel"),
    			description: () => t()("intro"),
    			icon: EdtStatusIcon
    		}]
    	}), "edt-status: tab type");
    	ctx.slots.inject("sidebar.right.pane.tab", () => ctx.slots.register({
    		name: "sidebar.right.pane.tab",
    		key: PANEL_ID,
    		locale: NS,
    		inject: () => ({ remote: ctx.remote })
    	}, EdtStatusPanel));
    	ctx.slots.inject("sidebar.panellist", () => ctx.slots.register({
    		name: "sidebar.panellist",
    		id: "edt-status",
    		order: 40,
    		label: () => t()("panel"),
    		locale: NS
    	}, function EdtStatusLauncher() {
    		return h(EdtStatusLauncherButton, {
    			ctx: root,
    			t: t()
    		});
    	}));
    }
    /**
    * Кнопка входа: открывает вкладку панели для чата на экране.
    *
    * Использует только публичный сервис `ctx.sidebarRight.openTab`; если сессии
    * на экране нет, кнопка неактивна с объяснением, а не открывает пустую панель.
    */
    function EdtStatusLauncherButton({ ctx, t }) {
    	const mounted = useMountedSession(ctx);
    	const disabled = mounted === void 0;
    	return h("button", {
    		type: "button",
    		className: "edt-launch",
    		disabled,
    		title: disabled ? t("noAgentHint") : t("openPanel"),
    		onClick: () => {
    			if (mounted === void 0) return;
    			ctx.sidebarRight.openTab(PANEL_KIND);
    		}
    	}, h(EdtStatusIcon, { size: 16 }));
    }
    /**
    * Сессия на экране: `ctx.sidebarRight.mounted` меняется до рендера, поэтому
    * значение читается синхронно и подписка только перерисовывает кнопку.
    */
    function useMountedSession(ctx) {
    	const read = () => ctx.sidebarRight.mounted.getSnapshot();
    	const [sessionId, setSessionId] = react.default.useState(read);
    	react.default.useEffect(() => ctx.sidebarRight.mounted.subscribe(() => setSessionId(read())), [ctx]);
    	return sessionId;
    }
    /**
    * Тело вкладки.
    *
    * `sessionId` приходит от слота и уже привязан к чату: пользователь не
    * выбирает сессию вручную, переключение чата перерисовывает панель.
    */
    function EdtStatusPanel(props) {
    	const { t: translate, sessionId, remote, useSessions, useWorkspaces, hooks } = props;
    	const translator = createTranslator(translate ?? ((key) => key));
    	const active = (typeof hooks?.tabInfo === "function" ? hooks.tabInfo() : void 0)?.tab?.visible ?? true;
    	const sessions = useSessions((state) => state);
    	const workspaces = useWorkspaces((state) => state);
    	const state = useProjectStatus({
    		remote,
    		active,
    		initialTarget: react.default.useMemo(() => {
    			const inCurrent = currentTarget(sessions, workspaces);
    			if (inCurrent?.sessionId === sessionId) return inCurrent;
    			const workspace = workspaces.items.find((item) => item.sessionIds.includes(sessionId));
    			return workspace === void 0 ? void 0 : {
    				workspaceId: workspace.workspaceId,
    				sessionId
    			};
    		}, [
    			sessions,
    			workspaces,
    			sessionId
    		])
    	});
    	const workspaceOptions = react.default.useMemo(() => workspaces.items.map((item) => ({
    		id: item.workspaceId,
    		title: item.title,
    		path: item.path
    	})), [workspaces]);
    	const sessionOptions = react.default.useMemo(() => sessionOptionsOf(sessions, workspaces, state.target?.workspaceId), [
    		sessions,
    		workspaces,
    		state.target?.workspaceId
    	]);
    	return h(EdtStatusPage, {
    		t: translator,
    		compact: false,
    		status: state.status,
    		error: state.error,
    		loading: state.loading,
    		target: state.target,
    		workspaces: workspaceOptions,
    		sessions: sessionOptions.items,
    		onRefresh: state.refresh,
    		onSelectTarget: state.selectTarget
    	});
    }
    exports.NS = NS;
    exports.PANEL_ID = PANEL_ID;
    exports.PANEL_KIND = PANEL_KIND;
    exports.apply = apply;
    exports.inject = inject;

    return module.exports;
  },
});
