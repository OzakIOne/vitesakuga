import { useCapabilities } from "src/lib/auth/capabilities.context";
import { css } from "src/styles/css";

const noticeClass = css.class({
  display: "block",
  borderRadius: "md",
  borderWidth: "1px",
  borderStyle: "solid",
  borderColor: "$warning-200",
  backgroundColor: "$warning-50",
  paddingInline: 4,
  paddingBlock: 3,
  fontSize: "sm",
  color: "$warning-800",
  _dark: {
    borderColor: "$warning-900",
    backgroundColor: "$warning-950/40",
    color: "$warning-200",
  },
});

const reasonClass = css.class({
  marginTop: 1,
});

export const SuspendedAccountNotice = () => {
  const { suspended, suspensionReason } = useCapabilities();
  if (!suspended) return null;

  return (
    <output aria-label="Account suspension" className={noticeClass}>
      <p>Your account is suspended. Content changes are disabled.</p>
      {suspensionReason && (
        <p className={reasonClass}>Reason: {suspensionReason}</p>
      )}
    </output>
  );
};
