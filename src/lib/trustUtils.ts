import type {
  Booking,
  ExtortionReportRecord,
  PaymentMethod,
  Review,
  SubscriptionRecord,
} from '@/types';

const ONE_DAY_MS = 24 * 60 * 60 * 1000;
const SEVEN_DAYS_MS = 7 * ONE_DAY_MS;
const THIRTY_DAYS_MS = 30 * ONE_DAY_MS;
export const PREMIUM_MONTHLY_PRICE = 25000;

export const BLOCKED_MODERATION_WORDS = [
  'anjing',
  'bangsat',
  'bajingan',
  'kontol',
  'memek',
  'goblok',
  'tolol',
  'penipu',
  'slot gacor',
  'judi online',
];

export interface HtmAccuracySummary {
  totalReviews: number;
  accurateCount: number;
  accuratePercentage: number;
}

/**
 * Menghitung persentase kesesuaian HTM resmi dari ulasan nyata destinasi.
 */
export function computeHtmAccuracyStats(
  reviews: Review[],
  destinationId: string,
  fallbackPercentage = 100,
): HtmAccuracySummary {
  const destReviews = reviews.filter((r) => r.destinationId === destinationId);
  if (destReviews.length === 0) {
    return {
      totalReviews: 0,
      accurateCount: 0,
      accuratePercentage: fallbackPercentage,
    };
  }
  const accurateCount = destReviews.filter((r) => r.isFeeAccurate).length;
  const accuratePercentage = Math.round((accurateCount / destReviews.length) * 100);
  return {
    totalReviews: destReviews.length,
    accurateCount,
    accuratePercentage,
  };
}

export interface BebasPungliEvaluation {
  hasBebasPungliBadge: boolean;
  validReportsLast30Days: number;
  threshold: number;
}

/**
 * Badge "Bebas Pungli" dicabut otomatis bila laporan pungli valid (status !== 'ditolak')
 * dalam 30 hari terakhir melebihi ambang (default 3), dan dipulihkan bila <= ambang.
 */
export function evaluateBebasPungliBadge(
  reports: ExtortionReportRecord[],
  destinationId: string,
  threshold = 3,
  now: Date = new Date(),
): BebasPungliEvaluation {
  const cutoffMs = now.getTime() - THIRTY_DAYS_MS;
  const validReportsLast30Days = reports.filter((rep) => {
    if (rep.destinationId !== destinationId) return false;
    if (rep.status === 'ditolak') return false;
    const createdMs = new Date(rep.createdAt).getTime();
    return Number.isFinite(createdMs) && createdMs >= cutoffMs && createdMs <= now.getTime();
  }).length;

  return {
    hasBebasPungliBadge: validReportsLast30Days <= threshold,
    validReportsLast30Days,
    threshold,
  };
}

export function canReviewBooking(
  booking: Booking | undefined | null,
  existingReviews: Review[],
): { allowed: boolean; reason?: string } {
  if (!booking) {
    return { allowed: false, reason: 'Booking tidak ditemukan.' };
  }
  if (booking.status !== 'digunakan') {
    return {
      allowed: false,
      reason: 'Ulasan hanya dapat ditulis setelah tiket berstatus sudah digunakan.',
    };
  }
  if (existingReviews.some((r) => r.bookingId === booking.id)) {
    return { allowed: false, reason: 'Satu ulasan per booking sudah pernah dikirim.' };
  }
  return { allowed: true };
}

export function canEditReview(review: Pick<Review, 'createdAt'>, now: Date = new Date()): boolean {
  const createdMs = new Date(review.createdAt).getTime();
  if (Number.isNaN(createdMs)) return false;
  const elapsed = now.getTime() - createdMs;
  return elapsed >= 0 && elapsed <= SEVEN_DAYS_MS;
}

export function containsBlockedWords(text: string): string | null {
  const normalized = text.toLowerCase();
  for (const word of BLOCKED_MODERATION_WORDS) {
    if (normalized.includes(word)) {
      return word;
    }
  }
  return null;
}

export function isSubscriptionActiveNow(
  sub: SubscriptionRecord | null | undefined,
  now: Date = new Date(),
): boolean {
  if (!sub) return false;
  if (sub.status === 'gratis') return false;
  if (!sub.endDate) return sub.status === 'aktif';
  return new Date(sub.endDate).getTime() > now.getTime();
}

export function subscribeUserCycle(
  current: SubscriptionRecord,
  method: PaymentMethod,
  now: Date = new Date(),
): SubscriptionRecord {
  const startIso = now.toISOString();
  const endDate = new Date(now.getTime() + 30 * ONE_DAY_MS).toISOString();
  const invoiceId = `inv-${now.getTime()}`;

  return {
    ...current,
    status: 'aktif',
    startDate: current.startDate ?? startIso,
    endDate,
    invoices: [
      {
        id: invoiceId,
        date: startIso,
        amount: current.pricePerMonth,
        method,
        status: 'lunas',
        periodLabel: '30 Hari WisataKita Premium',
      },
      ...current.invoices,
    ],
  };
}

export function cancelSubscriptionCycle(
  current: SubscriptionRecord,
  now: Date = new Date(),
): SubscriptionRecord {
  if (current.status !== 'aktif') return current;
  return {
    ...current,
    status: 'dibatalkan_berlaku_sampai',
    endDate: current.endDate ?? new Date(now.getTime() + 30 * ONE_DAY_MS).toISOString(),
  };
}

export function resumeSubscriptionCycle(
  current: SubscriptionRecord,
  now: Date = new Date(),
): SubscriptionRecord {
  if (current.status === 'aktif') return current;
  const hasFutureEnd = current.endDate && new Date(current.endDate).getTime() > now.getTime();
  return {
    ...current,
    status: 'aktif',
    startDate: current.startDate ?? now.toISOString(),
    endDate: hasFutureEnd ? current.endDate : new Date(now.getTime() + 30 * ONE_DAY_MS).toISOString(),
  };
}

export interface ProfileStatsSummary {
  completedTrips: number;
  savedCount: number;
  reviewAndReportCount: number;
}

export function computeProfileStats(
  userId: string,
  bookings: Booking[],
  savedDestinationIds: string[],
  reviews: Review[],
  reports: ExtortionReportRecord[],
): ProfileStatsSummary {
  const completedTrips = bookings.filter(
    (b) => b.userId === userId && b.status === 'digunakan',
  ).length;
  const userReviews = reviews.filter((r) => r.userId === userId).length;
  const standaloneReports = reports.filter(
    (rep) => rep.userId === userId && !rep.bookingId,
  ).length;

  return {
    completedTrips,
    savedCount: savedDestinationIds.length,
    reviewAndReportCount: userReviews + standaloneReports,
  };
}
