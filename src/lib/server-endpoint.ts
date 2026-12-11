import { Context, Effect, Layer } from "effect";

import { enforce } from "./auth/access-policy";
import { createHandler } from "./server-fn.handler";

/**
 * How an endpoint is authorized. `"policy"` endpoints run under `enforce`:
 * a success that evaluated no named policy (`authorize`, `authorizeOwned`,
 * `authorizeRule`, `authorizeOwnData`, `requireRecentSignIn`) becomes a
 * `PolicyNotEvaluated` defect. `"public"` endpoints are open to anyone,
 * signed in or not, and may personalize their result for a viewer.
 */
export type EndpointAccess = "public" | "policy";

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
 * The handler half of a TanStack Start server function: a service operation
 * runs against the service layer over the chosen base layer, with failures
 * flowing through `createHandler`. Only operations whose requirements the
 * layers provide are accepted. Call it inside the `.handler(...)` of a
 * `createServerFn(...)` chain written in the same module, which keeps the
 * TanStack compiler able to extract it.
 */
export const createEndpointHandler = <
  Identifier,
  Methods extends object,
  Operation extends OperationKey<Methods, ServiceOut | BaseOut>,
  BaseOut,
  ServiceOut = never,
  ServiceError = never,
  BaseError = never,
  ServiceIn extends BaseOut = never,
>(config: {
  readonly service: Context.Key<Identifier, Methods>;
  readonly operation: Operation;
  readonly access: EndpointAccess;
  readonly layer?: Layer.Layer<ServiceOut, ServiceError, ServiceIn>;
  readonly base: () => Promise<Layer.Layer<BaseOut, BaseError, never>>;
}) => {
  const operationName = `${config.service.key}.${config.operation}`;
  const authorization = <A, E, R>(self: Effect.Effect<A, E, R>) =>
    config.access === "policy" ? enforce(operationName)(self) : self;
  const runOperation = Effect.fn(operationName)(function* (
    data: OperationInput<Methods, Operation>,
  ) {
    const instance = yield* config.service;
    // SAFETY: `Operation` is constrained to keys whose value is an operation
    // with requirements the layers provide, so the member has this signature.
    const call = instance[config.operation] as (
      data: OperationInput<Methods, Operation>,
    ) => Effect.Effect<
      OperationSuccess<Methods, Operation>,
      OperationFailure<Methods, Operation>,
      ServiceOut | BaseOut
    >;
    return yield* call(data);
  }, authorization);
  // SAFETY: when `layer` is omitted `ServiceOut` is `never`, so `Layer.empty`
  // matches the caller's type parameter; `Identifier` is then supplied by `base`.
  const layer = (config.layer ?? Layer.empty) as Layer.Layer<
    ServiceOut,
    ServiceError,
    ServiceIn
  >;
  return createHandler(
    layer,
    config.base,
  )(
    // SAFETY: `Identifier` is provided by either `layer` (`ServiceOut`) or `base`
    // (`BaseOut`); the caller cannot construct a valid `config` otherwise.
    runOperation as (
      data: OperationInput<Methods, Operation>,
    ) => Effect.Effect<
      OperationSuccess<Methods, Operation>,
      OperationFailure<Methods, Operation>,
      ServiceOut | BaseOut
    >,
  );
};
