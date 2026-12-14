/** @jsxImportSource @sigil/jsx */
import { Effect, Option, Schema } from "effect";
import { useMachine, valueMachine } from "sigil/machine";
import { Show } from "sigil/render";
import { Link, type Route, Router } from "sigil/router";
import {
  indexRoute,
  type loginRoute,
  signupRoute,
  twoFactorRoute,
} from "src/app/route-defs";
import { ToasterService } from "src/app/toaster";
import authClient from "src/lib/auth/client";
import { TwoFactorRedirectSchema } from "src/lib/auth/two-factor.schema";
import { css } from "src/styles/css";
import { Button, IconButton } from "src/ui/button";
import { Alert } from "src/ui/feedback";
import { Field, Input } from "src/ui/field";
import {
  IconEye,
  IconEyeOff,
  IconFingerprint,
  IconGithub,
  IconGoogle,
} from "src/ui/icons";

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
  display: "flex",
  flexDirection: "column",
  gap: 1,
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

const passwordRowClass = css.class({
  alignItems: "center",
  display: "flex",
  gap: 2,
  width: "full",
});

const fullWidthClass = css.class({
  width: "full",
});

const dividerRowClass = css.class({
  alignItems: "center",
  color: "$tone-500",
  display: "flex",
  fontSize: "xs",
  gap: 3,
  _dark: {
    color: "$tone-400",
  },
});

const dividerLineClass = css.class({
  backgroundColor: "$tone-200",
  flex: "1",
  height: "1px",
  _dark: {
    backgroundColor: "$tone-800",
  },
});

const socialGridClass = css.class({
  display: "grid",
  gap: 3,
  gridTemplateColumns: "1",
  sm: {
    gridTemplateColumns: "2",
  },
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

const LoginFormSchema = Schema.Struct({
  email: Schema.String,
  password: Schema.String,
  showPassword: Schema.Boolean,
});

const ErrorMessageSchema = Schema.NullOr(Schema.String);

const SocialProviderSchema = Schema.Literals(["github", "google"]);

const initialLoginError: string | null = null;

const loginErrorMachine = valueMachine({
  events: {
    Clear: {},
    Set: { message: Schema.String },
  },
  initial: initialLoginError,
  name: "login-error",
  on: {
    Clear: () => null,
    Set: (_, { message }) => message,
  },
  schema: ErrorMessageSchema,
});

const loginFormMachine = valueMachine({
  events: {
    SetEmail: { email: Schema.String },
    SetPassword: { password: Schema.String },
    TogglePassword: {},
  },
  initial: { email: "", password: "", showPassword: false },
  name: "login-form",
  on: {
    SetEmail: (state, { email }) => ({ ...state, email }),
    SetPassword: (state, { password }) => ({ ...state, password }),
    TogglePassword: (state) => ({
      ...state,
      showPassword: !state.showPassword,
    }),
  },
  schema: LoginFormSchema,
  task: {
    error: Schema.String,
    input: Schema.Struct({ redirect: Schema.String }),
    run: ({ input, value }) =>
      Effect.gen(function* () {
        const router = yield* Router;
        const toaster = yield* ToasterService;
        const email = value.email.trim();
        if (email.length === 0 || value.password.length === 0) {
          return yield* Effect.fail("Please enter your email and password.");
        }
        const response = yield* Effect.tryPromise({
          catch: (cause) =>
            cause instanceof Error ? cause.message : "Failed to sign in.",
          try: () =>
            authClient.signIn.email({
              callbackURL: input.redirect,
              email,
              password: value.password,
            }),
        });
        if (response.error) {
          return yield* Effect.fail(
            response.error.message || "Failed to sign in.",
          );
        }
        if (Schema.is(TwoFactorRedirectSchema)(response.data)) {
          yield* router.navigate(twoFactorRoute, { replace: true });
          return;
        }
        toaster.push({ kind: "success", title: "Signed in" });
        yield* router.invalidate;
        const parsed = router.parse(input.redirect);
        if (Option.isSome(parsed)) {
          yield* router.navigate(parsed.value.route, parsed.value);
          return;
        }
        yield* router.navigate(indexRoute, { replace: true });
      }),
    success: Schema.Void,
  },
});

const socialLoginMachine = valueMachine({
  name: "login-social",
  task: {
    error: Schema.String,
    input: Schema.Struct({
      provider: SocialProviderSchema,
      redirect: Schema.String,
    }),
    run: ({ input }) =>
      Effect.gen(function* () {
        const response = yield* Effect.tryPromise({
          catch: (cause) =>
            cause instanceof Error
              ? cause.message
              : `Failed to sign in with ${input.provider}.`,
          try: () =>
            authClient.signIn.social({
              callbackURL: input.redirect,
              provider: input.provider,
            }),
        });
        if (response.error) {
          return yield* Effect.fail(
            response.error.message ||
              `Failed to sign in with ${input.provider}.`,
          );
        }
      }),
    success: Schema.Void,
  },
});

const passkeyLoginMachine = valueMachine({
  name: "login-passkey",
  task: {
    error: Schema.String,
    input: Schema.Struct({ redirect: Schema.String }),
    run: ({ input }) =>
      Effect.gen(function* () {
        const router = yield* Router;
        const toaster = yield* ToasterService;
        const response = yield* Effect.tryPromise({
          catch: (cause) =>
            cause instanceof Error ? cause.message : "Passkey sign-in failed.",
          try: () => authClient.signIn.passkey({}),
        });
        if (response.error) {
          return yield* Effect.fail(
            response.error.message || "Passkey sign-in failed.",
          );
        }
        if (Schema.is(TwoFactorRedirectSchema)(response.data)) {
          yield* router.navigate(twoFactorRoute, { replace: true });
          return;
        }
        toaster.push({ kind: "success", title: "Signed in with passkey" });
        yield* router.invalidate;
        const parsed = router.parse(input.redirect);
        if (Option.isSome(parsed)) {
          yield* router.navigate(parsed.value.route, parsed.value);
          return;
        }
        yield* router.navigate(indexRoute, { replace: true });
      }),
    success: Schema.Void,
  },
});

export default function LoginPage(match: Route.MatchHandle<typeof loginRoute>) {
  return Effect.gen(function* () {
    const form = yield* useMachine(loginFormMachine);
    const social = yield* useMachine(socialLoginMachine);
    const passkey = yield* useMachine(passkeyLoginMachine);
    const localError = yield* useMachine(loginErrorMachine);

    const redirectTarget = () => match.search().redirect ?? "/";

    const activeError = () =>
      localError.value() ?? form.error() ?? social.error() ?? passkey.error();

    const busy = () => form.running() || social.running() || passkey.running();

    const handleSubmit = (event: SubmitEvent): void => {
      event.preventDefault();
      localError.send.Clear();
      social.reset();
      passkey.reset();
      form.run({ redirect: redirectTarget() });
    };

    const handleSocial = (provider: "github" | "google"): void => {
      localError.send.Clear();
      form.reset();
      passkey.reset();
      social.run({ provider, redirect: redirectTarget() });
    };

    const handlePasskey = (): void => {
      localError.send.Clear();
      form.reset();
      social.reset();
      passkey.run({ redirect: redirectTarget() });
    };

    return (
      <div class={pageClass}>
        <section class={cardClass}>
          <header class={headerClass}>
            <h1 class={titleClass}>Sign in</h1>
            <p class={subtitleClass}>
              Welcome back to ViteSakuga. Sign in to continue.
            </p>
          </header>

          <Show
            when={() => activeError() !== undefined && activeError() !== null}
          >
            {() => (
              <Alert status="error" title="Could Not Sign In">
                {() => activeError() ?? ""}
              </Alert>
            )}
          </Show>

          <form class={formClass} onSubmit={handleSubmit}>
            <Field htmlFor="login-email" label="Email" required>
              <Input
                autocomplete="email webauthn"
                disabled={busy}
                id="login-email"
                name="email"
                onInput={(event) => {
                  if (event.currentTarget instanceof HTMLInputElement) {
                    form.send.SetEmail({ email: event.currentTarget.value });
                  }
                }}
                placeholder="you@example.com"
                required
                type="email"
                value={() => form.value().email}
              />
            </Field>

            <Field htmlFor="login-password" label="Password" required>
              <div class={passwordRowClass}>
                <Input
                  autocomplete="current-password"
                  disabled={busy}
                  id="login-password"
                  name="password"
                  onInput={(event) => {
                    if (event.currentTarget instanceof HTMLInputElement) {
                      form.send.SetPassword({
                        password: event.currentTarget.value,
                      });
                    }
                  }}
                  required
                  type="password"
                  value={() => form.value().password}
                />
                <IconButton
                  aria-label="Toggle password visibility"
                  onClick={() => {
                    form.send.TogglePassword();
                    const input = document.getElementById("login-password");
                    if (input instanceof HTMLInputElement) {
                      input.type = form.value().showPassword
                        ? "text"
                        : "password";
                    }
                  }}
                  size="md"
                  variant="outline"
                >
                  {() =>
                    form.value().showPassword ? (
                      <IconEyeOff size={16} />
                    ) : (
                      <IconEye size={16} />
                    )
                  }
                </IconButton>
              </div>
            </Field>

            <Button class={fullWidthClass} disabled={busy} type="submit">
              {() => (form.running() ? "Signing in..." : "Sign in")}
            </Button>
          </form>

          <Button
            class={fullWidthClass}
            disabled={busy}
            onClick={handlePasskey}
            variant="outline"
          >
            <IconFingerprint size={16} />
            {() =>
              passkey.running()
                ? "Waiting for passkey..."
                : "Sign in with passkey"
            }
          </Button>

          <div class={dividerRowClass}>
            <span class={dividerLineClass} />
            <span>or continue with</span>
            <span class={dividerLineClass} />
          </div>

          <div class={socialGridClass}>
            <Button
              disabled={busy}
              onClick={() => handleSocial("github")}
              variant="outline"
            >
              <IconGithub size={16} />
              GitHub
            </Button>
            <Button
              disabled={busy}
              onClick={() => handleSocial("google")}
              variant="outline"
            >
              <IconGoogle size={16} />
              Google
            </Button>
          </div>

          <p class={footerClass}>
            Don&apos;t have an account?{" "}
            <Link
              class={linkClass}
              search={() =>
                match.search().redirect !== undefined
                  ? { redirect: match.search().redirect }
                  : {}
              }
              to={signupRoute}
            >
              Sign up
            </Link>
          </p>
        </section>
      </div>
    );
  });
}
