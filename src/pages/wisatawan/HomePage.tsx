import { ProgressiveImage } from '@/components/domain/ProgressiveImage';
import { Badge, Button, Card, Chip, ErrorState, IconButton, Logo, Skeleton } from '@/components/ui';
import {
  computeDestinationOpenStatus,
  computeDestinationStats,
  extractTravelTimeEstimate,
  formatRelativeUpdate,
} from '@/lib/destinationUtils';
import { formatCategoryLabel, formatRupiah } from '@/lib/format';
import { calculateDistanceKm, formatDistanceLabel, type LatLng } from '@/lib/geo';
import { destinations as destinationsApi, savedDestinations as savedApi } from '@/services';
import { usePremium } from '@/hooks/usePremium';
import { selectRecommendedDestinations } from '@/store/selectors';
import { useAppStore } from '@/store/useAppStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useToastStore } from '@/store/useToastStore';
import type { Destination, DestinationCategory } from '@/types';
import { motion } from 'framer-motion';
import {
  Bell,
  Bookmark,
  Compass,
  MapPin,
  Navigation,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

type QuickChipId = 'semua' | 'air_terjun' | 'pantai_rintisan' | 'desa_wisata' | 'bebas_pungli';

const QUICK_CHIPS: Array<{ id: QuickChipId; label: string }> = [
  { id: 'semua', label: 'Semua' },
  { id: 'air_terjun', label: 'Air Terjun' },
  { id: 'pantai_rintisan', label: 'Pantai Rintisan' },
  { id: 'desa_wisata', label: 'Desa Wisata' },
  { id: 'bebas_pungli', label: 'Bebas Pungli' },
];

export function HomePage() {
  const navigate = useNavigate();
  const showToast = useToastStore((s) => s.showToast);
  const user = useAuthStore((s) => s.currentUser);
  const { isPremium } = usePremium();
  const allDestinations = useAppStore((s) => s.destinations);
  const allReviews = useAppStore((s) => s.reviews);
  const allNotifications = useAppStore((s) => s.notifications);
  const savedByUserId = useAppStore((s) => s.savedByUserId);

  const [activeChip, setActiveChip] = useState<QuickChipId>('semua');
  const [listItems, setListItems] = useState<Destination[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);

  // Pull-to-refresh touch tracking
  const pullStartYRef = useRef<number | null>(null);
  const [pullOffset, setPullOffset] = useState(0);

  // Nearby location permission state
  const [locationState, setLocationState] = useState<'prompt' | 'granted' | 'hidden'>('prompt');
  const [userCoords, setUserCoords] = useState<LatLng | null>(null);

  const userId = user?.id ?? 'usr-wisatawan-1';
  const savedIds = useMemo(() => savedByUserId[userId] ?? [], [savedByUserId, userId]);
  const unreadCount = useMemo(
    () => allNotifications.filter((n) => n.userId === user?.id && !n.read).length,
    [allNotifications, user?.id],
  );

  const fetchRecommendations = useCallback(
    async (chip: QuickChipId, isRefresh = false) => {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoadingList(true);
      }
      setError(null);

      try {
        const kategori: DestinationCategory[] | undefined =
          chip === 'air_terjun' || chip === 'pantai_rintisan' || chip === 'desa_wisata'
            ? [chip]
            : undefined;
        const result = await destinationsApi.list({
          kategori,
          bebasPungli: chip === 'bebas_pungli',
          urut: 'paling_cocok',
          prefs: user?.preferences,
          page: 1,
          pageSize: 15,
        });
        setListItems(result.items);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Gagal memuat rekomendasi destinasi.');
      } finally {
        setLoadingList(false);
        setRefreshing(false);
      }
    },
    [user?.preferences],
  );

  useEffect(() => {
    void fetchRecommendations(activeChip);
  }, [activeChip, fetchRecommendations]);

  // Featured: automatically pick open + verifiedToday + newest updated
  const featured = useMemo(() => {
    const candidates = allDestinations
      .filter((d) => d.status === 'tayang' && d.verifiedToday)
      .filter((d) => computeDestinationOpenStatus(d).isOpen)
      .sort((a, b) => new Date(b.htm.updatedAt).getTime() - new Date(a.htm.updatedAt).getTime());
    return candidates[0] ?? allDestinations.find((d) => d.status === 'tayang');
  }, [allDestinations]);

  // Baru Ditemukan carousel
  const newlyDiscovered = useMemo(
    () =>
      allDestinations
        .filter((d) => d.status === 'tayang' && d.id !== featured?.id)
        .slice(-5)
        .reverse(),
    [allDestinations, featured?.id],
  );

  // Dekat Kamu sorted by real Haversine distance
  const nearbyDestinations = useMemo(() => {
    if (!userCoords) return [];
    return selectRecommendedDestinations(allDestinations, user?.preferences)
      .map((d) => ({
        dest: d,
        distanceKm: calculateDistanceKm(userCoords, d.coordinates),
      }))
      .sort((a, b) => a.distanceKm - b.distanceKm)
      .slice(0, 4);
  }, [allDestinations, user?.preferences, userCoords]);

  const handleToggleSave = async (destinationId: string, name: string) => {
    setSavingId(destinationId);
    try {
      const nowSaved = await savedApi.toggle(userId, destinationId);
      showToast({
        variant: nowSaved ? 'success' : 'info',
        title: nowSaved ? 'Disimpan ke Favorit' : 'Dihapus dari Favorit',
        description: name,
      });
    } finally {
      setSavingId(null);
    }
  };

  const handleRequestLocation = () => {
    if (!navigator.geolocation) {
      setLocationState('hidden');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setLocationState('granted');
      },
      () => {
        // Fallback smoothly hides the section without throwing an error
        setLocationState('hidden');
      },
      { timeout: 6000 },
    );
  };

  return (
    <div
      className="bg-canvas pb-8"
      onTouchStart={(e) => {
        if (e.currentTarget.scrollTop === 0) {
          pullStartYRef.current = e.touches[0]?.clientY ?? null;
        }
      }}
      onTouchMove={(e) => {
        if (pullStartYRef.current === null) return;
        const delta = (e.touches[0]?.clientY ?? 0) - pullStartYRef.current;
        if (delta > 0 && delta < 84) {
          setPullOffset(delta);
        }
      }}
      onTouchEnd={() => {
        if (pullOffset > 52) {
          void fetchRecommendations(activeChip, true);
        }
        pullStartYRef.current = null;
        setPullOffset(0);
      }}
    >
      {/* Curved Ocean Blue Header */}
      <div className="bg-ocean px-4 pt-safe pb-12 text-white">
        <header className="flex items-center justify-between pt-3">
          <div className="inline-flex items-center rounded-pill bg-surface py-1 pl-1.5 pr-3.5 shadow-soft">
            <Logo variant="lockup" size="sm" />
          </div>

          <div className="flex items-center gap-1.5">
            <IconButton
              label="Muat ulang beranda"
              variant="ghost"
              className="bg-white/15 text-white hover:bg-white/25"
              onClick={() => void fetchRecommendations(activeChip, true)}
            >
              <RefreshCw
                className={refreshing ? 'h-4 w-4 animate-spin' : 'h-4 w-4'}
                strokeWidth={1.5}
              />
            </IconButton>

            <IconButton
              label="Notifikasi"
              variant="ghost"
              className="bg-white/15 text-white hover:bg-white/25"
              badgeCount={unreadCount}
              onClick={() => navigate('/notifikasi')}
            >
              <Bell className="h-5 w-5" strokeWidth={1.5} />
            </IconButton>
          </div>
        </header>

        <div className="mt-4">
          <p className="text-caption text-white/90">
            Halo, {user?.name?.split(' ')[0] ?? 'Wisatawan'}
          </p>
          <h1 className="mt-0.5 text-title font-bold text-white">
            Jelajahi Hidden Gems Jawa Timur
          </h1>
        </div>
      </div>

      {/* Pull-to-refresh subtle indicator */}
      {(pullOffset > 12 || refreshing) && (
        <div className="flex items-center justify-center gap-2 py-2 text-caption font-semibold text-ocean">
          <RefreshCw className="h-3.5 w-3.5 animate-spin" strokeWidth={1.5} />
          <span>{refreshing ? 'Memperbarui data Pokdarwis...' : 'Lepas untuk muat ulang'}</span>
        </div>
      )}

      {/* Overlapping Search Trigger Card */}
      <div className="relative -mt-7 px-4">
        <button
          type="button"
          onClick={() => navigate('/cari')}
          className="tap-feedback flex min-h-[48px] w-full items-center gap-3 rounded-pill border border-line bg-surface px-4 text-left text-label text-placeholder shadow-card transition-colors hover:border-ocean/40"
        >
          <Search className="h-4 w-4 shrink-0 text-ocean" strokeWidth={1.5} />
          <span className="truncate">Cari wisata, HTM, atau pemandu...</span>
        </button>
      </div>

      {/* Horizontal Filter Chips */}
      <div className="mt-4 flex gap-2 overflow-x-auto px-4 pb-1 no-scrollbar">
        {QUICK_CHIPS.map((chip) => (
          <Chip
            key={chip.id}
            selected={activeChip === chip.id}
            onClick={() => setActiveChip(chip.id)}
          >
            {chip.label}
          </Chip>
        ))}
      </div>

      {/* Featured Highlight: Terverifikasi Pokdarwis Hari Ini */}
      {featured && (
        <section className="mt-5 space-y-2.5 px-4">
          <div className="flex items-center justify-between">
            <h2 className="text-subtitle font-bold text-ink">Terverifikasi Pokdarwis Hari Ini</h2>
            <Link to="/jelajah" className="text-caption font-semibold text-ocean">
              Jelajah
            </Link>
          </div>

          <Link to={`/destinasi/${featured.id}`} className="block">
            <Card variant="interactive" padding="none" className="overflow-hidden">
              <div className="relative h-[206px] w-full">
                <ProgressiveImage
                  src={featured.images[0] ?? ''}
                  alt={featured.name}
                  containerClassName="h-full w-full"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-900/65 via-transparent to-transparent" />

                {/* Crisp White Overlay Panel */}
                <div className="absolute inset-x-3 bottom-3 rounded-card bg-surface/95 p-3 shadow-card">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <Badge variant="success">
                        {computeDestinationOpenStatus(featured).label} ·{' '}
                        {formatRelativeUpdate(featured.htm.updatedAt)}
                      </Badge>
                      <h3 className="mt-1.5 truncate text-body font-bold text-ink">
                        {featured.name}
                      </h3>
                      <p className="text-caption text-muted">{featured.regency}</p>
                    </div>

                    <div className="shrink-0 text-right">
                      <p className="text-[11px] font-medium text-muted">HTM Resmi</p>
                      <p className="text-subtitle font-bold tabular-nums text-ocean">
                        {formatRupiah(featured.htm.weekday)}
                      </p>
                    </div>
                  </div>

                  <div className="mt-2.5 flex flex-wrap items-center gap-2 border-t border-line pt-2 text-[11px] font-medium text-muted">
                    <span>
                      {featured.roadDifficulty === 'mudah' ? 'Aspal baik' : 'Jalan makadam'}
                    </span>
                    <span>·</span>
                    <span>
                      {featured.blankSpotPoints.length > 0 ? 'Sinyal lemah' : 'Sinyal stabil'}
                    </span>
                    <span>·</span>
                    <span>{extractTravelTimeEstimate(featured.accessSummary)}</span>
                  </div>
                </div>
              </div>
            </Card>
          </Link>
        </section>
      )}

      {/* Rekomendasi Untukmu */}
      <section className="mt-6 space-y-3 px-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-subtitle font-bold text-ink">Rekomendasi Untukmu</h2>
            {user?.preferences?.completed && (
              <p className="text-caption text-muted">
                Urutan sesuai minat:{' '}
                {user.preferences.categories.map(formatCategoryLabel).join(', ')}
              </p>
            )}
          </div>
          <Link to="/personalisasi" className="text-caption font-semibold text-ocean">
            Ubah Minat
          </Link>
        </div>

        {loadingList ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-[116px] w-full" rounded="card" />
            ))}
          </div>
        ) : error ? (
          <ErrorState message={error} onRetry={() => void fetchRecommendations(activeChip)} />
        ) : (
          <div className="space-y-3">
            {listItems.slice(0, 6).map((dest) => {
              const stats = computeDestinationStats(dest, allReviews);
              const isSaved = savedIds.includes(dest.id);
              return (
                <Card key={dest.id} padding="sm" className="flex gap-3.5">
                  <Link
                    to={`/destinasi/${dest.id}`}
                    className="relative h-[108px] w-[104px] shrink-0 overflow-hidden rounded-button"
                  >
                    <ProgressiveImage
                      src={dest.images[0] ?? ''}
                      alt={dest.name}
                      containerClassName="h-full w-full"
                    />
                  </Link>

                  <div className="flex min-w-0 flex-1 flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <Link to={`/destinasi/${dest.id}`} className="min-w-0 flex-1">
                          <h3 className="line-clamp-1 text-label font-bold text-ink hover:text-ocean">
                            {dest.name}
                          </h3>
                        </Link>
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.85 }}
                          disabled={savingId === dest.id}
                          aria-label={
                            isSaved ? `Hapus ${dest.name} dari simpanan` : `Simpan ${dest.name}`
                          }
                          onClick={() => void handleToggleSave(dest.id, dest.name)}
                          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-pill text-muted hover:bg-iceblue hover:text-ocean"
                        >
                          <Bookmark
                            className={isSaved ? 'h-4 w-4 fill-ocean text-ocean' : 'h-4 w-4'}
                            strokeWidth={1.5}
                          />
                        </motion.button>
                      </div>

                      <p className="text-caption text-muted">{dest.regency}</p>

                      <div className="mt-1.5 flex items-center gap-2">
                        <span className="inline-flex items-center gap-0.5 text-caption font-semibold text-ink">
                          <Star
                            className="h-3.5 w-3.5 fill-amber-400 text-amber-400"
                            strokeWidth={1.5}
                          />
                          {stats.averageRating.toFixed(1).replace('.', ',')}
                        </span>
                        <Badge
                          variant="success"
                          icon={<ShieldCheck className="h-3 w-3" strokeWidth={1.5} />}
                        >
                          Harga Transparan
                        </Badge>
                      </div>
                    </div>

                    <Link
                      to={`/destinasi/${dest.id}`}
                      className="mt-2 flex items-end justify-between border-t border-line pt-2"
                    >
                      <span className="text-[11px] text-muted">HTM Resmi</span>
                      <p className="text-body font-bold tabular-nums text-ocean">
                        {formatRupiah(dest.htm.weekday)}
                        <span className="text-[11px] font-normal text-muted"> /org</span>
                      </p>
                    </Link>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      {/* Baru Ditemukan (Horizontal Carousel) */}
      <section className="mt-6 space-y-3">
        <div className="flex items-center justify-between px-4">
          <h2 className="text-subtitle font-bold text-ink">Baru Ditemukan</h2>
          <Link to="/jelajah?urut=terbaru" className="text-caption font-semibold text-ocean">
            Semua
          </Link>
        </div>

        <div className="flex gap-3 overflow-x-auto px-4 pb-1 no-scrollbar">
          {newlyDiscovered.map((dest) => (
            <Link key={dest.id} to={`/destinasi/${dest.id}`} className="block w-[212px] shrink-0">
              <Card variant="interactive" padding="none" className="overflow-hidden">
                <ProgressiveImage
                  src={dest.images[0] ?? ''}
                  alt={dest.name}
                  containerClassName="h-[118px] w-full"
                />
                <div className="p-3">
                  <h3 className="truncate text-label font-bold text-ink">{dest.name}</h3>
                  <p className="text-caption text-muted">{dest.regency}</p>
                  <div className="mt-2 flex items-center justify-between">
                    <span className="text-label font-bold tabular-nums text-ocean">
                      {formatRupiah(dest.htm.weekday)}
                    </span>
                    <span className="inline-flex items-center gap-1 text-caption font-semibold text-ink">
                      <Star className="h-3 w-3 fill-amber-400 text-amber-400" strokeWidth={1.5} />
                      {dest.rating.toFixed(1).replace('.', ',')}
                    </span>
                  </div>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      {/* Dekat Kamu (gentle permission prompt or nearby list) */}
      {locationState === 'prompt' && (
        <section className="mt-6 px-4">
          <Card
            variant="editorial"
            padding="md"
            className="flex items-center justify-between gap-3"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-button bg-surface text-ocean shadow-soft">
                <Navigation className="h-5 w-5" strokeWidth={1.5} />
              </span>
              <div className="min-w-0">
                <p className="text-label font-bold text-ink">Destinasi Dekat Kamu</p>
                <p className="text-caption text-muted">
                  Izinkan lokasi untuk mengurutkan jarak wisata terdekat.
                </p>
              </div>
            </div>
            <div className="flex shrink-0 gap-1.5">
              <Button size="sm" variant="ghost" onClick={() => setLocationState('hidden')}>
                Nanti
              </Button>
              <Button size="sm" onClick={handleRequestLocation}>
                Izinkan
              </Button>
            </div>
          </Card>
        </section>
      )}

      {locationState === 'granted' && nearbyDestinations.length > 0 && (
        <section className="mt-6 space-y-3 px-4">
          <h2 className="text-subtitle font-bold text-ink">Dekat Kamu</h2>
          <div className="grid grid-cols-2 gap-2.5">
            {nearbyDestinations.map(({ dest, distanceKm }) => (
              <Link key={dest.id} to={`/destinasi/${dest.id}`} className="block">
                <Card variant="interactive" padding="sm" className="space-y-1.5">
                  <p className="line-clamp-1 text-label font-bold text-ink">{dest.name}</p>
                  <p className="inline-flex items-center gap-1 text-caption font-semibold text-ocean">
                    <MapPin className="h-3.5 w-3.5" strokeWidth={1.5} />
                    <span>{formatDistanceLabel(distanceKm)}</span>
                  </p>
                  <p className="text-caption text-muted">{formatRupiah(dest.htm.weekday)}</p>
                </Card>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Ice Blue Premium Banner (hidden if user is already Premium) */}
      {!isPremium && (
        <section className="mt-6 px-4">
          <Link to="/premium" className="block">
            <div className="tap-feedback flex items-center justify-between gap-3 rounded-card border border-skyaccent/40 bg-iceblue p-4 shadow-soft">
              <div className="space-y-1">
                <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wide text-ocean">
                  <Sparkles className="h-3.5 w-3.5" strokeWidth={1.5} />
                  WisataKita Premium
                </span>
                <p className="text-label font-bold text-ink">
                  Akses Peta Offline Detail & Prioritas Pemandu
                </p>
                <p className="text-caption font-semibold text-ocean">Rp25.000/bln</p>
              </div>
              <Compass className="h-8 w-8 shrink-0 text-ocean" strokeWidth={1.5} />
            </div>
          </Link>
        </section>
      )}
    </div>
  );
}
