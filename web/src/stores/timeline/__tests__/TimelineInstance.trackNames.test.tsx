import type { ReactNode } from "react";
import { act, renderHook } from "@testing-library/react";
import { makeSequence, makeTrack } from "@nodetool-ai/timeline";
import TranslationProvider from "../../../contexts/TranslationProvider";
import { useSettingsStore } from "../../SettingsStore";
import { TimelineProvider, useTimelineStoreApi } from "../TimelineInstance";

const setLocale = (locale: "vi" | "en") => useSettingsStore.getState().updateSettings({ locale });

afterEach(() => useSettingsStore.getState().updateSettings({ locale: "en" }));

it("names new tracks in the current locale without changing the loaded document or replacing its store", () => {
  setLocale("vi");
  const { result } = renderHook(useTimelineStoreApi, {
    wrapper: ({ children }: { children: ReactNode }) => (
      <TranslationProvider><TimelineProvider>{children}</TimelineProvider></TranslationProvider>
    )
  });
  const doc = result.current;
  const imported = makeTrack({ type: "overlay", name: "overlay 1" });
  const sequence = makeSequence({ tracks: [imported] });
  const original = JSON.stringify(sequence);
  let overlayId = "";
  act(() => {
    doc.getState().loadSequence(sequence);
    overlayId = doc.getState().insertTrack("overlay", 0);
    doc.getState().addTrack("subtitle", "overlay 1");
    doc.getState().getOrCreateAudioTrack();
    doc.getState().duplicateTrack(imported.id);
  });
  expect(doc.getState().tracks.map(({ type, name }) => [type, name])).toEqual([
    ["overlay", "Lớp phủ 2"], ["overlay", "overlay 1"], ["overlay", "overlay 1 (bản sao)"],
    ["subtitle", "overlay 1"], ["audio", "Âm thanh"]
  ]);
  const beforeSwitch = JSON.stringify(doc.getState().tracks);
  act(() => setLocale("en"));
  expect(result.current).toBe(doc);
  expect(JSON.stringify(doc.getState().tracks)).toBe(beforeSwitch);
  act(() => doc.getState().addTrack("overlay"));
  expect(doc.getState().tracks.at(-1)).toMatchObject({ type: "overlay", name: "Overlay 6" });
  act(() => setLocale("vi"));
  expect(doc.getState().tracks.find(({ id }) => id === overlayId)?.name).toBe("Lớp phủ 2");
  expect(JSON.stringify(sequence)).toBe(original);
});
