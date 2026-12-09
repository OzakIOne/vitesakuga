import { ClientOnly, type ComboboxValueChangeDetails } from "@ark-ui/react";
import { useDebouncer } from "@tanstack/react-pacer/debouncer";
import { useNavigate } from "@tanstack/react-router";
import { lazy, Suspense, useState } from "react";
import type { Dispatch, SetStateAction } from "react";
import { LuChevronDown, LuX } from "react-icons/lu";
import { Button } from "src/components/ui/button";
import { Badge } from "src/components/ui/feedback";
import { Field, Input } from "src/components/ui/field";
import { Box, Group, Wrap } from "src/components/ui/layout";
import { Heading } from "src/components/ui/typography";
import type { PostsSearchParams } from "src/lib/posts/posts.schema";
import { css } from "src/styles/css";

import { SaveSearchDialog, SavedSearchesDialog } from "./SavedSearchDialogs";

const tagTriggerButtonClass = css.class({
  width: "full",
  justifyContent: "space-between",
});

const removeTagButtonClass = css.class({
  cursor: "pointer",
  borderRadius: "sm",
  transition: "colors",
  _hover: { color: "$danger-500" },
  _focusVisible: {
    outlineStyle: "solid",
    outlineWidth: "2px",
    outlineColor: "$danger-500/40",
  },
});

const LazySearchBoxTagCombobox = lazy(() =>
  import("./SearchBoxTagCombobox").then((module) => ({
    default: module.SearchBoxTagCombobox,
  })),
);

// Tags are compared as a whole (order included) when deciding whether the
// applied filters moved; the separator cannot appear in a tag name.
const TAGS_KEY_SEPARATOR = "\u0000";

const tagsKey = (tags: readonly string[]): string =>
  tags.join(TAGS_KEY_SEPARATOR);

/**
 * The URL owns the applied filters; this hook manages the draft the user
 * edits. The draft is discarded whenever the applied value changes outside
 * the component (Back/Forward, direct URL edits, applying a saved search) so
 * the field, the URL and the results move together. `markDraftApplied`
 * optimistically records the values being navigated to, so the component's
 * own (debounced) navigation landing never snaps the field away while the
 * user keeps typing.
 */
function useSyncedDraft<T>(
  applied: T,
  appliedKey: string,
  draftKey: (draft: T) => string,
): [T, Dispatch<SetStateAction<T>>, (draft: T) => void] {
  const [draft, setDraft] = useState(applied);
  const [lastAppliedKey, setLastAppliedKey] = useState(appliedKey);
  const [draftSyncedKey, setDraftSyncedKey] = useState(appliedKey);

  if (appliedKey !== lastAppliedKey) {
    setLastAppliedKey(appliedKey);
    // A landing of this component's own navigation matches the key the draft
    // already mirrors; anything else changed outside and wins over the draft.
    if (appliedKey !== draftSyncedKey) {
      setDraftSyncedKey(appliedKey);
      setDraft(applied);
    }
  }

  const markDraftApplied = (value: T) => {
    setDraftSyncedKey(draftKey(value));
  };

  return [draft, setDraft, markDraftApplied];
}

type SearchBoxProps = {
  /** Active search query from the URL; the URL owns the applied filters. */
  appliedQuery?: string | undefined;
  /** Active tag filters from the URL. */
  appliedTags?: readonly string[] | undefined;
  placeholder?: string | undefined;
  showTitle?: boolean | undefined;
  dateRange?: PostsSearchParams["dateRange"] | undefined;
  sortBy?: PostsSearchParams["sortBy"] | undefined;
  title?: string | undefined;
};

export function SearchBox({
  appliedQuery = "",
  appliedTags = [],
  placeholder = "Search…",
  showTitle = true,
  dateRange = "all",
  sortBy = "newest",
  title = "Search Posts",
}: SearchBoxProps) {
  const navigate = useNavigate();

  // The field and the tag combobox edit *drafts*; the applied filters live in
  // the URL and drive the results (see useSyncedDraft).
  const [draftQuery, setDraftQuery, markQueryDraftApplied] = useSyncedDraft(
    appliedQuery,
    appliedQuery,
    (draft) => draft,
  );
  const [draftTags, setDraftTags, markTagsDraftApplied] = useSyncedDraft(
    appliedTags,
    tagsKey(appliedTags),
    tagsKey,
  );
  const [isTagComboboxActive, setIsTagComboboxActive] = useState(false);

  const applyDraftToUrl = (
    query: string,
    tags: ReadonlyArray<string> = draftTags,
    replace = false,
  ) => {
    markQueryDraftApplied(query);
    markTagsDraftApplied([...tags]);
    void navigate({
      replace,
      search: {
        dateRange,
        q: query,
        sortBy,
        tags: [...tags],
      },
      to: "/posts",
    });
  };

  const handleTagChange = (details: ComboboxValueChangeDetails) => {
    const nextTags = [...details.value];
    setDebouncedQuery.cancel();
    setDraftTags(nextTags);
    applyDraftToUrl(draftQuery, nextTags, true);
  };

  const handleRemoveTag = (tagToRemove: string) => {
    const nextTags = draftTags.filter((tag) => tag !== tagToRemove);
    setDebouncedQuery.cancel();
    setDraftTags(nextTags);
    applyDraftToUrl(draftQuery, nextTags, true);
  };

  const setDebouncedQuery = useDebouncer(
    (query: string) => applyDraftToUrl(query, draftTags, true),
    {
      // Keep the existing three-character threshold for non-empty queries,
      // while allowing an empty query to clear the applied URL filter.
      wait: 500,
    },
  );

  const applyImmediately = () => {
    setDebouncedQuery.cancel();
    applyDraftToUrl(draftQuery);
  };

  const handleQueryChange = (newValue: string) => {
    setDraftQuery(newValue);
    const shouldAutoApply = newValue.length > 2 || newValue.length === 0;
    if (shouldAutoApply) {
      setDebouncedQuery.maybeExecute(newValue);
    } else {
      setDebouncedQuery.cancel();
    }
  };

  return (
    <Box w="auto">
      {showTitle && (
        <Heading mb={3} size="sm">
          {title}
        </Heading>
      )}
      <Group attached mb={4} w="full">
        <Input
          aria-label="Search posts"
          id="search-input"
          name="q"
          onChange={(e) => {
            handleQueryChange(e.target.value);
          }}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing) {
              return;
            }
            if (e.key === "Enter") {
              applyImmediately();
            }
          }}
          placeholder={placeholder}
          size="sm"
          type="search"
          value={draftQuery}
        />
        <Button
          onClick={() => {
            applyImmediately();
          }}
          size="sm"
        >
          Search
        </Button>
      </Group>
      <Wrap gap={2} mb={4}>
        <SaveSearchDialog
          values={{ dateRange, q: draftQuery, sortBy, tags: draftTags }}
        />
        <SavedSearchesDialog
          onApply={(savedSearch) => {
            setDebouncedQuery.cancel();
            setDraftQuery(savedSearch.q);
            setDraftTags([...savedSearch.tags]);
            void navigate({
              search: {
                dateRange: savedSearch.date_range,
                q: savedSearch.q,
                sortBy: savedSearch.sort_by,
                tags: savedSearch.tags,
              },
              to: "/posts",
            });
          }}
        />
      </Wrap>
      <Field.Root id="tag-filter">
        <Field.Label fontSize="sm">Filter by Tags</Field.Label>
        <Box w="full">
          <ClientOnly fallback={null}>
            {isTagComboboxActive ? (
              <Suspense
                fallback={
                  <Button
                    className={tagTriggerButtonClass}
                    disabled
                    size="sm"
                    variant="outline"
                  >
                    Loading tags…
                  </Button>
                }
              >
                <LazySearchBoxTagCombobox
                  onValueChange={handleTagChange}
                  tags={draftTags}
                />
              </Suspense>
            ) : (
              <Button
                className={tagTriggerButtonClass}
                onClick={() => setIsTagComboboxActive(true)}
                size="sm"
                variant="outline"
              >
                Select tags to filter…
                <LuChevronDown aria-hidden="true" />
              </Button>
            )}
          </ClientOnly>
          {draftTags.length > 0 && (
            <Wrap gap="2" mt={2}>
              {draftTags.map((tag) => (
                <Badge
                  alignItems="center"
                  display="flex"
                  gap={1}
                  key={tag}
                  px={2}
                  py={1}
                >
                  {tag}
                  <button
                    aria-label={`Remove tag ${tag}`}
                    className={removeTagButtonClass}
                    onClick={() => {
                      handleRemoveTag(tag);
                    }}
                    type="button"
                  >
                    <LuX aria-hidden="true" />
                  </button>
                </Badge>
              ))}
            </Wrap>
          )}
        </Box>
      </Field.Root>
    </Box>
  );
}
