import { calculateDistanceKm, type LatLng } from './geo';
import { computeHtmAccuracyStats, evaluateBebasPungliBadge } from './trustUtils';
import { scoreDestinationByPreferences } from '@/store/selectors';
import type {
  Destination,
  DestinationCategory,
  ExtortionReportRecord,
  Review,
  RoadDifficulty,
  UserPreferences,
} from '@/types';
import { differenceInHours, differenceInMinutes, parseISO } from 'date-fns';

export interface OpenStatusResult {
  isOpen: boolean;
  label: 'Buka' | 'Tutup';
  statusText: string;
}

export function computeDestinationOpenStatus(
  dest: Pick<Destination, 'operationalHours' | 'isPartnerOpenOverride'>,
  now: Date = new Date(),
): OpenStatusResult {
  const { open, close } = dest.operationalHours;
  if (!dest.isPartnerOpenOverride) {
    return {
      isOpen: false,
      label: 'Tutup',
      statusText: 'Tutup sementara oleh Pokdarwis',
    };
  }

  const [openH = 0, openM = 0] = open.split(':').map(Number);
  const [closeH = 23, closeM = 59] = close.split(':').map(Number);
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const openMinutes = openH * 60 + openM;
  const closeMinutes = closeH * 60 + closeM;
  const isOpen = currentMinutes >= openMinutes && currentMinutes <= closeMinutes;

  if (isOpen) {
    return {
      isOpen: true,
      label: 'Buka',
      statusText: `Sedang Buka · ${open}–${close} WIB`,
    };
  }

  return {
    isOpen: false,
    label: 'Tutup',
    statusText: `Tutup · Buka ${open}–${close} WIB`,
  };
}

export function formatRelativeUpdate(isoTimestamp: string, now: Date = new Date()): string {
  const parsed = parseISO(isoTimestamp);
  if (Number.isNaN(parsed.getTime())) return 'Baru diperbarui';

  const mins = Math.max(1, differenceInMinutes(now, parsed));
  if (mins < 60) {
    return `Update ${mins} mnt lalu`;
  }
  const hours = differenceInHours(now, parsed);
  if (hours < 24) {
    return `Update ${hours} jam lalu`;
  }
  const days = Math.floor(hours / 24);
  return `Update ${days} hari lalu`;
}

export interface ComputedDestinationStats {
  averageRating: number;
  reviewCount: number;
  bebasPungliPercentage: number;
  extortionCount: number;
  hasBebasPungliBadge: boolean;
}

export function computeDestinationStats(
  dest: Destination,
  reviews: Review[],
  reports: ExtortionReportRecord[] = [],
  threshold = 3,
): ComputedDestinationStats {
  const matching = reviews.filter((r) => r.destinationId === dest.id);
  const accuracy = computeHtmAccuracyStats(reviews, dest.id, dest.bebasPungliPercentage);
  const badgeEval = evaluateBebasPungliBadge(reports, dest.id, threshold);

  if (matching.length === 0) {
    return {
      averageRating: dest.rating,
      reviewCount: dest.reviewCount,
      bebasPungliPercentage: dest.bebasPungliPercentage,
      extortionCount: dest.extortionReportCount,
      hasBebasPungliBadge: reports.length > 0 ? badgeEval.hasBebasPungliBadge : dest.bebasPungliPercentage >= 85,
    };
  }

  const avg =
    Math.round((matching.reduce((sum, r) => sum + r.overallRating, 0) / matching.length) * 10) / 10;
  const extortionCount = matching.filter((r) => !r.isFeeAccurate).length;

  return {
    averageRating: avg,
    reviewCount: Math.max(dest.reviewCount, matching.length),
    bebasPungliPercentage: accuracy.accuratePercentage,
    extortionCount: Math.max(extortionCount, badgeEval.validReportsLast30Days),
    hasBebasPungliBadge: badgeEval.hasBebasPungliBadge,
  };
}

export function extractTravelTimeEstimate(accessSummary: string): string {
  const match = accessSummary.match(/(?:Sekitar\s+)?(\d+\s*jam(?:\s*\d+\s*menit)?|\d+\s*menit)/i);
  if (match?.[1]) {
    return match[1].replace(/menit/gi, 'mnt');
  }
  return '1 jam 15 mnt';
}

export type ExploreSortOption =
  'paling_cocok' | 'terdekat' | 'htm_termurah' | 'rating_tertinggi' | 'terbaru';

export interface DestinationFilterParams {
  q?: string;
  kategori?: DestinationCategory[];
  kabupaten?: string[];
  hargaMin?: number;
  hargaMax?: number;
  ratingMin?: number;
  medan?: RoadDifficulty[];
  bebasPungli?: boolean;
  bukaSekarang?: boolean;
  urut?: ExploreSortOption;
  userCoords?: LatLng | null;
  now?: Date;
}

export function filterAndSortDestinations(
  destinations: Destination[],
  reviews: Review[],
  params: DestinationFilterParams,
  userPrefs?: UserPreferences,
): Destination[] {
  const q = (params.q ?? '').trim().toLowerCase();
  const now = params.now ?? new Date();

  const filtered = destinations
    .filter((d) => d.status === 'tayang')
    .filter((d) => {
      if (q) {
        const hay = `${d.name} ${d.regency} ${d.district} ${d.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (params.kategori && params.kategori.length > 0 && !params.kategori.includes(d.category)) {
        return false;
      }
      if (
        params.kabupaten &&
        params.kabupaten.length > 0 &&
        !params.kabupaten.includes(d.regency)
      ) {
        return false;
      }
      if (typeof params.hargaMin === 'number' && d.htm.weekday < params.hargaMin) {
        return false;
      }
      if (typeof params.hargaMax === 'number' && d.htm.weekday > params.hargaMax) {
        return false;
      }

      const stats = computeDestinationStats(d, reviews);
      if (typeof params.ratingMin === 'number' && stats.averageRating < params.ratingMin) {
        return false;
      }
      if (params.medan && params.medan.length > 0 && !params.medan.includes(d.roadDifficulty)) {
        return false;
      }
      if (params.bebasPungli && stats.bebasPungliPercentage < 90) {
        return false;
      }
      if (params.bukaSekarang && !computeDestinationOpenStatus(d, now).isOpen) {
        return false;
      }
      return true;
    });

  const sortMode = params.urut ?? 'paling_cocok';

  return [...filtered].sort((a, b) => {
    if (sortMode === 'htm_termurah') {
      return a.htm.weekday - b.htm.weekday;
    }
    if (sortMode === 'rating_tertinggi') {
      return (
        computeDestinationStats(b, reviews).averageRating -
        computeDestinationStats(a, reviews).averageRating
      );
    }
    if (sortMode === 'terbaru') {
      return new Date(b.htm.updatedAt).getTime() - new Date(a.htm.updatedAt).getTime();
    }
    if (sortMode === 'terdekat' && params.userCoords) {
      return (
        calculateDistanceKm(params.userCoords, a.coordinates) -
        calculateDistanceKm(params.userCoords, b.coordinates)
      );
    }
    return (
      scoreDestinationByPreferences(b, userPrefs) - scoreDestinationByPreferences(a, userPrefs)
    );
  });
}
