import type { ToasterService } from "./toaster";

export const copyPostLink = (input: {
  readonly postId: number;
  readonly toaster: Pick<ToasterService["Service"], "push">;
}): void => {
  const showFailure = () => {
    input.toaster.push({ kind: "error", title: "Could not copy post link" });
  };
  const clipboard = globalThis.navigator?.clipboard;
  if (globalThis.window === undefined || clipboard === undefined) {
    showFailure();
    return;
  }
  const url = `${globalThis.window.location.origin}/posts/${input.postId}`;
  void clipboard.writeText(url).then(() => {
    input.toaster.push({ kind: "success", title: "Post link copied" });
  }, showFailure);
};
