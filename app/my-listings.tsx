import * as Haptics from "expo-haptics";
import { router, useFocusEffect, useLocalSearchParams, type Href } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useCallback, useMemo, useState } from "react";
import { ActivityIndicator, Alert, Pressable, RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { DeleteListingDialog } from "components/myListings/DeleteListingDialog";
import { ListingActionsSheet, type ListingAction } from "components/myListings/ListingActionsSheet";
import { DraftRow, GroupLabel, LiveRow, NotLiveRow } from "components/myListings/rows";
import { Button } from "components/ui/Button";
import { Icon } from "components/ui/Icon";
import { IconButton } from "components/ui/IconButton";
import { Text } from "components/ui/Text";
import { useAuth } from "contexts/AuthContext";
import { toDate } from "lib/format";
import { useTranslation } from "lib/i18n/useTranslation";
import { openListing } from "lib/listing";
import { deleteDraft, useDrafts, useInvalidateDrafts, type ListingDraft } from "lib/listingDrafts";
import { useDeleteListing, useMyListings, useUpdateListingStatus } from "lib/query/useListings";
import type { Listing, ListingStatus } from "lib/types";
import { fonts, gutter, opacity, radius, useTheme } from "theme";

type Tab = "live" | "notLive";

const newest = (a: Listing, b: Listing) =>
  (toDate(b.updatedAt ?? b.createdAt)?.getTime() ?? 0) - (toDate(a.updatedAt ?? a.createdAt)?.getTime() ?? 0);

const createHref = (params?: Record<string, string>) =>
  (params ? { pathname: "/listing/create", params } : "/listing/create") as Href;

/**
 * "48 — My listings" with the two-tab model from "64 — Drafts & hidden":
 * Live, and Not live (drafts on this phone, then hidden, then taken).
 * Actions sheet "49" and delete confirm "50".
 */
export default function MyListingsScreen() {
  const { t } = useTranslation();
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const uid = user?.uid ?? "";
  const params = useLocalSearchParams<{ tab?: string }>();
  const [tab, setTab] = useState<Tab>(params.tab === "notLive" ? "notLive" : "live");

  const listingsQ = useMyListings(uid);
  const draftsQ = useDrafts(uid);
  const invalidateDrafts = useInvalidateDrafts();
  const setStatus = useUpdateListingStatus(uid);
  const remove = useDeleteListing(uid);

  // Drafts live in AsyncStorage; re-read them whenever we come back from the create flow.
  const refetchDrafts = draftsQ.refetch;
  useFocusEffect(
    useCallback(() => {
      if (uid) refetchDrafts();
    }, [uid, refetchDrafts])
  );

  const [sheetFor, setSheetFor] = useState<Listing | null>(null);
  const [deleteFor, setDeleteFor] = useState<Listing | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const groups = useMemo(() => {
    const all = [...(listingsQ.data ?? [])].sort(newest);
    return {
      live: all.filter((l) => l.status === "active"),
      hidden: all.filter((l) => l.status !== "active" && l.status !== "taken"),
      taken: all.filter((l) => l.status === "taken"),
      views: all.reduce((n, l) => n + (l.viewCount ?? 0), 0),
    };
  }, [listingsQ.data]);

  // Drafts that edit a live listing ride on that listing's row instead.
  const { drafts, editDrafts } = useMemo(() => {
    const list = draftsQ.data ?? [];
    const edits = new Map<string, ListingDraft>();
    for (const d of list) if (d.listingId && !edits.has(d.listingId)) edits.set(d.listingId, d);
    return { drafts: list.filter((d) => !d.listingId), editDrafts: edits };
  }, [draftsQ.data]);

  const notLiveCount = drafts.length + groups.hidden.length + groups.taken.length;

  const fail = () => Alert.alert(t("mine.actionError"));

  async function changeStatus(l: Listing, status: ListingStatus) {
    setBusyId(l.id);
    try {
      await setStatus.mutateAsync({ id: l.id, status });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    } catch {
      fail();
    } finally {
      setBusyId(null);
    }
  }

  async function confirmDelete(l: Listing) {
    try {
      await remove.mutateAsync(l.id);
      const edit = editDrafts.get(l.id);
      if (edit) {
        await deleteDraft(uid, edit.id).catch(() => {});
        invalidateDrafts(uid);
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setDeleteFor(null);
    } catch {
      fail();
    }
  }

  function onAction(action: ListingAction, l: Listing) {
    setSheetFor(null);
    if (action === "edit") {
      const edit = editDrafts.get(l.id);
      router.push(createHref(edit ? { draft: edit.id } : { id: l.id }));
    } else if (action === "taken") changeStatus(l, "taken");
    else if (action === "hide") changeStatus(l, "inactive");
    else if (action === "show") changeStatus(l, "active");
    // Let the sheet's modal finish closing before the dialog's opens (iOS).
    else if (action === "delete") setTimeout(() => setDeleteFor(l), 320);
  }

  const continueDraft = (d: ListingDraft) => router.push(createHref({ draft: d.id }));

  const askDeleteDraft = (d: ListingDraft) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    Alert.alert(t("mine.draftDelete.title"), t("mine.draftDelete.body"), [
      { text: t("mine.draftDelete.cancel"), style: "cancel" },
      {
        text: t("mine.draftDelete.confirm"),
        style: "destructive",
        onPress: async () => {
          await deleteDraft(uid, d.id).catch(fail);
          invalidateDrafts(uid);
        },
      },
    ]);
  };

  const refresh = async () => {
    setRefreshing(true);
    await Promise.all([listingsQ.refetch(), draftsQ.refetch()]).catch(() => {});
    setRefreshing(false);
  };

  const open = (l: Listing) => openListing(l.id);
  const loading = listingsQ.isPending && !!uid;

  const tabs: { key: Tab; label: string }[] = [
    { key: "live", label: t("mine.tabs.live", { count: groups.live.length }) },
    { key: "notLive", label: t("mine.tabs.notLive", { count: notLiveCount }) },
  ];

  return (
    <View style={[styles.root, { backgroundColor: colors.bg }]}>
      <StatusBar style={isDark ? "light" : "dark"} />
      <View style={[styles.nav, { paddingTop: insets.top + 4 }]}>
        <IconButton icon="back" accessibilityLabel={t("setup.back")} onPress={() => router.back()} />
      </View>

      <View style={styles.heading}>
        <Text style={styles.title} accessibilityRole="header">
          {t("mine.title")}
        </Text>
        {!loading && (listingsQ.data?.length ?? 0) > 0 ? (
          <Text variant="base" color="inkMuted" style={styles.subline}>
            {groups.views > 0 ? t("mine.views", { count: groups.views }) : t("mine.noViews")}
          </Text>
        ) : null}
      </View>

      <View style={[styles.tabs, { borderBottomColor: colors.line }]} accessibilityRole="tablist">
        {tabs.map(({ key, label }) => {
          const active = tab === key;
          return (
            <Pressable
              key={key}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              onPress={() => {
                if (!active) Haptics.selectionAsync().catch(() => {});
                setTab(key);
              }}
              style={styles.tab}
            >
              <Text
                variant="base"
                weight={active ? "semibold" : "medium"}
                color={active ? "ink" : "inkMuted"}
                style={styles.tabLabel}
              >
                {label}
              </Text>
              <View style={[styles.indicator, active && { backgroundColor: colors.ink }]} />
            </Pressable>
          );
        })}
      </View>

      <ScrollView
        contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 120 }]}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.inkMuted} />}
      >
        {loading ? (
          <ActivityIndicator style={styles.loading} color={colors.inkMuted} />
        ) : listingsQ.isError ? (
          <View style={styles.empty}>
            <Text variant="base" color="inkMuted" align="center">
              {t("mine.loadError")}
            </Text>
            <Button label={t("mine.retry")} variant="outline" size="md" onPress={() => listingsQ.refetch()} />
          </View>
        ) : tab === "live" ? (
          groups.live.length ? (
            groups.live.map((l, i) => (
              <LiveRow
                key={l.id}
                listing={l}
                editDraft={editDrafts.get(l.id)}
                last={i === groups.live.length - 1}
                onPress={open}
                onMore={setSheetFor}
                onContinueDraft={continueDraft}
              />
            ))
          ) : (
            <Empty title={t("mine.emptyLive.title")} body={t("mine.emptyLive.body")} />
          )
        ) : notLiveCount ? (
          <>
            {drafts.map((d, i) => (
              <DraftRow
                key={d.id}
                draft={d}
                last={i === drafts.length - 1}
                onContinue={continueDraft}
                onDelete={askDeleteDraft}
              />
            ))}
            {groups.hidden.length > 0 && (
              <>
                <GroupLabel first={!drafts.length} label={t("mine.hiddenSection", { count: groups.hidden.length })} />
                {groups.hidden.map((l, i) => (
                  <NotLiveRow
                    key={l.id}
                    listing={l}
                    last={i === groups.hidden.length - 1}
                    busy={busyId === l.id}
                    onPress={open}
                    onRestore={(x) => changeStatus(x, "active")}
                    onMore={setSheetFor}
                  />
                ))}
              </>
            )}
            {groups.taken.length > 0 && (
              <>
                <GroupLabel
                  first={!drafts.length && !groups.hidden.length}
                  label={t("mine.takenSection", { count: groups.taken.length })}
                />
                {groups.taken.map((l, i) => (
                  <NotLiveRow
                    key={l.id}
                    listing={l}
                    last={i === groups.taken.length - 1}
                    busy={busyId === l.id}
                    onPress={open}
                    onRestore={(x) => changeStatus(x, "active")}
                    onMore={setSheetFor}
                  />
                ))}
              </>
            )}
          </>
        ) : (
          <Empty title={t("mine.emptyNotLive.title")} body={t("mine.emptyNotLive.body")} />
        )}
      </ScrollView>

      <Pressable
        accessibilityRole="button"
        onPress={() => {
          Haptics.selectionAsync().catch(() => {});
          router.push(createHref());
        }}
        style={({ pressed }) => [
          styles.fab,
          { backgroundColor: colors.signal, bottom: Math.max(insets.bottom, 16) + 16 },
          pressed && { opacity: opacity.pressed },
        ]}
      >
        <Icon name="plus" size={18} color="#121212" weight="bold" />
        <Text variant="body" weight="semibold" color="#121212" style={styles.fabLabel}>
          {t("mine.newListing")}
        </Text>
      </Pressable>

      <ListingActionsSheet listing={sheetFor} onClose={() => setSheetFor(null)} onAction={onAction} />
      <DeleteListingDialog
        listing={deleteFor}
        deleting={remove.isPending}
        onCancel={() => setDeleteFor(null)}
        onDelete={confirmDelete}
        onMarkTaken={(l) => {
          setDeleteFor(null);
          changeStatus(l, "taken");
        }}
      />
    </View>
  );
}

function Empty({ title, body }: { title: string; body: string }) {
  return (
    <View style={styles.empty}>
      <Text variant="title" align="center">
        {title}
      </Text>
      <Text variant="sm" color="inkMuted" align="center">
        {body}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  nav: { paddingHorizontal: 16, alignItems: "flex-start" },
  heading: { paddingHorizontal: gutter, paddingTop: 16, gap: 4 },
  title: { fontFamily: fonts.display, fontSize: 36, lineHeight: 38, letterSpacing: -1.26 },
  subline: { lineHeight: 18 },
  tabs: {
    flexDirection: "row",
    gap: 24,
    paddingHorizontal: gutter,
    paddingTop: 20,
    borderBottomWidth: StyleSheet.hairlineWidth * 2,
  },
  tab: { gap: 10 },
  tabLabel: { lineHeight: 18 },
  indicator: { height: 3, borderRadius: 2 },
  list: { paddingHorizontal: gutter, paddingTop: 4 },
  loading: { marginTop: 48 },
  empty: { alignItems: "center", gap: 8, paddingTop: 48, paddingHorizontal: 12 },
  fab: {
    position: "absolute",
    right: gutter,
    height: 52,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingLeft: 16,
    paddingRight: 20,
    borderRadius: radius.full,
    shadowColor: "#121212",
    shadowOpacity: 0.18,
    shadowRadius: 9,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  fabLabel: { fontSize: 16, lineHeight: 20 },
});
