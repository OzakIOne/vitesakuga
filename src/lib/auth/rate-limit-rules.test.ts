import { PGlite } from "@electric-sql/pglite";
import { Kysely } from "kysely";
import { expect, it } from "vitest";

import type { DB } from "../db/kysely";
import { PGliteDialect } from "../db/pglite-driver";
import { makeAuth } from "./index";

it("targets only endpoints the auth instance exposes", async () => {
  const pg = await PGlite.create("memory://");
  try {
    const auth = makeAuth({
      db: new Kysely<DB>({ dialect: new PGliteDialect(pg) }),
      sendVerificationOTP: () => Promise.resolve(),
    });
    const endpointPaths = new Set(
      Object.values(auth.api).map((endpoint) => endpoint.path),
    );
    const ruledPaths = Object.keys(auth.options.rateLimit.customRules);

    expect(ruledPaths).toEqual(
      expect.arrayContaining([
        "/change-password",
        "/email-otp/verify-email",
        "/sign-in/username",
        "/two-factor/verify-backup-code",
      ]),
    );
    expect(ruledPaths.filter((path) => !endpointPaths.has(path))).toEqual([]);
  } finally {
    await pg.close();
  }
});
