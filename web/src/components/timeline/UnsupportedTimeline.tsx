import { useTranslation } from "react-i18next";
import type { TimelineSequence } from "@nodetool-ai/timeline";
import { MAX_SUPPORTED_WORKING_COLOR_SPACE_VERSION } from "@nodetool-ai/timeline";
import { AlertBanner, FlexColumn, Text, SPACING } from "../ui_primitives";

export function UnsupportedTimeline({
  sequence
}: {
  sequence: TimelineSequence;
}): React.ReactElement {
  const { t } = useTranslation();
  return (
    <FlexColumn gap={SPACING.md} sx={{ p: SPACING.md }}>
      <Text>{sequence.name}</Text>
      <AlertBanner severity="warning">
        {t("timelineCopy.unsupported.colorVersion", {
          version: sequence.workingColorSpaceVersion,
          maxVersion: MAX_SUPPORTED_WORKING_COLOR_SPACE_VERSION
        })}
      </AlertBanner>
      <Text>
        {t("timelineCopy.unsupported.readOnly")}
      </Text>
      <Text>
        {sequence.width} × {sequence.height} · {sequence.fps} fps ·{" "}
        {(sequence.durationMs / 1000).toFixed(1)} s
      </Text>
      <Text>
        {t("timelineCopy.unsupported.counts", { tracks: sequence.tracks.length, clips: sequence.clips.length })}
      </Text>
    </FlexColumn>
  );
}
