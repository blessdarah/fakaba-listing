import { keepPreviousData, useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  getListings,
  getListing,
  getListingsByIds,
  getSearchListings,
  getListingByUserId,
  getMyListings,
  uploadListingImages,
  createListing,
  updateListingStatus,
  updateListing,
  deleteListing,
} from '../firestore/listings';
import type { Listing, ListingStatus } from '../types';

// Query keys for cache management
export const listingsKeys = {
  all: ['listings'] as const,
  lists: () => [...listingsKeys.all, 'list'] as const,
  list: (filters?: string) => [...listingsKeys.lists(), { filters }] as const,
  details: () => [...listingsKeys.all, 'detail'] as const,
  detail: (id: string) => [...listingsKeys.details(), id] as const,
  byUser: (userId: string) => [...listingsKeys.all, 'user', userId] as const,
  mine: (userId: string) => [...listingsKeys.byUser(userId), 'mine'] as const,
  saved: (ids: string[]) => [...listingsKeys.all, 'saved', [...ids].sort()] as const,
};

/**
 * Hook to fetch all listings with caching
 */
export function useListings() {
  return useQuery({
    queryKey: listingsKeys.lists(),
    queryFn: () => getListings(),
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}

/**
 * Hook to fetch the pool of active listings that search filters run over
 */
export function useSearchListings(enabled = true) {
  return useQuery({
    queryKey: [...listingsKeys.lists(), "search"] as const,
    queryFn: () => getSearchListings(),
    enabled,
    staleTime: 5 * 60 * 1000,
  });
}

/**
 * Hook to fetch a single listing by ID
 */
export function useListing(id: string) {
  return useQuery({
    queryKey: listingsKeys.detail(id),
    queryFn: () => getListing(id),
    enabled: !!id, // Only run if id exists
    staleTime: 10 * 60 * 1000, // 10 minutes
  });
}

/**
 * Hook to fetch saved listings by id (any status, so taken places still show).
 * Keeps the previous result while ids change so rows don't flash.
 */
export function useSavedListings(ids: string[], enabled = true) {
  return useQuery({
    queryKey: listingsKeys.saved(ids),
    queryFn: () => getListingsByIds(ids),
    enabled,
    placeholderData: keepPreviousData,
    staleTime: 60 * 1000,
  });
}

/**
 * Hook to fetch listings by user ID
 */
export function useListingsByUser(userId: string) {
  return useQuery({
    queryKey: listingsKeys.byUser(userId),
    queryFn: () => getListingByUserId(userId),
    enabled: !!userId,
    staleTime: 5 * 60 * 1000,
  });
}

/**
 * Hook to manually refetch listings
 */
export function useRefetchListings() {
  const queryClient = useQueryClient();

  return () => {
    queryClient.invalidateQueries({ queryKey: listingsKeys.lists() });
  };
}

/**
 * Hook to prefetch a listing (useful for optimistic navigation)
 */
export function usePrefetchListing() {
  const queryClient = useQueryClient();

  return (id: string) => {
    queryClient.prefetchQuery({
      queryKey: listingsKeys.detail(id),
      queryFn: () => getListing(id),
    });
  };
}

/**
 * Hook to fetch all listings owned by the current user (all statuses)
 */
export function useMyListings(userId: string) {
  return useQuery({
    // Nested under byUser so the same invalidations refresh it, but a separate
    // entry: useListingsByUser caches active-only listings under byUser itself.
    queryKey: listingsKeys.mine(userId),
    queryFn: () => getMyListings(userId),
    enabled: !!userId,
    staleTime: 5 * 60 * 1000,
  });
}

/**
 * Hook to create a new listing with image upload
 */
export function useCreateListing(userId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      formData,
      imageUris,
    }: {
      formData: Omit<Listing, 'id' | 'createdAt' | 'updatedAt' | 'owner' | 'imageUrls'>;
      imageUris: string[];
    }) => {
      const imageUrls = await uploadListingImages(userId, imageUris);
      return createListing({ ...formData, imageUrls });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: listingsKeys.lists() });
      queryClient.invalidateQueries({ queryKey: listingsKeys.byUser(userId) });
    },
  });
}

/**
 * Hook to update a listing's status (publish/unpublish)
 */
export function useUpdateListingStatus(userId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: ListingStatus }) =>
      updateListingStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: listingsKeys.lists() });
      queryClient.invalidateQueries({ queryKey: listingsKeys.byUser(userId) });
      queryClient.invalidateQueries({ queryKey: listingsKeys.details() });
    },
  });
}

/**
 * Hook to permanently delete a listing
 */
export function useDeleteListing(userId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteListing(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: listingsKeys.lists() });
      queryClient.invalidateQueries({ queryKey: listingsKeys.byUser(userId) });
    },
  });
}

type ListingForm = Omit<Listing, 'id' | 'createdAt' | 'updatedAt' | 'owner' | 'imageUrls' | 'status'>;

/**
 * Create or edit a listing. `photos` mixes already-uploaded https URLs (kept
 * as they are) and local file URIs (uploaded); order is preserved, first is
 * the cover. Throws on failure so the caller can show the upload-failed /
 * offline states.
 */
export function useSaveListing(userId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, formData, photos }: { id?: string; formData: ListingForm; photos: string[] }) => {
      const local = photos.filter((p) => !/^https?:/.test(p));
      const uploaded = local.length ? await uploadListingImages(userId, local) : [];
      let next = 0;
      const imageUrls = photos.map((p) => (/^https?:/.test(p) ? p : uploaded[next++]));
      if (id) {
        await updateListing(id, { ...formData, imageUrls });
        return id;
      }
      const created = await createListing({ ...formData, imageUrls, status: 'active' });
      return created.id;
    },
    onSuccess: (id) => {
      queryClient.invalidateQueries({ queryKey: listingsKeys.lists() });
      queryClient.invalidateQueries({ queryKey: listingsKeys.byUser(userId) });
      queryClient.invalidateQueries({ queryKey: listingsKeys.detail(id) });
    },
  });
}
