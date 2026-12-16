import { router, type Href } from "expo-router";
import { StyleSheet, View } from "react-native";
import { stepValid, useListingForm } from "components/listingForm/FormContext";
import { AreaField, Segmented, SectionLabel, fieldStyles } from "components/listingForm/fields";
import { CATEGORIES, DEALS, MAX_DESCRIPTION, STEP_ROUTES } from "components/listingForm/options";
import { ContinueButton, StepScreen } from "components/listingForm/StepScreen";
import { Chip } from "components/ui/Chip";
import { TextField } from "components/ui/TextField";
import { useTranslation } from "lib/i18n/useTranslation";

/** "43 — Create 2 · Basics". */
export default function BasicsStep() {
  const { t } = useTranslation();
  const { draft, update } = useListingForm();

  return (
    <StepScreen
      step={2}
      title={t("listingForm.basics.title")}
      action={<ContinueButton disabled={!stepValid(draft, 2)} onPress={() => router.push(STEP_ROUTES[2] as Href)} />}
    >
      <View style={styles.body}>
        <View style={fieldStyles.block}>
          <SectionLabel>{t("listingForm.basics.deal")}</SectionLabel>
          <Segmented
            options={DEALS.map((id) => ({ id, label: t(`listingForm.deal.${id}`) }))}
            value={draft.deal}
            onChange={(deal) => update({ deal })}
          />
        </View>

        <View style={fieldStyles.block}>
          <SectionLabel>{t("listingForm.basics.type")}</SectionLabel>
          <View style={fieldStyles.chips} accessibilityRole="radiogroup">
            {CATEGORIES.map((c) => (
              <Chip
                key={c}
                label={t(`listingForm.category.${c}`)}
                checkWhenSelected
                selected={draft.category === c}
                onPress={() => update({ category: c })}
              />
            ))}
          </View>
        </View>

        <TextField
          label={t("listingForm.basics.titleLabel")}
          value={draft.title ?? ""}
          onChangeText={(title) => update({ title })}
          placeholder={t("listingForm.basics.titlePlaceholder")}
          autoCapitalize="sentences"
          maxLength={80}
          returnKeyType="next"
        />

        <AreaField
          label={t("listingForm.basics.description")}
          max={MAX_DESCRIPTION}
          value={draft.description ?? ""}
          onChangeText={(description) => update({ description })}
          placeholder={t("listingForm.basics.descriptionPlaceholder")}
        />
      </View>
    </StepScreen>
  );
}

const styles = StyleSheet.create({
  body: { gap: 20 },
});
