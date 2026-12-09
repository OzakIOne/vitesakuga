// oxlint-disable effecttsgo/async-function -- the exported layer factories return Promises because `baseLayerFactories`/`resolveMiddlewareLayer` in server-fn.handler.ts consume them through the server-function boundary; keeping dynamic imports and layer construction in native async functions avoids changing that contract
import { Effect, Layer } from "effect";

import {
  makeBetterAuthService,
  makeE2EAuthService,
} from "../auth/better-auth.adapter.server";
import { AuthService, RequestHeadersService } from "../auth/context";
import { SessionService, SessionServiceLive } from "../auth/session.effect";
import { withMinimumLogLevel } from "../effect/logger";
import { TracingLive } from "../effect/tracing";
import { envInfra } from "../env/infra";
import { StorageError, StorageModule } from "../storage/storage.module";
import { KyselyDB } from "./context";
import { makeFromKysely } from "./effect-kysely";

const LOG_LAYER = withMinimumLogLevel("Debug");

const isE2EAuthAdapterEnabled =
  envInfra.databaseDriver === "e2e" && process.env.NODE_ENV !== "production";

type AuthInstance = typeof import("../auth/instance").auth;

const loadKyselyInstance = async () => {
  switch (envInfra.databaseDriver) {
    case "pglite": {
      const { createE2EKysely } = await import("./e2e-db");
      return createE2EKysely();
    }
    case "local":
    case "e2e":
    case "neon": {
      const { kysely } = await import("./kysely");
      return kysely;
    }
  }
};

/**
 * Lazy singleton StorageModule: avoids constructing an S3Client and reading R2
 * credentials on read-only endpoints that never touch object storage, while
 * reusing the same S3Client across requests once initialized.
 */
const makeLazyStorageLayer = (): Layer.Layer<StorageModule> => {
  let servicePromise: Promise<StorageModule["Service"]> | undefined;

  const loadStorage = (): Effect.Effect<
    StorageModule["Service"],
    StorageError
  > =>
    Effect.tryPromise({
      catch: (cause) =>
        cause instanceof StorageError
          ? cause
          : new StorageError({
              cause,
              key: "",
              message: `Failed to initialize storage: ${String(cause)}`,
              operation: "upload",
            }),
      try: () => {
        if (servicePromise === undefined) {
          servicePromise = import("../storage/storage.adapter")
            .then(({ StorageLive }) =>
              Effect.runPromise(
                StorageModule.pipe(Effect.provide(StorageLive)),
              ),
            )
            .catch((error) => {
              servicePromise = undefined;
              throw error;
            });
        }
        return servicePromise;
      },
    });

  return Layer.succeed(StorageModule)({
    copyVideoIfMatch: (sourceKey, sourceEtag, finalKey) =>
      Effect.flatMap(loadStorage(), (storage) =>
        storage.copyVideoIfMatch(sourceKey, sourceEtag, finalKey),
      ),
    deleteFile: (key) =>
      Effect.flatMap(loadStorage(), (storage) => storage.deleteFile(key)),
    headFile: (key) =>
      Effect.flatMap(loadStorage(), (storage) => storage.headFile(key)),
    listKeys: (prefix) =>
      Effect.flatMap(loadStorage(), (storage) => storage.listKeys(prefix)),
    presignDeterministicVideoUpload: (userId, key, contentType) =>
      Effect.flatMap(loadStorage(), (storage) =>
        storage.presignDeterministicVideoUpload(userId, key, contentType),
      ),
    putImage: (key, file) =>
      Effect.flatMap(loadStorage(), (storage) => storage.putImage(key, file)),
    putThumbnail: (key, file) =>
      Effect.flatMap(loadStorage(), (storage) =>
        storage.putThumbnail(key, file),
      ),
  });
};

const LAZY_STORAGE_LAYER = makeLazyStorageLayer();

const buildSessionLayer = async (
  auth: AuthInstance,
  getRequestHeaders: () => Headers,
) => {
  const betterAuthService = makeBetterAuthService(auth);
  const authService = isE2EAuthAdapterEnabled
    ? makeE2EAuthService(betterAuthService)
    : betterAuthService;
  const sessionService = await Effect.runPromise(
    SessionService.pipe(
      Effect.provide(
        SessionServiceLive.pipe(
          Layer.provide(
            Layer.mergeAll(
              Layer.succeed(AuthService)(authService),
              Layer.succeed(RequestHeadersService)(getRequestHeaders),
            ),
          ),
        ),
      ),
    ),
  );
  return Layer.succeed(SessionService)(sessionService);
};

let dbLayerPromise:
  | Promise<Layer.Layer<KyselyDB | StorageModule, never, never>>
  | undefined;

export const makeDBLayer = async () => {
  if (dbLayerPromise === undefined) {
    dbLayerPromise = loadKyselyInstance()
      .then((kyselyInstance) =>
        Layer.mergeAll(
          Layer.succeed(KyselyDB)(makeFromKysely(kyselyInstance)),
          LAZY_STORAGE_LAYER,
          LOG_LAYER,
          TracingLive,
        ),
      )
      .catch((error) => {
        dbLayerPromise = undefined;
        throw error;
      });
  }
  return dbLayerPromise;
};

let authLayerPromise:
  | Promise<
      Layer.Layer<KyselyDB | StorageModule | SessionService, never, never>
    >
  | undefined;

export const makeAuthLayer = async () => {
  if (authLayerPromise === undefined) {
    authLayerPromise = Promise.all([
      import("../auth/instance"),
      import("@tanstack/react-start/server"),
      makeDBLayer(),
    ])
      .then(async ([{ auth }, { getRequestHeaders }, dbLayer]) => {
        const sessionLayer = await buildSessionLayer(auth, getRequestHeaders);
        return Layer.mergeAll(dbLayer, sessionLayer);
      })
      .catch((error) => {
        authLayerPromise = undefined;
        throw error;
      });
  }
  return authLayerPromise;
};

let middlewareLayerPromise:
  | Promise<Layer.Layer<SessionService, never, never>>
  | undefined;

export const makeMiddlewareLayer = async () => {
  if (middlewareLayerPromise === undefined) {
    middlewareLayerPromise = Promise.all([
      import("../auth/instance"),
      import("@tanstack/react-start/server"),
    ])
      .then(async ([{ auth }, { getRequestHeaders }]) => {
        const sessionLayer = await buildSessionLayer(auth, getRequestHeaders);
        return Layer.mergeAll(sessionLayer, LOG_LAYER, TracingLive);
      })
      .catch((error) => {
        middlewareLayerPromise = undefined;
        throw error;
      });
  }
  return middlewareLayerPromise;
};
