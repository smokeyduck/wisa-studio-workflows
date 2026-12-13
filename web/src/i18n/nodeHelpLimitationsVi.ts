// Source-qualified notes, not translations of the provider descriptions.
export const NODE_HELP_LIMITATIONS_VI = [
  {
    nodeType: "kie.audio.GenerateSounds",
    field: "soundTempo",
    source: "Do not broadcast.",
    note: "Nguồn KIE chỉ ghi “Do not broadcast.” và không giải thích trường nhịp độ hoặc ý nghĩa của các giá trị."
  },
  {
    nodeType: "replicate.image.upscale.DiffBIR",
    field: "disable_preprocess_model",
    source: "Disables the initial preprocessing step using SwinIR. Turn this off if your input image is already of high quality and doesn't require restoration.",
    note: "Theo mô tả trên Replicate, tùy chọn này liên quan đến bước tiền xử lý ảnh bằng SwinIR. Tên trường và hướng dẫn bật/tắt trong nguồn mâu thuẫn, nên chưa thể xác nhận trạng thái nào bỏ qua bước này."
  }
] as const;

export const OPAQUE_ENUM_HELP_SOURCES = [
  {
    nodeType: "fal.image_to_3d.Reconviagen05",
    field: "multi_image_strategy",
    source: "Strategy for combining multi-view conditioning. 'adaptive_guidance_weight' works best in most cases. Only used when more than one image is provided."
  },
  {
    nodeType: "fal.image_to_video.ViduTemplateToVideo",
    field: "template",
    source: "AI video template to use. Pricing varies by template: Standard templates (hug, kiss, love_pose, etc.) cost 4 credits ($0.20), Premium templates (lunar_newyear, dynasty_dress, dreamy_wedding, etc.) cost 6 credits ($0.30), and Advanced templates (live_photo) cost 10 credits ($0.50)."
  },
  {
    nodeType: "fal.video_to_video.LightxRecamera",
    field: "mode",
    source: "Camera motion mode."
  },
  {
    nodeType: "replicate.image.generate.P_Image_Edit",
    field: "replicate_weights",
    source: "Task to perform with P-Edit."
  }
] as const;
