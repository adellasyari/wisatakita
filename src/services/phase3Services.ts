import { filterAndSortDestinations, type DestinationFilterParams } from '@/lib/destinationUtils';
import { useAppStore } from '@/store/useAppStore';
import type { AppNotification, Destination, Guide, Review, UserPreferences } from '@/types';
import { ServiceError, withMockNetwork, type MockRequestOptions } from './mockClient';

export interface PaginatedDestinations {
  items: Destination[];
  total: number;
  page: number;
  hasMore: boolean;
}

export interface SearchSuggestionsResult {
  destinations: Destination[];
  regencies: string[];
  guides: Guide[];
}

export const destinations = {
  async list(
    params: DestinationFilterParams & {
      page?: number;
      pageSize?: number;
      prefs?: UserPreferences;
    } = {},
    options?: MockRequestOptions,
  ): Promise<PaginatedDestinations> {
    return withMockNetwork(
      () => {
        const state = useAppStore.getState();
        const sorted = filterAndSortDestinations(
          state.destinations,
          state.reviews,
          params,
          params.prefs,
        );
        const page = params.page ?? 1;
        const pageSize = params.pageSize ?? 8;
        const start = (page - 1) * pageSize;
        const items = sorted.slice(start, start + pageSize);
        return {
          items,
          total: sorted.length,
          page,
          hasMore: start + pageSize < sorted.length,
        };
      },
      { errorRate: 0.02, ...options },
    );
  },

  async getById(id: string, options?: MockRequestOptions): Promise<Destination> {
    return withMockNetwork(
      () => {
        const found = useAppStore.getState().destinations.find((d) => d.id === id);
        if (!found) {
          throw new ServiceError('Destinasi tidak ditemukan.', 'DESTINATION_NOT_FOUND');
        }
        return found;
      },
      { errorRate: 0.02, ...options },
    );
  },

  async getReviews(
    destinationId: string,
    filter: { minRating?: number; extortionOnly?: boolean } = {},
    options?: MockRequestOptions,
  ): Promise<Review[]> {
    return withMockNetwork(() => {
      return useAppStore
        .getState()
        .reviews.filter((r) => r.destinationId === destinationId)
        .filter((r) => {
          if (typeof filter.minRating === 'number' && r.overallRating < filter.minRating) {
            return false;
          }
          if (filter.extortionOnly && r.isFeeAccurate) {
            return false;
          }
          return true;
        });
    }, options);
  },

  async getTrivia(
    destinationId: string,
    options?: MockRequestOptions,
  ): Promise<Destination['culturalTrivia']> {
    return withMockNetwork(() => {
      const dest = useAppStore.getState().destinations.find((d) => d.id === destinationId);
      return dest?.culturalTrivia ?? [];
    }, options);
  },
};

export const notifications = {
  async list(userId: string, options?: MockRequestOptions): Promise<AppNotification[]> {
    return withMockNetwork(() => {
      return [...useAppStore.getState().notifications]
        .filter((n) => n.userId === userId)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }, options);
  },

  async markRead(notificationId: string): Promise<void> {
    return withMockNetwork(
      () => {
        useAppStore.getState().markNotificationRead(notificationId);
      },
      { minMs: 150, maxMs: 300 },
    );
  },

  async markAllRead(userId: string): Promise<void> {
    return withMockNetwork(
      () => {
        useAppStore.getState().markAllNotificationsRead(userId);
      },
      { minMs: 200, maxMs: 350 },
    );
  },
};

export const search = {
  async suggest(query: string, options?: MockRequestOptions): Promise<SearchSuggestionsResult> {
    return withMockNetwork(
      () => {
        const q = query.trim().toLowerCase();
        const state = useAppStore.getState();
        if (!q) {
          return { destinations: [], regencies: [], guides: [] };
        }
        const matchedDests = state.destinations
          .filter(
            (d) =>
              d.status === 'tayang' &&
              (d.name.toLowerCase().includes(q) ||
                d.regency.toLowerCase().includes(q) ||
                d.district.toLowerCase().includes(q)),
          )
          .slice(0, 5);
        const matchedRegencies = Array.from(
          new Set(
            state.destinations.map((d) => d.regency).filter((r) => r.toLowerCase().includes(q)),
          ),
        ).slice(0, 4);
        const matchedGuides = state.guides
          .filter(
            (g) =>
              g.verificationStatus === 'disetujui' &&
              (g.name.toLowerCase().includes(q) || g.regency.toLowerCase().includes(q)),
          )
          .slice(0, 3);
        return {
          destinations: matchedDests,
          regencies: matchedRegencies,
          guides: matchedGuides,
        };
      },
      { minMs: 250, maxMs: 420, ...options },
    );
  },
};

export const savedDestinations = {
  async list(userId: string): Promise<string[]> {
    return withMockNetwork(() => useAppStore.getState().savedByUserId[userId] ?? [], {
      minMs: 200,
      maxMs: 350,
    });
  },

  async toggle(userId: string, destinationId: string): Promise<boolean> {
    return withMockNetwork(
      () => useAppStore.getState().toggleSavedDestination(userId, destinationId),
      { minMs: 180, maxMs: 320 },
    );
  },
};
