import { ResponsiveImage, SPACING } from "./ui_primitives";
import { resolveStaticMediaUri } from "../utils/resolveMediaUri";

const LOGO_SRC = resolveStaticMediaUri("/wisa-logo.png") ?? "";
const LOGO_SIZES = {
  small: { pixels: 24, padding: SPACING.xs },
  large: { pixels: 64, padding: SPACING.md }
} as const;

interface LogoProps {
  size?: keyof typeof LOGO_SIZES;
  decorative?: boolean;
}

export default function Logo({ size = "small", decorative = false }: LogoProps) {
  const { pixels, padding } = LOGO_SIZES[size];
  return (
    <ResponsiveImage
      src={LOGO_SRC}
      alt={decorative ? "" : "WISA Studio"}
      fit="contain"
      showErrorFallback={false}
      sx={{
        boxSizing: "content-box",
        width: pixels,
        height: pixels,
        p: padding,
        flexShrink: 0,
        alignSelf: "center"
      }}
    />
  );
}
