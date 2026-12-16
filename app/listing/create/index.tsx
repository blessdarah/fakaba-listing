import { router, type Href } from "expo-router";
import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import { stepValid, useListingForm } from "components/listingForm/FormContext";
import { Glyph } from "components/listingForm/glyphs";
import { STEP_ROUTES } from "components/listingForm/options";
import { PhotoGrid } from "components/listingForm/PhotoGrid";
import { ContinueButton, StepScreen } from "components/listingForm/StepScreen";
import { Text } from "components/ui/Text";
import { useTranslation } from "lib/i18n/useTranslation";

/** "42 — Create 1 · Photos". */
export default function PhotosStep() {
  const { t } = useTranslation();
  const { draft, update, takeResumeStep } = useListingForm();

  // Resumed draft: stack the earlier steps underneath so back still walks them.
  useEffect(() => {
    const target = takeResumeStep();
    for (let s = 2; s <= target; s++) router.push(STEP_ROUTES[s - 1] as Href);
  }, [takeResumeStep]);

  return (
    <StepScreen
      step={1}
      title={t("listingForm.photos.title")}
      lead={t("listingForm.photos.lead")}
      action={<ContinueButton disabled={!stepValid(draft, 1)} onPress={() => router.push(STEP_ROUTES[1] as Href)} />}
    >
      <PhotoGrid photos={draft.photos} onChange={(photos) => update({ photos })} />
      <View style={styles.tip}>
        <Glyph name="sun" size={18} color="inkMuted" />
        <Text variant="label" color="inkMuted" style={styles.tipText}>
          {t("listingForm.photos.tip")}
        </Text>
      </View>
    </StepScreen>
  );
}

const styles = StyleSheet.create({
  tip: { flexDirection: "row", alignItems: "flex-start", gap: 10, paddingTop: 20 },
  tipText: { flex: 1, fontFamily: "Inter_400Regular", lineHeight: 19 },
});
