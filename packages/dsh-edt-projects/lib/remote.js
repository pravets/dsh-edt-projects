import { z } from "zod";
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
const requestSchema = () => z.strictObject({
	workspaceId: z.string().min(1),
	sessionId: z.string().min(1)
});
const diagnosticSchema = () => z.object({
	source: z.string(),
	kind: z.string(),
	code: z.string().optional(),
	message: z.string()
});
const importSchema = () => z.object({
	current: z.number(),
	total: z.number(),
	project: z.string().optional()
});
const memoryWarningSchema = () => z.object({
	usedMb: z.number().optional(),
	totalMb: z.number().optional(),
	text: z.string().optional()
});
const workspaceRouteSchema = () => z.object({
	state: z.string(),
	status: z.string().optional(),
	reason: z.string().optional(),
	message: z.string().optional(),
	buildDir: z.string().optional(),
	wsDir: z.string().optional(),
	wsName: z.string().optional(),
	logsDir: z.string().optional(),
	port: z.number().optional(),
	pid: z.number().optional(),
	startedAt: z.string().optional()
});
const statusSchema = () => z.object({
	schemaVersion: z.number(),
	workspace: z.object({
		id: z.string().optional(),
		title: z.string().optional(),
		path: z.string().optional(),
		sessionId: z.string().optional()
	}),
	readAt: z.string(),
	activation: z.object({
		enabled: z.boolean(),
		reason: z.string(),
		entry: z.string().optional(),
		inherited: z.boolean()
	}),
	route: z.object({
		kind: z.enum(ROUTE_KINDS),
		cwd: z.string().optional(),
		root: z.string().optional(),
		mainRoot: z.string().optional(),
		workspaceOverride: z.boolean(),
		workspace: workspaceRouteSchema(),
		repositories: z.array(z.object({
			root: z.string().optional(),
			mainRoot: z.string().optional(),
			isWorktree: z.boolean()
		}))
	}),
	edt: z.object({
		process: z.enum(PROCESS_STATES),
		health: z.enum(HEALTH_STATES),
		markerReady: z.boolean().optional(),
		phase: z.string().optional(),
		since: z.string().optional(),
		updated: z.string().optional(),
		elapsedMs: z.number().optional(),
		updatedAgoMs: z.number().optional(),
		detail: z.string().optional(),
		import: importSchema().optional(),
		importedCount: z.number().optional(),
		memoryWarning: memoryWarningSchema().optional(),
		warnings: z.array(z.string()),
		dataUpdatedAt: z.string().optional(),
		tools: z.number().optional(),
		toolsKnown: z.boolean(),
		reason: z.string().optional()
	}),
	servers: z.array(z.object({
		name: z.string(),
		configured: z.boolean(),
		state: z.string(),
		scope: z.string(),
		transport: z.string().optional(),
		root: z.string().optional(),
		endpoint: z.string().optional(),
		tools: z.number().optional(),
		connection: z.string().optional(),
		error: z.string().optional()
	})),
	diagnostics: z.array(diagnosticSchema())
});
const frameSchema = () => z.union([z.object({
	type: z.literal("baseline"),
	status: statusSchema()
}), z.object({
	type: z.literal("changed"),
	status: statusSchema()
})]);
/** Безопасная проекция zod-схемы в JSON Schema для потребителей Remote. */
function toJsonSchema(schema) {
	try {
		return z.toJSONSchema(schema, { io: "input" });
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
}, z);
export { TYPERT_REMOTE, TYPERT_REMOTE as default };

