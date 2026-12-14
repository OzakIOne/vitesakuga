import { Effect, Layer, Option } from "effect";
import { describe, expect, it } from "vitest";

import { AuthService, RequestHeadersService } from "../auth/context";
import { SessionServiceLive } from "../auth/session.effect";
import { makeAuthSession } from "../auth/session.fixture";
import type { AuthSession } from "../auth/types";
import {
  findUploadRequestRejection,
  MAX_UPLOAD_REQUEST_BYTES,
} from "./upload-request-guard";

const APP_ORIGIN = "https://sakuga.example";

const sessionLayer = (session: AuthSession | null) =>
  SessionServiceLive.pipe(
    Layer.provide(
      Layer.mergeAll(
        Layer.succeed(AuthService)({
          getSession: () => Effect.succeed(session),
        }),
        Layer.succeed(RequestHeadersService)(() => new Headers()),
      ),
    ),
  );

const uploadRequest = (headers: Record<string, string>) =>
  new Request(`${APP_ORIGIN}/api/upload`, { headers, method: "POST" });

const rejectionStatus = (input: {
  readonly headers: Record<string, string>;
  readonly session: AuthSession | null;
}) =>
  Effect.runPromise(
    findUploadRequestRejection({
      allowedOrigin: `${APP_ORIGIN}/`,
      request: uploadRequest(input.headers),
    }).pipe(
      Effect.map(Option.map((rejection) => rejection.status)),
      Effect.map(Option.getOrUndefined),
      Effect.provide(sessionLayer(input.session)),
    ),
  );

const signedIn = makeAuthSession({ id: "user-1" });

describe("findUploadRequestRejection", () => {
  it("accepts a same-origin, bounded, signed-in upload", async () => {
    expect(
      await rejectionStatus({
        headers: { "content-length": "1024", origin: APP_ORIGIN },
        session: signedIn,
      }),
    ).toBeUndefined();
  });

  it("accepts an upload at the size limit", async () => {
    expect(
      await rejectionStatus({
        headers: {
          "content-length": String(MAX_UPLOAD_REQUEST_BYTES),
          origin: APP_ORIGIN,
        },
        session: signedIn,
      }),
    ).toBeUndefined();
  });

  it("rejects a cross-origin upload with 403", async () => {
    expect(
      await rejectionStatus({
        headers: { "content-length": "1024", origin: "https://evil.example" },
        session: signedIn,
      }),
    ).toBe(403);
  });

  it("rejects an upload without an Origin header with 403", async () => {
    expect(
      await rejectionStatus({
        headers: { "content-length": "1024" },
        session: signedIn,
      }),
    ).toBe(403);
  });

  it("rejects an upload without a Content-Length with 411", async () => {
    expect(
      await rejectionStatus({
        headers: { origin: APP_ORIGIN },
        session: signedIn,
      }),
    ).toBe(411);
  });

  it("rejects an upload over the size limit with 413", async () => {
    expect(
      await rejectionStatus({
        headers: {
          "content-length": String(MAX_UPLOAD_REQUEST_BYTES + 1),
          origin: APP_ORIGIN,
        },
        session: signedIn,
      }),
    ).toBe(413);
  });

  it("rejects an anonymous upload with 401", async () => {
    expect(
      await rejectionStatus({
        headers: { "content-length": "1024", origin: APP_ORIGIN },
        session: null,
      }),
    ).toBe(401);
  });
});
