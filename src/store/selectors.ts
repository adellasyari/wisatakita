import type { Destination, Guide, UserPreferences } from '@/types';

/**
 * Menghitung skor kecocokan destinasi terhadap preferensi wisatawan
 * untuk digunakan sebagai pengurut "Rekomendasi Untukmu" di Beranda.
 */
export function scoreDestinationByPreferences(dest: Destination, prefs?: UserPreferences): number {
  let score = dest.rating * 10 + (dest.verifiedToday ? 6 : 0);
  if (!prefs) return score;

  if (prefs.categories.includes(dest.category)) score += 28;

  if (prefs.favoriteTags?.includes('Trivia Budaya & Sejarah') && dest.culturalTrivia.length > 0) {
    score += 12;
  }
  if (prefs.favoriteTags?.includes('Wisata Ramah Anak') && dest.roadDifficulty === 'mudah') {
    score += 14;
  }
  if (prefs.favoriteTags?.includes('Spot Fotografi Alam') && dest.rating >= 4.7) {
    score += 10;
  }

  if (prefs.needs.includes('bebas_pungli') && dest.bebasPungliPercentage >= 95) score += 15;
  if (prefs.needs.includes('akses_mobil') && dest.roadDifficulty === 'mudah') score += 12;
  if (prefs.needs.includes('sinyal_stabil') && dest.blankSpotPoints.length === 0) score += 10;
  if (prefs.needs.includes('ramah_anak') && dest.roadDifficulty !== 'menantang') score += 10;

  if (prefs.travelNeeds?.includes('peta_offline') && dest.roadSegments.length > 0) score += 8;
  if (prefs.travelNeeds?.includes('kondisi_jalan_sinyal')) score += 6;

  if (prefs.travelStyle === 'keluarga' && dest.roadDifficulty === 'mudah') score += 14;
  if (prefs.travelStyle === 'petualang' && dest.roadDifficulty !== 'mudah') score += 10;
  if (prefs.travelStyle === 'santai' && dest.roadDifficulty !== 'menantang') score += 8;

  return score;
}

export function selectRecommendedDestinations(
  destinations: Destination[],
  prefs?: UserPreferences,
): Array<Destination & { matchScore: number }> {
  return destinations
    .filter((d) => d.status === 'tayang')
    .map((dest) => ({
      ...dest,
      matchScore: Math.round(scoreDestinationByPreferences(dest, prefs)),
    }))
    .sort((a, b) => b.matchScore - a.matchScore);
}

export interface GuideRecommendationContext {
  destinationId?: string;
  visitDate?: string;
  visitorCount?: number;
  prefs?: UserPreferences;
  isPremiumUser?: boolean;
}

export type RecommendedGuide = Guide & {
  matchScore: number;
  matchReason: string;
  isAvailableOnDate: boolean;
};

/**
 * Menghitung skor rekomendasi pemandu lokal berdasarkan destinasi, ketersediaan tanggal,
 * kapasitas rombongan, preferensi wisatawan, dan reputasi rating.
 */
export function selectRecommendedGuides(
  guides: Guide[],
  ctx: GuideRecommendationContext = {},
): RecommendedGuide[] {
  const { destinationId, visitDate, visitorCount = 2, prefs, isPremiumUser } = ctx;

  return guides
    .filter((g) => g.verificationStatus === 'disetujui')
    .map((guide) => {
      let score = guide.rating * 8 + Math.min(guide.reviewCount / 10, 5);
      const reasons: string[] = [];

      const matchesDest = Boolean(destinationId && guide.destinationIds.includes(destinationId));
      if (matchesDest) {
        score += 42;
        reasons.push('Menguasai rute lokasi ini');
      }

      const fitsGroup = guide.maxGroupSize >= visitorCount;
      if (fitsGroup) {
        score += 22;
      } else {
        score -= 25;
      }

      const isAvailableOnDate = !visitDate || !guide.unavailableDates.includes(visitDate);
      if (visitDate) {
        if (isAvailableOnDate) {
          score += 18;
          if (!matchesDest) reasons.push('Tersedia di tanggal pilihan');
        } else {
          score -= 35;
        }
      }

      if (guide.isPriorityPartner && (isPremiumUser || prefs?.travelNeeds?.includes('butuh_pemandu'))) {
        score += 14;
        reasons.push('Pemandu prioritas terverifikasi');
      }

      if (
        prefs?.travelStyle === 'keluarga' &&
        (guide.specialty?.toLowerCase().includes('keluarga') || guide.maxGroupSize >= 6)
      ) {
        score += 10;
        if (reasons.length === 0) reasons.push('Ramah rombongan keluarga');
      } else if (
        prefs?.favoriteTags?.includes('Spot Fotografi Alam') &&
        guide.specialty?.toLowerCase().includes('foto')
      ) {
        score += 10;
        if (reasons.length === 0) reasons.push('Ahli spot fotografi');
      } else if (
        prefs?.favoriteTags?.includes('Trivia Budaya & Sejarah') &&
        guide.specialty?.toLowerCase().includes('budaya')
      ) {
        score += 10;
        if (reasons.length === 0) reasons.push('Kaya wawasan budaya lokal');
      }

      const matchReason =
        reasons[0] ??
        (guide.rating >= 4.8
          ? 'Rating tertinggi di Jawa Timur'
          : `${guide.experienceYears} thn pengalaman lapangan`);

      return {
        ...guide,
        matchScore: Math.round(score),
        matchReason,
        isAvailableOnDate,
      };
    })
    .sort((a, b) => b.matchScore - a.matchScore);
}

