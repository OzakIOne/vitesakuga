import {
  Context,
  Duration,
  Effect,
  Exit,
  Option,
  Schedule,
  Schema,
} from "effect";
// oxlint-disable effecttsgo/any-unknown-in-error-context -- the generic transaction wrapper accepts effects of any error and requirement; `InTransaction` restores the precise types at every call site.
// oxlint-disable effecttsgo/async-function -- Kysely's executor and transaction commands are Promise APIs; these callbacks only adapt them at the boundary.
import {
  AuthenticationError,
  AuthorizationError,
  ConnectionError,
  ConstraintError,
  DeadlockError,
  LockTimeoutError,
  SerializationError,
  SqlErrorReason as SqlErrorReasonSchema,
  SqlSyntaxError,
  StatementTimeoutError,
  UniqueViolation,
  UnknownError,
} from "effect/sql/SqlError";
import type { SqlErrorReason } from "effect/sql/SqlError";
import type {
  AbortableQueryOptions,
  AccessMode,
  Compilable,
  ControlledTransaction,
  ControlledTransactionBuilder,
  IsolationLevel,
  Kysely,
  KyselyPlugin,
  QueryExecutor,
  RawBuilder,
} from "kysely";

// Adapted from neolectron/slayers `@slayers/effect-kysely`: queries join the
// current transaction wherever they run, and `Transaction` in the requirements
// channel proves an effect runs inside one.

export type SqlTransactionStage =
  | "begin"
  | "commit"
  | "rollback"
  | "release"
  | "savepoint"
  | "rollbackToSavepoint"
  | "releaseSavepoint"
  | "unknown";

export type SqlTransactionOutcome =
  | "commit-confirmed"
  | "rollback-confirmed"
  | "not-committed"
  | "unknown";

const SqlTransactionStageSchema = Schema.Literals([
  "begin",
  "commit",
  "rollback",
  "release",
  "savepoint",
  "rollbackToSavepoint",
  "releaseSavepoint",
  "unknown",
]);

const SqlTransactionOutcomeSchema = Schema.Literals([
  "commit-confirmed",
  "rollback-confirmed",
  "not-committed",
  "unknown",
]);

export class SqlError extends Schema.TaggedError<SqlError>()("SqlError", {
  cause: Schema.Unknown,
  message: Schema.String,
  operation: Schema.String,
  outcome: Schema.optional(SqlTransactionOutcomeSchema),
  reason: SqlErrorReasonSchema,
  stage: Schema.optional(SqlTransactionStageSchema),
}) {
  /**
   * A transaction-control failure is only safe to retry before anything ran:
   * a rejected COMMIT may still have reached the server.
   */
  get isRetryable() {
    if (this.stage !== undefined) {
      return this.stage === "begin" && this.reason.isRetryable;
    }
    return this.reason.isRetryable;
  }
}

type SqlErrorOptions = {
  readonly operation: string;
  readonly message?: string;
};

type PostgresErrorFields = {
  readonly code?: string | undefined;
  readonly constraint?: string | undefined;
  readonly cause?: unknown;
};

type SqlFailureCause = Error | PostgresErrorFields;

const PostgresErrorSchema = Schema.Struct({
  code: Schema.optional(Schema.String),
  constraint: Schema.optional(Schema.String),
  cause: Schema.optional(Schema.Unknown),
});

const postgresErrorFields = (
  cause: SqlFailureCause,
): PostgresErrorFields | undefined =>
  Schema.is(PostgresErrorSchema)(cause) ? cause : undefined;

const decodeSqlFailure = (
  // oxlint-disable-next-line anti-slop/no-unknown-parameters -- Database drivers reject with unknown values; validate their shape before classification.
  cause: unknown,
): SqlFailureCause => {
  if (cause instanceof Error || Schema.is(PostgresErrorSchema)(cause)) {
    return cause;
  }
  return new Error("Unknown database error", { cause });
};

const postgresCause = (cause: SqlFailureCause) => {
  let current = cause;
  for (let depth = 0; depth < 4; depth++) {
    const fields = postgresErrorFields(current);
    if (fields?.code !== undefined) return { cause: current, fields };
    if (fields?.cause === undefined || fields.cause === current) {
      return { cause: current, fields };
    }
    current = decodeSqlFailure(fields.cause);
  }
  return { cause: current, fields: postgresErrorFields(current) };
};

const classifyPostgresError = (
  originalCause: SqlFailureCause,
  { operation, message }: SqlErrorOptions,
): SqlErrorReason => {
  const parsed = postgresCause(originalCause);
  const code = parsed.fields?.code;
  const fields = { cause: originalCause, operation, message };

  if (code === "23505") {
    const constraint = parsed.fields?.constraint;
    return new UniqueViolation({
      ...fields,
      constraint:
        constraint !== undefined && constraint.length > 0
          ? constraint
          : "unknown",
    });
  }
  if (code?.startsWith("23")) return new ConstraintError(fields);
  if (code === "40P01") return new DeadlockError(fields);
  if (code === "40001") return new SerializationError(fields);
  if (code === "55P03") return new LockTimeoutError(fields);
  if (code === "57014") return new StatementTimeoutError(fields);
  if (code === "42601") return new SqlSyntaxError(fields);
  if (code === "28P01") return new AuthenticationError(fields);
  if (code === "42501") return new AuthorizationError(fields);
  if (code?.startsWith("08")) return new ConnectionError(fields);
  return new UnknownError(fields);
};

export const makeSqlError = <Cause>(options: {
  readonly cause: Cause;
  readonly operation: string;
  readonly message?: string;
  readonly outcome?: SqlTransactionOutcome;
  readonly stage?: SqlTransactionStage;
}) => {
  const cause = decodeSqlFailure(options.cause);
  const reason = classifyPostgresError(cause, options);
  return new SqlError({
    cause,
    message: options.message ?? reason.message ?? reason._tag,
    operation: options.operation,
    outcome: options.outcome,
    reason,
    stage: options.stage,
  });
};

export type SqlTransactionError = SqlError & {
  readonly stage: SqlTransactionStage;
  readonly outcome: SqlTransactionOutcome;
};

export const makeSqlTransactionError = <Cause>(options: {
  readonly cause: Cause;
  readonly stage: SqlTransactionStage;
  readonly outcome: SqlTransactionOutcome;
}): SqlTransactionError => {
  const transactionCause = decodeSqlFailure(options.cause);
  const operation = `transaction:${options.stage}`;
  const detail =
    transactionCause instanceof Error
      ? transactionCause.message
      : "An error occurred while managing a transaction";
  return Object.assign(
    makeSqlError({
      cause: transactionCause,
      message: `[${operation}] SqlError: ${detail}`,
      operation,
      outcome: options.outcome,
      stage: options.stage,
    }),
    { outcome: options.outcome, stage: options.stage },
  );
};

const isSqlError = (
  // oxlint-disable-next-line anti-slop/no-unknown-parameters -- Driver rejections are validated by the error schema.
  error: unknown,
): error is SqlError => Schema.is(SqlError)(error);

export type TransactionRetryPolicy = {
  readonly maxRetries: number;
  readonly backoff?: Duration.Input;
};

export type TransactionOptions = {
  readonly accessMode?: AccessMode;
  readonly isolationLevel?: IsolationLevel;
  readonly retry?: TransactionRetryPolicy;
};

type Executable<O> = {
  execute: (options?: AbortableQueryOptions) => Promise<undefined | O[]>;
} & Compilable<O>;

type Query<O> = Executable<O> | RawBuilder<O>;

type AfterCommitEffect = Effect.Effect<void>;

type EffectExecutor = {
  execute: <O>(query: Query<O>) => Effect.Effect<O[], SqlError>;
  executeTakeFirstOption: <O>(
    query: Query<O>,
  ) => Effect.Effect<Option.Option<O>, SqlError>;
  executeTakeFirstOrUndefined: <O>(
    query: Query<O>,
  ) => Effect.Effect<O | undefined, SqlError>;
  executeTakeFirstOrError: <O>(
    query: Query<O>,
  ) => Effect.Effect<O, SqlError | SqlNoFirstResult>;
  executeTakeFirstOrDie: <O>(query: Query<O>) => Effect.Effect<O, SqlError>;
};

/**
 * Proof, in the requirements channel, that an effect runs inside a
 * transaction. Only `db.transaction`, `db.transactionWith` and `transactional`
 * provide it, and they remove it from the requirements of what they wrap.
 */
export class Transaction extends Context.Service<
  Transaction,
  { readonly options: TransactionOptions }
>()("vitesakuga/kysely/Transaction") {}

/**
 * Makes `self` require a `Transaction`: calling it outside `db.transaction` is
 * a type error, and every caller inherits the requirement up to the one that
 * opens the transaction. Use it on work that is only correct inside one, such
 * as `forUpdate()` row locks, which PostgreSQL releases when the statement
 * ends outside a transaction.
 */
export const requireTransaction = <A, E, R>(
  self: Effect.Effect<A, E, R>,
): Effect.Effect<A, E, R | Transaction> =>
  Effect.flatMap(Transaction, () => self);

/**
 * The effect a transaction returns: the wrapped one, which may also fail with
 * `SqlError`, and no longer requires a `Transaction` (a savepoint still does).
 */
export type Transacted<F, Requires = never> =
  F extends Effect.Effect<infer A, infer E, infer R>
    ? Effect.Effect<A, E | SqlError, Exclude<R, Transaction> | Requires>
    : never;

export type InTransaction<DB, Requires = never> = <
  X extends
    | Effect.Effect<unknown, unknown, unknown>
    | ((trx: EffectKysely<DB>) => Effect.Effect<unknown, unknown, unknown>),
>(
  effectOrUse: X,
) => Transacted<X extends (trx: never) => infer F ? F : X, Requires>;

export type EffectKysely<DB> = Omit<
  Kysely<DB>,
  | "connection"
  | "executeQuery"
  | "startTransaction"
  | "transaction"
  | "withPlugin"
  | "withoutPlugins"
  | "withSchema"
  | "withTables"
> &
  EffectExecutor & {
    /**
     * Runs `effect` in a transaction. Every query `effect` runs through this
     * database joins it, at any depth of the call stack. It commits when
     * `effect` succeeds and rolls back when it fails, dies or is interrupted.
     * Inside another transaction it becomes a savepoint. Pipeable:
     * `effect.pipe(db.transaction)`, or the last argument of `Effect.fn`.
     * The callback form `db.transaction((trx) => …)` hands over this database.
     */
    transaction: InTransaction<DB>;
    /** `transaction` with an isolation level, an access mode or retries. */
    transactionWith: (options: TransactionOptions) => InTransaction<DB>;
    /** Runs `effect` in a savepoint: a failure only undoes its own writes. */
    savepoint: (label: string) => InTransaction<DB, Transaction>;
    /**
     * Runs `effect` once the current transaction commits, and never if the
     * scope that registered it rolls back. Outside a transaction it runs now.
     */
    afterCommit: (effect: AfterCommitEffect) => Effect.Effect<void>;
    /** Whether the current fiber is inside a transaction of this database. */
    inTransaction: Effect.Effect<boolean>;
    withPlugin: (plugin: KyselyPlugin) => EffectKysely<DB>;
    withoutPlugins: () => EffectKysely<DB>;
    withSchema: (schema: string) => EffectKysely<DB>;
  };

type TransactionFrame<DB> = {
  readonly transaction: ControlledTransaction<DB, string[]>;
  readonly hooks: AfterCommitEffect[];
  readonly counter: { value: number };
};

/**
 * How a query finds its transaction. The transaction is fiber state
 * (`current`), but Kysely asks its executor for a connection from a promise,
 * outside the fiber. The abort signal each query is given carries it there:
 * `execute` registers the signal with the current transaction, and the
 * executor hands such a query the transaction's connection.
 */
type Routing<DB> = {
  readonly current: Context.Reference<TransactionFrame<DB> | undefined>;
  readonly connections: WeakMap<
    AbortSignal,
    ControlledTransaction<DB, string[]>
  >;
};

let databaseInstanceId = 0;

const EFFECT_KYSELY_MARKER = Symbol("vitesakuga.effectKysely");

type MarkedKysely<DB> = Kysely<DB> & {
  readonly [EFFECT_KYSELY_MARKER]: EffectKysely<DB>;
};

const isMarkedKysely = <DB>(kysely: Kysely<DB>): kysely is MarkedKysely<DB> =>
  EFFECT_KYSELY_MARKER in kysely;

const routeToTransactions = <DB>(
  executor: QueryExecutor,
  routing: Routing<DB>,
) => {
  const pooled = executor.provideConnection.bind(executor);
  const routed: QueryExecutor["provideConnection"] = (consumer, options) => {
    const transaction =
      options?.signal === undefined
        ? undefined
        : routing.connections.get(options.signal);
    return transaction === undefined
      ? pooled(consumer, options)
      : transaction.getExecutor().provideConnection(consumer);
  };
  Object.assign(executor, { provideConnection: routed });
};

const inCurrentTransaction = <DB, A>(
  routing: Routing<DB>,
  run: (signal: AbortSignal) => Promise<A>,
  // oxlint-disable-next-line anti-slop/no-unknown-parameters -- Promise rejections are untyped; the handler classifies them.
  onError: (cause: unknown) => SqlError,
) =>
  Effect.flatMap(routing.current, (frame) =>
    Effect.tryPromise({
      try: (signal) => {
        if (frame !== undefined) {
          routing.connections.set(signal, frame.transaction);
        }
        return run(signal);
      },
      catch: onError,
    }),
  );

const isRawBuilder = <O>(
  query: Compilable<O> | RawBuilder<O>,
): query is RawBuilder<O> => "isRawBuilder" in query && query.isRawBuilder;

const compileQuery = <DB>(client: Kysely<DB>, query: Query<unknown>) =>
  isRawBuilder(query) ? query.compile(client) : query.compile();

const queryError = <DB>(
  client: Kysely<DB>,
  query: Query<unknown>,
  operation: string,
  // oxlint-disable-next-line anti-slop/no-unknown-parameters -- Driver rejections are untyped Promise values.
  cause: unknown,
) => {
  if (isSqlError(cause)) return cause;
  const failure = decodeSqlFailure(cause);
  const detail =
    failure instanceof Error ? failure.message : "Unknown database error";
  return makeSqlError({
    cause: failure,
    operation,
    message: `[${operation}] SqlError: ${detail}\n\nquery:\n${compileQuery(client, query).sql}`,
  });
};

const executeSpan = <DB>(client: Kysely<DB>, query: Query<unknown>) =>
  Effect.withSpan(
    "kysely.execute",
    {
      kind: "client",
      attributes: { "db.query.text": compileQuery(client, query).sql },
    },
    { captureStackTrace: false },
  );

const execute =
  <DB>(client: Kysely<DB>, routing: Routing<DB>) =>
  <O>(query: Query<O>): Effect.Effect<O[], SqlError> =>
    inCurrentTransaction(
      routing,
      async (signal) =>
        isRawBuilder(query)
          ? (await query.execute(client, { signal })).rows
          : ((await query.execute({ signal })) ?? []),
      (cause) => queryError(client, query, "execute", cause),
    ).pipe(executeSpan(client, query));

export class SqlNoFirstResult extends Schema.TaggedError<SqlNoFirstResult>()(
  "SqlNoFirstResult",
  {},
) {}

const executeTakeFirstOrError =
  (executeAll: <O>(query: Query<O>) => Effect.Effect<O[], SqlError>) =>
  <O>(query: Query<O>) =>
    executeAll(query).pipe(
      Effect.flatMap((rows) => {
        const first = rows[0];
        return first === undefined
          ? Effect.fail(new SqlNoFirstResult())
          : Effect.succeed(first);
      }),
    );

const transactionOperation = <A>(
  stage: SqlTransactionStage,
  run: () => Promise<A>,
) =>
  Effect.tryPromise({
    try: run,
    catch: (cause) =>
      isSqlError(cause)
        ? cause
        : makeSqlTransactionError({ cause, stage, outcome: "unknown" }),
  });

/** A release failure after a confirmed COMMIT or ROLLBACK is cleanup only. */
const isConfirmedReleaseFailure = (error: SqlError) =>
  error.stage === "release" &&
  (error.outcome === "commit-confirmed" ||
    error.outcome === "rollback-confirmed");

const logCleanupFailure = (error: SqlError) =>
  Effect.logWarning("Kysely transaction cleanup failed", error);

const configureTransaction = <DB>(
  builder: ControlledTransactionBuilder<DB>,
  options: TransactionOptions,
) => {
  let configured = builder;
  if (options.accessMode !== undefined) {
    configured = configured.setAccessMode(options.accessMode);
  }
  if (options.isolationLevel !== undefined) {
    configured = configured.setIsolationLevel(options.isolationLevel);
  }
  return configured;
};

const isRetryableSqlError = (
  // oxlint-disable-next-line anti-slop/no-unknown-parameters -- Effect retry examines values from the typed error channel.
  error: unknown,
): error is SqlError => isSqlError(error) && error.isRetryable;

const withRetry = <A, E, R>(
  effect: Effect.Effect<A, E, R>,
  retry: TransactionRetryPolicy | undefined,
): Effect.Effect<A, E, R> => {
  if (retry === undefined || retry.maxRetries <= 0) return effect;
  if (retry.backoff === undefined) {
    return Effect.retry(effect, {
      times: retry.maxRetries,
      while: isRetryableSqlError,
    });
  }
  const schedule = Schedule.exponential(retry.backoff).pipe(
    Schedule.upTo({ times: retry.maxRetries }),
  );
  return Effect.retry(effect, { schedule, while: isRetryableSqlError });
};

/**
 * Kysely sends transaction-control statements straight to the connection.
 * Issued while an interrupted query is still running, such a statement would
 * race it. Kysely releases the connection only once that query has settled,
 * so wait for that release first.
 */
const afterInterruptedQuery = <DB, A>(
  transaction: ControlledTransaction<DB, string[]>,
  statement: () => Promise<A>,
) =>
  transaction
    .getExecutor()
    .provideConnection(async () => {})
    .then(statement);

const runSavepoint = <DB, A, E, R>(
  parent: TransactionFrame<DB>,
  current: Context.Reference<TransactionFrame<DB> | undefined>,
  label: string,
  effect: Effect.Effect<A, E, R>,
): Effect.Effect<A, E | SqlError, R> => {
  const name = `effect_sp_${++parent.counter.value}`;
  const transaction = parent.transaction;

  return Effect.acquireUseRelease(
    transactionOperation(
      "savepoint",
      async (): Promise<TransactionFrame<DB>> => ({
        transaction: await transaction.savepoint(name).execute(),
        hooks: [],
        counter: parent.counter,
      }),
    ),
    (child) =>
      effect.pipe(
        Effect.provideService(current, child),
        Effect.map((value) => ({ value, hooks: child.hooks })),
      ),
    (_child, exit) => {
      const release = transactionOperation("releaseSavepoint", () =>
        afterInterruptedQuery(transaction, () =>
          transaction.releaseSavepoint(name).execute(),
        ),
      );
      if (Exit.isSuccess(exit)) return release;
      return transactionOperation("rollbackToSavepoint", () =>
        afterInterruptedQuery(transaction, () =>
          transaction.rollbackToSavepoint(name).execute(),
        ),
      ).pipe(Effect.andThen(release));
    },
  ).pipe(
    Effect.tap(({ hooks }) => Effect.sync(() => parent.hooks.push(...hooks))),
    Effect.map(({ value }) => value),
    Effect.withSpan(
      `kysely.savepoint:${label}`,
      {},
      { captureStackTrace: false },
    ),
  );
};

const rollbackAfterFailedCommit = <DB>(
  transaction: ControlledTransaction<DB, string[]>,
) =>
  transaction.isCommitted || transaction.isRolledBack
    ? Effect.void
    : transactionOperation("rollback", () =>
        transaction.rollback().execute(),
      ).pipe(Effect.ignore);

const finishTransaction = <DB>(
  frame: TransactionFrame<DB>,
  exit: Exit.Exit<unknown, unknown>,
) => {
  const transaction = frame.transaction;
  const finish = Exit.isSuccess(exit)
    ? transactionOperation("commit", () =>
        afterInterruptedQuery(transaction, () =>
          transaction.commit().execute(),
        ),
      ).pipe(Effect.tapError(() => rollbackAfterFailedCommit(transaction)))
    : transactionOperation("rollback", () =>
        afterInterruptedQuery(transaction, () =>
          transaction.rollback().execute(),
        ),
      );
  return finish.pipe(
    Effect.catchIf(isConfirmedReleaseFailure, logCleanupFailure),
  );
};

const runTransaction = <DB, A, E, R>(
  start: () => ControlledTransactionBuilder<DB>,
  current: Context.Reference<TransactionFrame<DB> | undefined>,
  options: TransactionOptions,
  effect: Effect.Effect<A, E, R>,
): Effect.Effect<A, E | SqlError, R> =>
  Effect.flatMap(current, (active) => {
    if (active !== undefined) {
      if (
        options.accessMode !== undefined ||
        options.isolationLevel !== undefined ||
        options.retry !== undefined
      ) {
        return Effect.fail(
          makeSqlError({
            cause: new Error(
              "Nested transactions cannot set transaction options",
            ),
            message: "Nested transactions cannot set transaction options",
            operation: "nestedTransaction",
          }),
        );
      }
      return runSavepoint(active, current, "nested-transaction", effect);
    }

    const transaction = Effect.acquireUseRelease(
      transactionOperation(
        "begin",
        async (): Promise<TransactionFrame<DB>> => ({
          transaction: await configureTransaction(start(), options).execute(),
          hooks: [],
          counter: { value: 0 },
        }),
      ),
      (frame) =>
        effect.pipe(
          Effect.provideService(current, frame),
          Effect.map((value) => ({ value, hooks: frame.hooks })),
        ),
      finishTransaction,
    ).pipe(
      Effect.tap(({ hooks }) =>
        Effect.uninterruptible(
          Effect.forEach(hooks, (hook) => hook, { discard: true }),
        ),
      ),
      Effect.map(({ value }) => value),
      Effect.withSpan(
        "kysely.transaction",
        {
          attributes: {
            "db.transaction.access_mode": options.accessMode ?? "default",
            "db.transaction.isolation_level":
              options.isolationLevel ?? "default",
          },
        },
        { captureStackTrace: false },
      ),
    );

    return withRetry(transaction, options.retry);
  });

const make = <DB>(
  kysely: Kysely<DB>,
  routing: Routing<DB>,
): EffectKysely<DB> => {
  if (isMarkedKysely(kysely)) return kysely[EFFECT_KYSELY_MARKER];
  routeToTransactions(kysely.getExecutor(), routing);
  // Derived instances share the parent's tables, so they share its routing.
  const derive = <DB2>(derived: Kysely<DB2>): EffectKysely<DB2> =>
    // SAFETY: `routing` only stores transactions of this database; a derived
    // instance runs on the same connections, whatever its table typing.
    // oxlint-disable-next-line anti-slop/no-chained-type-assertions -- `Routing` is invariant in DB, but derived instances share the parent's connections.
    make(derived, routing as unknown as Routing<DB2>);
  const withPlugin = kysely.withPlugin.bind(kysely);
  const withoutPlugins = kysely.withoutPlugins.bind(kysely);
  const withSchema = kysely.withSchema.bind(kysely);
  const executeAll = execute(kysely, routing);
  const takeFirstOrError = executeTakeFirstOrError(executeAll);
  // Filled by `Object.assign` below: the callback form hands this very object to its callback.
  let self: EffectKysely<DB> | undefined;
  const inTransaction =
    <Requires = never>(
      run: <A, E, R>(
        effect: Effect.Effect<A, E, R>,
      ) => Effect.Effect<A, E | SqlError, R>,
    ): InTransaction<DB, Requires> =>
    (effectOrUse) =>
      // SAFETY: `InTransaction` carries the precise types at every call
      // site; inside, both forms are an effect of unknowns.
      // oxlint-disable-next-line anti-slop/no-type-assertion -- the conditional `Transacted` type cannot be produced by a generic implementation.
      run(
        Effect.isEffect(effectOrUse)
          ? effectOrUse
          : Effect.suspend(() => {
              if (self === undefined) {
                return Effect.die(new Error("EffectKysely is not ready"));
              }
              return effectOrUse(self);
            }),
      ) as never;
  const transactionWith = (options: TransactionOptions) =>
    inTransaction((effect) =>
      runTransaction(
        () => kysely.startTransaction(),
        routing.current,
        options,
        Effect.provideService(effect, Transaction, { options }),
      ),
    );

  const wrapped: EffectKysely<DB> = Object.assign(kysely, {
    execute: executeAll,
    executeTakeFirstOption: <O>(query: Query<O>) =>
      executeAll(query).pipe(
        Effect.map((rows) => Option.fromUndefinedOr(rows[0])),
      ),
    executeTakeFirstOrUndefined: <O>(query: Query<O>) =>
      executeAll(query).pipe(Effect.map((rows) => rows[0])),
    executeTakeFirstOrError: takeFirstOrError,
    executeTakeFirstOrDie: <O>(query: Query<O>) =>
      takeFirstOrError(query).pipe(
        Effect.catchTag("SqlNoFirstResult", Effect.die),
      ),
    transaction: transactionWith({}),
    transactionWith,
    savepoint: (label: string) =>
      inTransaction<Transaction>((effect) =>
        Effect.flatMap(routing.current, (frame) =>
          frame === undefined
            ? Effect.die(new Error(`savepoint ${label} needs a transaction`))
            : runSavepoint(frame, routing.current, label, effect),
        ),
      ),
    afterCommit: (effect: AfterCommitEffect) =>
      Effect.flatMap(routing.current, (frame) =>
        frame === undefined
          ? effect
          : Effect.sync(() => {
              frame.hooks.push(effect);
            }),
      ),
    inTransaction: Effect.map(routing.current, (frame) => frame !== undefined),
    withPlugin: (plugin: KyselyPlugin) => derive(withPlugin(plugin)),
    withoutPlugins: () => derive(withoutPlugins()),
    withSchema: (schema: string) => derive(withSchema(schema)),
  });
  self = wrapped;

  Object.defineProperty(kysely, EFFECT_KYSELY_MARKER, {
    configurable: false,
    enumerable: false,
    value: wrapped,
    writable: false,
  });

  return wrapped;
};

/**
 * Turns a Kysely instance into an `EffectKysely`: the same query builder, plus
 * terminal operators that return Effects failing with `SqlError`, and
 * transactions that queries join wherever they run. Idempotent per instance.
 */
export const fromKysely = <DB>(kysely: Kysely<DB>): EffectKysely<DB> =>
  make(kysely, {
    current: Context.Reference<TransactionFrame<DB> | undefined>(
      `vitesakuga/kysely/current-transaction/${databaseInstanceId++}`,
      { defaultValue: () => undefined },
    ),
    connections: new WeakMap(),
  });

/**
 * `transaction` of the database behind `database`, as a pipeable: the last
 * argument of an `Effect.fn` makes the whole use case one transaction.
 */
export const transactional =
  <I, DB>(
    database: Context.Service<I, EffectKysely<DB>>,
    options: TransactionOptions = {},
  ) =>
  <A, E, R>(
    effect: Effect.Effect<A, E, R>,
  ): Effect.Effect<A, E | SqlError, Exclude<R, Transaction> | I> =>
    Effect.flatMap(database, (db) => db.transactionWith(options)(effect));
