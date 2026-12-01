import type { Booking } from '@/types';

/**
 * Generates the next sequential unique booking code in format WK-xxx (e.g. WK-106).
 */
export function generateNextBookingCode(existingBookings: Pick<Booking, 'code'>[]): string {
  let maxNumber = 100;
  for (const item of existingBookings) {
    const match = /^WK-(\d+)$/i.exec(item.code.trim());
    if (match && match[1]) {
      const parsed = Number.parseInt(match[1], 10);
      if (Number.isFinite(parsed) && parsed > maxNumber) {
        maxNumber = parsed;
      }
    }
  }
  const nextNumber = maxNumber + 1;
  return `WK-${String(nextNumber).padStart(3, '0')}`;
}

