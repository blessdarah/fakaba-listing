import { router, useNavigation, type Href } from "expo-router";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Alert, AppState } from "react-native";
import { dealType } from "lib/format";
import { useTranslation } from "lib/i18n/useTranslation";
import { deleteDraft, newDraft, saveDraft, useInvalidateDrafts, type ListingDraft } from "lib/listingDrafts";
import { useSaveListing } from "lib/query/useListings";
import type { Listing } from "lib/types";
import { CATEGORIES } from "./options";

/** Publishing waits this long before telling the agent they look offline. */
const SLOW_MS = 20_000;
/** While offline, try again this often (and whenever the app comes back to the foreground). */
const RETRY_MS = 15_000;

type PublishPhase = "idle" | "publishing" | "failed";

type FormContextValue = {
  draft: ListingDraft;
  update: (patch: Partial<ListingDraft>) => void;
  /** True when this flow edits a live listing. */
  editing: boolean;
  /** Each step screen reports itself so "Save draft" stores where the agent was. */
  setStep: (step: number) => void;
  /** Step to jump to once the flow opens (resumed draft); consumed once. */
  takeResumeStep: () => number;
  saveAndClose: () => Promise<void>;
  /** Leave the flow without the unsaved-changes prompt. */
  leave: (href?: Href) => void;
  publish: () => void;
  phase: PublishPhase;
  /** No connection: listing kept on the phone, publish retries on its own. */
  offline: boolean;
  publishedId: string | null;
};

const FormContext = createContext<FormContextValue | null>(null);

export function useListingForm() {
  const ctx = useContext(FormContext);
  if (!ctx) throw new Error("useListingForm must be used inside the listing/create layout");
  return ctx;
}

/* ------------------------------------------------------------------ mapping */

/** Older listings may spell categories differently; fold onto the chip ids. */
export function normaliseCategory(c?: string) {
  if (!c) return undefined;
  const lower = c.toLowerCase();
  if (lower.startsWith("shop") || lower.startsWith("office") || lower.startsWith("commercial")) return "Commercial";
  return CATEGORIES.find((k) => k.toLowerCase() === lower) ?? c;
}

export function draftFromListing(l: Listing): ListingDraft {
  return newDraft({
    listingId: l.id,
    step: 5,
    photos: l.imageUrls ?? [],
    deal: dealType(l),
    category: normaliseCategory(l.category),
    title: l.title,
    description: l.description,
    town: l.location,
    neighbourhood: l.address,
    landmark: l.landmark,
    latitude: l.latitude,
    longitude: l.longitude,
    approximateLocation: l.approximateLocation ?? true,
    price: l.price,
    bedrooms: l.bedrooms,
    bathrooms: l.bathrooms,
    size: l.size,
    features: l.features ?? [],
  });
}

export function isLand(d: Pick<ListingDraft, "category">) {
  return d.category === "Land";
}

/** Draft → the shape the listing screen and cards read (for the Review preview). */
export function previewListing(d: ListingDraft, ownerId: string): Listing {
  return {
    id: d.listingId ?? d.id,
    status: "active",
    imageUrls: d.photos,
    createdAt: undefined as never,
    updatedAt: undefined as never,
    ...formData(d, ownerId),
  };
}

function formData(d: ListingDraft, ownerId: string) {
  const land = isLand(d);
  return {
    type: d.deal ?? "rent",
    category: d.category ?? "",
    title: (d.title ?? "").trim(),
    description: (d.description ?? "").trim(),
    location: (d.town ?? "").trim(),
    address: (d.neighbourhood ?? "").trim(),
    landmark: d.landmark?.trim() || undefined,
    latitude: d.latitude,
    longitude: d.longitude,
    approximateLocation: d.approximateLocation ?? true,
    price: d.price ?? 0,
    bedrooms: land ? 0 : (d.bedrooms ?? 0),
    bathrooms: land ? 0 : (d.bathrooms ?? 0),
    size: d.size ?? 0,
    features: d.features ?? [],
    ownerId,
  };
}

/** Can the agent leave step `n` with Continue? */
export function stepValid(d: ListingDraft, n: number): boolean {
  switch (n) {
    case 1:
      return d.photos.length > 0;
    case 2:
      return !!d.deal && !!d.category && (d.title ?? "").trim().length >= 3 && (d.description ?? "").trim().length >= 10;
    case 3:
      return !!d.town?.trim() && !!d.neighbourhood?.trim();
    case 4:
      return (d.price ?? 0) > 0;
    default:
      return [1, 2, 3, 4].every((s) => stepValid(d, s));
  }
}

/**
 * No NetInfo here: Firebase / fetch errors that mean "no network" count as
 * offline; anything else is a real failure.
 */
export function isOfflineError(e: unknown) {
  const err = e as { code?: string; message?: string; name?: string } | null;
  const code = String(err?.code ?? "");
  const msg = String(err?.message ?? "");
  if (code === "unavailable" || code.endsWith("/unavailable")) return true;
  if (code.includes("network-request-failed") || code === "storage/retry-limit-exceeded") return true;
  if (e instanceof TypeError && /network|fetch/i.test(msg)) return true;
  return /network request failed|client is offline|failed to get document because the client is offline/i.test(msg);
}

/* ----------------------------------------------------------------- provider */

export function ListingFormProvider({
  uid,
  initial,
  resumeStep,
  children,
}: {
  uid: string;
  initial: ListingDraft;
  resumeStep: number;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const invalidate = useInvalidateDrafts();
  const save = useSaveListing(uid);

  const [draft, setDraft] = useState(initial);
  const draftRef = useRef(draft);
  draftRef.current = draft;
  const stepRef = useRef(1);
  const dirtyRef = useRef(false);
  const leavingRef = useRef(false);
  const resumeRef = useRef(resumeStep);

  const [phase, setPhase] = useState<PublishPhase>("idle");
  const [offline, setOffline] = useState(false);
  const [publishedId, setPublishedId] = useState<string | null>(null);
  const inFlight = useRef<Promise<string> | null>(null);

  const update = useCallback((patch: Partial<ListingDraft>) => {
    dirtyRef.current = true;
    setDraft((d) => ({ ...d, ...patch }));
  }, []);

  const persist = useCallback(
    async (patch: Partial<ListingDraft> = {}) => {
      const next = await saveDraft(uid, {
        ...draftRef.current,
        ...patch,
        step: Math.max(1, Math.min(5, patch.step ?? stepRef.current)),
      });
      setDraft(next);
      dirtyRef.current = false;
      invalidate(uid);
      return next;
    },
    [uid, invalidate]
  );

  const leave = useCallback((href?: Href) => {
    leavingRef.current = true;
    if (href) router.replace(href);
    else if (navigation.canGoBack()) navigation.goBack();
    else router.replace("/");
  }, [navigation]);

  // Closing (back on step 1, Android back, the X) asks before dropping changes.
  useEffect(() => {
    return navigation.addListener("beforeRemove", (e) => {
      if (leavingRef.current || !dirtyRef.current) return;
      e.preventDefault();
      Alert.alert(t("listingForm.close.title"), t("listingForm.close.body"), [
        { text: t("listingForm.close.keep"), style: "cancel" },
        {
          text: t("listingForm.close.discard"),
          style: "destructive",
          onPress: () => {
            leavingRef.current = true;
            navigation.dispatch(e.data.action);
          },
        },
        {
          text: t("listingForm.close.save"),
          onPress: async () => {
            try {
              await persist();
              leavingRef.current = true;
              navigation.dispatch(e.data.action);
            } catch {
              Alert.alert(t("listingForm.saveError"));
            }
          },
        },
      ]);
    });
  }, [navigation, persist, t]);

  const saveAndClose = useCallback(async () => {
    try {
      await persist();
      leave();
    } catch {
      Alert.alert(t("listingForm.saveError"));
    }
  }, [persist, leave, t]);

  const goOffline = useCallback(() => {
    setOffline(true);
    if (!draftRef.current.pendingPublish) persist({ pendingPublish: true, step: 5 }).catch(() => {});
  }, [persist]);

  const publish = useCallback(async () => {
    if (inFlight.current) return;
    const d = draftRef.current;
    setPhase("publishing");
    // One attempt at a time: a slow attempt may still land, so never start a
    // second one while it's running (that could create the listing twice).
    const attempt = save.mutateAsync({ id: d.listingId, formData: formData(d, uid), photos: d.photos });
    inFlight.current = attempt;
    const slow = setTimeout(goOffline, SLOW_MS);
    try {
      const id = await attempt;
      clearTimeout(slow);
      await deleteDraft(uid, d.id).catch(() => {});
      invalidate(uid);
      dirtyRef.current = false;
      setOffline(false);
      setPhase("idle");
      setPublishedId(id);
      router.replace({ pathname: "/listing/create/published", params: { id } } as unknown as Href);
    } catch (e) {
      clearTimeout(slow);
      if (isOfflineError(e)) {
        setPhase("idle");
        goOffline();
      } else {
        setOffline(false);
        setPhase("failed");
      }
    } finally {
      inFlight.current = null;
    }
  }, [save, uid, invalidate, goOffline]);

  // Offline: keep trying in the background and when the app is reopened.
  const publishRef = useRef(publish);
  publishRef.current = publish;
  useEffect(() => {
    if (!offline) return;
    const retry = () => {
      if (!inFlight.current) publishRef.current();
    };
    const timer = setInterval(retry, RETRY_MS);
    const sub = AppState.addEventListener("change", (s) => {
      if (s === "active") retry();
    });
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, [offline]);

  const value = useMemo<FormContextValue>(
    () => ({
      draft,
      update,
      editing: !!draft.listingId,
      setStep: (s) => {
        stepRef.current = s;
      },
      takeResumeStep: () => {
        const s = resumeRef.current;
        resumeRef.current = 1;
        return s;
      },
      saveAndClose,
      leave,
      publish,
      phase,
      offline,
      publishedId,
    }),
    [draft, update, saveAndClose, leave, publish, phase, offline, publishedId]
  );

  return <FormContext.Provider value={value}>{children}</FormContext.Provider>;
}
