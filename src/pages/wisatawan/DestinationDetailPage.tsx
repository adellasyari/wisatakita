import { ProgressiveImage } from '@/components/domain/ProgressiveImage';
import {
  Badge,
  BottomSheet,
  Button,
  Card,
  Chip,
  EmptyState,
  ErrorState,
  IconButton,
  RatingStars,
  Skeleton,
  Toggle,
} from '@/components/ui';
import { cn } from '@/lib/cn';
import {
  computeDestinationOpenStatus,
  computeDestinationStats,
  extractTravelTimeEstimate,
  formatRelativeUpdate,
} from '@/lib/destinationUtils';
import { formatCategoryLabel, formatRupiah, formatTimeWib } from '@/lib/format';
import { precacheDestinationTiles } from '@/lib/offlineTiles';
import { computeHtmAccuracyStats, evaluateBebasPungliBadge } from '@/lib/trustUtils';
import { usePremium } from '@/hooks/usePremium';
import { useSafeBack } from '@/hooks/useSafeBack';
import { selectRecommendedGuides } from '@/store/selectors';
import { destinations as destinationsApi, savedDestinations as savedApi } from '@/services';
import { useAppStore } from '@/store/useAppStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useToastStore } from '@/store/useToastStore';
import type { Destination, Review } from '@/types';
import {
  AlertTriangle,
  BookOpen,
  Bookmark,
  Check,
  ChevronLeft,
  Clock,
  Download,
  MapPin,
  Navigation,
  Share2,
  ShieldCheck,
  Sparkles,
  Star,
  UserCheck,
  WifiOff,
} from 'lucide-react';
import { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

const LazyDestinationMap = lazy(() =>
  import('@/components/domain/DestinationMap').then((m) => ({ default: m.DestinationMap })),
);

export function DestinationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const safeBack = useSafeBack('/jelajah');
  const showToast = useToastStore((s) => s.showToast);
  const { canAccessPriorityGuides } = usePremium();

  const user = useAuthStore((s) => s.currentUser);
  const pokdarwisList = useAppStore((s) => s.pokdarwis);
  const allGuides = useAppStore((s) => s.guides);
  const allReviews = useAppStore((s) => s.reviews);
  const allExtortionReports = useAppStore((s) => s.extortionReports);
  const allTriviaArticles = useAppStore((s) => s.triviaArticles);
  const allRoadReports = useAppStore((s) => s.roadReports);
  const settings = useAppStore((s) => s.settings);
  const savedByUserId = useAppStore((s) => s.savedByUserId);
  const offlineIds = useAppStore((s) => s.offlineDestinationIds);
  const markOfflineDestination = useAppStore((s) => s.markOfflineDestination);

  const [destination, setDestination] = useState<Destination | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [trivia, setTrivia] = useState<Destination['culturalTrivia']>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [photoIndex, setPhotoIndex] = useState(0);
  const [downloadProgress, setDownloadProgress] = useState<number | null>(null);

  // All reviews sheet state
  const [reviewsSheetOpen, setReviewsSheetOpen] = useState(false);
  const [minStarFilter, setMinStarFilter] = useState<number>(0);
  const [extortionOnly, setExtortionOnly] = useState(false);

  const userId = user?.id ?? 'usr-wisatawan-1';
  const isSaved = (savedByUserId[userId] ?? []).includes(id ?? '');
  const isSavedOffline = offlineIds.includes(id ?? '');

  const loadDetail = useCallback(async () => {
    if (!id) {
      setNotFound(true);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    setNotFound(false);
    try {
      const [destData, revData, triviaData] = await Promise.all([
        destinationsApi.getById(id),
        destinationsApi.getReviews(id),
        destinationsApi.getTrivia(id),
      ]);
      setDestination(destData);
      setReviews(revData);
      setTrivia(triviaData);
    } catch (err) {
      if (err instanceof Error && err.message.includes('tidak ditemukan')) {
        setNotFound(true);
      } else {
        setError(err instanceof Error ? err.message : 'Gagal memuat detail destinasi.');
      }
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  const filteredModalReviews = useMemo(
    () =>
      reviews
        .filter((r) => (minStarFilter > 0 ? r.overallRating >= minStarFilter : true))
        .filter((r) => (extortionOnly ? !r.isFeeAccurate : true)),
    [extortionOnly, minStarFilter, reviews],
  );

  if (loading) {
    return (
      <div className="flex flex-1 flex-col overflow-hidden bg-canvas">
        <div className="flex items-center px-4 pt-safe py-3">
          <IconButton label="Kembali" variant="surface" onClick={safeBack}>
            <ChevronLeft className="h-5 w-5" strokeWidth={1.5} />
          </IconButton>
        </div>
        <div className="flex-1 space-y-4 px-4">
          <Skeleton className="h-[240px] w-full" rounded="card" />
          <Skeleton className="h-8 w-2/3" />
          <Skeleton className="h-32 w-full" rounded="card" />
          <Skeleton className="h-44 w-full" rounded="card" />
        </div>
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="flex flex-1 flex-col bg-canvas">
        <div className="flex items-center px-4 pt-safe py-3">
          <IconButton label="Kembali" variant="surface" onClick={safeBack}>
            <ChevronLeft className="h-5 w-5" strokeWidth={1.5} />
          </IconButton>
        </div>
        <div className="flex flex-1 flex-col justify-center p-4">
          <EmptyState
            icon={<MapPin className="h-6 w-6" strokeWidth={1.5} />}
            title="Destinasi tidak ditemukan"
            description="Destinasi yang Anda cari tidak tersedia atau telah dihapus dari katalog."
            actionLabel="Jelajah Destinasi Lain"
            onAction={() => navigate('/jelajah')}
          />
        </div>
      </div>
    );
  }

  if (error || !destination) {
    return (
      <div className="flex flex-1 flex-col bg-canvas">
        <div className="flex items-center px-4 pt-safe py-3">
          <IconButton label="Kembali" variant="surface" onClick={safeBack}>
            <ChevronLeft className="h-5 w-5" strokeWidth={1.5} />
          </IconButton>
        </div>
        <div className="flex flex-1 flex-col justify-center p-4">
          <ErrorState
            message={error ?? 'Terjadi gangguan memuat data.'}
            onRetry={() => void loadDetail()}
            retryLabel="Coba lagi"
          />
        </div>
      </div>
    );
  }

  const pokdarwis = pokdarwisList.find((p) => p.id === destination.pokdarwisId);
  const roadReports = allRoadReports.filter((r) => r.destinationId === destination.id);
  const openInfo = computeDestinationOpenStatus(destination);
  const stats = computeDestinationStats(destination, allReviews);
  const htmAccuracy = computeHtmAccuracyStats(
    allReviews,
    destination.id,
    destination.bebasPungliPercentage,
  );
  const badgeEval = evaluateBebasPungliBadge(
    allExtortionReports,
    destination.id,
    settings.extortionThresholdCount,
  );
  const isBebasPungli = badgeEval.hasBebasPungliBadge && htmAccuracy.accuratePercentage >= 70;
  const matchingArticle =
    allTriviaArticles.find((a) => a.destinationId === destination.id) ?? allTriviaArticles[0];
  const hasRoadCaution = destination.roadDifficulty !== 'mudah';
  const hasSignalCaution = destination.blankSpotPoints.length > 0;
  const images = destination.images.length > 0 ? destination.images : [''];
  const recommendedGuides = selectRecommendedGuides(allGuides, {
    destinationId: destination.id,
    prefs: user?.preferences,
    isPremiumUser: canAccessPriorityGuides,
  }).slice(0, 2);

  const handleShare = async () => {
    const shareUrl = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({
          title: `${destination.name} — WisataKita`,
          text: `Cek HTM resmi ${destination.name} (${formatRupiah(destination.htm.weekday)}) di WisataKita.`,
          url: shareUrl,
        });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareUrl);
        showToast({ variant: 'info', title: 'Tautan disalin ke papan klip' });
      }
    } catch {
      showToast({ variant: 'info', title: 'Tautan siap dibagikan' });
    }
  };

  const handleBookmark = async () => {
    const nowSaved = await savedApi.toggle(userId, destination.id);
    showToast({
      variant: nowSaved ? 'success' : 'info',
      title: nowSaved ? 'Disimpan ke Favorit' : 'Dihapus dari Favorit',
    });
  };

  const handleDownloadOffline = async () => {
    if (downloadProgress !== null) return;
    setDownloadProgress(15);
    await precacheDestinationTiles(
      destination.coordinates.lat,
      destination.coordinates.lng,
      (pct) => setDownloadProgress(pct),
    );
    markOfflineDestination(destination.id, true);
    setDownloadProgress(null);
    showToast({
      variant: 'success',
      title: 'Paket Offline Tersimpan',
      description: user?.isPremium
        ? 'Info HTM, peta rute detail, dan tile area siap dibuka tanpa sinyal.'
        : 'Info dasar & rute siap offline. Upgrade Premium untuk kontur jalur lengkap.',
    });
  };

  return (
    <div className="flex flex-1 flex-col overflow-y-auto bg-canvas no-scrollbar">
      {/* Hero Carousel */}
      <div className="relative h-[264px] w-full bg-slate-200">
        <ProgressiveImage
          src={images[photoIndex] ?? ''}
          alt={destination.name}
          containerClassName="h-full w-full"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-900/55 via-transparent to-slate-900/30" />

        {/* Top Floating Buttons */}
        <div className="absolute inset-x-4 top-4 flex items-center justify-between pt-safe">
          <IconButton label="Kembali" variant="surface" onClick={safeBack}>
            <ChevronLeft className="h-5 w-5" strokeWidth={1.5} />
          </IconButton>

          <div className="flex items-center gap-2">
            <IconButton
              label="Bagikan destinasi"
              variant="surface"
              onClick={() => void handleShare()}
            >
              <Share2 className="h-4 w-4" strokeWidth={1.5} />
            </IconButton>
            <IconButton
              label={isSaved ? 'Hapus dari favorit' : 'Simpan destinasi'}
              variant="surface"
              onClick={() => void handleBookmark()}
            >
              <Bookmark
                className={isSaved ? 'h-4 w-4 fill-ocean text-ocean' : 'h-4 w-4'}
                strokeWidth={1.5}
              />
            </IconButton>
          </div>
        </div>

        {/* Bottom Carousel Indicators + Simpan Offline Pill */}
        <div className="absolute inset-x-4 bottom-8 flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            {images.map((_, idx) => (
              <button
                key={idx}
                type="button"
                aria-label={`Foto ${idx + 1}`}
                onClick={() => setPhotoIndex(idx)}
                className={cn(
                  'h-2 rounded-pill transition-all',
                  idx === photoIndex ? 'w-5 bg-surface' : 'w-2 bg-surface/60',
                )}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={() => void handleDownloadOffline()}
            className="tap-feedback inline-flex min-h-[40px] items-center gap-1.5 rounded-pill bg-iceblue px-3.5 text-caption font-bold text-ocean shadow-soft hover:bg-skyaccent/30"
          >
            {downloadProgress !== null ? (
              <span>Mengunduh {downloadProgress}%...</span>
            ) : isSavedOffline ? (
              <>
                <Check className="h-4 w-4" strokeWidth={1.75} />
                <span>Tersimpan Offline</span>
              </>
            ) : (
              <>
                <Download className="h-4 w-4" strokeWidth={1.5} />
                <span>Simpan Offline</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Main Content Sheet */}
      <div className="relative -mt-5 space-y-5 rounded-t-[24px] bg-canvas px-4 pt-5">
        {/* Title & Status Block */}
        <section className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="ice">{formatCategoryLabel(destination.category)}</Badge>
            <Badge variant={openInfo.isOpen ? 'success' : 'danger'}>{openInfo.statusText}</Badge>
          </div>

          <h1 className="text-title font-bold text-ink">{destination.name}</h1>

          <div className="flex flex-wrap items-center gap-3 text-label text-muted">
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-4 w-4 text-ocean" strokeWidth={1.5} />
              {destination.district}, {destination.regency}, Jawa Timur
            </span>
            <span className="inline-flex items-center gap-1 font-semibold text-ink">
              <Star className="h-4 w-4 fill-amber-400 text-amber-400" strokeWidth={1.5} />
              {stats.averageRating.toFixed(1).replace('.', ',')} ({stats.reviewCount} ulasan)
            </span>
          </div>

          <p className="pt-1 text-body leading-relaxed text-muted">{destination.description}</p>
        </section>

        {/* HTM Resmi Terverifikasi Pokdarwis (Ice Blue) */}
        <Card className="space-y-3 border border-iceblue bg-iceblue/55" padding="md">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-ocean">
                HTM Resmi Terverifikasi Pokdarwis
              </p>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span className="text-display font-bold tabular-nums text-ink">
                  {formatRupiah(destination.htm.weekday)}
                </span>
                <span className="text-label text-muted">/ orang</span>
              </div>
              <p className="text-caption text-muted">
                Akhir pekan: {formatRupiah(destination.htm.weekend)} / orang
              </p>
            </div>
            {isBebasPungli ? (
              <Badge variant="success" icon={<ShieldCheck className="h-3 w-3" strokeWidth={1.5} />}>
                Bebas Pungli
              </Badge>
            ) : (
              <Badge
                variant="warning"
                icon={<AlertTriangle className="h-3 w-3" strokeWidth={1.5} />}
              >
                Dalam Pantauan
              </Badge>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2 rounded-button bg-surface p-3 text-label">
            <div>
              <p className="text-caption text-muted">Parkir Motor</p>
              <p className="font-bold tabular-nums text-ink">
                {formatRupiah(destination.htm.parkingMotor)}
              </p>
            </div>
            <div>
              <p className="text-caption text-muted">Parkir Mobil</p>
              <p className="font-bold tabular-nums text-ink">
                {formatRupiah(destination.htm.parkingCar)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-caption text-status-successText font-medium">
            <Clock className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />
            <span>
              Diperbarui {formatRelativeUpdate(destination.htm.updatedAt)} (
              {formatTimeWib(destination.htm.updatedAt)}) oleh{' '}
              {pokdarwis?.name ?? destination.htm.updatedByName}
            </span>
          </div>
        </Card>

        {/* Peta Rute & Kondisi Medan (Crowdsourced) */}
        <Card padding="md" className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-subtitle font-bold text-ink">Peta Rute & Kondisi Medan</h2>
            <span className="text-caption font-semibold text-ocean">
              {extractTravelTimeEstimate(destination.accessSummary)}
            </span>
          </div>

          <button
            type="button"
            onClick={() => navigate(`/destinasi/${destination.id}/peta`)}
            className="relative block h-[160px] w-full overflow-hidden rounded-button border border-line text-left"
            aria-label="Buka peta rute layar penuh"
          >
            <Suspense fallback={<Skeleton className="h-full w-full" />}>
              <LazyDestinationMap destination={destination} interactive={false} />
            </Suspense>
          </button>

          <p className="text-label leading-relaxed text-ink">{destination.accessSummary}</p>

          <div className="flex flex-wrap gap-2 pt-1">
            <Badge
              variant={hasRoadCaution ? 'warning' : 'success'}
              icon={<Navigation className="h-3 w-3" strokeWidth={1.5} />}
            >
              {hasRoadCaution ? 'Jalan Berbatu / Sempit' : 'Aspal Baik'}
            </Badge>
            <Badge
              variant={hasSignalCaution ? 'warning' : 'success'}
              icon={<WifiOff className="h-3 w-3" strokeWidth={1.5} />}
            >
              {hasSignalCaution ? 'Blank Spot Sinyal' : 'Sinyal Stabil'}
            </Badge>
            <Badge variant={isSavedOffline ? 'ice' : 'neutral'}>
              {isSavedOffline ? 'Mode Offline Tersimpan' : 'Mode Offline Tersedia'}
            </Badge>
          </div>

          {destination.partnerRoadNote && (
            <p className="rounded-button border border-ocean/25 bg-iceblue/50 px-3 py-2 text-caption font-medium text-ink">
              <strong className="text-ocean">Info dari Pokdarwis:</strong>{' '}
              {destination.partnerRoadNote}
            </p>
          )}

          {destination.facilities && destination.facilities.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {destination.facilities.map((fac) => (
                <Badge key={fac} variant="neutral">
                  {fac}
                </Badge>
              ))}
            </div>
          )}

          {roadReports[0] && (
            <p className="rounded-button bg-canvas px-3 py-2 text-caption text-muted">
              Update dari traveler ({roadReports[0].userName}): &ldquo;{roadReports[0].note}&rdquo;
            </p>
          )}

          <Button
            variant="secondary"
            fullWidth
            onClick={() => navigate(`/destinasi/${destination.id}/peta`)}
            leftIcon={<MapPin className="h-4 w-4" strokeWidth={1.5} />}
          >
            Buka Peta Layar Penuh
          </Button>
        </Card>

        {/* Trivia Budaya & Cerita Lokal (#EFF6FF) */}
        {trivia.length > 0 && (
          <Card variant="editorial" padding="md" className="space-y-2">
            <div className="flex items-center gap-2 text-ocean">
              <BookOpen className="h-4 w-4" strokeWidth={1.5} />
              <span className="text-caption font-bold uppercase tracking-wide">
                Trivia Budaya & Cerita Lokal
              </span>
            </div>
            <h3 className="text-body font-bold text-ink">{trivia[0]?.title}</h3>
            <p className="line-clamp-2 text-label leading-relaxed text-muted">{trivia[0]?.body}</p>
            <button
              type="button"
              onClick={() =>
                navigate(
                  matchingArticle ? `/komunitas/artikel/${matchingArticle.id}` : '/komunitas',
                )
              }
              className="text-caption font-bold text-ocean hover:underline"
            >
              Baca Selengkapnya
            </button>
          </Card>
        )}

        {/* Rekomendasi Pemandu Lokal untuk Destinasi Ini */}
        {recommendedGuides.length > 0 && (
          <section className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Sparkles className="h-4 w-4 text-ocean" strokeWidth={1.75} />
                <h2 className="text-subtitle font-bold text-ink">Rekomendasi Pemandu Lokal</h2>
              </div>
              <button
                type="button"
                onClick={() => navigate(`/pemandu?dest=${encodeURIComponent(destination.id)}`)}
                className="text-caption font-bold text-ocean hover:underline"
              >
                Lihat semua
              </button>
            </div>
            <div className="space-y-2">
              {recommendedGuides.map((guide) => (
                <Card key={guide.id} padding="sm" className="flex items-center gap-3">
                  <ProgressiveImage
                    src={guide.avatarUrl}
                    alt={guide.name}
                    containerClassName="h-12 w-12 shrink-0 rounded-card"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <p className="truncate text-label font-bold text-ink">{guide.name}</p>
                      <UserCheck className="h-3.5 w-3.5 shrink-0 text-ocean" strokeWidth={1.75} />
                    </div>
                    <p className="truncate text-[11px] font-medium text-ocean">
                      {guide.matchReason} · ★ {guide.rating.toFixed(1).replace('.', ',')}
                    </p>
                    <p className="text-caption font-semibold tabular-nums text-ink">
                      {formatRupiah(guide.pricePerDay)}
                      <span className="font-normal text-muted"> / trip</span>
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() =>
                      navigate(
                        `/pesan?dest=${encodeURIComponent(destination.id)}&guideId=${encodeURIComponent(guide.id)}`,
                      )
                    }
                  >
                    Pilih
                  </Button>
                </Card>
              ))}
            </div>
          </section>
        )}

        {/* Ulasan & Transparansi Biaya */}
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-subtitle font-bold text-ink">Ulasan & Transparansi Biaya</h2>
              <p className="text-caption font-semibold text-status-successText">
                {htmAccuracy.accuratePercentage}% pengunjung menyatakan biaya sesuai HTM resmi
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate(`/destinasi/${destination.id}/ulasan`)}
              className="text-caption font-bold text-ocean hover:underline"
            >
              Lihat semua
            </button>
          </div>

          {reviews.length === 0 ? (
            <Card padding="md">
              <p className="text-label text-muted">
                Belum ada ulasan tertulis untuk destinasi ini.
              </p>
            </Card>
          ) : (
            <div className="space-y-2.5">
              {reviews.slice(0, 2).map((rev) => (
                <Card key={rev.id} padding="md" className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-iceblue text-caption font-bold text-ocean">
                        {rev.userName.slice(0, 2).toUpperCase()}
                      </span>
                      <div>
                        <p className="text-label font-bold text-ink">{rev.userName}</p>
                        <p className="text-[11px] font-medium text-status-successText">
                          Kunjungan Terverifikasi
                        </p>
                      </div>
                    </div>
                    <RatingStars value={rev.overallRating} size="sm" />
                  </div>
                  <p className="text-label text-muted">{rev.comment}</p>
                  <Badge variant={rev.isFeeAccurate ? 'success' : 'danger'}>
                    {rev.isFeeAccurate ? 'Sesuai HTM Resmi' : 'Melaporkan Pungli'}
                  </Badge>
                </Card>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={() => navigate(`/lapor/baru?dest=${encodeURIComponent(destination.id)}`)}
            className="text-caption font-semibold text-muted underline-offset-2 hover:text-status-dangerText hover:underline"
          >
            Laporkan Pungli / Kendala di Lokasi
          </button>
        </section>
      </div>

      {/* Sticky Bottom Action Bar */}
      <div className="sticky bottom-0 z-30 border-t border-line bg-surface px-4 py-3 pb-safe shadow-sheet">
        <div className="flex items-center justify-between gap-2.5">
          <div className="shrink-0">
            <p className="text-[11px] font-medium text-muted">HTM Resmi</p>
            <p className="text-subtitle font-bold tabular-nums text-ink">
              {formatRupiah(destination.htm.weekday)}
            </p>
          </div>
          <div className="flex flex-1 gap-2">
            <Button
              variant="outline"
              size="sm"
              className="flex-1"
              onClick={() => navigate(`/pemandu?dest=${encodeURIComponent(destination.id)}`)}
            >
              Pilih Pemandu
            </Button>
            <Button
              variant="primary"
              size="sm"
              className="flex-[1.3]"
              onClick={() => navigate(`/pesan?dest=${encodeURIComponent(destination.id)}`)}
            >
              Pesan Tiket Digital
            </Button>
          </div>
        </div>
      </div>

      {/* All Reviews Modal Sheet */}
      <BottomSheet
        open={reviewsSheetOpen}
        onClose={() => setReviewsSheetOpen(false)}
        title={`Semua Ulasan (${reviews.length})`}
      >
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {[0, 5, 4, 3].map((star) => (
              <Chip
                key={star}
                selected={minStarFilter === star}
                onClick={() => setMinStarFilter(star)}
              >
                {star === 0 ? 'Semua Bintang' : `${star} Bintang+`}
              </Chip>
            ))}
          </div>

          <Toggle
            label="Hanya laporan ada pungli"
            checked={extortionOnly}
            onChange={setExtortionOnly}
          />

          <div className="space-y-2.5">
            {filteredModalReviews.length === 0 ? (
              <p className="py-6 text-center text-label text-muted">
                Tidak ada ulasan dengan filter ini.
              </p>
            ) : (
              filteredModalReviews.map((rev) => (
                <Card key={rev.id} padding="md" className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-label font-bold text-ink">{rev.userName}</span>
                    <RatingStars value={rev.overallRating} size="sm" />
                  </div>
                  <p className="text-label text-muted">{rev.comment}</p>
                  <Badge variant={rev.isFeeAccurate ? 'success' : 'danger'}>
                    {rev.isFeeAccurate ? 'Sesuai HTM' : 'Ada Pungli'}
                  </Badge>
                </Card>
              ))
            )}
          </div>
        </div>
      </BottomSheet>
    </div>
  );
}
