import { createServerFn } from "@tanstack/react-start";

export const renderHomeWidget = createServerFn().handler(async () => {
  const { renderHome } = await import("./home-render");
  return renderHome();
});
