import { execSync } from "node:child_process";

import { S3Client } from "@aws-sdk/client-s3";
import { Data, Duration, Effect, Schedule } from "effect";

import { ensureTestBucket } from "../../../e2e/test-bucket";
import { RUSTFS_TEST_CONNECTION } from "./storage.adapter";

class CommandError extends Data.TaggedError("CommandError")<{
  readonly command: string;
  readonly message: string;
}> {}

const exec = (cmd: string) =>
  Effect.try({
    try: () => execSync(cmd, { encoding: "utf-8", stdio: "pipe" }).trim(),
    catch: () =>
      new CommandError({ command: cmd, message: `Command failed: ${cmd}` }),
  });

const isRunning = Effect.tryPromise({
  catch: () => false,
  try: async () => {
    const response = await fetch(`${RUSTFS_TEST_CONNECTION.endpoint}/`, {
      signal: AbortSignal.timeout(1000),
    });
    return response.status === 200 || response.status === 403;
  },
}).pipe(Effect.catch(() => Effect.succeed(false)));

const waitForHealth = Effect.gen(function* () {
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
        new CommandError({ command: "fetch", message: "RustFS not ready" }),
      ),
    ),
  );
});

const ensureRustFS = Effect.gen(function* () {
  if (yield* isRunning) {
    return;
  }

  yield* exec("docker compose up -d rustfs").pipe(
    Effect.catch((error) =>
      Effect.gen(function* () {
        yield* Effect.logError(
          `Failed to start RustFS: ${error instanceof CommandError ? error.message : String(error)}`,
        );
        return yield* Effect.die("RustFS not available");
      }),
    ),
  );

  yield* waitForHealth;
});

const ensureTestBucketReady = Effect.gen(function* () {
  const client = new S3Client({
    credentials: {
      accessKeyId: RUSTFS_TEST_CONNECTION.accessKeyId,
      secretAccessKey: RUSTFS_TEST_CONNECTION.secretAccessKey,
    },
    endpoint: RUSTFS_TEST_CONNECTION.endpoint,
    forcePathStyle: true,
    region: "us-east-1",
  });

  yield* ensureTestBucket(client, RUSTFS_TEST_CONNECTION.bucket).pipe(
    Effect.ensuring(Effect.sync(() => client.destroy())),
  );
});

// SAFETY: Vitest workers reuse their JS realm across isolated test files; this
// global memoizes the one-time RustFS readiness + bucket check per worker.
const rustfsStore = globalThis as typeof globalThis & {
  __vitesakugaRustfsReady?: Promise<void> | undefined;
};

export const ensureRustFSReady = (): Promise<void> => {
  if (rustfsStore.__vitesakugaRustfsReady === undefined) {
    const ready = Effect.runPromise(
      ensureRustFS.pipe(Effect.andThen(ensureTestBucketReady)),
    ).catch((error) => {
      delete rustfsStore.__vitesakugaRustfsReady;
      throw error;
    });
    rustfsStore.__vitesakugaRustfsReady = ready;
  }
  return rustfsStore.__vitesakugaRustfsReady;
};
