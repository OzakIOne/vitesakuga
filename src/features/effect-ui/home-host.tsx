import { Router } from "@effect/ui";
import { DevTools } from "@effect/ui-devtools";
import { BrowserHost } from "@effect/ui/html";
import { Effect, Fiber, Layer } from "effect";
import { useEffect, useLayoutEffect, useRef } from "react";
import { type HomeSearchRequest, HomePage } from "src/features/effect-ui/home";
import type { PopularTags } from "src/features/effect-ui/home-data";
import { AppRoute, HomeRoute } from "src/features/effect-ui/routes";

type HomeHostProps = {
  readonly dataLayer: Layer.Layer<PopularTags, never, never>;
  readonly history?: Router.History;
  readonly onSearch: (search: HomeSearchRequest) => void;
};

type ActiveMount = {
  readonly fiber: Fiber.Fiber<unknown, unknown>;
};

const emptyLayer: Layer.Layer<never, never, never> = Layer.empty;

const devToolsLayer: Layer.Layer<never, never, never> =
  import.meta.env.DEV && import.meta.env.MODE === "development"
    ? DevTools.layer({ position: "BottomRight" })
    : emptyLayer;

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

export const HomeHost = ({ dataLayer, history, onSearch }: HomeHostProps) => {
  const hostRef = useRef<HTMLDivElement>(null);
  const onSearchRef = useRef(onSearch);
  const mountRef = useRef<ActiveMount | undefined>(undefined);
  const teardownTimerRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    onSearchRef.current = onSearch;
  }, [onSearch]);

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

    container.replaceChildren();

    const fiber = Effect.runFork(
      Effect.gen(function* () {
        yield* BrowserHost.mountEffect(
          HomePage,
          { route: HomeRoute.Home() },
          container,
          {
            head: false,
            onEmit: (event) =>
              onSearchRef.current({
                query: event.query,
                replace: event.replace,
              }),
          },
        );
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
  }, [dataLayer, history]);

  return <div className="w-full" ref={hostRef} />;
};
