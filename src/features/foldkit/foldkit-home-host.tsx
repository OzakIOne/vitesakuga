import { Runtime } from "foldkit";
import { useEffect, useLayoutEffect, useRef } from "react";
import {
  createFoldkitHomeProgram,
  homePorts,
  type HomeNavigationIntent,
  type PopularTag,
} from "src/features/foldkit/foldkit-home-program";

type FoldkitHomeHostProps = {
  readonly popularTags: ReadonlyArray<PopularTag>;
  readonly onNavigation: (intent: HomeNavigationIntent) => void;
};

export const FoldkitHomeHost = ({
  popularTags,
  onNavigation,
}: FoldkitHomeHostProps) => {
  const hostRef = useRef<HTMLDivElement>(null);
  const initialPopularTagsRef = useRef(popularTags);
  const programRef = useRef<
    ReturnType<typeof createFoldkitHomeProgram> | undefined
  >(undefined);
  const onNavigationRef = useRef(onNavigation);
  const embedHandleRef = useRef<
    Runtime.EmbedHandle<typeof homePorts> | undefined
  >(undefined);

  useEffect(() => {
    onNavigationRef.current = onNavigation;
  }, [onNavigation]);

  useLayoutEffect(() => {
    const container = hostRef.current;
    if (container === null) return;

    const program =
      programRef.current ??
      createFoldkitHomeProgram({
        container,
        popularTags: initialPopularTagsRef.current,
      });
    programRef.current = program;

    const handle = Runtime.embed(program);
    embedHandleRef.current = handle;
    const unsubscribe = handle.ports.navigationRequested.subscribe((intent) =>
      onNavigationRef.current(intent),
    );

    return () => {
      unsubscribe();
      handle.dispose();
      embedHandleRef.current = undefined;
    };
  }, []);

  useEffect(() => {
    if (popularTags === initialPopularTagsRef.current) return;

    const handle = embedHandleRef.current;
    if (handle === undefined) return;

    handle.ports.popularTagsChanged.send(popularTags);
  }, [popularTags]);

  return <div className="w-full" id="foldkit-home" ref={hostRef} />;
};
