import Svg, { Circle, Path } from "react-native-svg";
import { useTheme, type Palette } from "theme";

/**
 * Line glyphs from the create-listing artboards that the shared Icon set
 * doesn't carry (kept local so components/ui stays untouched).
 */
type GlyphName = "minus" | "sun" | "retry" | "link" | "whatsapp";

const STROKE: Record<GlyphName, number> = { minus: 2.6, sun: 2, retry: 2.2, link: 2, whatsapp: 2 };

export function Glyph({
  name,
  size = 18,
  color = "ink",
}: {
  name: GlyphName;
  size?: number;
  color?: keyof Palette | (string & {});
}) {
  const { colors } = useTheme();
  const stroke = (color in colors ? colors[color as keyof Palette] : color) as string;
  const common = { fill: "none", stroke, strokeWidth: STROKE[name], strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {name === "minus" && <Path d="M5 12h14" {...common} />}
      {name === "sun" && (
        <>
          <Circle cx={12} cy={12} r={4} {...common} />
          <Path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M5 19l1.5-1.5M17.5 6.5 19 5" {...common} />
        </>
      )}
      {name === "retry" && <Path d="M20 12a8 8 0 1 1-2.34-5.66M20 4v5h-5" {...common} />}
      {name === "link" && (
        <Path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1" {...common} />
      )}
      {name === "whatsapp" && <Path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" {...common} />}
    </Svg>
  );
}
