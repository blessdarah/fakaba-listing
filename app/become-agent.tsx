import * as Haptics from "expo-haptics";
import { router, type Href } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { BecomeAgentArt } from "components/myListings/BecomeAgentArt";
import { OnboardingScreen } from "components/onboarding/OnboardingScreen";
import { Button } from "components/ui/Button";
import { IconButton } from "components/ui/IconButton";
import { Text } from "components/ui/Text";
import { useAuth } from "contexts/AuthContext";
import { useTranslation } from "lib/i18n/useTranslation";
import { art, fonts, useTheme } from "theme";

const STEPS = [1, 2, 3] as const;

/**
 * "41 — Become an agent". Switches the account to an agent, then opens the
 * create flow. Without a WhatsApp number, Edit profile opens on top of it
 * focused on the phone field, so saving lands back on the new listing.
 */
export default function BecomeAgentScreen() {
  const { t } = useTranslation();
  const { colors, isDark } = useTheme();
  const { userProfile, isAgent, becomeAgent } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function start() {
    setBusy(true);
    setError(null);
    try {
      if (!isAgent) await becomeAgent();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      router.replace("/listing/create" as Href);
      if (!userProfile?.phone) {
        router.push({ pathname: "/settings/edit-profile", params: { focus: "phone" } });
      }
    } catch {
      setError(t("mine.become.error"));
      setBusy(false);
    }
  }

  return (
    <OnboardingScreen
      header={
        <View style={styles.nav}>
          <IconButton icon="close" iconSize={18} accessibilityLabel={t("mine.become.close")} onPress={() => router.back()} />
        </View>
      }
      hero={
        <View style={styles.art}>
          <BecomeAgentArt />
        </View>
      }
      footer={
        <>
          {error && (
            <Text variant="sm" color="danger" align="center">
              {error}
            </Text>
          )}
          <Button label={t("mine.become.cta")} loading={busy} onPress={start} />
          <Text variant="label" color="inkMuted" align="center" style={styles.note}>
            {t("mine.become.note")}
          </Text>
        </>
      }
    >
      <View style={styles.copy}>
        <Text variant="h1" style={styles.title} accessibilityRole="header">
          {t("mine.become.title")}
        </Text>
        <Text variant="body" color="inkMuted">
          {t("mine.become.lead")}
        </Text>
      </View>

      <View style={styles.steps}>
        {STEPS.map((n) => (
          <View key={n} style={styles.step}>
            <View style={[styles.num, { backgroundColor: isDark ? colors.signal : colors.ink }]}>
              <Text style={[styles.numText, { color: isDark ? "#121212" : art.yellow }]}>{n}</Text>
            </View>
            <View style={styles.stepText}>
              <Text variant="base" weight="semibold" style={styles.stepTitle}>
                {t(`mine.become.step${n}`)}
              </Text>
              <Text variant="sm" color="inkMuted">
                {t(`mine.become.step${n}Sub`)}
              </Text>
            </View>
          </View>
        ))}
      </View>
    </OnboardingScreen>
  );
}

const styles = StyleSheet.create({
  nav: { paddingHorizontal: 16, alignItems: "flex-start" },
  art: { alignItems: "center", paddingTop: 12 },
  copy: { gap: 10, paddingTop: 12 },
  title: { fontSize: 34, lineHeight: 38, letterSpacing: -1.19 },
  steps: { gap: 16, paddingTop: 24 },
  step: { flexDirection: "row", alignItems: "flex-start", gap: 14 },
  num: { width: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center", flexShrink: 0 },
  // Yellow on ink in light mode; flipped to ink on yellow in dark so it still reads.
  numText: { fontFamily: fonts.display, fontSize: 14, lineHeight: 18 },
  stepText: { flex: 1, gap: 2 },
  stepTitle: { lineHeight: 18 },
  note: { fontFamily: fonts.regular, lineHeight: 19 },
});
