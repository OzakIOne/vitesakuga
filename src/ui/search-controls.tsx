/** @jsxImportSource @sigil/jsx */
import type { Schema } from "effect";
import { For, Show } from "sigil/render";
import { Link } from "sigil/router";
import { postsTagRoute } from "src/app/route-defs";
import type { PopularTagSchema, TagItemSchema } from "src/lib/api/tags";
import {
  DISCOVERY_TRANSPARENCY_NOTE,
  DISCOVERY_VIEW_INFO,
  DISCOVERY_VIEW_ORDER,
} from "src/lib/posts/discovery";
import type { DiscoveryView } from "src/lib/posts/posts.schema";
import { css } from "src/styles/css";
import { Badge } from "src/ui/feedback";
import { IconX } from "src/ui/icons";
import { isImeComposing } from "src/ui/ime-composition";

const comboboxWrapClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: 2,
  position: "relative",
  width: "full",
});

const chipsRowClass = css.class({
  display: "flex",
  flexWrap: "wrap",
  gap: 1.5,
});

const chipClass = css.class({
  alignItems: "center",
  backgroundColor: "$accent-100",
  borderRadius: "full",
  color: "$accent-800",
  display: "inline-flex",
  fontSize: "xs",
  fontWeight: "medium",
  gap: 1,
  paddingBlock: 0.5,
  paddingInline: 2,
  _dark: {
    backgroundColor: "$accent-950",
    color: "$accent-200",
  },
});

const chipRemoveClass = css.class({
  alignItems: "center",
  backgroundColor: "transparent",
  borderWidth: 0,
  color: "inherit",
  cursor: "pointer",
  display: "inline-flex",
  padding: 0,
});

const tagInputClass = css.class({
  backgroundColor: "$white",
  borderColor: "$tone-300",
  borderRadius: "md",
  borderStyle: "solid",
  borderWidth: "1px",
  color: "$tone-900",
  fontSize: "sm",
  minHeight: 9,
  paddingBlock: 1.5,
  paddingInline: 3,
  width: "full",
  _dark: {
    backgroundColor: "$tone-950",
    borderColor: "$tone-700",
    color: "$tone-100",
  },
  _focusVisible: {
    borderColor: "$accent-500",
    outlineColor: "$accent-500/40",
    outlineStyle: "solid",
    outlineWidth: "2px",
  },
});

const dropdownClass = css.class({
  backgroundColor: "$white",
  borderColor: "$tone-200",
  borderRadius: "md",
  borderStyle: "solid",
  borderWidth: "1px",
  boxShadow: "md",
  display: "flex",
  flexDirection: "column",
  maxHeight: "14rem",
  overflowY: "auto",
  padding: 1,
  position: "absolute",
  top: "100%",
  left: 0,
  right: 0,
  marginTop: 1,
  zIndex: "30",
  _dark: {
    backgroundColor: "$tone-900",
    borderColor: "$tone-700",
  },
});

const dropdownItemClass = css.class({
  alignItems: "center",
  backgroundColor: "transparent",
  borderRadius: "sm",
  borderWidth: 0,
  color: "$tone-800",
  cursor: "pointer",
  display: "flex",
  fontSize: "sm",
  justifyContent: "space-between",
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

const dropdownEmptyClass = css.class({
  color: "$tone-500",
  fontSize: "xs",
  padding: 2,
  textAlign: "center",
  _dark: {
    color: "$tone-400",
  },
});

export const TagCombobox = (props: {
  readonly allTags: () => ReadonlyArray<
    Schema.Schema.Type<typeof TagItemSchema>
  >;
  readonly inputValue: () => string;
  readonly onAddTag: (tagName: string) => void;
  readonly onInputChange: (value: string) => void;
  readonly onRemoveTag: (tagName: string) => void;
  readonly placeholder?: string;
  readonly selectedTags: () => ReadonlyArray<string>;
}) => {
  const filtered = () => {
    const term = props.inputValue().trim().toLowerCase();
    if (term.length === 0) {
      return [];
    }
    const selected = new Set(props.selectedTags());
    return props
      .allTags()
      .filter(
        (tag) =>
          !selected.has(tag.name) && tag.name.toLowerCase().includes(term),
      )
      .slice(0, 12);
  };

  return (
    <div class={comboboxWrapClass}>
      {Show({
        children: () => (
          <div class={chipsRowClass}>
            {For({
              children: (tag) => (
                <span class={chipClass}>
                  #{tag}
                  <button
                    aria-label={`Remove tag ${tag}`}
                    class={chipRemoveClass}
                    onClick={() => props.onRemoveTag(tag)}
                    type="button"
                  >
                    <IconX size={12} />
                  </button>
                </span>
              ),
              each: props.selectedTags,
              key: (tag) => tag,
            })}
          </div>
        ),
        when: () => props.selectedTags().length > 0,
      })}

      <input
        aria-label="Filter by tag"
        autocomplete="off"
        class={tagInputClass}
        onInput={(event) => {
          if (event.currentTarget instanceof HTMLInputElement) {
            props.onInputChange(event.currentTarget.value);
          }
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            if (isImeComposing(event)) {
              return;
            }
            const first = filtered()[0];
            if (first !== undefined) {
              event.preventDefault();
              props.onAddTag(first.name);
              props.onInputChange("");
            }
          } else if (event.key === "Escape") {
            props.onInputChange("");
          }
        }}
        placeholder={props.placeholder ?? "Filter by tag..."}
        type="text"
        value={props.inputValue}
      />

      {Show({
        children: () => (
          <div class={dropdownClass} role="listbox">
            {Show({
              children: () => (
                <span class={dropdownEmptyClass}>No matching tags</span>
              ),
              fallback: For({
                children: (tag) => (
                  <button
                    class={dropdownItemClass}
                    onClick={() => {
                      props.onAddTag(tag.name);
                      props.onInputChange("");
                    }}
                    role="option"
                    type="button"
                  >
                    <span>#{tag.name}</span>
                  </button>
                ),
                each: filtered,
                key: (tag) => tag.id,
              }),
              when: () => filtered().length === 0,
            })}
          </div>
        ),
        when: () => props.inputValue().trim().length > 0,
      })}
    </div>
  );
};

const discoveryGroupClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: 2,
});

const sectionTitleClass = css.class({
  color: "$tone-700",
  fontSize: "xs",
  fontWeight: "semibold",
  letterSpacing: "wide",
  textTransform: "uppercase",
  _dark: {
    color: "$tone-300",
  },
});

const viewPillsClass = css.class({
  display: "flex",
  flexWrap: "wrap",
  gap: 1.5,
});

const viewPillClass = css.class({
  backgroundColor: "$tone-100",
  borderColor: "$tone-200",
  borderRadius: "full",
  borderStyle: "solid",
  borderWidth: "1px",
  color: "$tone-700",
  cursor: "pointer",
  fontSize: "xs",
  fontWeight: "medium",
  paddingBlock: 1,
  paddingInline: 2.5,
  transition: "colors",
  _hover: {
    backgroundColor: "$tone-200",
    color: "$tone-950",
  },
  _disabled: {
    cursor: "not-allowed",
    opacity: 0.5,
  },
  _dark: {
    backgroundColor: "$tone-800",
    borderColor: "$tone-700",
    color: "$tone-300",
    _hover: {
      backgroundColor: "$tone-700",
      color: "$white",
    },
  },
});

const viewPillActiveClass = css.class({
  backgroundColor: "$accent-600",
  borderColor: "$accent-600",
  color: "$white",
  _hover: {
    backgroundColor: "$accent-700",
    color: "$white",
  },
  _dark: {
    backgroundColor: "$accent-500",
    borderColor: "$accent-500",
    color: "$white",
  },
});

const hintTextClass = css.class({
  color: "$tone-500",
  fontSize: "xs",
  _dark: {
    color: "$tone-400",
  },
});

export const DiscoveryViewSelector = (props: {
  readonly currentView: () => DiscoveryView;
  readonly isAuthenticated: () => boolean;
  readonly onSelectView: (view: DiscoveryView, randomSeed?: number) => void;
}) => (
  <div class={discoveryGroupClass}>
    <span class={sectionTitleClass}>Discovery view</span>
    <div class={viewPillsClass} role="group">
      {DISCOVERY_VIEW_ORDER.map((viewKey) => {
        const info = DISCOVERY_VIEW_INFO[viewKey];
        const isDisabled = () =>
          info.requiresAuthentication && !props.isAuthenticated();
        return (
          <button
            aria-pressed={() => props.currentView() === viewKey}
            class={[
              viewPillClass,
              () => props.currentView() === viewKey && viewPillActiveClass,
            ]}
            disabled={isDisabled}
            onClick={() => {
              if (viewKey === "random-study") {
                const seed = Math.floor(Math.random() * 1_000_000) + 1;
                props.onSelectView(viewKey, seed);
              } else {
                props.onSelectView(viewKey);
              }
            }}
            title={isDisabled() ? "Sign in to follow tags" : info.description}
            type="button"
          >
            {info.label}
          </button>
        );
      })}
    </div>
    {Show({
      children: () => <span class={hintTextClass}>Sign in to follow tags</span>,
      when: () => !props.isAuthenticated(),
    })}
  </div>
);

const summaryBannerClass = css.class({
  backgroundColor: "$accent-50",
  borderColor: "$accent-200",
  borderRadius: "lg",
  borderStyle: "solid",
  borderWidth: "1px",
  display: "flex",
  flexDirection: "column",
  gap: 1.5,
  padding: 3.5,
  _dark: {
    backgroundColor: "$accent-950/30",
    borderColor: "$accent-900",
  },
});

const summaryHeaderClass = css.class({
  alignItems: "center",
  display: "flex",
  flexWrap: "wrap",
  gap: 2,
});

const summaryTitleClass = css.class({
  color: "$tone-900",
  fontSize: "sm",
  fontWeight: "semibold",
  _dark: {
    color: "$tone-100",
  },
});

const summaryBodyClass = css.class({
  color: "$tone-700",
  fontSize: "xs",
  lineHeight: "relaxed",
  _dark: {
    color: "$tone-300",
  },
});

const summaryNoteClass = css.class({
  color: "$tone-500",
  fontSize: "xs",
  _dark: {
    color: "$tone-400",
  },
});

export const DiscoverySummary = (props: {
  readonly currentView: () => DiscoveryView;
}) =>
  Show({
    children: () => {
      const info = () => DISCOVERY_VIEW_INFO[props.currentView()];
      return (
        <section aria-label="Discovery view summary" class={summaryBannerClass}>
          <div class={summaryHeaderClass}>
            <span class={summaryTitleClass}>{() => info().label}</span>
            <Badge tone="accent">Opt-in experiment</Badge>
          </div>
          <p class={summaryBodyClass}>{() => info().description}</p>
          <p class={summaryNoteClass}>{DISCOVERY_TRANSPARENCY_NOTE}</p>
        </section>
      );
    },
    when: () => props.currentView() !== "chronological",
  });

const popularListClass = css.class({
  display: "flex",
  flexWrap: "wrap",
  gap: 1.5,
});

const popularTagLinkClass = css.class({
  alignItems: "center",
  backgroundColor: "$tone-100",
  borderRadius: "full",
  color: "$tone-700",
  display: "inline-flex",
  fontSize: "xs",
  gap: 1,
  paddingBlock: 1,
  paddingInline: 2.5,
  textDecoration: "none",
  transition: "colors",
  _hover: {
    backgroundColor: "$accent-100",
    color: "$accent-700",
  },
  _dark: {
    backgroundColor: "$tone-800",
    color: "$tone-300",
    _hover: {
      backgroundColor: "$accent-950",
      color: "$accent-300",
    },
  },
});

const popularTagCountClass = css.class({
  color: "$tone-500",
  fontVariantNumeric: "tabular-nums",
  _dark: {
    color: "$tone-400",
  },
});

export const PopularTagsPanel = (props: {
  readonly tags: () => ReadonlyArray<
    Schema.Schema.Type<typeof PopularTagSchema>
  >;
}) =>
  Show({
    children: () => (
      <div class={discoveryGroupClass}>
        <span class={sectionTitleClass}>Popular tags</span>
        <div class={popularListClass}>
          {For({
            children: (tag) => (
              <Link
                class={popularTagLinkClass}
                params={{ tag: tag.name }}
                to={postsTagRoute}
              >
                <span>#{tag.name}</span>
                <span class={popularTagCountClass}>{tag.postCount}</span>
              </Link>
            ),
            each: props.tags,
            key: (tag) => tag.name,
          })}
        </div>
      </div>
    ),
    when: () => props.tags().length > 0,
  });
