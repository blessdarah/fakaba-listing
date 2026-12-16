import { useEffect, useRef } from "react";
import { Platform, StyleSheet, View } from "react-native";
import MapView, { type Region as MapRegion } from "react-native-maps";
import Svg, { Circle, Path } from "react-native-svg";
import { DEFAULT_REGION, geocodeTown, type LatLng } from "lib/geo";
import { art, radius, useTheme } from "theme";

const ZOOM = { latitudeDelta: 0.012, longitudeDelta: 0.012 };
const PIN_W = 36;
const PIN_H = 46;

/**
 * "Pin the gate — Drag the map": the pin stays in the middle, the agent moves
 * the map under it. Recentres on the town when it changes.
 */
export function PinMap({
  value,
  town,
  neighbourhood,
  onChange,
}: {
  value?: LatLng;
  town?: string;
  neighbourhood?: string;
  onChange: (p: LatLng) => void;
}) {
  const { colors, isDark } = useTheme();
  const mapRef = useRef<MapView>(null);
  const ready = useRef(false);
  const lastPlace = useRef<string | null>(value ? `${neighbourhood ?? ""}|${town ?? ""}` : null);

  // New town / neighbourhood → fly there (neighbourhood first, then town).
  useEffect(() => {
    const key = `${neighbourhood ?? ""}|${town ?? ""}`;
    if (!town?.trim() || lastPlace.current === key) return;
    lastPlace.current = key;
    let alive = true;
    (async () => {
      const hit = (neighbourhood ? await geocodeTown(`${neighbourhood}, ${town}`) : null) ?? (await geocodeTown(town));
      if (!alive || !hit) return;
      mapRef.current?.animateToRegion({ ...hit, ...ZOOM }, 400);
      onChange(hit);
    })();
    return () => {
      alive = false;
    };
    // onChange is stable enough for this; re-running on it would refly the map.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [town, neighbourhood]);

  const onRegionChangeComplete = (r: MapRegion) => {
    if (!ready.current) return;
    onChange({ latitude: r.latitude, longitude: r.longitude });
  };

  return (
    <View style={[styles.frame, { backgroundColor: colors.surface }]}>
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        initialRegion={value ? { ...value, ...ZOOM } : DEFAULT_REGION}
        onMapReady={() => {
          ready.current = true;
        }}
        onRegionChangeComplete={onRegionChangeComplete}
        mapType={Platform.OS === "ios" ? "mutedStandard" : "standard"}
        userInterfaceStyle={isDark ? "dark" : "light"}
        showsPointsOfInterests={false}
        showsCompass={false}
        toolbarEnabled={false}
        pitchEnabled={false}
        rotateEnabled={false}
      />
      <View pointerEvents="none" style={styles.pinWrap}>
        <Svg width={PIN_W} height={PIN_H} viewBox="0 0 36 46">
          <Path
            d="M18 2C9 2 2 9 2 18c0 12 16 26 16 26s16-14 16-26C34 9 27 2 18 2Z"
            fill={art.yellow}
            stroke={art.ink}
            strokeWidth={2.5}
            strokeLinejoin="round"
          />
          <Circle cx={18} cy={18} r={6} fill={art.paper} stroke={art.ink} strokeWidth={2.5} />
        </Svg>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { height: 170, borderRadius: radius.lg, overflow: "hidden" },
  // Tip of the pin sits on the map's centre.
  pinWrap: {
    position: "absolute",
    left: "50%",
    top: "50%",
    marginLeft: -PIN_W / 2,
    marginTop: -PIN_H + 2,
  },
});
