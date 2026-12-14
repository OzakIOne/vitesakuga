import { Schema } from "effect";
import { ServerFn } from "sigil/fn";

import { PERMISSION_CATALOG } from "../auth/capabilities";
import { AppServerError } from "./error";

export const PermissionSchema = Schema.Literals(PERMISSION_CATALOG);

export const UserCapabilitiesSchema = Schema.Struct({
  actorId: Schema.NullOr(Schema.String),
  hasMutationActor: Schema.Boolean,
  permissions: Schema.Array(PermissionSchema),
  suspended: Schema.Boolean,
  suspensionReason: Schema.NullOr(Schema.String),
});

export const AuthenticatedUserSchema = Schema.Struct({
  createdAt: Schema.DateFromString,
  email: Schema.String,
  emailVerified: Schema.Boolean,
  id: Schema.String,
  image: Schema.NullOr(Schema.String),
  name: Schema.String,
  role: Schema.String,
  suspendedAt: Schema.NullOr(Schema.DateFromString),
  suspendedReason: Schema.NullOr(Schema.String),
  twoFactorEnabled: Schema.Boolean,
  updatedAt: Schema.DateFromString,
  username: Schema.String,
});

export const UserSessionContextSchema = Schema.Struct({
  capabilities: UserCapabilitiesSchema,
  user: Schema.NullOr(AuthenticatedUserSchema),
});

export const AccountSecuritySchema = Schema.Struct({
  hasPassword: Schema.Boolean,
});

export const DeleteAccountResultSchema = Schema.Struct({
  deletedUserId: Schema.String,
});

export const getUserSessionContext = ServerFn.make("getUserSessionContext", {
  error: AppServerError,
  payload: {},
  success: UserSessionContextSchema,
});

export const getAccountSecurity = ServerFn.make("getAccountSecurity", {
  error: AppServerError,
  payload: {},
  success: AccountSecuritySchema,
});

export const deleteAccount = ServerFn.make("deleteAccount", {
  error: AppServerError,
  payload: {
    password: Schema.optionalKey(Schema.String),
  },
  success: DeleteAccountResultSchema,
});
