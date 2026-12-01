import type { Booking, BookingStatus } from '@/types';

export type BookingAction = 'PAY' | 'EXPIRE' | 'CANCEL' | 'RESCHEDULE' | 'SCAN_USE';

const TRANSITION_MAP: Record<BookingStatus, Partial<Record<BookingAction, BookingStatus>>> = {
  menunggu_pembayaran: {
    PAY: 'lunas',
    EXPIRE: 'kedaluwarsa',
    CANCEL: 'dibatalkan',
  },
  lunas: {
    SCAN_USE: 'digunakan',
    CANCEL: 'dibatalkan',
    RESCHEDULE: 'lunas',
  },
  digunakan: {},
  kedaluwarsa: {},
  dibatalkan: {},
};

export function canTransitionBooking(status: BookingStatus, action: BookingAction): boolean {
  return Boolean(TRANSITION_MAP[status][action]);
}

export function isBookingExpiredByClock(booking: Booking, now: Date = new Date()): boolean {
  if (booking.status !== 'menunggu_pembayaran') return false;
  const expiryMs = new Date(booking.expiresAt).getTime();
  if (Number.isNaN(expiryMs)) return false;
  return now.getTime() >= expiryMs;
}

export interface RefundEvaluation {
  eligibleForFullRefund: boolean;
  refundPercentage: 100 | 0;
  refundAmount: number;
  hoursBeforeVisit: number;
  ruleSummary: string;
}

export function calculateRefund(booking: Booking, now: Date = new Date()): RefundEvaluation {
  if (booking.status === 'menunggu_pembayaran') {
    return {
      eligibleForFullRefund: false,
      refundPercentage: 0,
      refundAmount: 0,
      hoursBeforeVisit: 0,
      ruleSummary: 'Pesanan belum dibayar sehingga dapat dibatalkan tanpa biaya.',
    };
  }

  // Visit starts at 06:00 WIB on visitDate
  const visitStart = new Date(`${booking.visitDate}T06:00:00+07:00`);
  const diffHours = (visitStart.getTime() - now.getTime()) / (1000 * 60 * 60);
  const eligible = diffHours > 24;

  return {
    eligibleForFullRefund: eligible,
    refundPercentage: eligible ? 100 : 0,
    refundAmount: eligible ? Math.round(booking.totalAmount) : 0,
    hoursBeforeVisit: Math.round(diffHours),
    ruleSummary: eligible
      ? 'Pembatalan lebih dari 24 jam sebelum kunjungan mendapat refund penuh 100% ke metode pembayaran asal.'
      : 'Pembatalan 24 jam atau kurang sebelum kunjungan tidak mendapat pengembalian dana (Rp0).',
  };
}

export function canRescheduleBooking(booking: Booking): boolean {
  return booking.status === 'lunas' && (booking.rescheduleCount ?? 0) < 1;
}

export function applyBookingTransition(
  booking: Booking,
  action: BookingAction,
  now: Date = new Date(),
  meta?: { newVisitDate?: string; cancelReason?: string; note?: string },
): Booking {
  if (booking.status === 'digunakan') {
    throw new Error('Tiket yang sudah digunakan tidak dapat diubah lagi.');
  }

  const nextStatus = TRANSITION_MAP[booking.status][action];
  if (!nextStatus) {
    throw new Error(`Aksi ${action} tidak valid untuk status ${booking.status}.`);
  }

  if (action === 'RESCHEDULE') {
    if (!canRescheduleBooking(booking)) {
      throw new Error('Kesempatan ubah jadwal gratis (1 kali) sudah digunakan.');
    }
    if (!meta?.newVisitDate) {
      throw new Error('Tanggal kunjungan baru wajib dipilih.');
    }
  }

  const nowIso = now.toISOString();
  const prevHistory = booking.statusHistory ?? [
    { status: booking.status, timestamp: booking.createdAt },
  ];

  const refundInfo = action === 'CANCEL' ? calculateRefund(booking, now) : null;

  return {
    ...booking,
    status: nextStatus,
    visitDate: action === 'RESCHEDULE' && meta?.newVisitDate ? meta.newVisitDate : booking.visitDate,
    rescheduleCount:
      action === 'RESCHEDULE' ? (booking.rescheduleCount ?? 0) + 1 : booking.rescheduleCount,
    paidAt: action === 'PAY' ? nowIso : booking.paidAt,
    usedAt: action === 'SCAN_USE' ? nowIso : booking.usedAt,
    cancelledAt: action === 'CANCEL' ? nowIso : booking.cancelledAt,
    cancelReason: action === 'CANCEL' ? meta?.cancelReason : booking.cancelReason,
    refundAmount: action === 'CANCEL' ? refundInfo?.refundAmount ?? 0 : booking.refundAmount,
    offlineReady: action === 'PAY' ? true : booking.offlineReady,
    qrSignature:
      action === 'PAY'
        ? booking.qrSignature ?? `SIG-${booking.code}-${now.getTime().toString(36).toUpperCase()}`
        : booking.qrSignature,
    statusHistory: [
      ...prevHistory,
      {
        status: nextStatus,
        timestamp: nowIso,
        note: meta?.note,
      },
    ],
  };
}

