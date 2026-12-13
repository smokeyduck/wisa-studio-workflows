import { renderHook, waitFor } from "@testing-library/react";

import { nodeEnumDisplay, nodeFieldDisplay, useNodeFields } from "../nodeFieldDisplay";
import { NODE_HELP_LIMITATIONS_VI, OPAQUE_ENUM_HELP_SOURCES } from "../nodeHelpLimitationsVi";
import verbatimOptions from "../nodeEnumVerbatim.json";

it("localizes Sound Key without changing the machine name, notes or Bézier symbols", async () => {
  const source = Object.freeze({ name: "soundKey", title: "Sound Key" });
  const nodeType = "kie.audio.GenerateSounds";
  const { result, rerender } = renderHook(({ locale }) => {
    const fields = useNodeFields(locale);
    return {
      caption: nodeFieldDisplay(fields, nodeType, "properties", source).label,
      note: nodeEnumDisplay(fields, nodeType, source.name, 0, 1, "C#m"),
      bezierCaption: nodeFieldDisplay(fields, "nodetool.video.EaseCurve", "properties", { name: "x1", title: "X1" }).label
    };
  }, { initialProps: { locale: "en" } });

  expect(result.current.caption).toBeUndefined();
  rerender({ locale: "vi" });
  await waitFor(() => expect(result.current.caption).toBe("Giọng nhạc"));
  expect(result.current.note ?? "C#m").toBe("C#m");
  expect(result.current.bezierCaption ?? "X1").toBe("X1");
  expect(source).toEqual({ name: "soundKey", title: "Sound Key" });
  rerender({ locale: "en" });
  expect(result.current.caption).toBeUndefined();
});

it("keeps the original property help available when locale or source changes", async () => {
  const description = "Duration of the fade-in effect in seconds.";
  const { result, rerender } = renderHook(({ locale, sourceHelp }) => {
    const fields = useNodeFields(locale);
    return nodeFieldDisplay(fields, "nodetool.audio.FadeIn", "properties", {
      name: "duration", title: "Duration", description: sourceHelp
    }).help ?? sourceHelp;
  }, { initialProps: { locale: "vi", sourceHelp: description } });

  await waitFor(() => expect(result.current).toBe("Thời lượng hiệu ứng tăng dần, tính bằng giây."));
  rerender({ locale: "vi", sourceHelp: "Duration in milliseconds." });
  expect(result.current).toBe("Duration in milliseconds.");
  rerender({ locale: "en", sourceHelp: description });
  expect(result.current).toBe(description);
});

it("localizes supplemented sample-rate help without changing its serializable default", async () => {
  const property = Object.freeze({
    name: "sample_rate",
    title: "Sample Rate",
    description: "Sample rate of the generated silence in Hz.",
    default: 44100
  });
  const original = JSON.stringify(property);
  const originalHelp: string = property.description;
  const { result, rerender } = renderHook(({ locale, sourceHelp }) => {
    const fields = useNodeFields(locale);
    const source = sourceHelp === originalHelp ? property : { ...property, description: sourceHelp };
    return {
      shown: nodeFieldDisplay(fields, "nodetool.audio.CreateSilence", "properties", source).help ?? sourceHelp,
      differentNode: nodeFieldDisplay(fields, "nodetool.audio.CreateSilenceV2", "properties", source).help,
      differentField: nodeFieldDisplay(fields, "nodetool.audio.CreateSilence", "outputs", source).help
    };
  }, { initialProps: { locale: "vi", sourceHelp: originalHelp } });

  await waitFor(() => expect(result.current.shown).toBe("Tần số lấy mẫu của âm thanh im lặng được tạo, tính bằng Hz."));
  expect(result.current.differentNode).toBeUndefined();
  expect(result.current.differentField).toBeUndefined();
  rerender({ locale: "en", sourceHelp: originalHelp });
  expect(result.current.shown).toBe(originalHelp);
  rerender({ locale: "vi", sourceHelp: "Changed sample rate." });
  expect(result.current.shown).toBe("Changed sample rate.");
  expect(JSON.stringify(property)).toBe(original);
  expect(property.default).toBe(44100);
});

it("retains the visible source limits and does not invent meanings for unclear provider help", async () => {
  const cropped = "Driving audio URL for image-based generation modes. The model uses this audio to drive lip-sync or action-matched video generation. Supported only with `image`, or with `image` and…";
  const unclear = "Do not broadcast.";
  const { result } = renderHook(() => {
    const fields = useNodeFields("vi");
    return {
      cropped: nodeFieldDisplay(fields, "atlascloud.video.Wan27ImageToVideo", "properties", { name: "audio", description: cropped }).help,
      invariant: nodeFieldDisplay(fields, "fal.image_to_image.ImageutilsDepth", "properties", { name: "depth_and_normal", description: "depth_and_normal" }).help,
      unclear: nodeFieldDisplay(fields, "kie.audio.GenerateSounds", "properties", { name: "soundTempo", description: unclear }).help
    };
  });
  await waitFor(() => expect(result.current.cropped).toContain("Chỉ hỗ trợ với `image`, hoặc với `image` và…"));
  expect(result.current.invariant).toBeUndefined();
  expect(result.current.unclear).toBe("Nguồn KIE chỉ ghi “Do not broadcast.” và không giải thích trường nhịp độ hoặc ý nghĩa của các giá trị.");
});

it.each(NODE_HELP_LIMITATIONS_VI)("shows a qualified note for $nodeType only on the exact property source in vi", async ({ nodeType, field, source, note }) => {
  const property = Object.freeze({ name: field, description: source });
  const { result, rerender } = renderHook(({ locale }) => {
    const fields = useNodeFields(locale);
    return {
      matched: nodeFieldDisplay(fields, nodeType, "properties", property).help,
      changed: nodeFieldDisplay(fields, nodeType, "properties", { ...property, description: `${source} Updated.` }).help,
      other: nodeFieldDisplay(fields, nodeType, "outputs", property).help
    };
  }, { initialProps: { locale: "vi" } });
  await waitFor(() => expect(result.current.matched).toBe(note));
  expect(result.current.changed).toBeUndefined();
  expect(result.current.other).toBeUndefined();
  rerender({ locale: "en" });
  expect(result.current.matched).toBeUndefined();
  expect(property.description).toBe(source);
});

it.each(OPAQUE_ENUM_HELP_SOURCES)("leaves the codes literal for $nodeType and qualifies only the known source", async ({ nodeType, field, source }) => {
  const [, tuple] = Object.entries(verbatimOptions[nodeType]).find(([key]) => key === field) ?? [];
  const [branch, codes] = tuple ?? [];
  if (typeof branch !== "number" || !codes || typeof codes !== "object") {
    throw new Error(`Missing opaque option fixture for ${nodeType}.${field}`);
  }
  const entries = Object.entries(codes).filter((entry): entry is [string, string] => typeof entry[1] === "string");
  expect(entries.length).toBeGreaterThan(0);
  const values: string[] = [];
  for (const [index, code] of entries) {
    values[Number(index)] = code;
  }
  const property = { name: field, description: source, type: { type: "enum", type_args: [], values, optional: false } };
  const saved = JSON.stringify(property);
  const { result } = renderHook(() => useNodeFields("vi"));
  await waitFor(() => expect(result.current).toBeDefined());
  for (const [index, code] of entries) {
    expect(nodeEnumDisplay(result.current, nodeType, field, branch, Number(index), code)).toBe(code);
    expect(nodeFieldDisplay(result.current, nodeType, "properties", property).help).toContain(code);
  }
  expect(nodeFieldDisplay(result.current, nodeType, "properties", { ...property, description: "Updated description." }).help).toBeUndefined();
  const differentBranch = { ...property, type: { ...property.type, values: undefined, type_args: [property.type] } };
  expect(nodeFieldDisplay(result.current, nodeType, "properties", differentBranch).help).not.toContain("Các mã này");
  expect(JSON.stringify(property)).toBe(saved);
});

it("matches voice aliases by source and keeps provider voice and resolution codes unchanged", async () => {
  const sourceVoice = "Delicate Daisy - Excited 🤩";
  const { result } = renderHook(() => {
    const fields = useNodeFields("vi");
    return {
      alias: nodeEnumDisplay(fields, "fal.image_to_video.HeygenAvatar4ImageToVideo", "voice", 0, 34, sourceVoice),
      moved: nodeEnumDisplay(fields, "fal.image_to_video.HeygenAvatar4ImageToVideo", "voice", 0, 33, sourceVoice),
      changed: nodeEnumDisplay(fields, "fal.image_to_video.HeygenAvatar4ImageToVideo", "voice", 0, 34, "Daisy"),
      voiceId: nodeEnumDisplay(fields, "fal.text_to_audio.SeedTtsV3", "voice", 0, 0, "owen_en"),
      resolution: nodeEnumDisplay(fields, "fal.3d_to_3d.Hi3dTexture", "resolution", 0, 3, "1536pro")
    };
  });
  await waitFor(() => expect(result.current.alias).toBe("Delicate Daisy — Hào hứng 🤩"));
  expect(result.current.moved).toBeUndefined();
  expect(result.current.changed).toBeUndefined();
  expect(result.current.voiceId).toBeUndefined();
  expect(result.current.resolution).toBeUndefined();
  expect(sourceVoice).toBe("Delicate Daisy - Excited 🤩");
});
