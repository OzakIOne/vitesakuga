import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  writeFileSync,
} from "node:fs";
import { resolve } from "node:path";

import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { Effect, Layer } from "effect";
import { Kysely } from "kysely";
import { vi, type Mock } from "vitest";

import {
  AuthProviderError,
  AuthService,
  RequestHeadersService,
  type AuthSessionLookupFn,
} from "../auth/context";
import { SessionServiceLive } from "../auth/session.effect";
import { withMinimumLogLevel } from "../effect/logger";
import { TracingLive } from "../effect/tracing";
import { ensureRustFSReady } from "../storage/ensure-rustfs";
import {
  makeRustFSStorageLayer,
  RUSTFS_TEST_CONNECTION,
} from "../storage/storage.adapter";
import { StorageError, StorageModule } from "../storage/storage.module";
import { KyselyDB } from "./context";
import { makeFromKysely } from "./effect-kysely";
import type { DB } from "./kysely";
import { PGliteDialect } from "./pglite-driver";

const LOG_LAYER = withMinimumLogLevel("Debug");

// ---------------------------------------------------------------------------
// Worker-shared PGlite
//
// Creating a fresh in-memory Postgres and replaying all 20+ migrations per
// test cost several hundred milliseconds of CPU per test; multiplied across
// parallel vitest workers that pushed DB-heavy tests past their 5s timeout
// purely on contention. One PGlite instance is created and migrated per test
// file (vitest isolates module state per file), and `resetTables` truncates
// every table — resetting identity sequences — so each test still starts
// from an empty, current schema.
// ---------------------------------------------------------------------------

type WorkerTestDb = {
  readonly db: Kysely<DB>;
  dirty: boolean;
  readonly pg: PGlite;
  readonly truncateSql: string | null;
};

const collectMigrationFiles = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true })
    .toSorted((left, right) => left.name.localeCompare(right.name))
    .flatMap((entry) => {
      const fullPath = resolve(dir, entry.name);
      return entry.isDirectory() ? collectMigrationFiles(fullPath) : [fullPath];
    });

const computeMigrationsHash = (migrationsFolder: string): string => {
  const hash = createHash("sha256");
  for (const file of collectMigrationFiles(migrationsFolder)) {
    hash.update(file.slice(migrationsFolder.length));
    hash.update(readFileSync(file));
  }
  return hash.digest("hex").slice(0, 16);
};

const createTestKysely = async (): Promise<WorkerTestDb> => {
  const migrationsFolder = resolve(process.cwd(), "drizzle");
  const cacheDir = resolve(process.cwd(), "node_modules/.cache/vitesakuga");
  const snapshotPath = resolve(
    cacheDir,
    `pglite-${computeMigrationsHash(migrationsFolder)}.tar`,
  );

  let pg: PGlite;
  if (existsSync(snapshotPath)) {
    try {
      const tarBytes = readFileSync(snapshotPath);
      pg = await PGlite.create({ loadDataDir: new Blob([tarBytes]) });
    } catch {
      pg = await PGlite.create("memory://");
      const drizzleDb = drizzle({ client: pg });
      try {
        await migrate(drizzleDb, { migrationsFolder });
      } catch (error) {
        await pg.close();
        throw error;
      }
    }
  } else {
    pg = await PGlite.create("memory://");
    const drizzleDb = drizzle({ client: pg });
    try {
      await migrate(drizzleDb, { migrationsFolder });
    } catch (error) {
      await pg.close();
      throw error;
    }
    try {
      mkdirSync(cacheDir, { recursive: true });
      const dump = await pg.dumpDataDir("none");
      const tmpPath = `${snapshotPath}.${process.pid}.tmp`;
      writeFileSync(tmpPath, Buffer.from(await dump.arrayBuffer()));
      renameSync(tmpPath, snapshotPath);
    } catch {
      // Snapshot cache is purely an optimization; ignore write races.
    }
  }

  const db = new Kysely<DB>({ dialect: new PGliteDialect(pg) });
  const tables = await db.introspection.getTables();
  const names = tables
    .filter((table) => table.schema === "public")
    .map((table) => `"${table.name}"`);
  const truncateSql =
    names.length === 0
      ? null
      : `TRUNCATE TABLE ${names.join(", ")} RESTART IDENTITY CASCADE`;

  return { db, dirty: false, pg, truncateSql };
};

// SAFETY: the worker realm is shared across isolated test files; this global
// holds one migrated PGlite instance reused by every file on the same worker.
const workerStore = globalThis as typeof globalThis & {
  __vitesakugaSeedS3?: S3Client | undefined;
  __vitesakugaTestDb?: WorkerTestDb | undefined;
};

const getWorkerDb = async (): Promise<WorkerTestDb> => {
  const existing = workerStore.__vitesakugaTestDb;
  if (existing !== undefined) {
    return existing;
  }
  const created = await createTestKysely();
  workerStore.__vitesakugaTestDb = created;
  return created;
};

const resetWorkerDb = async (): Promise<WorkerTestDb> => {
  const entry = await getWorkerDb();
  if (!entry.dirty) {
    entry.dirty = true;
    return entry;
  }
  if (entry.truncateSql !== null) {
    try {
      await entry.pg.exec(entry.truncateSql);
      return entry;
    } catch {
      delete workerStore.__vitesakugaTestDb;
      try {
        await entry.pg.close();
      } catch {
        // A broken instance that refuses to close must not block recreation.
      }
      const fresh = await createTestKysely();
      fresh.dirty = true;
      workerStore.__vitesakugaTestDb = fresh;
      return fresh;
    }
  }
  return entry;
};

const makeTestLayer = (
  db: Kysely<DB>,
  getSession: AuthSessionLookupFn | null,
  headers: () => Headers,
  storageLayer: Layer.Layer<StorageModule, StorageError>,
) => {
  const lookup: AuthSessionLookupFn = getSession ?? (async () => null);
  const sessionLayer = SessionServiceLive.pipe(
    Layer.provide(
      Layer.mergeAll(
        Layer.succeed(AuthService)({
          getSession: (args) =>
            Effect.tryPromise({
              try: () => lookup(args),
              catch: (cause) =>
                new AuthProviderError({
                  cause,
                  message:
                    "Authentication provider failed to retrieve the session",
                }),
            }),
        }),
        Layer.succeed(RequestHeadersService)(headers),
      ),
    ),
  );
  return Layer.mergeAll(
    Layer.succeed(KyselyDB)(makeFromKysely(db)),
    sessionLayer,
    storageLayer,
    LOG_LAYER,
    TracingLive,
  );
};

// ---------------------------------------------------------------------------
// RustFS key tracking (journal-at-write cleanup)
//
// Parallel vitest workers share the `e2e-test` bucket, so cleanup must never
// enumerate the bucket: a baseline-snapshot + listing sweep races with other
// workers' uploads (their objects are missing from our baseline, so a
// concurrent cleanup deletes them), and RustFS listing can lag recent writes,
// stranding keys. Instead every mutating StorageModule operation journals
// exactly the keys this context created; cleanup deletes only those keys.
// ---------------------------------------------------------------------------

type StorageKeyJournal = {
  readonly created: Set<string>;
  readonly deleted: Set<string>;
};

/** Wrap a storage service so it lazily ensures RustFS and journals keys. */
const journalStorageService = (
  storage: StorageModule["Service"],
  journal: StorageKeyJournal,
): StorageModule["Service"] => {
  const withRustFS = <A, E>(effect: Effect.Effect<A, E>): Effect.Effect<A, E> =>
    Effect.promise(() => ensureRustFSReady()).pipe(Effect.andThen(effect));

  const recordCreated = (key: string) =>
    Effect.sync(() => {
      journal.created.add(key);
      journal.deleted.delete(key);
    });

  return {
    copyVideoIfMatch: (sourceKey, sourceEtag, finalKey) =>
      withRustFS(
        storage
          .copyVideoIfMatch(sourceKey, sourceEtag, finalKey)
          .pipe(Effect.tap(({ key }) => recordCreated(key))),
      ),
    deleteFile: (key) =>
      withRustFS(
        storage.deleteFile(key).pipe(
          Effect.tap(() =>
            Effect.sync(() => {
              journal.deleted.add(key);
            }),
          ),
        ),
      ),
    headFile: (key) => withRustFS(storage.headFile(key)),
    listKeys: (prefix) => withRustFS(storage.listKeys(prefix)),
    // A presigned PUT writes bytes straight from the test to RustFS without
    // passing through this module, so the staged key is journaled here.
    presignDeterministicVideoUpload: (userId, key, contentType) =>
      withRustFS(
        storage
          .presignDeterministicVideoUpload(userId, key, contentType)
          .pipe(Effect.tap(({ key: createdKey }) => recordCreated(createdKey))),
      ),
    putImage: (key, file) =>
      withRustFS(
        storage
          .putImage(key, file)
          .pipe(Effect.tap(({ key: createdKey }) => recordCreated(createdKey))),
      ),
    putThumbnail: (key, file) =>
      withRustFS(
        storage
          .putThumbnail(key, file)
          .pipe(Effect.tap(({ key: createdKey }) => recordCreated(createdKey))),
      ),
  };
};

/** Layer form: real RustFS behavior with key journaling on top. */
const makeJournaledStorageLayer = (
  journal: StorageKeyJournal,
  storageLive: Layer.Layer<StorageModule, StorageError>,
): Layer.Layer<StorageModule, StorageError> =>
  Layer.effect(
    StorageModule,
    Effect.gen(function* () {
      const storage = yield* StorageModule;
      return journalStorageService(storage, journal);
    }).pipe(Effect.provide(storageLive)),
  );

/** A live StorageModule backed by the shared local RustFS bucket. */
const makeTestStorage = async (
  storageLive: Layer.Layer<StorageModule, StorageError>,
) =>
  Effect.runPromise(
    Effect.gen(function* () {
      return yield* StorageModule;
    }).pipe(Effect.provide(storageLive)),
  );

type StorageKeyTracker = {
  /** Keys this context created and has not deleted itself. */
  readonly createdKeys: ReadonlyArray<string>;
  /** Deletes exactly the keys this context created and has not removed. */
  readonly cleanup: () => Promise<void>;
};

export type SeedObjectInput = {
  readonly key: string;
  readonly body: string;
  readonly contentType: string;
};

export type StorageKeyTrackerBundle = {
  storageLayer: Layer.Layer<StorageModule, StorageError>;
  tracker: StorageKeyTracker;
  seedObject: (input: SeedObjectInput) => Promise<void>;
};

/**
 * Writes real bytes at any key through the RustFS connection the test storage
 * layer uses. Production StorageModule only accepts lifecycle `media/` keys, so
 * fixtures for legacy keys must bypass it; the write is journaled for cleanup.
 */
const getSeedS3Client = (): S3Client => {
  if (workerStore.__vitesakugaSeedS3 === undefined) {
    workerStore.__vitesakugaSeedS3 = new S3Client({
      credentials: {
        accessKeyId: RUSTFS_TEST_CONNECTION.accessKeyId,
        secretAccessKey: RUSTFS_TEST_CONNECTION.secretAccessKey,
      },
      endpoint: RUSTFS_TEST_CONNECTION.endpoint,
      forcePathStyle: true,
      region: "us-east-1",
      requestChecksumCalculation: "WHEN_REQUIRED",
    });
  }
  return workerStore.__vitesakugaSeedS3;
};

const makeSeedObject =
  (journal: StorageKeyJournal) =>
  async ({ key, body, contentType }: SeedObjectInput): Promise<void> => {
    await ensureRustFSReady();
    await getSeedS3Client().send(
      new PutObjectCommand({
        Body: body,
        Bucket: RUSTFS_TEST_CONNECTION.bucket,
        ContentType: contentType,
        Key: key,
      }),
    );
    journal.created.add(key);
    journal.deleted.delete(key);
  };

/**
 * Create the journaled storage layer for one test context plus its tracker.
 * Cleanup replays deletions through an untracked RustFS service, so keys a
 * test deleted itself are not re-charged.
 */
export const makeStorageKeyTracker = (
  storageLive = makeRustFSStorageLayer(),
): StorageKeyTrackerBundle => {
  const journal: StorageKeyJournal = { created: new Set(), deleted: new Set() };
  return {
    seedObject: makeSeedObject(journal),
    storageLayer: makeJournaledStorageLayer(journal, storageLive),
    tracker: {
      get createdKeys() {
        return [...journal.created].filter((key) => !journal.deleted.has(key));
      },
      cleanup: async () => {
        if (journal.created.size === 0) {
          return;
        }
        const storage = await makeTestStorage(storageLive);
        const pending = [...journal.created].filter(
          (key) => !journal.deleted.has(key),
        );
        const failures: { readonly error: unknown; readonly key: string }[] =
          [];
        // Bounded concurrency: a big journal (e.g. the 1001-key pagination
        // test) must not pay a sequential round-trip per key.
        const DELETE_CONCURRENCY = 16;
        for (
          let start = 0;
          start < pending.length;
          start += DELETE_CONCURRENCY
        ) {
          const chunk = pending.slice(start, start + DELETE_CONCURRENCY);
          const results = await Promise.allSettled(
            chunk.map((key) => Effect.runPromise(storage.deleteFile(key))),
          );
          for (const [index, result] of results.entries()) {
            const key = chunk[index];
            if (key !== undefined && result.status === "fulfilled") {
              journal.deleted.add(key);
            }
            if (result.status === "rejected" && key !== undefined) {
              // Keep going: one stuck key must not strand the rest of the
              // journal in the shared bucket.
              failures.push({ error: result.reason, key });
            }
          }
        }
        if (failures.length > 0) {
          const first = failures[0];
          throw new Error(
            `Storage cleanup failed for ${failures.length} key(s) — first: ${first?.key} (${String(first?.error)})`,
          );
        }
      },
    },
  };
};

// ---------------------------------------------------------------------------
// Service test layer
// ---------------------------------------------------------------------------

type TestBaseServices = Layer.Success<ReturnType<typeof makeTestLayer>>;

/** Preserve the services supplied by each suite in both runner signatures. */
export type ServiceTestContext<Services = never> = {
  db: Kysely<DB>;
  testLayer: Layer.Layer<Services | TestBaseServices, unknown>;
  runEffect: <A, E>(
    effect: Effect.Effect<A, E, Services | TestBaseServices>,
  ) => Promise<A>;
  runFailure: <A, E>(
    effect: Effect.Effect<A, E, Services | TestBaseServices>,
  ) => Promise<E>;
  mockGetSession: Mock<AuthSessionLookupFn>;
  storageTracker: StorageKeyTracker;
  seedObject: StorageKeyTrackerBundle["seedObject"];
  close: () => Promise<void>;
};

export type MakeServiceTestLayerOptions = {
  /**
   * Intercept the journaled storage service before it reaches the service
   * layer. GC tests use this to scope `listKeys` to keys the test itself
   * created, so orphan analysis cannot observe (and delete) other workers'
   * objects in the shared bucket.
   */
  readonly wrapStorage?: (
    storage: StorageModule["Service"],
  ) => StorageModule["Service"];
};

export const makeServiceTestLayer = async <ROut, E>(
  serviceLive: Layer.Layer<ROut, E, TestBaseServices>,
  options: MakeServiceTestLayerOptions = {},
) => {
  const { db } = await resetWorkerDb();
  const {
    seedObject,
    storageLayer: journaledStorageLayer,
    tracker,
  } = makeStorageKeyTracker();
  const wrapStorage = options.wrapStorage;
  const storageLayer = wrapStorage
    ? Layer.effect(
        StorageModule,
        Effect.gen(function* () {
          const storage = yield* StorageModule;
          return wrapStorage(storage);
        }).pipe(Effect.provide(journaledStorageLayer)),
      )
    : journaledStorageLayer;
  const mockGetSession = vi.fn<AuthSessionLookupFn>();
  const baseLayer = makeTestLayer(
    db,
    mockGetSession,
    () => new Headers(),
    storageLayer,
  );
  const testLayer = serviceLive.pipe(Layer.provideMerge(baseLayer));
  const runEffect = <A, E2>(
    effect: Effect.Effect<A, E2, ROut | TestBaseServices>,
  ): Promise<A> => Effect.runPromise(effect.pipe(Effect.provide(testLayer)));
  const runFailure = <A, E2>(
    effect: Effect.Effect<A, E2, ROut | TestBaseServices>,
  ): Promise<E2> => runEffect(Effect.flip(effect));
  const close = async () => {
    // PGlite is shared per file and reset by the next context's creation, so
    // there is no per-test instance to leak: neither a cleanup failure nor a
    // tracker-construction failure can strand one (the tracker is created
    // synchronously). Only the RustFS keys this context created need
    // replaying; cleanup deletes every journaled key even if some deletes
    // fail, and reports the failures at the end.
    await tracker.cleanup();
  };
  return {
    db,
    testLayer,
    runEffect,
    runFailure,
    mockGetSession,
    seedObject,
    storageTracker: tracker,
    close,
  };
};
