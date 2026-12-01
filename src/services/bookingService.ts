import { generateNextBookingCode } from '@/lib/bookingCode';
import { applyBookingTransition, canTransitionBooking, isBookingExpiredByClock } from '@/lib/bookingMachine';
import { calculateBookingPricing } from '@/lib/pricing';
import { useAppStore } from '@/store/useAppStore';
import type { Booking, BookingStatus, ParkingOption, PaymentMethod } from '@/types';
import { ServiceError, withMockNetwork } from './mockClient';

export interface TicketValidationResult {
  valid: boolean;
  alreadyUsed?: boolean;
  message: string;
  booking?: Booking;
}

export const bookingService = {
  async listByUser(userId: string): Promise<Booking[]> {
    return withMockNetwork(() =>
      useAppStore.getState().bookings.filter((b) => b.userId === userId),
    );
  },

  async createBooking(payload: {
    userId: string;
    visitorName: string;
    visitorPhone?: string;
    notes?: string;
    destinationId: string;
    visitDate: string;
    visitorCount: number;
    parkingOption?: ParkingOption;
    guideId?: string;
    paymentMethod: PaymentMethod;
  }): Promise<Booking> {
    return withMockNetwork(() => {
      const { destinations, guides, bookings, setBookings } = useAppStore.getState();
      const destination = destinations.find((d) => d.id === payload.destinationId);
      if (!destination) {
        throw new ServiceError('Destinasi tujuan tidak ditemukan.', 'DESTINATION_NOT_FOUND');
      }

      const now = new Date();
      const usedQuota = bookings
        .filter(
          (b) =>
            b.destinationId === destination.id &&
            b.visitDate === payload.visitDate &&
            (b.status === 'lunas' ||
              b.status === 'digunakan' ||
              (b.status === 'menunggu_pembayaran' && !isBookingExpiredByClock(b, now))),
        )
        .reduce((acc, b) => acc + b.visitorCount, 0);

      if (usedQuota + payload.visitorCount > destination.dailyQuota) {
        throw new ServiceError(
          'Kuota kunjungan harian pada tanggal tersebut sudah penuh.',
          'QUOTA_EXCEEDED',
        );
      }

      const selectedGuide = payload.guideId
        ? guides.find((g) => g.id === payload.guideId && g.verificationStatus === 'disetujui')
        : null;

      if (payload.guideId && !selectedGuide) {
        throw new ServiceError('Pemandu yang dipilih tidak tersedia.', 'GUIDE_NOT_FOUND');
      }
      if (selectedGuide && selectedGuide.unavailableDates.includes(payload.visitDate)) {
        throw new ServiceError(
          `${selectedGuide.name} tidak tersedia pada tanggal yang dipilih.`,
          'GUIDE_UNAVAILABLE',
        );
      }

      const parkingOption: ParkingOption = payload.parkingOption ?? 'tanpa_parkir';
      const pricing = calculateBookingPricing({
        destination,
        visitDate: payload.visitDate,
        visitorCount: payload.visitorCount,
        parkingOption,
        guide: selectedGuide,
        paymentMethod: payload.paymentMethod,
      });

      const code = generateNextBookingCode(bookings);
      const expiresAt = new Date(now.getTime() + 15 * 60 * 1000).toISOString();
      const nowIso = now.toISOString();

      const newBooking: Booking = {
        id: `bkg-${Date.now()}`,
        code,
        userId: payload.userId,
        visitorName: payload.visitorName,
        visitorPhone: payload.visitorPhone,
        notes: payload.notes,
        destinationId: destination.id,
        pokdarwisId: destination.pokdarwisId,
        visitDate: payload.visitDate,
        visitorCount: payload.visitorCount,
        parkingOption,
        parkingFee: pricing.parkingFee,
        guideId: selectedGuide?.id,
        ticketSubtotal: pricing.ticketSubtotal,
        guideFee: pricing.guideFee,
        platformFee: pricing.guideInternalCommission,
        serviceFee: pricing.serviceFee,
        qrisPlatformCost: pricing.qrisPlatformCost,
        totalAmount: pricing.totalAmount,
        paymentMethod: payload.paymentMethod,
        status: 'menunggu_pembayaran',
        expiresAt,
        offlineReady: false,
        rescheduleCount: 0,
        statusHistory: [{ status: 'menunggu_pembayaran', timestamp: nowIso, note: 'Pesanan dibuat' }],
        createdAt: nowIso,
      };

      setBookings([newBooking, ...bookings]);
      return newBooking;
    });
  },

  async transitionStatus(bookingId: string, nextStatus: BookingStatus): Promise<Booking> {
    return withMockNetwork(() => {
      const { bookings, setBookings, addNotification } = useAppStore.getState();
      const current = bookings.find((b) => b.id === bookingId);
      if (!current) {
        throw new ServiceError('Booking tidak ditemukan.', 'BOOKING_NOT_FOUND');
      }

      const actionMap: Partial<Record<BookingStatus, 'PAY' | 'EXPIRE' | 'CANCEL' | 'SCAN_USE'>> = {
        lunas: 'PAY',
        kedaluwarsa: 'EXPIRE',
        dibatalkan: 'CANCEL',
        digunakan: 'SCAN_USE',
      };
      const action = actionMap[nextStatus];
      if (!action || !canTransitionBooking(current.status, action)) {
        throw new ServiceError(
          `Transisi status dari ${current.status} ke ${nextStatus} tidak valid.`,
          'INVALID_STATUS_TRANSITION',
        );
      }

      const now = new Date();
      const updated = applyBookingTransition(current, action, now);
      setBookings(bookings.map((b) => (b.id === bookingId ? updated : b)));

      if (nextStatus === 'lunas') {
        addNotification({
          id: `notif-${Date.now()}`,
          userId: current.userId,
          title: `Pembayaran ${current.code} Berhasil`,
          body: 'E-Ticket resmi Anda aktif dan siap digunakan dalam mode offline.',
          category: 'pembayaran',
          read: false,
          linkTo: `/tiket/${current.code}`,
          createdAt: now.toISOString(),
        });
      }

      return updated;
    });
  },

  async scanAndValidateTicket(code: string, pokdarwisId?: string): Promise<TicketValidationResult> {
    return withMockNetwork(() => {
      const normalized = code.trim().toUpperCase();
      const { bookings, setBookings } = useAppStore.getState();
      const target = bookings.find((b) => b.code.toUpperCase() === normalized);

      if (!target) {
        return {
          valid: false,
          message: `Kode tiket ${normalized} tidak ditemukan dalam sistem.`,
        };
      }

      if (pokdarwisId && target.pokdarwisId !== pokdarwisId) {
        return {
          valid: false,
          message: 'Tiket ini bukan untuk destinasi Pokdarwis Anda.',
          booking: target,
        };
      }

      if (target.status === 'digunakan') {
        return {
          valid: false,
          alreadyUsed: true,
          message: 'Tiket sudah dipakai',
          booking: target,
        };
      }

      if (target.status !== 'lunas') {
        return {
          valid: false,
          message: `Tiket belum dapat digunakan (status: ${target.status}).`,
          booking: target,
        };
      }

      const usedBooking = applyBookingTransition(target, 'SCAN_USE', new Date(), {
        note: 'Divalidasi petugas loket',
      });
      setBookings(bookings.map((b) => (b.id === target.id ? usedBooking : b)));

      return {
        valid: true,
        message: 'Tiket valid dan berhasil dikonfirmasi masuk.',
        booking: usedBooking,
      };
    });
  },
};
