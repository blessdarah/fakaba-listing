import { Modal, Pressable, StyleSheet, View } from "react-native";
import Animated, { FadeIn, ZoomIn } from "react-native-reanimated";
import { Button } from "components/ui/Button";
import { Icon } from "components/ui/Icon";
import { Text } from "components/ui/Text";
import { useTranslation } from "lib/i18n/useTranslation";
import type { Listing } from "lib/types";
import { opacity, radius, useTheme } from "theme";

/** "50 — My listings · Delete": centred confirm with a softer way out. */
export function DeleteListingDialog({
  listing,
  deleting,
  onCancel,
  onDelete,
  onMarkTaken,
}: {
  listing: Listing | null;
  deleting: boolean;
  onCancel: () => void;
  onDelete: (l: Listing) => void;
  onMarkTaken: (l: Listing) => void;
}) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const taken = listing?.status === "taken";
  const photos = listing?.imageUrls?.length ?? 0;

  return (
    <Modal visible={!!listing} transparent animationType="none" onRequestClose={onCancel} statusBarTranslucent>
      <Animated.View entering={FadeIn.duration(180)} style={[styles.root, { backgroundColor: colors.scrim }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={deleting ? undefined : onCancel} accessibilityLabel={t("mine.delete.cancel")} />
        {listing && (
          <Animated.View
            entering={ZoomIn.duration(200)}
            style={[styles.card, { backgroundColor: colors.bg }]}
            accessibilityViewIsModal
            accessibilityRole="alert"
          >
            <View style={[styles.icon, { backgroundColor: colors.dangerTint }]}>
              <Icon name="trash" size={22} color="danger" />
            </View>
            <View style={styles.copy}>
              <Text variant="h2" style={styles.title} accessibilityRole="header">
                {t("mine.delete.title")}
              </Text>
              <Text variant="base" color="inkMuted">
                {t(taken ? "mine.delete.bodyTaken" : "mine.delete.body", {
                  title: listing.title,
                  count: Math.max(photos, 1),
                })}
              </Text>
            </View>
            <View style={styles.actions}>
              <Button
                label={t("mine.delete.confirm")}
                variant="danger"
                loading={deleting}
                onPress={() => onDelete(listing)}
              />
              {!taken && (
                <Button
                  label={t("mine.delete.markTaken")}
                  variant="outline"
                  disabled={deleting}
                  onPress={() => onMarkTaken(listing)}
                />
              )}
              <Pressable
                accessibilityRole="button"
                disabled={deleting}
                onPress={onCancel}
                style={({ pressed }) => [styles.cancel, pressed && { opacity: opacity.pressed }]}
              >
                <Text variant="base" weight="semibold">
                  {t("mine.delete.cancel")}
                </Text>
              </Pressable>
            </View>
          </Animated.View>
        )}
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: "center", alignItems: "center", paddingHorizontal: 24 },
  card: { width: "100%", maxWidth: 342, borderRadius: radius.lg, padding: 24, gap: 16 },
  icon: { width: 48, height: 48, borderRadius: radius.full, alignItems: "center", justifyContent: "center" },
  copy: { gap: 8 },
  title: { lineHeight: 28 },
  actions: { gap: 10, paddingTop: 4 },
  cancel: { height: 40, alignItems: "center", justifyContent: "center" },
});
