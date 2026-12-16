import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";
import { useState } from "react";
import { Pressable, StyleSheet, View, useWindowDimensions } from "react-native";
import { PhotoFill } from "components/home/PhotoFill";
import { BottomSheet } from "components/settings/BottomSheet";
import { Button } from "components/ui/Button";
import { Icon } from "components/ui/Icon";
import { Text } from "components/ui/Text";
import { useTranslation } from "lib/i18n/useTranslation";
import { onboardingGutter, opacity, radius, useTheme } from "theme";
import { MAX_PHOTOS } from "./options";

const GAP = 8;

export async function pickPhotos(remaining: number): Promise<string[]> {
  if (remaining <= 0) return [];
  const res = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    allowsMultipleSelection: true,
    selectionLimit: remaining,
    orderedSelection: true,
    quality: 0.8,
  });
  return res.canceled ? [] : res.assets.map((a) => a.uri).slice(0, remaining);
}

/**
 * "42 — Create 1 · Photos": big cover with COVER tag + remove, then a
 * three-up grid and the dashed "Add · n of 10" tile. Hold a photo to make it
 * the cover; tap it for move / remove.
 */
export function PhotoGrid({ photos, onChange }: { photos: string[]; onChange: (p: string[]) => void }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const inner = width - onboardingGutter * 2;
  const tile = Math.floor((inner - GAP * 2) / 3);
  const [menu, setMenu] = useState<number | null>(null);

  const add = async () => {
    const picked = await pickPhotos(MAX_PHOTOS - photos.length);
    if (picked.length) onChange([...photos, ...picked.filter((p) => !photos.includes(p))].slice(0, MAX_PHOTOS));
  };
  const remove = (i: number) => onChange(photos.filter((_, j) => j !== i));
  const move = (from: number, to: number) => {
    if (to < 0 || to >= photos.length) return;
    const next = [...photos];
    const [p] = next.splice(from, 1);
    next.splice(to, 0, p);
    onChange(next);
  };
  const makeCover = (i: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    move(i, 0);
  };

  const [cover, ...rest] = photos;
  const close = () => setMenu(null);

  return (
    <View style={styles.grid}>
      {cover ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("listingForm.photos.coverLabel")}
          onPress={() => setMenu(0)}
          style={{ width: inner }}
        >
          <PhotoFill uri={cover} seed={cover} style={[styles.cover, { width: inner }]}>
            <View style={styles.coverTop}>
              <View style={styles.coverTag}>
                <Text variant="caps" color="#FFFFFF" style={styles.coverText}>
                  {t("listingForm.photos.cover").toUpperCase()}
                </Text>
              </View>
              <RemoveButton label={t("listingForm.photos.remove")} onPress={() => remove(0)} />
            </View>
          </PhotoFill>
        </Pressable>
      ) : null}

      {rest.map((uri, k) => {
        const i = k + 1;
        return (
          <Pressable
            key={uri}
            accessibilityRole="button"
            accessibilityLabel={t("listingForm.photos.photoLabel", { n: i + 1 })}
            accessibilityHint={t("listingForm.photos.holdHint")}
            onPress={() => setMenu(i)}
            onLongPress={() => makeCover(i)}
            delayLongPress={350}
            style={({ pressed }) => pressed && { opacity: opacity.pressed }}
          >
            <PhotoFill uri={uri} seed={uri} style={[styles.tile, { width: tile, height: tile }]} />
          </Pressable>
        );
      })}

      {photos.length < MAX_PHOTOS && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("listingForm.photos.add")}
          onPress={add}
          style={({ pressed }) => [
            styles.add,
            { width: photos.length ? tile : inner, height: photos.length ? tile : 190, borderColor: colors.inkSubtle },
            pressed && { opacity: opacity.pressed },
          ]}
        >
          <Icon name="plus" size={24} weight="semibold" />
          <Text variant="label">{t("listingForm.photos.add")}</Text>
          <Text variant="caps" color="inkMuted" style={styles.count}>
            {t("listingForm.photos.count", { n: photos.length, max: MAX_PHOTOS })}
          </Text>
        </Pressable>
      )}

      <BottomSheet visible={menu !== null} onClose={close} title={t("listingForm.photos.menuTitle", { n: (menu ?? 0) + 1 })}>
        <View style={styles.menu}>
          {menu !== null && menu > 0 && (
            <Button label={t("listingForm.photos.makeCover")} variant="strong" onPress={() => (makeCover(menu), close())} />
          )}
          {menu !== null && menu > 0 && (
            <Button label={t("listingForm.photos.moveEarlier")} variant="quiet" onPress={() => (move(menu, menu - 1), close())} />
          )}
          {menu !== null && menu < photos.length - 1 && (
            <Button label={t("listingForm.photos.moveLater")} variant="quiet" onPress={() => (move(menu, menu + 1), close())} />
          )}
          {menu !== null && (
            <Button label={t("listingForm.photos.remove")} variant="destructive" onPress={() => (remove(menu), close())} />
          )}
        </View>
      </BottomSheet>
    </View>
  );
}

function RemoveButton({ label, onPress }: { label: string; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={10}
      onPress={onPress}
      style={[styles.remove, { backgroundColor: colors.float }]}
    >
      <Icon name="close" size={14} weight="bold" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", gap: GAP },
  cover: { height: 190, borderRadius: radius.lg, padding: 12 },
  coverTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  coverTag: { backgroundColor: "#121212", borderRadius: radius.xs, paddingVertical: 5, paddingHorizontal: 8 },
  coverText: { fontFamily: "Inter_700Bold" },
  remove: { width: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  tile: { borderRadius: radius.md },
  add: {
    borderRadius: radius.md,
    borderWidth: 2,
    borderStyle: "dashed",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  menu: { gap: 10 },
  count: { fontFamily: "Inter_400Regular", letterSpacing: 0 },
});
