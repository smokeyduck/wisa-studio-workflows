import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import AutoFixHighOutlinedIcon from "@mui/icons-material/AutoFixHighOutlined";
import AnimationOutlinedIcon from "@mui/icons-material/AnimationOutlined";
import PaletteOutlinedIcon from "@mui/icons-material/PaletteOutlined";
import LayersOutlinedIcon from "@mui/icons-material/LayersOutlined";
import CodeIcon from "@mui/icons-material/Code";
import DashboardOutlinedIcon from "@mui/icons-material/DashboardOutlined";
import HistoryOutlinedIcon from "@mui/icons-material/HistoryOutlined";
import MovieCreationOutlinedIcon from "@mui/icons-material/MovieCreationOutlined";
import MovieFilterOutlinedIcon from "@mui/icons-material/MovieFilterOutlined";
import PianoOutlinedIcon from "@mui/icons-material/PianoOutlined";
import SubtitlesOutlinedIcon from "@mui/icons-material/SubtitlesOutlined";
import TuneOutlinedIcon from "@mui/icons-material/TuneOutlined";
import ViewTimelineOutlinedIcon from "@mui/icons-material/ViewTimelineOutlined";
import LiveTvOutlinedIcon from "@mui/icons-material/LiveTvOutlined";
import type { TFunction } from "i18next";

import type { DockPanelRegistration } from "../../dock/panelRegistry";
import type { TimelinePanelId } from "../../../stores/timeline/TimelineDockLayout";

type TimelinePanelRegistration = DockPanelRegistration & { readonly id: TimelinePanelId };

const icon = { fontSize: "small" } as const;

/** The panels the timeline dock can hold. In DAW mode the program panel holds the DAW workspace. */
export function timelinePanelRegistrations(dawMode: boolean): readonly TimelinePanelRegistration[] {
  return [
    { id: "program", title: dawMode ? "DAW" : "Program", titleKey: dawMode ? undefined : "batch2_27.panels.program", icon: <LiveTvOutlinedIcon {...icon} />, defaultRegion: "viewport" },
    { id: "source", title: "Source", titleKey: "batch2_27.panels.source", icon: <MovieFilterOutlinedIcon {...icon} />, defaultRegion: "viewport" },
    { id: "tracks", title: "Timeline", titleKey: "batch2_27.panels.timeline", icon: <ViewTimelineOutlinedIcon {...icon} />, defaultRegion: "bottom" },
    { id: "transcript", title: "Script", titleKey: "batch2_27.panels.script", icon: <SubtitlesOutlinedIcon {...icon} />, defaultRegion: "left" },
    { id: "storyboard", title: "Storyboard", titleKey: "batch2_27.panels.storyboard", icon: <DashboardOutlinedIcon {...icon} />, defaultRegion: "left" },
    { id: "inspector", title: "Inspector", titleKey: "batch2_27.panels.inspector", icon: <TuneOutlinedIcon {...icon} />, defaultRegion: "right" },
    { id: "effectControls", title: "Effect Controls", titleKey: "batch2_27.panels.effectControls", icon: <LayersOutlinedIcon {...icon} />, defaultRegion: "right" },
    { id: "motion", title: "Motion", titleKey: "batch2_27.panels.motion", icon: <AnimationOutlinedIcon {...icon} />, defaultRegion: "right" },
    { id: "color", title: "Color", titleKey: "batch2_27.panels.color", icon: <PaletteOutlinedIcon {...icon} />, defaultRegion: "right" },
    { id: "shot", title: "Shot", titleKey: "batch2_27.panels.shot", icon: <MovieCreationOutlinedIcon {...icon} />, defaultRegion: "right" },
    { id: "instruments", title: "Instruments", titleKey: "batch2_27.panels.instruments", icon: <PianoOutlinedIcon {...icon} />, defaultRegion: "right" },
    { id: "assistant", title: "Assistant", titleKey: "batch2_27.panels.assistant", icon: <AutoAwesomeIcon {...icon} />, defaultRegion: "right" },
    { id: "ai", title: "AI", icon: <AutoFixHighOutlinedIcon {...icon} />, defaultRegion: "right" },
    { id: "history", title: "History", titleKey: "batch2_27.panels.history", icon: <HistoryOutlinedIcon {...icon} />, defaultRegion: "right" },
    { id: "code", title: "Code", titleKey: "batch2_27.panels.code", icon: <CodeIcon {...icon} />, defaultRegion: "right" }
  ];
}

/** What Open <panel> says when the panel has nothing to show yet. */
export function unavailablePanelNotice(id: TimelinePanelId, t?: TFunction): string {
  if (!t) {
    const fallbacks: Partial<Record<TimelinePanelId, string>> = {
      tracks: "DAW mode has its own track view. Turn it off (Alt+M) to open the Timeline panel.",
      source: "Select an asset in Assets to open it in Source.",
      shot: "Select a shot clip to open its Shot panel.",
      instruments: "Add a MIDI track to use Instruments.",
      code: "This timeline has no code.",
      transcript: "This timeline has no script."
    };
    return fallbacks[id] ?? `The ${id} panel has nothing to show yet.`;
  }
  const notices: Partial<Record<TimelinePanelId, string>> = {
  // Tracks has no view only in DAW mode, which lays out its own tracks.
    tracks: t("batch2_27.unavailable.tracks"),
    source: t("batch2_27.unavailable.source"),
    shot: t("batch2_27.unavailable.shot"),
    instruments: t("batch2_27.unavailable.instruments"),
    code: t("batch2_27.unavailable.code"),
    transcript: t("batch2_27.unavailable.transcript")
  };
  return notices[id] ?? t("batch2_27.unavailable.generic", { panel: id });
}
