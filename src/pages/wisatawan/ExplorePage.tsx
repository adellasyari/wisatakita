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
  SegmentedControl,
  Select,
  Skeleton,
  Toggle,
} from '@/components/ui';
import { useSafeBack } from '@/hooks/useSafeBack';
import {
  computeDestinationOpenStatus,
  computeDestinationStats,
  filterAndSortDestinations,
  type ExploreSortOption,
} from '@/lib/destinationUtils';
import { formatCategoryLabel, formatRupiah } from '@/lib/format';
import { destinations as destinationsApi } from '@/services';
import { useAppStore } from '@/store/useAppStore';
import { useAuthStore } from '@/store/useAuthStore';
import type { Destination, DestinationCategory, RoadDifficulty } from '@/types';
import { ChevronLeft, Compass, Filter, MapPin, Search, ShieldCheck, Star } from 'lucide-react';
import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';

const LazyDestinationMap = lazy(() =>
  import('@/components/domain/DestinationMap').then((m) => ({ default: m.DestinationMap })),
);

const EXPLORE_FILTER_KEY = 'wisatakita-explore-filter-v1';

interface StoredExploreFilter {
  regencies: string[];
  categories: DestinationCategory[];
  hargaMin: number;
  hargaMax: number;
  ratingMin: number;
  difficulties: RoadDifficulty[];
  bebasPungli: boolean;
  bukaSekarang: boolean;
  urut: ExploreSortOption;
}

const DEFAULT_FILTER: StoredExploreFilter = {
  regencies: [],
  categories: [],
  hargaMin: 0,
  hargaMax: 30000,
  ratingMin: 0,
  difficulties: [],
  bebasPungli: false,
  bukaSekarang: false,
  urut: 'paling_cocok',
};

function readSessionFilter(): StoredExploreFilter {
  try {
    const raw = window.sessionStorage.getItem(EXPLORE_FILTER_KEY);
    if (!raw) return DEFAULT_FILTER;
    return { ...DEFAULT_FILTER, ...(JSON.parse(raw) as Partial<StoredExploreFilter>) };
  } catch {
    return DEFAULT_FILTER;
  }
}

const DIFFICULTY_LABELS: Record<RoadDifficulty, string> = {
  mudah: 'Aspal baik',
  sedang: 'Berbatu',
  menantang: 'Makadam sempit',
};

export function ExplorePage() {
  const navigate = useNavigate();
  const safeBack = useSafeBack('/beranda');
  const [searchParams] = useSearchParams();
  const user = useAuthStore((s) => s.currentUser);
  const allDestinations = useAppStore((s) => s.destinations);
  const allReviews = useAppStore((s) => s.reviews);

  const initialQuery = searchParams.get('q') ?? '';
  const paramKat = searchParams.get('kategori') as DestinationCategory | null;
  const paramKab = searchParams.get('kabupaten');
  const paramUrut = searchParams.get('urut') as ExploreSortOption | null;

  const [filter, setFilter] = useState<StoredExploreFilter>(() => {
    const base = readSessionFilter();
    return {
      ...base,
      categories: paramKat ? [paramKat] : base.categories,
      regencies: paramKab ? [paramKab] : base.regencies,
      urut: paramUrut ?? base.urut,
    };
  });

  const [viewMode, setViewMode] = useState<'daftar' | 'peta'>('daftar');
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);

  const [items, setItems] = useState<Destination[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedMapDestId, setSelectedMapDestId] = useState<string | null>(null);

  const sentinelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    try {
      window.sessionStorage.setItem(EXPLORE_FILTER_KEY, JSON.stringify(filter));
    } catch {
      // Ignore storage errors
    }
  }, [filter]);

  const regencies = useMemo(
    () => Array.from(new Set(allDestinations.map((d) => d.regency))).sort(),
    [allDestinations],
  );

  // Live preview count inside Filter BottomSheet
  const liveMatchCount = useMemo(
    () =>
      filterAndSortDestinations(
        allDestinations,
        allReviews,
        {
          q: initialQuery,
          kategori: filter.categories,
          kabupaten: filter.regencies,
          hargaMin: filter.hargaMin,
          hargaMax: filter.hargaMax,
          ratingMin: filter.ratingMin,
          medan: filter.difficulties,
          bebasPungli: filter.bebasPungli,
          bukaSekarang: filter.bukaSekarang,
          urut: filter.urut,
        },
        user?.preferences,
      ).length,
    [allDestinations, allReviews, filter, initialQuery, user?.preferences],
  );

  const fetchPage = useCallback(
    async (targetPage: number, append: boolean) => {
      if (append) {
        setLoadingMore(true);
      } else {
        setLoading(true);
      }
      setError(null);
      try {
        const res = await destinationsApi.list({
          q: initialQuery,
          kategori: filter.categories,
          kabupaten: filter.regencies,
          hargaMin: filter.hargaMin,
          hargaMax: filter.hargaMax,
          ratingMin: filter.ratingMin,
          medan: filter.difficulties,
          bebasPungli: filter.bebasPungli,
          bukaSekarang: filter.bukaSekarang,
          urut: filter.urut,
          prefs: user?.preferences,
          page: targetPage,
          pageSize: 8,
        });
        setItems((prev) => (append ? [...prev, ...res.items] : res.items));
        setHasMore(res.hasMore);
        setTotalCount(res.total);
        setPage(targetPage);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Gagal memuat daftar destinasi.');
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [filter, initialQuery, user?.preferences],
  );

  useEffect(() => {
    void fetchPage(1, false);
  }, [fetchPage]);

  // Infinite scroll IntersectionObserver
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || !hasMore || loadingMore || loading || viewMode !== 'daftar') return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          void fetchPage(page + 1, true);
        }
      },
      { rootMargin: '120px' },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [fetchPage, hasMore, loading, loadingMore, page, viewMode]);

  const activeFilterCount =
    filter.regencies.length +
    filter.categories.length +
    (filter.hargaMin > 0 || filter.hargaMax < 30000 ? 1 : 0) +
    (filter.ratingMin > 0 ? 1 : 0) +
    filter.difficulties.length +
    (filter.bebasPungli ? 1 : 0) +
    (filter.bukaSekarang ? 1 : 0);

  const toggleArrayValue = <T,>(arr: T[], value: T): T[] =>
    arr.includes(value) ? arr.filter((v) => v !== value) : [...arr, value];

  const resetFilters = () => {
    setFilter(DEFAULT_FILTER);
  };

  const mapDestinations = useMemo(
    () =>
      filterAndSortDestinations(
        allDestinations,
        allReviews,
        {
          q: initialQuery,
          kategori: filter.categories,
          kabupaten: filter.regencies,
          hargaMin: filter.hargaMin,
          hargaMax: filter.hargaMax,
          ratingMin: filter.ratingMin,
          medan: filter.difficulties,
          bebasPungli: filter.bebasPungli,
          bukaSekarang: filter.bukaSekarang,
          urut: filter.urut,
        },
        user?.preferences,
      ),
    [allDestinations, allReviews, filter, initialQuery, user?.preferences],
  );

  const selectedMapDest = mapDestinations.find((d) => d.id === selectedMapDestId);

  return (
    <div className="flex flex-1 flex-col overflow-hidden bg-canvas">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-20 space-y-3 border-b border-line bg-surface px-4 pt-safe pb-3 shadow-soft">
        <div className="flex items-center gap-2 pt-2">
          <IconButton label="Kembali" variant="ghost" onClick={safeBack}>
            <ChevronLeft className="h-5 w-5" strokeWidth={1.5} />
          </IconButton>

          <button
            type="button"
            onClick={() => navigate('/cari')}
            className="flex min-h-[44px] flex-1 items-center gap-2.5 rounded-pill border border-line bg-canvas px-3.5 text-left text-label text-placeholder"
          >
            <Search className="h-4 w-4 shrink-0 text-ocean" strokeWidth={1.5} />
            <span className="truncate text-ink">
              {initialQuery || 'Cari wisata, kabupaten, HTM...'}
            </span>
          </button>

          <IconButton
            label="Filter destinasi"
            variant={activeFilterCount > 0 ? 'ocean' : 'ice'}
            badgeCount={activeFilterCount}
            onClick={() => setFilterSheetOpen(true)}
          >
            <Filter className="h-5 w-5" strokeWidth={1.5} />
          </IconButton>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex-1">
            <SegmentedControl<'daftar' | 'peta'>
              value={viewMode}
              onChange={setViewMode}
              options={[
                { value: 'daftar', label: `Daftar (${totalCount})` },
                { value: 'peta', label: 'Peta' },
              ]}
            />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto no-scrollbar">
        {viewMode === 'daftar' ? (
          <div className="space-y-3 px-4 pt-3 pb-8">
            <div className="flex items-center justify-between gap-2">
              <span className="text-caption font-medium text-muted">
                Menampilkan {items.length} dari {totalCount} destinasi
              </span>
              <select
                aria-label="Urutkan hasil"
                value={filter.urut}
                onChange={(e) =>
                  setFilter((prev) => ({ ...prev, urut: e.target.value as ExploreSortOption }))
                }
                className="rounded-pill border border-line bg-surface px-3 py-1.5 text-caption font-semibold text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-skyaccent"
              >
                <option value="paling_cocok">Urut: Paling cocok</option>
                <option value="terdekat">Urut: Terdekat</option>
                <option value="htm_termurah">Urut: HTM termurah</option>
                <option value="rating_tertinggi">Urut: Rating tertinggi</option>
                <option value="terbaru">Urut: Terbaru diperbarui</option>
              </select>
            </div>

            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3, 4].map((i) => (
                  <Skeleton key={i} className="h-28 w-full" rounded="card" />
                ))}
              </div>
            ) : error ? (
              <ErrorState message={error} onRetry={() => void fetchPage(1, false)} />
            ) : items.length === 0 ? (
              <EmptyState
                icon={<Compass className="h-6 w-6" strokeWidth={1.5} />}
                title="Tidak Ada Destinasi yang Cocok"
                description="Sesuaikan filter kabupaten, rentang HTM, atau kondisi jalan untuk melihat lebih banyak pilihan."
                actionLabel="Reset Filter"
                onAction={resetFilters}
              />
            ) : (
              <>
                {items.map((dest) => {
                  const openInfo = computeDestinationOpenStatus(dest);
                  const stats = computeDestinationStats(dest, allReviews);
                  return (
                    <Link key={dest.id} to={`/destinasi/${dest.id}`} className="block">
                      <Card variant="interactive" padding="sm" className="flex gap-3.5">
                        <ProgressiveImage
                          src={dest.images[0] ?? ''}
                          alt={dest.name}
                          containerClassName="h-[108px] w-[104px] shrink-0 rounded-button"
                        />
                        <div className="flex min-w-0 flex-1 flex-col justify-between">
                          <div>
                            <div className="flex items-start justify-between gap-2">
                              <h3 className="line-clamp-1 text-label font-bold text-ink">
                                {dest.name}
                              </h3>
                              <span className="inline-flex shrink-0 items-center gap-0.5 text-caption font-semibold text-ink">
                                <Star
                                  className="h-3.5 w-3.5 fill-amber-400 text-amber-400"
                                  strokeWidth={1.5}
                                />
                                {stats.averageRating.toFixed(1).replace('.', ',')}
                              </span>
                            </div>
                            <p className="text-caption text-muted">
                              {formatCategoryLabel(dest.category)} · {dest.regency}
                            </p>
                            <div className="mt-1.5 flex flex-wrap gap-1.5">
                              <Badge variant={openInfo.isOpen ? 'success' : 'danger'}>
                                {openInfo.label}
                              </Badge>
                              <Badge variant="neutral">
                                {DIFFICULTY_LABELS[dest.roadDifficulty]}
                              </Badge>
                            </div>
                          </div>

                          <div className="mt-2 flex items-center justify-between border-t border-line pt-2">
                            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-status-successText">
                              <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.5} />
                              {stats.bebasPungliPercentage}% bebas pungli
                            </span>
                            <span className="text-body font-bold tabular-nums text-ocean">
                              {formatRupiah(dest.htm.weekday)}
                            </span>
                          </div>
                        </div>
                      </Card>
                    </Link>
                  );
                })}

                {hasMore && (
                  <div ref={sentinelRef} className="pt-2 text-center">
                    <Button
                      variant="secondary"
                      size="sm"
                      loading={loadingMore}
                      onClick={() => void fetchPage(page + 1, true)}
                    >
                      Muat Destinasi Lainnya
                    </Button>
                  </div>
                )}
              </>
            )}
          </div>
        ) : (
          <div className="relative h-full min-h-[540px]">
            <Suspense fallback={<Skeleton className="h-full w-full" />}>
              <LazyDestinationMap
                destinations={mapDestinations}
                onSelectDestination={(id) => setSelectedMapDestId(id)}
                className="h-full min-h-[540px] w-full"
              />
            </Suspense>

            {selectedMapDest && (
              <div className="absolute inset-x-4 bottom-4 z-[450]">
                <Card padding="sm" className="flex items-center gap-3 shadow-card">
                  <ProgressiveImage
                    src={selectedMapDest.images[0] ?? ''}
                    alt={selectedMapDest.name}
                    containerClassName="h-16 w-16 shrink-0 rounded-button"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-label font-bold text-ink">{selectedMapDest.name}</p>
                    <p className="flex items-center gap-1 text-caption text-muted">
                      <MapPin className="h-3 w-3" strokeWidth={1.5} />
                      <span>{selectedMapDest.regency}</span>
                    </p>
                    <p className="mt-0.5 text-label font-bold text-ocean">
                      {formatRupiah(selectedMapDest.htm.weekday)}
                      <span className="text-[11px] font-normal text-muted"> /orang</span>
                    </p>
                  </div>
                  <Button size="sm" onClick={() => navigate(`/destinasi/${selectedMapDest.id}`)}>
                    Detail
                  </Button>
                </Card>
              </div>
            )}
          </div>
        )}
      </div>

      {/* BottomSheet Filter */}
      <BottomSheet
        open={filterSheetOpen}
        onClose={() => setFilterSheetOpen(false)}
        title="Filter Destinasi"
        footer={
          <div className="flex gap-2">
            <Button variant="outline" fullWidth onClick={resetFilters}>
              Reset
            </Button>
            <Button fullWidth onClick={() => setFilterSheetOpen(false)}>
              Tampilkan {liveMatchCount} hasil
            </Button>
          </div>
        }
      >
        <div className="space-y-5">
          {/* Multi-select Regency */}
          <div className="space-y-2">
            <p className="text-label font-semibold text-ink">Kabupaten / Kota</p>
            <div className="flex flex-wrap gap-1.5">
              {regencies.map((reg) => (
                <Chip
                  key={reg}
                  selected={filter.regencies.includes(reg)}
                  onClick={() =>
                    setFilter((prev) => ({
                      ...prev,
                      regencies: toggleArrayValue(prev.regencies, reg),
                    }))
                  }
                >
                  {reg}
                </Chip>
              ))}
            </div>
          </div>

          {/* Categories */}
          <div className="space-y-2">
            <p className="text-label font-semibold text-ink">Kategori</p>
            <div className="flex flex-wrap gap-1.5">
              {(['air_terjun', 'pantai_rintisan', 'desa_wisata', 'goa_karst'] as const).map(
                (cat) => (
                  <Chip
                    key={cat}
                    selected={filter.categories.includes(cat)}
                    onClick={() =>
                      setFilter((prev) => ({
                        ...prev,
                        categories: toggleArrayValue(prev.categories, cat),
                      }))
                    }
                  >
                    {formatCategoryLabel(cat)}
                  </Chip>
                ),
              )}
            </div>
          </div>

          {/* Dual HTM Range Sliders */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-label font-semibold text-ink">Rentang HTM Resmi</span>
              <span className="text-caption font-bold text-ocean">
                {formatRupiah(filter.hargaMin)} – {formatRupiah(filter.hargaMax)}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="htm-min" className="text-[11px] text-muted">
                  Minimum
                </label>
                <input
                  id="htm-min"
                  type="range"
                  min={0}
                  max={25000}
                  step={5000}
                  value={filter.hargaMin}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setFilter((prev) => ({
                      ...prev,
                      hargaMin: Math.min(val, prev.hargaMax),
                    }));
                  }}
                  className="w-full accent-ocean"
                />
              </div>
              <div>
                <label htmlFor="htm-max" className="text-[11px] text-muted">
                  Maksimum
                </label>
                <input
                  id="htm-max"
                  type="range"
                  min={10000}
                  max={30000}
                  step={5000}
                  value={filter.hargaMax}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setFilter((prev) => ({
                      ...prev,
                      hargaMax: Math.max(val, prev.hargaMin),
                    }));
                  }}
                  className="w-full accent-ocean"
                />
              </div>
            </div>
          </div>

          <Select
            label="Rating Minimum"
            value={String(filter.ratingMin)}
            onChange={(e) => setFilter((prev) => ({ ...prev, ratingMin: Number(e.target.value) }))}
            options={[
              { value: '0', label: 'Semua Rating' },
              { value: '4.3', label: '4,3 ke atas' },
              { value: '4.5', label: '4,5 ke atas' },
              { value: '4.7', label: '4,7 ke atas' },
            ]}
          />

          <div className="space-y-2">
            <p className="text-label font-semibold text-ink">Tingkat Kesulitan Jalan</p>
            <div className="flex flex-wrap gap-1.5">
              {(['mudah', 'sedang', 'menantang'] as const).map((diff) => (
                <Chip
                  key={diff}
                  selected={filter.difficulties.includes(diff)}
                  onClick={() =>
                    setFilter((prev) => ({
                      ...prev,
                      difficulties: toggleArrayValue(prev.difficulties, diff),
                    }))
                  }
                >
                  {DIFFICULTY_LABELS[diff]}
                </Chip>
              ))}
            </div>
          </div>

          <Toggle
            label="Hanya Bebas Pungli (90%+)"
            description="Terverifikasi mayoritas pengunjung sesuai HTM"
            checked={filter.bebasPungli}
            onChange={(val) => setFilter((prev) => ({ ...prev, bebasPungli: val }))}
          />

          <Toggle
            label="Hanya yang Buka Sekarang"
            description="Sesuai jam operasional & status mitra hari ini"
            checked={filter.bukaSekarang}
            onChange={(val) => setFilter((prev) => ({ ...prev, bukaSekarang: val }))}
          />
        </div>
      </BottomSheet>
    </div>
  );
}
