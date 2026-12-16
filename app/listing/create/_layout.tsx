import { Redirect, Stack, router, useGlobalSearchParams, type Href } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { ListingFormProvider, draftFromListing } from "components/listingForm/FormContext";
import { Button } from "components/ui/Button";
import { Text } from "components/ui/Text";
import { useAuth } from "contexts/AuthContext";
import { useTranslation } from "lib/i18n/useTranslation";
import { getDraft, listDrafts, newDraft, type ListingDraft } from "lib/listingDrafts";
import { useListing } from "lib/query/useListings";
import { useTheme } from "theme";

/**
 * Create / edit listing ("42–47", "75", "76"). One screen per step so native
 * back moves between steps; the draft lives in ListingFormProvider.
 *
 *   /listing/create               new listing
 *   /listing/create?draft=<id>    resume a phone draft at its step
 *   /listing/create?id=<listing>  edit a live listing (reuses its draft if one exists)
 */
export default function CreateListingLayout() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { user, isAgent, isAdmin } = useAuth();
  const params = useGlobalSearchParams<{ draft?: string; id?: string }>();
  // Entry params only matter on open; later steps change the URL.
  const [entry] = useState(() => ({ draft: params.draft, id: params.id }));
  const uid = user?.uid ?? "";

  const listing = useListing(entry.id ?? "");
  const [initial, setInitial] = useState<ListingDraft | null>(null);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    if (!uid || initial) return;
    let alive = true;
    (async () => {
      if (entry.draft) {
        const d = await getDraft(uid, entry.draft);
        if (!alive) return;
        if (d) setInitial(d);
        else setMissing(true);
        return;
      }
      if (entry.id) {
        // Already editing this listing on the phone? Pick that up.
        const existing = (await listDrafts(uid)).find((d) => d.listingId === entry.id);
        if (!alive) return;
        if (existing) return setInitial(existing);
        if (listing.data && (listing.data.ownerId === uid || isAdmin)) setInitial(draftFromListing(listing.data));
        else if (listing.data) setMissing(true);
        else if (listing.isError || (!listing.isPending && !listing.data)) setMissing(true);
        return;
      }
      setInitial(newDraft());
    })();
    return () => {
      alive = false;
    };
  }, [uid, isAdmin, entry, initial, listing.data, listing.isError, listing.isPending]);

  if (!isAgent && !isAdmin) return <Redirect href={"/become-agent" as Href} />;

  if (missing) {
    return (
      <View style={[styles.center, { backgroundColor: colors.bg }]}>
        <Text variant="title" align="center">
          {t("listingForm.missing.title")}
        </Text>
        <Text variant="base" color="inkMuted" align="center">
          {t("listingForm.missing.body")}
        </Text>
        <Button label={t("listingForm.back")} variant="outline" size="md" onPress={() => router.back()} />
      </View>
    );
  }

  if (!initial || !uid) {
    return (
      <View style={[styles.center, { backgroundColor: colors.bg }]}>
        <ActivityIndicator color={colors.inkMuted} />
      </View>
    );
  }

  return (
    <ListingFormProvider uid={uid} initial={initial} resumeStep={initial.pendingPublish ? 5 : initial.step}>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.bg },
          animation: "slide_from_right",
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="basics" />
        <Stack.Screen name="location" />
        <Stack.Screen name="details" />
        <Stack.Screen name="review" />
        <Stack.Screen name="published" options={{ animation: "fade", gestureEnabled: false }} />
      </Stack>
    </ListingFormProvider>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12, paddingHorizontal: 40 },
});
