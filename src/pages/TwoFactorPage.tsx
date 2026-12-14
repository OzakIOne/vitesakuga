/** @jsxImportSource @sigil/jsx */
import { Effect, Schema } from "effect";
import { useMachine, valueMachine } from "sigil/machine";
import { Show } from "sigil/render";
import { Link, type Route, Router } from "sigil/router";
import {
  indexRoute,
  loginRoute,
  type twoFactorRoute,
} from "src/app/route-defs";
import { ToasterService } from "src/app/toaster";
import authClient from "src/lib/auth/client";
import { css } from "src/styles/css";
import { Button } from "src/ui/button";
import { Alert } from "src/ui/feedback";
import { Field, Input } from "src/ui/field";
import { IconShieldCheck } from "src/ui/icons";

const pageClass = css.class({
  alignItems: "center",
  display: "flex",
  flexDirection: "column",
  justifyContent: "center",
  paddingBlock: 12,
  paddingInline: 4,
  width: "full",
});

const cardClass = css.class({
  backgroundColor: "$white",
  borderColor: "$tone-200",
  borderRadius: "xl",
  borderStyle: "solid",
  borderWidth: "1px",
  display: "flex",
  flexDirection: "column",
  gap: 6,
  maxWidth: "md",
  padding: 6,
  width: "full",
  _dark: {
    backgroundColor: "$tone-900",
    borderColor: "$tone-800",
  },
  sm: {
    padding: 8,
  },
});

const headerClass = css.class({
  alignItems: "center",
  display: "flex",
  flexDirection: "column",
  gap: 2,
  textAlign: "center",
});

const iconWrapClass = css.class({
  color: "$accent-600",
  display: "inline-flex",
  _dark: {
    color: "$accent-400",
  },
});

const titleClass = css.class({
  color: "$tone-900",
  fontSize: "2xl",
  fontWeight: "bold",
  lineHeight: "tight",
  _dark: {
    color: "$tone-50",
  },
});

const subtitleClass = css.class({
  color: "$tone-600",
  fontSize: "sm",
  _dark: {
    color: "$tone-400",
  },
});

const formClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: 4,
});

const checkboxLabelClass = css.class({
  alignItems: "center",
  color: "$tone-700",
  cursor: "pointer",
  display: "inline-flex",
  fontSize: "sm",
  gap: 2,
  _dark: {
    color: "$tone-300",
  },
});

const checkboxInputClass = css.class({
  accentColor: "$accent-600",
  height: 4,
  width: 4,
});

const fullWidthClass = css.class({
  width: "full",
});

const footerClass = css.class({
  color: "$tone-600",
  fontSize: "sm",
  textAlign: "center",
  _dark: {
    color: "$tone-400",
  },
});

const linkClass = css.class({
  color: "$accent-600",
  fontWeight: "medium",
  textDecoration: "none",
  _dark: {
    color: "$accent-400",
  },
  _hover: {
    textDecoration: "underline",
  },
});

const TwoFactorModeSchema = Schema.Literals(["totp", "backup-code"]);

const TwoFactorFormSchema = Schema.Struct({
  code: Schema.String,
  mode: TwoFactorModeSchema,
  trustDevice: Schema.Boolean,
});

const twoFactorMachine = valueMachine({
  events: {
    SetCode: { code: Schema.String },
    SetTrustDevice: { trustDevice: Schema.Boolean },
    ToggleMode: {},
  },
  initial: {
    code: "",
    mode: "totp" as const,
    trustDevice: false,
  },
  name: "two-factor-verify",
  on: {
    SetCode: (state, { code }) => ({ ...state, code }),
    SetTrustDevice: (state, { trustDevice }) => ({ ...state, trustDevice }),
    ToggleMode: (state) => ({
      ...state,
      code: "",
      mode:
        state.mode === "totp" ? ("backup-code" as const) : ("totp" as const),
    }),
  },
  schema: TwoFactorFormSchema,
  task: {
    error: Schema.String,
    run: ({ value }) =>
      Effect.gen(function* () {
        const router = yield* Router;
        const toaster = yield* ToasterService;
        const code = value.code.trim();
        if (code.length === 0) {
          return yield* Effect.fail("Please enter a verification code.");
        }
        const response = yield* Effect.tryPromise({
          catch: (cause) =>
            cause instanceof Error ? cause.message : "Verification failed.",
          try: () =>
            value.mode === "totp"
              ? authClient.twoFactor.verifyTotp({
                  code,
                  trustDevice: value.trustDevice,
                })
              : authClient.twoFactor.verifyBackupCode({
                  code,
                  trustDevice: value.trustDevice,
                }),
        });
        if (response.error) {
          return yield* Effect.fail(
            response.error.message || "Verification failed.",
          );
        }
        toaster.push({ kind: "success", title: "Signed in" });
        yield* router.invalidate;
        yield* router.navigate(indexRoute, { replace: true });
      }),
    success: Schema.Void,
  },
});

export default function TwoFactorPage(
  _match: Route.MatchHandle<typeof twoFactorRoute>,
) {
  return Effect.gen(function* () {
    const form = yield* useMachine(twoFactorMachine);

    const handleSubmit = (event: SubmitEvent): void => {
      event.preventDefault();
      form.run();
    };

    return (
      <div class={pageClass}>
        <section class={cardClass}>
          <header class={headerClass}>
            <span class={iconWrapClass}>
              <IconShieldCheck size={36} />
            </span>
            <h1 class={titleClass}>Two-factor verification</h1>
            <p class={subtitleClass}>
              {() =>
                form.value().mode === "totp"
                  ? "Enter the 6-digit code from your authenticator app to finish signing in."
                  : "Enter one of your backup codes to finish signing in."
              }
            </p>
          </header>

          <Show when={() => form.error() !== undefined}>
            {() => (
              <Alert status="error" title="Verification Failed">
                {() => form.error() ?? ""}
              </Alert>
            )}
          </Show>

          <form class={formClass} onSubmit={handleSubmit}>
            <Field htmlFor="two-factor-code" required>
              <label for="two-factor-code">
                {() =>
                  form.value().mode === "totp"
                    ? "Authenticator code"
                    : "Backup code"
                }
              </label>
              <Input
                autocomplete="one-time-code"
                disabled={form.running}
                id="two-factor-code"
                name="code"
                onInput={(event) => {
                  if (event.currentTarget instanceof HTMLInputElement) {
                    const raw = event.currentTarget.value;
                    const cleaned =
                      form.value().mode === "totp"
                        ? raw.replace(/\D/g, "").slice(0, 6)
                        : raw;
                    form.send.SetCode({ code: cleaned });
                  }
                }}
                placeholder="Enter verification code"
                required
                value={() => form.value().code}
              />
            </Field>

            <label class={checkboxLabelClass}>
              <input
                checked={() => form.value().trustDevice}
                class={checkboxInputClass}
                disabled={form.running}
                onChange={(event) => {
                  if (event.currentTarget instanceof HTMLInputElement) {
                    form.send.SetTrustDevice({
                      trustDevice: event.currentTarget.checked,
                    });
                  }
                }}
                type="checkbox"
              />
              <span>Trust this device for 30 days</span>
            </label>

            <Button
              class={fullWidthClass}
              disabled={() =>
                form.running() || form.value().code.trim().length === 0
              }
              type="submit"
            >
              {() => (form.running() ? "Verifying..." : "Verify")}
            </Button>

            <Button
              class={fullWidthClass}
              disabled={form.running}
              onClick={() => form.send.ToggleMode()}
              variant="ghost"
            >
              {() =>
                form.value().mode === "totp"
                  ? "Use a backup code instead"
                  : "Use my authenticator app instead"
              }
            </Button>
          </form>

          <p class={footerClass}>
            <Link class={linkClass} to={loginRoute}>
              Back to sign in
            </Link>
          </p>
        </section>
      </div>
    );
  });
}
