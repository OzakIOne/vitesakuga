import { Context, Effect, Layer } from "effect";
import { Reactivity } from "effect/reactivity";

import { enforce } from "../auth/access-policy";
import { isClientSafeError } from "../client-safe-error";
import type { EndpointAccess } from "../server-endpoint";
import { AppServerError } from "./error";

/**
 * Optional per-fiber override for endpoint base layers (used by in-process
 * Sigil `Scene` tests to run real `ServerFn` implementations against PGlite
 * without touching module-global state).
 */
export const SigilEndpointBaseLayerOverride = Context.Reference<
  Layer.Any | undefined
>("vitesakuga/SigilEndpointBaseLayerOverride", {
  defaultValue: () => undefined,
});

type TaggedFailure = Error & { readonly _tag: string };

const isTaggedError = (error: Error): error is TaggedFailure =>
  "_tag" in error && typeof error._tag === "string";

// oxlint-disable-next-line anti-slop/no-unknown-parameters -- I/O boundary: converts arbitrary Effect failures into a wire-safe AppServerError.
const toAppServerError = (error: unknown, debugId: string): AppServerError => {
  if (error instanceof Error && isTaggedError(error)) {
    if (error._tag === "ValidationError") {
      return new AppServerError({
        message: error.message,
        tag: "ValidationError",
      });
    }
    if (isClientSafeError(error)) {
      return new AppServerError({
        message: error.message,
        tag: error._tag,
      });
    }
  }
  return new AppServerError({
    message: `Something went wrong. Debug ID: ${debugId}`,
    tag: "InternalError",
  });
};

type OperationKey<Methods, Provided> = {
  [Key in Extract<keyof Methods, string>]-?: Methods[Key] extends (
    ...args: never[]
  ) => Effect.Effect<infer _Success, infer _Failure, infer Requirement>
    ? [Requirement] extends [Provided]
      ? Key
      : never
    : never;
}[Extract<keyof Methods, string>];

type OperationInput<
  Methods,
  Operation extends keyof Methods,
> = Methods[Operation] extends (...args: infer Args) => infer _Result
  ? Args[0]
  : never;

type OperationSuccess<
  Methods,
  Operation extends keyof Methods,
> = Methods[Operation] extends (
  ...args: never[]
) => Effect.Effect<infer Success, infer _Failure, infer _Requirement>
  ? Success
  : never;

type OperationFailure<
  Methods,
  Operation extends keyof Methods,
> = Methods[Operation] extends (
  ...args: never[]
) => Effect.Effect<infer _Success, infer Failure, infer _Requirement>
  ? Failure
  : never;

/**
 * Run a domain service operation inside a Sigil `ServerFn` implementation:
 * enforces named access policy for `"policy"` endpoints, provides the service
 * and base infrastructure layers, logs failures with a correlation debug ID,
 * maps failures to `AppServerError`, and optionally invalidates reactivity keys.
 */
export const createSigilEndpoint = <
  Identifier,
  Methods extends object,
  Operation extends OperationKey<Methods, ServiceOut | BaseOut>,
  BaseOut,
  ServiceOut = never,
  ServiceError = never,
  BaseError = never,
  ServiceIn extends BaseOut = never,
>(config: {
  readonly access: EndpointAccess;
  readonly base: () => Promise<Layer.Layer<BaseOut, BaseError, never>>;
  readonly invalidate?: (
    input: OperationInput<Methods, Operation>,
    result: OperationSuccess<Methods, Operation>,
  ) => ReadonlyArray<string>;
  readonly layer?: Layer.Layer<ServiceOut, ServiceError, ServiceIn>;
  readonly operation: Operation;
  readonly service: Context.Key<Identifier, Methods>;
}) => {
  const operationName = `${config.service.key}.${config.operation}`;
  const authorization = <A, E, R>(self: Effect.Effect<A, E, R>) =>
    config.access === "policy" ? enforce(operationName)(self) : self;
  // SAFETY: when `layer` is omitted `ServiceOut` is `never`, so `Layer.empty`
  // matches the caller's type parameter; `Identifier` is supplied by `base`.
  const serviceLayer = (config.layer ?? Layer.empty) as Layer.Layer<
    ServiceOut,
    ServiceError,
    ServiceIn
  >;

  return (data: OperationInput<Methods, Operation>) => {
    // oxlint-disable-next-line effecttsgo/crypto-random-uuid -- debug IDs must be unpredictable and collision-free per isolate
    const debugId = crypto.randomUUID();
    const runOperation = Effect.fn(operationName)(function* () {
      const instance = yield* config.service;
      // SAFETY: `Operation` is constrained to keys whose value is an Effect
      // operation whose requirements are satisfied by `ServiceOut | BaseOut`.
      const call = instance[config.operation] as (
        arg: OperationInput<Methods, Operation>,
      ) => Effect.Effect<
        OperationSuccess<Methods, Operation>,
        OperationFailure<Methods, Operation>,
        ServiceOut | BaseOut
      >;
      return yield* call(data);
    }, authorization);

    return Effect.gen(function* () {
      const reactivity = yield* Reactivity.Reactivity;
      const baseOverride = yield* SigilEndpointBaseLayerOverride;
      // SAFETY: callers supplying `SigilEndpointBaseLayerOverride` provide a
      // full test base layer covering `KyselyDB | StorageModule | SessionService`.
      const base =
        baseOverride !== undefined
          ? (baseOverride as Layer.Layer<BaseOut, BaseError, never>)
          : yield* Effect.promise(() => config.base());
      const layer = serviceLayer.pipe(Layer.provideMerge(base));
      const result = yield* runOperation().pipe(Effect.provide(layer));
      const keys = config.invalidate?.(data, result) ?? [];
      yield* keys.length > 0 ? reactivity.invalidate(keys) : Effect.void;
      return result;
    }).pipe(
      Effect.catchDefect((defect) =>
        Effect.fail(
          defect instanceof Error
            ? defect
            : new Error(`Non-error defect: ${String(defect)}`),
        ),
      ),
      Effect.tapError((error) =>
        Effect.logError(`Server function failed (debugId: ${debugId})`).pipe(
          Effect.annotateLogs({ debugId, error }),
        ),
      ),
      Effect.mapError((error) => toAppServerError(error, debugId)),
    );
  };
};
