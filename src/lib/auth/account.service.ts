import { createServerFn } from "@tanstack/react-start";
import { verifyPassword } from "better-auth/crypto";
import { Context, DateTime, Effect, Layer, Schema } from "effect";

import { KyselyDB } from "../db/context";
import type { SqlError } from "../db/effect-kysely";
import { parseStrict } from "../effect/schema.utils";
import {
  AccountSuspendedError,
  ForbiddenError,
  LastAdminError,
  UnauthorizedError,
} from "../errors";
import { createEndpointHandler } from "../server-endpoint";
import { baseLayerFactories } from "../server-fn.handler";
import { anonymizeUserInTransaction } from "./account-governance";
import { authorizeOwnData } from "./policy";
import { SessionFetchError, SessionService } from "./session.effect";

export const deleteAccountInputSchema = Schema.Struct({
  password: Schema.optionalKey(Schema.String),
});

export class PasswordVerificationError extends Schema.TaggedError<PasswordVerificationError>()(
  "PasswordVerificationError",
  {
    cause: Schema.optionalKey(Schema.Unknown),
    message: Schema.String,
  },
) {}

export class AccountService extends Context.Service<
  AccountService,
  {
    readonly deleteAccount: (
      input: Schema.Schema.Type<typeof deleteAccountInputSchema>,
    ) => Effect.Effect<
      { deletedUserId: string },
      | AccountSuspendedError
      | ForbiddenError
      | LastAdminError
      | PasswordVerificationError
      | SessionFetchError
      | SqlError
      | UnauthorizedError,
      SessionService
    >;
    readonly getHasPassword: () => Effect.Effect<
      { hasPassword: boolean },
      UnauthorizedError | SessionFetchError | SqlError,
      SessionService
    >;
  }
>()("AccountService", {
  make: Effect.gen(function* () {
    const db = yield* KyselyDB;

    const findCredentialPasswordHash = (userId: string) =>
      db
        .executeTakeFirstOrUndefined(
          db
            .selectFrom("account")
            .select("password")
            .where("userId", "=", userId)
            .where("providerId", "=", "credential"),
        )
        .pipe(Effect.map((row) => row?.password ?? null));

    const getHasPassword = Effect.fn("AccountService.getHasPassword")(
      function* () {
        const sessions = yield* SessionService;
        const user = yield* sessions.requireUser("You must be logged in");
        yield* authorizeOwnData({ ownerId: user.id });
        const passwordHash = yield* findCredentialPasswordHash(user.id);
        return { hasPassword: Boolean(passwordHash) };
      },
    );

    const deleteAccount = Effect.fn("AccountService.deleteAccount")(function* (
      input: Schema.Schema.Type<typeof deleteAccountInputSchema>,
    ) {
      const sessions = yield* SessionService;
      const user = yield* sessions.requireActor("You must be logged in");
      const userId = yield* authorizeOwnData({ ownerId: user.id });

      const passwordHash = yield* findCredentialPasswordHash(userId);
      if (passwordHash) {
        const providedPassword = input.password?.trim() ?? "";
        if (!providedPassword) {
          return yield* new ForbiddenError({
            message: "Your password is required to delete your account",
          });
        }

        const isValidPassword = yield* Effect.tryPromise({
          try: () =>
            verifyPassword({
              hash: passwordHash,
              password: providedPassword,
            }),
          catch: (cause) =>
            new PasswordVerificationError({
              cause,
              message: "Failed to verify password",
            }),
        });

        if (!isValidPassword) {
          return yield* new ForbiddenError({
            message: "Incorrect password",
          });
        }
      }

      const anonymizedAt = yield* DateTime.nowAsDate;
      const placeholderEmail = `deleted-${userId}@deleted.local`;

      yield* db.transaction((trx) =>
        anonymizeUserInTransaction(trx, {
          anonymizedAt,
          placeholderEmail,
          userId,
        }),
      );

      return { deletedUserId: userId };
    });

    return { deleteAccount, getHasPassword };
  }),
}) {}

export const AccountServiceLive = Layer.effect(
  AccountService,
  AccountService.make,
);

export const getAccountSecurity = createServerFn().handler(
  createEndpointHandler({
    service: AccountService,
    operation: "getHasPassword",
    access: "policy",
    layer: AccountServiceLive,
    base: baseLayerFactories.auth,
  }),
);

// POST so the destructive endpoint is never reachable via a cross-site GET
// navigation (SameSite=Lax cookies ride along on top-level GETs).
export const deleteAccount = createServerFn({ method: "POST" })
  .validator(parseStrict(deleteAccountInputSchema))
  .handler(
    createEndpointHandler({
      service: AccountService,
      operation: "deleteAccount",
      access: "policy",
      layer: AccountServiceLive,
      base: baseLayerFactories.auth,
    }),
  );
