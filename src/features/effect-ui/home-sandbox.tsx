import "src/styles/app.css";
import { Router } from "@effect/ui";
import { createRoot } from "react-dom/client";
import { demoDataLayer } from "src/features/effect-ui/home-demo-layers";
import { HomeHost } from "src/features/effect-ui/home-host";
import type {
  HomeSavedSearchRequest,
  HomeSearchRequest,
} from "src/features/effect-ui/home-messages";

const dataLayer = demoDataLayer();

const lastSearch = document.createElement("output");
lastSearch.id = "sandbox-last-search";
document.body.appendChild(lastSearch);

const onSearch = (search: HomeSearchRequest) => {
  lastSearch.textContent = `requested ${search.replace ? "replace" : "push"}: ${search.query}`;
};

const onTag = (name: string) => {
  lastSearch.textContent = `requested tag: ${name}`;
};

const onSavedSearch = (search: HomeSavedSearchRequest) => {
  lastSearch.textContent = `requested saved search: ${search.q} (${search.dateRange}, ${search.sortBy}, ${search.tags.join(", ")})`;
};

const onTagFilter = (filter: {
  readonly q: string;
  readonly tags: ReadonlyArray<string>;
}) => {
  lastSearch.textContent = `requested tag filter: ${filter.q} [${filter.tags.join(", ")}]`;
};

const root = document.getElementById("root");
if (root === null) throw new Error("Sandbox root element is missing");

createRoot(root).render(
  <HomeHost
    dataLayer={dataLayer}
    history={Router.memoryHistory("/")}
    onSavedSearch={onSavedSearch}
    onSearch={onSearch}
    onTag={onTag}
    onTagFilter={onTagFilter}
  />,
);
