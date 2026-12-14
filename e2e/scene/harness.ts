// oxlint-disable effecttsgo/global-date -- DB seed fixtures and Better Auth sessions use Date instances matching Postgres/Better Auth contracts
import type { PGlite } from "@electric-sql/pglite";
import { hashPassword } from "better-auth/crypto";
import { Effect, Layer } from "effect";
import { Reactivity } from "effect/reactivity";
import { Kysely } from "kysely";
import { ServerFns } from "sigil/fn";
import { Router, RouterView } from "sigil/router";
import { Scene } from "sigil/test";
import { ColorModeLive } from "src/app/color-mode";
import { pages } from "src/app/pages";
import { rootRoute } from "src/app/route-defs";
import { ToasterLive } from "src/app/toaster";
import { sigilServerFnImplementations } from "src/lib/api/implementations.server";
import { SigilEndpointBaseLayerOverride } from "src/lib/api/sigil-endpoint";
import { makeBetterAuthService } from "src/lib/auth/better-auth.adapter.server";
import {
  AuthProviderError,
  AuthService,
  RequestHeadersService,
} from "src/lib/auth/context";
import { makeAuth } from "src/lib/auth/index";
import {
  SessionServiceLive,
  type AuthSession,
} from "src/lib/auth/session.effect";
import {
  makeAuthSession,
  type SessionUserFixture,
} from "src/lib/auth/session.fixture";
import { KyselyDB } from "src/lib/db/context";
import { fromKysely } from "src/lib/db/effect-kysely";
import type { DB } from "src/lib/db/kysely";
import { PGliteDialect } from "src/lib/db/pglite-driver";
import { resetWorkerDb } from "src/lib/db/test-utils";
import { withMinimumLogLevel } from "src/lib/effect/logger";
import { TracingLive } from "src/lib/effect/tracing";
import { StorageError, StorageModule } from "src/lib/storage/storage.module";

const LOG_LAYER = withMinimumLogLevel("Error");

type SceneDb = {
  readonly db: Kysely<DB>;
  readonly pg: PGlite;
};

export const acquireSceneDb = (): Effect.Effect<SceneDb> =>
  Effect.promise(async () => {
    const { db, pg } = await resetWorkerDb();
    return { db, pg };
  });

export const seedUser = (
  db: Kysely<DB>,
  options: {
    readonly email?: string;
    readonly emailVerified?: boolean;
    readonly id?: string;
    readonly name?: string;
    readonly password?: string;
    readonly role?: "admin" | "moderator" | "novice" | "uploader";
    readonly username?: string;
  } = {},
) =>
  Effect.promise(async () => {
    const id = options.id ?? "e2e-test-user";
    const email = options.email ?? `${id}@test.local`;
    const name = options.name ?? "E2E Test User";
    const username = options.username ?? id.replaceAll("-", "_");
    const role = options.role ?? "novice";
    const now = new Date();

    await db
      .insertInto("user")
      .values({
        createdAt: now,
        email,
        emailVerified: options.emailVerified ?? true,
        id,
        name,
        role,
        updatedAt: now,
        username,
      })
      .onConflict((oc) =>
        oc.column("id").doUpdateSet({
          deletedAt: null,
          email,
          name,
          role,
          updatedAt: now,
          username,
        }),
      )
      .execute();

    if (options.password !== undefined) {
      const hashed = await hashPassword(options.password);
      await db
        .deleteFrom("account")
        .where("userId", "=", id)
        .where("providerId", "=", "credential")
        .execute();
      await db
        .insertInto("account")
        .values({
          accountId: id,
          createdAt: now,
          id: `cred-${id}`,
          password: hashed,
          providerId: "credential",
          updatedAt: now,
          userId: id,
        })
        .execute();
    }

    return { email, id, name, role, username };
  });

export const seedPost = (
  db: Kysely<DB>,
  options: {
    readonly description?: string;
    readonly thumbnailKey?: string;
    readonly title?: string;
    readonly userId: string;
  },
) =>
  Effect.promise(async () => {
    const inserted = await db
      .insertInto("posts")
      .values({
        description: options.description ?? "Post used by Sigil scene tests.",
        thumbnailKey: options.thumbnailKey ?? "e2e/scene-thumb.png",
        title: options.title ?? "Scene Test Post",
        userId: options.userId,
        videoMetadata: {},
      })
      .returning("id")
      .executeTakeFirstOrThrow();

    return inserted.id;
  });

export const seedPlaylist = (
  db: Kysely<DB>,
  options: {
    readonly description?: string;
    readonly isPublic?: boolean;
    readonly title: string;
    readonly userId: string;
  },
) =>
  Effect.promise(async () => {
    const inserted = await db
      .insertInto("playlists")
      .values({
        description:
          options.description ?? "Playlist used by Sigil scene tests.",
        is_public: options.isPublic ?? true,
        title: options.title,
        user_id: options.userId,
      })
      .returning("id")
      .executeTakeFirstOrThrow();

    return inserted.id;
  });

const makeStubStorageLayer = (): Layer.Layer<StorageModule> => {
  const objects = new Map<
    string,
    { readonly contentType: string; readonly size: number }
  >();

  return Layer.succeed(StorageModule)({
    copyVideoIfMatch: (_sourceKey, _sourceEtag, finalKey) =>
      Effect.succeed({ etag: "stub-etag", key: finalKey }),
    deleteFile: (key) =>
      Effect.sync(() => {
        objects.delete(key);
      }),
    headFile: (key) =>
      Effect.suspend(() => {
        const found = objects.get(key);
        if (found === undefined) {
          return Effect.fail(
            new StorageError({
              cause: undefined,
              key,
              message: `Object not found: ${key}`,
              operation: "head",
            }),
          );
        }
        return Effect.succeed({
          contentLength: found.size,
          contentType: found.contentType,
          etag: "stub-etag",
          metadataFingerprint: null,
        });
      }),
    listKeys: (prefix) =>
      Effect.succeed(
        Array.from(objects.keys()).filter((key) => key.startsWith(prefix)),
      ),
    presignDeterministicVideoUpload: (_userId, key, contentType) =>
      Effect.succeed({
        contentType,
        key,
        requiredHeaders: {},
        url: `http://localhost:9000/e2e-test/${key}`,
      }),
    putImage: (key, file) =>
      Effect.sync(() => {
        objects.set(key, {
          contentType: file.type || "image/png",
          size: file.size,
        });
        return { etag: "stub-etag", fingerprint: "stub-fingerprint", key };
      }),
    putThumbnail: (key, file) =>
      Effect.sync(() => {
        objects.set(key, {
          contentType: file.type || "image/png",
          size: file.size,
        });
        return { etag: "stub-etag", fingerprint: "stub-fingerprint", key };
      }),
  });
};

const implementationsByName = new Map(
  sigilServerFnImplementations.map((impl) => [impl.fn.name, impl]),
);

const makeInProcessServerFnsLayer = (
  baseLayer: Layer.Any,
): Layer.Layer<ServerFns, never, Reactivity.Reactivity> =>
  Layer.effect(
    ServerFns,
    Effect.gen(function* () {
      const reactivity = yield* Reactivity.Reactivity;
      return ServerFns.of({
        call: (fn, input) => {
          const implementation = implementationsByName.get(fn.name);
          if (implementation === undefined) {
            return Effect.die(
              new Error(
                `No ServerFn implementation registered for "${fn.name}"`,
              ),
            );
          }
          return implementation
            .handler(input)
            .pipe(
              Effect.provideService(SigilEndpointBaseLayerOverride, baseLayer),
              Effect.provideService(Reactivity.Reactivity, reactivity),
            );
        },
      });
    }),
  );

type CookieJar = {
  readonly clear: () => void;
  readonly getHeader: () => string;
  readonly storeFromResponse: (response: Response) => void;
  readonly storeSetCookie: (raw: string) => void;
};

const makeCookieJar = (): CookieJar => {
  const cookies = new Map<string, string>();

  const storeSingleSetCookie = (raw: string) => {
    const parts = raw.split(";").map((part) => part.trim());
    const pair = parts[0];
    if (!pair) {
      return;
    }
    const eqIndex = pair.indexOf("=");
    if (eqIndex <= 0) {
      return;
    }
    const name = pair.slice(0, eqIndex).trim();
    const value = pair.slice(eqIndex + 1).trim();
    const expired = parts.some(
      (part) =>
        part.toLowerCase() === "max-age=0" ||
        part.toLowerCase().startsWith("expires=thu, 01 jan 1970"),
    );
    if (expired || value === "") {
      cookies.delete(name);
    } else {
      cookies.set(name, value);
    }
  };

  // Headers.get("set-cookie") joins multiple Set-Cookie headers with ", ".
  // Split only before a new `cookie-name=` pair so dates like `Expires=Thu, 01 Jan...` stay intact.
  const storeSetCookie = (raw: string) => {
    for (const entry of raw.split(/,\s*(?=[^;,\s]+=)/)) {
      storeSingleSetCookie(entry);
    }
  };

  return {
    clear: () => {
      cookies.clear();
    },
    getHeader: () =>
      Array.from(cookies.entries())
        .map(([name, value]) => `${name}=${value}`)
        .join("; "),
    storeFromResponse: (response) => {
      const list = response.headers.getSetCookie();
      if (list.length > 0) {
        for (const header of list) {
          storeSetCookie(header);
        }
        return;
      }
      const single = response.headers.get("set-cookie");
      if (single) {
        storeSetCookie(single);
      }
    },
    storeSetCookie,
  };
};

type FetchOverride = (
  request: Request,
  next: (request: Request) => Promise<Response>,
) => Promise<Response>;

const toRequest = (input: RequestInfo | URL, init?: RequestInit): Request => {
  if (input instanceof Request) {
    return init ? new Request(input, init) : input;
  }
  const rawUrl = String(input);
  const normalizedUrl = rawUrl.startsWith("/")
    ? `http://localhost:3000${rawUrl}`
    : rawUrl;
  return new Request(normalizedUrl, init);
};

type AppSceneOptions = {
  readonly db?: SceneDb;
  readonly fetchOverride?: FetchOverride;
  readonly preserveLocalStorage?: boolean;
  readonly session?:
    | AuthSession
    | Partial<SessionUserFixture>
    | "better-auth"
    | null;
  readonly url?: string;
};

export const makeAppScene = (options: AppSceneOptions = {}) =>
  Effect.gen(function* () {
    const sceneDb = options.db ?? (yield* acquireSceneDb());

    if (!options.preserveLocalStorage && globalThis.window !== undefined) {
      globalThis.window.localStorage.clear();
    }

    const cookies = makeCookieJar();
    const sentOtps: Array<{
      readonly email: string;
      readonly otp: string;
      readonly type: string;
    }> = [];

    const authInstance =
      options.session === "better-auth"
        ? makeAuth({
            db: new Kysely<DB>({ dialect: new PGliteDialect(sceneDb.pg) }),
            sendVerificationOTP: async ({ email, otp, type }) => {
              sentOtps.push({ email, otp, type });
            },
          })
        : null;

    let currentSession: AuthSession | null =
      options.session === undefined ||
      options.session === null ||
      options.session === "better-auth"
        ? null
        : "session" in options.session && "user" in options.session
          ? options.session
          : makeAuthSession(options.session);

    const setSession = (
      next: AuthSession | Partial<SessionUserFixture> | null,
    ) => {
      currentSession =
        next === null
          ? null
          : "session" in next && "user" in next
            ? next
            : makeAuthSession(next);
    };

    const sessionLayer =
      authInstance !== null
        ? SessionServiceLive.pipe(
            Layer.provide(
              Layer.mergeAll(
                Layer.succeed(AuthService)(makeBetterAuthService(authInstance)),
                Layer.succeed(RequestHeadersService)(() => {
                  const headers = new Headers();
                  const cookieHeader = cookies.getHeader();
                  if (cookieHeader.length > 0) {
                    headers.set("cookie", cookieHeader);
                  }
                  return headers;
                }),
              ),
            ),
          )
        : SessionServiceLive.pipe(
            Layer.provide(
              Layer.mergeAll(
                Layer.succeed(AuthService)({
                  getSession: () =>
                    Effect.try({
                      catch: (cause) =>
                        new AuthProviderError({
                          cause,
                          message: "Failed to read scene session",
                        }),
                      try: () => currentSession,
                    }),
                }),
                Layer.succeed(RequestHeadersService)(() => new Headers()),
              ),
            ),
          );

    const baseLayer = Layer.mergeAll(
      Layer.succeed(KyselyDB)(fromKysely(sceneDb.db)),
      sessionLayer,
      makeStubStorageLayer(),
      LOG_LAYER,
      TracingLive,
    );

    const dispatchAuthRequest = async (request: Request): Promise<Response> => {
      const url = new URL(request.url);
      if (authInstance !== null && url.pathname.startsWith("/api/auth/")) {
        const headers = new Headers(request.headers);
        if (!headers.has("origin")) {
          headers.set("origin", url.origin);
        }
        const cookieHeader = cookies.getHeader();
        if (cookieHeader.length > 0 && !headers.has("cookie")) {
          headers.set("cookie", cookieHeader);
        }
        // happy-dom's Request constructor strips forbidden Fetch headers like
        // `cookie` and `origin`, and its Response constructor strips `set-cookie`.
        // Attach the populated Headers directly onto the request and capture
        // `set-cookie` headers passed to `new Response(...)` during the
        // in-process Better Auth handler invocation.
        Object.defineProperty(request, "headers", {
          configurable: true,
          value: headers,
        });
        const capturedSetCookies: Array<string> = [];
        const OrigResponse = globalThis.Response;
        const collectSetCookies = (initHeaders: HeadersInit | undefined) => {
          if (initHeaders === undefined) {
            return;
          }
          if (initHeaders instanceof Headers) {
            for (const cookie of initHeaders.getSetCookie()) {
              capturedSetCookies.push(cookie);
            }
            const single = initHeaders.get("set-cookie");
            if (single && capturedSetCookies.length === 0) {
              capturedSetCookies.push(single);
            }
            return;
          }
          if (Array.isArray(initHeaders)) {
            for (const [k, v] of initHeaders) {
              if (k.toLowerCase() === "set-cookie") {
                capturedSetCookies.push(v);
              }
            }
            return;
          }
          for (const [k, v] of Object.entries(initHeaders)) {
            if (k.toLowerCase() === "set-cookie") {
              capturedSetCookies.push(v);
            }
          }
        };
        const CapturingResponse = new Proxy(OrigResponse, {
          construct(
            target,
            args: [BodyInit | null | undefined, ResponseInit?],
            newTarget,
          ) {
            collectSetCookies(args[1]?.headers);
            return Reflect.construct(target, args, newTarget);
          },
        });
        globalThis.Response = CapturingResponse;
        let response: Response;
        try {
          response = await authInstance.handler(request);
        } finally {
          globalThis.Response = OrigResponse;
        }
        cookies.storeFromResponse(response);
        for (const rawCookie of capturedSetCookies) {
          cookies.storeSetCookie(rawCookie);
        }
        return response;
      }

      if (url.pathname === "/api/auth/sign-out") {
        currentSession = null;
        cookies.clear();
        return Response.json({ success: true }, { status: 200 });
      }

      if (url.pathname === "/api/auth/passkey/list-user-passkeys") {
        return new Response("[]", {
          headers: { "content-type": "application/json" },
          status: 200,
        });
      }

      return Response.json(
        { error: `Unhandled scene fetch: ${request.method} ${url.pathname}` },
        { status: 404 },
      );
    };

    // Scope-managed fetch interceptor so Better Auth client calls run in-process
    // without leaking across tests. Patch both globalThis.fetch and window.fetch
    // because happy-dom keeps separate references on window.
    const originalGlobalFetch = globalThis.fetch;
    const originalWindowFetch = globalThis.window?.fetch;
    // SAFETY: `patchedFetch` implements the standard Fetch call signature;
    // Node's `typeof fetch` includes an optional `preconnect` property not used in tests.
    const patchedFetch = (async (
      input: RequestInfo | URL,
      init?: RequestInit,
    ) => {
      const request = toRequest(input, init);
      if (options.fetchOverride !== undefined) {
        return options.fetchOverride(request, dispatchAuthRequest);
      }
      return dispatchAuthRequest(request);
    }) as typeof globalThis.fetch;

    yield* Effect.acquireRelease(
      Effect.sync(() => {
        globalThis.fetch = patchedFetch;
        if (globalThis.window !== undefined) {
          globalThis.window.fetch = patchedFetch;
        }
      }),
      () =>
        Effect.sync(() => {
          globalThis.fetch = originalGlobalFetch;
          if (
            globalThis.window !== undefined &&
            originalWindowFetch !== undefined
          ) {
            globalThis.window.fetch = originalWindowFetch;
          }
        }),
    );

    const makeLayers = () =>
      [
        makeInProcessServerFnsLayer(baseLayer),
        ToasterLive,
        ColorModeLive,
        Router.layer({ pages, root: rootRoute }),
      ] as const;

    const scene = yield* Scene.make(RouterView(), {
      layers: makeLayers(),
      url: options.url ?? "/",
    });

    const remount = (nextUrl?: string) =>
      Scene.make(RouterView(), {
        layers: makeLayers(),
        url: nextUrl ?? options.url ?? "/",
      });

    return {
      auth: authInstance,
      baseLayer,
      cookies,
      db: sceneDb.db,
      pg: sceneDb.pg,
      remount,
      scene,
      sentOtps,
      serverFnsLayer: makeInProcessServerFnsLayer(baseLayer),
      setSession,
    };
  });
