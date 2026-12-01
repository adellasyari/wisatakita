import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  AppNotification,
  Booking,
  CommunityPost,
  Destination,
  DestinationChangeLog,
  ExtortionReportRecord,
  Guide,
  MitraFontScale,
  Payout,
  PlatformSettings,
  Pokdarwis,
  Review,
  RoadReport,
  SubscriptionRecord,
  TriviaArticle,
  User,
} from '@/types';
import {
  SEED_BOOKINGS,
  SEED_COMMUNITY_POSTS,
  SEED_DESTINATION_CHANGE_LOGS,
  SEED_DESTINATIONS,
  SEED_EXTORTION_REPORTS,
  SEED_GUIDES,
  SEED_NOTIFICATIONS,
  SEED_PAYOUTS,
  SEED_PLATFORM_SETTINGS,
  SEED_POKDARWIS,
  SEED_REVIEWS,
  SEED_ROAD_REPORTS,
  SEED_SUBSCRIPTIONS,
  SEED_TRIVIA_ARTICLES,
  SEED_USERS,
} from '@/data';

export interface GuideChatMessage {
  id: string;
  sender: 'wisatawan' | 'pemandu';
  text: string;
  createdAt: string;
}

export type PaymentDemoOutcome = 'auto' | 'sukses' | 'gagal' | 'kedaluwarsa';

interface AppState {
  users: User[];
  pokdarwis: Pokdarwis[];
  destinations: Destination[];
  guides: Guide[];
  bookings: Booking[];
  reviews: Review[];
  extortionReports: ExtortionReportRecord[];
  roadReports: RoadReport[];
  communityPosts: CommunityPost[];
  triviaArticles: TriviaArticle[];
  payouts: Payout[];
  notifications: AppNotification[];
  destinationChangeLogs: DestinationChangeLog[];
  settings: PlatformSettings;
  offlineDestinationIds: string[];
  offlineMapTileDestinationIds: string[];
  savedByUserId: Record<string, string[]>;
  savedArticlesByUserId: Record<string, string[]>;
  subscriptionsByUserId: Record<string, SubscriptionRecord>;
  lastCommunityPostAtByUser: Record<string, number>;
  guideChats: Record<string, GuideChatMessage[]>;
  paymentDemoOutcome: PaymentDemoOutcome;
  mitraFontScale: MitraFontScale;
  searchHistory: string[];

  setUsers: (users: User[]) => void;
  setPokdarwis: (pokdarwis: Pokdarwis[]) => void;
  setDestinations: (destinations: Destination[]) => void;
  setGuides: (guides: Guide[]) => void;
  setBookings: (bookings: Booking[]) => void;
  setReviews: (reviews: Review[]) => void;
  setExtortionReports: (reports: ExtortionReportRecord[]) => void;
  setRoadReports: (reports: RoadReport[]) => void;
  setCommunityPosts: (posts: CommunityPost[]) => void;
  setPayouts: (payouts: Payout[]) => void;
  setNotifications: (notifications: AppNotification[]) => void;
  addNotification: (notification: AppNotification) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: (userId: string) => void;
  addDestinationChangeLog: (log: DestinationChangeLog) => void;
  setSettings: (settings: PlatformSettings) => void;
  toggleOfflineDestination: (destinationId: string) => void;
  markOfflineDestination: (destinationId: string, withTiles?: boolean) => void;
  toggleSavedDestination: (userId: string, destinationId: string) => boolean;
  toggleSavedArticle: (userId: string, articleId: string) => boolean;
  setSubscriptionForUser: (userId: string, subscription: SubscriptionRecord) => void;
  recordCommunityPostAt: (userId: string, timestampMs: number) => void;
  addGuideChatMessage: (guideId: string, message: GuideChatMessage) => void;
  setPaymentDemoOutcome: (outcome: PaymentDemoOutcome) => void;
  setMitraFontScale: (scale: MitraFontScale) => void;
  addSearchHistory: (query: string) => void;
  removeSearchHistoryItem: (query: string) => void;
  clearSearchHistory: () => void;
  resetAllSeedData: () => void;
}

const INITIAL_DATA = {
  users: SEED_USERS,
  pokdarwis: SEED_POKDARWIS,
  destinations: SEED_DESTINATIONS,
  guides: SEED_GUIDES,
  bookings: SEED_BOOKINGS,
  reviews: SEED_REVIEWS,
  extortionReports: SEED_EXTORTION_REPORTS,
  roadReports: SEED_ROAD_REPORTS,
  communityPosts: SEED_COMMUNITY_POSTS,
  triviaArticles: SEED_TRIVIA_ARTICLES,
  payouts: SEED_PAYOUTS,
  notifications: SEED_NOTIFICATIONS,
  destinationChangeLogs: SEED_DESTINATION_CHANGE_LOGS,
  settings: SEED_PLATFORM_SETTINGS,
  offlineDestinationIds: ['dest-1', 'dest-3'],
  offlineMapTileDestinationIds: ['dest-1'],
  savedByUserId: {
    'usr-wisatawan-1': ['dest-1', 'dest-3'],
  },
  savedArticlesByUserId: {
    'usr-wisatawan-1': ['art-1'],
  },
  subscriptionsByUserId: SEED_SUBSCRIPTIONS,
  lastCommunityPostAtByUser: {},
  guideChats: {},
  paymentDemoOutcome: 'auto' as PaymentDemoOutcome,
  mitraFontScale: 'besar' as MitraFontScale,
  searchHistory: ['Banyu Anjlok', 'Kapas Biru', 'Teluk Hijau'],
};

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      ...INITIAL_DATA,
      setUsers: (users) => set({ users }),
      setPokdarwis: (pokdarwis) => set({ pokdarwis }),
      setDestinations: (destinations) => set({ destinations }),
      setGuides: (guides) => set({ guides }),
      setBookings: (bookings) => set({ bookings }),
      setReviews: (reviews) => set({ reviews }),
      setExtortionReports: (extortionReports) => set({ extortionReports }),
      setRoadReports: (roadReports) => set({ roadReports }),
      setCommunityPosts: (communityPosts) => set({ communityPosts }),
      setPayouts: (payouts) => set({ payouts }),
      setNotifications: (notifications) => set({ notifications }),
      addNotification: (notification) =>
        set((state) => ({
          notifications: [notification, ...state.notifications],
        })),
      markNotificationRead: (id) =>
        set((state) => ({
          notifications: state.notifications.map((item) =>
            item.id === id ? { ...item, read: true } : item,
          ),
        })),
      markAllNotificationsRead: (userId) =>
        set((state) => ({
          notifications: state.notifications.map((item) =>
            item.userId === userId ? { ...item, read: true } : item,
          ),
        })),
      addDestinationChangeLog: (log) =>
        set((state) => ({
          destinationChangeLogs: [log, ...state.destinationChangeLogs].slice(0, 50),
        })),
      setSettings: (settings) => set({ settings }),
      toggleOfflineDestination: (destinationId) =>
        set((state) => {
          const exists = state.offlineDestinationIds.includes(destinationId);
          return {
            offlineDestinationIds: exists
              ? state.offlineDestinationIds.filter((id) => id !== destinationId)
              : [destinationId, ...state.offlineDestinationIds],
          };
        }),
      markOfflineDestination: (destinationId, withTiles = false) =>
        set((state) => ({
          offlineDestinationIds: state.offlineDestinationIds.includes(destinationId)
            ? state.offlineDestinationIds
            : [destinationId, ...state.offlineDestinationIds],
          offlineMapTileDestinationIds:
            withTiles && !state.offlineMapTileDestinationIds.includes(destinationId)
              ? [destinationId, ...state.offlineMapTileDestinationIds]
              : state.offlineMapTileDestinationIds,
        })),
      toggleSavedDestination: (userId, destinationId) => {
        const currentList = get().savedByUserId[userId] ?? [];
        const exists = currentList.includes(destinationId);
        const nextList = exists
          ? currentList.filter((id) => id !== destinationId)
          : [destinationId, ...currentList];
        set((state) => ({
          savedByUserId: {
            ...state.savedByUserId,
            [userId]: nextList,
          },
        }));
        return !exists;
      },
      toggleSavedArticle: (userId, articleId) => {
        const currentList = get().savedArticlesByUserId[userId] ?? [];
        const exists = currentList.includes(articleId);
        const nextList = exists
          ? currentList.filter((id) => id !== articleId)
          : [articleId, ...currentList];
        set((state) => ({
          savedArticlesByUserId: {
            ...state.savedArticlesByUserId,
            [userId]: nextList,
          },
        }));
        return !exists;
      },
      setSubscriptionForUser: (userId, subscription) =>
        set((state) => ({
          subscriptionsByUserId: {
            ...state.subscriptionsByUserId,
            [userId]: subscription,
          },
        })),
      recordCommunityPostAt: (userId, timestampMs) =>
        set((state) => ({
          lastCommunityPostAtByUser: {
            ...state.lastCommunityPostAtByUser,
            [userId]: timestampMs,
          },
        })),
      addGuideChatMessage: (guideId, message) =>
        set((state) => {
          const prev = state.guideChats[guideId] ?? [];
          return {
            guideChats: {
              ...state.guideChats,
              [guideId]: [...prev, message],
            },
          };
        }),
      setPaymentDemoOutcome: (paymentDemoOutcome) => set({ paymentDemoOutcome }),
      setMitraFontScale: (mitraFontScale) => set({ mitraFontScale }),
      addSearchHistory: (query) =>
        set((state) => {
          const trimmed = query.trim();
          if (!trimmed) return state;
          const next = [trimmed, ...state.searchHistory.filter((q) => q !== trimmed)].slice(0, 6);
          return { searchHistory: next };
        }),
      removeSearchHistoryItem: (query) =>
        set((state) => ({
          searchHistory: state.searchHistory.filter((q) => q !== query),
        })),
      clearSearchHistory: () => set({ searchHistory: [] }),
      resetAllSeedData: () => set({ ...INITIAL_DATA }),
    }),
    {
      name: 'wisatakita-domain-v1',
    },
  ),
);
