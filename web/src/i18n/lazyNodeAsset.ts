import { useEffect, useSyncExternalStore } from "react";

/** Load display assets once, only when a Vietnamese metadata surface mounts. */
export function lazyNodeAsset<T>(load: () => Promise<T>): {
  useAsset: (locale: string | undefined, enabled?: boolean) => T | undefined;
  preload: () => Promise<T>;
} {
  let asset: T | undefined;
  let loading: Promise<T> | undefined;
  const listeners = new Set<() => void>();
  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
  };
  const getSnapshot = () => asset;
  const preload = () => (loading ??= load().then((loaded) => {
    asset = loaded;
    listeners.forEach((listener) => listener());
    return loaded;
  }));

  function useAsset(locale: string | undefined, enabled = true): T | undefined {
    const active = enabled && locale === "vi";
    const data = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
    useEffect(() => {
      if (active) {
        void preload().catch(() => undefined); // Missing assets use the source text.
      }
    }, [active]);
    return active ? data : undefined;
  }

  return { useAsset, preload };
}
