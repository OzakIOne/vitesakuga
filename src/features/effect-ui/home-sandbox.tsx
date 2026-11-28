import "src/styles/app.css";
import { createRoot } from "react-dom/client";
import type {
  HomeSearchRequest,
  PopularTag,
} from "src/features/effect-ui/home";
import { HomeHost } from "src/features/effect-ui/home-host";

const popularTags: ReadonlyArray<PopularTag> = [
  { id: 1, name: "action", postCount: 8 },
  { id: 2, name: "one piece", postCount: 5 },
  { id: 3, name: "sakuga", postCount: 12 },
];

const lastSearch = document.createElement("output");
lastSearch.id = "sandbox-last-search";
document.body.appendChild(lastSearch);

const onSearch = (search: HomeSearchRequest) => {
  lastSearch.textContent = `requested ${search.replace ? "replace" : "push"}: ${search.query}`;
};

const root = document.getElementById("root");
if (root === null) throw new Error("Sandbox root element is missing");

createRoot(root).render(
  <HomeHost onSearch={onSearch} popularTags={popularTags} />,
);
