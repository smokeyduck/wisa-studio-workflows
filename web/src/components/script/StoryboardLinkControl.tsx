/**
 * StoryboardLinkControl — the script header's half of the script ↔ storyboard
 * link.
 *
 * Unlinked: *Create storyboard* derives one shot per line, linked, with the
 * words projected into it. Linked: *Open storyboard* navigates to the board.
 * Link problems on that board are shown here too, so the script side sees a
 * broken link without opening the board.
 *
 * The back-pointer is the persisted `scripts.storyboard_id`, so a reload still
 * shows *Open storyboard* — see {@link useScriptStoryboardLink}.
 */

import { memo, useCallback } from "react";
import { useTranslation } from "react-i18next";
import DashboardOutlinedIcon from "@mui/icons-material/DashboardOutlined";

import {
  AlertBanner,
  EditorButton,
  FlexColumn,
  SPACING
} from "../ui_primitives";
import { useScriptStoryboardLink } from "../../stores/script/ScriptStore";
import { useWorkspaceTabsStore } from "../../stores/WorkspaceTabsStore";
import { useDeriveStoryboard } from "../../hooks/script/useDeriveStoryboard";
import { useBoardScriptLinkIssues } from "../../hooks/storyboard/useBoardScriptLinkIssues";

interface StoryboardLinkControlProps {
  scriptId: string;
}

const StoryboardLinkControlInner = ({
  scriptId
}: StoryboardLinkControlProps) => {
  const { t } = useTranslation();
  const storyboardId = useScriptStoryboardLink(scriptId);
  const openTab = useWorkspaceTabsStore((state) => state.openTab);
  const { derive, deriving, error } = useDeriveStoryboard();
  const { messages } = useBoardScriptLinkIssues(storyboardId ?? "");

  const onDerive = useCallback(() => {
    void derive(scriptId).catch(() => {
      // Reported through `error`; swallow so the click handler stays quiet.
    });
  }, [derive, scriptId]);

  const onOpen = useCallback(() => {
    if (!storyboardId) {
      return;
    }
    openTab({
      type: "storyboard",
      ref: storyboardId,
      mode: "edit",
      title: t("batch2_27.panels.storyboard")
    });
  }, [openTab, storyboardId, t]);

  return (
    <FlexColumn gap={SPACING.xs}>
      <EditorButton
        size="small"
        variant="text"
        startIcon={<DashboardOutlinedIcon />}
        onClick={storyboardId ? onOpen : onDerive}
        disabled={deriving}
        tooltip={
          storyboardId
            ? t("scriptStoryboardControl.openHint")
            : t("scriptStoryboardControl.createHint")
        }
      >
        {storyboardId
          ? t("i18n-next53.appBuilder.storyboard.openStoryboard")
          : deriving
            ? t("screen_assets.collections.creating")
            : t("pass3_32.projects.home.createCards.storyboard.title")}
      </EditorButton>
      {error && (
        <AlertBanner severity="error" compact>
          {error}
        </AlertBanner>
      )}
      {messages.map((message) => (
        <AlertBanner key={message} severity="warning" compact>
          {message}
        </AlertBanner>
      ))}
    </FlexColumn>
  );
};

export const StoryboardLinkControl = memo(StoryboardLinkControlInner);
StoryboardLinkControl.displayName = "StoryboardLinkControl";

export default StoryboardLinkControl;
