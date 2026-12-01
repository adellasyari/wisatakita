import { ProgressiveImage } from '@/components/domain/ProgressiveImage';
import {
  Badge,
  BottomSheet,
  Button,
  Card,
  Chip,
  EmptyState,
  ErrorState,
  Input,
  Skeleton,
  TopBar,
} from '@/components/ui';
import { formatRupiah } from '@/lib/format';
import {
  guides as guidesService,
  type GuideCapacityFilter,
} from '@/services';
import { usePremium } from '@/hooks/usePremium';
import { useSafeBack } from '@/hooks/useSafeBack';
import { selectRecommendedGuides } from '@/store/selectors';
import { useAppStore } from '@/store/useAppStore';
import { useAuthStore } from '@/store/useAuthStore';
import type { Guide } from '@/types';
import {
  Award,
  ChevronDown,
  Globe,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';

type ActiveSheet = 'gender' | 'language' | 'capacity' | null;

const PAGE_SIZE = 6;

const LANGUAGE_OPTIONS = ['Semua', 'Indonesia', 'Jawa', 'Inggris', 'Mandarin'];

const CAPACITY_OPTIONS: Array<{ value: GuideCapacityFilter; label: string }> = [
  { value: 'semua', label: 'Semua Kapasitas' },
  { value: '1-5', label: '1–5 Orang' },
  { value: '6-8', label: '6–8 Orang' },
  { value: '9+', label: '9+ Orang' },
];

export function GuidesDirectoryPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const destIdParam = searchParams.get('dest') ?? '';
  const safeBack = useSafeBack(destIdParam ? `/destinasi/${destIdParam}` : '/beranda');

  const { canAccessPriorityGuides } = usePremium();
  const user = useAuthStore((s) => s.currentUser);
  const destinations = useAppStore((s) => s.destinations);
  const allGuides = useAppStore((s) => s.guides);

  const [query, setQuery] = useState('');
  const [gender, setGender] = useState<'L' | 'P' | 'semua'>('semua');
  const [language, setLanguage] = useState<string>('Semua');
  const [capacity, setCapacity] = useState<GuideCapacityFilter>('semua');
  const [priorityOnly, setPriorityOnly] = useState(false);
  const [activeSheet, setActiveSheet] = useState<ActiveSheet>(null);

  const [page, setPage] = useState(1);
  const [items, setItems] = useState<Guide[]>([]);
  const [total, setTotal] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sentinelRef = useRef<HTMLDivElement | null>(null);

  const selectedDestination = useMemo(
    () => destinations.find((d) => d.id === destIdParam) ?? null,
    [destIdParam, destinations],
  );

  const recommendedGuides = useMemo(
    () =>
      selectRecommendedGuides(allGuides, {
        destinationId: destIdParam || undefined,
        prefs: user?.preferences,
        isPremiumUser: canAccessPriorityGuides,
      }).slice(0, 3),
    [allGuides, canAccessPriorityGuides, destIdParam, user?.preferences],
  );

  const fetchGuides = useCallback(
    async (targetPage: number, append: boolean) => {
      try {
        setError(null);
        if (append) {
          setLoadingMore(true);
        } else {
          setLoading(true);
        }

        const res = await guidesService.list({
          q: query,
          gender,
          language,
          capacity,
          priorityOnly,
          isPremiumUser: canAccessPriorityGuides,
          destinationId: destIdParam || undefined,
          page: targetPage,
          pageSize: PAGE_SIZE,
        });

        setItems(res.items);
        setTotal(res.total);
        setHasMore(res.hasMore);
        setPage(targetPage);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Gagal memuat daftar pemandu.');
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [canAccessPriorityGuides, capacity, destIdParam, gender, language, priorityOnly, query],
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetchGuides(1, false);
    }, 180);
    return () => window.clearTimeout(timer);
  }, [fetchGuides]);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || !hasMore || loading || loadingMore) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          void fetchGuides(page + 1, true);
        }
      },
      { rootMargin: '120px' },
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [fetchGuides, hasMore, loading, loadingMore, page]);

  const handleResetFilters = () => {
    setQuery('');
    setGender('semua');
    setLanguage('Semua');
    setCapacity('semua');
    setPriorityOnly(false);
    if (destIdParam) {
      const next = new URLSearchParams(searchParams);
      next.delete('dest');
      setSearchParams(next);
    }
  };

  const hasActiveFilter =
    Boolean(query.trim()) ||
    gender !== 'semua' ||
    language !== 'Semua' ||
    capacity !== 'semua' ||
    priorityOnly ||
    Boolean(destIdParam);

  const genderLabel =
    gender === 'L' ? 'Laki-laki' : gender === 'P' ? 'Perempuan' : 'Gender';
  const languageLabel = language === 'Semua' ? 'Bahasa' : language;
  const capacityLabel =
    CAPACITY_OPTIONS.find((opt) => opt.value === capacity)?.label ?? 'Kapasitas';

  return (
    <div className="min-h-full bg-canvas pb-6">
      <TopBar
        title="Pilih Pemandu Lokal"
        subtitle="Profil transparan & terverifikasi desa wisata"
        largeTitle
        onBack={safeBack}
      />

      <div className="space-y-4 px-4 pt-3">
        {/* Search Input */}
        <Input
          placeholder="Cari nama pemandu, kabupaten, atau keahlian..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          leftIcon={<Search className="h-4 w-4" strokeWidth={1.5} />}
          rightSlot={
            query ? (
              <button
                type="button"
                aria-label="Hapus pencarian"
                onClick={() => setQuery('')}
                className="rounded-pill p-1 text-muted hover:text-ink"
              >
                <X className="h-4 w-4" strokeWidth={1.5} />
              </button>
            ) : undefined
          }
        />

        {/* Optional destination context banner */}
        {selectedDestination && (
          <div className="flex items-center justify-between gap-2 rounded-button border border-ocean/25 bg-iceblue/60 px-3 py-2 text-caption">
            <span className="font-medium text-ink">
              Menampilkan pemandu untuk{' '}
              <strong className="font-bold text-ocean">{selectedDestination.name}</strong>
            </span>
            <button
              type="button"
              onClick={() => {
                const next = new URLSearchParams(searchParams);
                next.delete('dest');
                setSearchParams(next);
              }}
              className="font-semibold text-ocean hover:underline"
            >
              Tampilkan Semua
            </button>
          </div>
        )}

        {/* Filter Chips */}
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
          <Chip
            selected={gender !== 'semua'}
            onClick={() => setActiveSheet('gender')}
            icon={<ChevronDown className="h-3.5 w-3.5" strokeWidth={1.5} />}
          >
            {genderLabel}
          </Chip>

          <Chip
            selected={language !== 'Semua'}
            onClick={() => setActiveSheet('language')}
            icon={<Globe className="h-3.5 w-3.5" strokeWidth={1.5} />}
          >
            {languageLabel}
          </Chip>

          <Chip
            selected={capacity !== 'semua'}
            onClick={() => setActiveSheet('capacity')}
            icon={<Users className="h-3.5 w-3.5" strokeWidth={1.5} />}
          >
            {capacity === 'semua' ? 'Kapasitas' : capacityLabel}
          </Chip>

          <Chip
            selected={priorityOnly}
            onClick={() => setPriorityOnly((v) => !v)}
            icon={<Award className="h-3.5 w-3.5" strokeWidth={1.5} />}
          >
            Prioritas Premium
          </Chip>
        </div>

        {/* Recommended Guides Strip */}
        {!loading && !error && recommendedGuides.length > 0 && !query.trim() && (
          <section className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Sparkles className="h-4 w-4 text-ocean" strokeWidth={1.75} />
                <h2 className="text-label font-bold text-ink">
                  Rekomendasi Pemandu Untukmu
                </h2>
              </div>
              <Badge variant="ice">
                {selectedDestination ? 'Sesuai Lokasi' : 'Pilihan Terbaik'}
              </Badge>
            </div>
            <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-1">
              {recommendedGuides.map((guide) => (
                <Card
                  key={`rec-${guide.id}`}
                  variant="editorial"
                  padding="sm"
                  className="flex w-[248px] shrink-0 flex-col justify-between gap-2.5 border border-iceblue"
                >
                  <div className="flex items-start gap-2.5">
                    <ProgressiveImage
                      src={guide.avatarUrl}
                      alt={guide.name}
                      containerClassName="h-12 w-12 shrink-0 rounded-card"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-label font-bold text-ink">{guide.name}</p>
                      <p className="truncate text-[11px] font-medium text-ocean">
                        {guide.matchReason}
                      </p>
                      <div className="mt-0.5 flex items-center gap-1.5 text-caption text-ink">
                        <Star
                          className="h-3 w-3 fill-amber-400 text-amber-400"
                          strokeWidth={1.5}
                        />
                        <span className="font-semibold">
                          {guide.rating.toFixed(1).replace('.', ',')}
                        </span>
                        <span className="text-muted">· Maks. {guide.maxGroupSize} org</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2 border-t border-line/70 pt-2">
                    <span className="whitespace-nowrap text-caption font-bold tabular-nums text-ink">
                      {formatRupiah(guide.pricePerDay)}
                      <span className="font-normal text-muted">/trip</span>
                    </span>
                    <Button
                      size="sm"
                      variant="primary"
                      className="shrink-0 whitespace-nowrap"
                      onClick={() => {
                        const qs = new URLSearchParams({ guideId: guide.id });
                        const targetDest = destIdParam || guide.destinationIds[0] || '';
                        if (targetDest) qs.set('dest', targetDest);
                        navigate(`/pesan?${qs.toString()}`);
                      }}
                    >
                      Pilih
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          </section>
        )}

        {/* Summary & Reset */}
        <div className="flex items-center justify-between text-caption text-muted">
          <span>
            {loading
              ? 'Mencari pemandu lokal...'
              : `${total} pemandu lokal terverifikasi tersedia`}
          </span>
          {hasActiveFilter && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="font-semibold text-ocean hover:underline"
            >
              Reset filter
            </button>
          )}
        </div>

        {/* Directory List */}
        {error ? (
          <ErrorState
            message={error}
            onRetry={() => void fetchGuides(1, false)}
          />
        ) : loading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, idx) => (
              <Card key={idx} padding="md" className="space-y-3">
                <div className="flex gap-3">
                  <Skeleton className="h-16 w-16 shrink-0" rounded="card" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-2/3" />
                    <Skeleton className="h-3 w-1/2" />
                    <Skeleton className="h-3 w-3/4" />
                  </div>
                </div>
                <Skeleton className="h-10 w-full" />
              </Card>
            ))}
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={<UserCheck className="h-7 w-7" strokeWidth={1.5} />}
            title="Belum ada pemandu yang cocok"
            description="Coba ubah filter gender, bahasa, atau kapasitas grup untuk melihat pemandu desa lainnya."
            actionLabel="Reset Filter"
            onAction={handleResetFilters}
          />
        ) : (
          <div className="space-y-3">
            {items.map((guide) => {
              const genderText = guide.gender === 'L' ? 'Laki-laki' : 'Perempuan';
              return (
                <Card
                  key={guide.id}
                  padding="md"
                  className="space-y-3 transition-shadow hover:shadow-soft"
                >
                  <button
                    type="button"
                    onClick={() =>
                      navigate(
                        destIdParam
                          ? `/pemandu/${guide.id}?dest=${encodeURIComponent(destIdParam)}`
                          : `/pemandu/${guide.id}`,
                      )
                    }
                    className="flex w-full items-start gap-3 text-left"
                  >
                    <ProgressiveImage
                      src={guide.avatarUrl}
                      alt={guide.name}
                      containerClassName="h-16 w-16 shrink-0 rounded-card"
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="truncate text-subtitle font-bold text-ink">
                            {guide.name}
                          </h3>
                          <p className="text-caption text-muted">{guide.regency}</p>
                        </div>
                        <Badge
                          variant="success"
                          icon={<ShieldCheck className="h-3 w-3" strokeWidth={1.5} />}
                        >
                          Terverifikasi
                        </Badge>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-caption text-ink">
                        <span className="inline-flex items-center gap-1 font-semibold">
                          <Star
                            className="h-3.5 w-3.5 fill-amber-400 text-amber-400"
                            strokeWidth={1.5}
                          />
                          {guide.rating.toFixed(1).replace('.', ',')}
                        </span>
                        <span className="text-muted">({guide.reviewCount} trip)</span>
                        <span className="text-slate-300">•</span>
                        <span className="text-muted">{guide.experienceYears} thn pengalaman</span>
                      </div>

                      {guide.specialty && (
                        <p className="truncate text-caption font-medium text-ocean">
                          Spesialisasi: {guide.specialty}
                        </p>
                      )}
                    </div>
                  </button>

                  {/* Spec Tags */}
                  <div className="flex flex-wrap gap-1.5">
                    <Badge variant="neutral">{genderText}</Badge>
                    <Badge variant="neutral">Maks. {guide.maxGroupSize} org</Badge>
                    {guide.languages.map((lang) => (
                      <Badge key={lang} variant="ice">
                        {lang}
                      </Badge>
                    ))}
                  </div>

                  {/* Rate & Booking CTA */}
                  <div className="flex items-center justify-between gap-2 border-t border-line/70 pt-3">
                    <div className="min-w-0">
                      <p className="whitespace-nowrap text-[11px] font-medium text-muted">
                        Tarif Resmi Pokdarwis
                      </p>
                      <p className="whitespace-nowrap text-subtitle font-bold tabular-nums text-ink">
                        {formatRupiah(guide.pricePerDay)}{' '}
                        <span className="text-caption font-normal text-muted">/ trip</span>
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <Button
                        variant="secondary"
                        size="sm"
                        className="whitespace-nowrap"
                        onClick={() =>
                          navigate(
                            destIdParam
                              ? `/pemandu/${guide.id}?dest=${encodeURIComponent(destIdParam)}`
                              : `/pemandu/${guide.id}`,
                          )
                        }
                      >
                        Profil
                      </Button>
                      <Button
                        variant="primary"
                        size="sm"
                        className="whitespace-nowrap"
                        onClick={() => {
                          const qs = new URLSearchParams({ guideId: guide.id });
                          const targetDest = destIdParam || guide.destinationIds[0] || '';
                          if (targetDest) qs.set('dest', targetDest);
                          navigate(`/pesan?${qs.toString()}`);
                        }}
                      >
                        Booking
                      </Button>
                    </div>
                  </div>
                </Card>
              );
            })}

            {hasMore && (
              <div ref={sentinelRef} className="pt-2 text-center">
                <Button
                  variant="secondary"
                  fullWidth
                  loading={loadingMore}
                  onClick={() => void fetchGuides(page + 1, true)}
                >
                  Muat pemandu lainnya
                </Button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Filter Sheets */}
      <BottomSheet
        open={activeSheet === 'gender'}
        onClose={() => setActiveSheet(null)}
        title="Pilih Gender Pemandu"
      >
        <div className="space-y-2 pb-2">
          {(
            [
              { value: 'semua', label: 'Semua Gender' },
              { value: 'L', label: 'Laki-laki' },
              { value: 'P', label: 'Perempuan' },
            ] as const
          ).map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => {
                setGender(option.value);
                setActiveSheet(null);
              }}
              className={`flex w-full items-center justify-between rounded-button border px-4 py-3 text-left text-label font-semibold transition-colors ${
                gender === option.value
                  ? 'border-ocean bg-iceblue text-ocean'
                  : 'border-line bg-surface text-ink hover:bg-canvas'
              }`}
            >
              <span>{option.label}</span>
              {gender === option.value && <span className="text-caption">Dipilih</span>}
            </button>
          ))}
        </div>
      </BottomSheet>

      <BottomSheet
        open={activeSheet === 'language'}
        onClose={() => setActiveSheet(null)}
        title="Bahasa yang Dikuasai"
      >
        <div className="space-y-2 pb-2">
          {LANGUAGE_OPTIONS.map((lang) => (
            <button
              key={lang}
              type="button"
              onClick={() => {
                setLanguage(lang);
                setActiveSheet(null);
              }}
              className={`flex w-full items-center justify-between rounded-button border px-4 py-3 text-left text-label font-semibold transition-colors ${
                language === lang
                  ? 'border-ocean bg-iceblue text-ocean'
                  : 'border-line bg-surface text-ink hover:bg-canvas'
              }`}
            >
              <span>{lang === 'Semua' ? 'Semua Bahasa' : lang}</span>
              {language === lang && <span className="text-caption">Dipilih</span>}
            </button>
          ))}
        </div>
      </BottomSheet>

      <BottomSheet
        open={activeSheet === 'capacity'}
        onClose={() => setActiveSheet(null)}
        title="Kapasitas Rombongan"
      >
        <div className="space-y-2 pb-2">
          {CAPACITY_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => {
                setCapacity(option.value);
                setActiveSheet(null);
              }}
              className={`flex w-full items-center justify-between rounded-button border px-4 py-3 text-left text-label font-semibold transition-colors ${
                capacity === option.value
                  ? 'border-ocean bg-iceblue text-ocean'
                  : 'border-line bg-surface text-ink hover:bg-canvas'
              }`}
            >
              <span>{option.label}</span>
              {capacity === option.value && <span className="text-caption">Dipilih</span>}
            </button>
          ))}
        </div>
      </BottomSheet>
    </div>
  );
}
