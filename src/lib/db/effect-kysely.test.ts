import { PGlite } from "@electric-sql/pglite";
import { Cause, Context, Effect, Exit, Option, Schema } from "effect";
import { TestClock } from "effect/testing";
import { Kysely, sql } from "kysely";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";

import {
  fromKysely,
  makeSqlError,
  requireTransaction,
  SqlError,
  Transaction,
  transactional,
  type EffectKysely,
} from "./effect-kysely";
import type { DB } from "./kysely";
import { PGliteDialect, type PGliteDriverHooks } from "./pglite-driver";

let sharedPg: PGlite;

beforeAll(async () => {
  sharedPg = await PGlite.create("memory://");
});

const createKysely = async (hooks?: PGliteDriverHooks) =>
  new Kysely<DB>({ dialect: new PGliteDialect(sharedPg, hooks) });

afterEach(async () => {
  await sharedPg.exec("DROP SCHEMA public CASCADE; CREATE SCHEMA public;");
});

afterAll(async () => {
  await sharedPg?.close();
});

class RollbackSignal extends Schema.TaggedError<RollbackSignal>()(
  "RollbackSignal",
  {},
) {}

const flipFailure = async <E>(effect: Effect.Effect<unknown, E>) =>
  Effect.runPromise(Effect.flip(effect));

describe("fromKysely", () => {
  it("is idempotent when applied multiple times to the same instance", async () => {
    const kysely = await createKysely();

    const first = fromKysely(kysely);
    const second = fromKysely(kysely);

    expect(second).toBe(first);

    const rows = await Effect.runPromise(
      second.transaction((trx) =>
        Effect.gen(function* () {
          yield* trx.execute(
            sql`create table playlist_posts (id serial primary key)`,
          );
          yield* trx.execute(sql`insert into playlist_posts default values`);
          return yield* trx.execute(sql`select * from playlist_posts`);
        }),
      ),
    );

    expect(rows).toHaveLength(1);
  });

  describe("execute failure paths", () => {
    it("classifies a SQL failure and preserves its cause and query text", async () => {
      const kysely = await createKysely();
      const db = fromKysely(kysely);
      const query = kysely.selectFrom("tags").selectAll();
      const compiledSql = query.compile().sql;

      const error = await flipFailure(db.execute(query));

      expect(error._tag).toBe("SqlError");
      expect(error).toBeInstanceOf(SqlError);
      expect(error.cause).toBeInstanceOf(Error);
      expect(error.cause).toMatchObject({
        message: expect.stringContaining("tags"),
      });
      expect(error.reason.cause).toBe(error.cause);
      expect(error.message).toContain(compiledSql);
      expect(error.message).toContain("[execute]");
    });

    it("maps a raw SQL failure to SqlError with the raw query in the message", async () => {
      const kysely = await createKysely();
      const db = fromKysely(kysely);
      const query = sql`select * from nonexistent_table_xyz`;
      const compiledSql = query.compile(kysely).sql;

      const error = await flipFailure(db.execute(query));

      expect(error._tag).toBe("SqlError");
      expect(error.cause).toBeInstanceOf(Error);
      expect(error.message).toContain(compiledSql);
      expect(error.message).toContain("[execute]");
    });
  });

  describe("transaction rollback", () => {
    it("waits for BEGIN, then rolls back without starting the callback", async () => {
      const beginStarted = Promise.withResolvers<void>();
      const beginGate = Promise.withResolvers<void>();
      let callbackStarted = false;
      const kysely = await createKysely({
        beginTransaction: async () => {
          beginStarted.resolve();
          await beginGate.promise;
        },
      });
      const db = fromKysely(kysely);
      await Effect.runPromise(
        db.execute(
          sql`create table interrupt_before_begin_test (id serial primary key)`,
        ),
      );
      const controller = new AbortController();
      const transactionExit = Effect.runPromiseExit(
        db.transaction((trx) => {
          callbackStarted = true;
          return trx.execute(
            sql`insert into interrupt_before_begin_test default values`,
          );
        }),
        { signal: controller.signal },
      );
      let transactionSettled = false;
      const observedTransactionExit = transactionExit.then((exit) => {
        transactionSettled = true;
        return exit;
      });

      await beginStarted.promise;
      controller.abort();
      expect(callbackStarted).toBe(false);
      expect(transactionSettled).toBe(false);

      beginGate.resolve();
      const exit = await observedTransactionExit;
      expect(callbackStarted).toBe(false);
      expect(Exit.isFailure(exit)).toBe(true);
      if (Exit.isFailure(exit)) {
        expect(Cause.hasInterruptsOnly(exit.cause)).toBe(true);
      }

      const rows = await Effect.runPromise(
        db.execute(sql`select * from interrupt_before_begin_test`),
      );
      expect(rows).toHaveLength(0);
    });

    it("waits for SQL, rollback, and release before finishing interruption", async () => {
      const queryStarted = Promise.withResolvers<void>();
      const queryGate = Promise.withResolvers<void>();
      const rollbackStarted = Promise.withResolvers<void>();
      const rollbackGate = Promise.withResolvers<void>();
      const releaseStarted = Promise.withResolvers<void>();
      const releaseGate = Promise.withResolvers<void>();
      const kysely = await createKysely({
        executeQuery: async (query) => {
          if (
            query.sql.trimStart().toLowerCase().startsWith("insert") &&
            query.sql.includes("interrupt_during_query_test")
          ) {
            queryStarted.resolve();
            await queryGate.promise;
          }
        },
        rollbackTransaction: async () => {
          rollbackStarted.resolve();
          await rollbackGate.promise;
        },
        releaseConnection: async (outcome) => {
          if (outcome === undefined) return;
          releaseStarted.resolve();
          await releaseGate.promise;
        },
      });
      const db = fromKysely(kysely);
      await Effect.runPromise(
        db.execute(
          sql`create table interrupt_during_query_test (id serial primary key)`,
        ),
      );
      const controller = new AbortController();
      const transactionExit = Effect.runPromiseExit(
        db.transaction((trx) =>
          trx.execute(
            sql`insert into interrupt_during_query_test default values`,
          ),
        ),
        { signal: controller.signal },
      );
      let transactionSettled = false;
      const observedTransactionExit = transactionExit.then((exit) => {
        transactionSettled = true;
        return exit;
      });

      await queryStarted.promise;
      controller.abort();
      expect(transactionSettled).toBe(false);

      queryGate.resolve();
      await rollbackStarted.promise;
      expect(transactionSettled).toBe(false);

      rollbackGate.resolve();
      await releaseStarted.promise;
      expect(transactionSettled).toBe(false);

      releaseGate.resolve();
      const exit = await observedTransactionExit;
      expect(Exit.isFailure(exit)).toBe(true);
      if (Exit.isFailure(exit)) {
        expect(Cause.hasInterruptsOnly(exit.cause)).toBe(true);
      }
      const rows = await Effect.runPromise(
        db.execute(sql`select * from interrupt_during_query_test`),
      );
      expect(rows).toHaveLength(0);
    });

    it("interrupts a callback suspended on non-SQL Effect.promise work", async () => {
      const callbackStarted = Promise.withResolvers<void>();
      let insertAttempted = false;
      const kysely = await createKysely();
      const db = fromKysely(kysely);
      await Effect.runPromise(
        db.execute(
          sql`create table interrupt_during_promise_test (id serial primary key)`,
        ),
      );
      const controller = new AbortController();
      const transactionExit = Effect.runPromiseExit(
        db.transaction((trx) =>
          Effect.gen(function* () {
            yield* Effect.promise(
              (signal) =>
                new Promise<void>((resolve) => {
                  callbackStarted.resolve();
                  if (signal.aborted) {
                    resolve();
                  } else {
                    signal.addEventListener("abort", () => resolve(), {
                      once: true,
                    });
                  }
                }),
            );
            insertAttempted = true;
            yield* trx.execute(
              sql`insert into interrupt_during_promise_test default values`,
            );
          }),
        ),
        { signal: controller.signal },
      );

      await callbackStarted.promise;
      controller.abort();
      const exit = await transactionExit;

      expect(Exit.isFailure(exit)).toBe(true);
      if (Exit.isFailure(exit)) {
        expect(Cause.hasInterruptsOnly(exit.cause)).toBe(true);
      }
      expect(insertAttempted).toBe(false);
      const rows = await Effect.runPromise(
        db.execute(sql`select * from interrupt_during_promise_test`),
      );
      expect(rows).toHaveLength(0);
    });

    it("preserves the caller's Effect context inside the transaction callback", async () => {
      const kysely = await createKysely();
      const db = fromKysely(kysely);

      const now = await Effect.runPromise(
        Effect.gen(function* () {
          yield* TestClock.setTime(1234);
          return yield* db.transaction(() =>
            Effect.clockWith((clock) => clock.currentTimeMillis),
          );
        }).pipe(Effect.provide(TestClock.layer())),
      );

      expect(now).toBe(1234);
    });

    it("preserves an arbitrary caller service inside the transaction callback", async () => {
      const kysely = await createKysely();
      const db = fromKysely(kysely);
      const RequestId = Context.Service<string>("vitesakuga/test-request-id");

      const requestId = await Effect.runPromise(
        db
          .transaction(() => Effect.service(RequestId))
          .pipe(Effect.provideService(RequestId, "request-123")),
      );

      expect(requestId).toBe("request-123");
    });

    it("preserves the Effect callback context with transaction options", async () => {
      const kysely = await createKysely();
      const db = fromKysely(kysely);
      const RequestId = Context.Service<string>("vitesakuga/test-request-id");

      const requestId = await Effect.runPromise(
        db
          .transactionWith({
            isolationLevel: "serializable",
            accessMode: "read write",
          })(() => Effect.service(RequestId))
          .pipe(Effect.provideService(RequestId, "request-456")),
      );

      expect(requestId).toBe("request-456");
    });

    it("runs the transaction callback in a kysely.transaction span under the caller's span", async () => {
      const kysely = await createKysely();
      const db = fromKysely(kysely);

      const [callerSpan, callbackSpan] = await Effect.runPromise(
        Effect.withSpan(
          Effect.gen(function* () {
            const caller = yield* Effect.currentSpan;
            const callback = yield* db.transaction(() => Effect.currentSpan);
            return [caller, callback] as const;
          }),
          "caller-span",
        ),
      );

      expect(callbackSpan.name).toBe("kysely.transaction");
      expect(Option.getOrUndefined(callbackSpan.parent)?.spanId).toBe(
        callerSpan.spanId,
      );
    });

    it("preserves defects from the transaction callback as defects", async () => {
      const kysely = await createKysely();
      const db = fromKysely(kysely);
      const defect = new Error("callback defect");

      const exit = await Effect.runPromiseExit(
        db.transaction(() => Effect.die(defect)),
      );

      expect(Exit.isFailure(exit)).toBe(true);
      if (Exit.isFailure(exit)) {
        const die = Cause.findDie(exit.cause);
        expect(die._tag).toBe("Success");
        if (die._tag === "Success") {
          expect(die.success.defect).toBe(defect);
        }
      }
    });

    it("preserves synchronous callback throws as defects", async () => {
      const kysely = await createKysely();
      const db = fromKysely(kysely);
      const defect = new Error("synchronous callback defect");

      const exit = await Effect.runPromiseExit(
        db.transaction(() => {
          throw defect;
        }),
      );

      expect(Exit.isFailure(exit)).toBe(true);
      if (Exit.isFailure(exit)) {
        const die = Cause.findDie(exit.cause);
        expect(die._tag).toBe("Success");
        if (die._tag === "Success") {
          expect(die.success.defect).toBe(defect);
        }
      }
    });

    it("propagates the original typed error and discards writes made inside the transaction", async () => {
      const kysely = await createKysely();
      const db = fromKysely(kysely);
      await Effect.runPromise(
        db.execute(
          sql`create table rollback_test (id serial primary key, name text)`,
        ),
      );

      const failure = new RollbackSignal();

      const error = await flipFailure(
        db.transaction((trx) =>
          Effect.gen(function* () {
            yield* trx.execute(
              sql`insert into rollback_test (name) values (${"lost"})`,
            );
            return yield* Effect.fail(failure);
          }),
        ),
      );

      expect(error).toBe(failure);
      expect((error as RollbackSignal)._tag).toBe("RollbackSignal");

      const rows = await Effect.runPromise(
        db.execute(sql`select * from rollback_test`),
      );
      expect(rows).toHaveLength(0);
    });

    it("reports a rejected commit as unknown instead of as a safe rollback", async () => {
      const commitFailure = new Error("commit failed");
      const kysely = await createKysely({
        commitTransaction: () => Promise.reject(commitFailure),
      });
      const db = fromKysely(kysely);
      await Effect.runPromise(
        db.execute(
          sql`create table commit_failure_test (id serial primary key, name text)`,
        ),
      );

      const exit = await Effect.runPromiseExit(
        db.transaction((trx) =>
          trx.execute(
            sql`insert into commit_failure_test (name) values (${"unknown"})`,
          ),
        ),
      );

      expect(Exit.isFailure(exit)).toBe(true);
      if (Exit.isFailure(exit)) {
        const failure = Cause.findError(exit.cause);
        expect(failure._tag).toBe("Success");
        if (failure._tag === "Success") {
          expect(failure.success).toMatchObject({
            _tag: "SqlError",
            outcome: "unknown",
            stage: "commit",
          });
        }
      }
      const rows = await Effect.runPromise(
        db.execute(sql`select * from commit_failure_test`),
      );
      expect(rows).toHaveLength(0);
    });

    it("treats a release failure after a confirmed commit as cleanup only", async () => {
      const releaseFailure = new Error("release failed");
      let observedOutcome;
      const kysely = await createKysely({
        releaseConnection: (outcome) => {
          observedOutcome = outcome;
          return outcome === undefined
            ? undefined
            : Promise.reject(releaseFailure);
        },
      });
      const db = fromKysely(kysely);
      await Effect.runPromise(
        db.execute(
          sql`create table release_failure_test (id serial primary key, name text)`,
        ),
      );

      const exit = await Effect.runPromiseExit(
        db.transaction((trx) =>
          trx.execute(
            sql`insert into release_failure_test (name) values (${"kept"})`,
          ),
        ),
      );

      expect(Exit.isSuccess(exit)).toBe(true);
      expect(observedOutcome).toBe("commit-confirmed");
      const rows = await Effect.runPromise(
        db.execute(sql`select * from release_failure_test`),
      );
      expect(rows).toHaveLength(1);
    });

    it("keeps the callback cause when rollback also fails", async () => {
      const rollbackFailure = new Error("rollback failed");
      const kysely = await createKysely({
        rollbackTransaction: () => Promise.reject(rollbackFailure),
      });
      const db = fromKysely(kysely);
      await Effect.runPromise(
        db.execute(
          sql`create table rollback_failure_test (id serial primary key, name text)`,
        ),
      );
      const callbackFailure = new RollbackSignal();

      const exit = await Effect.runPromiseExit(
        db.transaction((trx) =>
          Effect.gen(function* () {
            yield* trx.execute(
              sql`insert into rollback_failure_test (name) values (${"lost"})`,
            );
            return yield* Effect.fail(callbackFailure);
          }),
        ),
      );

      expect(Exit.isFailure(exit)).toBe(true);
      if (Exit.isFailure(exit)) {
        expect(Cause.pretty(exit.cause)).toContain("RollbackSignal");
        expect(Cause.pretty(exit.cause)).toContain("rollback failed");
      }
    });

    it("commits writes when the transaction effect succeeds", async () => {
      const kysely = await createKysely();
      const db = fromKysely(kysely);
      await Effect.runPromise(
        db.execute(
          sql`create table commit_test (id serial primary key, name text)`,
        ),
      );

      const inserted = await Effect.runPromise(
        db.transaction((trx) =>
          trx.execute(sql`insert into commit_test (name) values (${"kept"})`),
        ),
      );
      expect(inserted).toEqual([]);

      const rows = await Effect.runPromise(
        db.execute(sql`select * from commit_test`),
      );
      expect(rows).toHaveLength(1);
    });
  });

  describe("first-row helpers", () => {
    // The table is created ad hoc via raw SQL and is not part of the DB
    // interface; the never-typed alias keeps Kysely's builder happy.
    const firstRowTest = "first_row_test" as never;
    const setupTable = async (db: ReturnType<typeof fromKysely<DB>>) => {
      await Effect.runPromise(
        db.execute(
          sql`create table first_row_test (id serial primary key, name text)`,
        ),
      );
    };

    it("executeTakeFirstOption returns Option.none on empty results", async () => {
      const kysely = await createKysely();
      const db = fromKysely(kysely);
      await setupTable(db);

      const result = await Effect.runPromise(
        db.executeTakeFirstOption(kysely.selectFrom(firstRowTest).selectAll()),
      );

      expect(Option.isNone(result)).toBe(true);
    });

    it("executeTakeFirstOption returns Option.some with the first row on hits", async () => {
      const kysely = await createKysely();
      const db = fromKysely(kysely);
      await setupTable(db);
      await Effect.runPromise(
        db.execute(
          sql`insert into first_row_test (name) values (${"a"}), (${"b"})`,
        ),
      );

      const result = await Effect.runPromise(
        db.executeTakeFirstOption(kysely.selectFrom(firstRowTest).selectAll()),
      );

      expect(Option.isSome(result)).toBe(true);
      expect(Option.getOrThrow(result)).toMatchObject({ name: "a" });
    });

    it("executeTakeFirstOrUndefined returns undefined on empty results and the row on hits", async () => {
      const kysely = await createKysely();
      const db = fromKysely(kysely);
      await setupTable(db);
      const query = kysely.selectFrom(firstRowTest).selectAll();

      expect(
        await Effect.runPromise(db.executeTakeFirstOrUndefined(query)),
      ).toBeUndefined();

      await Effect.runPromise(
        db.execute(sql`insert into first_row_test (name) values (${"hit"})`),
      );
      expect(
        await Effect.runPromise(db.executeTakeFirstOrUndefined(query)),
      ).toMatchObject({
        name: "hit",
      });
    });

    it("executeTakeFirstOrError fails with SqlNoFirstResult on empty results", async () => {
      const kysely = await createKysely();
      const db = fromKysely(kysely);
      await setupTable(db);

      const error = await flipFailure(
        db.executeTakeFirstOrError(kysely.selectFrom(firstRowTest).selectAll()),
      );

      expect(error._tag).toBe("SqlNoFirstResult");
    });

    it("executeTakeFirstOrError returns the first row on hits", async () => {
      const kysely = await createKysely();
      const db = fromKysely(kysely);
      await setupTable(db);
      await Effect.runPromise(
        db.execute(sql`insert into first_row_test (name) values (${"first"})`),
      );

      const row = await Effect.runPromise(
        db.executeTakeFirstOrError(kysely.selectFrom(firstRowTest).selectAll()),
      );

      expect(row).toMatchObject({ name: "first" });
    });

    it("executeTakeFirstOrDie returns the first row on hits", async () => {
      const kysely = await createKysely();
      const db = fromKysely(kysely);
      await setupTable(db);
      await Effect.runPromise(
        db.execute(sql`insert into first_row_test (name) values (${"hit"})`),
      );

      const row = await Effect.runPromise(
        db.executeTakeFirstOrDie(kysely.selectFrom(firstRowTest).selectAll()),
      );

      expect(row).toMatchObject({ name: "hit" });
    });

    it("executeTakeFirstOrDie dies when the query returns no rows", async () => {
      const kysely = await createKysely();
      const db = fromKysely(kysely);
      await setupTable(db);

      const exit = await Effect.runPromiseExit(
        db.executeTakeFirstOrDie(kysely.selectFrom(firstRowTest).selectAll()),
      );

      expect(Exit.isFailure(exit)).toBe(true);
      if (Exit.isFailure(exit)) {
        expect(Cause.findDie(exit.cause)._tag).toBe("Success");
      }
    });
  });

  describe("transaction extensions", () => {
    it("classifies PostgreSQL constraint failures by SQLSTATE", async () => {
      const kysely = await createKysely();
      const db = fromKysely(kysely);
      await Effect.runPromise(
        db.execute(
          sql`create table unique_error_test (id serial primary key, value text unique)`,
        ),
      );
      await Effect.runPromise(
        db.execute(
          sql`insert into unique_error_test (value) values (${"duplicate"})`,
        ),
      );

      const error = await flipFailure(
        db.execute(
          sql`insert into unique_error_test (value) values (${"duplicate"})`,
        ),
      );

      expect(error.reason._tag).toBe("UniqueViolation");
      expect(error.reason.cause).toMatchObject({ code: "23505" });
      expect(error.reason).toMatchObject({
        constraint: "unique_error_test_value_key",
      });
    });

    it("rolls back a failed savepoint and runs after-commit effects once", async () => {
      const kysely = await createKysely();
      const db = fromKysely(kysely);
      await Effect.runPromise(
        db.execute(sql`create table savepoint_test (id integer primary key)`),
      );
      const afterCommit: string[] = [];

      const rows = await Effect.runPromise(
        db.transaction((trx) =>
          Effect.gen(function* () {
            yield* trx.execute(sql`insert into savepoint_test values (1)`);
            yield* trx
              .savepoint("discard-second-row")((nested) =>
                Effect.gen(function* () {
                  yield* nested.execute(
                    sql`insert into savepoint_test values (2)`,
                  );
                  return yield* Effect.fail(new RollbackSignal());
                }),
              )
              .pipe(Effect.catchTag("RollbackSignal", () => Effect.void));
            yield* db
              .transaction((nested) =>
                Effect.gen(function* () {
                  yield* nested.execute(
                    sql`insert into savepoint_test values (3)`,
                  );
                  return yield* Effect.fail(new RollbackSignal());
                }),
              )
              .pipe(Effect.catchTag("RollbackSignal", () => Effect.void));
            yield* trx.afterCommit(
              Effect.sync(() => {
                afterCommit.push("committed");
              }),
            );
            return yield* trx.execute(
              sql<{ id: number }>`select id from savepoint_test order by id`,
            );
          }),
        ),
      );

      expect(rows).toEqual([{ id: 1 }]);
      expect(afterCommit).toEqual(["committed"]);

      const rollbackExit = await Effect.runPromiseExit(
        db.transaction((trx) =>
          Effect.gen(function* () {
            yield* trx.afterCommit(
              Effect.sync(() => {
                afterCommit.push("rolled-back");
              }),
            );
            return yield* Effect.fail(new RollbackSignal());
          }),
        ),
      );

      expect(Exit.isFailure(rollbackExit)).toBe(true);
      expect(afterCommit).toEqual(["committed"]);
    });

    it("retries a transaction when BEGIN fails with a retryable SQLSTATE", async () => {
      let beginAttempts = 0;
      const beginFailure = Object.assign(new Error("serialization conflict"), {
        code: "40001",
      });
      const kysely = await createKysely({
        beginTransaction: () => {
          beginAttempts += 1;
          if (beginAttempts === 1) throw beginFailure;
        },
      });
      const db = fromKysely(kysely);

      const rows = await Effect.runPromise(
        db.transactionWith({ retry: { maxRetries: 1 } })((trx) =>
          trx.execute(sql<{ value: number }>`select 1 as value`),
        ),
      );

      expect(beginAttempts).toBe(2);
      expect(rows).toEqual([{ value: 1 }]);
    });
  });

  describe("RawBuilder input through execute", () => {
    it("executes a kysely sql template and returns its rows", async () => {
      const kysely = await createKysely();
      const db = fromKysely(kysely);

      const rows = await Effect.runPromise(
        db.execute(sql<{ one: number }>`select 1 as one`),
      );

      expect(rows).toEqual([{ one: 1 }]);
    });

    it("executes a kysely sql template through a transaction", async () => {
      const kysely = await createKysely();
      const db = fromKysely(kysely);

      const rows = await Effect.runPromise(
        db.transaction((trx) =>
          trx.execute(sql<{ one: number }>`select 1 as one`),
        ),
      );

      expect(rows).toEqual([{ one: 1 }]);
    });
  });

  describe("ambient transactions", () => {
    class TestDatabase extends Context.Service<
      TestDatabase,
      EffectKysely<DB>
    >()("vitesakuga/test/TestDatabase") {}

    type RequiresTransaction<T> =
      T extends Effect.Effect<infer _A, infer _E, infer R>
        ? [Extract<R, Transaction>] extends [never]
          ? false
          : true
        : never;

    const insertKey = (key: string) =>
      TestDatabase.use((db) =>
        db.execute(sql`insert into ambient_test (key) values (${key})`),
      );

    const storedKeys = TestDatabase.use((db) =>
      db.execute(
        sql<{ key: string }>`select key from ambient_test order by key`,
      ),
    ).pipe(Effect.map((rows) => rows.map((row) => row.key)));

    const runWithDatabase = async <A, E>(
      effect: Effect.Effect<A, E, TestDatabase>,
    ) => {
      const db = fromKysely(await createKysely());
      await Effect.runPromise(
        db.execute(sql`create table ambient_test (key text primary key)`),
      );
      return Effect.runPromise(
        effect.pipe(Effect.provideService(TestDatabase, db)),
      );
    };

    it("routes every query run through the database into the open transaction", async () => {
      const result = await runWithDatabase(
        Effect.gen(function* () {
          const db = yield* TestDatabase;
          const insideFlag = yield* Effect.gen(function* () {
            yield* insertKey("committed");
            return yield* db.inTransaction;
          }).pipe(db.transaction);
          const failure = yield* Effect.gen(function* () {
            yield* insertKey("rolled-back");
            return yield* new RollbackSignal();
          }).pipe(db.transaction, Effect.flip);
          return {
            insideFlag,
            failure,
            outsideFlag: yield* db.inTransaction,
            keys: yield* storedKeys,
          };
        }),
      );

      expect(result.insideFlag).toBe(true);
      expect(result.outsideFlag).toBe(false);
      expect(result.failure).toBeInstanceOf(RollbackSignal);
      expect(result.keys).toEqual(["committed"]);
    });

    it("makes a whole Effect.fn one transaction with transactional", async () => {
      const place = Effect.fn("test.place")(function* (key: string) {
        yield* insertKey(key);
        yield* insertKey(`${key}-line`);
        if (key === "refused") return yield* new RollbackSignal();
      }, transactional(TestDatabase));

      const keys = await runWithDatabase(
        Effect.gen(function* () {
          yield* place("accepted");
          yield* place("refused").pipe(Effect.ignore);
          return yield* storedKeys;
        }),
      );

      expect(keys).toEqual(["accepted", "accepted-line"]);
    });

    it("requires a transaction for requireTransaction work until one is opened", async () => {
      const lockKey = TestDatabase.use((db) =>
        db.execute(
          sql`select key from ambient_test where key = ${"slot"} for update`,
        ),
      ).pipe(requireTransaction);
      const book = Effect.gen(function* () {
        yield* lockKey;
        yield* insertKey("booked");
      });
      const booked = TestDatabase.use((db) => book.pipe(db.transaction));
      const placed = Effect.fn("test.book")(function* () {
        yield* book;
      }, transactional(TestDatabase))();

      const lockNeeds: RequiresTransaction<typeof lockKey> = true;
      const bookNeeds: RequiresTransaction<typeof book> = true;
      const bookedNeeds: RequiresTransaction<typeof booked> = false;
      const placedNeeds: RequiresTransaction<typeof placed> = false;
      expect([lockNeeds, bookNeeds, bookedNeeds, placedNeeds]).toEqual([
        true,
        true,
        false,
        false,
      ]);

      const keys = await runWithDatabase(
        booked.pipe(Effect.andThen(storedKeys)),
      );
      expect(keys).toEqual(["booked"]);
    });

    it("refuses a savepoint outside a transaction at compile time and at runtime", async () => {
      const exit = await runWithDatabase(
        Effect.gen(function* () {
          const db = yield* TestDatabase;
          const outside = Effect.void.pipe(db.savepoint("nowhere"));
          const outsideNeeds: RequiresTransaction<typeof outside> = true;
          expect(outsideNeeds).toBe(true);
          return yield* outside.pipe(
            Effect.provideService(Transaction, { options: {} }),
            Effect.exit,
          );
        }),
      );

      expect(Exit.isFailure(exit)).toBe(true);
    });

    it("keeps the transaction usable after a query fails inside a savepoint", async () => {
      const result = await runWithDatabase(
        Effect.gen(function* () {
          const db = yield* TestDatabase;
          const duplicate = yield* Effect.gen(function* () {
            yield* insertKey("duplicate");
            const error = yield* insertKey("duplicate").pipe(
              db.savepoint("duplicate-write"),
              Effect.flip,
            );
            yield* insertKey("after-error");
            return error;
          }).pipe(db.transaction);
          return { duplicate, keys: yield* storedKeys };
        }),
      );

      expect(result.duplicate.reason._tag).toBe("UniqueViolation");
      expect(result.keys).toEqual(["after-error", "duplicate"]);
    });

    it("discards after-commit hooks registered by a rolled-back savepoint", async () => {
      const hooks: string[] = [];
      await runWithDatabase(
        Effect.gen(function* () {
          const db = yield* TestDatabase;
          const hook = (name: string) =>
            db.afterCommit(Effect.sync(() => hooks.push(name)));
          yield* Effect.gen(function* () {
            yield* hook("outer");
            yield* hook("discarded").pipe(
              Effect.andThen(new RollbackSignal()),
              db.savepoint("discard-hook"),
              Effect.ignore,
            );
            yield* hook("nested").pipe(db.transaction);
            expect(hooks).toEqual([]);
          }).pipe(db.transaction);
          yield* hook("no-transaction");
        }),
      );

      expect(hooks).toEqual(["outer", "nested", "no-transaction"]);
    });

    it("retries the whole transaction only for retryable failures", async () => {
      let attempts = 0;
      const serializationFailure = makeSqlError({
        cause: Object.assign(new Error("serialization conflict"), {
          code: "40001",
        }),
        operation: "test",
      });

      const result = await runWithDatabase(
        Effect.gen(function* () {
          const db = yield* TestDatabase;
          yield* Effect.gen(function* () {
            attempts += 1;
            if (attempts === 1) return yield* serializationFailure;
            yield* insertKey(`attempt-${attempts}`);
          }).pipe(db.transactionWith({ retry: { maxRetries: 2 } }));
          yield* Effect.sync(() => {
            attempts += 1;
          }).pipe(
            Effect.andThen(new RollbackSignal()),
            db.transactionWith({ retry: { maxRetries: 2 } }),
            Effect.ignore,
          );
          return yield* storedKeys;
        }),
      );

      expect(attempts).toBe(3);
      expect(result).toEqual(["attempt-2"]);
    });
  });
});
