import { ProgressiveImage } from '@/components/domain/ProgressiveImage';
import { Badge, Button, Card, ErrorState, Skeleton, TopBar } from '@/components/ui';
import { usePremium } from '@/hooks/usePremium';
import { useSafeBack } from '@/hooks/useSafeBack';
import { formatRupiah } from '@/lib/format';
import { articles as articlesService } from '@/services';
import { useAppStore } from '@/store/useAppStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useToastStore } from '@/store/useToastStore';
import type { TriviaArticle } from '@/types';
import { ArrowLeft, Bookmark, Clock, Crown, Lock, MapPin, Sparkles } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

export function ArticleDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const safeBack = useSafeBack('/komunitas');
  const user = useAuthStore((s) => s.currentUser);
  const showToast = useToastStore((s) => s.showToast);
  const { canAccessExclusiveContent } = usePremium();

  const destinations = useAppStore((s) => s.destinations);
  const savedArticlesByUserId = useAppStore((s) => s.savedArticlesByUserId);
  const toggleSavedArticle = useAppStore((s) => s.toggleSavedArticle);

  const [article, setArticle] = useState<TriviaArticle | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [readProgress, setReadProgress] = useState(0);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const userId = user?.id ?? 'usr-wisatawan-1';

  const loadArticle = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const found = await articlesService.getById(id);
      setArticle(found);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Artikel tidak ditemukan.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadArticle();
  }, [loadArticle]);

  const relatedDestination = useMemo(
    () =>
      article
        ? destinations.find((d) => d.id === article.destinationId) ?? null
        : null,
    [article, destinations],
  );

  const isSaved = useMemo(() => {
    if (!article) return false;
    return (savedArticlesByUserId[userId] ?? []).includes(article.id);
  }, [article, savedArticlesByUserId, userId]);

  if (loading) {
    return (
      <div className="flex flex-1 flex-col bg-canvas">
        <TopBar title="Artikel Komunitas" onBack={safeBack} />
        <div className="space-y-4 p-4">
          <Skeleton className="h-56 w-full" rounded="card" />
          <Skeleton className="h-8 w-3/4" />
          <Skeleton className="h-32 w-full" />
        </div>
      </div>
    );
  }

  if (error || !article) {
    return (
      <div className="flex flex-1 flex-col bg-canvas">
        <TopBar title="Artikel Komunitas" onBack={safeBack} />
        <div className="p-4">
          <ErrorState message={error ?? 'Artikel tidak ditemukan.'} onRetry={() => void loadArticle()} />
        </div>
      </div>
    );
  }

  const isLocked = Boolean(article.isPremiumOnly && !canAccessExclusiveContent);

  return (
    <div ref={containerRef} className="flex flex-1 flex-col overflow-hidden bg-canvas">
      {/* Thin Top Reading Progress Bar */}
      <div className="shrink-0 z-40 h-1 w-full bg-slate-200/80">
        <div
          className="h-full bg-ocean transition-all duration-150"
          style={{ width: `${readProgress}%` }}
        />
      </div>

      <div
        className="flex-1 overflow-y-auto pb-10 no-scrollbar"
        onScroll={(e) => {
          const el = e.currentTarget;
          const maxScroll = Math.max(1, el.scrollHeight - el.clientHeight);
          setReadProgress(Math.min(100, Math.round((el.scrollTop / maxScroll) * 100)));
        }}
      >
        {/* Hero Photo with Back & Save Buttons */}
      <div className="relative">
        <ProgressiveImage
          src={article.heroImage}
          alt={article.title}
          containerClassName="h-60 w-full"
        />
        <div className="absolute inset-x-0 top-0 flex items-center justify-between p-4">
          <button
            type="button"
            aria-label="Kembali"
            onClick={safeBack}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-surface/90 text-ink shadow-card backdrop-blur-sm"
          >
            <ArrowLeft className="h-5 w-5" strokeWidth={1.5} />
          </button>

          <button
            type="button"
            aria-label={isSaved ? 'Hapus dari tersimpan' : 'Simpan artikel'}
            onClick={() => {
              const added = toggleSavedArticle(userId, article.id);
              showToast({
                variant: 'info',
                title: added ? 'Cerita budaya disimpan' : 'Dihapus dari tersimpan',
              });
            }}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-surface/90 text-ocean shadow-card backdrop-blur-sm"
          >
            <Bookmark
              className={`h-5 w-5 ${isSaved ? 'fill-current' : ''}`}
              strokeWidth={1.5}
            />
          </button>
        </div>
      </div>

      <div className="space-y-4 px-4 pt-4">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="ice">{article.category}</Badge>
          <span className="inline-flex items-center gap-1 text-caption text-muted">
            <Clock className="h-3.5 w-3.5" strokeWidth={1.5} />
            {article.readMinutes} mnt baca
          </span>
        </div>

        <h1 className="text-title font-bold leading-snug text-ink">{article.title}</h1>
        <p className="text-caption font-medium text-ocean">{article.author}</p>

        {/* Locked Premium Overlay OR Full Article Content */}
        {isLocked ? (
          <Card padding="md" className="space-y-3 border border-ocean/25 bg-iceblue/40">
            <p className="text-label leading-relaxed text-ink">{article.excerpt}</p>
            <div className="rounded-button border border-dashed border-ocean/40 bg-surface p-4 text-center">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-iceblue text-ocean">
                <Lock className="h-5 w-5" strokeWidth={1.5} />
              </div>
              <p className="mt-2.5 text-subtitle font-bold text-ink">
                Cerita Budaya & Spot Foto Eksklusif Premium
              </p>
              <p className="mt-1 text-caption text-muted">
                Upgrade ke WisataKita Premium (Rp25.000/bln) untuk membuka titik koordinat foto
                rahasia dan panduan cahaya pagi langsung dari pemandu lokal.
              </p>
              <Button
                variant="primary"
                size="sm"
                className="mt-3"
                leftIcon={<Crown className="h-4 w-4" strokeWidth={1.5} />}
                onClick={() => navigate('/premium')}
              >
                Coba Premium Sekarang
              </Button>
            </div>
          </Card>
        ) : (
          <div className="space-y-4">
            {article.blocks.map((block, idx) => {
              if (block.type === 'quote') {
                return (
                  <blockquote
                    key={idx}
                    className="rounded-card border-l-4 border-ocean bg-surface p-4 shadow-soft"
                  >
                    <p className="text-body italic leading-relaxed text-ink">
                      &ldquo;{block.content}&rdquo;
                    </p>
                    {block.caption && (
                      <p className="mt-2 text-caption font-semibold text-ocean">
                        — {block.caption}
                      </p>
                    )}
                  </blockquote>
                );
              }
              if (block.type === 'image') {
                return (
                  <div key={idx} className="overflow-hidden rounded-card border border-line bg-surface">
                    <ProgressiveImage
                      src={block.content}
                      alt={block.caption ?? article.title}
                      containerClassName="h-48 w-full"
                    />
                    {block.caption && (
                      <p className="px-3 py-2 text-caption text-muted">{block.caption}</p>
                    )}
                  </div>
                );
              }
              return (
                <p key={idx} className="text-body leading-[1.7] text-ink">
                  {block.content}
                </p>
              );
            })}

            {/* Ice Blue Fakta Unik Callout */}
            <Card variant="editorial" padding="md" className="border border-skyaccent/40 bg-iceblue/70">
              <p className="flex items-center gap-1.5 text-caption font-bold uppercase tracking-wide text-ocean">
                <Sparkles className="h-4 w-4" strokeWidth={1.5} />
                Fakta Unik
              </p>
              <p className="mt-1.5 text-label leading-relaxed text-ink">{article.uniqueFact}</p>
            </Card>
          </div>
        )}

        {/* Related Destination Card */}
        {relatedDestination && (
          <Card padding="md" className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <ProgressiveImage
                src={relatedDestination.images[0] ?? ''}
                alt={relatedDestination.name}
                containerClassName="h-14 w-14 shrink-0 rounded-button"
              />
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-wide text-ocean">
                  Destinasi Terkait
                </p>
                <p className="truncate text-label font-bold text-ink">
                  {relatedDestination.name}
                </p>
                <p className="flex items-center gap-1 text-caption text-muted">
                  <MapPin className="h-3 w-3" strokeWidth={1.5} />
                  HTM {formatRupiah(relatedDestination.htm.weekday)}
                </p>
              </div>
            </div>

            <Button
              variant="secondary"
              size="sm"
              onClick={() => navigate(`/destinasi/${relatedDestination.id}`)}
            >
              Lihat Destinasi
            </Button>
          </Card>
        )}
        </div>
      </div>
    </div>
  );
}

