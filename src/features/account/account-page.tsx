import { Portal } from "@ark-ui/react";
import { useForm } from "@tanstack/react-form";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { LuAtSign, LuImage, LuUser } from "react-icons/lu";
import { PasskeysSection } from "src/components/auth/PasskeysSection";
import { TwoFactorSection } from "src/components/auth/TwoFactorSection";
import { FieldInfo } from "src/components/form/FieldInfo";
import { Button, CloseButton } from "src/components/ui/button";
import { Field, Input, InputGroup } from "src/components/ui/field";
import { Box } from "src/components/ui/layout";
import { Avatar, AvatarGroup } from "src/components/ui/media";
import { Dialog } from "src/components/ui/overlay";
import {
  PasswordInput,
  HiddenUsernameField,
} from "src/components/ui/password-input";
import { Heading, Text } from "src/components/ui/typography";
import {
  useChangePassword,
  useDeleteAccount,
  useUpdateProfile,
} from "src/lib/auth/auth.hooks";
import type { getUserSessionContext } from "src/lib/auth/auth.middleware";
import { passwordSchema, profileSchema } from "src/lib/auth/auth.schemas";
import { useCapabilities } from "src/lib/auth/capabilities.context";
import { toStandardSchemaV1Strict } from "src/lib/effect/schema.utils";
import { css } from "src/styles/css";

const tallInputClass = css.class({
  height: 12,
  width: "full",
});

const pageContainerClass = css.class({
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  paddingInline: 4,
  paddingBlock: 8,
  sm: {
    paddingInline: 8,
  },
});

const contentCardClass = css.class({
  width: "full",
  maxWidth: "lg",
  display: "flex",
  flexDirection: "column",
  gap: 12,
  borderRadius: "2xl",
  paddingInline: 8,
  paddingBlock: 12,
  sm: {
    paddingInline: 12,
    paddingBlock: 14,
  },
});

const profileHeaderClass = css.class({
  display: "flex",
  alignItems: "center",
  gap: 5,
});

const avatarImageClass = css.class({
  borderRadius: "full",
});

const profileMetaClass = css.class({
  minWidth: "0",
  flex: "1 1 0%",
});

const sectionsStackClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: 12,
});

const playlistsCardClass = css.class({
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: 4,
  borderRadius: "2xl",
  borderWidth: "1px",
  borderStyle: "solid",
  borderColor: "$tone-200",
  padding: 5,
  _dark: {
    borderColor: "$tone-700",
  },
});

const formStackClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: 5,
});

const avatarPreviewClass = css.class({
  marginTop: 3,
  display: "flex",
  alignItems: "center",
  gap: 3,
  borderRadius: "lg",
  backgroundColor: "$white",
  padding: 4,
  _dark: {
    backgroundColor: "$tone-800",
  },
});

const formActionsRowClass = css.class({
  display: "flex",
  justifyContent: "flex-end",
  gap: 3,
  paddingTop: 2,
});

const singleActionRowClass = css.class({
  display: "flex",
  justifyContent: "flex-end",
  paddingTop: 2,
});

const sectionDividerClass = css.class({
  borderTopWidth: "1px",
  borderTopStyle: "solid",
  borderTopColor: "$tone-200",
  paddingTop: 12,
  _dark: {
    borderTopColor: "$tone-700",
  },
});

const darkMutedTextClass = css.class({
  _dark: {
    color: "$tone-400",
  },
});

const dangerBoxClass = css.class({
  display: "flex",
  flexDirection: "column",
  alignItems: "flex-start",
  justifyContent: "space-between",
  gap: 4,
  borderRadius: "lg",
  borderWidth: "1px",
  borderStyle: "solid",
  borderColor: "$danger-100",
  backgroundColor: "$danger-50",
  padding: 4,
  _dark: {
    borderColor: "$danger-900",
    backgroundColor: "$danger-950/40",
  },
  sm: {
    flexDirection: "row",
    alignItems: "center",
  },
});

const darkDangerTextClass = css.class({
  _dark: {
    color: "$danger-300",
  },
});

const memberSinceFormatter = new Intl.DateTimeFormat("en-US", {
  month: "long",
  year: "numeric",
  day: "numeric",
  timeZone: "UTC",
});

type DeleteAccountDialogProps = {
  /** Account email, used as the hidden username field for password managers. */
  email: string;
  hasPassword: boolean;
  isPending: boolean;
  onConfirm: (password?: string) => void;
};

/** Exact phrase a passwordless account must type to confirm deletion. */
const DELETE_CONFIRMATION_PHRASE = "DELETE";

function DeleteAccountDialog({
  email,
  hasPassword,
  isPending,
  onConfirm,
}: DeleteAccountDialogProps) {
  const [confirmation, setConfirmation] = useState("");

  const canConfirm = hasPassword
    ? confirmation.trim().length > 0
    : confirmation === DELETE_CONFIRMATION_PHRASE;

  return (
    <Dialog.Root
      onOpenChange={(details) => {
        if (!details.open) {
          setConfirmation("");
        }
      }}
      role="alertdialog"
    >
      <Dialog.Trigger asChild>
        <Button colorPalette="red" flexShrink={0} size="sm" variant="outline">
          Delete account
        </Button>
      </Dialog.Trigger>
      <Portal>
        <Dialog.Backdrop />
        <Dialog.Positioner>
          <Dialog.Content>
            <Dialog.Header>
              <Dialog.Title>Are you sure?</Dialog.Title>
            </Dialog.Header>
            <Dialog.Body>
              <Dialog.Description mb={4}>
                This action cannot be undone. Your posts and comments will
                remain publicly visible, published as &ldquo;Deleted
                user&rdquo;. All your other data will be permanently removed.
              </Dialog.Description>
              <form
                id="delete-account-confirm"
                onSubmit={(e) => {
                  e.preventDefault();
                  onConfirm(hasPassword ? confirmation : undefined);
                }}
              >
                {hasPassword && <HiddenUsernameField value={email} />}
                {hasPassword ? (
                  <Field.Root id="delete-password">
                    <Field.Label>Confirm your password</Field.Label>
                    <PasswordInput
                      autoComplete="current-password"
                      className={tallInputClass}
                      id="delete-password"
                      name="password"
                      onChange={(e) => {
                        setConfirmation(e.target.value);
                      }}
                      placeholder="Enter your password"
                      value={confirmation}
                    />
                  </Field.Root>
                ) : (
                  <Field.Root id="delete-account-confirmation">
                    <Field.Label htmlFor="delete-account-confirmation">
                      Type &ldquo;{DELETE_CONFIRMATION_PHRASE}&rdquo; to confirm
                    </Field.Label>
                    <Input
                      autoComplete="off"
                      className={tallInputClass}
                      id="delete-account-confirmation"
                      onChange={(e) => {
                        setConfirmation(e.target.value);
                      }}
                      placeholder={DELETE_CONFIRMATION_PHRASE}
                      value={confirmation}
                    />
                  </Field.Root>
                )}
              </form>
            </Dialog.Body>
            <Dialog.Footer>
              <Dialog.ActionTrigger asChild>
                <Button variant="outline">Cancel</Button>
              </Dialog.ActionTrigger>
              <Button
                colorPalette="red"
                disabled={!canConfirm}
                form="delete-account-confirm"
                loading={isPending}
                type="submit"
              >
                Confirm account deletion
              </Button>
            </Dialog.Footer>
            <Dialog.CloseTrigger asChild>
              <CloseButton size="sm" />
            </Dialog.CloseTrigger>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  );
}

type AccountPageProps = {
  hasPassword: boolean;
  user: NonNullable<Awaited<ReturnType<typeof getUserSessionContext>>["user"]>;
};

export const AccountPage = ({ hasPassword, user }: AccountPageProps) => {
  const { hasMutationActor } = useCapabilities();
  const updateProfileMutation = useUpdateProfile();
  const changePasswordMutation = useChangePassword();
  const deleteAccountMutation = useDeleteAccount();

  const profileForm = useForm({
    defaultValues: {
      image: user.image ?? "",
      name: user.name,
      username: user.username,
    },
    onSubmit: async ({ value, formApi }) => {
      updateProfileMutation.mutate(value, {
        // Re-baseline the form so "Save" stays disabled until the next edit.
        onSuccess: () => formApi.reset(value),
      });
    },
    validators: {
      onChange: toStandardSchemaV1Strict(profileSchema),
    },
  });

  const passwordForm = useForm({
    defaultValues: {
      currentPassword: "",
      newPassword: "",
    },
    onSubmit: async ({ value, formApi }) => {
      changePasswordMutation.mutate(value, {
        onSuccess: () => formApi.reset(),
      });
    },
    validators: {
      onChange: toStandardSchemaV1Strict(passwordSchema),
    },
  });

  const memberSince = memberSinceFormatter.format(new Date(user.createdAt));
  // Disable actions while the profile update request is in flight; the
  // form's own `isSubmitting` flips back early because `mutate` isn't awaited.
  const isUpdatePending = updateProfileMutation.isPending;
  const isChangePending = changePasswordMutation.isPending;

  return (
    <Box className={pageContainerClass}>
      <div className={contentCardClass}>
        <div className={profileHeaderClass}>
          <AvatarGroup>
            <Avatar.Root size="2xl">
              <Avatar.Fallback name={user.name} />
              <Avatar.Image
                alt={user.name}
                className={avatarImageClass}
                src={user.image || undefined}
              />
            </Avatar.Root>
          </AvatarGroup>
          <div className={profileMetaClass}>
            <Heading as="h1" size="lg">
              {user.name}
            </Heading>
            <Text color="gray.500" fontSize="sm">
              @{user.username}
            </Text>
            <Text color="gray.600">{user.email}</Text>
            <Text color="gray.400" fontSize="sm" mt={1}>
              Member since {memberSince}
            </Text>
          </div>
        </div>

        <div className={sectionsStackClass}>
          <section className={playlistsCardClass}>
            <div>
              <Heading as="h2" mb={1} size="md">
                Playlists
              </Heading>
              <Text color="gray.500" fontSize="sm">
                {hasMutationActor
                  ? "Toggle visibility and manage the posts in your playlists."
                  : "Your playlists are available in read-only mode."}
              </Text>
            </div>
            {hasMutationActor && (
              <Button asChild colorPalette="blue" size="sm">
                <Link to="/account/playlists">Manage playlists</Link>
              </Button>
            )}
          </section>

          {hasMutationActor && (
            <section>
              <Heading as="h2" mb={1} size="md">
                Profile information
              </Heading>
              <Text color="gray.500" fontSize="sm" mb={5}>
                Update your display name, @mention handle and avatar.
              </Text>
              <form
                className={formStackClass}
                onSubmit={(e) => {
                  e.preventDefault();
                  void profileForm.handleSubmit();
                }}
              >
                <profileForm.Field name="name">
                  {(field) => (
                    <Field.Root
                      id={field.name}
                      invalid={!field.state.meta.isValid}
                    >
                      <Field.Label>Display name</Field.Label>
                      <InputGroup startElement={<LuUser />}>
                        <Input
                          autoComplete="name"
                          className={tallInputClass}
                          id={field.name}
                          name={field.name}
                          onBlur={field.handleBlur}
                          onChange={(e) => {
                            field.handleChange(e.target.value);
                          }}
                          placeholder="Enter your display name"
                          value={field.state.value}
                        />
                      </InputGroup>
                      <FieldInfo field={field} />
                    </Field.Root>
                  )}
                </profileForm.Field>

                <profileForm.Field name="username">
                  {(field) => (
                    <Field.Root
                      id={field.name}
                      invalid={!field.state.meta.isValid}
                    >
                      <Field.Label>Username</Field.Label>
                      <InputGroup startElement={<LuAtSign />}>
                        <Input
                          autoComplete="username"
                          className={tallInputClass}
                          id={field.name}
                          name={field.name}
                          onBlur={field.handleBlur}
                          onChange={(e) => {
                            field.handleChange(e.target.value.toLowerCase());
                          }}
                          placeholder="unique_handle"
                          value={field.state.value}
                        />
                      </InputGroup>
                      <FieldInfo field={field} />
                    </Field.Root>
                  )}
                </profileForm.Field>

                <profileForm.Field name="image">
                  {(field) => (
                    <Field.Root
                      id={field.name}
                      invalid={!field.state.meta.isValid}
                    >
                      <Field.Label>Profile picture URL</Field.Label>
                      <InputGroup startElement={<LuImage />}>
                        <Input
                          autoComplete="off"
                          className={tallInputClass}
                          id={field.name}
                          name={field.name}
                          onBlur={field.handleBlur}
                          onChange={(e) => {
                            field.handleChange(e.target.value);
                          }}
                          placeholder="https://example.com/avatar.jpg"
                          type="url"
                          value={field.state.value}
                        />
                      </InputGroup>
                      {!field.state.meta.errors &&
                        field.state.value !== user.image && (
                          <div className={avatarPreviewClass}>
                            <Text color="gray.500" fontSize="sm">
                              Preview
                            </Text>
                            <AvatarGroup>
                              <Avatar.Root size="lg">
                                <Avatar.Fallback name={user.name} />
                                <Avatar.Image
                                  alt={`${user.name} preview`}
                                  src={field.state.value || undefined}
                                />
                              </Avatar.Root>
                            </AvatarGroup>
                          </div>
                        )}
                      <FieldInfo field={field} />
                    </Field.Root>
                  )}
                </profileForm.Field>

                <profileForm.Subscribe
                  selector={(state) => ({
                    canSubmit: state.canSubmit,
                    isDirty: state.isDirty,
                  })}
                >
                  {({ canSubmit, isDirty }) => (
                    <div className={formActionsRowClass}>
                      <Button
                        disabled={!isDirty || isUpdatePending}
                        fontWeight="medium"
                        px={6}
                        type="button"
                        variant="outline"
                        onClick={() => {
                          profileForm.reset();
                        }}
                      >
                        Cancel
                      </Button>
                      <Button
                        disabled={!canSubmit || !isDirty || isUpdatePending}
                        loading={isUpdatePending}
                        fontWeight="medium"
                        px={6}
                        type="submit"
                      >
                        {isUpdatePending ? "Saving\u2026" : "Save changes"}
                      </Button>
                    </div>
                  )}
                </profileForm.Subscribe>
              </form>
            </section>
          )}

          <section className={sectionDividerClass}>
            <Heading as="h2" mb={1} size="md">
              Password
            </Heading>
            <Text color="gray.500" fontSize="sm" mb={5}>
              Choose a strong password you don&apos;t use elsewhere.
            </Text>
            <form
              className={formStackClass}
              onSubmit={(e) => {
                e.preventDefault();
                void passwordForm.handleSubmit();
              }}
            >
              <HiddenUsernameField value={user.email} />
              <passwordForm.Field name="currentPassword">
                {(field) => (
                  <Field.Root
                    id={field.name}
                    invalid={!field.state.meta.isValid}
                  >
                    <Field.Label>Current password</Field.Label>
                    <PasswordInput
                      autoComplete="current-password"
                      className={tallInputClass}
                      id={field.name}
                      name={field.name}
                      onBlur={field.handleBlur}
                      onChange={(e) => {
                        field.handleChange(e.target.value);
                      }}
                      placeholder="Enter current password"
                      value={field.state.value}
                    />
                    <FieldInfo field={field} />
                  </Field.Root>
                )}
              </passwordForm.Field>

              <passwordForm.Field name="newPassword">
                {(field) => (
                  <Field.Root
                    id={field.name}
                    invalid={!field.state.meta.isValid}
                  >
                    <Field.Label>New password</Field.Label>
                    <PasswordInput
                      autoComplete="new-password"
                      className={tallInputClass}
                      id={field.name}
                      name={field.name}
                      onBlur={field.handleBlur}
                      onChange={(e) => {
                        field.handleChange(e.target.value);
                      }}
                      placeholder="Enter new password"
                      value={field.state.value}
                    />
                    <FieldInfo field={field} />
                  </Field.Root>
                )}
              </passwordForm.Field>

              <passwordForm.Subscribe
                selector={(state) => ({
                  canSubmit: state.canSubmit,
                  values: [
                    state.values.currentPassword,
                    state.values.newPassword,
                  ],
                })}
              >
                {({ canSubmit, values }) => (
                  <div className={singleActionRowClass}>
                    <Button
                      disabled={
                        !canSubmit || values.some((v) => !v) || isChangePending
                      }
                      loading={isChangePending}
                      colorPalette="orange"
                      fontWeight="medium"
                      px={6}
                      type="submit"
                    >
                      {isChangePending ? "Updating\u2026" : "Update password"}
                    </Button>
                  </div>
                )}
              </passwordForm.Subscribe>
            </form>
          </section>

          <PasskeysSection />

          <TwoFactorSection
            email={user.email}
            enabled={user.twoFactorEnabled}
            hasPassword={hasPassword}
          />

          {hasMutationActor && (
            <section className={sectionDividerClass}>
              <Heading as="h2" mb={1} size="md">
                Danger zone
              </Heading>
              <Text
                className={darkMutedTextClass}
                color="gray.500"
                fontSize="sm"
                mb={4}
              >
                Deleting your account is permanent. Your posts and comments stay
                public under the name &ldquo;Deleted user&rdquo;.
              </Text>
              <div className={dangerBoxClass}>
                <Text
                  className={darkDangerTextClass}
                  color="red.700"
                  fontSize="sm"
                >
                  This removes your account and personal data for good. Public
                  content is anonymized, not deleted.
                </Text>
                <DeleteAccountDialog
                  email={user.email}
                  hasPassword={hasPassword}
                  isPending={deleteAccountMutation.isPending}
                  onConfirm={(password) =>
                    deleteAccountMutation.mutate({ password })
                  }
                />
              </div>
            </section>
          )}
        </div>
      </div>
    </Box>
  );
};
