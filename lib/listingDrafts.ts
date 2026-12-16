import AsyncStorage from "@react-native-async-storage/async-storage";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { randomUUID } from "expo-crypto";

/**
 * Listing drafts live on the phone ("Your listing is saved on this phone"),
 * per user. Photos are local URIs until publish uploads them; when editing a
 * live listing (`listingId` set) photos may already be https URLs.
 *
 * Shared contract between the create flow (app/listing/create) and
 * My listings (app/my-listings). Keep fields optional so old drafts load.
 */
export type ListingDraft = {
  id: string;
  /** Set when this draft edits an existing Firestore listing. */
  listingId?: string;
  /** Last step the agent reached, 1–5. */
  step: number;
  photos: string[];
  deal?: "rent" | "sale" | "lease";
  /** Category: "Room" | "Apartment" | "House" | "Shop / office" | "Land" (stored as Listing.category). */
  category?: string;
  title?: string;
  description?: string;
  town?: string;
  neighbourhood?: string;
  landmark?: string;
  latitude?: number;
  longitude?: number;
  approximateLocation?: boolean;
  price?: number;
  bedrooms?: number;
  bathrooms?: number;
  size?: number;
  features?: string[];
  /** Publish was tapped while offline; publish when back online. */
  pendingPublish?: boolean;
  updatedAt: number;
};

type Drafts = Record<string, ListingDraft>;

const storageKey = (uid: string) => `fakaba.listingDrafts.${uid}`;
export const draftsKey = (uid: string) => ["listingDrafts", uid] as const;

async function readAll(uid: string): Promise<Drafts> {
  try {
    const raw = await AsyncStorage.getItem(storageKey(uid));
    return raw ? (JSON.parse(raw) as Drafts) : {};
  } catch {
    return {};
  }
}

async function writeAll(uid: string, drafts: Drafts) {
  await AsyncStorage.setItem(storageKey(uid), JSON.stringify(drafts));
}

export function newDraft(partial: Partial<ListingDraft> = {}): ListingDraft {
  return { id: randomUUID(), step: 1, photos: [], deal: "rent", features: [], approximateLocation: true, ...partial, updatedAt: Date.now() };
}

/** Newest first. Drafts that edit a live listing are included (filter on listingId if needed). */
export async function listDrafts(uid: string): Promise<ListingDraft[]> {
  const all = await readAll(uid);
  return Object.values(all).sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function getDraft(uid: string, id: string): Promise<ListingDraft | null> {
  return (await readAll(uid))[id] ?? null;
}

export async function saveDraft(uid: string, draft: ListingDraft): Promise<ListingDraft> {
  const all = await readAll(uid);
  const next = { ...draft, updatedAt: Date.now() };
  all[draft.id] = next;
  await writeAll(uid, all);
  return next;
}

export async function deleteDraft(uid: string, id: string) {
  const all = await readAll(uid);
  delete all[id];
  await writeAll(uid, all);
}

export function useDrafts(uid: string | undefined) {
  return useQuery({
    queryKey: draftsKey(uid ?? ""),
    queryFn: () => listDrafts(uid!),
    enabled: !!uid,
  });
}

/** Call after saveDraft/deleteDraft so My listings refreshes. */
export function useInvalidateDrafts() {
  const qc = useQueryClient();
  return (uid: string) => qc.invalidateQueries({ queryKey: draftsKey(uid) });
}
