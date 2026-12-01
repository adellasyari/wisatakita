import { beforeEach, describe, expect, it } from 'vitest';
import { SEED_BOOKINGS, SEED_DESTINATIONS } from '@/data';
import {
  computePartnerRetributionSummary,
  extractTicketCodeFromQrPayload,
  getTodayDateKey,
  isPartnerDestinationOwner,
  maskBankAccountNumber,
  validatePartnerPriceChange,
} from '../partnerUtils';
import { tickets as phase6Tickets } from '@/services/phase6Services';
import { useAppStore } from '@/store/useAppStore';

describe('partnerUtils — pricing validation & ownership guard', () => {
  it('blocks price 0 or under minimum and warns on >50% price increase', () => {
    expect(validatePartnerPriceChange(15000, 0).valid).toBe(false);
    expect(validatePartnerPriceChange(15000, 500).valid).toBe(false);

    const smallChange = validatePartnerPriceChange(15000, 20000);
    expect(smallChange.valid).toBe(true);
    expect(smallChange.warning).toBeUndefined();

    const bigJump = validatePartnerPriceChange(15000, 25000);
    expect(bigJump.valid).toBe(true);
    expect(bigJump.increasePercentage).toBe(67);
    expect(bigJump.warning).toBeDefined();
  });

  it('enforces partner destination ownership strictly', () => {
    const dest1 = SEED_DESTINATIONS.find((d) => d.id === 'dest-1'); // pok-1
    const dest3 = SEED_DESTINATIONS.find((d) => d.id === 'dest-3'); // pok-2

    expect(isPartnerDestinationOwner('pok-1', dest1)).toBe(true);
    expect(isPartnerDestinationOwner('pok-1', dest3)).toBe(false);
    expect(isPartnerDestinationOwner(undefined, dest1)).toBe(false);
  });

  it('extracts ticket codes from plain strings or JSON QR payloads and masks bank numbers', () => {
    expect(extractTicketCodeFromQrPayload(' wk-106 ')).toBe('WK-106');
    expect(
      extractTicketCodeFromQrPayload(
        JSON.stringify({ code: 'WK-106', signature: 'SIG-106' }),
      ),
    ).toBe('WK-106');
    expect(maskBankAccountNumber('0042819901')).toBe('0042•••901');
  });

  it('computes Pokdarwis retribution using ticketSubtotal without platform cuts and finds next Monday', () => {
    const now = new Date('2026-12-01T10:00:00+07:00');
    const summary = computePartnerRetributionSummary(SEED_BOOKINGS, 'pok-1', now);
    // SEED_BOOKINGS pok-1 paid/used: bkg-1 (30000+5000), bkg-4 (60000+15000), bkg-6 (30000+5000), bkg-7 (45000+10000)
    expect(summary.heldBalanceAmount).toBe(200000);
    expect(summary.nextMondayLabel.toLowerCase()).toContain('senin');
  });
});

describe('tickets.validate — all 7 scan outcomes', () => {
  beforeEach(() => {
    useAppStore.getState().resetAllSeedData();
  });

  it('returns valid for today paid ticket and marks it as digunakan, then rejects duplicate scan', async () => {
    const todayKey = getTodayDateKey();
    const res = await phase6Tickets.validate('WK-106', 'pok-1', {
      expectedDate: todayKey,
      minMs: 0,
      maxMs: 0,
    });
    expect(res.valid).toBe(true);
    expect(res.outcome).toBe('valid');
    expect(res.booking?.status).toBe('digunakan');

    const second = await phase6Tickets.validate('WK-106', 'pok-1', {
      expectedDate: todayKey,
      minMs: 0,
      maxMs: 0,
    });
    expect(second.valid).toBe(false);
    expect(second.outcome).toBe('sudah_digunakan');
  });

  it('returns sudah_digunakan, tanggal_salah, destinasi_salah, belum_lunas, dibatalkan, and tidak_ditemukan appropriately', async () => {
    const todayKey = getTodayDateKey();

    const alreadyUsed = await phase6Tickets.validate('WK-103', 'pok-2', {
      expectedDate: todayKey,
      minMs: 0,
      maxMs: 0,
    });
    expect(alreadyUsed.outcome).toBe('sudah_digunakan');

    const wrongDate = await phase6Tickets.validate('WK-105', 'pok-1', {
      expectedDate: todayKey,
      minMs: 0,
      maxMs: 0,
    });
    expect(wrongDate.outcome).toBe('tanggal_salah');

    const wrongDest = await phase6Tickets.validate('WK-103', 'pok-1', {
      expectedDate: todayKey,
      minMs: 0,
      maxMs: 0,
    });
    expect(wrongDest.outcome).toBe('destinasi_salah');

    const unpaid = await phase6Tickets.validate('WK-108', 'pok-1', {
      expectedDate: todayKey,
      minMs: 0,
      maxMs: 0,
    });
    expect(unpaid.outcome).toBe('belum_lunas');

    const cancelled = await phase6Tickets.validate('WK-101', 'pok-3', {
      expectedDate: todayKey,
      minMs: 0,
      maxMs: 0,
    });
    expect(cancelled.outcome).toBe('dibatalkan');

    const notFound = await phase6Tickets.validate('WK-99999', 'pok-1', {
      expectedDate: todayKey,
      minMs: 0,
      maxMs: 0,
    });
    expect(notFound.outcome).toBe('tidak_ditemukan');
  });
});
