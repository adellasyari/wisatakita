import { describe, expect, it } from 'vitest';
import { SEED_DESTINATIONS, SEED_REVIEWS } from '@/data';
import { selectRecommendedDestinations } from '@/store/selectors';
import {
  computeDestinationOpenStatus,
  filterAndSortDestinations,
  formatRelativeUpdate,
} from '../destinationUtils';

describe('computeDestinationOpenStatus', () => {
  it('returns Buka when partner override is true and time is within operational hours', () => {
    const sample = {
      operationalHours: { open: '07:00', close: '17:00' },
      isPartnerOpenOverride: true,
    };
    const midday = new Date('2026-11-27T10:30:00+07:00');
    const result = computeDestinationOpenStatus(sample, midday);
    expect(result.isOpen).toBe(true);
    expect(result.label).toBe('Buka');
  });

  it('returns Tutup when partner override is false even inside operational hours', () => {
    const sample = {
      operationalHours: { open: '07:00', close: '17:00' },
      isPartnerOpenOverride: false,
    };
    const midday = new Date('2026-11-27T10:30:00+07:00');
    const result = computeDestinationOpenStatus(sample, midday);
    expect(result.isOpen).toBe(false);
    expect(result.label).toBe('Tutup');
  });

  it('returns Tutup outside operational hours', () => {
    const sample = {
      operationalHours: { open: '07:00', close: '16:00' },
      isPartnerOpenOverride: true,
    };
    const evening = new Date('2026-11-27T19:00:00+07:00');
    const result = computeDestinationOpenStatus(sample, evening);
    expect(result.isOpen).toBe(false);
    expect(result.label).toBe('Tutup');
  });
});

describe('formatRelativeUpdate', () => {
  it('formats minutes and hours cleanly in Bahasa Indonesia', () => {
    const now = new Date('2026-11-27T08:30:00+07:00');
    expect(formatRelativeUpdate('2026-11-27T08:20:00+07:00', now)).toBe('Update 10 mnt lalu');
    expect(formatRelativeUpdate('2026-11-27T06:30:00+07:00', now)).toBe('Update 2 jam lalu');
  });
});

describe('selectRecommendedDestinations', () => {
  it('ranks destinations matching user category preferences higher', () => {
    const ranked = selectRecommendedDestinations(SEED_DESTINATIONS, {
      travelStyle: 'keluarga',
      categories: ['desa_wisata'],
      needs: ['bebas_pungli', 'akses_mobil'],
      completed: true,
    });
    expect(ranked[0]?.category).toBe('desa_wisata');
  });
});

describe('filterAndSortDestinations', () => {
  it('filters by category and sorts by htm_termurah', () => {
    const result = filterAndSortDestinations(SEED_DESTINATIONS, SEED_REVIEWS, {
      kategori: ['air_terjun'],
      urut: 'htm_termurah',
    });
    expect(result.length).toBeGreaterThan(0);
    expect(result.every((d) => d.category === 'air_terjun')).toBe(true);
    for (let i = 1; i < result.length; i += 1) {
      expect(result[i]!.htm.weekday).toBeGreaterThanOrEqual(result[i - 1]!.htm.weekday);
    }
  });

  it('filters out destinations with extortion below 90% when bebasPungli is true', () => {
    const result = filterAndSortDestinations(SEED_DESTINATIONS, SEED_REVIEWS, {
      bebasPungli: true,
    });
    expect(result.some((d) => d.id === 'dest-7')).toBe(false);
  });
});

