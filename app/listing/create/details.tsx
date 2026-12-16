import { router, type Href } from "expo-router";
import { useMemo, useState } from "react";
import { StyleSheet, TextInput, View } from "react-native";
import { isLand, stepValid, useListingForm } from "components/listingForm/FormContext";
import { AddChip, Row, SectionLabel, SmallChip, StepperRow, fieldStyles } from "components/listingForm/fields";
import { FEATURE_KEY, FEATURES, STEP_ROUTES } from "components/listingForm/options";
import { ContinueButton, StepScreen } from "components/listingForm/StepScreen";
import { BottomSheet } from "components/settings/BottomSheet";
import { Button } from "components/ui/Button";
import { Text } from "components/ui/Text";
import { TextField } from "components/ui/TextField";
import { dealType, formatPrice } from "lib/format";
import { useTranslation } from "lib/i18n/useTranslation";
import { useSearchListings } from "lib/query/useListings";
import { fonts, radius, useTheme } from "theme";

const digits = (s: string) => s.replace(/\D/g, "");

/** "45 — Create 4 · Price & details". */
export default function DetailsStep() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { draft, update } = useListingForm();
  const land = isLand(draft);
  const deal = draft.deal ?? "rent";
  const features = draft.features ?? [];
  const custom = features.filter((f) => !(FEATURES as readonly string[]).includes(f));

  const [priceFocused, setPriceFocused] = useState(false);
  const [otherOpen, setOtherOpen] = useState(false);
  const [other, setOther] = useState("");

  const toggle = (f: string) =>
    update({ features: features.includes(f) ? features.filter((x) => x !== f) : [...features, f] });

  const addOther = () => {
    const f = other.trim();
    if (f && !features.includes(f)) update({ features: [...features, f] });
    setOther("");
    setOtherOpen(false);
  };

  const similar = useSimilarRange();

  return (
    <StepScreen
      step={4}
      title={t("listingForm.details.title")}
      action={<ContinueButton disabled={!stepValid(draft, 4)} onPress={() => router.push(STEP_ROUTES[4] as Href)} />}
    >
      <View style={styles.body}>
        <View style={styles.priceBlock}>
          <Text variant="label">{t(`listingForm.details.priceLabel.${deal}`)}</Text>
          <View
            style={[
              styles.priceField,
              { borderColor: priceFocused ? colors.ink : colors.line, backgroundColor: colors.bg },
            ]}
          >
            <TextInput
              value={draft.price ? formatPrice(draft.price) : ""}
              onChangeText={(v) => {
                const n = Number(digits(v));
                update({ price: n > 0 ? n : undefined });
              }}
              onFocus={() => setPriceFocused(true)}
              onBlur={() => setPriceFocused(false)}
              keyboardType="number-pad"
              placeholder="0"
              placeholderTextColor={colors.inkSubtle}
              selectionColor={colors.ink}
              maxLength={13}
              accessibilityLabel={t(`listingForm.details.priceLabel.${deal}`)}
              style={[styles.priceInput, { color: colors.ink }]}
            />
            <Text variant="base" weight="medium" color="inkMuted">
              {deal === "rent" ? t("feed.perMonth") : t("feed.fcfa")}
            </Text>
          </View>
          {similar ? (
            <Text variant="label" color="inkMuted" style={styles.regular}>
              {similar}
            </Text>
          ) : null}
        </View>

        <View>
          {!land && (
            <StepperRow
              label={t("listingForm.details.bedrooms")}
              value={draft.bedrooms ?? 0}
              onChange={(bedrooms) => update({ bedrooms })}
            />
          )}
          {!land && (
            <StepperRow
              label={t("listingForm.details.bathrooms")}
              value={draft.bathrooms ?? 0}
              onChange={(bathrooms) => update({ bathrooms })}
            />
          )}
          <Row label={land ? t("listingForm.details.plotSize") : t("listingForm.details.floorArea")}>
            <View style={[styles.area, { backgroundColor: colors.surface }]}>
              <TextInput
                value={draft.size ? String(draft.size) : ""}
                onChangeText={(v) => {
                  const n = Number(digits(v));
                  update({ size: n > 0 ? n : undefined });
                }}
                keyboardType="number-pad"
                placeholder="0"
                placeholderTextColor={colors.inkSubtle}
                selectionColor={colors.ink}
                maxLength={7}
                accessibilityLabel={land ? t("listingForm.details.plotSize") : t("listingForm.details.floorArea")}
                style={[styles.areaInput, { color: colors.ink }]}
              />
              <Text variant="sm" color="inkMuted">
                m²
              </Text>
            </View>
          </Row>
        </View>

        <View style={fieldStyles.block}>
          <SectionLabel>{t("listingForm.details.included")}</SectionLabel>
          <View style={fieldStyles.chips}>
            {FEATURES.map((f) => (
              <SmallChip
                key={f}
                label={t(`listingForm.feature.${FEATURE_KEY[f]}`)}
                selected={features.includes(f)}
                onPress={() => toggle(f)}
              />
            ))}
            {custom.map((f) => (
              <SmallChip key={f} label={f} selected onPress={() => toggle(f)} />
            ))}
            <AddChip label={t("listingForm.details.other")} onPress={() => setOtherOpen(true)} />
          </View>
        </View>
      </View>

      <BottomSheet visible={otherOpen} onClose={() => setOtherOpen(false)} title={t("listingForm.details.otherTitle")}>
        <TextField
          value={other}
          onChangeText={setOther}
          placeholder={t("listingForm.details.otherPlaceholder")}
          autoCapitalize="sentences"
          autoFocus
          maxLength={40}
          returnKeyType="done"
          onSubmitEditing={addOther}
          accessibilityLabel={t("listingForm.details.otherTitle")}
        />
        <Button label={t("listingForm.details.add")} disabled={!other.trim()} onPress={addOther} />
      </BottomSheet>
    </StepScreen>
  );
}

/** "Similar 2-bedrooms in Molyko: 60 000 – 90 000" from live listings like this one. */
function useSimilarRange() {
  const { t } = useTranslation();
  const { draft } = useListingForm();
  const { data } = useSearchListings();
  const area = (draft.neighbourhood || draft.town || "").trim();
  const deal = draft.deal ?? "rent";
  const beds = isLand(draft) ? 0 : (draft.bedrooms ?? 0);

  return useMemo(() => {
    if (!data || !area || !draft.category) return null;
    const a = area.toLowerCase();
    const prices = data
      .filter(
        (l) =>
          l.id !== draft.listingId &&
          l.category === draft.category &&
          dealType(l) === deal &&
          (!beds || l.bedrooms === beds) &&
          `${l.address} ${l.location}`.toLowerCase().includes(a) &&
          l.price > 0
      )
      .map((l) => l.price)
      .sort((x, y) => x - y);
    if (prices.length < 2) return null;
    const kind = beds
      ? t("listingForm.details.similarBeds", { count: beds })
      : t(`listingForm.categoryPlural.${draft.category}`, { defaultValue: draft.category });
    return t("listingForm.details.similar", {
      kind,
      area,
      min: formatPrice(prices[0]),
      max: formatPrice(prices[prices.length - 1]),
    });
  }, [data, area, deal, beds, draft.category, draft.listingId, t]);
}

const styles = StyleSheet.create({
  body: { gap: 20 },
  regular: { fontFamily: fonts.regular },
  priceBlock: { gap: 8 },
  priceField: {
    height: 64,
    borderRadius: radius.md,
    borderWidth: 2,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  priceInput: {
    flex: 1,
    height: "100%",
    fontFamily: fonts.display,
    fontSize: 28,
    letterSpacing: -0.56,
    paddingVertical: 0,
  },
  area: {
    width: 120,
    height: 40,
    borderRadius: radius.sm,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  areaInput: { flex: 1, height: "100%", fontFamily: fonts.semibold, fontSize: 15, paddingVertical: 0 },
});
