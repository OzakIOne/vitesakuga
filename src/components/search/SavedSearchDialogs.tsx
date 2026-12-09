import { Portal } from "@ark-ui/react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { LuBookmark, LuBookmarkPlus, LuPlay, LuTrash2 } from "react-icons/lu";
import { EmptyState } from "src/components/EmptyState";
import { Button, CloseButton } from "src/components/ui/button";
import { Alert } from "src/components/ui/feedback";
import { Field, Input } from "src/components/ui/field";
import { Box, HStack, VStack } from "src/components/ui/layout";
import { Dialog } from "src/components/ui/overlay";
import { Heading, Text } from "src/components/ui/typography";
import { useCapabilities } from "src/lib/auth/capabilities.context";
import {
  useDeleteSavedSearch,
  useSaveSearch,
} from "src/lib/saved-searches/saved-searches.hooks";
import { savedSearchesQueryOptions } from "src/lib/saved-searches/saved-searches.query-options";
import type {
  SavedSearch,
  SaveSearchInput,
} from "src/lib/saved-searches/saved-searches.schema";
import { css } from "src/styles/css";

const savedSearchesDialogContentClass = css.class({
  maxHeight: "80vh",
  overflowY: "auto",
});

const retryButtonClass = css.class({
  marginTop: 3,
});

type SearchValues = Omit<SaveSearchInput, "name">;

type SaveSearchDialogProps = {
  values: SearchValues;
};

export function SaveSearchDialog({ values }: SaveSearchDialogProps) {
  const { actorId, hasMutationActor } = useCapabilities();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const saveMutation = useSaveSearch();

  if (actorId === null) {
    return (
      <Button asChild size="sm" variant="outline">
        <Link to="/login">Log in to save</Link>
      </Button>
    );
  }

  if (!hasMutationActor) return null;

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(details) => {
        setOpen(details.open);
        if (!details.open) {
          setName("");
          saveMutation.reset();
        }
      }}
    >
      <Dialog.Trigger asChild>
        <Button size="sm" variant="outline">
          <LuBookmarkPlus aria-hidden="true" />
          Save search
        </Button>
      </Dialog.Trigger>
      <Portal>
        <Dialog.Backdrop />
        <Dialog.Positioner>
          <Dialog.Content>
            <Dialog.Header>
              <Dialog.Title>Save this search</Dialog.Title>
              <Dialog.CloseTrigger asChild>
                <CloseButton size="sm" />
              </Dialog.CloseTrigger>
            </Dialog.Header>
            <Dialog.Body>
              <form
                id="save-search-form"
                onSubmit={(event) => {
                  event.preventDefault();
                  const trimmedName = name.trim();
                  if (!trimmedName) return;
                  saveMutation.mutate(
                    { ...values, name: trimmedName },
                    {
                      onSuccess: () => {
                        setOpen(false);
                        setName("");
                      },
                    },
                  );
                }}
              >
                <Field.Root>
                  <Field.Label htmlFor="saved-search-name">Name</Field.Label>
                  <Input
                    autoFocus
                    id="saved-search-name"
                    maxLength={100}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="My favorite action scenes"
                    value={name}
                  />
                  <Field.HelperText>
                    Your search filters and sorting will be saved too.
                  </Field.HelperText>
                </Field.Root>
              </form>
            </Dialog.Body>
            <Dialog.Footer>
              <Dialog.CloseTrigger asChild>
                <Button variant="outline">Cancel</Button>
              </Dialog.CloseTrigger>
              <Button
                disabled={!name.trim()}
                form="save-search-form"
                loading={saveMutation.isPending}
                type="submit"
              >
                Save
              </Button>
            </Dialog.Footer>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  );
}

type SavedSearchesDialogProps = {
  onApply: (search: SavedSearch) => void;
};

export function SavedSearchesDialog({ onApply }: SavedSearchesDialogProps) {
  const { actorId, hasMutationActor } = useCapabilities();
  const [open, setOpen] = useState(false);
  const savedSearchesQuery = useQuery({
    ...savedSearchesQueryOptions(),
    enabled: hasMutationActor && open,
  });
  const deleteMutation = useDeleteSavedSearch();

  if (actorId === null || !hasMutationActor) return null;

  const savedSearches = savedSearchesQuery.data ?? [];

  return (
    <Dialog.Root open={open} onOpenChange={(details) => setOpen(details.open)}>
      <Dialog.Trigger asChild>
        <Button size="sm" variant="outline">
          <LuBookmark aria-hidden="true" />
          Saved searches
        </Button>
      </Dialog.Trigger>
      <Portal>
        <Dialog.Backdrop />
        <Dialog.Positioner>
          <Dialog.Content className={savedSearchesDialogContentClass}>
            <Dialog.Header>
              <Dialog.Title>Saved searches</Dialog.Title>
              <Dialog.CloseTrigger asChild>
                <CloseButton size="sm" />
              </Dialog.CloseTrigger>
            </Dialog.Header>
            <Dialog.Body>
              {savedSearchesQuery.isPending ? (
                <Text>Loading saved searches…</Text>
              ) : savedSearchesQuery.isError ? (
                <Alert.Root status="error">
                  <Alert.Content>
                    <Alert.Indicator status="error" />
                    <div>
                      <Alert.Title>Could Not Load Saved Searches</Alert.Title>
                      <Alert.Description>
                        Check your connection and try again.
                      </Alert.Description>
                      <Button
                        className={retryButtonClass}
                        onClick={() => void savedSearchesQuery.refetch()}
                        size="sm"
                      >
                        Retry
                      </Button>
                    </div>
                  </Alert.Content>
                </Alert.Root>
              ) : savedSearches.length === 0 ? (
                <EmptyState
                  description="Save the current search to find it here."
                  size="compact"
                  title="No saved searches yet"
                  titleAs="h3"
                />
              ) : (
                <VStack align="stretch" gap={2}>
                  {savedSearches.map((search) => (
                    <SavedSearchRow
                      isDeleting={
                        deleteMutation.isPending &&
                        deleteMutation.variables === search.id
                      }
                      key={search.id}
                      onApply={() => {
                        onApply(search);
                        setOpen(false);
                      }}
                      onDelete={() => deleteMutation.mutate(search.id)}
                      search={search}
                    />
                  ))}
                </VStack>
              )}
            </Dialog.Body>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  );
}

type SavedSearchRowProps = {
  isDeleting: boolean;
  onApply: () => void;
  onDelete: () => void;
  search: SavedSearch;
};

function SavedSearchRow({
  isDeleting,
  onApply,
  onDelete,
  search,
}: SavedSearchRowProps) {
  return (
    <Box border="1px solid" borderColor="gray.200" borderRadius="md" p={3}>
      <HStack align="start" justify="space-between" gap={3}>
        <VStack align="start" gap={1} minW={0}>
          <Heading as="h3" fontSize="sm">
            {search.name}
          </Heading>
          <Text color="fg.muted" fontSize="xs" lineClamp={2}>
            {search.q || "All posts"}
            {search.tags.length > 0 ? ` · ${search.tags.join(", ")}` : ""}
            {search.date_range !== "all" ? ` · ${search.date_range}` : ""}
          </Text>
        </VStack>
        <HStack flexShrink={0} gap={1}>
          <Button
            aria-label={`Apply ${search.name}`}
            onClick={onApply}
            size="xs"
          >
            <LuPlay aria-hidden="true" />
            Apply
          </Button>
          <Button
            aria-label={`Delete ${search.name}`}
            colorPalette="red"
            loading={isDeleting}
            onClick={onDelete}
            size="xs"
            variant="ghost"
          >
            <LuTrash2 aria-hidden="true" />
          </Button>
        </HStack>
      </HStack>
    </Box>
  );
}
