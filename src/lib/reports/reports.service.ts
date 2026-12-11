import { createServerFn } from "@tanstack/react-start";
import { Context, Effect, Layer, Option } from "effect";

import { authorizeOwnData } from "../auth/policy";
import { SessionFetchError, SessionService } from "../auth/session.effect";
import { KyselyDB } from "../db/context";
import { SqlError } from "../db/effect-kysely";
import { parseStrict } from "../effect/schema.utils";
import {
  AccountSuspendedError,
  ForbiddenError,
  PostNotFoundError,
  UnauthorizedError,
} from "../errors";
import { PostId } from "../ids";
import { createEndpointHandler } from "../server-endpoint";
import { baseLayerFactories } from "../server-fn.handler";
import {
  submitPostReportSchema,
  type SubmitPostReportInput,
} from "./reports.schema";

export type PostReportResult = {
  postId: PostId;
  reported: true;
};

export class PostReportsService extends Context.Service<
  PostReportsService,
  {
    readonly submit: (
      data: SubmitPostReportInput,
    ) => Effect.Effect<
      PostReportResult,
      | AccountSuspendedError
      | ForbiddenError
      | UnauthorizedError
      | PostNotFoundError
      | SessionFetchError
      | SqlError,
      SessionService
    >;
  }
>()("PostReportsService", {
  make: Effect.gen(function* () {
    const db = yield* KyselyDB;

    const submit = Effect.fn("PostReportsService.submit")(function* (
      data: SubmitPostReportInput,
    ) {
      const sessions = yield* SessionService;
      const session = yield* sessions.requireActor(
        "You must be logged in to report posts",
      );
      yield* authorizeOwnData({ ownerId: session.id });

      const postOption = yield* db.executeTakeFirstOption(
        db.selectFrom("posts").select("id").where("id", "=", data.postId),
      );

      yield* Option.match(postOption, {
        onNone: () =>
          Effect.fail(
            new PostNotFoundError({
              message: `Post ${data.postId} not found`,
              postId: data.postId,
            }),
          ),
        onSome: () => Effect.succeed(undefined),
      });

      // One report per user per post; re-reporting updates the latest reason.
      yield* db.execute(
        db
          .insertInto("post_reports")
          .values({
            postId: data.postId,
            reason: data.reason,
            userId: session.id,
          })
          .onConflict((oc) =>
            oc
              .columns(["postId", "userId"])
              .doUpdateSet({ reason: data.reason }),
          ),
      );

      yield* Effect.logInfo("Post reported").pipe(
        Effect.annotateLogs({
          postId: String(data.postId),
          reason: data.reason,
          userId: session.id,
        }),
      );

      return { postId: data.postId, reported: true as const };
    });

    return { submit };
  }),
}) {}

export const PostReportsServiceLive = Layer.effect(
  PostReportsService,
  PostReportsService.make,
);

export const submitPostReport = createServerFn({ method: "POST" })
  .validator(parseStrict(submitPostReportSchema))
  .handler(
    createEndpointHandler({
      service: PostReportsService,
      operation: "submit",
      access: "policy",
      layer: PostReportsServiceLive,
      base: baseLayerFactories.auth,
    }),
  );
