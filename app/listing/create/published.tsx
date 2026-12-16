import * as Linking from "expo-linking";
import { useLocalSearchParams, type Href } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { BackHandler, Linking as RNLinking, Pressable, ScrollView, Share, StyleSheet, View } from "react-native";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { PublishedArt } from "components/illustrations";
import { useListingForm } from "components/listingForm/FormContext";
import { Glyph } from "components/listingForm/glyphs";
import { Button } from "components/ui/Button";
import { Icon } from "components/ui/Icon";
import { Text } from "components/ui/Text";
import { formatPrice } from "lib/format";
import { useTranslation } from "lib/i18n/useTranslation";
import { areaOf } from "lib/listing";
import { onboardingGutter, opacity, radius, useTheme, type Palette } from "theme";

/** "47 — Listing published". */
export default function PublishedScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const { draft, editing, publishedId, leave } = useListingForm();
  const params = useLocalSearchParams<{ id?: string }>();
  const id = params.id ?? publishedId ?? "";

  const title = (draft.title ?? "").trim();
  const area = areaOf({ address: draft.neighbourhood ?? "", location: draft.town ?? "" });
  const link = Linking.createURL(`listing/${id}`);
  const unit = draft.deal === "rent" || !draft.deal ? t("feed.perMonth") : t("feed.fcfa");
  const message = t("listingForm.published.shareText", {
    title,
    price: `${formatPrice(draft.price)} ${unit}`,
    area,
    link,
  });

  // Android back leaves the flow instead of walking back into the form.
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      leave();
      return true;
    });
    return () => sub.remove();
  }, [leave]);

  const shareStatus = async () => {
    const wa = `whatsapp://send?text=${encodeURIComponent(message)}`;
    try {
      // openURL (not canOpenURL) so iOS doesn't need the scheme whitelisted.
      return await RNLinking.openURL(wa);
    } catch {
      // No WhatsApp: fall through to the share sheet.
    }
    Share.share({ message }).catch(() => {});
  };

  const shareLink = () => Share.share({ message: link, url: link }).catch(() => {});

  return (
    <View style={[styles.root, { backgroundColor: colors.bg }]}>
      <StatusBar style={isDark ? "light" : "dark"} />
      <ScrollView
        contentContainerStyle={{ paddingTop: insets.top + 48, paddingBottom: 24 }}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View entering={FadeIn.duration(400)} style={styles.art}>
          <PublishedArt width={320} height={240} />
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(120).duration(320)} style={styles.copy}>
          <Text variant="display" style={styles.title} accessibilityRole="header">
            {editing ? t("listingForm.published.updatedTitle") : t("listingForm.published.title")}
          </Text>
          <Text variant="body" color="inkMuted">
            {area
              ? t("listingForm.published.body", { title, area })
              : t("listingForm.published.bodyNoArea", { title })}
          </Text>
        </Animated.View>

        <View style={styles.share}>
          <Text variant="caps" color="inkMuted">
            {t("listingForm.published.seenFaster").toUpperCase()}
          </Text>
          <ShareRow
            glyph="whatsapp"
            tint="palm"
            tile="palmTint"
            title={t("listingForm.published.status")}
            sub={t("listingForm.published.statusSub")}
            onPress={shareStatus}
          />
          <ShareRow
            glyph="link"
            tint="ink"
            tile="surface"
            title={t("listingForm.published.copyLink")}
            sub={t("listingForm.published.copyLinkSub")}
            onPress={shareLink}
          />
        </View>
      </ScrollView>

      <View style={[styles.actions, { paddingBottom: Math.max(insets.bottom, 16) + 8 }]}>
        <Button
          label={t("listingForm.published.view")}
          variant="outline"
          style={styles.flex}
          disabled={!id}
          onPress={() => leave(`/listing/${id}` as Href)}
        />
        <Button
          label={t("listingForm.published.mine")}
          variant="strong"
          style={styles.flex}
          onPress={() => leave("/my-listings" as Href)}
        />
      </View>
    </View>
  );
}

function ShareRow({
  glyph,
  tint,
  tile,
  title,
  sub,
  onPress,
}: {
  glyph: "whatsapp" | "link";
  tint: keyof Palette;
  tile: keyof Palette;
  title: string;
  sub: string;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${sub}`}
      onPress={onPress}
      style={({ pressed }) => [styles.row, { borderColor: colors.line }, pressed && { opacity: opacity.pressed }]}
    >
      <View style={[styles.rowIcon, { backgroundColor: colors[tile] }]}>
        <Glyph name={glyph} size={18} color={tint} />
      </View>
      <View style={styles.flex}>
        <Text variant="base" weight="semibold">
          {title}
        </Text>
        <Text variant="label" color="inkMuted" style={styles.regular}>
          {sub}
        </Text>
      </View>
      <Icon name="forward" size={18} weight="semibold" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  flex: { flex: 1 },
  regular: { fontFamily: "Inter_400Regular" },
  art: { alignItems: "center" },
  copy: { paddingHorizontal: onboardingGutter, paddingTop: 20, gap: 12 },
  title: { letterSpacing: -1.6 },
  share: { paddingHorizontal: onboardingGutter, paddingTop: 24, gap: 10 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: radius.md,
    borderWidth: 1.5,
  },
  rowIcon: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  actions: { flexDirection: "row", gap: 12, paddingHorizontal: onboardingGutter, paddingTop: 12 },
});
