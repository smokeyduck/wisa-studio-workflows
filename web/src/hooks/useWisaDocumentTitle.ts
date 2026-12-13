import { useEffect } from "react";

export const WISA_STUDIO_NAME = "WISA Studio";

export function wisaDocumentTitle(title?: string | null): string {
  const label = title?.trim();
  return label ? `${label} · ${WISA_STUDIO_NAME}` : WISA_STUDIO_NAME;
}

/** The app shell owns the browser tab title and the Electron window title. */
export function useWisaDocumentTitle(title?: string | null): void {
  useEffect(() => {
    const previous = document.title;
    document.title = wisaDocumentTitle(title);
    return () => { document.title = previous; };
  }, [title]);
}
