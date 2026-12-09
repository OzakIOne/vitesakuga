import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ConfirmationDialog } from "src/components/ConfirmationDialog";
import { EmptyState } from "src/components/EmptyState";
import { Button } from "src/components/ui/button";
import { Badge } from "src/components/ui/feedback";
import { Box, HStack, Stack } from "src/components/ui/layout";
import { Heading, Text } from "src/components/ui/typography";
import { useCapabilities } from "src/lib/auth/capabilities.context";
import { POST_EDIT_REQUIRED_VOTES } from "src/lib/post-edits/post-edits.config";
import {
  useApprovePostEdit,
  useRejectPostEdit,
} from "src/lib/post-edits/post-edits.hooks";
import { postEditsQuery } from "src/lib/post-edits/post-edits.query-options";
import type { PostEditHistoryEntry } from "src/lib/post-edits/post-edits.service";
import { css } from "src/styles/css";
import { formatDateUtc } from "src/utils/date-format";

import { FIELD_KEYS, FIELD_LABELS } from "./PostEditSuggestionDialog";

const tableRegionClass = css.class({
  overflowX: "auto",
  borderRadius: "md",
  borderWidth: "1px",
  borderStyle: "solid",
  borderColor: "$tone-200",
  _dark: {
    borderColor: "$tone-700",
  },
  _focusVisible: {
    outlineStyle: "solid",
    outlineWidth: "2px",
    outlineColor: "$accent-500/50",
  },
});

const tableClass = css.class({
  width: "full",
  minWidth: "32rem",
  borderCollapse: "collapse",
  textAlign: "left",
  fontSize: "sm",
});

const tableHeadClass = css.class({
  backgroundColor: "$tone-50",
  _dark: {
    backgroundColor: "$tone-800",
  },
});

const tableHeaderCellClass = css.class({
  paddingInline: 3,
  paddingBlock: 2,
  fontWeight: "medium",
});

const tableRowClass = css.class({
  borderTopWidth: "1px",
  borderTopStyle: "solid",
  borderTopColor: "$tone-200",
  _dark: {
    borderTopColor: "$tone-700",
  },
});

const beforeCellClass = css.class({
  color: "$danger-700",
  paddingInline: 3,
  paddingBlock: 2,
  overflowWrap: "break-word",
  _dark: {
    color: "$danger-300",
  },
});

const suggestedCellClass = css.class({
  color: "$success-700",
  paddingInline: 3,
  paddingBlock: 2,
  overflowWrap: "break-word",
  _dark: {
    color: "$success-300",
  },
});

type PostEditHistoryProps = {
  postOwnerId: string;
  postId: number;
};

const statusLabels = {
  approved: "Applied",
  pending: "Pending",
  rejected: "Rejected",
} as const;

const statusColors = {
  approved: "green",
  pending: "orange",
  rejected: "red",
} as const;

const displayValue = (
  value: PostEditHistoryEntry["payload"][keyof PostEditHistoryEntry["payload"]],
): string =>
  value === null || value === undefined || value === ""
    ? "Empty"
    : String(value);

function EditFields({ entry }: { entry: PostEditHistoryEntry }) {
  return (
    <section
      aria-label="Changed fields"
      className={tableRegionClass}
      // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a horizontally scrollable data table must be keyboard focusable
      tabIndex={0}
    >
      <table className={tableClass}>
        <thead className={tableHeadClass}>
          <tr>
            <th className={tableHeaderCellClass} scope="col">
              Field
            </th>
            <th className={tableHeaderCellClass} scope="col">
              Before suggestion
            </th>
            <th className={tableHeaderCellClass} scope="col">
              Suggested
            </th>
          </tr>
        </thead>
        <tbody>
          {FIELD_KEYS.filter((key) => entry.payload[key] !== undefined).map(
            (key) => (
              <tr className={tableRowClass} key={key}>
                <th className={tableHeaderCellClass} scope="row">
                  {FIELD_LABELS[key]}
                </th>
                <td className={beforeCellClass}>
                  {displayValue(entry.previousPayload[key])}
                </td>
                <td className={suggestedCellClass}>
                  {displayValue(entry.payload[key])}
                </td>
              </tr>
            ),
          )}
        </tbody>
      </table>
    </section>
  );
}

function HistoryEntry({
  entry,
  postOwnerId,
  postId,
}: {
  entry: PostEditHistoryEntry;
  postOwnerId: string;
  postId: number;
}) {
  const approve = useApprovePostEdit(postId);
  const reject = useRejectPostEdit(postId);
  const [rejectOpen, setRejectOpen] = useState(false);
  const { actorId, can, canOnOwned } = useCapabilities();
  const isStaff = can("edits:approve");
  const canEditPost = canOnOwned({
    ownerId: postOwnerId,
    own: "posts:edit-own",
    any: "posts:edit-any",
  });
  const isEligibleContributor =
    isStaff || canEditPost || can("posts:suggest-edit");
  const canDecide =
    entry.status === "pending" &&
    actorId !== null &&
    actorId !== entry.suggestedBy &&
    isEligibleContributor;
  const canReject = canDecide && (isStaff || canEditPost);
  const busy = approve.isPending || reject.isPending;

  return (
    <Box border="1px solid" borderRadius="md" p={3}>
      <HStack align="start" justify="space-between">
        <Stack align="start" gap={1}>
          <HStack gap={2}>
            <Badge colorPalette={statusColors[entry.status]}>
              {statusLabels[entry.status]}
            </Badge>
            <Text fontSize="sm" fontWeight="medium">
              {entry.suggestedByName}
            </Text>
          </HStack>
          <Text color="gray.500" fontSize="xs">
            {formatDateUtc(entry.createdAt)}
            {entry.resolvedByName
              ? ` · decided by ${entry.resolvedByName}`
              : ""}
          </Text>
        </Stack>
        {canDecide && (
          <HStack gap={2}>
            <Button
              disabled={busy}
              loading={approve.isPending}
              onClick={() =>
                approve.mutate({
                  editId: entry.id,
                  operationKey: crypto.randomUUID(),
                })
              }
              size="xs"
            >
              Approve
            </Button>
            {canReject && (
              <Button
                disabled={busy}
                loading={reject.isPending}
                onClick={() => setRejectOpen(true)}
                size="xs"
                variant="outline"
              >
                Reject
              </Button>
            )}
          </HStack>
        )}
      </HStack>
      <ConfirmationDialog
        confirmLabel="Reject suggestion"
        confirming={reject.isPending}
        description="This rejects the proposed changes and prevents them from being applied to the post."
        onConfirm={() =>
          reject.mutate(entry.id, {
            onSuccess: () => setRejectOpen(false),
          })
        }
        onOpenChange={setRejectOpen}
        open={rejectOpen}
        title="Reject this suggestion?"
      />
      <Box mt={3}>
        <EditFields entry={entry} />
      </Box>
      {entry.status === "pending" && (
        <Text color="gray.500" fontSize="xs" mt={2}>
          {entry.approvals.length}/{POST_EDIT_REQUIRED_VOTES} uploader approvals
        </Text>
      )}
    </Box>
  );
}

export function PostEditHistory({ postOwnerId, postId }: PostEditHistoryProps) {
  const history = useQuery(postEditsQuery(postId));
  return (
    <Box border="1px" borderRadius="md" p={4} shadow="md">
      <Heading as="h2" mb={3}>
        Edit history
      </Heading>
      {history.isPending && <Text color="gray.500">Loading edit history…</Text>}
      {history.isError && <Text>Could not load edit history.</Text>}
      {history.isSuccess && history.data.length === 0 && (
        <EmptyState
          description="Community edit suggestions will appear here."
          title="No edit suggestions yet"
          titleAs="h3"
        />
      )}
      {history.isSuccess && history.data.length > 0 && (
        <Stack align="stretch" gap={3}>
          {history.data.map((entry) => (
            <HistoryEntry
              entry={entry}
              postOwnerId={postOwnerId}
              key={entry.id}
              postId={postId}
            />
          ))}
        </Stack>
      )}
    </Box>
  );
}
