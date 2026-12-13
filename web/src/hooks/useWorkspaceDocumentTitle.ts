import { useTranslation } from "react-i18next";
import { useWorkspaceTabsStore } from "../stores/WorkspaceTabsStore";
import { useWorkflowManager } from "../contexts/WorkflowManagerContext";
import useGlobalChatStore from "../stores/GlobalChatStore";
import { hasAutomaticTitle } from "../utils/automaticTitle";
import { tabDisplayTitle } from "../components/workspace/tabTypeIdentity";
import { useWisaDocumentTitle } from "./useWisaDocumentTitle";

/**
 * Keep the browser tab title on the active workspace tab. Every open tab
 * stays mounted, so a surface that set the title itself would leave it behind
 * when the user moves to another tab.
 */
export const useWorkspaceDocumentTitle = (): void => {
  const { t } = useTranslation();
  const activeTab = useWorkspaceTabsStore((state) =>
    state.tabs.find((tab) => tab.id === state.activeTabId)
  );
  const automaticWorkflow = useWorkflowManager((state) => activeTab?.type === "workflow" &&
    hasAutomaticTitle(state.openWorkflows.find(({ id }) => id === activeTab.ref)));
  const automaticChat = useGlobalChatStore((state) => activeTab?.type === "chat" &&
    hasAutomaticTitle(state.threads[activeTab.ref]));
  const activeTitle = activeTab ? tabDisplayTitle(activeTab, t, automaticWorkflow || automaticChat) : null;
  useWisaDocumentTitle(activeTitle);
};
