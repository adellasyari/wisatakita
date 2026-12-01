import {
  Badge,
  BottomSheet,
  Button,
  Chip,
  ErrorState,
  IconButton,
  Skeleton,
  Toggle,
} from '@/components/ui';
import { cn } from '@/lib/cn';
import { extractTravelTimeEstimate } from '@/lib/destinationUtils';
import { formatDifficultyLabel, formatRoadConditionLabel } from '@/lib/format';
import { precacheDestinationTiles } from '@/lib/offlineTiles';
import { usePremium } from '@/hooks/usePremium';
import { useSafeBack } from '@/hooks/useSafeBack';
import { destinationService, destinations as destinationsApi } from '@/services';
import { useAppStore } from '@/store/useAppStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useToastStore } from '@/store/useToastStore';
import type { Destination, RoadCondition } from '@/types';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  Camera,
  ChevronLeft,
  Compass,
  Crosshair,
  Download,
  Layers,
  Navigation,
  WifiOff,
} from 'lucide-react';
import { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

const LazyDestinationMap = lazy(() =>
  import('@/components/domain/DestinationMap').then((m) => ({ default: m.DestinationMap })),
);

const CONDITIONS: RoadCondition[] = [
  'aspal_baik',
  'makadam_berbatu',
  'tanah_licin',
  'curam_sempit',
];

type SheetSnap = 'kecil' | 'setengah' | 'penuh';

const SNAP_HEIGHT_CLASS: Record<SheetSnap, string> = {
  kecil: 'h-[196px]',
  setengah: 'h-[360px]',
  penuh: 'h-[78%]',
};

const NAV_INSTRUCTIONS = [
  'Ikuti jalur aspal utama ke arah selatan sejauh 18 km.',
  'Belok menuju jalur desa; perhatikan jalan mulai menyempit.',
  'Memasuki segmen makadam — jaga kecepatan dan hindari bahu jalan.',
  'Area blank spot sinyal terlewati. Loket resmi Pokdarwis 800 m di depan.',
  'Tiba di gerbang Loket Resmi Pokdarwis.',
];

export function RouteMapPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const safeBack = useSafeBack(id ? `/destinasi/${id}` : '/jelajah');
  const user = useAuthStore((s) => s.currentUser);
  const { canAccessOfflineMapDetail } = usePremium();
  const showToast = useToastStore((s) => s.showToast);

  const allRoadReports = useAppStore((s) => s.roadReports);
  const offlineIds = useAppStore((s) => s.offlineDestinationIds);
  const offlineTileIds = useAppStore((s) => s.offlineMapTileDestinationIds);
  const markOfflineDestination = useAppStore((s) => s.markOfflineDestination);

  const [destination, setDestination] = useState<Destination | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );

  const [showRoadLayer, setShowRoadLayer] = useState(true);
  const [showSignalLayer, setShowSignalLayer] = useState(true);
  const [layerMenuOpen, setLayerMenuOpen] = useState(false);
  const [recenterKey, setRecenterKey] = useState(0);
  const [userPos, setUserPos] = useState<{ lat: number; lng: number } | null>(null);

  const [sheetSnap, setSheetSnap] = useState<SheetSnap>('setengah');
  const [reportSheetOpen, setReportSheetOpen] = useState(false);
  const [downloadingOffline, setDownloadingOffline] = useState(false);

  // Offline navigation simulation
  const [navProgress, setNavProgress] = useState<number | null>(null);

  // Road report form state
  const [condition, setCondition] = useState<RoadCondition>('makadam_berbatu');
  const [note, setNote] = useState('');
  const [hasSignal, setHasSignal] = useState(false);
  const [photoAttached, setPhotoAttached] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const loadDestination = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const data = await destinationsApi.getById(id, { errorRate: 0 });
      setDestination(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat peta destinasi.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadDestination();
  }, [loadDestination]);

  // Simulated navigation marker timer
  useEffect(() => {
    if (navProgress === null) return;
    if (navProgress >= 1) return;
    const timer = window.setInterval(() => {
      setNavProgress((prev) => {
        if (prev === null) return null;
        const next = Math.min(1, prev + 0.08);
        return next;
      });
    }, 900);
    return () => window.clearInterval(timer);
  }, [navProgress]);

  const roadReports = useMemo(
    () => allRoadReports.filter((r) => r.destinationId === id),
    [allRoadReports, id],
  );

  if (loading) {
    return (
      <div className="flex flex-1 flex-col bg-canvas p-4 pt-safe space-y-4">
        <div className="flex items-center gap-2">
          <IconButton label="Kembali" variant="surface" onClick={safeBack}>
            <ChevronLeft className="h-5 w-5" strokeWidth={1.5} />
          </IconButton>
          <Skeleton className="h-10 flex-1" rounded="pill" />
        </div>
        <Skeleton className="h-[440px] w-full" rounded="card" />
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
            message={error ?? 'Destinasi tidak ditemukan.'}
            onRetry={() => void loadDestination()}
          />
        </div>
      </div>
    );
  }

  const isOfflineSaved = offlineIds.includes(destination.id);
  const hasTilePackage = offlineTileIds.includes(destination.id);
  const etaLabel = extractTravelTimeEstimate(destination.accessSummary);
  const totalKm = destination.roadDifficulty === 'menantang' ? 42 : 34;
  const remainingKm =
    navProgress === null ? totalKm : Math.max(0, Math.round(totalKm * (1 - navProgress)));
  const instructionIndex =
    navProgress === null
      ? 0
      : Math.min(NAV_INSTRUCTIONS.length - 1, Math.floor(navProgress * NAV_INSTRUCTIONS.length));

  const cycleSnap = () => {
    setSheetSnap((prev) =>
      prev === 'kecil' ? 'setengah' : prev === 'setengah' ? 'penuh' : 'kecil',
    );
  };

  const handleLocateMe = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setUserPos({ lat: pos.coords.latitude, lng: pos.coords.longitude });
          setRecenterKey((k) => k + 1);
        },
        () => {
          setRecenterKey((k) => k + 1);
          showToast({ variant: 'info', title: 'Peta dipusatkan ke rute destinasi' });
        },
      );
    } else {
      setRecenterKey((k) => k + 1);
    }
  };

  const handleDownloadTiles = async () => {
    setDownloadingOffline(true);
    try {
      await precacheDestinationTiles(destination.coordinates.lat, destination.coordinates.lng);
      markOfflineDestination(destination.id, true);
      showToast({
        variant: 'success',
        title: 'Paket Peta Offline Terunduh (14 MB)',
        description: 'Tile rute zoom 11–14 siap dibuka tanpa koneksi internet.',
      });
    } finally {
      setDownloadingOffline(false);
    }
  };

  const handleSubmitReport = async () => {
    if (note.trim().length < 6) {
      showToast({
        variant: 'warning',
        title: 'Catatan terlalu singkat',
        description: 'Tuliskan kondisi medan minimal 6 karakter.',
      });
      return;
    }
    setSubmitting(true);
    try {
      await destinationService.submitRoadReport({
        destinationId: destination.id,
        userId: user?.id ?? 'usr-wisatawan-1',
        userName: user?.name ?? 'Wisatawan',
        condition,
        note: note.trim(),
        hasSignal,
      });
      showToast({
        variant: 'success',
        title: 'Laporan Kondisi Jalan Tersimpan',
        description: 'Muncul sebagai Update dari traveler untuk pengunjung lain.',
      });
      setNote('');
      setPhotoAttached(false);
      setReportSheetOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative flex flex-1 flex-col overflow-hidden bg-canvas">
      {/* Full-screen map */}
      <div className="relative flex-1">
        <Suspense fallback={<Skeleton className="h-full w-full" />}>
          <LazyDestinationMap
            destination={destination}
            interactive
            showRoadLayer={showRoadLayer}
            showSignalLayer={showSignalLayer}
            userPosition={userPos}
            navigationProgress={navProgress}
            recenterKey={recenterKey}
            className="h-full w-full"
          />
        </Suspense>

        {/* Floating Top Bar */}
        <div className="pointer-events-none absolute inset-x-3 top-3 z-[450] space-y-2 pt-safe">
          <div className="flex items-center gap-2">
            <IconButton
              label="Kembali"
              variant="surface"
              className="pointer-events-auto"
              onClick={safeBack}
            >
              <ChevronLeft className="h-5 w-5" strokeWidth={1.5} />
            </IconButton>

            <div className="pointer-events-auto min-w-0 flex-1 rounded-pill border border-line bg-surface/95 px-3.5 py-2 shadow-card">
              <p className="truncate text-caption font-bold text-ink">
                Lokasi Saya &gt; {destination.name} · {etaLabel}
              </p>
            </div>

            <button
              type="button"
              onClick={() =>
                showToast({
                  variant: 'info',
                  title: isOnline ? 'Koneksi Online' : 'Perangkat Offline',
                  description: isOfflineSaved
                    ? 'Paket peta & info destinasi tersedia di perangkat.'
                    : 'Unduh paket offline agar rute tetap terbuka tanpa sinyal.',
                })
              }
              className={cn(
                'pointer-events-auto shrink-0 rounded-pill px-2.5 py-1.5 text-[11px] font-bold shadow-soft',
                !isOnline || isOfflineSaved ? 'bg-iceblue text-ocean' : 'bg-surface text-muted',
              )}
            >
              Mode Offline: {!isOnline || isOfflineSaved ? 'Aktif' : 'Nonaktif'}
            </button>
          </div>

          {/* Offline warning if area isn't cached yet */}
          {!isOnline && !hasTilePackage && (
            <div className="pointer-events-auto flex items-center gap-2 rounded-card border border-status-warningText/30 bg-status-warningBg px-3 py-2 text-caption font-semibold text-status-warningText shadow-soft">
              <AlertTriangle className="h-4 w-4 shrink-0" strokeWidth={1.5} />
              <span>Area peta belum diunduh saat online — detail petak peta mungkin terbatas.</span>
            </div>
          )}

          {/* Simulated Navigation Step Banner */}
          {navProgress !== null && (
            <div className="pointer-events-auto rounded-card bg-ocean px-3.5 py-2.5 text-white shadow-card">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-skyaccent">
                    Navigasi Offline · Sisa {remainingKm} km
                  </p>
                  <p className="text-caption font-bold">{NAV_INSTRUCTIONS[instructionIndex]}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setNavProgress(null)}
                  className="shrink-0 rounded-pill bg-white/20 px-3 py-1 text-caption font-semibold"
                >
                  Hentikan
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right Map Controls */}
        <div className="absolute right-3 top-28 z-[450] flex flex-col gap-2">
          <IconButton label="Ke lokasi saya" variant="surface" onClick={handleLocateMe}>
            <Crosshair className="h-5 w-5" strokeWidth={1.5} />
          </IconButton>
          <IconButton
            label="Atur layer peta"
            variant={layerMenuOpen ? 'ice' : 'surface'}
            onClick={() => setLayerMenuOpen((prev) => !prev)}
          >
            <Layers className="h-5 w-5" strokeWidth={1.5} />
          </IconButton>
          <IconButton
            label="Unduh peta offline"
            variant={hasTilePackage ? 'ocean' : 'surface'}
            disabled={downloadingOffline}
            onClick={() => void handleDownloadTiles()}
          >
            <Download className="h-5 w-5" strokeWidth={1.5} />
          </IconButton>
        </div>

        {layerMenuOpen && (
          <div className="absolute right-16 top-40 z-[455] w-56 rounded-card border border-line bg-surface p-3 shadow-card space-y-2.5">
            <Toggle label="Kondisi Jalan" checked={showRoadLayer} onChange={setShowRoadLayer} />
            <Toggle
              label="Titik Blank Spot Sinyal"
              checked={showSignalLayer}
              onChange={setShowSignalLayer}
            />
          </div>
        )}
      </div>

      {/* Draggable 3-Snap White Bottom Sheet */}
      <motion.div
        drag="y"
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={0.15}
        onDragEnd={(_, info) => {
          if (info.offset.y < -40) {
            setSheetSnap((prev) => (prev === 'kecil' ? 'setengah' : 'penuh'));
          } else if (info.offset.y > 40) {
            setSheetSnap((prev) => (prev === 'penuh' ? 'setengah' : 'kecil'));
          }
        }}
        className={cn(
          'relative z-[460] flex flex-col rounded-t-sheet border-t border-line bg-surface px-4 pt-2.5 pb-4 shadow-sheet pb-safe transition-all duration-200',
          SNAP_HEIGHT_CLASS[sheetSnap],
        )}
      >
        {/* Drag Handle / Tap to Cycle Snap */}
        <button
          type="button"
          onClick={cycleSnap}
          aria-label="Ubah tinggi panel rute"
          className="mx-auto mb-2.5 flex w-16 justify-center py-1"
        >
          <span className="h-1.5 w-10 rounded-pill bg-slate-300" />
        </button>

        {/* Summary Header */}
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-body font-bold text-ink">
              {totalKm} km · {etaLabel}
            </p>
            <p className="text-caption text-muted">{destination.name}</p>
          </div>
          <Badge variant={destination.roadDifficulty === 'mudah' ? 'success' : 'warning'}>
            {destination.roadDifficulty === 'mudah'
              ? 'Aman Mobil & Motor'
              : 'Disarankan Sepeda Motor'}
          </Badge>
        </div>

        {/* Scrollable Condition Cards */}
        <div className="mt-3 flex-1 space-y-2.5 overflow-y-auto no-scrollbar">
          <div className="grid grid-cols-3 gap-2 text-caption">
            <div className="rounded-button bg-canvas p-2.5">
              <p className="flex items-center gap-1 font-bold text-ink">
                <Navigation className="h-3.5 w-3.5 text-ocean" strokeWidth={1.5} />
                <span>Jalan</span>
              </p>
              <p className="mt-1 text-[11px] text-muted">
                {formatDifficultyLabel(destination.roadDifficulty)}
              </p>
            </div>
            <div className="rounded-button bg-canvas p-2.5">
              <p className="flex items-center gap-1 font-bold text-ink">
                <WifiOff className="h-3.5 w-3.5 text-status-warningText" strokeWidth={1.5} />
                <span>Sinyal</span>
              </p>
              <p className="mt-1 text-[11px] text-muted">
                {destination.blankSpotPoints.length > 0 ? 'Ada blank spot' : 'Stabil'}
              </p>
            </div>
            <div className="rounded-button bg-canvas p-2.5">
              <p className="flex items-center gap-1 font-bold text-ink">
                <Download className="h-3.5 w-3.5 text-ocean" strokeWidth={1.5} />
                <span>Offline</span>
              </p>
              <p className="mt-1 text-[11px] text-muted">
                {hasTilePackage ? '14 MB · Terunduh' : '14 MB · Belum'}
              </p>
            </div>
          </div>

          {/* Crowdsourced Traveler Updates */}
          <div className="space-y-1.5">
            <p className="text-[11px] font-bold uppercase tracking-wide text-muted">
              Update dari Traveler ({roadReports.length})
            </p>
            {roadReports.length === 0 ? (
              <p className="text-caption text-muted">{destination.accessSummary}</p>
            ) : (
              roadReports.map((rep) => (
                <div
                  key={rep.id}
                  className="rounded-button border border-line bg-canvas p-2.5 text-caption"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-ink">{rep.userName}</span>
                    <Badge variant={rep.condition === 'aspal_baik' ? 'success' : 'warning'}>
                      {formatRoadConditionLabel(rep.condition)}
                    </Badge>
                  </div>
                  <p className="mt-1 text-muted">{rep.note}</p>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Sticky Action Buttons */}
        {!canAccessOfflineMapDetail && (
          <div className="mt-3 flex items-center justify-between gap-2 rounded-button border border-ocean/25 bg-iceblue/50 px-3 py-2 text-caption">
            <span className="font-medium text-ink">
              Peta offline detail & peringatan blank spot penuh tersedia untuk Premium.
            </span>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => navigate('/premium')}
            >
              Upgrade
            </Button>
          </div>
        )}
        <div className="mt-3 grid grid-cols-2 gap-2 pt-1">
          <Button variant="outline" size="sm" onClick={() => setReportSheetOpen(true)}>
            Laporkan Kondisi Jalan
          </Button>
          <Button
            variant="primary"
            size="sm"
            leftIcon={<Compass className="h-4 w-4" strokeWidth={1.5} />}
            onClick={() => {
              if (!canAccessOfflineMapDetail) {
                navigate('/premium');
                showToast({
                  variant: 'info',
                  title: 'Navigasi Peta Offline Detail Khusus Premium',
                  description: 'Aktifkan Premium Rp25.000/bln untuk mengunduh peta rute lengkap.',
                });
                return;
              }
              if (!hasTilePackage) markOfflineDestination(destination.id, true);
              setNavProgress(0.02);
              setSheetSnap('kecil');
              showToast({
                variant: 'success',
                title: 'Simulasi Navigasi Offline Aktif',
                description: 'Marker bergerak mengikuti jalur biru/amber.',
              });
            }}
          >
            Mulai Navigasi Offline
          </Button>
        </div>
      </motion.div>

      {/* Report Road Condition BottomSheet */}
      <BottomSheet
        open={reportSheetOpen}
        onClose={() => setReportSheetOpen(false)}
        title="Laporkan Kondisi Jalan"
        footer={
          <Button fullWidth loading={submitting} onClick={() => void handleSubmitReport()}>
            Kirim Laporan Kondisi
          </Button>
        }
      >
        <div className="space-y-4">
          <div className="space-y-2">
            <p className="text-label font-semibold text-ink">Jenis Kendala / Kondisi Jalan</p>
            <div className="flex flex-wrap gap-2">
              {CONDITIONS.map((cond) => (
                <Chip key={cond} selected={condition === cond} onClick={() => setCondition(cond)}>
                  {formatRoadConditionLabel(cond)}
                </Chip>
              ))}
            </div>
          </div>

          <Toggle
            label="Sinyal Seluler Masih Tersedia"
            description="Matikan bila sinyal hilang di titik ini"
            checked={hasSignal}
            onChange={setHasSignal}
          />

          <div className="space-y-1.5">
            <label htmlFor="road-report-note" className="block text-label font-semibold text-ink">
              Catatan Medan untuk Traveler Lain
            </label>
            <textarea
              id="road-report-note"
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Contoh: 2 km sebelum loket cor sempit dan licin..."
              className="w-full rounded-button border border-line bg-surface p-3 text-body text-ink placeholder:text-placeholder focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-skyaccent"
            />
          </div>

          <button
            type="button"
            onClick={() => setPhotoAttached((prev) => !prev)}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-button border border-dashed border-ocean bg-editorial px-3 text-caption font-semibold text-ocean"
          >
            <Camera className="h-4 w-4" strokeWidth={1.5} />
            <span>
              {photoAttached
                ? 'Foto Kondisi Jalan Terlampir (Simulasi)'
                : 'Lampirkan Foto Kondisi Jalan (Opsional)'}
            </span>
          </button>
        </div>
      </BottomSheet>
    </div>
  );
}
