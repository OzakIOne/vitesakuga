import { DateTime, Effect, Option, Schema } from "effect";

import {
  ForbiddenError,
  ReauthenticationRequiredError,
  UnauthorizedError,
} from "../errors";
import { make } from "./access-policy";
import type { Permission } from "./capabilities";
import { RoleSchema, type Role } from "./roles";
import type { SessionFetchError } from "./session.effect";

/**
 * The signed-in account as authorization sees it: a validated role and the
 * creation time of the Better Auth session. `SessionService` decodes one.
 */
export const AuthorizedActorSchema = Schema.Struct({
  id: Schema.String,
  role: RoleSchema,
  signedInAt: Schema.Date,
});

export type AuthorizedActor = typeof AuthorizedActorSchema.Type;

/** Every failure a signed-in authorization check can produce. */
export type PolicyError =
  | ForbiddenError
  | ReauthenticationRequiredError
  | SessionFetchError
  | UnauthorizedError;

// ---------------------------------------------------------------------------
// Permissions
// ---------------------------------------------------------------------------

const NOVICE_PERMISSIONS: ReadonlyArray<Permission> = [
  "comments:delete-own",
  "comments:edit-own",
  "playlists:edit-own",
  "posts:create",
  "posts:delete-own",
  "posts:edit-own",
  "videos:replace-own",
];

const UPLOADER_PERMISSIONS: ReadonlyArray<Permission> = [
  ...NOVICE_PERMISSIONS,
  "posts:suggest-edit",
];

const MODERATOR_PERMISSIONS: ReadonlyArray<Permission> = [
  ...UPLOADER_PERMISSIONS,
  "comments:delete-any",
  "comments:edit-any",
  "edits:approve",
  "moderation:view",
  "posts:delete-any",
  "posts:edit-any",
  "promotions:review",
  "users:suspend",
  "videos:replace-any",
];

const ADMIN_PERMISSIONS: ReadonlyArray<Permission> = [
  ...MODERATOR_PERMISSIONS,
  "audit:view",
  "roles:assign",
  "storage:maintain",
  "users:suspend-staff",
];

/**
 * Permissions granted by each role. Each role lists its full set (no inherited
 * ranks), so changing one role never silently changes another. Authorization
 * code checks these permissions, never the role labels themselves.
 */
const PERMISSIONS_BY_ROLE = {
  admin: ADMIN_PERMISSIONS,
  moderator: MODERATOR_PERMISSIONS,
  novice: NOVICE_PERMISSIONS,
  uploader: UPLOADER_PERMISSIONS,
} as const satisfies Record<Role, ReadonlyArray<Permission>>;

export const permissionsForRole = (role: Role): ReadonlyArray<Permission> =>
  PERMISSIONS_BY_ROLE[role];

/** Pure permission lookup for the server-side authorization policy. */
export const roleHasPermission = (
  role: Role,
  permission: Permission,
): boolean => permissionsForRole(role).includes(permission);

// ---------------------------------------------------------------------------
// Enforcement
// ---------------------------------------------------------------------------

const ADMIN_SESSION_FRESHNESS_WINDOW_MS = 15 * 60 * 1_000;

/**
 * The application's authorization toolkit (`src/lib/auth/access-policy.ts`):
 * every policy below is named, traced as `Policy.<name>`, and runs as the
 * actor `SessionService.requireActor` returned.
 */
const Access = make({
  actor: AuthorizedActorSchema,
  denialMessage: "You do not have permission to perform this action.",
  key: "vitesakuga/Access",
});

/** The policy named `permission`: allows an actor whose role grants it. */
const permissionPolicy = (permission: Permission) =>
  Access.policy(permission, (actor) =>
    roleHasPermission(actor.role, permission),
  );

/**
 * Fails with `ForbiddenError` unless the actor's role grants `permission`.
 * The actor must come from `SessionService.requireActor`, so the role is
 * already validated and the caller is signed in.
 */
export const authorize = (input: {
  readonly actor: AuthorizedActor;
  readonly permission: Permission;
  readonly forbiddenMessage?: string | undefined;
}): Effect.Effect<void, ForbiddenError> => {
  const policy = permissionPolicy(input.permission);
  const forbiddenMessage = input.forbiddenMessage;
  const guarded =
    forbiddenMessage === undefined
      ? policy
      : policy.pipe(
          Access.denyAs(
            () => new ForbiddenError({ message: forbiddenMessage }),
          ),
        );
  return guarded.pipe(Access.provide(input.actor));
};

/**
 * The policy `name`: allows the actor when `allows` holds for it. For a rule
 * that combines permissions with facts about one resource, such as "the post
 * owner or a holder of `edits:approve`".
 */
export const authorizeRule = (input: {
  readonly actor: AuthorizedActor;
  readonly name: string;
  readonly allows: (actor: AuthorizedActor) => boolean;
  readonly forbiddenMessage: string;
}): Effect.Effect<void, ForbiddenError> =>
  Access.policy(input.name, input.allows).pipe(
    Access.denyAs(
      () => new ForbiddenError({ message: input.forbiddenMessage }),
    ),
    Access.provide(input.actor),
  );

/**
 * The policy `own-data`: declares that the operation only reads or writes
 * rows owned by `ownerId`, the signed-in caller. Returns `ownerId` so the
 * operation scopes its queries with the id it declared.
 */
export const authorizeOwnData = (input: {
  readonly ownerId: string;
}): Effect.Effect<string> =>
  Access.named("own-data", Effect.succeed(input.ownerId));

/** The policy `recent-sign-in`: allows an actor signed in within the last 15 minutes. */
const recentSignInPolicy = Access.policyEffect("recent-sign-in", (actor) =>
  Effect.map(DateTime.now, (now) => {
    const ageMillis =
      DateTime.toDate(now).getTime() - actor.signedInAt.getTime();
    return (
      Number.isFinite(ageMillis) &&
      ageMillis >= 0 &&
      ageMillis <= ADMIN_SESSION_FRESHNESS_WINDOW_MS
    );
  }),
);

/** Fails with `ReauthenticationRequiredError` unless the actor signed in recently. */
export const requireRecentSignIn = (input: {
  readonly actor: AuthorizedActor;
}): Effect.Effect<void, ReauthenticationRequiredError> =>
  recentSignInPolicy.pipe(
    Access.denyAs(
      () =>
        new ReauthenticationRequiredError({
          message:
            "Your sign-in is too old for this admin action. Please sign in again.",
        }),
    ),
    Access.provide(input.actor),
  );

/**
 * Loads-and-guards a resource the actor may change. Fails with `notFound`
 * when the row is absent. The `own` policy allows the row's owner when the
 * `own` permission holds; otherwise the `any` policy, when given, allows
 * anyone holding the `any` permission. A denial fails with `forbidden`.
 * Returns the row.
 */
export const authorizeOwned = <A, ENotFound, EForbidden>(input: {
  readonly actor: AuthorizedActor;
  readonly resource: Option.Option<A>;
  readonly selectOwnerId: (row: NoInfer<A>) => string;
  readonly own: Permission;
  readonly any?: Permission | undefined;
  readonly notFound: ENotFound;
  readonly forbidden: EForbidden;
}): Effect.Effect<A, ENotFound | EForbidden> =>
  Option.match(input.resource, {
    onNone: () => Effect.fail(input.notFound),
    onSome: (row) => {
      const ownerId = input.selectOwnerId(row);
      const ownPolicy = Access.policy(
        input.own,
        (actor) =>
          actor.id === ownerId && roleHasPermission(actor.role, input.own),
      );
      const guard =
        input.any === undefined
          ? ownPolicy
          : Access.any(ownPolicy, permissionPolicy(input.any));
      return guard.pipe(
        Access.denyAs(() => input.forbidden),
        Effect.as(row),
        Access.provide(input.actor),
      );
    },
  });
