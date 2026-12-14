import { act, renderHook } from "@testing-library/react";
import {
  useWorkspaceTabsStore,
  type WorkspaceTab
} from "../../stores/WorkspaceTabsStore";
import { createElement, type ReactNode } from "react";
import { I18nextProvider } from "react-i18next";
import { createAppI18n } from "../../i18n/i18n";
import { markAutomaticTitle } from "../../utils/automaticTitle";
import { useWorkspaceDocumentTitle } from "../useWorkspaceDocumentTitle";
import { wisaDocumentTitle } from "../useWisaDocumentTitle";

jest.mock("../../contexts/WorkflowManagerContext", () => ({
  useWorkflowManager: (select: (state: { openWorkflows: { id: string }[] }) => unknown) => select({ openWorkflows: mockWorkflows })
}));

const mockWorkflows: { id: string }[] = [];

const tab = (id: string, title: string): WorkspaceTab =>
  ({ id, title, type: "page", ref: id, mode: "view" }) as WorkspaceTab;

describe("useWorkspaceDocumentTitle", () => {
  it("follows the active tab when the user leaves a game", () => {
    useWorkspaceTabsStore.setState({
      tabs: [tab("game", "Lumen"), tab("personal", "Personal")],
      activeTabId: "game"
    });
    renderHook(() => useWorkspaceDocumentTitle());
    expect(document.title).toBe("Lumen · Wisa");

    act(() => {
      useWorkspaceTabsStore.setState({ activeTabId: "personal" });
    });
    expect(document.title).toBe("Personal · Wisa");
  });

  it("changes an automatic workflow title while leaving a matching user title literal", async () => {
    const draft = { id: "draft" };
    markAutomaticTitle(draft);
    mockWorkflows.push(draft);
    const tabs = [
      { ...tab("draft", "New workflow"), type: "workflow" as const },
      { ...tab("user", "New workflow"), type: "workflow" as const }
    ];
    useWorkspaceTabsStore.setState({ tabs, activeTabId: "draft" });
    const i18n = createAppI18n("vi");
    const { unmount } = renderHook(useWorkspaceDocumentTitle, {
      wrapper: ({ children }: { children: ReactNode }) => createElement(I18nextProvider, { i18n }, children)
    });
    try {
      expect(document.title).toBe("Quy trình mới · Wisa");
      await act(() => i18n.changeLanguage("en"));
      expect(document.title).toBe("New workflow · Wisa");
      await act(() => i18n.changeLanguage("vi"));
      act(() => useWorkspaceTabsStore.setState({ activeTabId: "user" }));
      expect(document.title).toBe("New workflow · Wisa");
    } finally {
      unmount();
      mockWorkflows.length = 0;
    }
  });

  it("falls back to the display brand without an active tab", () => {
    expect(wisaDocumentTitle(null)).toBe("Wisa");
    expect(wisaDocumentTitle("  ")).toBe("Wisa");
  });
});
