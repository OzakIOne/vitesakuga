import { DateTime, Effect, Option } from "effect";
import { map, some } from "effect/Array";

import {
  requireTransaction,
  type EffectKysely,
  type SqlError,
  type Transaction,
} from "../db/effect-kysely";
import type { DB } from "../db/kysely";
import { DELETED_USER_NAME } from "../db/schema";
import { LastAdminError, UserNotFoundError } from "../errors";
import type { Role } from "./roles";

const lockActiveAdminIds = Effect.fn("lockActiveAdminIds")(function* (
  executor: EffectKysely<DB>,
) {
  const rows = yield* executor.execute(
    executor
      .selectFrom("user")
      .select("id")
      .where("role", "=", "admin")
      .where("deletedAt", "is", null)
      .where("suspendedAt", "is", null)
      .forUpdate(),
  );
  return map(rows, (row) => row.id);
}, requireTransaction);

const ensureAdminRemains = Effect.fn("ensureAdminRemains")(function* (input: {
  readonly activeAdminIds: ReadonlyArray<string>;
  readonly departingUserId: string;
  readonly message: string;
}) {
  const departsAdmin = input.activeAdminIds.includes(input.departingUserId);
  const otherAdminRemains = some(
    input.activeAdminIds,
    (adminId) => adminId !== input.departingUserId,
  );
  if (!departsAdmin || otherAdminRemains) {
    return;
  }
  return yield* new LastAdminError({ message: input.message });
});

const lockTargetUser = Effect.fn("lockTargetUser")(function* (
  trx: EffectKysely<DB>,
  userId: string,
) {
  const target = yield* trx.executeTakeFirstOption(
    trx
      .selectFrom("user")
      .select(["id", "role", "suspendedAt", "suspendedReason"])
      .where("id", "=", userId)
      .forUpdate(),
  );
  if (Option.isNone(target)) {
    return yield* new UserNotFoundError({
      message: `User ${userId} not found`,
      userId,
    });
  }
  return target.value;
}, requireTransaction);

export const changeUserRoleInTransaction = Effect.fn(
  "accountGovernance.changeUserRoleInTransaction",
)(function* (
  trx: EffectKysely<DB>,
  input: {
    readonly actorUserId: string;
    readonly expectedCurrentRole?: Role;
    readonly lastAdminMessage?: string;
    readonly reason: string | null;
    readonly targetRole: Role;
    readonly targetUserId: string;
  },
) {
  const activeAdminIds = yield* lockActiveAdminIds(trx);
  const target = yield* trx.executeTakeFirstOption(
    trx
      .selectFrom("user")
      .select(["id", "role"])
      .where("id", "=", input.targetUserId),
  );
  if (Option.isNone(target) || target.value.role === input.targetRole) {
    return Option.none<string>();
  }

  if (input.targetRole !== "admin") {
    yield* ensureAdminRemains({
      activeAdminIds,
      departingUserId: input.targetUserId,
      message:
        input.lastAdminMessage ??
        "At least one active admin must remain. Promote another admin first.",
    });
  }

  yield* trx.execute(
    trx
      .updateTable("user")
      .set({ role: input.targetRole })
      .where("id", "=", input.targetUserId)
      .$if(input.expectedCurrentRole !== undefined, (query) =>
        // SAFETY: Kysely's $if callback does not preserve the preceding undefined guard in its generic query type.
        query.where("role", "=", input.expectedCurrentRole as Role),
      ),
  );
  yield* trx.execute(
    trx.insertInto("account_moderation_events").values({
      actorUserId: input.actorUserId,
      kind: "role-changed",
      newRole: input.targetRole,
      previousRole: target.value.role,
      reason: input.reason,
      targetUserId: input.targetUserId,
    }),
  );
  return Option.some(target.value.role);
});

export const suspendUserInTransaction = <E, R>(
  trx: EffectKysely<DB>,
  input: {
    readonly actorUserId: string;
    readonly authorizeTarget: (targetRole: Role) => Effect.Effect<void, E, R>;
    readonly now: DateTime.Utc;
    readonly reason: string;
    readonly targetUserId: string;
  },
): Effect.Effect<
  boolean,
  E | LastAdminError | SqlError | UserNotFoundError,
  R | Transaction
> =>
  Effect.gen(function* () {
    const activeAdminIds = yield* lockActiveAdminIds(trx);
    const target = yield* lockTargetUser(trx, input.targetUserId);
    yield* input.authorizeTarget(target.role);
    if (target.suspendedAt !== null) {
      return false;
    }
    yield* ensureAdminRemains({
      activeAdminIds,
      departingUserId: input.targetUserId,
      message:
        "At least one active admin must remain. Suspend another admin first.",
    });
    yield* trx.execute(
      trx
        .updateTable("user")
        .set({
          suspendedAt: DateTime.toDate(input.now),
          suspendedReason: input.reason,
        })
        .where("id", "=", input.targetUserId),
    );
    yield* trx.execute(
      trx.insertInto("account_moderation_events").values({
        actorUserId: input.actorUserId,
        kind: "suspended",
        newRole: null,
        previousRole: null,
        reason: input.reason,
        targetUserId: input.targetUserId,
      }),
    );
    return true;
  });

export const unsuspendUserInTransaction = <E, R>(
  trx: EffectKysely<DB>,
  input: {
    readonly actorUserId: string;
    readonly authorizeTarget: (targetRole: Role) => Effect.Effect<void, E, R>;
    readonly targetUserId: string;
  },
): Effect.Effect<boolean, E | SqlError | UserNotFoundError, R | Transaction> =>
  Effect.gen(function* () {
    const target = yield* lockTargetUser(trx, input.targetUserId);
    yield* input.authorizeTarget(target.role);
    if (target.suspendedAt === null) {
      return false;
    }
    yield* trx.execute(
      trx
        .updateTable("user")
        .set({ suspendedAt: null, suspendedReason: null })
        .where("id", "=", input.targetUserId),
    );
    yield* trx.execute(
      trx.insertInto("account_moderation_events").values({
        actorUserId: input.actorUserId,
        kind: "unsuspended",
        newRole: null,
        previousRole: null,
        reason: target.suspendedReason,
        targetUserId: input.targetUserId,
      }),
    );
    return true;
  });

export const anonymizeUserInTransaction = Effect.fn(
  "accountGovernance.anonymizeUserInTransaction",
)(function* (
  trx: EffectKysely<DB>,
  input: {
    readonly anonymizedAt: Date;
    readonly placeholderEmail: string;
    readonly userId: string;
  },
) {
  const activeAdminIds = yield* lockActiveAdminIds(trx);
  yield* ensureAdminRemains({
    activeAdminIds,
    departingUserId: input.userId,
    message:
      "You are the last active admin. Promote another admin before deleting your account.",
  });

  yield* trx.execute(
    trx
      .updateTable("user")
      .set({
        deletedAt: input.anonymizedAt,
        email: input.placeholderEmail,
        emailVerified: false,
        image: null,
        name: DELETED_USER_NAME,
        twoFactorEnabled: false,
        updatedAt: input.anonymizedAt,
      })
      .where("id", "=", input.userId),
  );

  yield* trx.execute(
    trx.deleteFrom("session").where("userId", "=", input.userId),
  );
  yield* trx.execute(
    trx.deleteFrom("account").where("userId", "=", input.userId),
  );
  yield* trx.execute(
    trx.deleteFrom("passkey").where("userId", "=", input.userId),
  );
  yield* trx.execute(
    trx.deleteFrom("twoFactor").where("userId", "=", input.userId),
  );

  yield* trx.execute(
    trx
      .deleteFrom("playlist_posts")
      .where(
        "playlist_id",
        "in",
        trx
          .selectFrom("playlists")
          .select("id")
          .where("user_id", "=", input.userId),
      ),
  );
  yield* trx.execute(
    trx.deleteFrom("playlists").where("user_id", "=", input.userId),
  );
});
