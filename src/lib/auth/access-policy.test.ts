import { assert, describe, it } from "@effect/vitest";
import { Context, Data, Effect, Exit, Layer, Schema, Tracer } from "effect";

import { ForbiddenError } from "../errors";
import { audit, enforce, make } from "./access-policy";

const User = Schema.TaggedStruct("User", {
  admin: Schema.Boolean,
  id: Schema.String,
});
const Robot = Schema.TaggedStruct("Robot", { name: Schema.String });
const Actor = Schema.Union([User, Robot]);

const DENIAL_MESSAGE = "Not allowed.";

const Access = make({
  actor: Actor,
  denialMessage: DENIAL_MESSAGE,
  key: "vitesakuga/access-policy/test/Access",
});

const alice = User.make({ admin: false, id: "alice" });
const admin = User.make({ admin: true, id: "root" });
const robot = Robot.make({ name: "cron" });

class Documents extends Context.Service<
  Documents,
  { readonly ownerOf: (documentId: string) => Effect.Effect<string> }
>()("vitesakuga/access-policy/test/Documents") {
  static readonly layerTest = Layer.succeed(Documents)({
    ownerOf: (documentId) =>
      Effect.succeed(documentId === "doc-of-alice" ? "alice" : "bob"),
  });
}

class DocumentNotFound extends Data.TaggedError("DocumentNotFound")<{
  readonly documentId: string;
}> {}

const DocumentPolicy = {
  administer: Access.policy(
    "document:administer",
    (actor) => actor._tag === "User" && actor.admin,
  ),
  edit: (documentId: string) =>
    Access.policyEffect("document:edit", (actor) =>
      Effect.map(
        Documents.use((documents) => documents.ownerOf(documentId)),
        (owner) => actor._tag === "User" && actor.id === owner,
      ),
    ),
  manage: Access.policy("document:manage", (actor) => actor._tag === "User"),
  read: (documentId: string) =>
    Access.policy(
      "document:read",
      Effect.gen(function* () {
        const actor = yield* Access.currentActor;
        if (actor._tag !== "User") return false;
        const owner = yield* Documents.use((documents) =>
          documents.ownerOf(documentId),
        );
        return actor.admin || actor.id === owner;
      }),
    ),
};

const editDocument = Effect.fn("editDocument")(function* (documentId: string) {
  yield* DocumentPolicy.edit(documentId).pipe(
    Access.denyAs(() => new DocumentNotFound({ documentId })),
  );
  return `edited ${documentId}`;
}, Access.withPolicy(DocumentPolicy.manage));

describe("access policy", () => {
  it.effect("allows what a policy allows and denies the rest", () =>
    Effect.gen(function* () {
      const managed = yield* DocumentPolicy.manage.pipe(
        Access.provide(alice),
        Effect.exit,
      );
      assert.isTrue(Exit.isSuccess(managed));
      const denied = yield* DocumentPolicy.manage.pipe(
        Access.provide(robot),
        Effect.flip,
      );
      assert.instanceOf(denied, ForbiddenError);
      assert.strictEqual(denied.message, DENIAL_MESSAGE);
    }),
  );

  it.effect("decides with an effect that reads the current actor", () =>
    Effect.gen(function* () {
      const decisions = yield* Effect.forEach([alice, admin, robot], (actor) =>
        DocumentPolicy.read("doc-of-bob").pipe(
          Effect.as("allow" as const),
          Effect.catchIf(Schema.is(ForbiddenError), () =>
            Effect.succeed("deny" as const),
          ),
          Access.provide(actor),
        ),
      );
      assert.deepStrictEqual(decisions, ["deny", "allow", "deny"]);
    }).pipe(Effect.provide(Documents.layerTest)),
  );

  it.effect(
    "denies a resource owned by another actor, as not found when the use case says so",
    () =>
      Effect.gen(function* () {
        const edited = yield* editDocument("doc-of-alice").pipe(
          Access.provide(alice),
        );
        assert.strictEqual(edited, "edited doc-of-alice");
        const ownerDenied = yield* DocumentPolicy.edit("doc-of-bob").pipe(
          Access.provide(alice),
          Effect.flip,
        );
        assert.instanceOf(ownerDenied, ForbiddenError);
        const hidden = yield* editDocument("doc-of-bob").pipe(
          Access.provide(alice),
          Effect.flip,
        );
        assert.instanceOf(hidden, DocumentNotFound);
        const roleDenied = yield* editDocument("doc-of-alice").pipe(
          Access.provide(robot),
          Effect.flip,
        );
        assert.instanceOf(roleDenied, ForbiddenError);
      }).pipe(Effect.provide(Documents.layerTest)),
  );

  it.effect(
    "falls back to the second alternative only when the first is denied",
    () =>
      Effect.gen(function* () {
        const scope = Access.any(
          DocumentPolicy.administer.pipe(Effect.as("all" as const)),
          DocumentPolicy.manage.pipe(Effect.as("own" as const)),
        );
        const adminScope = yield* scope.pipe(Access.provide(admin));
        assert.strictEqual(adminScope, "all");
        const aliceScope = yield* scope.pipe(Access.provide(alice));
        assert.strictEqual(aliceScope, "own");
        const failure = yield* Access.any(
          Effect.fail(new DocumentNotFound({ documentId: "x" })),
          DocumentPolicy.manage,
        ).pipe(Access.provide(alice), Effect.flip);
        assert.instanceOf(failure, DocumentNotFound);
      }),
  );

  it.effect("inverts a policy with not", () =>
    Effect.gen(function* () {
      const notAdmin = Access.not(DocumentPolicy.administer);
      const aliceCheck = yield* notAdmin.pipe(
        Access.provide(alice),
        Effect.exit,
      );
      assert.isTrue(Exit.isSuccess(aliceCheck));
      const adminError = yield* notAdmin.pipe(
        Access.provide(admin),
        Effect.flip,
      );
      assert.instanceOf(adminError, ForbiddenError);
      assert.strictEqual(adminError.message, DENIAL_MESSAGE);
    }),
  );

  it.effect(
    "records the evaluated policies and fails a success that evaluated none",
    () =>
      Effect.gen(function* () {
        const audited = yield* audit(
          Effect.tap(audit(DocumentPolicy.manage), () => DocumentPolicy.manage),
        ).pipe(Access.provide(alice));
        assert.deepStrictEqual(audited.policies, [
          "document:manage",
          "document:manage",
        ]);
        assert.deepStrictEqual(audited.value.policies, ["document:manage"]);

        const unchecked = yield* Effect.succeed("data").pipe(
          enforce("documents.list"),
          Effect.exit,
        );
        assert.isTrue(Exit.hasDies(unchecked));
        assert.include(
          String(unchecked),
          "documents.list completed without evaluating any policy",
        );

        const listed = yield* Effect.succeed("data").pipe(
          Access.withPolicy(DocumentPolicy.manage),
          enforce("documents.list"),
          Access.provide(alice),
        );
        assert.strictEqual(listed, "data");
        const denied = yield* Effect.succeed("data").pipe(
          Access.withPolicy(DocumentPolicy.manage),
          enforce("documents.list"),
          Access.provide(robot),
          Effect.flip,
        );
        assert.instanceOf(denied, ForbiddenError);
      }),
  );

  it.effect("traces each decision as allow, deny or error", () =>
    Effect.gen(function* () {
      const spans: Array<Tracer.Span> = [];
      const tracer = Tracer.make({
        span: (options) => {
          const span = new Tracer.NativeSpan(options);
          spans.push(span);
          return span;
        },
      });
      const run = <A, E>(
        effect: Effect.Effect<
          A,
          E,
          Context.Service.Identifier<typeof Access.CurrentActor>
        >,
        actor: typeof Actor.Type,
      ) =>
        effect.pipe(
          Access.provide(actor),
          Effect.exit,
          Effect.withTracer(tracer),
        );

      yield* run(DocumentPolicy.manage, alice);
      yield* run(DocumentPolicy.manage, robot);
      yield* run(
        Access.any(DocumentPolicy.administer, DocumentPolicy.manage),
        alice,
      );
      yield* run(
        Access.any(Effect.die("database unavailable"), DocumentPolicy.manage),
        alice,
      );

      assert.deepStrictEqual(
        spans.map((span) => ({
          decision: span.attributes.get("policy.decision"),
          name: span.name,
          outcome:
            span.status._tag === "Ended" && Exit.isSuccess(span.status.exit)
              ? "success"
              : "failure",
        })),
        [
          {
            decision: "allow",
            name: "Policy.document:manage",
            outcome: "success",
          },
          {
            decision: "deny",
            name: "Policy.document:manage",
            outcome: "failure",
          },
          { decision: "allow", name: "Policy.any", outcome: "success" },
          {
            decision: "deny",
            name: "Policy.document:administer",
            outcome: "success",
          },
          {
            decision: "allow",
            name: "Policy.document:manage",
            outcome: "success",
          },
          { decision: "error", name: "Policy.any", outcome: "failure" },
        ],
      );
    }),
  );
});
