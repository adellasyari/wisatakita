import { describe, expect, it } from 'vitest';
import type { ExtortionReportRecord, Review, SubscriptionRecord } from '@/types';
import {
  cancelSubscriptionCycle,
  canEditReview,
  canReviewBooking,
  computeHtmAccuracyStats,
  containsBlockedWords,
  evaluateBebasPungliBadge,
  isSubscriptionActiveNow,
  resumeSubscriptionCycle,
  subscribeUserCycle,
} from '../trustUtils';

function makeReport(overrides: Partial<ExtortionReportRecord>): ExtortionReportRecord {
  return {
    id: `rep-${Math.random().toString(36).slice(2)}`,
    destinationId: 'dest-7',
    userId: 'usr-wisatawan-1',
    userName: 'Raka Pratama',
    nominalTambahan: 10000,
    lokasiKejadian: 'parkir_liar',
    deskripsi: 'Pungutan parkir liar tanpa karcis resmi',
    photos: [],
    status: 'diterima',
    riwayatStatus: [{ status: 'diterima', timestamp: '2026-11-28T10:00:00+07:00' }],
    createdAt: '2026-11-28T10:00:00+07:00',
    updatedAt: '2026-11-28T10:00:00+07:00',
    ...overrides,
  };
}

function makeReview(overrides: Partial<Review>): Review {
  return {
    id: `rev-${Math.random().toString(36).slice(2)}`,
    bookingId: 'bkg-1',
    destinationId: 'dest-1',
    userId: 'usr-wisatawan-1',
    userName: 'Raka Pratama',
    ratingService: 5,
    ratingAccess: 4,
    ratingCleanliness: 5,
    overallRating: 4.7,
    comment: 'Tiket sesuai tarif resmi dan jalur cukup bersih.',
    isFeeAccurate: true,
    createdAt: '2026-11-28T10:00:00+07:00',
    ...overrides,
  };
}

describe('trustUtils — Bebas Pungli badge & HTM transparency rules', () => {
  it('revokes Bebas Pungli badge when valid reports in 30 days exceed threshold, and restores when <= threshold', () => {
    const now = new Date('2026-12-01T12:00:00+07:00');
    const reports: ExtortionReportRecord[] = [
      makeReport({ id: 'r1', createdAt: '2026-11-20T09:00:00+07:00', status: 'diterima' }),
      makeReport({ id: 'r2', createdAt: '2026-11-24T09:00:00+07:00', status: 'ditinjau' }),
      makeReport({ id: 'r3', createdAt: '2026-11-29T09:00:00+07:00', status: 'diteruskan_ke_pokdarwis' }),
      // Older than 30 days -> ignored
      makeReport({ id: 'r-old', createdAt: '2026-10-15T09:00:00+07:00', status: 'selesai' }),
      // Rejected report -> ignored
      makeReport({ id: 'r-rej', createdAt: '2026-11-30T09:00:00+07:00', status: 'ditolak' }),
    ];

    // 3 valid reports in 30 days <= threshold 3 -> badge still active
    const atThreshold = evaluateBebasPungliBadge(reports, 'dest-7', 3, now);
    expect(atThreshold.validReportsLast30Days).toBe(3);
    expect(atThreshold.hasBebasPungliBadge).toBe(true);

    // Adding a 4th valid recent report revokes badge automatically
    const aboveThreshold = evaluateBebasPungliBadge(
      [...reports, makeReport({ id: 'r4', createdAt: '2026-12-01T08:00:00+07:00', status: 'diterima' })],
      'dest-7',
      3,
      now,
    );
    expect(aboveThreshold.validReportsLast30Days).toBe(4);
    expect(aboveThreshold.hasBebasPungliBadge).toBe(false);

    // Marking one report as rejected drops valid count back to 3 and restores badge
    const restored = evaluateBebasPungliBadge(
      reports.slice(0, 2).concat([makeReport({ id: 'r4', createdAt: '2026-12-01T08:00:00+07:00', status: 'selesai' })]),
      'dest-7',
      3,
      now,
    );
    expect(restored.hasBebasPungliBadge).toBe(true);
  });

  it('computes real HTM accuracy percentage from destination reviews', () => {
    const reviews: Review[] = [
      makeReview({ id: 'a', destinationId: 'dest-1', isFeeAccurate: true }),
      makeReview({ id: 'b', destinationId: 'dest-1', isFeeAccurate: true }),
      makeReview({ id: 'c', destinationId: 'dest-1', isFeeAccurate: true }),
      makeReview({ id: 'd', destinationId: 'dest-1', isFeeAccurate: false }),
      makeReview({ id: 'other', destinationId: 'dest-2', isFeeAccurate: false }),
    ];

    const summary = computeHtmAccuracyStats(reviews, 'dest-1');
    expect(summary.totalReviews).toBe(4);
    expect(summary.accurateCount).toBe(3);
    expect(summary.accuratePercentage).toBe(75);
  });
});

describe('trustUtils — Review eligibility & 7-day edit rule', () => {
  it('only allows reviewing a booking once and only when status is digunakan', () => {
    const usedBooking = {
      id: 'bkg-1',
      code: 'WK-101',
      userId: 'u1',
      visitorName: 'Raka',
      destinationId: 'dest-1',
      pokdarwisId: 'pok-1',
      visitDate: '2026-11-28',
      visitorCount: 2,
      ticketSubtotal: 30000,
      guideFee: 0,
      platformFee: 0,
      serviceFee: 0,
      totalAmount: 30000,
      paymentMethod: 'qris' as const,
      status: 'digunakan' as const,
      expiresAt: '2026-11-27T10:15:00+07:00',
      offlineReady: true,
      createdAt: '2026-11-27T10:00:00+07:00',
    };

    expect(canReviewBooking({ ...usedBooking, status: 'lunas' }, []).allowed).toBe(false);
    expect(canReviewBooking(usedBooking, []).allowed).toBe(true);
    expect(canReviewBooking(usedBooking, [makeReview({ bookingId: 'bkg-1' })]).allowed).toBe(false);
  });

  it('allows editing a review within 7 days and blocks after 7 days', () => {
    const now = new Date('2026-12-01T12:00:00+07:00');
    expect(canEditReview({ createdAt: '2026-11-26T12:00:00+07:00' }, now)).toBe(true);
    expect(canEditReview({ createdAt: '2026-11-20T12:00:00+07:00' }, now)).toBe(false);
  });

  it('detects blocked moderation words case-insensitively', () => {
    expect(containsBlockedWords('Hati-hati ada PENIPU di dekat pos')).toBe('penipu');
    expect(containsBlockedWords('Jalur aman dan pemandangan bagus')).toBeNull();
  });
});

describe('trustUtils — Subscription lifecycle', () => {
  it('activates, cancels keeping benefits until period end, and resumes cleanly', () => {
    const baseSub: SubscriptionRecord = {
      userId: 'usr-wisatawan-1',
      status: 'gratis',
      planName: 'WisataKita Premium',
      pricePerMonth: 25000,
      invoices: [],
    };
    const start = new Date('2026-12-01T10:00:00+07:00');

    expect(isSubscriptionActiveNow(baseSub, start)).toBe(false);

    const activeSub = subscribeUserCycle(baseSub, 'qris', start);
    expect(activeSub.status).toBe('aktif');
    expect(activeSub.invoices).toHaveLength(1);
    expect(isSubscriptionActiveNow(activeSub, start)).toBe(true);

    const cancelledSub = cancelSubscriptionCycle(activeSub, start);
    expect(cancelledSub.status).toBe('dibatalkan_berlaku_sampai');
    // Still active 10 days later before endDate
    expect(isSubscriptionActiveNow(cancelledSub, new Date('2026-12-11T10:00:00+07:00'))).toBe(
      true,
    );
    // Expired 35 days later past endDate
    expect(isSubscriptionActiveNow(cancelledSub, new Date('2027-01-05T10:00:00+07:00'))).toBe(
      false,
    );

    const resumed = resumeSubscriptionCycle(cancelledSub, start);
    expect(resumed.status).toBe('aktif');
  });
});

