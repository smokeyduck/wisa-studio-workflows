import { useSyncExternalStore, type ReactElement } from "react";
import { Agentation } from "agentation";
import type { createBrowserRouter } from "react-router-dom";

interface DevFeedbackProps {
  router: Pick<ReturnType<typeof createBrowserRouter>, "state" | "subscribe">;
}

export default function DevFeedback({ router }: DevFeedbackProps): ReactElement {
  // Agentation reads the URL when it renders. Router pushes don't fire popstate.
  useSyncExternalStore(router.subscribe, () => router.state.location);

  return <Agentation appName="Wisa" enableKeyboardShortcuts={false} useHashLocation />;
}
