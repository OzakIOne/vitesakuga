/** @jsxImportSource @sigil/jsx */
import { renderHtml } from "@tanstack/markdown/html";
import { Effect, Schema } from "effect";
import sanitizeHtml from "sanitize-html";
import { useMachine, valueMachine } from "sigil/machine";
import { For, Show } from "sigil/render";
import {
  fetchMentionableUsers,
  MentionableUsersListSchema,
} from "src/lib/api/users";
import {
  createMentionMarkdownExtension,
  prepareMentionMarkdown,
} from "src/lib/mentions/markdown";
import { css } from "src/styles/css";
import { Textarea } from "src/ui/field";

const commentProseClass = css.class({
  color: "$tone-800",
  fontSize: "sm",
  lineHeight: "relaxed",
  overflowWrap: "break-word",
  _dark: {
    color: "$tone-200",
  },
});

const sanitizeOptions: sanitizeHtml.IOptions = {
  allowedAttributes: {
    a: ["href", "rel", "target"],
    code: ["class"],
  },
  allowedTags: [
    "p",
    "br",
    "strong",
    "em",
    "del",
    "code",
    "pre",
    "blockquote",
    "ul",
    "ol",
    "li",
    "a",
  ],
  transformTags: {
    a: (tagName, attribs) => {
      const href = attribs.href ?? "";
      return href.startsWith("/")
        ? { attribs: { href }, tagName }
        : {
            attribs: {
              href,
              rel: "noopener noreferrer nofollow",
              target: "_blank",
            },
            tagName,
          };
    },
  },
};

export type CommentMention = {
  readonly userId: string;
  readonly username: string;
};

export const CommentContent = (props: {
  readonly content: string;
  readonly mentions?: ReadonlyArray<CommentMention>;
}) => {
  const html = () => {
    const mentions = props.mentions ?? [];
    const usernameByUserId = new Map<string, string>(
      mentions.map((m) => [m.userId, m.username]),
    );
    const userIdByHandle = new Map<string, string>(
      mentions.map((m) => [m.username.toLowerCase(), m.userId]),
    );
    const prepared = prepareMentionMarkdown(props.content, usernameByUserId);
    const rendered = renderHtml(prepared, {
      extensions: [createMentionMarkdownExtension(userIdByHandle)],
    });
    return sanitizeHtml(rendered, sanitizeOptions);
  };

  return <div class={`markdown-prose ${commentProseClass}`} innerHTML={html} />;
};

const mentionWrapClass = css.class({
  position: "relative",
  width: "full",
});

const mentionDropdownClass = css.class({
  backgroundColor: "$white",
  borderColor: "$tone-200",
  borderRadius: "md",
  borderStyle: "solid",
  borderWidth: "1px",
  boxShadow: "lg",
  display: "flex",
  flexDirection: "column",
  left: 0,
  maxHeight: "12rem",
  overflowY: "auto",
  padding: 1,
  position: "absolute",
  right: 0,
  top: "100%",
  marginTop: 1,
  zIndex: "30",
  _dark: {
    backgroundColor: "$tone-900",
    borderColor: "$tone-700",
  },
});

const mentionItemClass = css.class({
  alignItems: "center",
  backgroundColor: "transparent",
  borderRadius: "sm",
  borderWidth: 0,
  color: "$tone-800",
  cursor: "pointer",
  display: "flex",
  fontSize: "sm",
  gap: 2,
  paddingBlock: 1.5,
  paddingInline: 2.5,
  textAlign: "left",
  width: "full",
  _hover: {
    backgroundColor: "$tone-100",
  },
  _dark: {
    color: "$tone-200",
    _hover: {
      backgroundColor: "$tone-800",
    },
  },
});

const mentionItemActiveClass = css.class({
  backgroundColor: "$accent-50",
  color: "$accent-800",
  _dark: {
    backgroundColor: "$accent-950",
    color: "$accent-200",
  },
});

const mentionHandleClass = css.class({
  color: "$tone-500",
  fontSize: "xs",
  _dark: {
    color: "$tone-400",
  },
});

const MENTION_TRIGGER_REGEX = /(?:^|[^a-zA-Z0-9_])@([a-zA-Z0-9_]{1,30})$/;

const MentionStateSchema = Schema.Struct({
  activeIndex: Schema.Int,
  query: Schema.NullOr(Schema.String),
  triggerStart: Schema.Int,
});

const INITIAL_MENTION_STATE: typeof MentionStateSchema.Type = {
  activeIndex: 0,
  query: null,
  triggerStart: 0,
};

export const useMentionTextarea = (props: {
  readonly ariaLabel: string;
  readonly onChange: (value: string) => void;
  readonly placeholder?: string;
  readonly rows?: number;
  readonly value: () => string;
}) =>
  Effect.gen(function* () {
    let textareaEl: HTMLTextAreaElement | null = null;

    const mentionState = yield* useMachine(
      valueMachine({
        events: {
          Clear: {},
          Move: { delta: Schema.Int, total: Schema.Int },
          SetTrigger: { query: Schema.String, triggerStart: Schema.Int },
        },
        initial: INITIAL_MENTION_STATE,
        name: "comment-mention-autocomplete",
        on: {
          Clear: () => ({ activeIndex: 0, query: null, triggerStart: 0 }),
          Move: (state, { delta, total }) => ({
            ...state,
            activeIndex:
              total > 0 ? (state.activeIndex + delta + total) % total : 0,
          }),
          SetTrigger: (_, { query, triggerStart }) => ({
            activeIndex: 0,
            query,
            triggerStart,
          }),
        },
        schema: MentionStateSchema,
        task: {
          input: Schema.Struct({ q: Schema.String }),
          run: ({ input }) =>
            fetchMentionableUsers({ query: input.q }).pipe(
              Effect.catch(() => Effect.succeed([])),
            ),
          success: MentionableUsersListSchema,
        },
      }),
    );

    const candidates = () =>
      mentionState.value().query !== null ? (mentionState.result() ?? []) : [];

    const insertMention = (username: string) => {
      const current = props.value();
      const { triggerStart } = mentionState.value();
      const caret = textareaEl?.selectionStart ?? current.length;
      const before = current.slice(0, triggerStart);
      const after = current.slice(caret);
      const inserted = `@${username} `;
      const next = `${before}${inserted}${after}`;
      props.onChange(next);
      mentionState.send.Clear();
      const nextCaret = before.length + inserted.length;
      if (textareaEl !== null && globalThis.window !== undefined) {
        globalThis.window.requestAnimationFrame(() => {
          textareaEl?.focus();
          textareaEl?.setSelectionRange(nextCaret, nextCaret);
        });
      }
    };

    const handleInput = (event: InputEvent) => {
      const target = event.currentTarget;
      if (!(target instanceof HTMLTextAreaElement)) {
        return;
      }
      const nextVal = target.value;
      props.onChange(nextVal);

      const caret = target.selectionStart ?? nextVal.length;
      const beforeCaret = nextVal.slice(0, caret);
      const match = MENTION_TRIGGER_REGEX.exec(beforeCaret);
      if (match?.[1] !== undefined) {
        const query = match[1];
        const triggerStart = caret - query.length - 1;
        mentionState.send.SetTrigger({ query, triggerStart });
        mentionState.run({ q: query });
      } else {
        mentionState.send.Clear();
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      const list = candidates();
      if (mentionState.value().query === null || list.length === 0) {
        return;
      }
      if (event.key === "ArrowDown") {
        event.preventDefault();
        mentionState.send.Move({ delta: 1, total: list.length });
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        mentionState.send.Move({ delta: -1, total: list.length });
      } else if (event.key === "Enter" || event.key === "Tab") {
        const chosen = list[mentionState.value().activeIndex];
        if (chosen !== undefined) {
          event.preventDefault();
          insertMention(chosen.username);
        }
      } else if (event.key === "Escape") {
        event.preventDefault();
        mentionState.send.Clear();
      }
    };

    return (
      <div class={mentionWrapClass}>
        <Textarea
          aria-label={props.ariaLabel}
          onInput={handleInput}
          onKeyDown={handleKeyDown}
          {...(props.placeholder !== undefined
            ? { placeholder: props.placeholder }
            : {})}
          ref={(el) => {
            if (
              globalThis.HTMLTextAreaElement !== undefined &&
              el instanceof HTMLTextAreaElement
            ) {
              textareaEl = el;
            }
          }}
          rows={props.rows ?? 3}
          value={props.value}
        />

        {Show({
          children: () => (
            <div class={mentionDropdownClass} role="listbox">
              {For({
                children: (candidate, index) => (
                  <button
                    class={[
                      mentionItemClass,
                      () =>
                        mentionState.value().activeIndex === index() &&
                        mentionItemActiveClass,
                    ]}
                    onClick={() => insertMention(candidate.username)}
                    role="option"
                    type="button"
                  >
                    <span>{candidate.name}</span>
                    <span class={mentionHandleClass}>
                      @{candidate.username}
                    </span>
                  </button>
                ),
                each: candidates,
                key: (candidate) => candidate.id,
              })}
            </div>
          ),
          when: () => candidates().length > 0,
        })}
      </div>
    );
  });
