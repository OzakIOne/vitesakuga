/** @jsxImportSource @sigil/jsx */
import { passwordStrength } from "check-password-strength";
import { Effect, Option, Schema } from "effect";
import { useMachine, valueMachine } from "sigil/machine";
import { Show } from "sigil/render";
import { Link, type Route, Router } from "sigil/router";
import { indexRoute, loginRoute, type signupRoute } from "src/app/route-defs";
import { ToasterService } from "src/app/toaster";
import authClient from "src/lib/auth/client";
import {
  EMAIL_DOMAIN_POLICY_MESSAGE,
  isAllowedSignupEmail,
} from "src/lib/auth/email-policy";
import {
  assessPassword,
  MIN_PASSWORD_LENGTH,
  PASSWORD_STRENGTH_OPTIONS,
} from "src/lib/auth/password-policy";
import { css } from "src/styles/css";
import { Button, IconButton } from "src/ui/button";
import { Alert } from "src/ui/feedback";
import { Field, Input } from "src/ui/field";
import { IconEye, IconEyeOff, IconGithub, IconGoogle } from "src/ui/icons";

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

const strengthBoxClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: 1,
  marginTop: 1,
});

const strengthBarsClass = css.class({
  display: "grid",
  gap: 1,
  gridTemplateColumns: "4",
});

const strengthBarTrackClass = css.class({
  backgroundColor: "$tone-200",
  borderRadius: "full",
  height: 1,
  _dark: {
    backgroundColor: "$tone-700",
  },
});

const strengthBarWeakClass = css.class({
  backgroundColor: "$danger-500",
  borderRadius: "full",
  height: 1,
});

const strengthBarFairClass = css.class({
  backgroundColor: "$warning-500",
  borderRadius: "full",
  height: 1,
});

const strengthBarGoodClass = css.class({
  backgroundColor: "$accent-500",
  borderRadius: "full",
  height: 1,
});

const strengthBarStrongClass = css.class({
  backgroundColor: "$success-500",
  borderRadius: "full",
  height: 1,
});

const strengthLabelClass = css.class({
  color: "$tone-600",
  fontSize: "xs",
  _dark: {
    color: "$tone-400",
  },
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

const verifyActionsClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: 2,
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

const SignupStateSchema = Schema.Struct({
  confirmPassword: Schema.String,
  email: Schema.String,
  name: Schema.String,
  otp: Schema.String,
  password: Schema.String,
  showPassword: Schema.Boolean,
  step: Schema.Literals(["register", "verify"]),
});

const SocialProviderSchema = Schema.Literals(["github", "google"]);

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const signupFormMachine = valueMachine({
  events: {
    BackToRegister: {},
    GoToVerify: {},
    SetConfirmPassword: { confirmPassword: Schema.String },
    SetEmail: { email: Schema.String },
    SetName: { name: Schema.String },
    SetOtp: { otp: Schema.String },
    SetPassword: { password: Schema.String },
    TogglePassword: {},
  },
  initial: {
    confirmPassword: "",
    email: "",
    name: "",
    otp: "",
    password: "",
    showPassword: false,
    step: "register" as const,
  },
  name: "signup-form",
  on: {
    BackToRegister: (state) => ({
      ...state,
      otp: "",
      step: "register" as const,
    }),
    GoToVerify: (state) => ({ ...state, step: "verify" as const }),
    SetConfirmPassword: (state, { confirmPassword }) => ({
      ...state,
      confirmPassword,
    }),
    SetEmail: (state, { email }) => ({ ...state, email }),
    SetName: (state, { name }) => ({ ...state, name }),
    SetOtp: (state, { otp }) => ({ ...state, otp }),
    SetPassword: (state, { password }) => ({ ...state, password }),
    TogglePassword: (state) => ({
      ...state,
      showPassword: !state.showPassword,
    }),
  },
  schema: SignupStateSchema,
  task: {
    error: Schema.String,
    input: Schema.Struct({ redirect: Schema.String }),
    run: ({ input, value }) =>
      Effect.gen(function* () {
        const router = yield* Router;
        const toaster = yield* ToasterService;
        const name = value.name.trim();
        const email = value.email.trim();
        if (name.length < 3) {
          return yield* Effect.fail("Username must be at least 3 characters.");
        }
        if (!EMAIL_PATTERN.test(email)) {
          return yield* Effect.fail("Please enter a valid email address.");
        }
        if (!isAllowedSignupEmail(email)) {
          return yield* Effect.fail(EMAIL_DOMAIN_POLICY_MESSAGE);
        }
        const assessment = assessPassword(value.password);
        if (!assessment.ok) {
          return yield* Effect.fail(assessment.reason);
        }
        if (value.password !== value.confirmPassword) {
          return yield* Effect.fail("Passwords do not match.");
        }
        const response = yield* Effect.tryPromise({
          catch: (cause) =>
            cause instanceof Error
              ? cause.message
              : "Failed to create account.",
          try: () =>
            authClient.signUp.email({
              callbackURL: input.redirect,
              email,
              name,
              password: value.password,
            }),
        });
        if (response.error) {
          return yield* Effect.fail(
            response.error.message || "Failed to create account.",
          );
        }
        if (response.data?.user?.emailVerified) {
          toaster.push({ kind: "success", title: "Account created" });
          yield* router.invalidate;
          const parsed = router.parse(input.redirect);
          if (Option.isSome(parsed)) {
            yield* router.navigate(parsed.value.route, parsed.value);
            return "verified" as const;
          }
          yield* router.navigate(indexRoute, { replace: true });
          return "verified" as const;
        }
        toaster.push({
          description: `We sent a verification code to ${email}.`,
          kind: "info",
          title: "Check your email",
        });
        return "needs-otp" as const;
      }),
    success: Schema.Literals(["verified", "needs-otp"]),
  },
});

const verifyOtpMachine = valueMachine({
  name: "signup-verify-otp",
  task: {
    error: Schema.String,
    input: Schema.Struct({
      email: Schema.String,
      otp: Schema.String,
      redirect: Schema.String,
    }),
    run: ({ input }) =>
      Effect.gen(function* () {
        const router = yield* Router;
        const toaster = yield* ToasterService;
        const code = input.otp.trim();
        if (code.length === 0) {
          return yield* Effect.fail(
            "Enter the verification code from your email.",
          );
        }
        const response = yield* Effect.tryPromise({
          catch: (cause) =>
            cause instanceof Error ? cause.message : "Failed to verify email.",
          try: () =>
            authClient.emailOtp.verifyEmail({
              email: input.email,
              otp: code,
            }),
        });
        if (response.error) {
          return yield* Effect.fail(
            response.error.message || "Failed to verify email.",
          );
        }
        toaster.push({ kind: "success", title: "Email verified" });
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

const resendOtpMachine = valueMachine({
  name: "signup-resend-otp",
  task: {
    error: Schema.String,
    input: Schema.Struct({ email: Schema.String }),
    run: ({ input }) =>
      Effect.gen(function* () {
        const toaster = yield* ToasterService;
        const response = yield* Effect.tryPromise({
          catch: (cause) =>
            cause instanceof Error
              ? cause.message
              : "Failed to resend verification code.",
          try: () =>
            authClient.emailOtp.sendVerificationOtp({
              email: input.email,
              type: "email-verification",
            }),
        });
        if (response.error) {
          return yield* Effect.fail(
            response.error.message || "Failed to resend verification code.",
          );
        }
        toaster.push({
          description: `A new verification code was sent to ${input.email}.`,
          kind: "success",
          title: "Verification code sent",
        });
      }),
    success: Schema.Void,
  },
});

const socialSignupMachine = valueMachine({
  name: "signup-social",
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
              : `Failed to sign up with ${input.provider}.`,
          try: () =>
            authClient.signIn.social({
              callbackURL: input.redirect,
              provider: input.provider,
            }),
        });
        if (response.error) {
          return yield* Effect.fail(
            response.error.message ||
              `Failed to sign up with ${input.provider}.`,
          );
        }
      }),
    success: Schema.Void,
  },
});

const strengthBarClassFor = (levelId: number, index: number): string => {
  if (index > levelId) {
    return strengthBarTrackClass;
  }
  if (levelId === 0) return strengthBarWeakClass;
  if (levelId === 1) return strengthBarFairClass;
  if (levelId === 2) return strengthBarGoodClass;
  return strengthBarStrongClass;
};

export default function SignupPage(
  match: Route.MatchHandle<typeof signupRoute>,
) {
  return Effect.gen(function* () {
    const form = yield* useMachine(signupFormMachine);
    const verifyOtp = yield* useMachine(verifyOtpMachine);
    const resendOtp = yield* useMachine(resendOtpMachine);
    const social = yield* useMachine(socialSignupMachine);

    const redirectTarget = () => match.search().redirect ?? "/";

    const isVerifyStep = () =>
      form.value().step === "verify" || form.result() === "needs-otp";

    const passwordFeedback = () => {
      const pwd = form.value().password;
      const result = passwordStrength(pwd, PASSWORD_STRENGTH_OPTIONS);
      const assessment = assessPassword(pwd);
      const label =
        result.value.charAt(0).toUpperCase() + result.value.slice(1);
      return {
        assessment,
        id: result.id,
        label,
      };
    };

    const activeError = () =>
      form.error() ?? verifyOtp.error() ?? resendOtp.error() ?? social.error();

    const busy = () =>
      form.running() ||
      verifyOtp.running() ||
      resendOtp.running() ||
      social.running();

    const handleRegisterSubmit = (event: SubmitEvent): void => {
      event.preventDefault();
      social.reset();
      verifyOtp.reset();
      resendOtp.reset();
      form.run({ redirect: redirectTarget() });
    };

    const handleVerifySubmit = (event: SubmitEvent): void => {
      event.preventDefault();
      resendOtp.reset();
      verifyOtp.run({
        email: form.value().email.trim(),
        otp: form.value().otp,
        redirect: redirectTarget(),
      });
    };

    const handleResend = (): void => {
      verifyOtp.reset();
      resendOtp.run({ email: form.value().email.trim() });
    };

    const handleSocial = (provider: "github" | "google"): void => {
      form.reset();
      social.run({ provider, redirect: redirectTarget() });
    };

    return (
      <div class={pageClass}>
        <section class={cardClass}>
          <Show
            fallback={
              <div class={formClass}>
                <header class={headerClass}>
                  <h1 class={titleClass}>Create an account</h1>
                  <p class={subtitleClass}>
                    Join ViteSakuga to upload, tag, and organize animation
                    clips.
                  </p>
                </header>

                <Show when={() => activeError() !== undefined}>
                  {() => (
                    <Alert status="error" title="Could Not Create Account">
                      {() => activeError() ?? ""}
                    </Alert>
                  )}
                </Show>

                <form class={formClass} onSubmit={handleRegisterSubmit}>
                  <Field
                    helper="At least 3 characters."
                    htmlFor="signup-name"
                    label="Username"
                    required
                  >
                    <Input
                      autocomplete="username"
                      disabled={busy}
                      id="signup-name"
                      name="name"
                      onInput={(event) => {
                        if (event.currentTarget instanceof HTMLInputElement) {
                          form.send.SetName({
                            name: event.currentTarget.value,
                          });
                        }
                      }}
                      placeholder="your_username"
                      required
                      value={() => form.value().name}
                    />
                  </Field>

                  <Field htmlFor="signup-email" label="Email" required>
                    <Input
                      autocomplete="email"
                      disabled={busy}
                      id="signup-email"
                      name="email"
                      onInput={(event) => {
                        if (event.currentTarget instanceof HTMLInputElement) {
                          form.send.SetEmail({
                            email: event.currentTarget.value,
                          });
                        }
                      }}
                      placeholder="you@example.com"
                      required
                      type="email"
                      value={() => form.value().email}
                    />
                  </Field>

                  <Field
                    helper={`Minimum ${MIN_PASSWORD_LENGTH} characters mixing lowercase, uppercase, digits, or symbols.`}
                    htmlFor="signup-password"
                    label="Password"
                    required
                  >
                    <div class={passwordRowClass}>
                      <Input
                        autocomplete="new-password"
                        disabled={busy}
                        id="signup-password"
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
                          const input =
                            document.getElementById("signup-password");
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

                    <Show when={() => form.value().password.length > 0}>
                      {() => (
                        <div class={strengthBoxClass}>
                          <div class={strengthBarsClass}>
                            <span
                              class={() =>
                                strengthBarClassFor(passwordFeedback().id, 0)
                              }
                            />
                            <span
                              class={() =>
                                strengthBarClassFor(passwordFeedback().id, 1)
                              }
                            />
                            <span
                              class={() =>
                                strengthBarClassFor(passwordFeedback().id, 2)
                              }
                            />
                            <span
                              class={() =>
                                strengthBarClassFor(passwordFeedback().id, 3)
                              }
                            />
                          </div>
                          <span class={strengthLabelClass}>
                            {() => {
                              const fb = passwordFeedback();
                              return fb.assessment.ok
                                ? `Password strength: ${fb.label}`
                                : `Password strength: ${fb.label} — ${fb.assessment.reason}`;
                            }}
                          </span>
                        </div>
                      )}
                    </Show>
                  </Field>

                  <Field
                    error={() =>
                      form.value().confirmPassword.length > 0 &&
                      form.value().confirmPassword !== form.value().password
                        ? "Passwords do not match"
                        : undefined
                    }
                    htmlFor="signup-confirm-password"
                    label="Confirm password"
                    required
                  >
                    <Input
                      autocomplete="new-password"
                      disabled={busy}
                      id="signup-confirm-password"
                      name="confirm_password"
                      onInput={(event) => {
                        if (event.currentTarget instanceof HTMLInputElement) {
                          form.send.SetConfirmPassword({
                            confirmPassword: event.currentTarget.value,
                          });
                        }
                      }}
                      required
                      type="password"
                      value={() => form.value().confirmPassword}
                    />
                  </Field>

                  <Button class={fullWidthClass} disabled={busy} type="submit">
                    {() => (form.running() ? "Creating account..." : "Sign up")}
                  </Button>
                </form>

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
                  Already have an account?{" "}
                  <Link
                    class={linkClass}
                    search={() =>
                      match.search().redirect !== undefined
                        ? { redirect: match.search().redirect }
                        : {}
                    }
                    to={loginRoute}
                  >
                    Sign in
                  </Link>
                </p>
              </div>
            }
            when={isVerifyStep}
          >
            {() => (
              <div class={formClass}>
                <header class={headerClass}>
                  <h1 class={titleClass}>Verify your email</h1>
                  <p class={subtitleClass}>
                    {() =>
                      `Enter the verification code sent to ${form.value().email.trim()}.`
                    }
                  </p>
                </header>

                <Show when={() => activeError() !== undefined}>
                  {() => (
                    <Alert status="error" title="Verification Failed">
                      {() => activeError() ?? ""}
                    </Alert>
                  )}
                </Show>

                <form class={formClass} onSubmit={handleVerifySubmit}>
                  <Field
                    htmlFor="signup-otp"
                    label="Verification code"
                    required
                  >
                    <Input
                      autocomplete="one-time-code"
                      disabled={busy}
                      id="signup-otp"
                      name="otp"
                      onInput={(event) => {
                        if (event.currentTarget instanceof HTMLInputElement) {
                          form.send.SetOtp({ otp: event.currentTarget.value });
                        }
                      }}
                      placeholder="Enter code"
                      required
                      value={() => form.value().otp}
                    />
                  </Field>

                  <div class={verifyActionsClass}>
                    <Button
                      class={fullWidthClass}
                      disabled={busy}
                      type="submit"
                    >
                      {() =>
                        verifyOtp.running() ? "Verifying..." : "Verify email"
                      }
                    </Button>
                    <Button
                      class={fullWidthClass}
                      disabled={busy}
                      onClick={handleResend}
                      variant="outline"
                    >
                      {() =>
                        resendOtp.running()
                          ? "Sending code..."
                          : "Resend verification code"
                      }
                    </Button>
                    <Button
                      class={fullWidthClass}
                      disabled={busy}
                      onClick={() => {
                        verifyOtp.reset();
                        resendOtp.reset();
                        form.send.BackToRegister();
                      }}
                      variant="ghost"
                    >
                      Use a different email
                    </Button>
                  </div>
                </form>
              </div>
            )}
          </Show>
        </section>
      </div>
    );
  });
}
