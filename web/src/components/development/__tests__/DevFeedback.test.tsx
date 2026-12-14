import { act, render } from "@testing-library/react";
import { Agentation } from "agentation";
import { createBrowserRouter } from "react-router-dom";
import DevFeedback from "../DevFeedback";

jest.mock("agentation", () => ({ Agentation: jest.fn(() => null) }));

it("keeps local Wisa feedback in sync with client-side navigation", async () => {
  const originalPath = window.location.href;
  const renderedPaths: string[] = [];
  jest.mocked(Agentation).mockImplementation(() => {
    renderedPaths.push(window.location.pathname);
    return null;
  });
  const router = createBrowserRouter([{ path: "*", element: null }]);
  const subscribe = jest.spyOn(router, "subscribe").mockReturnValue(jest.fn());
  const view = render(<DevFeedback router={router} />);
  try {
    const [props] = jest.mocked(Agentation).mock.lastCall ?? [];
    expect(props).toEqual({
      appName: "Wisa",
      enableKeyboardShortcuts: false,
      useHashLocation: true
    });

    act(() => {
      window.history.pushState(null, "", "/workspace");
      router.state.location = { ...router.state.location, pathname: "/workspace" };
      const [notify] = subscribe.mock.lastCall ?? [];
      notify?.(router.state, { deletedFetchers: [], newErrors: null, flushSync: false });
    });
    expect(renderedPaths).toEqual([new URL(originalPath).pathname, "/workspace"]);
  } finally {
    view.unmount();
    router.dispose();
    window.history.replaceState(null, "", originalPath);
  }
});
