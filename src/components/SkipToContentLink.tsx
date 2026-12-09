import { css } from "src/styles/css";

const MAIN_CONTENT_ID = "main-content";

const skipLinkClass = css.class({
  position: "absolute",
  width: "1px",
  height: "1px",
  padding: 0,
  margin: "-1px",
  overflow: "hidden",
  clipPath: "inset(50%)",
  whiteSpace: "nowrap",
  borderWidth: 0,
  _focus: {
    position: "fixed",
    top: 2,
    left: 2,
    zIndex: "50",
    width: "auto",
    height: "auto",
    margin: 0,
    paddingInline: 3,
    paddingBlock: 2,
    overflow: "visible",
    clipPath: "none",
    whiteSpace: "normal",
    borderRadius: "sm",
    backgroundColor: "$white",
    color: "$tone-900",
    fontSize: "sm",
    fontWeight: "medium",
    boxShadow: "md",
  },
  _dark: {
    _focus: {
      backgroundColor: "$tone-900",
      color: "$tone-100",
    },
  },
});

export function SkipToContentLink() {
  const focusMainContent = () => {
    document.getElementById(MAIN_CONTENT_ID)?.focus();
  };

  return (
    <a
      className={skipLinkClass}
      href={`#${MAIN_CONTENT_ID}`}
      onClick={focusMainContent}
    >
      Skip to content
    </a>
  );
}
