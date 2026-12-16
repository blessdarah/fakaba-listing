import { StyleSheet, View } from "react-native";
import { PhotoFill } from "components/home/PhotoFill";
import { Icon } from "components/ui/Icon";
import { SignTag } from "components/ui/SignTag";
import { Text } from "components/ui/Text";
import { dealType, formatPrice, placeLine, specsLine } from "lib/format";
import { useTranslation } from "lib/i18n/useTranslation";
import type { Listing } from "lib/types";
import { radius, useTheme } from "theme";

/**
 * "How tenants will see it": the home feed card at full width — same sign,
 * price line, title and "place · specs" line tenants get.
 */
export function PreviewCard({ listing }: { listing: Listing }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const deal = dealType(listing);
  const photos = listing.imageUrls.length;
  const specs = specsLine(listing, { bd: t("feed.bd"), ba: t("feed.ba") });

  return (
    <View style={styles.card} accessible accessibilityLabel={t("listingForm.review.previewLabel")}>
      <PhotoFill uri={listing.imageUrls[0]} seed={listing.id} style={styles.photo}>
        <View style={styles.top}>
          <SignTag label={t(`feed.${deal}`)} tone={deal} />
          <View style={[styles.heart, { backgroundColor: colors.float }]}>
            <Icon name="heart" size={18} />
          </View>
        </View>
        {photos > 1 && (
          <View style={styles.dots}>
            {Array.from({ length: Math.min(photos, 4) }).map((_, i) => (
              <View key={i} style={[styles.dot, i === 0 && styles.dotOn]} />
            ))}
          </View>
        )}
      </PhotoFill>
      <View style={styles.details}>
        <View style={styles.priceRow}>
          <Text variant="h2">{formatPrice(listing.price)}</Text>
          <Text variant="sm" weight="medium" color="inkMuted">
            {deal === "rent" ? t("feed.perMonth") : t("feed.fcfa")}
          </Text>
        </View>
        <Text variant="body" weight="semibold" numberOfLines={2}>
          {listing.title}
        </Text>
        <Text variant="sm" color="inkMuted" numberOfLines={2}>
          {[placeLine(listing), specs].filter(Boolean).join(" · ")}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: 14 },
  photo: { height: 200, borderRadius: radius.lg, padding: 14, justifyContent: "space-between" },
  top: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  heart: { width: 38, height: 38, borderRadius: 19, alignItems: "center", justifyContent: "center" },
  dots: { flexDirection: "row", gap: 5, alignSelf: "center" },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "rgba(255,255,255,0.6)" },
  dotOn: { width: 16, backgroundColor: "#FFFFFF" },
  details: { gap: 4 },
  priceRow: { flexDirection: "row", alignItems: "baseline", gap: 6 },
});
