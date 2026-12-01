import { useAppStore } from '@/store/useAppStore';
import type { Review } from '@/types';
import { ServiceError, withMockNetwork } from './mockClient';

export const reviewService = {
  async submitReview(payload: {
    bookingId: string;
    userId: string;
    userName: string;
    ratingService: number;
    ratingAccess: number;
    ratingCleanliness: number;
    comment: string;
    isFeeAccurate: boolean;
    extortionAmount?: number;
    extortionLocationNote?: string;
    extortionPhotoUrl?: string;
  }): Promise<Review> {
    return withMockNetwork(() => {
      const { bookings, destinations, reviews, setReviews, setDestinations, addNotification } =
        useAppStore.getState();

      const booking = bookings.find(
        (b) => b.id === payload.bookingId && b.userId === payload.userId,
      );
      if (!booking) {
        throw new ServiceError('Booking tidak ditemukan.', 'BOOKING_NOT_FOUND');
      }
      if (booking.status !== 'digunakan') {
        throw new ServiceError(
          'Ulasan hanya bisa dikirim setelah tiket digunakan di lokasi.',
          'BOOKING_NOT_USED',
        );
      }
      if (reviews.some((r) => r.bookingId === booking.id)) {
        throw new ServiceError('Booking ini sudah pernah diulas.', 'REVIEW_ALREADY_EXISTS');
      }

      const overallRating =
        Math.round(
          ((payload.ratingService + payload.ratingAccess + payload.ratingCleanliness) / 3) * 10,
        ) / 10;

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
        isFeeAccurate: payload.isFeeAccurate,
        extortionReport: payload.isFeeAccurate
          ? undefined
          : {
              amount: payload.extortionAmount ?? 0,
              locationNote: payload.extortionLocationNote?.trim() ?? '',
              photoUrl: payload.extortionPhotoUrl,
              moderationStatus: 'baru',
            },
        createdAt: new Date().toISOString(),
      };

      const nextReviews = [newReview, ...reviews];
      setReviews(nextReviews);

      const destReviews = nextReviews.filter((r) => r.destinationId === booking.destinationId);
      const accurateCount = destReviews.filter((r) => r.isFeeAccurate).length;
      const extortionCount = destReviews.filter((r) => !r.isFeeAccurate).length;
      const avgRating =
        Math.round(
          (destReviews.reduce((acc, r) => acc + r.overallRating, 0) / destReviews.length) * 10,
        ) / 10;
      const bebasPungliPercentage = Math.round((accurateCount / destReviews.length) * 100);

      setDestinations(
        destinations.map((d) =>
          d.id === booking.destinationId
            ? {
                ...d,
                rating: avgRating,
                reviewCount: d.reviewCount + 1,
                bebasPungliPercentage,
                extortionReportCount: extortionCount,
              }
            : d,
        ),
      );

      if (!payload.isFeeAccurate) {
        addNotification({
          id: `notif-${Date.now()}`,
          userId: 'usr-admin-1',
          title: 'Laporan Pungli Baru',
          body: `${payload.userName} melaporkan pungutan tambahan di luar HTM resmi.`,
          category: 'laporan',
          read: false,
          linkTo: '/admin/moderasi',
          createdAt: new Date().toISOString(),
        });
      }

      return newReview;
    });
  },
};
