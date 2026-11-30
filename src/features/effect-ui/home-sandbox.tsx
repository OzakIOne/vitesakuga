import "src/styles/app.css";
import { Router } from "@effect/ui";
import { Effect } from "effect";
import { createRoot } from "react-dom/client";
import type { HomeSearchRequest } from "src/features/effect-ui/home";
import { type PopularTag, PopularTags } from "src/features/effect-ui/home-data";
import { HomeHost } from "src/features/effect-ui/home-host";

const popularTags: ReadonlyArray<PopularTag> = [
  { id: 1, name: "action", postCount: 8 },
  { id: 2, name: "one piece", postCount: 5 },
  { id: 3, name: "sakuga", postCount: 12 },
];

const dataLayer = PopularTags.toLayer(() => Effect.succeed(popularTags));

const lastSearch = document.createElement("output");
lastSearch.id = "sandbox-last-search";
document.body.appendChild(lastSearch);

const onSearch = (search: HomeSearchRequest) => {
  lastSearch.textContent = `requested ${search.replace ? "replace" : "push"}: ${search.query}`;
};

const onTag = (name: string) => {
  lastSearch.textContent = `requested tag: ${name}`;
};

const root = document.getElementById("root");
if (root === null) throw new Error("Sandbox root element is missing");

createRoot(root).render(
  <HomeHost
    dataLayer={dataLayer}
    history={Router.memoryHistory("/")}
    onSearch={onSearch}
    onTag={onTag}
  />,
);
