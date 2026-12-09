import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import { Data, Duration, Effect, Schedule } from "effect";

import { ensureTestBucket } from "./test-bucket";
import { E2E_DATABASE_URL, E2E_POSTGRES_PORT } from "./test-database";

const REPO_ROOT = fileURLToPath(new URL("..", import.meta.url));
const RUSTFS_ENDPOINT = "http://localhost:9000";
const RUSTFS_ACCESS_KEY = "rustfsadmin";
const RUSTFS_SECRET_KEY = "rustfsadmin";
const BUCKET = "e2e-test";

class CommandError extends Data.TaggedError("CommandError")<{
  readonly command: string;
  readonly message: string;
}> {}

const exec = (
  cmd: string,
  options: { cwd?: string; env?: typeof process.env } = {},
) =>
  Effect.try({
    try: () =>
      execSync(cmd, {
        cwd: options.cwd,
        encoding: "utf-8",
        env: options.env,
        stdio: "pipe",
      }).trim(),
    catch: () =>
      new CommandError({ command: cmd, message: `Command failed: ${cmd}` }),
  });

const curlStatus = (url: string) =>
  exec(`curl -s -o /dev/null -w "%{http_code}" ${url}`).pipe(
    Effect.catch(() => Effect.succeed("000")),
  );

const isRunning = Effect.gen(function* () {
  const status = yield* curlStatus(`${RUSTFS_ENDPOINT}/`);
  return status === "403" || status === "200";
});

const waitForHealth = Effect.gen(function* () {
  yield* Effect.log("Waiting for RustFS...");

  yield* Effect.retry(
    Effect.gen(function* () {
      const ready = yield* isRunning;
      if (ready) return;
      return yield* Effect.fail("not ready");
    }),
    { schedule: Schedule.spaced(Duration.millis(250)), times: 120 },
  ).pipe(
    Effect.catch(() =>
      Effect.fail(
        new CommandError({ command: "curl", message: "RustFS not ready" }),
      ),
    ),
  );

  yield* Effect.log("RustFS is ready");
});

const startRustFS = Effect.gen(function* () {
  const status = yield* curlStatus(`${RUSTFS_ENDPOINT}/`);
  if (status === "403" || status === "200") {
    yield* Effect.log("RustFS is already ready");
    return;
  }

  yield* Effect.log("Starting RustFS...");
  yield* exec("docker compose up -d rustfs", { cwd: REPO_ROOT }).pipe(
    Effect.catch((error) =>
      Effect.fail(
        new CommandError({
          command: "docker compose",
          message: `Failed to start RustFS: ${error instanceof CommandError ? error.message : error}`,
        }),
      ),
    ),
  );

  yield* waitForHealth;
});

const createBucket = Effect.gen(function* () {
  const { S3Client } = yield* Effect.promise(
    () => import("@aws-sdk/client-s3"),
  );
  const client = new S3Client({
    endpoint: RUSTFS_ENDPOINT,
    region: "us-east-1",
    credentials: {
      accessKeyId: RUSTFS_ACCESS_KEY,
      secretAccessKey: RUSTFS_SECRET_KEY,
    },
    forcePathStyle: true,
  });
  yield* ensureTestBucket(client, BUCKET).pipe(
    Effect.ensuring(Effect.sync(() => client.destroy())),
  );
  yield* Effect.log(`Bucket "${BUCKET}" ready`);
});

const ensurePostgres = Effect.gen(function* () {
  yield* Effect.log("Checking E2E Postgres...");
  yield* exec("docker compose up -d postgres-e2e", {
    cwd: REPO_ROOT,
    env: {
      ...process.env,
      VITESAKUGA_E2E_POSTGRES_PORT: E2E_POSTGRES_PORT,
    },
  }).pipe(
    Effect.catch((error) =>
      Effect.fail(
        new CommandError({
          command: "docker compose",
          message: `Failed to start E2E Postgres: ${error instanceof Error ? error.message : error}`,
        }),
      ),
    ),
  );
  yield* Effect.log("E2E Postgres is up");
});

const migrateDatabase = Effect.gen(function* () {
  yield* Effect.log("Applying database migrations...");

  yield* Effect.retry(
    exec("node e2e/migrate-local.mjs", {
      cwd: REPO_ROOT,
      env: {
        ...process.env,
        DATABASE_URL: E2E_DATABASE_URL,
        VITESAKUGA_E2E_POSTGRES_PORT: E2E_POSTGRES_PORT,
      },
    }).pipe(Effect.catch(() => Effect.fail("migrations not ready"))),
    { schedule: Schedule.spaced(Duration.millis(250)), times: 120 },
  ).pipe(
    Effect.catch(() =>
      Effect.fail(
        new CommandError({
          command: "migrate-local.mjs",
          message: "Database migrations failed",
        }),
      ),
    ),
  );

  yield* Effect.log("Database migrations applied");
});

const setup = Effect.gen(function* () {
  yield* Effect.all(
    [
      startRustFS.pipe(Effect.andThen(createBucket)),
      ensurePostgres.pipe(Effect.andThen(migrateDatabase)),
    ],
    { concurrency: "unbounded" },
  );
});

export default async function globalSetup(): Promise<void> {
  // A failed environment must fail the Playwright run here, loudly — the
  // alternative (logging a warning and continuing) sends the suite against a
  // broken stack and every test fails with confusing downstream errors.
  await Effect.runPromise(
    setup.pipe(
      Effect.tapError((error) =>
        Effect.logError("E2E environment setup failed").pipe(
          Effect.annotateLogs({
            error: error instanceof Error ? error.message : String(error),
          }),
        ),
      ),
    ),
  );
}
