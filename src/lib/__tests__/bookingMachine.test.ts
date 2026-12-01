import { describe, expect, it } from 'vitest';
import { SEED_BOOKINGS, SEED_DESTINATIONS, SEED_GUIDES } from '@/data';
import {
  applyBookingTransition,
  calculateRefund,
  canRescheduleBooking,
  canTransitionBooking,
  isBookingExpiredByClock,
} from '../bookingMachine';
import { calculateBookingPricing, getServiceFeeForMethod } from '../pricing';
import { generateNextBookingCode } from '../bookingCode';

describe('bookingMachine state transitions', () => {
  it('allows valid transitions from menunggu_pembayaran to lunas, kedaluwarsa, dibatalkan', () => {
    expect(canTransitionBooking('menunggu_pembayaran', 'PAY')).toBe(true);
    expect(canTransitionBooking('menunggu_pembayaran', 'EXPIRE')).toBe(true);
    expect(canTransitionBooking('menunggu_pembayaran', 'CANCEL')).toBe(true);
    expect(canTransitionBooking('menunggu_pembayaran', 'SCAN_USE')).toBe(false);
  });

  it('prevents any mutation once booking status is digunakan', () => {
    const used = SEED_BOOKINGS.find((b) => b.status === 'digunakan')!;
    expect(canTransitionBooking('digunakan', 'CANCEL')).toBe(false);
    expect(canTransitionBooking('digunakan', 'RESCHEDULE')).toBe(false);
    expect(() => applyBookingTransition(used, 'CANCEL')).toThrow();
  });

  it('allows free reschedule only once when lunas', () => {
    const paid = { ...SEED_BOOKINGS[0]!, status: 'lunas' as const, rescheduleCount: 0 };
    expect(canRescheduleBooking(paid)).toBe(true);
    const rescheduled = applyBookingTransition(paid, 'RESCHEDULE', new Date(), {
      newVisitDate: '2026-12-10',
    });
    expect(rescheduled.visitDate).toBe('2026-12-10');
    expect(rescheduled.rescheduleCount).toBe(1);
    expect(canRescheduleBooking(rescheduled)).toBe(false);
  });
});

describe('isBookingExpiredByClock', () => {
  it('detects 15-minute expiry purely from timestamps even when app was closed', () => {
    const pending = {
      ...SEED_BOOKINGS[0]!,
      status: 'menunggu_pembayaran' as const,
      expiresAt: '2026-11-28T10:15:00+07:00',
    };
    const beforeExpiry = new Date('2026-11-28T10:10:00+07:00');
    const afterExpiry = new Date('2026-11-28T10:16:00+07:00');

    expect(isBookingExpiredByClock(pending, beforeExpiry)).toBe(false);
    expect(isBookingExpiredByClock(pending, afterExpiry)).toBe(true);
  });
});

describe('calculateRefund', () => {
  it('gives 100% full refund when cancelled > 24 hours before visit', () => {
    const booking = {
      ...SEED_BOOKINGS[0]!,
      status: 'lunas' as const,
      visitDate: '2026-12-10',
      totalAmount: 180000,
    };
    const twoDaysBefore = new Date('2026-12-07T10:00:00+07:00');
    const refund = calculateRefund(booking, twoDaysBefore);
    expect(refund.eligibleForFullRefund).toBe(true);
    expect(refund.refundPercentage).toBe(100);
    expect(refund.refundAmount).toBe(180000);
  });

  it('gives Rp0 refund when cancelled <= 24 hours before visit', () => {
    const booking = {
      ...SEED_BOOKINGS[0]!,
      status: 'lunas' as const,
      visitDate: '2026-12-10',
      totalAmount: 180000,
    };
    const sixHoursBefore = new Date('2026-12-10T00:00:00+07:00');
    const refund = calculateRefund(booking, sixHoursBefore);
    expect(refund.eligibleForFullRefund).toBe(false);
    expect(refund.refundPercentage).toBe(0);
    expect(refund.refundAmount).toBe(0);
  });
});

describe('calculateBookingPricing', () => {
  it('computes integer Rupiah pricing with Rp0 QRIS fee and internal 10% guide commission', () => {
    const dest = SEED_DESTINATIONS[0]!; // weekday 15000, weekend 20000, motor 5000
    const guide = SEED_GUIDES[0]!; // 150000
    const pricing = calculateBookingPricing({
      destination: dest,
      visitDate: '2026-12-02', // Wednesday -> weekday
      visitorCount: 2,
      parkingOption: 'motor',
      guide,
      paymentMethod: 'qris',
    });

    expect(pricing.ticketSubtotal).toBe(30000);
    expect(pricing.parkingFee).toBe(5000);
    expect(pricing.guideFee).toBe(150000);
    expect(pricing.serviceFee).toBe(0);
    expect(pricing.totalAmount).toBe(185000);
    expect(pricing.guideInternalCommission).toBe(15000);
    expect(pricing.qrisPlatformCost).toBe(Math.round(185000 * 0.007));
  });

  it('adds realistic admin fees for ewallet and va_bank', () => {
    expect(getServiceFeeForMethod('qris')).toBe(0);
    expect(getServiceFeeForMethod('ewallet')).toBe(2500);
    expect(getServiceFeeForMethod('va_bank')).toBe(4000);
  });

  it('generates sequential unique WK-xxx booking codes above seed max', () => {
    const nextCode = generateNextBookingCode(SEED_BOOKINGS);
    expect(nextCode).toBe('WK-109');
    const secondCode = generateNextBookingCode([...SEED_BOOKINGS, { code: nextCode }]);
    expect(secondCode).toBe('WK-110');
  });
});
