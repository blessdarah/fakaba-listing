import { router, type Href } from "expo-router";
import { useEffect, useMemo } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Animated, { FadeIn, FadeOut } from "react-native-reanimated";
import { previewListing, stepValid, useListingForm } from "components/listingForm/FormContext";
import { STEP_ROUTES } from "components/listingForm/options";
import { PreviewCard } from "components/listingForm/PreviewCard";
import { StepScreen } from "components/listingForm/StepScreen";
import { Button } from "components/ui/Button";
import { Icon } from "components/ui/Icon";
import { Text } from "components/ui/Text";
import { useAuth } from "contexts/AuthContext";
import { formatPhone } from "lib/account";
import { placeLine } from "lib/format";
import { useTranslation } from "lib/i18n/useTranslation";
import { fonts, radius, useTheme } from "theme";

/** "46 — Create 5 · Review", with "75 — upload failed" and "76 — offline" states. */
export default function ReviewStep() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { user, userProfile } = useAuth();
  const { draft, editing, publish, phase, offline } = useListingForm();
  const listing = useMemo(() => previewListing(draft, user?.uid ?? ""), [draft, user?.uid]);

  // Reopened a draft that was waiting for a connection: try again straight away.
  useEffect(() => {
    if (draft.pendingPublish) publish();
    // Only on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const ready = stepValid(draft, 5);
  const phone = (userProfile?.whatsapp as string | undefined) || userProfile?.phone;
  const place = placeLine(listing);
  const editStep = (n: number) => router.dismissTo(STEP_ROUTES[n - 1] as Href);

  const rows = [
    {
      label: t("listingForm.review.photos"),
      value: t("listingForm.review.photosValue", { count: draft.photos.length }),
      onEdit: () => editStep(1),
    },
    {
      label: t("listingForm.review.location"),
      value: [place, draft.approximateLocation !== false ? t("listingForm.review.approximate") : t("listingForm.review.exact")]
        .filter(Boolean)
        .join(" · "),
      onEdit: () => editStep(3),
    },
    {
      label: t("listingForm.review.contact"),
      value: phone ? `${t("listingForm.review.whatsapp")} · ${formatPhone(phone)}` : t("listingForm.review.noPhone"),
      onEdit: () => router.push({ pathname: "/settings/edit-profile", params: { focus: "phone" } }),
    },
  ];

  const action = offline ? (
    <View style={[styles.waiting, { backgroundColor: colors.surface }]} accessibilityRole="text" accessibilityLiveRegion="polite">
      <Text variant="base" weight="semibold" color="inkMuted" style={styles.waitingText} numberOfLines={1}>
        {t("listingForm.review.waiting")}
      </Text>
    </View>
  ) : (
    <Button
      label={
        phase === "failed"
          ? t("listingForm.review.tryAgain")
          : editing
            ? t("listingForm.review.saveChanges")
            : t("listingForm.review.publish")
      }
      disabled={!ready}
      loading={phase === "publishing"}
      onPress={publish}
    />
  );

  return (
    <StepScreen
      step={5}
      title={offline ? undefined : t("listingForm.review.title")}
      banner={offline ? <OfflineBanner /> : null}
      action={action}
    >
      <View style={offline && styles.offlineGap}>
        <PreviewCard listing={listing} />
      </View>

      {phase === "failed" && (
        <Animated.View
          entering={FadeIn}
          exiting={FadeOut}
          style={[styles.failed, { backgroundColor: colors.dangerTint }]}
          accessibilityLiveRegion="polite"
        >
          <Icon name="alert" size={18} color="danger" />
          <Text variant="label" color="danger" style={styles.failedText}>
            {t("listingForm.review.failed")}
          </Text>
        </Animated.View>
      )}

      <View style={styles.rows}>
        {rows.map((r, i) => (
          <View
            key={r.label}
            style={[styles.row, i < rows.length - 1 && { borderBottomColor: colors.line, borderBottomWidth: 1 }]}
          >
            <View style={styles.rowText}>
              <Text variant="xs" color="inkMuted">
                {r.label}
              </Text>
              <Text variant="sm" weight="semibold" numberOfLines={2}>
                {r.value}
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${t("listingForm.review.edit")}: ${r.label}`}
              hitSlop={10}
              onPress={r.onEdit}
              disabled={offline || phase === "publishing"}
            >
              <Text variant="sm" weight="semibold" underline>
                {t("listingForm.review.edit")}
              </Text>
            </Pressable>
          </View>
        ))}
      </View>
    </StepScreen>
  );
}

/** "76": ink strip under the header. */
function OfflineBanner() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  return (
    <Animated.View
      entering={FadeIn}
      exiting={FadeOut}
      style={[styles.banner, { backgroundColor: colors.ink }]}
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
    >
      <Icon name="offline" size={20} color="signal" />
      <View style={styles.bannerText}>
        <Text variant="sm" weight="semibold" color="onInk">
          {t("listingForm.offline.title")}
        </Text>
        <Text variant="label" color="onInk" style={styles.bannerBody}>
          {t("listingForm.offline.body")}
        </Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  offlineGap: { marginTop: -8 },
  rows: { paddingTop: 12 },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 11, gap: 16 },
  rowText: { flex: 1, gap: 1 },
  waiting: { height: 52, borderRadius: radius.md, alignItems: "center", justifyContent: "center", paddingHorizontal: 12 },
  waitingText: { fontSize: 16, lineHeight: 20 },
  banner: { flexDirection: "row", alignItems: "flex-start", gap: 12, paddingVertical: 14, paddingHorizontal: 16, marginTop: 8 },
  bannerText: { flex: 1, gap: 2 },
  bannerBody: { fontFamily: fonts.regular, lineHeight: 18, opacity: 0.78 },
  failed: {
    flexDirection: "row",
    gap: 10,
    alignItems: "flex-start",
    marginTop: 16,
    padding: 12,
    borderRadius: radius.md,
  },
  failedText: { flex: 1, fontFamily: fonts.regular, lineHeight: 19 },
});
