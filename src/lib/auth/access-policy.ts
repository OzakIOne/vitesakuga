import { Cause, Context, Data, Effect, Exit, Option, Schema } from "effect";

import { ForbiddenError } from "../errors";

/**
 * A unit of work run under `enforce` succeeded without evaluating any policy.
 * Raised as a defect: its result was produced without an authorization
 * decision.
 */
export class PolicyNotEvaluated extends Data.TaggedError("PolicyNotEvaluated")<{
  readonly operation: string;
}> {
  override get message() {
    return `${this.operation} completed without evaluating any policy: apply a policy to the use case it runs, or declare the operation public where its transport is defined.`;
  }
}

/** The names of the policies evaluated under each open `audit`, outermost first. */
const Ledgers = Context.Reference<ReadonlyArray<Array<string>>>(
  "vitesakuga/access-policy/Ledgers",
  { defaultValue: () => [] },
);

/** Set while a denial is an expected outcome: an alternative of `any`, or inside `not`. */
const DenialExpected = Context.Reference<boolean>(
  "vitesakuga/access-policy/DenialExpected",
  { defaultValue: () => false },
);

const isForbidden = Schema.is(ForbiddenError);

/**
 * Runs `self` in its own span annotated with the decision it reached:
 * `allow`, `deny` (ForbiddenError) or `error`. Where a denial is expected, a
 * denied span still ends successfully so traces only show real failures.
 */
const traced =
  (span: string, policyName: string) =>
  <A, E, R>(self: Effect.Effect<A, E, R>) =>
    Effect.flatMap(DenialExpected, (denialExpected) => {
      const decided = self.pipe(
        Effect.tap(() =>
          Effect.annotateCurrentSpan("policy.decision", "allow"),
        ),
        Effect.tapCause((cause) =>
          Effect.annotateCurrentSpan(
            "policy.decision",
            Option.exists(Cause.findErrorOption(cause), isForbidden)
              ? "deny"
              : "error",
          ),
        ),
      );
      const inSpan = Effect.withSpan(
        span,
        { attributes: { "policy.name": policyName } },
        { captureStackTrace: false },
      );
      if (!denialExpected) return inSpan(decided);
      return decided.pipe(
        Effect.map(Exit.succeed),
        Effect.catchIf(isForbidden, (error) =>
          Effect.succeed(Exit.fail(error)),
        ),
        inSpan,
        Effect.flatten,
      );
    });

const expectingDenial = <A, E, R>(policy: Effect.Effect<A, E, R>) =>
  Effect.provideService(policy, DenialExpected, true);

/**
 * Names `self` as the policy `name`. It runs in a `Policy.<name>` span
 * annotated with its decision and counts as evaluated for every open `audit`.
 */
const named = <A, E, R>(name: string, self: Effect.Effect<A, E, R>) =>
  Effect.flatMap(Ledgers, (ledgers) => {
    for (const ledger of ledgers) ledger.push(name);
    return self.pipe(traced(`Policy.${name}`, name));
  });

/** Succeeds with `first`, or with `second` when `first` is forbidden. Other failures stop there. */
const any = <A1, E1, R1, A2, E2, R2>(
  first: Effect.Effect<A1, E1, R1>,
  second: Effect.Effect<A2, E2, R2>,
) =>
  expectingDenial(first).pipe(
    Effect.catchIf(isForbidden, () => expectingDenial(second)),
    traced("Policy.any", "any"),
  );

/** Replaces a denial of `self` with `onDenied`, such as a not-found error that hides that the resource exists. */
const denyAs =
  <E2>(onDenied: () => E2) =>
  <A, E, R>(self: Effect.Effect<A, E, R>) =>
    Effect.catchIf(self, isForbidden, () => Effect.fail(onDenied()));

/** Runs `policy` before `self`; pipeable onto a use case or the last argument of an `Effect.fn`. */
const withPolicy =
  <A, E, R>(policy: Effect.Effect<A, E, R>) =>
  <A2, E2, R2>(self: Effect.Effect<A2, E2, R2>) =>
    Effect.andThen(policy, self);

/** Runs `self` and returns its result with the names of the policies it evaluated. */
export const audit = <A, E, R>(self: Effect.Effect<A, E, R>) =>
  Effect.flatMap(Ledgers, (ledgers) => {
    const ledger: Array<string> = [];
    return self.pipe(
      Effect.provideService(Ledgers, [...ledgers, ledger]),
      Effect.map((value) => ({ policies: ledger, value })),
    );
  });

/**
 * Runs `self` as `operation` and turns a success without any evaluated
 * policy into a `PolicyNotEvaluated` defect. A transport wraps each request
 * with it.
 */
export const enforce =
  (operation: string) =>
  <A, E, R>(self: Effect.Effect<A, E, R>) =>
    audit(self).pipe(
      Effect.flatMap((audited) =>
        audited.policies.length === 0
          ? Effect.die(new PolicyNotEvaluated({ operation }))
          : Effect.succeed(audited.value),
      ),
    );

/** The identifier of an application's current-actor service, branded by its actor type. */
export type CurrentActor<Actor> = {
  readonly [CurrentActorTypeId]: Actor;
};
declare const CurrentActorTypeId: unique symbol;

/**
 * Creates the authorization toolkit of an application whose actors decode
 * with `actor`: the current-actor service, a way to provide it, and named
 * policies over it. Vendored from neolectron/slayers `@slayers/policy`, with
 * `ForbiddenError` as the denial so the server-function error mapping reports
 * it like any other client-safe error. A denial carries `denialMessage`; use
 * `denyAs` to give one call site its own error.
 */
export const make = <S extends Schema.Top>(options: {
  readonly actor: S;
  readonly key: string;
  readonly denialMessage: string;
}) => {
  const CurrentActor = Context.Service<CurrentActor<S["Type"]>, S["Type"]>(
    `${options.key}/CurrentActor`,
  );

  const denied = () => new ForbiddenError({ message: options.denialMessage });

  const decide = <E, R>(allowed: Effect.Effect<boolean, E, R>) =>
    Effect.flatMap(allowed, (isAllowed) =>
      isAllowed ? Effect.void : Effect.fail(denied()),
    );

  return {
    /** The service holding the actor a request runs as. */
    CurrentActor,
    /** The actor the current effect runs as. */
    currentActor: Effect.map(CurrentActor, (actor) => actor),
    /** Runs `self` as `actor`. */
    provide:
      (actor: S["Type"]) =>
      <A, E, R>(self: Effect.Effect<A, E, R>) =>
        Effect.provideService(self, CurrentActor, actor),
    /**
     * The policy `name`: allows the current actor when `allows` holds.
     * `allows` is a predicate over the actor, or an `Effect<boolean>` that
     * reads what it needs itself.
     */
    policy: <E = never, R = never>(
      name: string,
      allows: ((actor: S["Type"]) => boolean) | Effect.Effect<boolean, E, R>,
    ): Effect.Effect<void, E | ForbiddenError, R | CurrentActor<S["Type"]>> => {
      const allowed: Effect.Effect<boolean, E, R | CurrentActor<S["Type"]>> =
        Effect.isEffect(allows) ? allows : Effect.map(CurrentActor, allows);
      return named(name, decide(allowed));
    },
    /** The policy `name`: allows the current actor when the effect `allows` returns for it succeeds with true. */
    policyEffect: <E, R>(
      name: string,
      allows: (actor: S["Type"]) => Effect.Effect<boolean, E, R>,
    ) => named(name, decide(Effect.flatMap(CurrentActor, allows))),
    /** Names any effect as the policy `name`: its span, its decision, and it counts for `enforce`. */
    named,
    /** Succeeds with `first`, or with `second` when `first` is forbidden. Other failures stop there. */
    any,
    /** Allows exactly what `policy` forbids, and forbids what it allows. */
    not: <A, E, R>(policy: Effect.Effect<A, E, R>) =>
      expectingDenial(policy).pipe(
        Effect.matchEffect({
          onFailure: (error) =>
            isForbidden(error) ? Effect.void : Effect.fail(error),
          onSuccess: () => Effect.fail(denied()),
        }),
        traced("Policy.not", "not"),
      ),
    /** Replaces a denial with `onDenied`, such as a not-found error that hides that the resource exists. */
    denyAs,
    /** Runs `policy` before `self`; pipeable onto a use case or the last argument of an `Effect.fn`. */
    withPolicy,
  };
};
