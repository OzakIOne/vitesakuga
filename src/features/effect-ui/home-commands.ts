import { Command } from "@effect/ui";
import { Schema } from "effect";
import {
  deleteSavedSearchInputSchema,
  saveSearchInputSchema,
  SavedSearchesTag,
} from "src/features/effect-ui/home-data";
import { HomeMessage } from "src/features/effect-ui/home-messages";

export class SaveSearch extends Command.Service<SaveSearch>()(
  "home/SaveSearch",
  {
    args: saveSearchInputSchema,
    success: HomeMessage,
    invalidates: () => [SavedSearchesTag],
  },
) {}

export class DeleteSavedSearch extends Command.Service<DeleteSavedSearch>()(
  "home/DeleteSavedSearch",
  {
    args: deleteSavedSearchInputSchema,
    success: HomeMessage,
    invalidates: () => [SavedSearchesTag],
  },
) {}

export type HomeCommandServices = SaveSearch | DeleteSavedSearch;

export const saveSearchArgs = Schema.decodeUnknownOption(saveSearchInputSchema);
