import { router, type Href } from "expo-router";
import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { TOWNS } from "components/setup/options";
import { stepValid, useListingForm } from "components/listingForm/FormContext";
import { PickerSheet, SelectField, ToggleRow } from "components/listingForm/fields";
import { neighbourhoodsFor, STEP_ROUTES } from "components/listingForm/options";
import { PinMap } from "components/listingForm/PinMap";
import { ContinueButton, StepScreen } from "components/listingForm/StepScreen";
import { Text } from "components/ui/Text";
import { TextField } from "components/ui/TextField";
import { useAuth } from "contexts/AuthContext";
import { useTranslation } from "lib/i18n/useTranslation";

/** "44 — Create 3 · Location". */
export default function LocationStep() {
  const { t } = useTranslation();
  const { userProfile } = useAuth();
  const { draft, update } = useListingForm();
  const [picker, setPicker] = useState<"town" | "neighbourhood" | null>(null);

  const town = draft.town ?? "";
  const homeTown = typeof userProfile?.location === "string" ? userProfile.location.trim() : "";
  // First visit: start from the agent's own town.
  useEffect(() => {
    if (!draft.town && homeTown) update({ town: homeTown });
    // Only on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const coords =
    typeof draft.latitude === "number" && typeof draft.longitude === "number"
      ? { latitude: draft.latitude, longitude: draft.longitude }
      : undefined;

  return (
    <StepScreen
      step={3}
      title={t("listingForm.location.title")}
      action={<ContinueButton disabled={!stepValid(draft, 3)} onPress={() => router.push(STEP_ROUTES[3] as Href)} />}
    >
      <View style={styles.body}>
        <View style={styles.pair}>
          <SelectField
            label={t("listingForm.location.town")}
            value={town}
            placeholder={t("listingForm.location.choose")}
            onPress={() => setPicker("town")}
          />
          <SelectField
            label={t("listingForm.location.neighbourhood")}
            value={draft.neighbourhood}
            placeholder={t("listingForm.location.choose")}
            onPress={() => setPicker("neighbourhood")}
          />
        </View>

        <TextField
          label={t("listingForm.location.landmark")}
          value={draft.landmark ?? ""}
          onChangeText={(landmark) => update({ landmark })}
          placeholder={t("listingForm.location.landmarkPlaceholder")}
          autoCapitalize="sentences"
          maxLength={120}
        />

        <View style={styles.mapBlock}>
          <View style={styles.mapHead}>
            <Text variant="label">{t("listingForm.location.pin")}</Text>
            <Text variant="label" color="inkMuted" style={styles.regular}>
              {t("listingForm.location.drag")}
            </Text>
          </View>
          <PinMap
            value={coords}
            town={town}
            neighbourhood={draft.neighbourhood}
            onChange={(p) => update({ latitude: p.latitude, longitude: p.longitude })}
          />
        </View>

        <ToggleRow
          title={t("listingForm.location.approximate")}
          hint={t("listingForm.location.approximateHint")}
          value={draft.approximateLocation ?? true}
          onChange={(approximateLocation) => update({ approximateLocation })}
        />
      </View>

      <PickerSheet
        visible={picker === "town"}
        title={t("listingForm.location.town")}
        options={homeTown && !TOWNS.includes(homeTown) ? [homeTown, ...TOWNS] : TOWNS}
        value={town}
        placeholder={t("listingForm.location.townPlaceholder")}
        onClose={() => setPicker(null)}
        onPick={(v) => {
          // A new town invalidates the neighbourhood and the pin.
          if (v !== town) update({ town: v, neighbourhood: undefined, latitude: undefined, longitude: undefined });
          setPicker(null);
        }}
      />
      <PickerSheet
        visible={picker === "neighbourhood"}
        title={t("listingForm.location.neighbourhood")}
        options={neighbourhoodsFor(town)}
        value={draft.neighbourhood}
        placeholder={t("listingForm.location.neighbourhoodPlaceholder")}
        onClose={() => setPicker(null)}
        onPick={(v) => {
          update({ neighbourhood: v });
          setPicker(null);
        }}
      />
    </StepScreen>
  );
}

const styles = StyleSheet.create({
  body: { gap: 16 },
  pair: { flexDirection: "row", gap: 12 },
  mapBlock: { gap: 8 },
  mapHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  regular: { fontFamily: "Inter_400Regular" },
});
