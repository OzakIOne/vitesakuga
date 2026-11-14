import { BrowserHost } from "@effect/ui/html";
import { Effect, Fiber } from "effect";
import { useEffect, useLayoutEffect, useRef } from "react";
import {
  HomePage,
  type HomeSearchRequest,
  type PopularTag,
} from "src/features/effect-ui/home";

type HomeHostProps = {
  readonly popularTags: ReadonlyArray<PopularTag>;
  readonly onSearch: (search: HomeSearchRequest) => void;
};

type HomeRoot = {
  readonly setProps: (props: {
    readonly popularTags: ReadonlyArray<PopularTag>;
  }) => void;
};

export const HomeHost = ({ popularTags, onSearch }: HomeHostProps) => {
  const hostRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HomeRoot | undefined>(undefined);
  const onSearchRef = useRef(onSearch);
  const initialPopularTagsRef = useRef(popularTags);

  useEffect(() => {
    onSearchRef.current = onSearch;
  }, [onSearch]);

  useLayoutEffect(() => {
    const container = hostRef.current;
    if (container === null) return;

    container.replaceChildren();

    const fiber = Effect.runFork(
      Effect.scoped(
        Effect.gen(function* () {
          const root = yield* BrowserHost.mountEffect(
            HomePage,
            { popularTags: initialPopularTagsRef.current },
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
          rootRef.current = root;
          yield* Effect.never;
        }),
      ),
    );

    return () => {
      rootRef.current = undefined;
      Effect.runFork(Fiber.interrupt(fiber));
    };
  }, []);

  useEffect(() => {
    rootRef.current?.setProps({ popularTags });
  }, [popularTags]);

  return <div className="w-full" ref={hostRef} />;
};
