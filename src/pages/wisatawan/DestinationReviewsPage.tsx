import {
  Badge,
  Button,
  Card,
  Chip,
  EmptyState,
  ErrorState,
  RatingStars,
  SegmentedControl,
  Skeleton,
  TopBar,
} from '@/components/ui';
import { useSafeBack } from '@/hooks/useSafeBack';
import { formatDateId } from '@/lib/format';
import { computeHtmAccuracyStats, evaluateBebasPungliBadge } from '@/lib/trustUtils';
import { reviews as reviewsService } from '@/services';
import { useAppStore } from '@/store/useAppStore';
import { useAuthStore } from '@/store/useAuthStore';
import type { Review } from '@/types';
import { ArrowLeft, MessageSquare, ShieldAlert, ShieldCheck, Star, ThumbsUp } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

export function DestinationReviewsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const safeBack = useSafeBack(id ? `/destinasi/${id}` : '/jelajah');
  const user = useAuthStore((s) => s.currentUser);

  const destinations = useAppStore((s) => s.destinations);
  const allReviews = useAppStore((s) => s.reviews);
  const allReports = useAppStore((s) => s.extortionReports);
  const settings = useAppStore((s) => s.settings);

  const destination = useMemo(
    () => destinations.find((d) => d.id === id),
    [destinations, id],
  );

  const [selectedStar, setSelectedStar] = useState<number>(0);
  const [extortionOnly, setExtortionOnly] = useState(false);
  const [withPhotoOnly, setWithPhotoOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'terbaru' | 'membantu'>('terbaru');

  const [items, setItems] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);

  const loadList = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const list = await reviewsService.listByDestination(id, {
        minStar: selectedStar || undefined,
        extortionOnly,
        withPhotoOnly,
        sortBy,
      });
      setItems(list);
    } finally {
      setLoading(false);
    }
  }, [extortionOnly, id, selectedStar, sortBy, withPhotoOnly]);

  useEffect(() => {
    void loadList();
  }, [loadList]);

  const destAllReviews = useMemo(
    () => allReviews.filter((r) => r.destinationId === id),
    [allReviews, id],
  );

  const accuracyStats = useMemo(
    () =>
      id
        ? computeHtmAccuracyStats(allReviews, id, destination?.bebasPungliPercentage ?? 100)
        : null,
    [allReviews, destination?.bebasPungliPercentage, id],
  );

  const badgeEval = useMemo(
    () =>
      id
        ? evaluateBebasPungliBadge(allReports, id, settings.extortionThresholdCount)
        : null,
    [allReports, id, settings.extortionThresholdCount],
  );

  const breakdown = useMemo(() => {
    if (destAllReviews.length === 0) {
      return {
        avgOverall: destination?.rating ?? 4.5,
        avgService: 0,
        avgAccess: 0,
        avgCleanliness: 0,
        distribution: [5, 4, 3, 2, 1].map((s) => ({ star: s, count: 0, pct: 0 })),
      };
    }
    const avg = (fn: (r: Review) => number) =>
      Math.round(
        (destAllReviews.reduce((acc, r) => acc + fn(r), 0) / destAllReviews.length) * 10,
      ) / 10;

    return {
      avgOverall: avg((r) => r.overallRating),
      avgService: avg((r) => r.ratingService),
      avgAccess: avg((r) => r.ratingAccess),
      avgCleanliness: avg((r) => r.ratingCleanliness),
      distribution: [5, 4, 3, 2, 1].map((star) => {
        const count = destAllReviews.filter((r) => Math.round(r.overallRating) === star).length;
        return {
          star,
          count,
          pct: Math.round((count / destAllReviews.length) * 100),
        };
      }),
    };
  }, [destAllReviews, destination?.rating]);

  const handleToggleHelpful = async (reviewId: string) => {
    if (!user) return;
    const updated = await reviewsService.toggleHelpful(reviewId, user.id);
    setItems((prev) => prev.map((r) => (r.id === reviewId ? updated : r)));
  };

  if (!destination) {
    return (
      <div className="flex flex-1 flex-col bg-canvas">
        <TopBar title="Ulasan & Transparansi" onBack={safeBack} />
        <div className="p-4">
          <ErrorState title="Destinasi Tidak Ditemukan" onRetry={safeBack} retryLabel="Kembali" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col overflow-y-auto bg-canvas pb-8 no-scrollbar">
      <TopBar
        title="Ulasan & Transparansi"
        subtitle={destination.name}
        leftSlot={
          <button
            type="button"
            aria-label="Kembali"
            onClick={safeBack}
            className="inline-flex h-10 w-10 items-center justify-center rounded-pill text-ink hover:bg-slate-100"
          >
            <ArrowLeft className="h-5 w-5" strokeWidth={1.5} />
          </button>
        }
      />

      <div className="space-y-4 px-4 pt-3">
        {/* Rating & Transparency Summary */}
        <Card padding="md" className="space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-display font-extrabold tabular-nums text-ink">
                  {breakdown.avgOverall.toFixed(1).replace('.', ',')}
                </span>
                <span className="text-caption text-muted">/ 5</span>
              </div>
              <div className="mt-1">
                <RatingStars value={breakdown.avgOverall} size="sm" />
              </div>
              <p className="mt-1 text-caption text-muted">
                {destAllReviews.length} ulasan terverifikasi
              </p>
            </div>

            <div className="flex-1 space-y-1">
              {breakdown.distribution.map((row) => (
                <div key={row.star} className="flex items-center gap-2 text-[11px]">
                  <span className="flex w-6 items-center gap-0.5 font-semibold text-ink">
                    {row.star}
                    <Star className="h-2.5 w-2.5 fill-amber-400 text-amber-400" />
                  </span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-ocean"
                      style={{ width: `${row.pct}%` }}
                    />
                  </div>
                  <span className="w-6 text-right tabular-nums text-muted">{row.count}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 border-t border-line/70 pt-3 text-center text-caption">
            <div>
              <p className="text-muted">Pelayanan</p>
              <p className="font-bold tabular-nums text-ink">
                {breakdown.avgService ? breakdown.avgService.toFixed(1).replace('.', ',') : '-'}
              </p>
            </div>
            <div>
              <p className="text-muted">Akses Jalan</p>
              <p className="font-bold tabular-nums text-ink">
                {breakdown.avgAccess ? breakdown.avgAccess.toFixed(1).replace('.', ',') : '-'}
              </p>
            </div>
            <div>
              <p className="text-muted">Kebersihan</p>
              <p className="font-bold tabular-nums text-ink">
                {breakdown.avgCleanliness
                  ? breakdown.avgCleanliness.toFixed(1).replace('.', ',')
                  : '-'}
              </p>
            </div>
          </div>

          {accuracyStats && badgeEval && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-button bg-status-successBg px-3 py-2.5 text-caption font-semibold text-status-successText">
              <span className="flex items-center gap-1.5">
                {badgeEval.hasBebasPungliBadge ? (
                  <ShieldCheck className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                ) : (
                  <ShieldAlert className="h-4 w-4 shrink-0 text-status-warningText" strokeWidth={1.5} />
                )}
                {accuracyStats.accuratePercentage}% biaya sesuai HTM resmi
              </span>
              <Badge variant={badgeEval.hasBebasPungliBadge ? 'success' : 'warning'}>
                {badgeEval.hasBebasPungliBadge
                  ? 'Bebas Pungli'
                  : 'Dalam Evaluasi Pokdarwis'}
              </Badge>
            </div>
          )}
        </Card>

        {/* Sort & Filter Bar */}
        <SegmentedControl<'terbaru' | 'membantu'>
          value={sortBy}
          onChange={setSortBy}
          options={[
            { value: 'terbaru', label: 'Terbaru' },
            { value: 'membantu', label: 'Paling Membantu' },
          ]}
        />

        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
          <Chip
            selected={selectedStar === 0 && !extortionOnly && !withPhotoOnly}
            onClick={() => {
              setSelectedStar(0);
              setExtortionOnly(false);
              setWithPhotoOnly(false);
            }}
          >
            Semua
          </Chip>
          {[5, 4, 3, 2, 1].map((star) => (
            <Chip
              key={star}
              selected={selectedStar === star}
              onClick={() => setSelectedStar((prev) => (prev === star ? 0 : star))}
            >
              {star} Bintang
            </Chip>
          ))}
          <Chip selected={extortionOnly} onClick={() => setExtortionOnly((v) => !v)}>
            Ada pungli saja
          </Chip>
          <Chip selected={withPhotoOnly} onClick={() => setWithPhotoOnly((v) => !v)}>
            Dengan foto
          </Chip>
        </div>

        {/* Review Items */}
        {loading ? (
          <div className="space-y-3">
            <Skeleton className="h-32 w-full" rounded="card" />
            <Skeleton className="h-32 w-full" rounded="card" />
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={<MessageSquare className="h-6 w-6" strokeWidth={1.5} />}
            title="Tidak ada ulasan dengan filter ini"
            description="Ubah filter bintang atau foto untuk melihat ulasan traveler lainnya."
            actionLabel="Reset Filter"
            onAction={() => {
              setSelectedStar(0);
              setExtortionOnly(false);
              setWithPhotoOnly(false);
            }}
          />
        ) : (
          <div className="space-y-3">
            {items.map((rev) => {
              const hasVotedHelpful = user
                ? (rev.helpfulUserIds ?? []).includes(user.id)
                : false;
              return (
                <Card key={rev.id} padding="md" className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-label font-bold text-ink">{rev.userName}</p>
                      <p className="text-[11px] text-muted">
                        {formatDateId(rev.createdAt, 'd MMM yyyy')}
                      </p>
                    </div>
                    <RatingStars value={rev.overallRating} size="sm" />
                  </div>

                  <p className="text-label leading-relaxed text-ink">{rev.comment}</p>

                  {rev.photos && rev.photos.length > 0 && (
                    <div className="flex gap-2 overflow-x-auto pb-1">
                      {rev.photos.map((photo, idx) => (
                        <img
                          key={idx}
                          src={photo}
                          alt={`Foto ulasan ${idx + 1}`}
                          className="h-20 w-24 shrink-0 rounded-button border border-line object-cover"
                        />
                      ))}
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <Badge variant={rev.isFeeAccurate ? 'success' : 'danger'}>
                      {rev.isFeeAccurate ? 'Sesuai HTM Resmi' : 'Melaporkan Pungli'}
                    </Badge>
                    <button
                      type="button"
                      onClick={() => void handleToggleHelpful(rev.id)}
                      className={`inline-flex items-center gap-1.5 rounded-pill border px-3 py-1 text-caption font-semibold transition-colors ${
                        hasVotedHelpful
                          ? 'border-ocean bg-iceblue text-ocean'
                          : 'border-line bg-surface text-muted hover:text-ink'
                      }`}
                    >
                      <ThumbsUp className="h-3.5 w-3.5" strokeWidth={1.5} />
                      <span>Membantu ({rev.helpfulCount ?? 0})</span>
                    </button>
                  </div>

                  {rev.mitraReply && (
                    <div className="rounded-button border border-ocean/20 bg-iceblue/40 p-3 text-caption">
                      <p className="font-bold text-ocean">
                        Balasan Resmi • {rev.mitraReply.authorName}
                      </p>
                      <p className="mt-1 leading-relaxed text-ink">{rev.mitraReply.body}</p>
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        )}

        <Button
          variant="secondary"
          fullWidth
          onClick={() => navigate(`/lapor/baru?dest=${encodeURIComponent(destination.id)}`)}
        >
          Laporkan Pungli / Kendala di Lokasi
        </Button>
      </div>
    </div>
  );
}
