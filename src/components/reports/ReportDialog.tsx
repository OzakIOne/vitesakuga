import { Portal } from "@ark-ui/react";
import { useState } from "react";
import { Button } from "src/components/ui/button";
import { VStack } from "src/components/ui/layout";
import { Dialog } from "src/components/ui/overlay";
import { Text } from "src/components/ui/typography";
import type { PostReportReason } from "src/lib/db/schema";
import { REPORT_REASON_LABELS } from "src/lib/db/schema";
import { useSubmitReport } from "src/lib/reports/reports.hooks";
import { css } from "src/styles/css";
import { srOnlyClass } from "src/styles/primitives";

const reasonsFieldsetClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: 2,
});

const reasonLabelClass = css.class({
  display: "flex",
  cursor: "pointer",
  alignItems: "center",
  gap: 2,
  borderRadius: "md",
  borderWidth: "1px",
  borderStyle: "solid",
  borderColor: "$tone-200",
  paddingInline: 3,
  paddingBlock: 2,
  fontSize: "sm",
  _hover: { backgroundColor: "$tone-50" },
  _dark: {
    borderColor: "$tone-700",
    _hover: { backgroundColor: "$tone-800" },
  },
});

const radioInputClass = css.class({
  accentColor: "$accent-600",
});

type ReportDialogProps = {
  onCancel: () => void;
  postId: number;
};

// SAFETY: REPORT_REASON_LABELS is contract-checked with `satisfies` against
// Record<PostReportReason, string>, so its keys are exactly the reason union.
const REPORT_REASONS = Object.keys(REPORT_REASON_LABELS) as PostReportReason[];

export function ReportDialog({ onCancel, postId }: ReportDialogProps) {
  const [reason, setReason] = useState<PostReportReason | null>(null);
  const submitReport = useSubmitReport(postId);

  const handleSubmit = () => {
    if (!reason || submitReport.isPending) return;
    submitReport.mutate(reason, { onSuccess: onCancel });
  };

  return (
    <Dialog.Root
      defaultOpen
      onEscapeKeyDown={onCancel}
      onInteractOutside={onCancel}
      onOpenChange={(e) => {
        if (!e.open) onCancel();
      }}
    >
      <Portal>
        <Dialog.Backdrop />
        <Dialog.Positioner>
          <Dialog.Content maxW="sm">
            <Dialog.Header>
              <Dialog.Title>Report this post</Dialog.Title>
              <Dialog.CloseTrigger onClick={onCancel} />
            </Dialog.Header>

            <Dialog.Body>
              <VStack align="stretch" gap={2}>
                <Text color="gray.500" fontSize="sm">
                  Why are you reporting this post?
                </Text>
                <fieldset className={reasonsFieldsetClass}>
                  <legend className={srOnlyClass}>Report reason</legend>
                  {REPORT_REASONS.map((value) => (
                    <label className={reasonLabelClass} key={value}>
                      <input
                        checked={reason === value}
                        className={radioInputClass}
                        name="report-reason"
                        onChange={() => setReason(value)}
                        type="radio"
                        value={value}
                      />
                      {REPORT_REASON_LABELS[value]}
                    </label>
                  ))}
                </fieldset>
              </VStack>
            </Dialog.Body>

            <Dialog.Footer>
              <Button
                disabled={!reason || submitReport.isPending}
                loading={submitReport.isPending}
                onClick={handleSubmit}
                size="sm"
              >
                Submit report
              </Button>
              <Button onClick={onCancel} size="sm" variant="ghost">
                Cancel
              </Button>
            </Dialog.Footer>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  );
}
