import { Effect, Layer } from "effect";
import {
  DeleteSavedSearch,
  SaveSearch,
} from "src/features/effect-ui/home-commands";
import {
  AllTags,
  PopularTags,
  Session,
  SavedSearches,
} from "src/features/effect-ui/home-data";
import { HomeMessage } from "src/features/effect-ui/home-messages";
import { getUserSessionContext } from "src/lib/auth/auth.middleware";
import { defaultServerFns } from "src/lib/server-fns.defaults";

const { deleteSavedSearch, fetchSavedSearches, saveSearch } =
  defaultServerFns.savedSearches;
const { getAllPopularTags, getAllTags } = defaultServerFns.tags;

export const PopularTagsLayer = PopularTags.toLayer(() =>
  Effect.tryPromise({
    catch: (error) =>
      new Error(
        `popular tags: ${error instanceof Error ? error.message : String(error)}`,
      ),
    try: () => getAllPopularTags(),
  }).pipe(Effect.orDie),
);

export const AllTagsLayer = AllTags.toLayer(() =>
  Effect.tryPromise({
    catch: (error) => new Error(String(error)),
    try: () => getAllTags(),
  }).pipe(Effect.orDie),
);

export const SessionLayer = Session.toLayer(() =>
  Effect.tryPromise({
    catch: (error) => new Error(String(error)),
    try: () =>
      getUserSessionContext().then(({ capabilities }) => ({
        actorId: capabilities.actorId,
        hasMutationActor: capabilities.hasMutationActor,
      })),
  }).pipe(Effect.orDie),
);

export const SavedSearchesLayer = SavedSearches.toLayer(() =>
  Effect.tryPromise({
    catch: (error) => new Error(String(error)),
    try: () => fetchSavedSearches(),
  }).pipe(Effect.orDie),
);

export const SaveSearchLayer = SaveSearch.toLayer(
  Effect.succeed((input) =>
    Effect.tryPromise({
      catch: (error) => error,
      try: () => saveSearch({ data: input }),
    }).pipe(
      Effect.match({
        onFailure: (error) =>
          HomeMessage.FailedSaveSearch({
            reason: `Could not save the search: ${String(error)}`,
          }),
        onSuccess: ({ name }) => HomeMessage.SucceededSaveSearch({ name }),
      }),
    ),
  ),
);

export const DeleteSavedSearchLayer = DeleteSavedSearch.toLayer(
  Effect.succeed(({ id }) =>
    Effect.tryPromise({
      catch: (error) => error,
      try: () => deleteSavedSearch({ data: { id } }),
    }).pipe(
      Effect.match({
        onFailure: (error) =>
          HomeMessage.FailedDeleteSavedSearch({
            reason: `Could not delete the saved search: ${String(error)}`,
          }),
        onSuccess: () => HomeMessage.SucceededDeleteSavedSearch({ id }),
      }),
    ),
  ),
);

export const HomeDataLayer = Layer.mergeAll(
  AllTagsLayer,
  PopularTagsLayer,
  SessionLayer,
  SavedSearchesLayer,
  SaveSearchLayer,
  DeleteSavedSearchLayer,
);

export type HomeDataServices =
  | AllTags
  | PopularTags
  | Session
  | SavedSearches
  | SaveSearch
  | DeleteSavedSearch;
