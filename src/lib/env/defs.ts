import { Config, ConfigProvider, Effect, Redacted, Schema } from "effect";

import { getApplicationStageConfig } from "./stage-config";

/**
 * Shared environment schemas and loaders, without any module-level side
 * effects. App entry points (`env/server.ts`, `env/client.ts`) and the
 * drizzle CLI all validate against the same definitions, so a stage never
 * bypasses the schema.
 */

const nonEmpty = (name: string) =>
  Schema.String.pipe(
    Schema.check(
      Schema.isMinLength(1, {
        message: `${name} must not be empty`,
      }),
    ),
  );

const secret = (name: string, minLength: number) =>
  Schema.RedactedFromValue(
    Schema.String.pipe(
      Schema.check(
        Schema.isMinLength(minLength, {
          message:
            minLength === 1
              ? `${name} must not be empty`
              : `${name} must be at least ${minLength} characters`,
        }),
      ),
    ),
  );

const parseWith = <A>(
  label: string,
  config: Config.Config<A>,
  // oxlint-disable-next-line anti-slop/no-unknown-parameters -- parseWith is the raw env I/O boundary; it must accept arbitrary provider input.
  source: unknown,
): A => {
  try {
    return Effect.runSync(config.parse(ConfigProvider.fromUnknown(source)));
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    throw new Error(`Invalid ${label} environment.\n${detail}`, {
      cause: error,
    });
  }
};

const decodeWith = <S extends Schema.ConstraintDecoder<unknown>>(
  label: string,
  schema: S,
  // oxlint-disable-next-line anti-slop/no-unknown-parameters -- decodeWith is the raw env decoding boundary; it must accept arbitrary unknown values.
  value: unknown,
): S["Type"] => {
  try {
    return Schema.decodeUnknownSync(schema)(value);
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    throw new Error(`Invalid ${label} environment.\n${detail}`, {
      cause: error,
    });
  }
};

// ---- Server environment ----

const serverEnvConfig = Config.all({
  BETTER_AUTH_SECRET: Config.String("BETTER_AUTH_SECRET"),
  CLOUDFLARE_ACCESS_KEY: Config.String("CLOUDFLARE_ACCESS_KEY"),
  CLOUDFLARE_BUCKET: Config.String("CLOUDFLARE_BUCKET"),
  CLOUDFLARE_R2: Config.String("CLOUDFLARE_R2"),
  CLOUDFLARE_SECRET_KEY: Config.String("CLOUDFLARE_SECRET_KEY"),
  DATABASE_URL: Config.String("DATABASE_URL"),
  GITHUB_CLIENT_ID: Config.String("GITHUB_CLIENT_ID").pipe(
    Config.withDefault(""),
  ),
  GITHUB_CLIENT_SECRET: Config.String("GITHUB_CLIENT_SECRET").pipe(
    Config.withDefault(""),
  ),
  GOOGLE_CLIENT_ID: Config.String("GOOGLE_CLIENT_ID").pipe(
    Config.withDefault(""),
  ),
  GOOGLE_CLIENT_SECRET: Config.String("GOOGLE_CLIENT_SECRET").pipe(
    Config.withDefault(""),
  ),
  RESEND_API_KEY: Config.String("RESEND_API_KEY").pipe(Config.withDefault("")),
  VITE_CLOUDFLARE_R2_PUBLIC_URL: Config.String("VITE_CLOUDFLARE_R2_PUBLIC_URL"),
  EMAIL_FROM: Config.String("EMAIL_FROM").pipe(Config.withDefault("")),
  NODE_ENV: Config.String("NODE_ENV"),
  TURNSTILE_SECRET: Config.String("TURNSTILE_SECRET").pipe(
    Config.withDefault(""),
  ),
  TURNSTILE_SITEKEY: Config.String("TURNSTILE_SITEKEY").pipe(
    Config.withDefault(""),
  ),
  VITE_BASE_URL: Config.String("VITE_BASE_URL"),
});

const serverEnvSchema = (requireOAuth: boolean) =>
  Schema.Struct({
    BETTER_AUTH_SECRET: secret("BETTER_AUTH_SECRET", 32),
    CLOUDFLARE_ACCESS_KEY: secret("CLOUDFLARE_ACCESS_KEY", 1),
    CLOUDFLARE_BUCKET: nonEmpty("CLOUDFLARE_BUCKET"),
    CLOUDFLARE_R2: nonEmpty("CLOUDFLARE_R2"),
    CLOUDFLARE_SECRET_KEY: secret("CLOUDFLARE_SECRET_KEY", 1),
    DATABASE_URL: nonEmpty("DATABASE_URL"),
    GITHUB_CLIENT_ID: requireOAuth
      ? nonEmpty("GITHUB_CLIENT_ID")
      : Schema.String,
    GITHUB_CLIENT_SECRET: requireOAuth
      ? secret("GITHUB_CLIENT_SECRET", 1)
      : Schema.RedactedFromValue(Schema.String),
    GOOGLE_CLIENT_ID: requireOAuth
      ? nonEmpty("GOOGLE_CLIENT_ID")
      : Schema.String,
    GOOGLE_CLIENT_SECRET: requireOAuth
      ? secret("GOOGLE_CLIENT_SECRET", 1)
      : Schema.RedactedFromValue(Schema.String),
    EMAIL_FROM: Schema.String,
    NODE_ENV: Schema.Literals(["development", "production", "test"]),
    RESEND_API_KEY: Schema.RedactedFromValue(Schema.String),
    // Optional in every stage: the captcha plugin is only enabled when the
    // secret is actually configured (see auth/index.ts). Kept as a Redacted
    // secret so it is never logged.
    TURNSTILE_SECRET: Schema.RedactedFromValue(Schema.String),
    TURNSTILE_SITEKEY: Schema.String,
    VITE_BASE_URL: nonEmpty("VITE_BASE_URL"),
    VITE_CLOUDFLARE_R2_PUBLIC_URL: nonEmpty("VITE_CLOUDFLARE_R2_PUBLIC_URL"),
  });

export type ServerEnv = {
  readonly BETTER_AUTH_SECRET: Redacted.Redacted<string>;
  readonly CLOUDFLARE_ACCESS_KEY: Redacted.Redacted<string>;
  readonly CLOUDFLARE_BUCKET: string;
  readonly CLOUDFLARE_R2: string;
  readonly VITE_CLOUDFLARE_R2_PUBLIC_URL: string;
  readonly CLOUDFLARE_SECRET_KEY: Redacted.Redacted<string>;
  readonly DATABASE_URL: string;
  readonly GITHUB_CLIENT_ID: string;
  readonly GITHUB_CLIENT_SECRET: Redacted.Redacted<string>;
  readonly GOOGLE_CLIENT_ID: string;
  readonly GOOGLE_CLIENT_SECRET: Redacted.Redacted<string>;
  readonly EMAIL_FROM: string;
  readonly NODE_ENV: "development" | "production" | "test";
  readonly RESEND_API_KEY: Redacted.Redacted<string>;
  readonly TURNSTILE_SECRET: Redacted.Redacted<string>;
  readonly TURNSTILE_SITEKEY: string;
  readonly VITE_BASE_URL: string;
};

export const loadServerEnv = (
  source: Readonly<Record<string, string | undefined>> = process.env,
): ServerEnv => {
  const raw = parseWith("server", serverEnvConfig, source);
  // OAuth credentials are required in production, optional (may be empty) in
  // development/test where local and e2e configs do not set them.
  const schema = serverEnvSchema(raw.NODE_ENV === "production");
  return decodeWith("server", schema, raw);
};

// ---- Client environment ----

type ClientEnvSource = Readonly<{
  readonly BASE_URL?: string;
  readonly DEV?: boolean;
  readonly MODE?: string;
  readonly PROD?: boolean;
  readonly SSR?: boolean;
  readonly VITE_BASE_URL?: string | undefined;
  readonly VITE_CLOUDFLARE_R2_PUBLIC_URL?: string | undefined;
  readonly VITE_GOOGLE_CLIENT_ID?: string | undefined;
  readonly VITE_TURNSTILE_REQUIRED?: string | undefined;
  readonly VITE_TURNSTILE_SITEKEY?: string | undefined;
}>;

const clientEnvConfig = Config.all({
  BASE_URL: Config.String("BASE_URL"),
  DEV: Config.Boolean("DEV"),
  MODE: Config.String("MODE"),
  PROD: Config.Boolean("PROD"),
  SSR: Config.Boolean("SSR"),
  VITE_BASE_URL: Config.String("VITE_BASE_URL"),
  VITE_CLOUDFLARE_R2_PUBLIC_URL: Config.String("VITE_CLOUDFLARE_R2_PUBLIC_URL"),
  // Public Google OAuth client ID. Empty unless Google social login has been
  // provisioned; the login/signup Google button only renders when set.
  VITE_GOOGLE_CLIENT_ID: Config.String("VITE_GOOGLE_CLIENT_ID").pipe(
    Config.withDefault(""),
  ),
  VITE_TURNSTILE_SITEKEY: Config.String("VITE_TURNSTILE_SITEKEY").pipe(
    Config.withDefault(""),
  ),
  // "1" in stages where Better Auth verifies the captcha token server-side
  // (deployed dev/prod: the Alchemy worker binds TURNSTILE_SECRET and runs
  // with NODE_ENV=production). Local `pnpm run dev` / `dev:local` scripts
  // override it to "0" so the widget is not mounted and forms submit without
  // waiting on a challenge the server would ignore anyway.
  VITE_TURNSTILE_REQUIRED: Config.String("VITE_TURNSTILE_REQUIRED").pipe(
    Config.withDefault(""),
  ),
});

const clientEnvSchema = Schema.Struct({
  BASE_URL: Schema.String,
  DEV: Schema.Boolean,
  MODE: Schema.Literals(["development", "production", "test"]),
  PROD: Schema.Boolean,
  SSR: Schema.Boolean,
  VITE_BASE_URL: nonEmpty("VITE_BASE_URL"),
  VITE_CLOUDFLARE_R2_PUBLIC_URL: nonEmpty("VITE_CLOUDFLARE_R2_PUBLIC_URL"),
  VITE_GOOGLE_CLIENT_ID: Schema.String,
  // Empty in environments without Turnstile; render the widget only when set.
  VITE_TURNSTILE_SITEKEY: Schema.String,
  // Empty/"0"/"false" disables the client widget (captcha not verified in the
  // local dev/test stages).
  VITE_TURNSTILE_REQUIRED: Schema.String,
});

export const loadClientEnv = (source: ClientEnvSource) => {
  const stageConfig = getApplicationStageConfig(source.MODE ?? "development");
  const stageSource = {
    ...source,
    VITE_BASE_URL:
      source.DEV === true
        ? source.VITE_BASE_URL || stageConfig.appUrl
        : stageConfig.appUrl,
    VITE_CLOUDFLARE_R2_PUBLIC_URL:
      source.DEV === true
        ? source.VITE_CLOUDFLARE_R2_PUBLIC_URL || stageConfig.mediaUrl
        : stageConfig.mediaUrl,
  };
  const raw = parseWith("client", clientEnvConfig, stageSource);
  return decodeWith("client", clientEnvSchema, raw);
};

// ---- Infrastructure environment ----

export const databaseDriverSchema = Schema.Literals([
  "neon",
  "local",
  "e2e",
  "pglite",
]);

export type DatabaseDriver = Schema.Schema.Type<typeof databaseDriverSchema>;

const infraEnvSchema = Schema.Struct({
  DATABASE_DRIVER: Schema.optionalKey(
    Schema.Union([databaseDriverSchema, Schema.Literal("")]),
  ),
  OTEL_EXPORTER_OTLP_ENDPOINT: Schema.optionalKey(Schema.String),
  SEED_DB: Schema.optionalKey(Schema.String),
});

export type InfraEnv = {
  /**
   * Which database backend the process talks to: `"local"` (developer Docker
   * Postgres), `"e2e"` (Playwright webServer pointing at the same Postgres),
   * `"pglite"` (in-memory instance for service tests), or `"neon"` (deployed
   * Neon serverless, the default when unset).
   */
  readonly databaseDriver: DatabaseDriver;
  /**
   * OTLP collector endpoint for traces and logs; `undefined` disables the
   * OpenTelemetry layers entirely (a Worker has no reachable default).
   */
  readonly otlpEndpoint: string | undefined;
  /** Opt-in switch for the drizzle-kit seed CLI (`SEED_DB=true`). */
  readonly seedDatabase: boolean;
};

const optionalString = (value: string | undefined): string | undefined =>
  value === undefined || value.length === 0 ? undefined : value;

/**
 * Boot-time infrastructure flags. Unlike the app envs above, these are read
 * before any Effect runtime exists (module-scope driver selection, tracing
 * setup, the drizzle-kit seed CLI), so they are loaded synchronously. Kept
 * here so this file remains the single inventory of every environment variable
 * the app reads.
 */
export const loadInfraEnv = (
  source: Readonly<Record<string, string | undefined>> = process.env,
): InfraEnv => {
  const raw = decodeWith("infra", infraEnvSchema, source);
  const databaseDriver: DatabaseDriver =
    raw.DATABASE_DRIVER === undefined || raw.DATABASE_DRIVER === ""
      ? "neon"
      : raw.DATABASE_DRIVER;
  return {
    databaseDriver,
    otlpEndpoint: optionalString(raw.OTEL_EXPORTER_OTLP_ENDPOINT),
    seedDatabase: raw.SEED_DB === "true",
  };
};
