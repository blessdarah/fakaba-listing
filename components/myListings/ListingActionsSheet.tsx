import * as Haptics from "expo-haptics";
import { Modal, Pressable, StyleSheet, View } from "react-native";
import Animated, { SlideInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { PhotoFill } from "components/home/PhotoFill";
import { Icon, type IconName } from "components/ui/Icon";
import { Text } from "components/ui/Text";
import { useTranslation } from "lib/i18n/useTranslation";
import type { Listing } from "lib/types";
import { opacity, radius, useTheme } from "theme";

export type ListingAction = "edit" | "taken" | "hide" | "show" | "delete";

/**
 * "49 — My listings · Actions". Same scrim/grabber as settings/BottomSheet,
 * but the header is the listing itself rather than a Bricolage title.
 */
export function ListingActionsSheet({
  listing,
  onClose,
  onAction,
}: {
  listing: Listing | null;
  onClose: () => void;
  onAction: (action: ListingAction, listing: Listing) => void;
}) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const status = listing?.status === "taken" ? "taken" : listing?.status === "active" ? "active" : "inactive";
  const views = listing?.viewCount ?? 0;

  const options: { action: ListingAction; icon: IconName; label: string; sub?: string }[] = [
    { action: "edit", icon: "pencil", label: t("mine.sheet.edit") },
    ...(status === "active"
      ? [
          { action: "taken" as const, icon: "check" as const, label: t("mine.sheet.markTaken"), sub: t("mine.sheet.markTakenSub") },
          { action: "hide" as const, icon: "eyeOff" as const, label: t("mine.sheet.hide"), sub: t("mine.sheet.hideSub") },
        ]
      : status === "inactive"
        ? [
            { action: "show" as const, icon: "eye" as const, label: t("mine.sheet.showAgain"), sub: t("mine.sheet.showAgainSub") },
            { action: "taken" as const, icon: "check" as const, label: t("mine.sheet.markTaken"), sub: t("mine.sheet.markTakenSub") },
          ]
        : [{ action: "show" as const, icon: "eye" as const, label: t("mine.sheet.relist"), sub: t("mine.sheet.relistSub") }]),
  ];

  const pick = (action: ListingAction) => {
    if (!listing) return;
    Haptics.selectionAsync().catch(() => {});
    onAction(action, listing);
  };

  return (
    <Modal visible={!!listing} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.root}>
        <Pressable
          style={[StyleSheet.absoluteFill, { backgroundColor: colors.scrim }]}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel={t("mine.sheet.close")}
        />
        {listing && (
          <Animated.View
            entering={SlideInDown.duration(260)}
            style={[styles.sheet, { backgroundColor: colors.bg, paddingBottom: Math.max(insets.bottom, 16) + 4 }]}
            accessibilityViewIsModal
          >
            <View style={styles.grabberRow}>
              <View style={[styles.grabber, { backgroundColor: colors.line }]} />
            </View>

            <View style={[styles.header, { borderBottomColor: colors.line }]}>
              <PhotoFill uri={listing.imageUrls?.[0]} seed={listing.id} style={styles.thumb} />
              <View style={styles.headerText}>
                <Text variant="base" weight="semibold" numberOfLines={1} style={styles.headerTitle}>
                  {listing.title}
                </Text>
                <Text variant="label" color="inkMuted" style={styles.regular}>
                  {[t(`mine.sheet.status.${status}`), t("mine.viewCount", { count: views })].join(" · ")}
                </Text>
              </View>
            </View>

            {options.map((o) => (
              <Pressable
                key={o.action}
                accessibilityRole="button"
                onPress={() => pick(o.action)}
                style={({ pressed }) => [styles.option, pressed && { opacity: opacity.pressed }]}
              >
                <Icon name={o.icon} size={20} />
                <View style={styles.optionText}>
                  <Text variant="body" weight="medium" style={styles.optionLabel}>
                    {o.label}
                  </Text>
                  {o.sub ? (
                    <Text variant="label" color="inkMuted" style={styles.regular}>
                      {o.sub}
                    </Text>
                  ) : null}
                </View>
              </Pressable>
            ))}

            <Pressable
              accessibilityRole="button"
              onPress={() => pick("delete")}
              style={({ pressed }) => [
                styles.option,
                { borderTopColor: colors.line, borderTopWidth: StyleSheet.hairlineWidth * 2 },
                pressed && { opacity: opacity.pressed },
              ]}
            >
              <Icon name="trash" size={20} color="danger" />
              <Text variant="body" weight="semibold" color="danger" style={styles.optionLabel}>
                {t("mine.sheet.delete")}
              </Text>
            </Pressable>
          </Animated.View>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: "flex-end" },
  sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 20, paddingTop: 10 },
  grabberRow: { alignItems: "center", paddingBottom: 14 },
  grabber: { width: 40, height: 5, borderRadius: 3 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingBottom: 14,
    borderBottomWidth: StyleSheet.hairlineWidth * 2,
  },
  thumb: { width: 48, height: 48, borderRadius: radius.sm },
  headerText: { flex: 1, gap: 2 },
  headerTitle: { lineHeight: 18 },
  regular: { fontFamily: "Inter_400Regular" },
  option: { flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 16 },
  optionText: { flex: 1, gap: 2 },
  optionLabel: { fontSize: 16, lineHeight: 20 },
});
