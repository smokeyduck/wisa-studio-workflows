import { ogImage, ogSize, ogContentType } from "../../lib/og";

export const alt = "Wisa Pricing — free Studio, your own keys to every provider";
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return ogImage(
    "Free to download. Pay providers, not us.",
    "Wisa is free and open source. Your own keys to every provider — no markup.",
    { image: "screen_canvas.png", accent: "amber", eyebrow: "Pricing" }
  );
}
