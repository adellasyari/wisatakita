import { applyBookingTransition } from '@/lib/bookingMachine';
import { formatDateId, formatRupiah, formatTimeWib } from '@/lib/format';
import {
  computePartnerRetributionSummary,
  extractTicketCodeFromQrPayload,
  getTodayDateKey,
  isPartnerDestinationOwner,
  validatePartnerPriceChange,
  type PartnerRetributionSummary,
} from '@/lib/partnerUtils';
import { useAppStore } from '@/store/useAppStore';
import { useAuthStore } from '@/store/useAuthStore';
import type {
  Booking,
  Destination,
  DestinationChangeLog,
  PartnerTicketValidateResult,
  Payout,
  Pokdarwis,
  Review,
} from '@/types';
import { ServiceError, withMockNetwork } from './mockClient';
import { tickets as fase4Tickets } from './phase4Services';

function assertOwnedDestination(pokdarwisId: string, destinationId: string): Destination {
  const dest = useAppStore.getState().destinations.find((d) => d.id === destinationId);
  if (!dest) {
    throw new ServiceError('Destinasi tidak ditemukan.', 'DESTINATION_NOT_FOUND');
  }
  if (!isPartnerDestinationOwner(pokdarwisId, dest)) {
    throw new ServiceError(
      'Anda tidak memiliki akses untuk mengubah data destinasi ini.',
      'FORBIDDEN_DESTINATION',
    );
  }
  return dest;
}

function appendChangeLog(log: Omit<DestinationChangeLog, 'id' | 'timestamp'>): void {
  const state = useAppStore.getState();
  state.addDestinationChangeLog({
    ...log,
    id: `chg-${Date.now()}`,
    timestamp: new Date().toISOString(),
  });
}

export const partner = {
  async getProfile(pokdarwisId: string): Promise<Pokdarwis> {
    return withMockNetwork(() => {
      const found = useAppStore.getState().pokdarwis.find((p) => p.id === pokdarwisId);
      if (!found) {
        throw new ServiceError('Profil Pokdarwis tidak ditemukan.', 'POKDARWIS_NOT_FOUND');
      }
      return found;
    });
  },

  async updateProfile(
    pokdarwisId: string,
    patch: Partial<
      Pick<
        Pokdarwis,
        'name' | 'coordinatorName' | 'phone' | 'whatsappUrl' | 'village' | 'regency'
      >
    >,
  ): Promise<Pokdarwis> {
    return withMockNetwork(() => {
      const state = useAppStore.getState();
      const target = state.pokdarwis.find((p) => p.id === pokdarwisId);
      if (!target) {
        throw new ServiceError('Profil Pokdarwis tidak ditemukan.', 'POKDARWIS_NOT_FOUND');
      }
      const updated: Pokdarwis = { ...target, ...patch };
      state.setPokdarwis(state.pokdarwis.map((p) => (p.id === pokdarwisId ? updated : p)));
      return updated;
    });
  },

  async resubmitVerification(
    pokdarwisId: string,
    patch: {
      coordinatorName: string;
      phone: string;
      bankName: string;
      bankAccountNumber: string;
      bankAccountHolder: string;
    },
  ): Promise<Pokdarwis> {
    return withMockNetwork(() => {
      const state = useAppStore.getState();
      const authState = useAuthStore.getState();
      const target = state.pokdarwis.find((p) => p.id === pokdarwisId);
      if (!target) {
        throw new ServiceError('Data Pokdarwis tidak ditemukan.', 'POKDARWIS_NOT_FOUND');
      }

      const updated: Pokdarwis = {
        ...target,
        ...patch,
        verificationStatus: 'pending',
        rejectedReason: undefined,
      };
      state.setPokdarwis(state.pokdarwis.map((p) => (p.id === pokdarwisId ? updated : p)));
      state.setUsers(
        state.users.map((u) =>
          u.pokdarwisId === pokdarwisId ? { ...u, verificationStatus: 'pending' } : u,
        ),
      );
      if (authState.currentUser?.pokdarwisId === pokdarwisId) {
        authState.updateCurrentUser({ verificationStatus: 'pending' });
      }
      return updated;
    });
  },

  async setStatus(
    destinationId: string,
    pokdarwisId: string,
    isOpen: boolean,
    actorName: string,
    meta?: { reason?: string; estimatedReopen?: string },
  ): Promise<Destination> {
    return withMockNetwork(() => {
      const target = assertOwnedDestination(pokdarwisId, destinationId);
      const state = useAppStore.getState();
      const nowIso = new Date().toISOString();

      const updated: Destination = {
        ...target,
        isPartnerOpenOverride: isOpen,
        closureReason: isOpen ? undefined : meta?.reason,
        estimatedReopen: isOpen ? undefined : meta?.estimatedReopen,
        verifiedToday: true,
        htm: {
          ...target.htm,
          updatedAt: nowIso,
          updatedByName: actorName,
        },
      };

      state.setDestinations(
        state.destinations.map((d) => (d.id === destinationId ? updated : d)),
      );

      appendChangeLog({
        destinationId,
        pokdarwisId,
        actorName,
        changeType: 'status',
        fromValue: target.isPartnerOpenOverride ? 'Buka' : 'Tutup',
        toValue: isOpen ? 'Buka' : 'Tutup Sementara',
        reason: meta?.reason,
      });

      // Notify ticket holders & saved travelers
      const impactedUserIds = new Set<string>(['usr-wisatawan-1']);
      for (const b of state.bookings) {
        if (b.destinationId === destinationId && b.status === 'lunas') {
          impactedUserIds.add(b.userId);
        }
      }
      for (const uid of impactedUserIds) {
        const userObj = state.users.find((u) => u.id === uid);
        if (userObj && !userObj.notificationPrefs.destinationStatus) continue;
        state.addNotification({
          id: `notif-pstatus-${uid}-${Date.now()}`,
          userId: uid,
          title: `${target.name} ${isOpen ? 'Dibuka Kembali' : 'Tutup Sementara'}`,
          body: isOpen
            ? `Diperbarui oleh ${actorName}. Loket resmi siap menerima kunjungan.`
            : `Alasan: ${meta?.reason ?? 'Kondisi lapangan'}. ${meta?.estimatedReopen ? `Perkiraan buka: ${meta.estimatedReopen}.` : ''}`,
          category: 'status_destinasi',
          read: false,
          linkTo: `/destinasi/${destinationId}`,
          createdAt: nowIso,
        });
      }

      return updated;
    });
  },

  async updatePricing(
    destinationId: string,
    pokdarwisId: string,
    payload: {
      weekday: number;
      weekend: number;
      parkingMotor: number;
      parkingCar: number;
      actorName: string;
    },
  ): Promise<Destination> {
    return withMockNetwork(() => {
      const target = assertOwnedDestination(pokdarwisId, destinationId);
      const weekdayCheck = validatePartnerPriceChange(target.htm.weekday, payload.weekday, {
        label: 'HTM Hari Kerja',
      });
      if (!weekdayCheck.valid) {
        throw new ServiceError(weekdayCheck.error ?? 'HTM tidak valid.', 'INVALID_PRICE');
      }
      const weekendCheck = validatePartnerPriceChange(target.htm.weekend, payload.weekend, {
        label: 'HTM Akhir Pekan',
      });
      if (!weekendCheck.valid) {
        throw new ServiceError(weekendCheck.error ?? 'HTM akhir pekan tidak valid.', 'INVALID_PRICE');
      }

      const state = useAppStore.getState();
      const nowIso = new Date().toISOString();
      const updated: Destination = {
        ...target,
        verifiedToday: true,
        htm: {
          weekday: Math.round(payload.weekday),
          weekend: Math.round(payload.weekend),
          parkingMotor: Math.max(0, Math.round(payload.parkingMotor)),
          parkingCar: Math.max(0, Math.round(payload.parkingCar)),
          updatedAt: nowIso,
          updatedByName: payload.actorName,
        },
      };

      state.setDestinations(
        state.destinations.map((d) => (d.id === destinationId ? updated : d)),
      );

      appendChangeLog({
        destinationId,
        pokdarwisId,
        actorName: payload.actorName,
        changeType: 'harga',
        fromValue: `HTM ${formatRupiah(target.htm.weekday)} / ${formatRupiah(target.htm.weekend)}`,
        toValue: `HTM ${formatRupiah(updated.htm.weekday)} / ${formatRupiah(updated.htm.weekend)}`,
      });

      return updated;
    });
  },

  async updateHours(
    destinationId: string,
    pokdarwisId: string,
    open: string,
    close: string,
    actorName: string,
  ): Promise<Destination> {
    return withMockNetwork(() => {
      const target = assertOwnedDestination(pokdarwisId, destinationId);
      const state = useAppStore.getState();
      const nowIso = new Date().toISOString();

      const updated: Destination = {
        ...target,
        operationalHours: { open, close },
        verifiedToday: true,
        htm: {
          ...target.htm,
          updatedAt: nowIso,
          updatedByName: actorName,
        },
      };

      state.setDestinations(
        state.destinations.map((d) => (d.id === destinationId ? updated : d)),
      );

      appendChangeLog({
        destinationId,
        pokdarwisId,
        actorName,
        changeType: 'jam_buka',
        fromValue: `${target.operationalHours.open}–${target.operationalHours.close}`,
        toValue: `${open}–${close}`,
      });

      return updated;
    });
  },

  async updateDestinationInfo(
    destinationId: string,
    pokdarwisId: string,
    patch: {
      description: string;
      accessSummary: string;
      facilities: string[];
      partnerRoadNote?: string;
      partnerSignalNote?: string;
      actorName: string;
    },
  ): Promise<Destination> {
    return withMockNetwork(() => {
      const target = assertOwnedDestination(pokdarwisId, destinationId);
      const state = useAppStore.getState();
      const nowIso = new Date().toISOString();

      const updated: Destination = {
        ...target,
        description: patch.description.trim(),
        accessSummary: patch.accessSummary.trim(),
        facilities: patch.facilities,
        partnerRoadNote: patch.partnerRoadNote?.trim(),
        partnerSignalNote: patch.partnerSignalNote?.trim(),
        htm: {
          ...target.htm,
          updatedAt: nowIso,
          updatedByName: patch.actorName,
        },
      };

      state.setDestinations(
        state.destinations.map((d) => (d.id === destinationId ? updated : d)),
      );

      appendChangeLog({
        destinationId,
        pokdarwisId,
        actorName: patch.actorName,
        changeType: 'info',
        fromValue: 'Info destinasi & akses',
        toValue: 'Diperbarui oleh Pokdarwis',
      });

      return updated;
    });
  },

  async updateDailyQuota(
    destinationId: string,
    pokdarwisId: string,
    dailyQuota: number,
    actorName: string,
  ): Promise<Destination> {
    return withMockNetwork(() => {
      const target = assertOwnedDestination(pokdarwisId, destinationId);
      if (dailyQuota < 10 || dailyQuota > 2000) {
        throw new ServiceError('Kuota harian harus antara 10 hingga 2.000 orang.', 'INVALID_QUOTA');
      }
      const state = useAppStore.getState();
      const updated: Destination = { ...target, dailyQuota: Math.round(dailyQuota) };
      state.setDestinations(
        state.destinations.map((d) => (d.id === destinationId ? updated : d)),
      );
      appendChangeLog({
        destinationId,
        pokdarwisId,
        actorName,
        changeType: 'kuota',
        fromValue: `${target.dailyQuota} org/hari`,
        toValue: `${updated.dailyQuota} org/hari`,
      });
      return updated;
    });
  },

  async listOrders(pokdarwisId: string): Promise<Booking[]> {
    return withMockNetwork(() =>
      useAppStore
        .getState()
        .bookings.filter((b) => b.pokdarwisId === pokdarwisId)
        .sort((a, b) => a.visitDate.localeCompare(b.visitDate)),
    );
  },

  async getSummary(pokdarwisId: string): Promise<PartnerRetributionSummary> {
    return withMockNetwork(() =>
      computePartnerRetributionSummary(useAppStore.getState().bookings, pokdarwisId),
    );
  },

  async replyToReview(
    reviewId: string,
    pokdarwisId: string,
    authorName: string,
    body: string,
  ): Promise<Review> {
    return withMockNetwork(() => {
      const state = useAppStore.getState();
      const rev = state.reviews.find((r) => r.id === reviewId);
      if (!rev) {
        throw new ServiceError('Ulasan tidak ditemukan.', 'REVIEW_NOT_FOUND');
      }
      assertOwnedDestination(pokdarwisId, rev.destinationId);
      const updated: Review = {
        ...rev,
        mitraReply: {
          authorName,
          body: body.trim(),
          createdAt: new Date().toISOString(),
        },
      };
      state.setReviews(state.reviews.map((r) => (r.id === reviewId ? updated : r)));
      return updated;
    });
  },

  async markReportFollowedUp(
    reportId: string,
    pokdarwisId: string,
    note: string,
  ): Promise<void> {
    return withMockNetwork(() => {
      const state = useAppStore.getState();
      const target = state.extortionReports.find((r) => r.id === reportId);
      if (!target) {
        throw new ServiceError('Laporan tidak ditemukan.', 'REPORT_NOT_FOUND');
      }
      assertOwnedDestination(pokdarwisId, target.destinationId);

      const nowIso = new Date().toISOString();
      state.setExtortionReports(
        state.extortionReports.map((r) =>
          r.id === reportId
            ? {
                ...r,
                status: 'selesai',
                catatanAdmin: note.trim(),
                riwayatStatus: [
                  ...r.riwayatStatus,
                  {
                    status: 'selesai',
                    timestamp: nowIso,
                    note: `Ditindaklanjuti Pokdarwis: ${note.trim()}`,
                  },
                ],
                updatedAt: nowIso,
              }
            : r,
        ),
      );

      state.addNotification({
        id: `notif-pokrep-${Date.now()}`,
        userId: target.userId,
        title: `Laporan #${target.id} Sudah Ditindaklanjuti`,
        body: note.trim(),
        category: 'laporan',
        read: false,
        linkTo: '/profil/ulasan',
        createdAt: nowIso,
      });
    });
  },

  async updateBankAccount(
    pokdarwisId: string,
    payload: { bankName: string; bankAccountNumber: string; bankAccountHolder: string },
  ): Promise<Pokdarwis> {
    return withMockNetwork(() => {
      const state = useAppStore.getState();
      const target = state.pokdarwis.find((p) => p.id === pokdarwisId);
      if (!target) {
        throw new ServiceError('Pokdarwis tidak ditemukan.', 'POKDARWIS_NOT_FOUND');
      }
      const updated: Pokdarwis = {
        ...target,
        bankName: payload.bankName.trim(),
        bankAccountNumber: payload.bankAccountNumber.replace(/\s+/g, ''),
        bankAccountHolder: payload.bankAccountHolder.trim(),
      };
      state.setPokdarwis(state.pokdarwis.map((p) => (p.id === pokdarwisId ? updated : p)));
      return updated;
    });
  },
};

export const tickets = {
  ...fase4Tickets,

  /**
   * Validates a scanned or typed QR code at the Pokdarwis entrance gate.
   * Checks existence, destination ownership, payment status, visit date, and double-scan.
   */
  async validate(
    rawInput: string,
    pokdarwisId: string | undefined,
    options?: {
      expectedDate?: string;
      activeDestinationId?: string;
      skipDateCheck?: boolean;
      minMs?: number;
      maxMs?: number;
    },
  ): Promise<PartnerTicketValidateResult> {
    return withMockNetwork(
      () => {
      const code = extractTicketCodeFromQrPayload(rawInput);
      const state = useAppStore.getState();

      if (!code) {
        return {
          valid: false,
          outcome: 'tidak_ditemukan',
          message: 'Kode tiket kosong atau tidak terbaca.',
        };
      }

      const target = state.bookings.find((b) => b.code.toUpperCase() === code);
      if (!target) {
        return {
          valid: false,
          outcome: 'tidak_ditemukan',
          message: `Kode tiket ${code} tidak ditemukan dalam sistem.`,
        };
      }

      if (
        (pokdarwisId && target.pokdarwisId !== pokdarwisId) ||
        (options?.activeDestinationId && target.destinationId !== options.activeDestinationId)
      ) {
        return {
          valid: false,
          outcome: 'destinasi_salah',
          message: 'Tiket ini bukan untuk destinasi yang Anda kelola.',
          booking: target,
        };
      }

      if (target.status === 'digunakan') {
        const usedTime = target.usedAt ? formatTimeWib(target.usedAt) : 'sebelumnya';
        return {
          valid: false,
          outcome: 'sudah_digunakan',
          alreadyUsed: true,
          message: `Tiket ini sudah dipakai pada ${usedTime}`,
          booking: target,
        };
      }

      if (target.status === 'dibatalkan' || target.status === 'kedaluwarsa') {
        return {
          valid: false,
          outcome: 'dibatalkan',
          message:
            target.status === 'kedaluwarsa'
              ? 'Tiket sudah kedaluwarsa karena melewati batas waktu bayar.'
              : 'Tiket ini telah dibatalkan oleh pemesan.',
          booking: target,
        };
      }

      if (target.status === 'menunggu_pembayaran') {
        return {
          valid: false,
          outcome: 'belum_lunas',
          message: 'Tiket belum dibayar lunas oleh pengunjung.',
          booking: target,
        };
      }

      const expectedDate = options?.expectedDate ?? getTodayDateKey();
      if (!options?.skipDateCheck && target.visitDate !== expectedDate) {
        return {
          valid: false,
          outcome: 'tanggal_salah',
          message: `Tanggal kunjungan pada tiket adalah ${formatDateId(target.visitDate, 'EEEE, d MMM yyyy')}.`,
          booking: target,
        };
      }

      const now = new Date();
      const usedBooking = applyBookingTransition(target, 'SCAN_USE', now, {
        note: 'Dikonfirmasi masuk di loket Pokdarwis',
      });
      state.setBookings(state.bookings.map((b) => (b.id === target.id ? usedBooking : b)));

      const dest = state.destinations.find((d) => d.id === target.destinationId);
      state.addNotification({
        id: `notif-used-${target.id}-${Date.now()}`,
        userId: target.userId,
        title: `Selamat Berwisata di ${dest?.name ?? 'Destinasi'}`,
        body: `Tiket ${target.code} sudah digunakan masuk. Setelah selesai berkunjung, Anda bisa menulis ulasan & cek transparansi HTM.`,
        category: 'pembayaran',
        read: false,
        linkTo: `/ulasan/baru/${target.id}`,
        createdAt: now.toISOString(),
      });

      return {
        valid: true,
        outcome: 'valid',
        message: 'Tiket valid dan berhasil dikonfirmasi masuk.',
        booking: usedBooking,
      };
    },
    { minMs: options?.minMs, maxMs: options?.maxMs },
    );
  },
};

export const payouts = {
  async list(pokdarwisId: string): Promise<Payout[]> {
    return withMockNetwork(() =>
      useAppStore
        .getState()
        .payouts.filter((p) => p.pokdarwisId === pokdarwisId)
        .sort((a, b) => b.scheduledMonday.localeCompare(a.scheduledMonday)),
    );
  },

  async getSchedule(pokdarwisId: string): Promise<PartnerRetributionSummary> {
    return partner.getSummary(pokdarwisId);
  },
};

export const support = {
  async contact(pokdarwisId: string, topic: string, message: string): Promise<void> {
    return withMockNetwork(() => {
      const state = useAppStore.getState();
      const pok = state.pokdarwis.find((p) => p.id === pokdarwisId);
      state.addNotification({
        id: `notif-sup-${Date.now()}`,
        userId: 'usr-admin-1',
        title: `Permintaan Bantuan Mitra: ${pok?.name ?? pokdarwisId}`,
        body: `[${topic}] ${message.trim()}`,
        category: 'sistem',
        read: false,
        linkTo: '/admin',
        createdAt: new Date().toISOString(),
      });
    });
  },
};
