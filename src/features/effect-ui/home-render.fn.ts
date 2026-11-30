import { createServerFn } from "@tanstack/react-start";
import { Schema } from "effect";
import { parseStrict } from "src/lib/effect/schema.utils";

const inputSchema = Schema.Struct({ url: Schema.String });

export const renderHomeWidget = createServerFn()
  .validator(parseStrict(inputSchema))
  .handler(async ({ data }) => {
    const { renderHome } = await import("./home-render");
    return renderHome(data.url);
  });
