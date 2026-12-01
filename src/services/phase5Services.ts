import {
  cancelSubscriptionCycle,
  canEditReview,
  canReviewBooking,
  computeHtmAccuracyStats,
  containsBlockedWords,
  evaluateBebasPungliBadge,
  resumeSubscriptionCycle,
  subscribeUserCycle,
} from '@/lib/trustUtils';
import { useAppStore } from '@/store/useAppStore';
import { useAuthStore } from '@/store/useAuthStore';
import type {
  CommunityPost,
  ExtortionLocation,
  ExtortionReportRecord,
  ExtortionReportStatus,
  PaymentMethod,
  Review,
  RoadStatusTag,
  SubscriptionRecord,
  TriviaArticle,
  User,
  UserPreferences,
} from '@/types';
import { ServiceError, withMockNetwork } from './mockClient';

const POST_COOLDOWN_MS = 60 * 1000;

function syncDestinationTrustMetrics(destinationId: string): void {
  const {
    destinations,
    reviews: allReviews,
    extortionReports,
    settings,
    setDestinations,
  } = useAppStore.getState();

  const targetDest = destinations.find((d) => d.id === destinationId);
  if (!targetDest) return;

  const accuracy = computeHtmAccuracyStats(allReviews, destinationId, targetDest.bebasPungliPercentage);
  const badgeEval = evaluateBebasPungliBadge(
    extortionReports,
    destinationId,
    settings.extortionThresholdCount,
  );

  const destReviews = allReviews.filter((r) => r.destinationId === destinationId);
  const avgRating =
    destReviews.length > 0
      ? Math.round(
          (destReviews.reduce((acc, r) => acc + r.overallRating, 0) / destReviews.length) * 10,
        ) / 10
      : targetDest.rating;

  setDestinations(
    destinations.map((d) =>
      d.id === destinationId
        ? {
            ...d,
            rating: avgRating,
            reviewCount: Math.max(destReviews.length, d.reviewCount),
            bebasPungliPercentage: badgeEval.hasBebasPungliBadge
              ? accuracy.accuratePercentage
              : Math.min(accuracy.accuratePercentage, 75),
            extortionReportCount: badgeEval.validReportsLast30Days,
          }
        : d,
    ),
  );
}

function getLocationLabel(lokasi: ExtortionLocation): string {
  switch (lokasi) {
    case 'loket_masuk':
      return 'Loket Masuk';
    case 'parkir_liar':
      return 'Parkir Liar';
    case 'akses_jalan':
      return 'Akses Jalan';
    default:
      return 'Lainnya';
  }
}

export const reviews = {
  async listByDestination(
    destinationId: string,
    opts?: {
      minStar?: number;
      extortionOnly?: boolean;
      withPhotoOnly?: boolean;
      sortBy?: 'terbaru' | 'membantu';
    },
  ): Promise<Review[]> {
    return withMockNetwork(() => {
      const list = useAppStore
        .getState()
        .reviews.filter((r) => r.destinationId === destinationId)
        .filter((r) => {
          if (typeof opts?.minStar === 'number' && opts.minStar > 0) {
            if (Math.round(r.overallRating) !== opts.minStar) return false;
          }
          if (opts?.extortionOnly && r.isFeeAccurate) return false;
          if (opts?.withPhotoOnly && (!r.photos || r.photos.length === 0)) return false;
          return true;
        });

      return [...list].sort((a, b) => {
        if (opts?.sortBy === 'membantu') {
          return (b.helpfulCount ?? 0) - (a.helpfulCount ?? 0);
        }
        return b.createdAt.localeCompare(a.createdAt);
      });
    });
  },

  async listMine(userId: string): Promise<Review[]> {
    return withMockNetwork(() =>
      useAppStore
        .getState()
        .reviews.filter((r) => r.userId === userId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    );
  },

  async create(payload: {
    bookingId: string;
    userId: string;
    userName: string;
    ratingService: number;
    ratingAccess: number;
    ratingCleanliness: number;
    comment: string;
    photos?: string[];
    isFeeAccurate: boolean;
    nominalTambahan?: number;
    lokasiKejadian?: ExtortionLocation;
    extortionDesc?: string;
    extortionPhotos?: string[];
  }): Promise<{ review: Review; report?: ExtortionReportRecord }> {
    return withMockNetwork(() => {
      const state = useAppStore.getState();
      const booking = state.bookings.find(
        (b) => b.id === payload.bookingId && b.userId === payload.userId,
      );
      const check = canReviewBooking(booking, state.reviews);
      if (!check.allowed || !booking) {
        throw new ServiceError(check.reason ?? 'Tidak dapat membuat ulasan.', 'REVIEW_NOT_ALLOWED');
      }

      const nowIso = new Date().toISOString();
      const overallRating =
        Math.round(
          ((payload.ratingService + payload.ratingAccess + payload.ratingCleanliness) / 3) * 10,
        ) / 10;

      let createdReport: ExtortionReportRecord | undefined;
      if (!payload.isFeeAccurate) {
        const loc = payload.lokasiKejadian ?? 'lainnya';
        const reportId = `rep-${Date.now()}`;
        createdReport = {
          id: reportId,
          bookingId: booking.id,
          destinationId: booking.destinationId,
          userId: payload.userId,
          userName: payload.userName,
          nominalTambahan: payload.nominalTambahan ?? 0,
          lokasiKejadian: loc,
          deskripsi: payload.extortionDesc?.trim() || payload.comment.trim(),
          photos: payload.extortionPhotos ?? [],
          status: 'diterima',
          riwayatStatus: [
            {
              status: 'diterima',
              timestamp: nowIso,
              note: 'Laporan pungli diterima otomatis bersama ulasan kunjungan.',
            },
          ],
          createdAt: nowIso,
          updatedAt: nowIso,
        };
        state.setExtortionReports([createdReport, ...state.extortionReports]);
      }

      const newReview: Review = {
        id: `rev-${Date.now()}`,
        bookingId: booking.id,
        destinationId: booking.destinationId,
        userId: payload.userId,
        userName: payload.userName,
        guideId: booking.guideId,
        ratingService: payload.ratingService,
        ratingAccess: payload.ratingAccess,
        ratingCleanliness: payload.ratingCleanliness,
        overallRating,
        comment: payload.comment.trim(),
        photos: payload.photos ?? [],
        isFeeAccurate: payload.isFeeAccurate,
        extortionReport: payload.isFeeAccurate
          ? undefined
          : {
              amount: payload.nominalTambahan ?? 0,
              locationNote: getLocationLabel(payload.lokasiKejadian ?? 'lainnya'),
              lokasiKejadian: payload.lokasiKejadian ?? 'lainnya',
              photoUrl: payload.extortionPhotos?.[0],
              photos: payload.extortionPhotos ?? [],
              moderationStatus: 'baru',
            },
        visitDate: booking.visitDate,
        helpfulCount: 0,
        helpfulUserIds: [],
        createdAt: nowIso,
      };

      state.setReviews([newReview, ...state.reviews]);
      syncDestinationTrustMetrics(booking.destinationId);

      if (createdReport) {
        state.addNotification({
          id: `notif-rep-${Date.now()}`,
          userId: 'usr-admin-1',
          title: 'Laporan Pungli Terverifikasi Baru',
          body: `${payload.userName} melaporkan pungutan Rp${createdReport.nominalTambahan.toLocaleString('id-ID')} di ${getLocationLabel(createdReport.lokasiKejadian)}.`,
          category: 'laporan',
          read: false,
          linkTo: '/admin/moderasi',
          createdAt: nowIso,
        });
      }

      return { review: newReview, report: createdReport };
    });
  },

  async update(
    reviewId: string,
    userId: string,
    patch: {
      ratingService: number;
      ratingAccess: number;
      ratingCleanliness: number;
      comment: string;
      photos?: string[];
    },
  ): Promise<Review> {
    return withMockNetwork(() => {
      const state = useAppStore.getState();
      const target = state.reviews.find((r) => r.id === reviewId && r.userId === userId);
      if (!target) {
        throw new ServiceError('Ulasan tidak ditemukan.', 'REVIEW_NOT_FOUND');
      }
      if (!canEditReview(target)) {
        throw new ServiceError(
          'Batas waktu edit ulasan (7 hari setelah terbit) sudah berakhir.',
          'REVIEW_EDIT_EXPIRED',
        );
      }

      const overallRating =
        Math.round(
          ((patch.ratingService + patch.ratingAccess + patch.ratingCleanliness) / 3) * 10,
        ) / 10;

      const updated: Review = {
        ...target,
        ratingService: patch.ratingService,
        ratingAccess: patch.ratingAccess,
        ratingCleanliness: patch.ratingCleanliness,
        overallRating,
        comment: patch.comment.trim(),
        photos: patch.photos ?? target.photos,
        updatedAt: new Date().toISOString(),
      };

      state.setReviews(state.reviews.map((r) => (r.id === reviewId ? updated : r)));
      syncDestinationTrustMetrics(target.destinationId);
      return updated;
    });
  },

  async remove(reviewId: string, userId: string): Promise<void> {
    return withMockNetwork(() => {
      const state = useAppStore.getState();
      const target = state.reviews.find((r) => r.id === reviewId && r.userId === userId);
      if (!target) {
        throw new ServiceError('Ulasan tidak ditemukan.', 'REVIEW_NOT_FOUND');
      }
      state.setReviews(state.reviews.filter((r) => r.id !== reviewId));
      syncDestinationTrustMetrics(target.destinationId);
    });
  },

  async toggleHelpful(reviewId: string, userId: string): Promise<Review> {
    return withMockNetwork(
      () => {
        const state = useAppStore.getState();
        const target = state.reviews.find((r) => r.id === reviewId);
        if (!target) {
          throw new ServiceError('Ulasan tidak ditemukan.', 'REVIEW_NOT_FOUND');
        }
        const prevUsers = target.helpfulUserIds ?? [];
        const hasMarked = prevUsers.includes(userId);
        const nextUsers = hasMarked
          ? prevUsers.filter((id) => id !== userId)
          : [...prevUsers, userId];

        const updated: Review = {
          ...target,
          helpfulUserIds: nextUsers,
          helpfulCount: nextUsers.length,
        };
        state.setReviews(state.reviews.map((r) => (r.id === reviewId ? updated : r)));
        return updated;
      },
      { minMs: 120, maxMs: 220 },
    );
  },
};

export const reports = {
  async create(payload: {
    destinationId: string;
    bookingId?: string;
    userId: string;
    userName: string;
    nominalTambahan: number;
    lokasiKejadian: ExtortionLocation;
    deskripsi: string;
    photos?: string[];
  }): Promise<ExtortionReportRecord> {
    return withMockNetwork(() => {
      const state = useAppStore.getState();
      const nowIso = new Date().toISOString();
      const newReport: ExtortionReportRecord = {
        id: `rep-${Date.now()}`,
        bookingId: payload.bookingId,
        destinationId: payload.destinationId,
        userId: payload.userId,
        userName: payload.userName,
        nominalTambahan: payload.nominalTambahan,
        lokasiKejadian: payload.lokasiKejadian,
        deskripsi: payload.deskripsi.trim(),
        photos: payload.photos ?? [],
        status: 'diterima',
        riwayatStatus: [
          {
            status: 'diterima',
            timestamp: nowIso,
            note: 'Laporan diterima oleh tim verifikasi WisataKita.',
          },
        ],
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      state.setExtortionReports([newReport, ...state.extortionReports]);
      syncDestinationTrustMetrics(payload.destinationId);

      state.addNotification({
        id: `notif-rep-${Date.now()}`,
        userId: payload.userId,
        title: `Laporan ${newReport.id} Diterima`,
        body: 'Terima kasih telah membantu transparansi wisata. Pantau progres laporan Anda di halaman Ulasan & Laporan.',
        category: 'laporan',
        read: false,
        linkTo: '/profil/ulasan',
        createdAt: nowIso,
      });

      return newReport;
    });
  },

  async listMine(userId: string): Promise<ExtortionReportRecord[]> {
    return withMockNetwork(() =>
      useAppStore
        .getState()
        .extortionReports.filter((r) => r.userId === userId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    );
  },

  async getById(id: string): Promise<ExtortionReportRecord> {
    return withMockNetwork(() => {
      const found = useAppStore.getState().extortionReports.find((r) => r.id === id);
      if (!found) {
        throw new ServiceError('Laporan tidak ditemukan.', 'REPORT_NOT_FOUND');
      }
      return found;
    });
  },

  async updateStatus(
    reportId: string,
    nextStatus: ExtortionReportStatus,
    adminNote?: string,
  ): Promise<ExtortionReportRecord> {
    return withMockNetwork(() => {
      const state = useAppStore.getState();
      const target = state.extortionReports.find((r) => r.id === reportId);
      if (!target) {
        throw new ServiceError('Laporan tidak ditemukan.', 'REPORT_NOT_FOUND');
      }

      const nowIso = new Date().toISOString();
      const updated: ExtortionReportRecord = {
        ...target,
        status: nextStatus,
        catatanAdmin: adminNote?.trim() || target.catatanAdmin,
        riwayatStatus: [
          ...target.riwayatStatus,
          {
            status: nextStatus,
            timestamp: nowIso,
            note: adminNote?.trim() || `Status diperbarui menjadi ${nextStatus}`,
          },
        ],
        updatedAt: nowIso,
      };

      state.setExtortionReports(
        state.extortionReports.map((r) => (r.id === reportId ? updated : r)),
      );
      syncDestinationTrustMetrics(target.destinationId);

      const userTarget = state.users.find((u) => u.id === target.userId);
      const allowNotify = userTarget?.notificationPrefs.community ?? true;
      if (allowNotify) {
        state.addNotification({
          id: `notif-repupd-${Date.now()}`,
          userId: target.userId,
          title: `Pembaruan Laporan #${target.id}`,
          body:
            adminNote?.trim() ||
            `Status laporan Anda berubah menjadi ${nextStatus.replace(/_/g, ' ')}.`,
          category: 'laporan',
          read: false,
          linkTo: '/profil/ulasan',
          createdAt: nowIso,
        });
      }

      return updated;
    });
  },
};

export const community = {
  async listPosts(opts?: {
    kind?: 'kondisi_rute' | 'ulasan' | 'cerita';
    page?: number;
    pageSize?: number;
  }): Promise<{ items: CommunityPost[]; total: number; hasMore: boolean }> {
    return withMockNetwork(() => {
      const all = useAppStore
        .getState()
        .communityPosts.filter((p) => p.type === 'ulasan_rute')
        .filter((p) => !opts?.kind || p.postKind === opts.kind)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

      const pageSize = opts?.pageSize ?? 4;
      const page = Math.max(1, opts?.page ?? 1);
      const end = page * pageSize;

      return {
        items: all.slice(0, end),
        total: all.length,
        hasMore: end < all.length,
      };
    });
  },

  async createPost(payload: {
    userId: string;
    authorName: string;
    authorRoleLabel: string;
    destinationId: string;
    postKind: 'kondisi_rute' | 'ulasan' | 'cerita';
    title: string;
    body: string;
    imageUrl?: string;
    roadStatus?: RoadStatusTag;
  }): Promise<CommunityPost> {
    return withMockNetwork(() => {
      const state = useAppStore.getState();
      const lastPostedAt = state.lastCommunityPostAtByUser[payload.userId] ?? 0;
      const nowMs = Date.now();
      if (nowMs - lastPostedAt < POST_COOLDOWN_MS) {
        const waitSecs = Math.ceil((POST_COOLDOWN_MS - (nowMs - lastPostedAt)) / 1000);
        throw new ServiceError(
          `Mohon tunggu ${waitSecs} detik sebelum membuat postingan baru.`,
          'RATE_LIMITED',
        );
      }

      const blocked =
        containsBlockedWords(payload.title) ?? containsBlockedWords(payload.body);
      if (blocked) {
        throw new ServiceError(
          'Postingan mengandung kata yang tidak pantas. Mohon perbaiki bahasa Anda.',
          'MODERATION_BLOCKED',
        );
      }

      const trimmedBody = payload.body.trim();
      const newPost: CommunityPost = {
        id: `post-${nowMs}`,
        type: 'ulasan_rute',
        postKind: payload.postKind,
        authorId: payload.userId,
        authorName: payload.authorName,
        authorRoleLabel: payload.authorRoleLabel,
        destinationId: payload.destinationId,
        title: payload.title.trim(),
        excerpt: trimmedBody.slice(0, 120),
        body: trimmedBody,
        imageUrl: payload.imageUrl,
        roadStatus: payload.roadStatus,
        likesCount: 0,
        likedByUserIds: [],
        savedByUserIds: [],
        comments: [],
        createdAt: new Date(nowMs).toISOString(),
      };

      state.setCommunityPosts([newPost, ...state.communityPosts]);
      state.recordCommunityPostAt(payload.userId, nowMs);
      return newPost;
    });
  },

  async toggleLike(postId: string, userId: string): Promise<CommunityPost> {
    return withMockNetwork(
      () => {
        const state = useAppStore.getState();
        const target = state.communityPosts.find((p) => p.id === postId);
        if (!target) throw new ServiceError('Postingan tidak ditemukan.', 'POST_NOT_FOUND');

        const liked = target.likedByUserIds.includes(userId);
        const nextUsers = liked
          ? target.likedByUserIds.filter((id) => id !== userId)
          : [...target.likedByUserIds, userId];

        const updated: CommunityPost = {
          ...target,
          likedByUserIds: nextUsers,
          likesCount: nextUsers.length,
        };
        state.setCommunityPosts(
          state.communityPosts.map((p) => (p.id === postId ? updated : p)),
        );
        return updated;
      },
      { minMs: 100, maxMs: 200 },
    );
  },

  async toggleSave(postId: string, userId: string): Promise<CommunityPost> {
    return withMockNetwork(
      () => {
        const state = useAppStore.getState();
        const target = state.communityPosts.find((p) => p.id === postId);
        if (!target) throw new ServiceError('Postingan tidak ditemukan.', 'POST_NOT_FOUND');

        const saved = target.savedByUserIds.includes(userId);
        const nextUsers = saved
          ? target.savedByUserIds.filter((id) => id !== userId)
          : [...target.savedByUserIds, userId];

        const updated: CommunityPost = { ...target, savedByUserIds: nextUsers };
        state.setCommunityPosts(
          state.communityPosts.map((p) => (p.id === postId ? updated : p)),
        );
        return updated;
      },
      { minMs: 100, maxMs: 200 },
    );
  },

  async addComment(postId: string, authorName: string, body: string): Promise<CommunityPost> {
    return withMockNetwork(() => {
      const blocked = containsBlockedWords(body);
      if (blocked) {
        throw new ServiceError('Komentar mengandung kata yang tidak diizinkan.', 'MODERATION_BLOCKED');
      }
      const state = useAppStore.getState();
      const target = state.communityPosts.find((p) => p.id === postId);
      if (!target) throw new ServiceError('Postingan tidak ditemukan.', 'POST_NOT_FOUND');

      const updated: CommunityPost = {
        ...target,
        comments: [
          ...target.comments,
          {
            id: `cmt-${Date.now()}`,
            authorName,
            body: body.trim(),
            createdAt: new Date().toISOString(),
          },
        ],
      };
      state.setCommunityPosts(
        state.communityPosts.map((p) => (p.id === postId ? updated : p)),
      );
      return updated;
    });
  },

  async reportPost(postId: string, userId: string): Promise<void> {
    return withMockNetwork(() => {
      const state = useAppStore.getState();
      state.setCommunityPosts(
        state.communityPosts.map((p) =>
          p.id === postId
            ? {
                ...p,
                reportedByUserIds: [...(p.reportedByUserIds ?? []), userId],
              }
            : p,
        ),
      );
    });
  },
};

export const articles = {
  async list(): Promise<TriviaArticle[]> {
    return withMockNetwork(() =>
      [...useAppStore.getState().triviaArticles].sort((a, b) =>
        b.createdAt.localeCompare(a.createdAt),
      ),
    );
  },

  async getById(id: string): Promise<TriviaArticle> {
    return withMockNetwork(() => {
      const found = useAppStore.getState().triviaArticles.find((a) => a.id === id);
      if (!found) {
        throw new ServiceError('Artikel trivia tidak ditemukan.', 'ARTICLE_NOT_FOUND');
      }
      return found;
    });
  },
};

export const subscription = {
  async get(userId: string): Promise<SubscriptionRecord> {
    return withMockNetwork(() => {
      const state = useAppStore.getState();
      return (
        state.subscriptionsByUserId[userId] ?? {
          userId,
          status: 'gratis',
          planName: 'WisataKita Premium',
          pricePerMonth: 25000,
          invoices: [],
        }
      );
    });
  },

  async subscribe(userId: string, method: PaymentMethod): Promise<SubscriptionRecord> {
    return withMockNetwork(() => {
      const state = useAppStore.getState();
      const current = state.subscriptionsByUserId[userId] ?? {
        userId,
        status: 'gratis',
        planName: 'WisataKita Premium',
        pricePerMonth: 25000,
        invoices: [],
      };
      const updated = subscribeUserCycle(current, method);
      state.setSubscriptionForUser(userId, updated);
      state.setUsers(
        state.users.map((u) =>
          u.id === userId ? { ...u, isPremium: true, premiumUntil: updated.endDate } : u,
        ),
      );
      useAuthStore.getState().updateCurrentUser({
        isPremium: true,
        premiumUntil: updated.endDate,
      });
      state.addNotification({
        id: `notif-prem-${Date.now()}`,
        userId,
        title: 'WisataKita Premium Aktif',
        body: 'Peta offline detail, prioritas pemandu, dan artikel eksklusif kini terbuka penuh.',
        category: 'pembayaran',
        read: false,
        linkTo: '/premium',
        createdAt: new Date().toISOString(),
      });
      return updated;
    });
  },

  async cancel(userId: string): Promise<SubscriptionRecord> {
    return withMockNetwork(() => {
      const state = useAppStore.getState();
      const current = state.subscriptionsByUserId[userId];
      if (!current) {
        throw new ServiceError('Langganan tidak ditemukan.', 'SUBSCRIPTION_NOT_FOUND');
      }
      const updated = cancelSubscriptionCycle(current);
      state.setSubscriptionForUser(userId, updated);
      return updated;
    });
  },

  async resume(userId: string): Promise<SubscriptionRecord> {
    return withMockNetwork(() => {
      const state = useAppStore.getState();
      const current = state.subscriptionsByUserId[userId];
      if (!current) {
        throw new ServiceError('Langganan tidak ditemukan.', 'SUBSCRIPTION_NOT_FOUND');
      }
      const updated = resumeSubscriptionCycle(current);
      state.setSubscriptionForUser(userId, updated);
      state.setUsers(
        state.users.map((u) =>
          u.id === userId ? { ...u, isPremium: true, premiumUntil: updated.endDate } : u,
        ),
      );
      useAuthStore.getState().updateCurrentUser({
        isPremium: true,
        premiumUntil: updated.endDate,
      });
      return updated;
    });
  },
};

export const profile = {
  async update(
    userId: string,
    patch: {
      name?: string;
      phone?: string;
      city?: string;
      avatarUrl?: string;
      preferences?: UserPreferences;
      guideLanguagePrefs?: string[];
      notificationPrefs?: User['notificationPrefs'];
    },
  ): Promise<User> {
    return withMockNetwork(() => {
      const state = useAppStore.getState();
      const authState = useAuthStore.getState();
      const target =
        state.users.find((u) => u.id === userId) ?? authState.currentUser;
      if (!target) {
        throw new ServiceError('Pengguna tidak ditemukan.', 'USER_NOT_FOUND');
      }

      const updated: User = {
        ...target,
        ...patch,
      };
      state.setUsers(state.users.map((u) => (u.id === userId ? updated : u)));
      if (authState.currentUser?.id === userId) {
        authState.updateCurrentUser(patch);
      }
      return updated;
    });
  },
};

export const offline = {
  async list(): Promise<Array<{ destinationId: string; hasMapTiles: boolean; estimatedSizeLabel: string }>> {
    return withMockNetwork(() => {
      const state = useAppStore.getState();
      return state.offlineDestinationIds.map((destId) => {
        const hasTiles = state.offlineMapTileDestinationIds.includes(destId);
        return {
          destinationId: destId,
          hasMapTiles: hasTiles,
          estimatedSizeLabel: hasTiles ? '14,2 MB' : '420 KB',
        };
      });
    });
  },

  async remove(destinationId: string): Promise<void> {
    return withMockNetwork(() => {
      const state = useAppStore.getState();
      if (state.offlineDestinationIds.includes(destinationId)) {
        state.toggleOfflineDestination(destinationId);
      }
    });
  },

  async refreshPackage(destinationId: string): Promise<void> {
    return withMockNetwork(() => {
      useAppStore.getState().markOfflineDestination(destinationId, true);
    });
  },
};

/**
 * Helper to respect notification preferences before issuing real-time destination or weather notifications.
 */
export function notifyUserIfAllowed(
  user: User,
  payload: {
    title: string;
    body: string;
    category: 'status_destinasi' | 'cuaca' | 'promo';
    linkTo?: string;
  },
): boolean {
  if (payload.category === 'status_destinasi' && !user.notificationPrefs.destinationStatus) {
    return false;
  }
  if (payload.category === 'cuaca') {
    if (!user.isPremium || !(user.notificationPrefs.weatherAndRoute ?? true)) {
      return false;
    }
  }
  if (payload.category === 'promo' && !user.notificationPrefs.promo) {
    return false;
  }

  useAppStore.getState().addNotification({
    id: `notif-pref-${Date.now()}`,
    userId: user.id,
    title: payload.title,
    body: payload.body,
    category: payload.category === 'promo' ? 'sistem' : payload.category,
    read: false,
    linkTo: payload.linkTo,
    createdAt: new Date().toISOString(),
  });
  return true;
}
