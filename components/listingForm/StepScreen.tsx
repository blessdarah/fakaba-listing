import { router, useFocusEffect } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useCallback, type ReactNode } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ProgressHeader } from "components/onboarding/ProgressHeader";
import { Button } from "components/ui/Button";
import { Text } from "components/ui/Text";
import { useTranslation } from "lib/i18n/useTranslation";
import { onboardingGutter, useTheme } from "theme";
import { useListingForm } from "./FormContext";
import { TOTAL_STEPS } from "./options";

/**
 * "42–46 — Create 1–5" shell: back · progress · n/5, a 32/36 title, the step's
 * content, and a pinned footer with "Save draft" + the main action.
 */
export function StepScreen({
  step,
  title,
  lead,
  banner,
  children,
  action,
}: {
  step: number;
  title?: string;
  lead?: string;
  /** Full-bleed strip under the header (offline banner). */
  banner?: ReactNode;
  children: ReactNode;
  /** Footer's main button. Defaults to Continue → next step. */
  action: ReactNode;
}) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const { setStep, saveAndClose, leave } = useListingForm();

  useFocusEffect(
    useCallback(() => {
      setStep(step);
    }, [setStep, step])
  );

  // Step 1's back closes the flow (the layout asks before dropping changes).
  const back = () => (step > 1 || router.canGoBack() ? router.back() : leave());

  return (
    <View style={[styles.root, { backgroundColor: colors.bg }]}>
      <StatusBar style={isDark ? "light" : "dark"} />
      <View style={{ paddingTop: insets.top + 4 }}>
        <ProgressHeader step={step} total={TOTAL_STEPS} onBack={back} backLabel={t("listingForm.back")} />
      </View>
      <KeyboardAvoidingView style={styles.root} behavior="padding" enabled={Platform.OS === "android"}>
        {banner}
        <ScrollView
          style={styles.root}
          automaticallyAdjustKeyboardInsets
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode={Platform.OS === "ios" ? "interactive" : "on-drag"}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scroll}
        >
          {title ? (
            <View style={styles.titleBlock}>
              <Text variant="h1" style={styles.title} accessibilityRole="header">
                {title}
              </Text>
              {lead ? (
                <Text variant="base" color="inkMuted">
                  {lead}
                </Text>
              ) : null}
            </View>
          ) : null}
          {children}
        </ScrollView>
        <View
          style={[
            styles.footer,
            { backgroundColor: colors.bg, borderTopColor: colors.line, paddingBottom: Math.max(insets.bottom, 12) + 8 },
          ]}
        >
          <Pressable accessibilityRole="button" hitSlop={10} onPress={saveAndClose} style={styles.saveDraft}>
            <Text variant="base" weight="semibold" underline>
              {t("listingForm.saveDraft")}
            </Text>
          </Pressable>
          <View style={styles.action}>{action}</View>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

/** The default footer action: Continue to the next step. */
export function ContinueButton({ disabled, onPress }: { disabled?: boolean; onPress: () => void }) {
  const { t } = useTranslation();
  return <Button label={t("listingForm.continue")} disabled={disabled} onPress={onPress} />;
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { paddingHorizontal: onboardingGutter, paddingTop: 24, paddingBottom: 32 },
  titleBlock: { gap: 8, marginBottom: 20 },
  title: { fontSize: 32, lineHeight: 36, letterSpacing: -1.12 },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: onboardingGutter,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  saveDraft: { minWidth: 96, maxWidth: 130 },
  action: { flex: 1 },
});
