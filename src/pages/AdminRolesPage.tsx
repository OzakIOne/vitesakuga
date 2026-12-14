/** @jsxImportSource @sigil/jsx */
import { Effect, Schema } from "effect";
import { useMachine, valueMachine } from "sigil/machine";
import { For, Show } from "sigil/render";
import type { Route } from "sigil/router";
import type { adminRolesRoute } from "src/app/route-defs";
import { ToasterService } from "src/app/toaster";
import { assignUserRole } from "src/lib/api/moderation";
import { fetchUsers, UsersListSchema } from "src/lib/api/users";
import { RoleSchema } from "src/lib/auth/roles";
import { css } from "src/styles/css";
import { Button } from "src/ui/button";
import { Alert, EmptyState, Spinner } from "src/ui/feedback";
import { Field, Input, Select } from "src/ui/field";

const sectionClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: "5",
});

const headerRowClass = css.class({
  alignItems: "center",
  display: "flex",
  justifyContent: "space-between",
  gap: "4",
});

const headingClass = css.class({
  color: "$tone-900",
  fontSize: "xl",
  fontWeight: "semibold",
  _dark: {
    color: "$tone-50",
  },
});

const panelClass = css.class({
  backgroundColor: "$white",
  borderColor: "$tone-200",
  borderRadius: "lg",
  borderStyle: "solid",
  borderWidth: "1px",
  display: "flex",
  flexDirection: "column",
  gap: "4",
  padding: "4",
  _dark: {
    backgroundColor: "$tone-900",
    borderColor: "$tone-800",
  },
});

const listClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: "2.5",
});

const rowClass = css.class({
  alignItems: "center",
  backgroundColor: "$tone-50",
  borderColor: "$tone-200",
  borderRadius: "md",
  borderStyle: "solid",
  borderWidth: "1px",
  display: "flex",
  flexWrap: "wrap",
  gap: "3",
  justifyContent: "space-between",
  padding: "3",
  _dark: {
    backgroundColor: "$tone-950",
    borderColor: "$tone-800",
  },
});

const userInfoClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: "0.5",
});

const userNameClass = css.class({
  color: "$tone-900",
  fontSize: "sm",
  fontWeight: "semibold",
  _dark: {
    color: "$tone-50",
  },
});

const userIdClass = css.class({
  color: "$tone-500",
  fontFamily: "mono",
  fontSize: "xs",
  _dark: {
    color: "$tone-400",
  },
});

const controlsRowClass = css.class({
  alignItems: "flex-end",
  display: "flex",
  flexWrap: "wrap",
  gap: "3",
});

const loadingClass = css.class({
  alignItems: "center",
  color: "$tone-600",
  display: "flex",
  gap: "2",
  padding: "4",
  _dark: {
    color: "$tone-400",
  },
});

const RoleFormSchema = Schema.Struct({
  filter: Schema.String,
  reason: Schema.String,
  role: RoleSchema,
  selectedUserId: Schema.String,
});

const AssignRoleInputSchema = Schema.Struct({
  reason: Schema.String,
  role: RoleSchema,
  userId: Schema.String,
});

export default (_match: Route.MatchHandle<typeof adminRolesRoute>) =>
  Effect.gen(function* () {
    const toaster = yield* ToasterService;

    const initialUsers: Schema.Schema.Type<typeof UsersListSchema> = [];
    const usersMachine = valueMachine({
      events: {},
      initial: initialUsers,
      name: "admin-roles-users",
      schema: UsersListSchema,
      task: {
        error: Schema.String,
        run: () =>
          fetchUsers({}).pipe(Effect.mapError((error) => error.message)),
        success: UsersListSchema,
      },
    });

    const users = yield* useMachine(usersMachine);

    const formMachine = valueMachine({
      events: {
        SetFilter: { filter: Schema.String },
        SetReason: { reason: Schema.String },
        SetRole: { role: RoleSchema },
        SetSelectedUserId: { selectedUserId: Schema.String },
      },
      initial: {
        filter: "",
        reason: "",
        role: "uploader" as const,
        selectedUserId: "",
      },
      name: "admin-roles-form",
      on: {
        SetFilter: (state, { filter }) => ({ ...state, filter }),
        SetReason: (state, { reason }) => ({ ...state, reason }),
        SetRole: (state, { role }) => ({ ...state, role }),
        SetSelectedUserId: (state, { selectedUserId }) => ({
          ...state,
          selectedUserId,
        }),
      },
      schema: RoleFormSchema,
    });

    const form = yield* useMachine(formMachine);

    const initialAssignedUserId: string | null = null;
    const assignMachine = valueMachine({
      events: {},
      initial: initialAssignedUserId,
      name: "admin-roles-assign",
      schema: Schema.NullOr(Schema.String),
      task: {
        error: Schema.String,
        input: AssignRoleInputSchema,
        run: ({ input }) => {
          const trimmedReason = input.reason.trim();
          const payload =
            trimmedReason.length > 0
              ? {
                  reason: trimmedReason,
                  role: input.role,
                  userId: input.userId,
                }
              : {
                  role: input.role,
                  userId: input.userId,
                };
          return assignUserRole(payload).pipe(
            Effect.tap(() =>
              Effect.sync(() => {
                toaster.push({
                  description: `Assigned role "${input.role}" to ${input.userId}.`,
                  kind: "success",
                  title: "Role updated",
                });
                form.send.SetReason({ reason: "" });
              }),
            ),
            Effect.tapError((error) =>
              Effect.sync(() => {
                toaster.push({
                  description: error.message,
                  kind: "error",
                  title: "Role assignment failed",
                });
              }),
            ),
            Effect.map((result) => result.userId),
            Effect.mapError((error) => error.message),
          );
        },
        success: Schema.String,
      },
    });

    const assign = yield* useMachine(assignMachine);

    users.run();

    const allUsers = () => users.result() ?? users.value();
    const filteredUsers = () => {
      const needle = form.value().filter.trim().toLowerCase();
      if (needle.length === 0) {
        return allUsers();
      }
      return allUsers().filter(
        (user) =>
          user.name.toLowerCase().includes(needle) ||
          user.id.toLowerCase().includes(needle),
      );
    };
    const isInitialLoad = () => users.running() && users.result() === undefined;

    const handleAssign = () => {
      const { reason, role, selectedUserId } = form.value();
      if (selectedUserId.trim().length === 0) {
        toaster.push({
          description: "Select a user first.",
          kind: "error",
          title: "No user selected",
        });
        return;
      }
      assign.run({ reason, role, userId: selectedUserId.trim() });
    };

    return (
      <section class={sectionClass}>
        <div class={headerRowClass}>
          <h2 class={headingClass}>Role Management</h2>
          <Button
            disabled={() => users.running()}
            onClick={() => users.run()}
            size="sm"
            variant="outline"
          >
            Refresh
          </Button>
        </div>

        <Show when={() => users.error() !== undefined}>
          <Alert status="error" title="Could not load users">
            {() => users.error() ?? ""}
          </Alert>
        </Show>

        <div class={panelClass}>
          <div class={controlsRowClass}>
            <Field htmlFor="role-user-id" label="User ID" required>
              <Input
                disabled={() => assign.running()}
                id="role-user-id"
                onInput={(event) => {
                  if (event.currentTarget instanceof HTMLInputElement) {
                    form.send.SetSelectedUserId({
                      selectedUserId: event.currentTarget.value,
                    });
                  }
                }}
                placeholder="Select from list or enter ID"
                value={() => form.value().selectedUserId}
              />
            </Field>

            <Field htmlFor="role-select" label="Role">
              <Select
                disabled={() => assign.running()}
                id="role-select"
                onChange={(event) => {
                  if (event.currentTarget instanceof HTMLSelectElement) {
                    const candidate = event.currentTarget.value;
                    if (Schema.is(RoleSchema)(candidate)) {
                      form.send.SetRole({ role: candidate });
                    }
                  }
                }}
                value={() => form.value().role}
              >
                {RoleSchema.literals.map((role) => (
                  <option value={role}>{role}</option>
                ))}
              </Select>
            </Field>

            <Field htmlFor="role-reason" label="Reason (optional)">
              <Input
                disabled={() => assign.running()}
                id="role-reason"
                onInput={(event) => {
                  if (event.currentTarget instanceof HTMLInputElement) {
                    form.send.SetReason({ reason: event.currentTarget.value });
                  }
                }}
                placeholder="Audit note..."
                value={() => form.value().reason}
              />
            </Field>

            <Button
              disabled={() => assign.running()}
              onClick={handleAssign}
              size="md"
              variant="solid"
            >
              Assign Role
            </Button>
          </div>
        </div>

        <div class={panelClass}>
          <Field htmlFor="role-filter" label="Filter users">
            <Input
              id="role-filter"
              onInput={(event) => {
                if (event.currentTarget instanceof HTMLInputElement) {
                  form.send.SetFilter({ filter: event.currentTarget.value });
                }
              }}
              placeholder="Search by name or ID..."
              value={() => form.value().filter}
            />
          </Field>

          <Show when={isInitialLoad}>
            <div class={loadingClass}>
              <Spinner size={18} />
              <span>Loading users...</span>
            </div>
          </Show>

          <Show when={() => !isInitialLoad()}>
            <div class={listClass}>
              <For
                each={filteredUsers}
                fallback={
                  <EmptyState
                    description="No users match the current filter."
                    title="No users found"
                  />
                }
                key={(user) => user.id}
              >
                {(user) => (
                  <div class={rowClass}>
                    <div class={userInfoClass}>
                      <span class={userNameClass}>{user.name}</span>
                      <span class={userIdClass}>{user.id}</span>
                    </div>
                    <Button
                      onClick={() => {
                        form.send.SetSelectedUserId({
                          selectedUserId: user.id,
                        });
                      }}
                      size="xs"
                      variant="outline"
                    >
                      Select
                    </Button>
                  </div>
                )}
              </For>
            </div>
          </Show>
        </div>
      </section>
    );
  });
