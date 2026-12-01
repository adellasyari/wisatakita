import { useAppStore } from '@/store/useAppStore';
import type { Payout, VerificationStatus } from '@/types';
import { ServiceError, withMockNetwork } from './mockClient';

export const adminService = {
  async verifyPokdarwis(
    pokdarwisId: string,
    status: Exclude<VerificationStatus, 'pending'>,
    rejectedReason?: string,
  ): Promise<void> {
    return withMockNetwork(() => {
      const { pokdarwis, setPokdarwis } = useAppStore.getState();
      const target = pokdarwis.find((p) => p.id === pokdarwisId);
      if (!target) {
        throw new ServiceError('Data Pokdarwis tidak ditemukan.', 'POKDARWIS_NOT_FOUND');
      }
      setPokdarwis(
        pokdarwis.map((p) =>
          p.id === pokdarwisId
            ? {
                ...p,
                verificationStatus: status,
                active: status === 'disetujui',
                rejectedReason: status === 'ditolak' ? rejectedReason : undefined,
              }
            : p,
        ),
      );
    });
  },

  async verifyGuide(
    guideId: string,
    status: Exclude<VerificationStatus, 'pending'>,
    rejectedReason?: string,
  ): Promise<void> {
    return withMockNetwork(() => {
      const { guides, setGuides } = useAppStore.getState();
      const target = guides.find((g) => g.id === guideId);
      if (!target) {
        throw new ServiceError('Data pemandu tidak ditemukan.', 'GUIDE_NOT_FOUND');
      }
      setGuides(
        guides.map((g) =>
          g.id === guideId
            ? {
                ...g,
                verificationStatus: status,
                rejectedReason: status === 'ditolak' ? rejectedReason : undefined,
              }
            : g,
        ),
      );
    });
  },

  async processPayout(
    payoutId: string,
    decision: 'disetujui' | 'ditolak',
    adminNote?: string,
  ): Promise<Payout> {
    return withMockNetwork(() => {
      const { payouts, setPayouts, addNotification } = useAppStore.getState();
      const target = payouts.find((p) => p.id === payoutId);
      if (!target) {
        throw new ServiceError('Pengajuan pencairan tidak ditemukan.', 'PAYOUT_NOT_FOUND');
      }
      const updated: Payout = {
        ...target,
        status: decision,
        adminNote,
        processedAt: new Date().toISOString(),
      };
      setPayouts(payouts.map((p) => (p.id === payoutId ? updated : p)));

      addNotification({
        id: `notif-${Date.now()}`,
        userId: 'usr-mitra-1',
        title: `Pencairan Dana ${decision === 'disetujui' ? 'Disetujui' : 'Ditolak'}`,
        body: `Periode ${target.periodLabel} untuk ${target.pokdarwisName}.`,
        category: 'pencairan',
        read: false,
        linkTo: '/mitra/retribusi',
        createdAt: new Date().toISOString(),
      });

      return updated;
    });
  },
};
