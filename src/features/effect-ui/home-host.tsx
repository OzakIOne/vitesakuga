import { Router } from "@effect/ui";
import type { Renderer } from "@effect/ui";
import { BrowserHost, HtmlHydrate } from "@effect/ui/html";
import { Effect, Fiber, Layer, Option } from "effect";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { type HomeSearchRequest, HomePage } from "src/features/effect-ui/home";
import type { HomeDataServices } from "src/features/effect-ui/home-data-layer";
import type { HomeSavedSearchRequest } from "src/features/effect-ui/home-messages";
import { AppRoute, HomeRoute } from "src/features/effect-ui/routes";
import { css } from "src/styles/css";

const hostContainerClass = css.class({
  width: "full",
});

type HomeHostProps = {
  readonly dataLayer: Layer.Layer<HomeDataServices, never, never>;
  readonly history?: Router.History;
  readonly onSavedSearch: (search: HomeSavedSearchRequest) => void;
  readonly onSearch: (search: HomeSearchRequest) => void;
  readonly onTag: (name: string) => void;
  readonly onTagFilter: (filter: {
    readonly q: string;
    readonly tags: ReadonlyArray<string>;
  }) => void;
  readonly ssr?:
    | { readonly html: string; readonly state: Renderer.State }
    | undefined;
};

type ActiveMount = {
  readonly fiber: Fiber.Fiber<unknown, unknown>;
};

const emptyLayer: Layer.Layer<never, never, never> = Layer.empty;

const devToolsLayer: Layer.Layer<never, never, never> =
  import.meta.env.DEV && import.meta.env.MODE === "development"
    ? Layer.unwrap(
        Effect.promise(() =>
          import("@effect/ui-devtools").then(({ DevTools }) =>
            DevTools.layer({
              position: "BottomRight",
              server: "http://127.0.0.1:4775",
            }),
          ),
        ),
      )
    : emptyLayer;

const routeAt = (url: string): HomeRoute =>
  Option.getOrElse(HomeRoute.parse(url), () => HomeRoute.Home());

const urlOf = (): string =>
  `${window.location.pathname}${window.location.search}${window.location.hash}`;

const hostHistory = (): Router.History => ({
  current: () => ({ state: window.history.state, url: urlOf() }),
  go: (delta) => {
    window.history.go(delta);
  },
  listen: (popped) => {
    const listener = () => {
      popped(urlOf(), window.history.state);
    };

    window.addEventListener("popstate", listener);

    return () => {
      window.removeEventListener("popstate", listener);
    };
  },
  load: (href) => {
    window.location.assign(href);
  },
  push: (url, state) => {
    window.history.pushState(state, "", url);
  },
  replace: (url, state) => {
    window.history.replaceState(state, "", url);
  },
});

export const HomeHost = ({
  dataLayer,
  history,
  onSavedSearch,
  onSearch,
  onTag,
  onTagFilter,
  ssr,
}: HomeHostProps) => {
  const hostRef = useRef<HTMLDivElement>(null);
  const onSavedSearchRef = useRef(onSavedSearch);
  const onSearchRef = useRef(onSearch);
  const onTagFilterRef = useRef(onTagFilter);
  const onTagRef = useRef(onTag);
  const mountRef = useRef<ActiveMount | undefined>(undefined);
  const teardownTimerRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    onSavedSearchRef.current = onSavedSearch;
    onSearchRef.current = onSearch;
    onTagFilterRef.current = onTagFilter;
    onTagRef.current = onTag;
  }, [onSavedSearch, onSearch, onTag, onTagFilter]);

  useLayoutEffect(() => {
    const container = hostRef.current;
    if (container === null) return;

    const cleanup = () => {
      if (teardownTimerRef.current !== undefined) {
        window.clearTimeout(teardownTimerRef.current);
      }

      teardownTimerRef.current = window.setTimeout(() => {
        teardownTimerRef.current = undefined;
        const active = mountRef.current;
        if (active === undefined) return;

        mountRef.current = undefined;
        Effect.runFork(Fiber.interrupt(active.fiber));
      }, 0);
    };

    if (teardownTimerRef.current !== undefined) {
      window.clearTimeout(teardownTimerRef.current);
      teardownTimerRef.current = undefined;
    }

    if (mountRef.current !== undefined) return cleanup;

    if (ssr === undefined) container.replaceChildren();

    const fiber = Effect.runFork(
      Effect.gen(function* () {
        const onEmit = (
          event:
            | {
                readonly _tag: "RequestedSavedSearch";
                dateRange: "all" | "today" | "week" | "month";
                q: string;
                sortBy: "newest" | "oldest";
                tags: ReadonlyArray<string>;
              }
            | {
                readonly _tag: "RequestedSearch";
                query: string;
                replace: boolean;
              }
            | {
                readonly _tag: "RequestedTagFilter";
                q: string;
                tags: ReadonlyArray<string>;
              }
            | { readonly _tag: "RequestedTag"; name: string },
        ) => {
          if (event._tag === "RequestedSearch") {
            onSearchRef.current({
              query: event.query,
              replace: event.replace,
            });
            return;
          }

          if (event._tag === "RequestedSavedSearch") {
            onSavedSearchRef.current({
              dateRange: event.dateRange,
              q: event.q,
              sortBy: event.sortBy,
              tags: event.tags,
            });
            return;
          }

          if (event._tag === "RequestedTagFilter") {
            onTagFilterRef.current({ q: event.q, tags: event.tags });
            return;
          }

          onTagRef.current(event.name);
        };

        if (ssr === undefined) {
          yield* BrowserHost.mountEffect(
            HomePage,
            { route: routeAt((history ?? hostHistory()).current().url) },
            container,
            { head: false, onEmit },
          );
        } else {
          yield* HtmlHydrate.hydrateEffect(
            HomePage,
            { route: routeAt((history ?? hostHistory()).current().url) },
            container,
            ssr.state,
            { head: false, onEmit },
          );
        }

        yield* Effect.never;
      }).pipe(
        Effect.scoped,
        Effect.provide([
          Router.make({
            history: history ?? hostHistory(),
            routes: AppRoute,
          }),
          dataLayer,
          devToolsLayer,
        ]),
      ),
    );

    mountRef.current = { fiber };

    return cleanup;
  }, [dataLayer, history, ssr]);

  const html = useMemo(
    () => (ssr === undefined ? undefined : { __html: ssr.html }),
    [ssr],
  );

  return (
    <div
      className={hostContainerClass}
      dangerouslySetInnerHTML={html}
      ref={hostRef}
    />
  );
};
