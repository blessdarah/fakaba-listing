import type { DealType } from "lib/format";

export const TOTAL_STEPS = 5;
export const MAX_PHOTOS = 10;
export const MAX_DESCRIPTION = 1000;

export const DEALS: DealType[] = ["rent", "sale", "lease"];

/**
 * Type chips. `id` is the Listing.category value already used by search
 * filters and setup interests ("Shop / office" is stored as "Commercial").
 */
export const CATEGORIES = ["Room", "Apartment", "House", "Commercial", "Land"] as const;

/**
 * "What's included" presets. Stored in Listing.features as these English
 * strings (the listing screen shows features as written); the chips show a
 * translated label. Anything added with "+ Other" is stored as typed.
 */
export const FEATURES = [
  "Constant water",
  "24/7 security",
  "Fenced",
  "Parking",
  "Furnished",
  "Prepaid meter",
] as const;

/** i18n key under listingForm.feature for each preset. */
export const FEATURE_KEY: Record<(typeof FEATURES)[number], string> = {
  "Constant water": "water",
  "24/7 security": "security",
  Fenced: "fenced",
  Parking: "parking",
  Furnished: "furnished",
  "Prepaid meter": "meter",
};

/** Step screens, in order. Index + 1 is the step number. */
export const STEP_ROUTES = [
  "/listing/create",
  "/listing/create/basics",
  "/listing/create/location",
  "/listing/create/details",
  "/listing/create/review",
] as const;

/** Popular neighbourhoods per town for the picker. Free text is always allowed. */
export const NEIGHBOURHOODS: Record<string, string[]> = {
  Buea: ["Molyko", "Bonduma", "Check Point", "Mile 17", "Bokwai", "Great Soppo", "Bomaka", "Muea", "Clerks Quarters", "Malingo"],
  Douala: ["Akwa", "Bonapriso", "Bonanjo", "Bonamoussadi", "Makepe", "Deido", "Logpom", "Kotto", "Bepanda", "Bonaberi"],
  "Yaoundé": ["Bastos", "Mvan", "Biyem-Assi", "Essos", "Omnisport", "Nlongkak", "Mendong", "Odza", "Ngousso", "Emana"],
  Limbe: ["Down Beach", "Bota", "Mile 4", "Church Street", "Gardens", "Mile 2", "Mabeta", "Middle Farms"],
  Bamenda: ["Up Station", "Nkwen", "Mankon", "Commercial Avenue", "Ntarikon", "Bambili", "Old Town"],
  Kribi: ["Dombe", "Mpangou", "Ngoyè", "Talla", "Afan Mabe", "Bwambe"],
};

export function neighbourhoodsFor(town?: string) {
  const key = Object.keys(NEIGHBOURHOODS).find((k) => k.toLowerCase() === (town ?? "").trim().toLowerCase());
  return key ? NEIGHBOURHOODS[key] : [];
}
