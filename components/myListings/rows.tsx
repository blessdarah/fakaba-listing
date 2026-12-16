import { memo } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Svg, { Circle } from "react-native-svg";
import { PhotoFill } from "components/home/PhotoFill";
import { Icon } from "components/ui/Icon";
import { Text } from "components/ui/Text";
import { dealType, formatPrice, toDate } from "lib/format";
import { useTranslation } from "lib/i18n/useTranslation";
import { areaOf, relativeWhen } from "lib/listing";
import type { ListingDraft } from "lib/listingDrafts";
import type { Listing } from "lib/types";
import { fonts, opacity, radius, useTheme } from "theme";

/** Live listings older than this get the "still available?" nudge. */
export const STALE_DAYS = 30;
export const DRAFT_STEPS = 5;

export function ageInDays(l: Pick<Listing, "createdAt">) {
  const d = toDate(l.createdAt);
  return d ? Math.floor((Date.now() - d.getTime()) / 86_400_000) : 0;
}

type T = (key: string, options?: Record<string, unknown>) => string;

/** "75 000 FCFA / month · Molyko" */
export function priceLine(l: Listing, t: T) {
  const unit = dealType(l) === "rent" ? t("mine.perMonth") : t("mine.fcfa");
  return [`${formatPrice(l.price)} ${unit}`, areaOf(l)].filter(Boolean).join(" · ");
}

const rowBorder = (line: string, last?: boolean) =>
  last ? null : { borderBottomColor: line, borderBottomWidth: StyleSheet.hairlineWidth * 2 };

/** The design's three-dot glyph (not in the shared icon set). */
function MoreGlyph({ color }: { color: string }) {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24">
      <Circle cx={5} cy={12} r={2} fill={color} />
      <Circle cx={12} cy={12} r={2} fill={color} />
      <Circle cx={19} cy={12} r={2} fill={color} />
    </Svg>
  );
}

/** "48 — My listings" live row: 84 thumb, title, price · area, views, ⋯. */
export const LiveRow = memo(function LiveRow({
  listing,
  editDraft,
  last,
  onPress,
  onMore,
  onContinueDraft,
}: {
  listing: Listing;
  /** A local draft editing this listing, if any. */
  editDraft?: ListingDraft;
  last?: boolean;
  onPress: (l: Listing) => void;
  onMore: (l: Listing) => void;
  onContinueDraft: (d: ListingDraft) => void;
}) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const days = ageInDays(listing);
  const stale = days >= STALE_DAYS;
  const views = listing.viewCount ?? 0;

  return (
    <Pressable
      onPress={() => onPress(listing)}
      onLongPress={() => onMore(listing)}
      accessibilityRole="button"
      style={({ pressed }) => [styles.row, rowBorder(colors.line, last), pressed && { opacity: opacity.pressed }]}
    >
      <PhotoFill uri={listing.imageUrls?.[0]} seed={listing.id} style={styles.thumb} />
      <View style={[styles.text, stale && styles.textStale]}>
        <Text variant="base" weight="semibold" numberOfLines={2} style={styles.title}>
          {listing.title}
        </Text>
        <Text variant="label" color="inkMuted" numberOfLines={2} style={styles.meta}>
          {priceLine(listing, t)}
        </Text>
        {stale ? (
          <Pressable
            hitSlop={6}
            onPress={() => onMore(listing)}
            accessibilityRole="button"
            style={[styles.pill, { backgroundColor: colors.signalTint }]}
          >
            <Text variant="xs" weight="semibold">
              {t("mine.stale", { days })}
            </Text>
          </Pressable>
        ) : (
          <View
            style={styles.stats}
            accessible
            accessibilityLabel={t("mine.viewCount", { count: views })}
          >
            <Icon name="eye" size={13} weight="semibold" />
            <Text variant="xs" weight="semibold">
              {formatPrice(views)}
            </Text>
          </View>
        )}
        {editDraft ? (
          <Pressable hitSlop={6} onPress={() => onContinueDraft(editDraft)} accessibilityRole="link" style={styles.link}>
            <Text variant="xs" color="inkMuted">
              {t("mine.unsavedEdits")} ·{" "}
              <Text variant="xs" weight="semibold" underline>
                {t("mine.continueEditing")}
              </Text>
            </Text>
          </Pressable>
        ) : null}
      </View>
      <Pressable
        hitSlop={8}
        onPress={() => onMore(listing)}
        accessibilityRole="button"
        accessibilityLabel={t("mine.more", { title: listing.title })}
        style={({ pressed }) => [styles.more, pressed && { backgroundColor: colors.surface }]}
      >
        <MoreGlyph color={colors.ink} />
      </Pressable>
    </Pressable>
  );
});

/** "64 — Drafts & hidden" draft row: step progress + "Continue editing". */
export const DraftRow = memo(function DraftRow({
  draft,
  last,
  onContinue,
  onDelete,
}: {
  draft: ListingDraft;
  last?: boolean;
  onContinue: (d: ListingDraft) => void;
  onDelete: (d: ListingDraft) => void;
}) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const step = Math.min(Math.max(draft.step || 1, 1), DRAFT_STEPS);
  const title = draft.title?.trim() || t("mine.untitled");

  return (
    <Pressable
      onPress={() => onContinue(draft)}
      onLongPress={() => onDelete(draft)}
      accessibilityRole="button"
      accessibilityHint={t("mine.draftDelete.title")}
      style={({ pressed }) => [styles.row, rowBorder(colors.line, last), pressed && { opacity: opacity.pressed }]}
    >
      <PhotoFill uri={draft.photos?.[0]} seed={draft.id} style={styles.thumb} />
      <View style={[styles.text, styles.textDraft]}>
        <Text variant="base" weight="semibold" numberOfLines={2} style={styles.title}>
          {title}
        </Text>
        {draft.pendingPublish ? (
          <View style={styles.stats}>
            <Icon name="offline" size={13} color="inkMuted" weight="semibold" />
            <Text variant="xs" color="inkMuted">
              {t("mine.pendingPublish")}
            </Text>
          </View>
        ) : (
          <View style={styles.progressRow}>
            <View style={styles.segments}>
              {Array.from({ length: DRAFT_STEPS }, (_, i) => (
                <View key={i} style={[styles.segment, { backgroundColor: i < step ? colors.ink : colors.line }]} />
              ))}
            </View>
            <Text variant="xs" color="inkMuted">
              {t("mine.draftStep", { step, total: DRAFT_STEPS })}
            </Text>
          </View>
        )}
        <Text variant="label" underline>
          {t("mine.continueEditing")}
        </Text>
      </View>
    </Pressable>
  );
});

/** Hidden / taken row: faded thumb, muted copy, outline pill action. */
export const NotLiveRow = memo(function NotLiveRow({
  listing,
  last,
  busy,
  onPress,
  onRestore,
  onMore,
}: {
  listing: Listing;
  last?: boolean;
  busy?: boolean;
  onPress: (l: Listing) => void;
  onRestore: (l: Listing) => void;
  onMore: (l: Listing) => void;
}) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const taken = listing.status === "taken";
  const when = relativeWhen(taken ? listing.takenAt : listing.hiddenAt, t);
  const sub = taken
    ? when
      ? t("mine.takenAgo", { when })
      : t("mine.takenNoDate")
    : when
      ? t("mine.hiddenAgo", { when })
      : t("mine.hiddenNoDate");
  const action = taken ? t("mine.relist") : t("mine.showAgain");

  return (
    <Pressable
      onPress={() => onPress(listing)}
      onLongPress={() => onMore(listing)}
      accessibilityRole="button"
      style={({ pressed }) => [styles.row, styles.rowTight, rowBorder(colors.line, last), pressed && { opacity: opacity.pressed }]}
    >
      <PhotoFill uri={listing.imageUrls?.[0]} seed={listing.id} style={[styles.thumb, styles.faded]} />
      <View style={[styles.text, styles.textNotLive]}>
        <Text variant="base" weight="semibold" color="inkMuted" numberOfLines={2} style={styles.title}>
          {listing.title}
        </Text>
        <Text variant="label" color="inkMuted" numberOfLines={2} style={styles.meta}>
          {sub}
        </Text>
      </View>
      <Pressable
        hitSlop={6}
        disabled={busy}
        onPress={() => onRestore(listing)}
        accessibilityRole="button"
        accessibilityLabel={`${action}: ${listing.title}`}
        style={({ pressed }) => [
          styles.restore,
          { borderColor: colors.ink },
          (pressed || busy) && { opacity: busy ? opacity.disabled : opacity.pressed },
        ]}
      >
        <Text variant="label">{action}</Text>
      </Pressable>
    </Pressable>
  );
});

/** "HIDDEN · 1" caps label between groups. */
export function GroupLabel({ label, first }: { label: string; first?: boolean }) {
  return (
    <Text variant="caps" color="inkMuted" style={[styles.group, first && styles.groupFirst]} accessibilityRole="header">
      {label.toUpperCase()}
    </Text>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 14 },
  rowTight: { paddingVertical: 12 },
  thumb: { width: 84, height: 84, borderRadius: radius.md, flexShrink: 0 },
  faded: { opacity: 0.45 },
  text: { flex: 1, gap: 3 },
  textStale: { gap: 5 },
  textDraft: { gap: 6 },
  textNotLive: { gap: 4 },
  title: { lineHeight: 18 },
  meta: { fontFamily: fonts.regular },
  stats: { flexDirection: "row", alignItems: "center", gap: 4, paddingTop: 4 },
  pill: { alignSelf: "flex-start", borderRadius: radius.full, paddingHorizontal: 8, paddingVertical: 3 },
  link: { alignSelf: "flex-start", paddingTop: 2 },
  more: { width: 36, height: 36, borderRadius: radius.full, alignItems: "center", justifyContent: "center", flexShrink: 0 },
  progressRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  segments: { flexDirection: "row", gap: 3 },
  segment: { width: 16, height: 4, borderRadius: 2 },
  restore: {
    height: 36,
    paddingHorizontal: 14,
    borderRadius: radius.full,
    borderWidth: 1.5,
    justifyContent: "center",
    flexShrink: 0,
  },
  group: { paddingTop: 24, paddingBottom: 8 },
  groupFirst: { paddingTop: 16 },
});
