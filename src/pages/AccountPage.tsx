/** @jsxImportSource @sigil/jsx */
import { getAuthenticatorName } from "@better-auth/passkey";
import { passwordStrength } from "check-password-strength";
import { Effect, Schema } from "effect";
import QRCode from "qrcode";
import { useMachine, valueMachine } from "sigil/machine";
import { For, Show } from "sigil/render";
import { Link, type Route, Router } from "sigil/router";
import { watch } from "sigil/signal";
import {
  accountPlaylistsRoute,
  type accountRoute,
  indexRoute,
} from "src/app/route-defs";
import { ToasterService } from "src/app/toaster";
import { deleteAccount } from "src/lib/api/auth";
import authClient from "src/lib/auth/client";
import {
  assessPassword,
  MIN_PASSWORD_LENGTH,
  PASSWORD_STRENGTH_OPTIONS,
} from "src/lib/auth/password-policy";
import { USERNAME_PATTERN } from "src/lib/mentions/mentions";
import { css } from "src/styles/css";
import { Button, IconButton } from "src/ui/button";
import { Alert, Badge, EmptyState } from "src/ui/feedback";
import { Field, Input } from "src/ui/field";
import {
  IconCopy,
  IconFingerprint,
  IconKeyRound,
  IconPencil,
  IconShieldCheck,
  IconTrash2,
} from "src/ui/icons";
import { DialogModal } from "src/ui/overlay";
import { formatDateUtc } from "src/utils/date-format";

const pageClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: 8,
  marginInline: "auto",
  maxWidth: "3xl",
  paddingBlock: 8,
  paddingInline: 4,
  width: "full",
});

const headerCardClass = css.class({
  alignItems: "center",
  backgroundColor: "$white",
  borderColor: "$tone-200",
  borderRadius: "xl",
  borderStyle: "solid",
  borderWidth: "1px",
  display: "flex",
  flexWrap: "wrap",
  gap: 4,
  justifyContent: "space-between",
  padding: 6,
  _dark: {
    backgroundColor: "$tone-900",
    borderColor: "$tone-800",
  },
});

const identityClass = css.class({
  alignItems: "center",
  display: "flex",
  gap: 4,
});

const avatarClass = css.class({
  backgroundColor: "$tone-200",
  borderRadius: "full",
  height: 14,
  objectFit: "cover",
  width: 14,
  _dark: {
    backgroundColor: "$tone-800",
  },
});

const avatarFallbackClass = css.class({
  alignItems: "center",
  backgroundColor: "$accent-100",
  borderRadius: "full",
  color: "$accent-700",
  display: "inline-flex",
  fontSize: "lg",
  fontWeight: "bold",
  height: 14,
  justifyContent: "center",
  width: 14,
  _dark: {
    backgroundColor: "$accent-900",
    color: "$accent-200",
  },
});

const identityMetaClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: 1,
});

const pageTitleClass = css.class({
  color: "$tone-900",
  fontSize: "2xl",
  fontWeight: "bold",
  lineHeight: "tight",
  _dark: {
    color: "$tone-50",
  },
});

const mutedTextClass = css.class({
  color: "$tone-600",
  fontSize: "sm",
  _dark: {
    color: "$tone-400",
  },
});

const sectionCardClass = css.class({
  backgroundColor: "$white",
  borderColor: "$tone-200",
  borderRadius: "xl",
  borderStyle: "solid",
  borderWidth: "1px",
  display: "flex",
  flexDirection: "column",
  gap: 5,
  padding: 6,
  _dark: {
    backgroundColor: "$tone-900",
    borderColor: "$tone-800",
  },
});

const sectionHeaderClass = css.class({
  alignItems: "center",
  display: "flex",
  flexWrap: "wrap",
  gap: 3,
  justifyContent: "space-between",
});

const sectionTitleGroupClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: 1,
});

const sectionTitleClass = css.class({
  alignItems: "center",
  color: "$tone-900",
  display: "inline-flex",
  fontSize: "lg",
  fontWeight: "semibold",
  gap: 2,
  _dark: {
    color: "$tone-50",
  },
});

const formClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: 4,
});

const actionsRowClass = css.class({
  display: "flex",
  flexWrap: "wrap",
  gap: 2,
  justifyContent: "flex-end",
});

const passkeyListClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: 3,
});

const passkeyRowClass = css.class({
  alignItems: "center",
  borderColor: "$tone-200",
  borderRadius: "lg",
  borderStyle: "solid",
  borderWidth: "1px",
  display: "flex",
  flexWrap: "wrap",
  gap: 3,
  justifyContent: "space-between",
  padding: 4,
  _dark: {
    borderColor: "$tone-700",
  },
});

const passkeyInfoClass = css.class({
  alignItems: "center",
  display: "flex",
  gap: 3,
});

const passkeyNameClass = css.class({
  color: "$tone-900",
  fontSize: "sm",
  fontWeight: "semibold",
  _dark: {
    color: "$tone-50",
  },
});

const passkeyMetaClass = css.class({
  color: "$tone-500",
  fontSize: "xs",
  _dark: {
    color: "$tone-400",
  },
});

const passkeyActionsClass = css.class({
  display: "flex",
  gap: 2,
});

const qrPanelClass = css.class({
  alignItems: "center",
  display: "flex",
  flexDirection: "column",
  gap: 4,
});

const qrFrameClass = css.class({
  backgroundColor: "$white",
  borderColor: "$tone-200",
  borderRadius: "lg",
  borderStyle: "solid",
  borderWidth: "1px",
  padding: 3,
});

const secretBoxClass = css.class({
  alignItems: "center",
  borderColor: "$tone-200",
  borderRadius: "lg",
  borderStyle: "solid",
  borderWidth: "1px",
  display: "flex",
  gap: 3,
  justifyContent: "space-between",
  padding: 3,
  width: "full",
  _dark: {
    borderColor: "$tone-700",
  },
});

const secretCodeClass = css.class({
  color: "$tone-900",
  fontFamily: "mono",
  fontSize: "xs",
  wordBreak: "break-all",
  _dark: {
    color: "$tone-100",
  },
});

const backupGridClass = css.class({
  display: "grid",
  gap: 2,
  gridTemplateColumns: "2",
});

const backupCodeClass = css.class({
  backgroundColor: "$tone-50",
  borderColor: "$tone-200",
  borderRadius: "md",
  borderStyle: "solid",
  borderWidth: "1px",
  color: "$tone-900",
  fontFamily: "mono",
  fontSize: "sm",
  paddingBlock: 2,
  paddingInline: 3,
  textAlign: "center",
  _dark: {
    backgroundColor: "$tone-800",
    borderColor: "$tone-700",
    color: "$tone-100",
  },
});

const dangerCardClass = css.class({
  backgroundColor: "$danger-50",
  borderColor: "$danger-200",
  borderRadius: "xl",
  borderStyle: "solid",
  borderWidth: "1px",
  display: "flex",
  flexDirection: "column",
  gap: 4,
  padding: 6,
  _dark: {
    backgroundColor: "$danger-950/30",
    borderColor: "$danger-900",
  },
});

const dangerTitleClass = css.class({
  color: "$danger-700",
  fontSize: "lg",
  fontWeight: "semibold",
  _dark: {
    color: "$danger-300",
  },
});

const dangerRowClass = css.class({
  alignItems: "flex-start",
  display: "flex",
  flexDirection: "column",
  gap: 4,
  justifyContent: "space-between",
  sm: {
    alignItems: "center",
    flexDirection: "row",
  },
});

const playlistsLinkClass = css.class({
  color: "$accent-600",
  fontSize: "sm",
  fontWeight: "medium",
  textDecoration: "none",
  _dark: {
    color: "$accent-400",
  },
  _hover: {
    textDecoration: "underline",
  },
});

const strengthLabelClass = css.class({
  color: "$tone-600",
  fontSize: "xs",
  _dark: {
    color: "$tone-400",
  },
});

const DELETE_CONFIRMATION_PHRASE = "DELETE";
const URL_PATTERN = /^https?:\/\/\S+$/;

const PasskeyItemSchema = Schema.Struct({
  aaguid: Schema.NullOr(Schema.String),
  createdAt: Schema.NullOr(Schema.String),
  id: Schema.String,
  name: Schema.NullOr(Schema.String),
});

type PasskeyItem = typeof PasskeyItemSchema.Type;

const ProfileFormSchema = Schema.Struct({
  image: Schema.String,
  name: Schema.String,
  username: Schema.String,
});

const PasswordFormSchema = Schema.Struct({
  confirmPassword: Schema.String,
  currentPassword: Schema.String,
  newPassword: Schema.String,
});

const PasskeysUiSchema = Schema.Struct({
  deleteTarget: Schema.NullOr(PasskeyItemSchema),
  items: Schema.Array(PasskeyItemSchema),
  loaded: Schema.Boolean,
  newPasskeyName: Schema.String,
  renameTarget: Schema.NullOr(PasskeyItemSchema),
  renameValue: Schema.String,
});

const TwoFactorUiSchema = Schema.Struct({
  backupCodes: Schema.Array(Schema.String),
  disableModalOpen: Schema.Boolean,
  disablePassword: Schema.String,
  enableModalOpen: Schema.Boolean,
  enablePassword: Schema.String,
  qrSvg: Schema.String,
  regenModalOpen: Schema.Boolean,
  regenPassword: Schema.String,
  step: Schema.Literals(["password", "qr", "backup-codes"]),
  totpUri: Schema.String,
  verifyCode: Schema.String,
});

const DeleteAccountUiSchema = Schema.Struct({
  confirmation: Schema.String,
  open: Schema.Boolean,
});

const totpSecret = (totpUri: string): string => {
  try {
    return new URL(totpUri).searchParams.get("secret") ?? totpUri;
  } catch {
    return totpUri;
  }
};

const passkeyDisplayName = (item: PasskeyItem): string =>
  item.name ||
  (item.aaguid !== null ? getAuthenticatorName(item.aaguid) : undefined) ||
  "Passkey";

const profileMachine = valueMachine({
  events: {
    SetImage: { image: Schema.String },
    SetName: { name: Schema.String },
    SetUsername: { username: Schema.String },
  },
  initial: (input: {
    readonly image: string;
    readonly name: string;
    readonly username: string;
  }) => input,
  name: "account-profile",
  on: {
    SetImage: (state, { image }) => ({ ...state, image }),
    SetName: (state, { name }) => ({ ...state, name }),
    SetUsername: (state, { username }) => ({ ...state, username }),
  },
  schema: ProfileFormSchema,
  task: {
    error: Schema.String,
    run: ({ value }) =>
      Effect.gen(function* () {
        const router = yield* Router;
        const toaster = yield* ToasterService;
        const name = value.name.trim();
        const username = value.username.trim();
        const image = value.image.trim();
        if (name.length === 0) {
          return yield* Effect.fail("Display name is required.");
        }
        if (!USERNAME_PATTERN.test(username)) {
          return yield* Effect.fail(
            "Username must be 3–30 lowercase letters, digits, or underscores.",
          );
        }
        if (image.length > 0 && !URL_PATTERN.test(image)) {
          return yield* Effect.fail(
            "Avatar URL must start with http:// or https://.",
          );
        }
        const response = yield* Effect.tryPromise({
          catch: (cause) =>
            cause instanceof Error
              ? cause.message
              : "Failed to update profile.",
          try: () => authClient.updateUser({ image, name, username }),
        });
        if (response.error) {
          return yield* Effect.fail(
            response.error.message || "Failed to update profile.",
          );
        }
        toaster.push({
          description: "Your profile has been updated.",
          kind: "success",
          title: "Profile updated",
        });
        yield* router.invalidate;
      }),
    success: Schema.Void,
  },
});

const changePasswordMachine = valueMachine({
  events: {
    Clear: {},
    SetConfirmPassword: { confirmPassword: Schema.String },
    SetCurrentPassword: { currentPassword: Schema.String },
    SetNewPassword: { newPassword: Schema.String },
  },
  initial: {
    confirmPassword: "",
    currentPassword: "",
    newPassword: "",
  },
  name: "account-change-password",
  on: {
    Clear: () => ({
      confirmPassword: "",
      currentPassword: "",
      newPassword: "",
    }),
    SetConfirmPassword: (state, { confirmPassword }) => ({
      ...state,
      confirmPassword,
    }),
    SetCurrentPassword: (state, { currentPassword }) => ({
      ...state,
      currentPassword,
    }),
    SetNewPassword: (state, { newPassword }) => ({ ...state, newPassword }),
  },
  schema: PasswordFormSchema,
  task: {
    error: Schema.String,
    run: ({ value }) =>
      Effect.gen(function* () {
        const toaster = yield* ToasterService;
        if (value.currentPassword.length === 0) {
          return yield* Effect.fail("Enter your current password.");
        }
        const assessment = assessPassword(value.newPassword);
        if (!assessment.ok) {
          return yield* Effect.fail(assessment.reason);
        }
        if (value.newPassword !== value.confirmPassword) {
          return yield* Effect.fail("New passwords do not match.");
        }
        const response = yield* Effect.tryPromise({
          catch: (cause) =>
            cause instanceof Error
              ? cause.message
              : "Failed to change password.",
          try: () =>
            authClient.changePassword({
              currentPassword: value.currentPassword,
              newPassword: value.newPassword,
              revokeOtherSessions: true,
            }),
        });
        if (response.error) {
          return yield* Effect.fail(
            response.error.message || "Failed to change password.",
          );
        }
        toaster.push({
          description: "Your password has been changed.",
          kind: "success",
          title: "Password updated",
        });
      }),
    success: Schema.Void,
  },
});

const initialPasskeysUi: typeof PasskeysUiSchema.Type = {
  deleteTarget: null,
  items: [],
  loaded: false,
  newPasskeyName: "",
  renameTarget: null,
  renameValue: "",
};

const passkeysStateMachine = valueMachine({
  events: {
    CloseDelete: {},
    CloseRename: {},
    OpenDelete: { target: PasskeyItemSchema },
    OpenRename: { target: PasskeyItemSchema },
    SetItems: { items: Schema.Array(PasskeyItemSchema) },
    SetNewPasskeyName: { name: Schema.String },
    SetRenameValue: { name: Schema.String },
  },
  initial: initialPasskeysUi,
  name: "account-passkeys-state",
  on: {
    CloseDelete: (state) => ({ ...state, deleteTarget: null }),
    CloseRename: (state) => ({ ...state, renameTarget: null, renameValue: "" }),
    OpenDelete: (state, { target }) => ({ ...state, deleteTarget: target }),
    OpenRename: (state, { target }) => ({
      ...state,
      renameTarget: target,
      renameValue: target.name ?? "",
    }),
    SetItems: (state, { items }) => ({ ...state, items, loaded: true }),
    SetNewPasskeyName: (state, { name }) => ({
      ...state,
      newPasskeyName: name,
    }),
    SetRenameValue: (state, { name }) => ({ ...state, renameValue: name }),
  },
  schema: PasskeysUiSchema,
});

const fetchPasskeysEffect = () =>
  Effect.gen(function* () {
    const response = yield* Effect.tryPromise({
      catch: (cause) =>
        cause instanceof Error ? cause.message : "Failed to load passkeys.",
      try: () => authClient.passkey.listUserPasskeys(),
    });
    if (response.error) {
      return yield* Effect.fail(
        response.error.message || "Failed to load passkeys.",
      );
    }
    const items: ReadonlyArray<PasskeyItem> = (response.data ?? []).map(
      (item) => ({
        aaguid: item.aaguid ?? null,
        createdAt:
          item.createdAt instanceof Date
            ? item.createdAt.toISOString()
            : item.createdAt !== undefined && item.createdAt !== null
              ? String(item.createdAt)
              : null,
        id: item.id,
        name: item.name ?? null,
      }),
    );
    return items;
  });

const initialTwoFactorUi: typeof TwoFactorUiSchema.Type = {
  backupCodes: [],
  disableModalOpen: false,
  disablePassword: "",
  enableModalOpen: false,
  enablePassword: "",
  qrSvg: "",
  regenModalOpen: false,
  regenPassword: "",
  step: "password",
  totpUri: "",
  verifyCode: "",
};

const twoFactorUiMachine = valueMachine({
  events: {
    CloseDisable: {},
    CloseEnable: {},
    CloseRegen: {},
    OpenDisable: {},
    OpenEnable: {},
    OpenRegen: {},
    SetDisablePassword: { password: Schema.String },
    SetEnablePassword: { password: Schema.String },
    SetRegenPassword: { password: Schema.String },
    SetVerifyCode: { code: Schema.String },
    ShowBackupCodes: { codes: Schema.Array(Schema.String) },
    ShowQrStep: {
      backupCodes: Schema.Array(Schema.String),
      qrSvg: Schema.String,
      totpUri: Schema.String,
    },
  },
  initial: initialTwoFactorUi,
  name: "account-two-factor-ui",
  on: {
    CloseDisable: (state) => ({
      ...state,
      disableModalOpen: false,
      disablePassword: "",
    }),
    CloseEnable: (state) => ({
      ...state,
      enableModalOpen: false,
      enablePassword: "",
      qrSvg: "",
      step: "password" as const,
      totpUri: "",
      verifyCode: "",
    }),
    CloseRegen: (state) => ({
      ...state,
      regenModalOpen: false,
      regenPassword: "",
    }),
    OpenDisable: (state) => ({
      ...state,
      disableModalOpen: true,
      disablePassword: "",
    }),
    OpenEnable: (state) => ({
      ...state,
      backupCodes: [],
      enableModalOpen: true,
      enablePassword: "",
      qrSvg: "",
      step: "password" as const,
      totpUri: "",
      verifyCode: "",
    }),
    OpenRegen: (state) => ({
      ...state,
      regenModalOpen: true,
      regenPassword: "",
    }),
    SetDisablePassword: (state, { password }) => ({
      ...state,
      disablePassword: password,
    }),
    SetEnablePassword: (state, { password }) => ({
      ...state,
      enablePassword: password,
    }),
    SetRegenPassword: (state, { password }) => ({
      ...state,
      regenPassword: password,
    }),
    SetVerifyCode: (state, { code }) => ({ ...state, verifyCode: code }),
    ShowBackupCodes: (state, { codes }) => ({
      ...state,
      backupCodes: codes,
      step: "backup-codes" as const,
    }),
    ShowQrStep: (state, { backupCodes, qrSvg, totpUri }) => ({
      ...state,
      backupCodes,
      qrSvg,
      step: "qr" as const,
      totpUri,
      verifyCode: "",
    }),
  },
  schema: TwoFactorUiSchema,
});

const deleteAccountMachine = valueMachine({
  events: {
    Close: {},
    Open: {},
    SetConfirmation: { confirmation: Schema.String },
  },
  initial: {
    confirmation: "",
    open: false,
  },
  name: "account-delete",
  on: {
    Close: () => ({ confirmation: "", open: false }),
    Open: () => ({ confirmation: "", open: true }),
    SetConfirmation: (state, { confirmation }) => ({ ...state, confirmation }),
  },
  schema: DeleteAccountUiSchema,
  task: {
    error: Schema.String,
    input: Schema.Struct({ hasPassword: Schema.Boolean }),
    run: ({ input, value }) =>
      Effect.gen(function* () {
        const router = yield* Router;
        const toaster = yield* ToasterService;
        const trimmed = value.confirmation.trim();
        if (input.hasPassword) {
          if (trimmed.length === 0) {
            return yield* Effect.fail("Enter your password to confirm.");
          }
        } else if (trimmed !== DELETE_CONFIRMATION_PHRASE) {
          return yield* Effect.fail(
            `Type ${DELETE_CONFIRMATION_PHRASE} to confirm account deletion.`,
          );
        }
        yield* deleteAccount(
          input.hasPassword ? { password: value.confirmation } : {},
        ).pipe(
          Effect.mapError((error) =>
            error._tag === "AppServerError"
              ? error.message
              : "Failed to delete account.",
          ),
        );
        yield* Effect.tryPromise({
          catch: () => "Failed to sign out.",
          try: () => authClient.signOut(),
        }).pipe(Effect.ignore);
        toaster.push({
          description: "Your account has been permanently deleted.",
          kind: "success",
          title: "Account deleted",
        });
        yield* router.invalidate;
        yield* router.navigate(indexRoute, { replace: true });
      }),
    success: Schema.Void,
  },
});

export default function AccountPage(
  match: Route.MatchHandle<typeof accountRoute>,
) {
  return Effect.gen(function* () {
    const toaster = yield* ToasterService;
    const initialUser = match.context().user;
    const user = () => match.context().user;
    const hasPassword = () => match.data().hasPassword;

    const profile = yield* useMachine(profileMachine, {
      input: {
        image: initialUser.image ?? "",
        name: initialUser.name,
        username: initialUser.username,
      },
    });
    const passwordForm = yield* useMachine(changePasswordMachine);
    const passkeysUi = yield* useMachine(passkeysStateMachine);
    const twoFactorUi = yield* useMachine(twoFactorUiMachine);
    const deleteModal = yield* useMachine(deleteAccountMachine);

    const loadPasskeysTask = yield* useMachine(
      valueMachine({
        name: "account-load-passkeys",
        task: {
          error: Schema.String,
          run: () =>
            Effect.gen(function* () {
              const items = yield* fetchPasskeysEffect();
              passkeysUi.send.SetItems({ items });
            }),
          success: Schema.Void,
        },
      }),
    );

    const addPasskeyTask = yield* useMachine(
      valueMachine({
        name: "account-add-passkey",
        task: {
          error: Schema.String,
          run: () =>
            Effect.gen(function* () {
              const name = passkeysUi.value().newPasskeyName.trim();
              const response = yield* Effect.tryPromise({
                catch: (cause) =>
                  cause instanceof Error
                    ? cause.message
                    : "Failed to add passkey.",
                try: () =>
                  authClient.passkey.addPasskey(
                    name.length > 0 ? { name } : {},
                  ),
              });
              if (response.error) {
                return yield* Effect.fail(
                  response.error.message || "Failed to add passkey.",
                );
              }
              passkeysUi.send.SetNewPasskeyName({ name: "" });
              const items = yield* fetchPasskeysEffect();
              passkeysUi.send.SetItems({ items });
              toaster.push({ kind: "success", title: "Passkey added" });
            }),
          success: Schema.Void,
        },
      }),
    );

    const renamePasskeyTask = yield* useMachine(
      valueMachine({
        name: "account-rename-passkey",
        task: {
          error: Schema.String,
          run: () =>
            Effect.gen(function* () {
              const target = passkeysUi.value().renameTarget;
              const name = passkeysUi.value().renameValue.trim();
              if (target === null || name.length === 0) {
                return yield* Effect.fail("Enter a passkey name.");
              }
              const response = yield* Effect.tryPromise({
                catch: (cause) =>
                  cause instanceof Error
                    ? cause.message
                    : "Failed to rename passkey.",
                try: () =>
                  authClient.passkey.updatePasskey({ id: target.id, name }),
              });
              if (response.error) {
                return yield* Effect.fail(
                  response.error.message || "Failed to rename passkey.",
                );
              }
              passkeysUi.send.CloseRename();
              const items = yield* fetchPasskeysEffect();
              passkeysUi.send.SetItems({ items });
              toaster.push({ kind: "success", title: "Passkey renamed" });
            }),
          success: Schema.Void,
        },
      }),
    );

    const deletePasskeyTask = yield* useMachine(
      valueMachine({
        name: "account-delete-passkey",
        task: {
          error: Schema.String,
          run: () =>
            Effect.gen(function* () {
              const target = passkeysUi.value().deleteTarget;
              if (target === null) {
                return;
              }
              const response = yield* Effect.tryPromise({
                catch: (cause) =>
                  cause instanceof Error
                    ? cause.message
                    : "Failed to delete passkey.",
                try: () => authClient.passkey.deletePasskey({ id: target.id }),
              });
              if (response.error) {
                return yield* Effect.fail(
                  response.error.message || "Failed to delete passkey.",
                );
              }
              passkeysUi.send.CloseDelete();
              const items = yield* fetchPasskeysEffect();
              passkeysUi.send.SetItems({ items });
              toaster.push({ kind: "success", title: "Passkey deleted" });
            }),
          success: Schema.Void,
        },
      }),
    );

    const enableTwoFactorTask = yield* useMachine(
      valueMachine({
        name: "account-2fa-enable",
        task: {
          error: Schema.String,
          run: () =>
            Effect.gen(function* () {
              const password = twoFactorUi.value().enablePassword;
              if (hasPassword() && password.length === 0) {
                return yield* Effect.fail("Enter your password to continue.");
              }
              const response = yield* Effect.tryPromise({
                catch: (cause) =>
                  cause instanceof Error
                    ? cause.message
                    : "Failed to start two-factor setup.",
                try: () =>
                  authClient.twoFactor.enable({
                    method: "totp",
                    password: hasPassword() ? password : "",
                  }),
              });
              if (
                response.error ||
                !response.data ||
                !("totpURI" in response.data)
              ) {
                return yield* Effect.fail(
                  response.error?.message ||
                    "Failed to start two-factor setup.",
                );
              }
              const uri = response.data.totpURI;
              const backupCodes = response.data.backupCodes ?? [];
              const svg = yield* Effect.tryPromise({
                catch: () => "Failed to render QR code.",
                try: () =>
                  QRCode.toString(uri, {
                    margin: 2,
                    type: "svg",
                    width: 200,
                  }),
              });
              twoFactorUi.send.ShowQrStep({
                backupCodes,
                qrSvg: svg,
                totpUri: uri,
              });
            }),
          success: Schema.Void,
        },
      }),
    );

    const verifyTwoFactorTask = yield* useMachine(
      valueMachine({
        name: "account-2fa-verify",
        task: {
          error: Schema.String,
          run: () =>
            Effect.gen(function* () {
              const router = yield* Router;
              const code = twoFactorUi.value().verifyCode.trim();
              if (code.length < 6) {
                return yield* Effect.fail(
                  "Enter the 6-digit code from your authenticator app.",
                );
              }
              const response = yield* Effect.tryPromise({
                catch: (cause) =>
                  cause instanceof Error
                    ? cause.message
                    : "Failed to verify code.",
                try: () => authClient.twoFactor.verifyTotp({ code }),
              });
              if (response.error) {
                return yield* Effect.fail(
                  response.error.message || "Failed to verify code.",
                );
              }
              twoFactorUi.send.ShowBackupCodes({
                codes: twoFactorUi.value().backupCodes,
              });
              toaster.push({
                kind: "success",
                title: "Two-factor authentication enabled",
              });
              yield* router.invalidate;
            }),
          success: Schema.Void,
        },
      }),
    );

    const regenBackupCodesTask = yield* useMachine(
      valueMachine({
        name: "account-2fa-regen",
        task: {
          error: Schema.String,
          run: () =>
            Effect.gen(function* () {
              const password = twoFactorUi.value().regenPassword;
              if (hasPassword() && password.length === 0) {
                return yield* Effect.fail("Enter your password to continue.");
              }
              const response = yield* Effect.tryPromise({
                catch: (cause) =>
                  cause instanceof Error
                    ? cause.message
                    : "Failed to regenerate backup codes.",
                try: () =>
                  authClient.twoFactor.generateBackupCodes({
                    password: hasPassword() ? password : "",
                  }),
              });
              if (response.error || !response.data) {
                return yield* Effect.fail(
                  response.error?.message ||
                    "Failed to regenerate backup codes.",
                );
              }
              twoFactorUi.send.CloseRegen();
              twoFactorUi.send.ShowBackupCodes({
                codes: response.data.backupCodes ?? [],
              });
              toaster.push({
                description: "Your previous backup codes are no longer valid.",
                kind: "success",
                title: "Backup codes regenerated",
              });
            }),
          success: Schema.Void,
        },
      }),
    );

    const disableTwoFactorTask = yield* useMachine(
      valueMachine({
        name: "account-2fa-disable",
        task: {
          error: Schema.String,
          run: () =>
            Effect.gen(function* () {
              const router = yield* Router;
              const password = twoFactorUi.value().disablePassword;
              if (hasPassword() && password.length === 0) {
                return yield* Effect.fail(
                  "Enter your password to disable 2FA.",
                );
              }
              const response = yield* Effect.tryPromise({
                catch: (cause) =>
                  cause instanceof Error
                    ? cause.message
                    : "Failed to disable two-factor authentication.",
                try: () =>
                  authClient.twoFactor.disable({
                    password: hasPassword() ? password : "",
                  }),
              });
              if (response.error) {
                return yield* Effect.fail(
                  response.error.message ||
                    "Failed to disable two-factor authentication.",
                );
              }
              twoFactorUi.send.CloseDisable();
              toaster.push({
                kind: "success",
                title: "Two-factor authentication disabled",
              });
              yield* router.invalidate;
            }),
          success: Schema.Void,
        },
      }),
    );

    if ("window" in globalThis) {
      loadPasskeysTask.run();
    }

    const copyToClipboard = (text: string, label: string): void => {
      const clipboard = globalThis.navigator?.clipboard;
      if (!clipboard) {
        return;
      }
      void clipboard.writeText(text).then(
        () => {
          toaster.push({
            description: `${label} copied to clipboard.`,
            kind: "success",
            title: "Copied",
          });
        },
        () => {
          toaster.push({
            description: "Your browser blocked clipboard access.",
            kind: "error",
            title: "Copy failed",
          });
        },
      );
    };

    const bindQrContainer = (element: HTMLElement): void => {
      watch(() => {
        const svgMarkup = twoFactorUi.value().qrSvg;
        if (svgMarkup.length === 0) {
          element.replaceChildren();
          return;
        }
        const parser = new DOMParser();
        const parsed = parser.parseFromString(svgMarkup, "image/svg+xml");
        const svgElement = parsed.documentElement;
        if (svgElement.tagName.toLowerCase() === "svg") {
          element.replaceChildren(document.importNode(svgElement, true));
        }
      });
    };

    const newPasswordStrength = () => {
      const pwd = passwordForm.value().newPassword;
      const result = passwordStrength(pwd, PASSWORD_STRENGTH_OPTIONS);
      const assessment = assessPassword(pwd);
      const label =
        result.value.charAt(0).toUpperCase() + result.value.slice(1);
      return { assessment, label };
    };

    return (
      <div class={pageClass}>
        <header class={headerCardClass}>
          <div class={identityClass}>
            <Show
              fallback={
                <span aria-hidden="true" class={avatarFallbackClass}>
                  {() => user().name.charAt(0).toUpperCase()}
                </span>
              }
              when={() => user().image !== null && user().image !== ""}
            >
              {() => (
                <img
                  alt={user().name}
                  class={avatarClass}
                  src={() => user().image ?? ""}
                />
              )}
            </Show>
            <div class={identityMetaClass}>
              <h1 class={pageTitleClass}>{() => user().name}</h1>
              <p class={mutedTextClass}>
                {() => `@${user().username} · ${user().email}`}
              </p>
              <p class={mutedTextClass}>
                {() => `Member since ${formatDateUtc(user().createdAt)}`}
              </p>
            </div>
          </div>

          <Link class={playlistsLinkClass} to={accountPlaylistsRoute}>
            Manage playlists
          </Link>
        </header>

        <section class={sectionCardClass}>
          <div class={sectionHeaderClass}>
            <div class={sectionTitleGroupClass}>
              <h2 class={sectionTitleClass}>Profile</h2>
              <p class={mutedTextClass}>
                Update your display name, @username, and avatar URL.
              </p>
            </div>
          </div>

          <Show when={() => profile.error() !== undefined}>
            {() => (
              <Alert status="error" title="Could Not Update Profile">
                {() => profile.error() ?? ""}
              </Alert>
            )}
          </Show>

          <form
            class={formClass}
            onSubmit={(event) => {
              event.preventDefault();
              profile.run();
            }}
          >
            <Field htmlFor="account-name" label="Display name" required>
              <Input
                disabled={profile.running}
                id="account-name"
                name="name"
                onInput={(event) => {
                  if (event.currentTarget instanceof HTMLInputElement) {
                    profile.send.SetName({ name: event.currentTarget.value });
                  }
                }}
                required
                value={() => profile.value().name}
              />
            </Field>

            <Field
              helper="3–30 lowercase letters, digits, or underscores."
              htmlFor="account-username"
              label="Username"
              required
            >
              <Input
                disabled={profile.running}
                id="account-username"
                name="username"
                onInput={(event) => {
                  if (event.currentTarget instanceof HTMLInputElement) {
                    profile.send.SetUsername({
                      username: event.currentTarget.value,
                    });
                  }
                }}
                required
                value={() => profile.value().username}
              />
            </Field>

            <Field
              helper="Leave blank to use your initials."
              htmlFor="account-image"
              label="Avatar URL"
            >
              <Input
                disabled={profile.running}
                id="account-image"
                name="image"
                onInput={(event) => {
                  if (event.currentTarget instanceof HTMLInputElement) {
                    profile.send.SetImage({ image: event.currentTarget.value });
                  }
                }}
                placeholder="https://example.com/avatar.png"
                type="url"
                value={() => profile.value().image}
              />
            </Field>

            <div class={actionsRowClass}>
              <Button disabled={profile.running} type="submit">
                {() => (profile.running() ? "Saving..." : "Save profile")}
              </Button>
            </div>
          </form>
        </section>

        <section class={sectionCardClass}>
          <div class={sectionHeaderClass}>
            <div class={sectionTitleGroupClass}>
              <h2 class={sectionTitleClass}>
                <IconKeyRound size={18} />
                Password
              </h2>
              <p class={mutedTextClass}>
                {() =>
                  hasPassword()
                    ? "Change your password and sign out of other sessions."
                    : "Your account uses social sign-in and does not have a local password."
                }
              </p>
            </div>
          </div>

          <Show when={hasPassword}>
            {() => (
              <div class={formClass}>
                <Show when={() => passwordForm.error() !== undefined}>
                  {() => (
                    <Alert status="error" title="Could Not Change Password">
                      {() => passwordForm.error() ?? ""}
                    </Alert>
                  )}
                </Show>

                <form
                  class={formClass}
                  onSubmit={(event) => {
                    event.preventDefault();
                    passwordForm.run();
                  }}
                >
                  <Field
                    htmlFor="account-current-password"
                    label="Current password"
                    required
                  >
                    <Input
                      autocomplete="current-password"
                      disabled={passwordForm.running}
                      id="account-current-password"
                      name="currentPassword"
                      onInput={(event) => {
                        if (event.currentTarget instanceof HTMLInputElement) {
                          passwordForm.send.SetCurrentPassword({
                            currentPassword: event.currentTarget.value,
                          });
                        }
                      }}
                      required
                      type="password"
                      value={() => passwordForm.value().currentPassword}
                    />
                  </Field>

                  <Field
                    helper={`Minimum ${MIN_PASSWORD_LENGTH} characters mixing lowercase, uppercase, digits, or symbols.`}
                    htmlFor="account-new-password"
                    label="New password"
                    required
                  >
                    <Input
                      autocomplete="new-password"
                      disabled={passwordForm.running}
                      id="account-new-password"
                      name="newPassword"
                      onInput={(event) => {
                        if (event.currentTarget instanceof HTMLInputElement) {
                          passwordForm.send.SetNewPassword({
                            newPassword: event.currentTarget.value,
                          });
                        }
                      }}
                      required
                      type="password"
                      value={() => passwordForm.value().newPassword}
                    />
                    <Show
                      when={() => passwordForm.value().newPassword.length > 0}
                    >
                      {() => (
                        <span class={strengthLabelClass}>
                          {() => {
                            const fb = newPasswordStrength();
                            return fb.assessment.ok
                              ? `Strength: ${fb.label}`
                              : `Strength: ${fb.label} — ${fb.assessment.reason}`;
                          }}
                        </span>
                      )}
                    </Show>
                  </Field>

                  <Field
                    error={() =>
                      passwordForm.value().confirmPassword.length > 0 &&
                      passwordForm.value().confirmPassword !==
                        passwordForm.value().newPassword
                        ? "Passwords do not match"
                        : undefined
                    }
                    htmlFor="account-confirm-password"
                    label="Confirm new password"
                    required
                  >
                    <Input
                      autocomplete="new-password"
                      disabled={passwordForm.running}
                      id="account-confirm-password"
                      name="confirmPassword"
                      onInput={(event) => {
                        if (event.currentTarget instanceof HTMLInputElement) {
                          passwordForm.send.SetConfirmPassword({
                            confirmPassword: event.currentTarget.value,
                          });
                        }
                      }}
                      required
                      type="password"
                      value={() => passwordForm.value().confirmPassword}
                    />
                  </Field>

                  <div class={actionsRowClass}>
                    <Button
                      disabled={passwordForm.running}
                      onClick={() => passwordForm.send.Clear()}
                      variant="ghost"
                    >
                      Clear
                    </Button>
                    <Button disabled={passwordForm.running} type="submit">
                      {() =>
                        passwordForm.running()
                          ? "Updating..."
                          : "Update password"
                      }
                    </Button>
                  </div>
                </form>
              </div>
            )}
          </Show>
        </section>

        <section class={sectionCardClass}>
          <div class={sectionHeaderClass}>
            <div class={sectionTitleGroupClass}>
              <h2 class={sectionTitleClass}>
                <IconFingerprint size={18} />
                Passkeys
              </h2>
              <p class={mutedTextClass}>
                Sign in faster and more securely with biometric or hardware
                keys.
              </p>
            </div>
          </div>

          <Show
            when={() =>
              (loadPasskeysTask.error() ??
                addPasskeyTask.error() ??
                renamePasskeyTask.error() ??
                deletePasskeyTask.error()) !== undefined
            }
          >
            {() => (
              <Alert status="error" title="Passkey Error">
                {() =>
                  loadPasskeysTask.error() ??
                  addPasskeyTask.error() ??
                  renamePasskeyTask.error() ??
                  deletePasskeyTask.error() ??
                  ""
                }
              </Alert>
            )}
          </Show>

          <form
            class={formClass}
            onSubmit={(event) => {
              event.preventDefault();
              addPasskeyTask.run();
            }}
          >
            <Field
              htmlFor="new-passkey-name"
              label="New passkey name (optional)"
            >
              <Input
                disabled={addPasskeyTask.running}
                id="new-passkey-name"
                onInput={(event) => {
                  if (event.currentTarget instanceof HTMLInputElement) {
                    passkeysUi.send.SetNewPasskeyName({
                      name: event.currentTarget.value,
                    });
                  }
                }}
                placeholder="e.g. MacBook Touch ID"
                value={() => passkeysUi.value().newPasskeyName}
              />
            </Field>
            <div class={actionsRowClass}>
              <Button disabled={addPasskeyTask.running} type="submit">
                {() =>
                  addPasskeyTask.running() ? "Registering..." : "Add passkey"
                }
              </Button>
            </div>
          </form>

          <Show
            fallback={
              <div class={passkeyListClass}>
                <For
                  each={() => passkeysUi.value().items}
                  key={(item) => item.id}
                >
                  {(item) => (
                    <div class={passkeyRowClass}>
                      <div class={passkeyInfoClass}>
                        <IconFingerprint size={20} />
                        <div>
                          <div class={passkeyNameClass}>
                            {passkeyDisplayName(item)}
                          </div>
                          {item.createdAt !== null && (
                            <div class={passkeyMetaClass}>
                              Added {formatDateUtc(item.createdAt)}
                            </div>
                          )}
                        </div>
                      </div>
                      <div class={passkeyActionsClass}>
                        <IconButton
                          aria-label="Rename passkey"
                          onClick={() =>
                            passkeysUi.send.OpenRename({ target: item })
                          }
                          size="sm"
                          variant="outline"
                        >
                          <IconPencil size={14} />
                        </IconButton>
                        <IconButton
                          aria-label="Delete passkey"
                          onClick={() =>
                            passkeysUi.send.OpenDelete({ target: item })
                          }
                          size="sm"
                          variant="outline"
                        >
                          <IconTrash2 size={14} />
                        </IconButton>
                      </div>
                    </div>
                  )}
                </For>
              </div>
            }
            when={() => passkeysUi.value().items.length === 0}
          >
            {() => (
              <EmptyState
                description="Add a passkey to sign in without typing a password."
                title="No passkeys registered"
              />
            )}
          </Show>
        </section>

        <section class={sectionCardClass}>
          <div class={sectionHeaderClass}>
            <div class={sectionTitleGroupClass}>
              <h2 class={sectionTitleClass}>
                <IconShieldCheck size={18} />
                Two-Factor Authentication
                <Badge tone={user().twoFactorEnabled ? "success" : "neutral"}>
                  {() => (user().twoFactorEnabled ? "Enabled" : "Disabled")}
                </Badge>
              </h2>
              <p class={mutedTextClass}>
                Protect your account with a TOTP authenticator app and backup
                codes.
              </p>
            </div>

            <Show
              fallback={
                <Button
                  onClick={() => {
                    enableTwoFactorTask.reset();
                    verifyTwoFactorTask.reset();
                    twoFactorUi.send.OpenEnable();
                  }}
                  size="sm"
                >
                  Enable 2FA
                </Button>
              }
              when={() => user().twoFactorEnabled}
            >
              {() => (
                <div class={passkeyActionsClass}>
                  <Button
                    onClick={() => {
                      regenBackupCodesTask.reset();
                      twoFactorUi.send.OpenRegen();
                    }}
                    size="sm"
                    variant="outline"
                  >
                    Regenerate backup codes
                  </Button>
                  <Button
                    onClick={() => {
                      disableTwoFactorTask.reset();
                      twoFactorUi.send.OpenDisable();
                    }}
                    size="sm"
                    variant="danger"
                  >
                    Disable 2FA
                  </Button>
                </div>
              )}
            </Show>
          </div>

          <Show
            when={() =>
              twoFactorUi.value().backupCodes.length > 0 &&
              !twoFactorUi.value().enableModalOpen
            }
          >
            {() => (
              <div class={formClass}>
                <Alert status="warning" title="Save your backup codes">
                  Store these one-time recovery codes in a safe place. Each code
                  can only be used once.
                </Alert>
                <div class={backupGridClass}>
                  <For
                    each={() => twoFactorUi.value().backupCodes}
                    key={(code) => code}
                  >
                    {(code) => <div class={backupCodeClass}>{code}</div>}
                  </For>
                </div>
                <div class={actionsRowClass}>
                  <Button
                    onClick={() =>
                      copyToClipboard(
                        twoFactorUi.value().backupCodes.join("\n"),
                        "Backup codes",
                      )
                    }
                    size="sm"
                    variant="outline"
                  >
                    <IconCopy size={14} />
                    Copy all codes
                  </Button>
                </div>
              </div>
            )}
          </Show>
        </section>

        <section class={dangerCardClass}>
          <div class={dangerRowClass}>
            <div class={sectionTitleGroupClass}>
              <h2 class={dangerTitleClass}>Danger Zone</h2>
              <p class={mutedTextClass}>
                Permanently delete your account. Your posts and comments remain
                visible under &ldquo;Deleted user&rdquo;.
              </p>
            </div>
            <Button
              onClick={() => {
                deleteModal.reset();
                deleteModal.send.Open();
              }}
              variant="danger"
            >
              Delete Account
            </Button>
          </div>
        </section>

        <DialogModal
          onClose={() => {
            renamePasskeyTask.reset();
            passkeysUi.send.CloseRename();
          }}
          open={() => passkeysUi.value().renameTarget !== null}
          title="Rename passkey"
        >
          <form
            class={formClass}
            onSubmit={(event) => {
              event.preventDefault();
              renamePasskeyTask.run();
            }}
          >
            <Field htmlFor="rename-passkey-input" label="Passkey name" required>
              <Input
                disabled={renamePasskeyTask.running}
                id="rename-passkey-input"
                onInput={(event) => {
                  if (event.currentTarget instanceof HTMLInputElement) {
                    passkeysUi.send.SetRenameValue({
                      name: event.currentTarget.value,
                    });
                  }
                }}
                required
                value={() => passkeysUi.value().renameValue}
              />
            </Field>
            <div class={actionsRowClass}>
              <Button
                onClick={() => passkeysUi.send.CloseRename()}
                variant="ghost"
              >
                Cancel
              </Button>
              <Button disabled={renamePasskeyTask.running} type="submit">
                {() => (renamePasskeyTask.running() ? "Saving..." : "Save")}
              </Button>
            </div>
          </form>
        </DialogModal>

        <DialogModal
          onClose={() => {
            deletePasskeyTask.reset();
            passkeysUi.send.CloseDelete();
          }}
          open={() => passkeysUi.value().deleteTarget !== null}
          title="Delete passkey"
        >
          <p class={mutedTextClass}>
            {() => {
              const target = passkeysUi.value().deleteTarget;
              return target !== null
                ? `Remove "${passkeyDisplayName(target)}" from your account?`
                : "";
            }}
          </p>
          <div class={actionsRowClass}>
            <Button
              onClick={() => passkeysUi.send.CloseDelete()}
              variant="ghost"
            >
              Cancel
            </Button>
            <Button
              disabled={deletePasskeyTask.running}
              onClick={() => deletePasskeyTask.run()}
              variant="danger"
            >
              {() => (deletePasskeyTask.running() ? "Deleting..." : "Delete")}
            </Button>
          </div>
        </DialogModal>

        <DialogModal
          onClose={() => {
            enableTwoFactorTask.reset();
            verifyTwoFactorTask.reset();
            twoFactorUi.send.CloseEnable();
          }}
          open={() => twoFactorUi.value().enableModalOpen}
          title="Enable Two-Factor Authentication"
        >
          <Show
            when={() =>
              (enableTwoFactorTask.error() ?? verifyTwoFactorTask.error()) !==
              undefined
            }
          >
            {() => (
              <Alert status="error" title="Two-Factor Setup Error">
                {() =>
                  enableTwoFactorTask.error() ??
                  verifyTwoFactorTask.error() ??
                  ""
                }
              </Alert>
            )}
          </Show>

          <Show when={() => twoFactorUi.value().step === "password"}>
            {() => (
              <form
                class={formClass}
                onSubmit={(event) => {
                  event.preventDefault();
                  enableTwoFactorTask.run();
                }}
              >
                <Show
                  fallback={
                    <p class={mutedTextClass}>
                      Continue to generate a QR code for your authenticator app.
                    </p>
                  }
                  when={hasPassword}
                >
                  {() => (
                    <Field
                      htmlFor="enable-2fa-password"
                      label="Confirm your password"
                      required
                    >
                      <Input
                        autocomplete="current-password"
                        disabled={enableTwoFactorTask.running}
                        id="enable-2fa-password"
                        onInput={(event) => {
                          if (event.currentTarget instanceof HTMLInputElement) {
                            twoFactorUi.send.SetEnablePassword({
                              password: event.currentTarget.value,
                            });
                          }
                        }}
                        required
                        type="password"
                        value={() => twoFactorUi.value().enablePassword}
                      />
                    </Field>
                  )}
                </Show>
                <div class={actionsRowClass}>
                  <Button
                    onClick={() => twoFactorUi.send.CloseEnable()}
                    variant="ghost"
                  >
                    Cancel
                  </Button>
                  <Button disabled={enableTwoFactorTask.running} type="submit">
                    {() =>
                      enableTwoFactorTask.running()
                        ? "Generating..."
                        : "Continue"
                    }
                  </Button>
                </div>
              </form>
            )}
          </Show>

          <Show when={() => twoFactorUi.value().step === "qr"}>
            {() => (
              <div class={qrPanelClass}>
                <p class={mutedTextClass}>
                  Scan this QR code with your authenticator app, then enter the
                  6-digit code below.
                </p>
                <div class={qrFrameClass} ref={bindQrContainer} />
                <div class={secretBoxClass}>
                  <code class={secretCodeClass}>
                    {() => totpSecret(twoFactorUi.value().totpUri)}
                  </code>
                  <IconButton
                    aria-label="Copy secret"
                    onClick={() =>
                      copyToClipboard(
                        totpSecret(twoFactorUi.value().totpUri),
                        "Secret key",
                      )
                    }
                    size="sm"
                    variant="outline"
                  >
                    <IconCopy size={14} />
                  </IconButton>
                </div>
                <form
                  class={formClass}
                  onSubmit={(event) => {
                    event.preventDefault();
                    verifyTwoFactorTask.run();
                  }}
                >
                  <Field
                    htmlFor="verify-2fa-code"
                    label="6-digit authenticator code"
                    required
                  >
                    <Input
                      autocomplete="one-time-code"
                      disabled={verifyTwoFactorTask.running}
                      id="verify-2fa-code"
                      onInput={(event) => {
                        if (event.currentTarget instanceof HTMLInputElement) {
                          twoFactorUi.send.SetVerifyCode({
                            code: event.currentTarget.value
                              .replace(/\D/g, "")
                              .slice(0, 6),
                          });
                        }
                      }}
                      placeholder="000000"
                      required
                      value={() => twoFactorUi.value().verifyCode}
                    />
                  </Field>
                  <div class={actionsRowClass}>
                    <Button
                      onClick={() => twoFactorUi.send.CloseEnable()}
                      variant="ghost"
                    >
                      Cancel
                    </Button>
                    <Button
                      disabled={verifyTwoFactorTask.running}
                      type="submit"
                    >
                      {() =>
                        verifyTwoFactorTask.running()
                          ? "Verifying..."
                          : "Verify & Enable"
                      }
                    </Button>
                  </div>
                </form>
              </div>
            )}
          </Show>

          <Show when={() => twoFactorUi.value().step === "backup-codes"}>
            {() => (
              <div class={formClass}>
                <Alert status="success" title="Two-factor enabled">
                  Save these backup codes somewhere safe. Each code can be used
                  once if you lose access to your authenticator app.
                </Alert>
                <div class={backupGridClass}>
                  <For
                    each={() => twoFactorUi.value().backupCodes}
                    key={(code) => code}
                  >
                    {(code) => <div class={backupCodeClass}>{code}</div>}
                  </For>
                </div>
                <div class={actionsRowClass}>
                  <Button
                    onClick={() =>
                      copyToClipboard(
                        twoFactorUi.value().backupCodes.join("\n"),
                        "Backup codes",
                      )
                    }
                    variant="outline"
                  >
                    <IconCopy size={14} />
                    Copy all
                  </Button>
                  <Button onClick={() => twoFactorUi.send.CloseEnable()}>
                    Done
                  </Button>
                </div>
              </div>
            )}
          </Show>
        </DialogModal>

        <DialogModal
          onClose={() => {
            regenBackupCodesTask.reset();
            twoFactorUi.send.CloseRegen();
          }}
          open={() => twoFactorUi.value().regenModalOpen}
          title="Regenerate backup codes"
        >
          <Show when={() => regenBackupCodesTask.error() !== undefined}>
            {() => (
              <Alert status="error" title="Could Not Regenerate Codes">
                {() => regenBackupCodesTask.error() ?? ""}
              </Alert>
            )}
          </Show>
          <form
            class={formClass}
            onSubmit={(event) => {
              event.preventDefault();
              regenBackupCodesTask.run();
            }}
          >
            <p class={mutedTextClass}>
              Generating new backup codes invalidates all previously issued
              codes.
            </p>
            <Show when={hasPassword}>
              {() => (
                <Field htmlFor="regen-2fa-password" label="Password" required>
                  <Input
                    autocomplete="current-password"
                    disabled={regenBackupCodesTask.running}
                    id="regen-2fa-password"
                    onInput={(event) => {
                      if (event.currentTarget instanceof HTMLInputElement) {
                        twoFactorUi.send.SetRegenPassword({
                          password: event.currentTarget.value,
                        });
                      }
                    }}
                    required
                    type="password"
                    value={() => twoFactorUi.value().regenPassword}
                  />
                </Field>
              )}
            </Show>
            <div class={actionsRowClass}>
              <Button
                onClick={() => twoFactorUi.send.CloseRegen()}
                variant="ghost"
              >
                Cancel
              </Button>
              <Button disabled={regenBackupCodesTask.running} type="submit">
                {() =>
                  regenBackupCodesTask.running()
                    ? "Generating..."
                    : "Regenerate"
                }
              </Button>
            </div>
          </form>
        </DialogModal>

        <DialogModal
          onClose={() => {
            disableTwoFactorTask.reset();
            twoFactorUi.send.CloseDisable();
          }}
          open={() => twoFactorUi.value().disableModalOpen}
          title="Disable Two-Factor Authentication"
        >
          <Show when={() => disableTwoFactorTask.error() !== undefined}>
            {() => (
              <Alert status="error" title="Could Not Disable 2FA">
                {() => disableTwoFactorTask.error() ?? ""}
              </Alert>
            )}
          </Show>
          <form
            class={formClass}
            onSubmit={(event) => {
              event.preventDefault();
              disableTwoFactorTask.run();
            }}
          >
            <p class={mutedTextClass}>
              Disabling two-factor authentication lowers the security of your
              account.
            </p>
            <Show when={hasPassword}>
              {() => (
                <Field htmlFor="disable-2fa-password" label="Password" required>
                  <Input
                    autocomplete="current-password"
                    disabled={disableTwoFactorTask.running}
                    id="disable-2fa-password"
                    onInput={(event) => {
                      if (event.currentTarget instanceof HTMLInputElement) {
                        twoFactorUi.send.SetDisablePassword({
                          password: event.currentTarget.value,
                        });
                      }
                    }}
                    required
                    type="password"
                    value={() => twoFactorUi.value().disablePassword}
                  />
                </Field>
              )}
            </Show>
            <div class={actionsRowClass}>
              <Button
                onClick={() => twoFactorUi.send.CloseDisable()}
                variant="ghost"
              >
                Cancel
              </Button>
              <Button
                disabled={disableTwoFactorTask.running}
                type="submit"
                variant="danger"
              >
                {() =>
                  disableTwoFactorTask.running()
                    ? "Disabling..."
                    : "Disable 2FA"
                }
              </Button>
            </div>
          </form>
        </DialogModal>

        <DialogModal
          onClose={() => {
            deleteModal.reset();
            deleteModal.send.Close();
          }}
          open={() => deleteModal.value().open}
          title="Delete Account"
        >
          <Show when={() => deleteModal.error() !== undefined}>
            {() => (
              <Alert status="error" title="Could Not Delete Account">
                {() => deleteModal.error() ?? ""}
              </Alert>
            )}
          </Show>
          <form
            class={formClass}
            onSubmit={(event) => {
              event.preventDefault();
              deleteModal.run({ hasPassword: hasPassword() });
            }}
          >
            <p class={mutedTextClass}>
              This action is permanent and cannot be undone. All your sessions
              will be revoked immediately.
            </p>
            <Show
              fallback={
                <Field
                  htmlFor="delete-account-phrase"
                  label={`Type "${DELETE_CONFIRMATION_PHRASE}" to confirm`}
                  required
                >
                  <Input
                    disabled={deleteModal.running}
                    id="delete-account-phrase"
                    onInput={(event) => {
                      if (event.currentTarget instanceof HTMLInputElement) {
                        deleteModal.send.SetConfirmation({
                          confirmation: event.currentTarget.value,
                        });
                      }
                    }}
                    placeholder={DELETE_CONFIRMATION_PHRASE}
                    required
                    value={() => deleteModal.value().confirmation}
                  />
                </Field>
              }
              when={hasPassword}
            >
              {() => (
                <Field
                  htmlFor="delete-account-password"
                  label="Enter your password to confirm"
                  required
                >
                  <Input
                    autocomplete="current-password"
                    disabled={deleteModal.running}
                    id="delete-account-password"
                    onInput={(event) => {
                      if (event.currentTarget instanceof HTMLInputElement) {
                        deleteModal.send.SetConfirmation({
                          confirmation: event.currentTarget.value,
                        });
                      }
                    }}
                    required
                    type="password"
                    value={() => deleteModal.value().confirmation}
                  />
                </Field>
              )}
            </Show>
            <div class={actionsRowClass}>
              <Button onClick={() => deleteModal.send.Close()} variant="ghost">
                Cancel
              </Button>
              <Button
                disabled={() =>
                  deleteModal.running() ||
                  (hasPassword()
                    ? deleteModal.value().confirmation.trim().length === 0
                    : deleteModal.value().confirmation.trim() !==
                      DELETE_CONFIRMATION_PHRASE)
                }
                type="submit"
                variant="danger"
              >
                {() =>
                  deleteModal.running() ? "Deleting..." : "Permanently Delete"
                }
              </Button>
            </div>
          </form>
        </DialogModal>
      </div>
    );
  });
}
