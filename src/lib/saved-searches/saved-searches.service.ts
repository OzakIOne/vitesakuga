import { createServerFn } from "@tanstack/react-start";
import { Context, Effect, Layer, Option, Schema } from "effect";

import { authorizeOwnData } from "../auth/policy";
import { SessionFetchError, SessionService } from "../auth/session.effect";
import { KyselyDB } from "../db/context";
import { SqlError, SqlNoFirstResult } from "../db/effect-kysely";
import { toIsoTimestamp } from "../db/schema/timestamp";
import { parseStrict } from "../effect/schema.utils";
import {
  AccountSuspendedError,
  ForbiddenError,
  UnauthorizedError,
  ValidationError,
} from "../errors";
import { createEndpointHandler } from "../server-endpoint";
import { baseLayerFactories } from "../server-fn.handler";
import {
  deleteSavedSearchInputSchema,
  saveSearchInputSchema,
  type SavedSearch,
} from "./saved-searches.schema";

type SavedSearchDbRow = {
  created_at: Date | string;
  date_range: SavedSearch["date_range"];
  id: number;
  name: string;
  q: string;
  sort_by: SavedSearch["sort_by"];
  tags: string[];
  user_id: string;
};

const toSavedSearch = (row: SavedSearchDbRow): SavedSearch => ({
  created_at: toIsoTimestamp(row.created_at),
  date_range: row.date_range,
  id: row.id,
  name: row.name,
  q: row.q,
  sort_by: row.sort_by,
  tags: row.tags,
});

export class SavedSearchesService extends Context.Service<
  SavedSearchesService,
  {
    readonly save: (
      data: Schema.Schema.Type<typeof saveSearchInputSchema>,
    ) => Effect.Effect<
      SavedSearch,
      | AccountSuspendedError
      | ForbiddenError
      | UnauthorizedError
      | SessionFetchError
      | SqlError
      | SqlNoFirstResult
      | ValidationError,
      SessionService
    >;
    readonly list: () => Effect.Effect<
      readonly SavedSearch[],
      | AccountSuspendedError
      | ForbiddenError
      | UnauthorizedError
      | SessionFetchError
      | SqlError,
      SessionService
    >;
    readonly delete_: (input: {
      id: number;
    }) => Effect.Effect<
      { success: boolean },
      | AccountSuspendedError
      | ForbiddenError
      | UnauthorizedError
      | SessionFetchError
      | SqlError,
      SessionService
    >;
  }
>()("SavedSearchesService", {
  make: Effect.gen(function* () {
    const db = yield* KyselyDB;

    const requireAuth = Effect.fn("SavedSearchesService.requireAuth")(
      function* () {
        const sessions = yield* SessionService;
        const actor = yield* sessions.requireActor("You must be logged in");
        yield* authorizeOwnData({ ownerId: actor.id });
        return actor;
      },
    );

    const requireReadAuth = Effect.fn("SavedSearchesService.requireReadAuth")(
      function* () {
        const sessions = yield* SessionService;
        const actor = yield* sessions.requireReadActor("You must be logged in");
        yield* authorizeOwnData({ ownerId: actor.id });
        return actor;
      },
    );

    const save = Effect.fn("SavedSearchesService.save")(function* (
      data: Schema.Schema.Type<typeof saveSearchInputSchema>,
    ) {
      const user = yield* requireAuth();
      const existing = yield* db.executeTakeFirstOption(
        db
          .selectFrom("saved_searches")
          .select("id")
          .where("user_id", "=", user.id)
          .where("name", "=", data.name),
      );
      if (Option.isSome(existing)) {
        return yield* new ValidationError({
          message: "A saved search with this name already exists",
        });
      }

      const row = yield* db.executeTakeFirstOrError(
        db
          .insertInto("saved_searches")
          .values({
            date_range: data.dateRange,
            name: data.name,
            q: data.q,
            sort_by: data.sortBy,
            tags: [...data.tags],
            user_id: user.id,
          })
          .returningAll(),
      );

      return toSavedSearch(row);
    });

    const list = Effect.fn("SavedSearchesService.list")(function* () {
      const user = yield* requireReadAuth();
      const rows = yield* db.execute(
        db
          .selectFrom("saved_searches")
          .selectAll()
          .where("user_id", "=", user.id)
          .orderBy("created_at", "desc"),
      );

      return rows.map(toSavedSearch);
    });

    const delete_ = Effect.fn("SavedSearchesService.delete")(function* ({
      id,
    }: {
      id: number;
    }) {
      const user = yield* requireAuth();
      yield* db.execute(
        db
          .deleteFrom("saved_searches")
          .where("id", "=", id)
          .where("user_id", "=", user.id),
      );

      return { success: true };
    });

    return { delete_, list, save };
  }),
}) {}

export const SavedSearchesServiceLive = Layer.effect(
  SavedSearchesService,
  SavedSearchesService.make,
);

export const saveSearch = createServerFn({ method: "POST" })
  .validator(parseStrict(saveSearchInputSchema))
  .handler(
    createEndpointHandler({
      service: SavedSearchesService,
      operation: "save",
      access: "policy",
      layer: SavedSearchesServiceLive,
      base: baseLayerFactories.auth,
    }),
  );

export const fetchSavedSearches = createServerFn({
  strict: { output: false },
}).handler(
  createEndpointHandler({
    service: SavedSearchesService,
    operation: "list",
    access: "policy",
    layer: SavedSearchesServiceLive,
    base: baseLayerFactories.auth,
  }),
);

export const deleteSavedSearch = createServerFn({ method: "POST" })
  .validator(parseStrict(deleteSavedSearchInputSchema))
  .handler(
    createEndpointHandler({
      service: SavedSearchesService,
      operation: "delete_",
      access: "policy",
      layer: SavedSearchesServiceLive,
      base: baseLayerFactories.auth,
    }),
  );
