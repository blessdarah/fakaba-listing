/**
 * "41 — Become an agent" art: briefcase, palm check, "À LOUER" sign.
 * Same painted-sign language as components/illustrations (2.5px ink outline,
 * flat fills, round joins). Keeps its colours in dark mode.
 */
import Svg, { Circle, G, Path, Rect, Text as SvgText, type SvgProps } from "react-native-svg";
import { art, fonts } from "theme";

const stroke = {
  stroke: art.ink,
  strokeWidth: 2.5,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

type Props = Omit<SvgProps, "viewBox"> & { width?: number; height?: number };

/** viewBox 240×180, drawn at 260×195 in the design. */
export function BecomeAgentArt({ width = 260, height = 195, ...rest }: Props) {
  return (
    <Svg width={width} height={height} viewBox="0 0 240 180" {...rest}>
      <Path d="M20 160 H220" fill="none" {...stroke} />
      <Rect x={150} y={96} width={6} height={64} fill={art.ink} {...stroke} />
      <Rect x={200} y={110} width={6} height={50} fill={art.ink} {...stroke} />
      <G transform="rotate(-4 178 92)">
        <Rect x={140} y={72} width={76} height={38} rx={4} fill={art.yellow} {...stroke} />
        <SvgText
          x={178}
          y={97}
          textAnchor="middle"
          fontFamily={fonts.display}
          fontSize={13}
          letterSpacing={1}
          fill={art.ink}
        >
          À LOUER
        </SvgText>
      </G>
      <Path d="M74 64 V54 H110 V64" fill="none" {...stroke} />
      <Rect x={44} y={64} width={96} height={70} rx={8} fill={art.ink} {...stroke} />
      <Path d="M44 92 H140" fill="none" stroke={art.paper} strokeWidth={2} strokeLinecap="round" />
      <Rect x={84} y={86} width={16} height={12} rx={2} fill={art.yellow} {...stroke} />
      <Circle cx={132} cy={62} r={16} fill={art.palm} {...stroke} />
      <Path
        d="M125 62 L130 67 L140 56"
        fill="none"
        stroke={art.paper}
        strokeWidth={3}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path d="M30 40 V52 M24 46 H36" fill="none" {...stroke} />
    </Svg>
  );
}
