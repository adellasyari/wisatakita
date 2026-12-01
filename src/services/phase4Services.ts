import {
  applyBookingTransition,
  canRescheduleBooking,
  canTransitionBooking,
  isBookingExpiredByClock,
} from '@/lib/bookingMachine';
import { formatDateId } from '@/lib/format';
import { calculateBookingPricing } from '@/lib/pricing';
import { useAppStore, type PaymentDemoOutcome } from '@/store/useAppStore';
import type {
  Booking,
  Guide,
  ParkingOption,
  PaymentMethod,
  Review,
} from '@/types';
import { bookingService } from './bookingService';
import { ServiceError, withMockNetwork } from './mockClient';

export type GuideCapacityFilter = 'semua' | '1-5' | '6-8' | '9+';

export interface GuideListQuery {
  q?: string;
  gender?: Guide['gender'] | 'semua';
  language?: string;
  capacity?: GuideCapacityFilter;
  priorityOnly?: boolean;
  isPremiumUser?: boolean;
  destinationId?: string;
  page?: number;
  pageSize?: number;
}

export interface GuideListResult {
  items: Guide[];
  total: number;
  hasMore: boolean;
}

export interface GuideAvailabilityDay {
  date: string;
  available: boolean;
  reason?: string;
}

export interface DailyQuotaCheckResult {
  visitDate: string;
  remaining: number;
  dailyQuota: number;
  isOpenBySchedule: boolean;
  isAvailable: boolean;
}

export interface PaymentChargeInfo {
  bookingId: string;
  code: string;
  paymentMethod: PaymentMethod;
  amount: number;
  expiresAt: string;
  qrisPayload: string;
  virtualAccountNumber: string;
  ewalletDeepLinkLabel: string;
}

export type PaymentCheckStatus = 'menunggu_pembayaran' | 'lunas' | 'gagal' | 'kedaluwarsa';

export interface PaymentStatusResult {
  booking: Booking;
  paymentStatus: PaymentCheckStatus;
  message: string;
}

function buildDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Checks and persists any expired pending bookings synchronously based on wall clock.
 * Generates expiry notifications automatically.
 */
export function syncExpiredBookings(): Booking[] {
  const state = useAppStore.getState();
  const now = new Date();
  let changed = false;

  const updatedBookings = state.bookings.map((b) => {
    if (b.status === 'menunggu_pembayaran' && isBookingExpiredByClock(b, now)) {
      changed = true;
      const expired = applyBookingTransition(b, 'EXPIRE', now, {
        note: 'Batas waktu pembayaran 15 menit berakhir otomatis',
      });
      state.addNotification({
        id: `notif-exp-${b.id}-${Date.now()}`,
        userId: b.userId,
        title: `Pembayaran ${b.code} Kedaluwarsa`,
        body: 'Batas waktu 15 menit terlewati. Silakan pesan ulang jika kuota masih tersedia.',
        category: 'pembayaran',
        read: false,
        linkTo: '/tiket',
        createdAt: now.toISOString(),
      });
      return expired;
    }
    return b;
  });

  if (changed) {
    state.setBookings(updatedBookings);
  }
  return updatedBookings;
}

function emitHMinusOneRemindersIfNeeded(userId: string): void {
  const state = useAppStore.getState();
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowKey = buildDateKey(tomorrow);

  for (const b of state.bookings) {
    if (b.userId !== userId || b.status !== 'lunas' || b.visitDate !== tomorrowKey) continue;
    const notifId = `notif-h1-${b.id}-${tomorrowKey}`;
    const alreadyExists = state.notifications.some((n) => n.id === notifId);
    if (!alreadyExists) {
      const dest = state.destinations.find((d) => d.id === b.destinationId);
      state.addNotification({
        id: notifId,
        userId,
        title: `Pengingat Besok: ${dest?.name ?? b.code}`,
        body: `Jadwal kunjungan Anda (${b.code}) berlangsung besok, ${formatDateId(b.visitDate, 'd MMM yyyy')}. Pastikan paket offline sudah tersimpan.`,
        category: 'sistem',
        read: false,
        linkTo: `/tiket/${b.code}`,
        createdAt: new Date().toISOString(),
      });
    }
  }
}

export const guides = {
  async list(query: GuideListQuery = {}): Promise<GuideListResult> {
    return withMockNetwork(() => {
      const allApproved = useAppStore
        .getState()
        .guides.filter((g) => g.verificationStatus === 'disetujui');

      const q = (query.q ?? '').trim().toLowerCase();
      const filtered = allApproved.filter((guide) => {
        if (query.destinationId && !guide.destinationIds.includes(query.destinationId)) {
          return false;
        }
        if (q) {
          const haystack = [
            guide.name,
            guide.regency,
            guide.specialty ?? '',
            guide.bio,
            ...guide.languages,
          ]
            .join(' ')
            .toLowerCase();
          if (!haystack.includes(q)) return false;
        }
        if (query.gender && query.gender !== 'semua' && guide.gender !== query.gender) {
          return false;
        }
        if (query.language && query.language !== 'Semua') {
          if (!guide.languages.some((l) => l.toLowerCase() === query.language?.toLowerCase())) {
            return false;
          }
        }
        if (query.capacity && query.capacity !== 'semua') {
          if (query.capacity === '1-5' && guide.maxGroupSize > 5) return false;
          if (query.capacity === '6-8' && (guide.maxGroupSize < 6 || guide.maxGroupSize > 8)) {
            return false;
          }
          if (query.capacity === '9+' && guide.maxGroupSize < 9) return false;
        }
        if (query.priorityOnly && !guide.isPriorityPartner) {
          return false;
        }
        return true;
      });

      const sorted = [...filtered].sort((a, b) => {
        if (query.isPremiumUser) {
          const prioDiff = Number(b.isPriorityPartner) - Number(a.isPriorityPartner);
          if (prioDiff !== 0) return prioDiff;
        }
        if (b.rating !== a.rating) return b.rating - a.rating;
        return b.reviewCount - a.reviewCount;
      });

      const pageSize = query.pageSize ?? 6;
      const page = Math.max(1, query.page ?? 1);
      const end = page * pageSize;

      return {
        items: sorted.slice(0, end),
        total: sorted.length,
        hasMore: end < sorted.length,
      };
    });
  },

  async getById(id: string): Promise<Guide> {
    return withMockNetwork(() => {
      const found = useAppStore.getState().guides.find((g) => g.id === id);
      if (!found) {
        throw new ServiceError('Profil pemandu tidak ditemukan.', 'GUIDE_NOT_FOUND');
      }
      return found;
    });
  },

  async getAvailability(id: string, days = 14): Promise<GuideAvailabilityDay[]> {
    return withMockNetwork(() => {
      const { guides: guideList, bookings: bookingList } = useAppStore.getState();
      const guide = guideList.find((g) => g.id === id);
      if (!guide) {
        throw new ServiceError('Profil pemandu tidak ditemukan.', 'GUIDE_NOT_FOUND');
      }

      const bookedDates = new Set(
        bookingList
          .filter(
            (b) =>
              b.guideId === id &&
              (b.status === 'lunas' || b.status === 'menunggu_pembayaran'),
          )
          .map((b) => b.visitDate),
      );

      const start = new Date();
      const result: GuideAvailabilityDay[] = [];
      for (let i = 0; i < days; i += 1) {
        const current = new Date(start);
        current.setDate(start.getDate() + i);
        const dateKey = buildDateKey(current);
        const isMarkedOff = guide.unavailableDates.includes(dateKey);
        const isBooked = bookedDates.has(dateKey);
        result.push({
          date: dateKey,
          available: !isMarkedOff && !isBooked,
          reason: isMarkedOff
            ? 'Jadwal libur pemandu'
            : isBooked
              ? 'Sudah dipesan traveler lain'
              : undefined,
        });
      }
      return result;
    });
  },

  async getReviews(guideId: string): Promise<Review[]> {
    return withMockNetwork(() =>
      useAppStore
        .getState()
        .reviews.filter((r) => r.guideId === guideId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    );
  },
};

export const bookings = {
  async create(payload: {
    userId: string;
    visitorName: string;
    visitorPhone: string;
    notes?: string;
    destinationId: string;
    visitDate: string;
    visitorCount: number;
    parkingOption: ParkingOption;
    guideId?: string;
    paymentMethod: PaymentMethod;
  }): Promise<Booking> {
    syncExpiredBookings();
    return bookingService.createBooking(payload);
  },

  async getById(id: string): Promise<Booking> {
    return withMockNetwork(() => {
      const list = syncExpiredBookings();
      const found = list.find((b) => b.id === id);
      if (!found) {
        throw new ServiceError('Data pemesanan tidak ditemukan.', 'BOOKING_NOT_FOUND');
      }
      return found;
    });
  },

  async listMine(userId: string): Promise<Booking[]> {
    return withMockNetwork(() => {
      const list = syncExpiredBookings();
      emitHMinusOneRemindersIfNeeded(userId);
      return list
        .filter((b) => b.userId === userId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    });
  },

  async getDailyQuotaRemaining(
    destinationId: string,
    visitDate: string,
  ): Promise<DailyQuotaCheckResult> {
    return withMockNetwork(() => {
      const allBookings = syncExpiredBookings();
      const destination = useAppStore
        .getState()
        .destinations.find((d) => d.id === destinationId);
      if (!destination) {
        throw new ServiceError('Destinasi tidak ditemukan.', 'DESTINATION_NOT_FOUND');
      }

      const used = allBookings
        .filter(
          (b) =>
            b.destinationId === destinationId &&
            b.visitDate === visitDate &&
            (b.status === 'lunas' ||
              b.status === 'digunakan' ||
              b.status === 'menunggu_pembayaran'),
        )
        .reduce((acc, b) => acc + b.visitorCount, 0);

      const remaining = Math.max(0, destination.dailyQuota - used);
      const isOpenBySchedule = destination.isPartnerOpenOverride;

      return {
        visitDate,
        remaining,
        dailyQuota: destination.dailyQuota,
        isOpenBySchedule,
        isAvailable: isOpenBySchedule && remaining > 0,
      };
    });
  },

  async pay(bookingId: string, paymentMethod?: PaymentMethod): Promise<Booking> {
    return withMockNetwork(() => {
      const allBookings = syncExpiredBookings();
      const current = allBookings.find((b) => b.id === bookingId);
      if (!current) {
        throw new ServiceError('Booking tidak ditemukan.', 'BOOKING_NOT_FOUND');
      }
      if (current.status === 'lunas' || current.status === 'digunakan') {
        throw new ServiceError('Pembayaran untuk pesanan ini sudah selesai.', 'ALREADY_PAID');
      }
      if (!canTransitionBooking(current.status, 'PAY')) {
        throw new ServiceError(
          `Pesanan berstatus ${current.status} tidak dapat dibayar.`,
          'INVALID_STATUS_TRANSITION',
        );
      }

      const state = useAppStore.getState();
      const destination = state.destinations.find((d) => d.id === current.destinationId);
      const guide = current.guideId
        ? state.guides.find((g) => g.id === current.guideId)
        : undefined;

      const method = paymentMethod ?? current.paymentMethod;
      const pricing = destination
        ? calculateBookingPricing({
            destination,
            visitDate: current.visitDate,
            visitorCount: current.visitorCount,
            parkingOption: current.parkingOption ?? 'tanpa_parkir',
            guide,
            paymentMethod: method,
          })
        : null;

      const withUpdatedMethod: Booking = pricing
        ? {
            ...current,
            paymentMethod: method,
            serviceFee: pricing.serviceFee,
            qrisPlatformCost: pricing.qrisPlatformCost,
            totalAmount: pricing.totalAmount,
          }
        : current;

      const now = new Date();
      const paid = applyBookingTransition(withUpdatedMethod, 'PAY', now, {
        note: `Pembayaran ${method.toUpperCase()} terverifikasi`,
      });

      state.setBookings(state.bookings.map((b) => (b.id === bookingId ? paid : b)));
      state.addNotification({
        id: `notif-pay-${bookingId}-${Date.now()}`,
        userId: paid.userId,
        title: `E-Ticket ${paid.code} Siap Offline`,
        body: `Pembayaran untuk ${destination?.name ?? 'destinasi'} berhasil. Tunjukkan QR di loket Pokdarwis.`,
        category: 'pembayaran',
        read: false,
        linkTo: `/tiket/${paid.code}`,
        createdAt: now.toISOString(),
      });

      return paid;
    });
  },

  async expire(bookingId: string): Promise<Booking> {
    return bookingService.transitionStatus(bookingId, 'kedaluwarsa');
  },

  async cancel(bookingId: string, reason?: string): Promise<Booking> {
    return withMockNetwork(() => {
      const allBookings = syncExpiredBookings();
      const current = allBookings.find((b) => b.id === bookingId);
      if (!current) {
        throw new ServiceError('Booking tidak ditemukan.', 'BOOKING_NOT_FOUND');
      }
      if (!canTransitionBooking(current.status, 'CANCEL')) {
        throw new ServiceError(
          'Tiket ini tidak dapat dibatalkan lagi.',
          'INVALID_STATUS_TRANSITION',
        );
      }

      const now = new Date();
      const cancelled = applyBookingTransition(current, 'CANCEL', now, {
        cancelReason: reason,
        note: reason ? `Dibatalkan: ${reason}` : 'Dibatalkan oleh wisatawan',
      });

      const state = useAppStore.getState();
      state.setBookings(state.bookings.map((b) => (b.id === bookingId ? cancelled : b)));

      const refundMsg =
        (cancelled.refundAmount ?? 0) > 0
          ? `Pengembalian dana sebesar Rp${(cancelled.refundAmount ?? 0).toLocaleString('id-ID')} diproses ke metode pembayaran asal.`
          : 'Kuota kunjungan Anda telah dilepas kembali.';
      state.addNotification({
        id: `notif-can-${bookingId}-${Date.now()}`,
        userId: cancelled.userId,
        title: `Pesanan ${cancelled.code} Dibatalkan`,
        body: refundMsg,
        category: 'pembayaran',
        read: false,
        linkTo: '/tiket',
        createdAt: now.toISOString(),
      });

      return cancelled;
    });
  },

  async reschedule(bookingId: string, newVisitDate: string): Promise<Booking> {
    return withMockNetwork(() => {
      const state = useAppStore.getState();
      const current = state.bookings.find((b) => b.id === bookingId);
      if (!current) {
        throw new ServiceError('Booking tidak ditemukan.', 'BOOKING_NOT_FOUND');
      }
      if (!canRescheduleBooking(current)) {
        throw new ServiceError(
          'Perubahan jadwal gratis (1x) sudah pernah dilakukan atau tiket tidak aktif.',
          'RESCHEDULE_NOT_ALLOWED',
        );
      }

      const destination = state.destinations.find((d) => d.id === current.destinationId);
      if (!destination) {
        throw new ServiceError('Destinasi tidak ditemukan.', 'DESTINATION_NOT_FOUND');
      }

      const used = state.bookings
        .filter(
          (b) =>
            b.id !== current.id &&
            b.destinationId === current.destinationId &&
            b.visitDate === newVisitDate &&
            (b.status === 'lunas' ||
              b.status === 'digunakan' ||
              b.status === 'menunggu_pembayaran'),
        )
        .reduce((acc, b) => acc + b.visitorCount, 0);

      if (used + current.visitorCount > destination.dailyQuota) {
        throw new ServiceError(
          'Kuota harian pada tanggal pilihan sudah penuh.',
          'QUOTA_EXCEEDED',
        );
      }

      if (current.guideId) {
        const guide = state.guides.find((g) => g.id === current.guideId);
        if (guide && guide.unavailableDates.includes(newVisitDate)) {
          throw new ServiceError(
            `${guide.name} tidak tersedia pada tanggal baru yang dipilih.`,
            'GUIDE_UNAVAILABLE',
          );
        }
      }

      const now = new Date();
      const updated = applyBookingTransition(current, 'RESCHEDULE', now, {
        newVisitDate,
        note: `Jadwal kunjungan diubah ke ${formatDateId(newVisitDate, 'd MMM yyyy')}`,
      });

      state.setBookings(state.bookings.map((b) => (b.id === bookingId ? updated : b)));
      state.addNotification({
        id: `notif-res-${bookingId}-${Date.now()}`,
        userId: updated.userId,
        title: `Jadwal ${updated.code} Diubah`,
        body: `Tanggal kunjungan baru Anda adalah ${formatDateId(newVisitDate, 'EEEE, d MMM yyyy')}.`,
        category: 'sistem',
        read: false,
        linkTo: `/tiket/${updated.code}`,
        createdAt: now.toISOString(),
      });

      return updated;
    });
  },
};

export const payments = {
  async createCharge(bookingId: string, method: PaymentMethod): Promise<PaymentChargeInfo> {
    return withMockNetwork(() => {
      const booking = syncExpiredBookings().find((b) => b.id === bookingId);
      if (!booking) {
        throw new ServiceError('Data pemesanan tidak ditemukan.', 'BOOKING_NOT_FOUND');
      }

      const state = useAppStore.getState();
      let activeBooking = booking;

      if (booking.paymentMethod !== method && booking.status === 'menunggu_pembayaran') {
        const destination = state.destinations.find((d) => d.id === booking.destinationId);
        const guide = booking.guideId
          ? state.guides.find((g) => g.id === booking.guideId)
          : undefined;
        if (destination) {
          const pricing = calculateBookingPricing({
            destination,
            visitDate: booking.visitDate,
            visitorCount: booking.visitorCount,
            parkingOption: booking.parkingOption ?? 'tanpa_parkir',
            guide,
            paymentMethod: method,
          });
          activeBooking = {
            ...booking,
            paymentMethod: method,
            serviceFee: pricing.serviceFee,
            qrisPlatformCost: pricing.qrisPlatformCost,
            totalAmount: pricing.totalAmount,
          };
          state.setBookings(state.bookings.map((b) => (b.id === bookingId ? activeBooking : b)));
        }
      }

      const numericSuffix = activeBooking.code.replace(/\D/g, '').padStart(4, '0');
      return {
        bookingId: activeBooking.id,
        code: activeBooking.code,
        paymentMethod: activeBooking.paymentMethod,
        amount: activeBooking.totalAmount,
        expiresAt: activeBooking.expiresAt,
        qrisPayload: `00020101021226590014ID.WISATAKITA.WWW01189360050300000898120208${activeBooking.code}520479995303360540${activeBooking.totalAmount}5802ID5910WisataKita6006Malang6304A1B2`,
        virtualAccountNumber: `880190220${numericSuffix}`,
        ewalletDeepLinkLabel: `wisatakita://pay/${activeBooking.code}`,
      };
    });
  },

  async checkStatus(
    bookingId: string,
    demoOverride?: PaymentDemoOutcome,
  ): Promise<PaymentStatusResult> {
    const mode = demoOverride ?? useAppStore.getState().paymentDemoOutcome;
    const allBookings = syncExpiredBookings();
    const current = allBookings.find((b) => b.id === bookingId);
    if (!current) {
      throw new ServiceError('Pesanan tidak ditemukan.', 'BOOKING_NOT_FOUND');
    }

    if (current.status === 'lunas' || current.status === 'digunakan') {
      return {
        booking: current,
        paymentStatus: 'lunas',
        message: 'Pembayaran telah diterima dan E-Ticket aktif.',
      };
    }

    if (current.status === 'kedaluwarsa') {
      return {
        booking: current,
        paymentStatus: 'kedaluwarsa',
        message: 'Batas waktu pembayaran telah berakhir.',
      };
    }

    if (current.status === 'dibatalkan') {
      return {
        booking: current,
        paymentStatus: 'gagal',
        message: 'Pesanan ini telah dibatalkan.',
      };
    }

    if (mode === 'sukses') {
      const paid = await bookings.pay(bookingId, current.paymentMethod);
      return {
        booking: paid,
        paymentStatus: 'lunas',
        message: 'Pembayaran berhasil terverifikasi!',
      };
    }

    if (mode === 'gagal') {
      return withMockNetwork(() => ({
        booking: current,
        paymentStatus: 'gagal',
        message: 'Pembayaran ditolak oleh penyedia layanan. Silakan coba lagi atau ganti metode.',
      }));
    }

    if (mode === 'kedaluwarsa') {
      const expired = await bookings.expire(bookingId);
      return {
        booking: expired,
        paymentStatus: 'kedaluwarsa',
        message: 'Simulasi waktu pembayaran habis (kedaluwarsa).',
      };
    }

    return withMockNetwork(() => ({
      booking: current,
      paymentStatus: 'menunggu_pembayaran',
      message: 'Menunggu konfirmasi pembayaran dari penyedia.',
    }));
  },
};

export const tickets = {
  async getByCode(code: string): Promise<Booking> {
    return withMockNetwork(() => {
      const list = syncExpiredBookings();
      const normalized = code.trim().toUpperCase();
      const found = list.find((b) => b.code.toUpperCase() === normalized);
      if (!found) {
        throw new ServiceError(`E-Ticket ${normalized} tidak ditemukan.`, 'TICKET_NOT_FOUND');
      }
      return found;
    });
  },

  async ensureOfflineReady(code: string): Promise<Booking> {
    return withMockNetwork(() => {
      const state = useAppStore.getState();
      const normalized = code.trim().toUpperCase();
      const found = state.bookings.find((b) => b.code.toUpperCase() === normalized);
      if (!found) {
        throw new ServiceError(`E-Ticket ${normalized} tidak ditemukan.`, 'TICKET_NOT_FOUND');
      }
      if (!found.offlineReady) {
        const updated = { ...found, offlineReady: true };
        state.setBookings(state.bookings.map((b) => (b.id === found.id ? updated : b)));
        return updated;
      }
      return found;
    });
  },
};
