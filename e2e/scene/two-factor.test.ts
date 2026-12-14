// @vitest-environment happy-dom
import { createHmac } from "node:crypto";

import { it } from "@effect/vitest";
import { Effect } from "effect";
import { label, role, text } from "sigil/test";
import { describe, expect } from "vitest";

import { acquireSceneDb, makeAppScene } from "./harness";

const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

const decodeBase32 = (input: string): Buffer => {
  const cleaned = input.toUpperCase().replace(/[^A-Z2-7]/g, "");
  let bits = 0;
  let value = 0;
  const bytes: Array<number> = [];

  for (const char of cleaned) {
    const index = BASE32_ALPHABET.indexOf(char);
    if (index === -1) {
      continue;
    }
    value = (value << 5) | index;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }

  return Buffer.from(bytes);
};

// RFC 6238 TOTP (HMAC-SHA1, 6 digits, 30-second step) matching Better Auth's
// twoFactor plugin defaults.
const generateTotp = (base32Secret: string, nowMs = Date.now()): string => {
  const counter = BigInt(Math.floor(nowMs / 1000 / 30));
  const counterBuf = Buffer.alloc(8);
  counterBuf.writeBigUInt64BE(counter);
  const digest = createHmac("sha1", decodeBase32(base32Secret))
    .update(counterBuf)
    .digest();
  const offset = (digest[digest.length - 1] ?? 0) & 0x0f;
  const binary =
    (((digest[offset] ?? 0) & 0x7f) << 24) |
    (((digest[offset + 1] ?? 0) & 0xff) << 16) |
    (((digest[offset + 2] ?? 0) & 0xff) << 8) |
    ((digest[offset + 3] ?? 0) & 0xff);
  return String(binary % 1_000_000).padStart(6, "0");
};

const signUpAndEnableTwoFactor = Effect.gen(function* () {
  const sceneDb = yield* acquireSceneDb();
  const password = "TwoFactor-Scene-Password-123!";
  const email = "twofactor-scene@gmail.com";
  const username = "twofactor_scene";

  const app = yield* makeAppScene({
    db: sceneDb,
    session: "better-auth",
    url: "/",
  });

  // Sign up via real Better Auth in-process endpoint (populates cookie jar + DB).
  const signupResponse = yield* Effect.promise(() =>
    globalThis.fetch("http://localhost:3000/api/auth/sign-up/email", {
      body: JSON.stringify({
        email,
        name: "TwoFactor Scene User",
        password,
        username,
      }),
      headers: { "content-type": "application/json" },
      method: "POST",
    }),
  );
  const signupBody = yield* Effect.promise(() => signupResponse.text());
  expect(signupResponse.status, signupBody).toBe(200);

  // Mark email verified and sign in via Better Auth to establish a real
  // session cookie in the in-memory cookie jar.
  yield* Effect.promise(() =>
    sceneDb.db
      .updateTable("user")
      .set({ emailVerified: true })
      .where("email", "=", email)
      .execute(),
  );
  const signInResponse = yield* Effect.promise(() =>
    globalThis.fetch("http://localhost:3000/api/auth/sign-in/email", {
      body: JSON.stringify({ email, password }),
      headers: { "content-type": "application/json" },
      method: "POST",
    }),
  );
  const signInBody = yield* Effect.promise(() => signInResponse.text());
  expect(signInResponse.status, signInBody).toBe(200);

  // Navigate to /account and enable 2FA through the real UI.
  const accountScene = yield* app.remount("/account");
  yield* accountScene.expect(role("button", { name: "Enable 2FA" }))
    .toBeVisible;
  yield* accountScene.click(role("button", { name: "Enable 2FA" }));

  const dialog = role("dialog");
  yield* accountScene.expect(dialog).toBeVisible;
  yield* accountScene.type(label(/Confirm your password/).in(dialog), password);
  yield* accountScene.click(role("button", { name: "Continue" }).in(dialog));

  // Read the rendered base32 secret from the <code> element in the QR dialog.
  yield* accountScene.expect(label(/6-digit authenticator code/).in(dialog))
    .toBeVisible;
  const secretEl = accountScene.root.querySelector("dialog code");
  const secret = secretEl?.textContent?.trim() ?? "";
  expect(secret.length).toBeGreaterThanOrEqual(16);

  const code = generateTotp(secret);
  yield* accountScene.type(
    label(/6-digit authenticator code/).in(dialog),
    code,
  );
  yield* accountScene.click(
    role("button", { name: "Verify & Enable" }).in(dialog),
  );

  // Backup codes step becomes visible inside the dialog after 2FA is enabled.
  yield* accountScene.expect(text(/Two-factor enabled/).in(dialog)).toBeVisible;
  const backupCodes = Array.from(
    accountScene.root.querySelectorAll("dialog div"),
  )
    .filter((node) => node.childElementCount === 0)
    .map((node) => node.textContent?.trim() ?? "")
    .filter((value) => /^[a-zA-Z0-9]{5}-[a-zA-Z0-9]{5}$/.test(value));
  expect(backupCodes.length).toBeGreaterThan(0);

  yield* accountScene.click(role("button", { name: "Done" }).in(dialog));

  // Sign out via the header Sign Out button.
  yield* accountScene.click(role("button", { name: "Sign Out" }));
  yield* accountScene.expect(text("Signed out")).toBeVisible;

  return { app, backupCodes, email, password, secret };
});

describe("Two-Factor Authentication (Sigil Scene)", () => {
  it.effect("signs in with a TOTP code after enabling 2FA", () =>
    Effect.gen(function* () {
      const { app, email, password, secret } = yield* signUpAndEnableTwoFactor;

      const loginScene = yield* app.remount("/login");
      yield* loginScene.type(label(/Email/), email);
      yield* loginScene.type(label(/Password/), password);
      yield* loginScene.click(role("button", { name: "Sign in" }));

      yield* loginScene.expectUrl("/two-factor");

      // Invalid TOTP code shows verification error.
      yield* loginScene.type(label("Authenticator code"), "000000");
      yield* loginScene.click(role("button", { name: "Verify" }));
      yield* loginScene.expect(text("Verification Failed")).toBeVisible;

      // Valid TOTP code completes sign-in.
      yield* loginScene.type(label("Authenticator code"), generateTotp(secret));
      yield* loginScene.click(role("button", { name: "Verify" }));

      yield* loginScene.expect(text("Signed in")).toBeVisible;
      yield* loginScene.expectUrl("/");
      yield* loginScene.expect(role("button", { name: "Sign Out" }))
        .toBeVisible;
    }),
  );

  it.effect(
    "signs in with a backup code when the authenticator code is unavailable",
    () =>
      Effect.gen(function* () {
        const { app, backupCodes, email, password } =
          yield* signUpAndEnableTwoFactor;

        const loginScene = yield* app.remount("/login");
        yield* loginScene.type(label(/Email/), email);
        yield* loginScene.type(label(/Password/), password);
        yield* loginScene.click(role("button", { name: "Sign in" }));

        yield* loginScene.expectUrl("/two-factor");

        yield* loginScene.click(role("button", { name: /Use a backup code/i }));
        yield* loginScene.type(label("Backup code"), backupCodes[0]!);
        yield* loginScene.click(role("button", { name: "Verify" }));

        yield* loginScene.expectUrl("/");
        yield* loginScene.expect(role("button", { name: "Sign Out" }))
          .toBeVisible;
      }),
  );
});
