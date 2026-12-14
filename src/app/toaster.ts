import { Context, Effect, Layer, Schema } from "effect";
import { Actor, valueMachine } from "sigil/machine";

export const ToastKindSchema = Schema.Literals([
  "info",
  "success",
  "warning",
  "error",
]);

export type ToastKind = typeof ToastKindSchema.Type;

export const ToastItemSchema = Schema.Struct({
  description: Schema.optional(Schema.String),
  id: Schema.String,
  kind: ToastKindSchema,
  title: Schema.String,
});

export type ToastItem = typeof ToastItemSchema.Type;

export type ToastInput = {
  readonly description?: string;
  readonly kind?: ToastKind;
  readonly title: string;
};

const initialToasts: ReadonlyArray<ToastItem> = [];

const toastMachine = valueMachine({
  events: {
    Clear: {},
    Dismiss: { id: Schema.String },
    Push: { toast: ToastItemSchema },
  },
  initial: initialToasts,
  name: "toaster",
  on: {
    Clear: () => [],
    Dismiss: (items, { id }) => items.filter((item) => item.id !== id),
    Push: (items, { toast }) => [...items.slice(-4), toast],
  },
  schema: Schema.Array(ToastItemSchema),
});

export class ToasterService extends Context.Service<
  ToasterService,
  {
    readonly clear: () => void;
    readonly dismiss: (id: string) => void;
    readonly items: () => ReadonlyArray<ToastItem>;
    readonly push: (input: ToastInput) => string;
  }
>()("vitesakuga/ToasterService") {}

let toastSequence = 0;

export const ToasterLive: Layer.Layer<ToasterService> = Layer.effect(
  ToasterService,
  Effect.gen(function* () {
    const actor = yield* Actor.make(toastMachine);
    const push = (input: ToastInput): string => {
      toastSequence += 1;
      const id = `toast-${toastSequence}`;
      const toast: ToastItem =
        input.description !== undefined
          ? {
              description: input.description,
              id,
              kind: input.kind ?? "info",
              title: input.title,
            }
          : {
              id,
              kind: input.kind ?? "info",
              title: input.title,
            };
      actor.send.Push({ toast });
      if (globalThis.window !== undefined) {
        globalThis.window.setTimeout(() => {
          actor.send.Dismiss({ id });
        }, 5000);
      }
      return id;
    };

    return ToasterService.of({
      clear: () => {
        actor.send.Clear();
      },
      dismiss: (id: string) => {
        actor.send.Dismiss({ id });
      },
      items: actor.value,
      push,
    });
  }),
);
