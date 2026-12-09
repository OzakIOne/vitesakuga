import { Effect, Layer } from "effect";
import {
  DeleteSavedSearch,
  SaveSearch,
} from "src/features/effect-ui/home-commands";
import type { SavedSearch } from "src/features/effect-ui/home-data";
import {
  AllTags,
  PopularTags,
  Session,
  SavedSearches,
} from "src/features/effect-ui/home-data";
import type { HomeDataServices } from "src/features/effect-ui/home-data-layer";
import { HomeMessage } from "src/features/effect-ui/home-messages";

const demoTags = [
  { id: 1, name: "action", postCount: 8 },
  { id: 2, name: "one piece", postCount: 5 },
  { id: 3, name: "sakuga", postCount: 12 },
];

const demoSavedSearches: ReadonlyArray<SavedSearch> = [
  {
    created_at: "2026-01-01T00:00:00.000Z",
    date_range: "all",
    id: 1,
    name: "Action scenes",
    q: "action",
    sort_by: "newest",
    tags: [],
  },
];

export const demoDataLayer = ({
  popularTags = demoTags,
  savedSearches = demoSavedSearches,
  session = { actorId: "demo", hasMutationActor: true },
}: {
  popularTags?: ReadonlyArray<{ id: number; name: string; postCount: number }>;
  savedSearches?: ReadonlyArray<SavedSearch>;
  session?: { actorId: string | null; hasMutationActor: boolean };
} = {}): Layer.Layer<HomeDataServices, never, never> =>
  Layer.mergeAll(
    AllTags.toLayer(() =>
      Effect.succeed(popularTags.map(({ id, name }) => ({ id, name }))),
    ),
    PopularTags.toLayer(() => Effect.succeed(popularTags)),
    Session.toLayer(() => Effect.succeed(session)),
    SavedSearches.toLayer(() => Effect.succeed(savedSearches)),
    SaveSearch.toLayer((input) =>
      Effect.succeed(HomeMessage.SucceededSaveSearch({ name: input.name })),
    ),
    DeleteSavedSearch.toLayer(({ id }) =>
      Effect.succeed(HomeMessage.SucceededDeleteSavedSearch({ id })),
    ),
  );
