import {
  Badge,
  BottomSheet,
  Button,
  Card,
  Chip,
  ErrorState,
  Input,
  Modal,
  Skeleton,
  Toggle,
} from '@/components/ui';
import { cn } from '@/lib/cn';
import { formatRelativeUpdate } from '@/lib/destinationUtils';
import { formatRupiah, formatTimeWib } from '@/lib/format';
import {
  computePartnerRetributionSummary,
  getTodayDateKey,
  validatePartnerPriceChange,
} from '@/lib/partnerUtils';
import { partner as partnerService } from '@/services';
import { useAppStore } from '@/store/useAppStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useToastStore } from '@/store/useToastStore';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  MapPin,
  MessageCircle,
  QrCode,
  Save,
  Wallet,
  WifiOff,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

const CLOSURE_REASONS = ['Cuaca buruk', 'Perawatan', 'Acara desa', 'Lainnya'] as const;

export function MitraHomePage() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.currentUser);
  const showToast = useToastStore((s) => s.showToast);

  const pokdarwisList = useAppStore((s) => s.pokdarwis);
  const allDestinations = useAppStore((s) => s.destinations);
  const allBookings = useAppStore((s) => s.bookings);

  const pokdarwis = useMemo(
    () => pokdarwisList.find((p) => p.id === user?.pokdarwisId),
    [pokdarwisList, user?.pokdarwisId],
  );

  const destinations = useMemo(
    () => allDestinations.filter((d) => d.pokdarwisId === user?.pokdarwisId),
    [allDestinations, user?.pokdarwisId],
  );
  const bookings = useMemo(
    () => allBookings.filter((b) => b.pokdarwisId === user?.pokdarwisId),
    [allBookings, user?.pokdarwisId],
  );

  const [selectedDestId, setSelectedDestId] = useState(destinations[0]?.id ?? '');
  const activeDest = useMemo(
    () => destinations.find((d) => d.id === selectedDestId) ?? destinations[0],
    [destinations, selectedDestId],
  );

  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );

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

  const [weekdayHtm, setWeekdayHtm] = useState(String(activeDest?.htm.weekday ?? 15000));
  const [weekendHtm, setWeekendHtm] = useState(String(activeDest?.htm.weekend ?? 20000));
  const [parkingMotor, setParkingMotor] = useState(String(activeDest?.htm.parkingMotor ?? 5000));
  const [parkingCar, setParkingCar] = useState(String(activeDest?.htm.parkingCar ?? 15000));
  const [openTime, setOpenTime] = useState(activeDest?.operationalHours.open ?? '07:00');
  const [closeTime, setCloseTime] = useState(activeDest?.operationalHours.close ?? '17:00');

  const [savingStatus, setSavingStatus] = useState(false);
  const [savingForm, setSavingForm] = useState(false);

  // Closure reason sheet
  const [closeSheetOpen, setCloseSheetOpen] = useState(false);
  const [closureReason, setClosureReason] = useState<string>(CLOSURE_REASONS[0]);
  const [estimatedReopen, setEstimatedReopen] = useState('Besok, pukul 07:00 WIB');

  // Price change confirmation modal
  const [priceConfirmModalOpen, setPriceConfirmModalOpen] = useState(false);
  const [pendingPricePayload, setPendingPricePayload] = useState<{
    weekday: number;
    weekend: number;
    motor: number;
    car: number;
    warning?: string;
  } | null>(null);

  // Large Mint Success Banner
  const [successBanner, setSuccessBanner] = useState<string | null>(null);

  useEffect(() => {
    if (!activeDest) return;
    setWeekdayHtm(String(activeDest.htm.weekday));
    setWeekendHtm(String(activeDest.htm.weekend));
    setParkingMotor(String(activeDest.htm.parkingMotor));
    setParkingCar(String(activeDest.htm.parkingCar));
    setOpenTime(activeDest.operationalHours.open);
    setCloseTime(activeDest.operationalHours.close);
  }, [activeDest]);

  const todayKey = useMemo(() => getTodayDateKey(), []);
  const todayReadyOrders = useMemo(
    () =>
      bookings.filter(
        (b) =>
          b.destinationId === activeDest?.id &&
          b.status === 'lunas' &&
          b.visitDate === todayKey,
      ),
    [activeDest?.id, bookings, todayKey],
  );

  const summary = useMemo(
    () =>
      user?.pokdarwisId
        ? computePartnerRetributionSummary(allBookings, user.pokdarwisId)
        : null,
    [allBookings, user?.pokdarwisId],
  );

  const handleToggleSwitch = async (nextOpen: boolean) => {
    if (!activeDest || !user?.pokdarwisId) return;
    if (!nextOpen) {
      setCloseSheetOpen(true);
      return;
    }
    setSavingStatus(true);
    try {
      await partnerService.setStatus(activeDest.id, user.pokdarwisId, true, user.name);
      setSuccessBanner(`${activeDest.name} kini BUKA — Pengunjung dapat melihat jadwal di aplikasi.`);
    } finally {
      setSavingStatus(false);
    }
  };

  const handleConfirmClose = async () => {
    if (!activeDest || !user?.pokdarwisId) return;
    setSavingStatus(true);
    try {
      await partnerService.setStatus(activeDest.id, user.pokdarwisId, false, user.name, {
        reason: closureReason,
        estimatedReopen,
      });
      setCloseSheetOpen(false);
      setSuccessBanner(
        `${activeDest.name} ditutup sementara (${closureReason}). Pengunjung yang sudah punya tiket telah diberi tahu.`,
      );
    } finally {
      setSavingStatus(false);
    }
  };

  const handleAttemptSavePricingAndHours = () => {
    if (!activeDest) return;
    const weekday = Number(weekdayHtm.replace(/\D/g, '')) || 0;
    const weekend = Number(weekendHtm.replace(/\D/g, '')) || 0;
    const motor = Number(parkingMotor.replace(/\D/g, '')) || 0;
    const car = Number(parkingCar.replace(/\D/g, '')) || 0;

    const weekdayEval = validatePartnerPriceChange(activeDest.htm.weekday, weekday, {
      label: 'Harga Tiket Masuk (HTM)',
    });
    if (!weekdayEval.valid) {
      showToast({ variant: 'warning', title: weekdayEval.error ?? 'HTM tidak valid' });
      return;
    }
    const weekendEval = validatePartnerPriceChange(activeDest.htm.weekend, weekend, {
      label: 'Harga Tiket Akhir Pekan',
    });
    if (!weekendEval.valid) {
      showToast({ variant: 'warning', title: weekendEval.error ?? 'HTM akhir pekan tidak valid' });
      return;
    }

    const priceChanged =
      weekday !== activeDest.htm.weekday ||
      weekend !== activeDest.htm.weekend ||
      motor !== activeDest.htm.parkingMotor ||
      car !== activeDest.htm.parkingCar;

    if (priceChanged) {
      setPendingPricePayload({
        weekday,
        weekend,
        motor,
        car,
        warning: weekdayEval.warning ?? weekendEval.warning,
      });
      setPriceConfirmModalOpen(true);
      return;
    }

    void handleExecuteSavePricingAndHours({ weekday, weekend, motor, car });
  };

  const handleExecuteSavePricingAndHours = async (payload: {
    weekday: number;
    weekend: number;
    motor: number;
    car: number;
  }) => {
    if (!activeDest || !user?.pokdarwisId) return;
    setSavingForm(true);
    try {
      await partnerService.updatePricing(activeDest.id, user.pokdarwisId, {
        weekday: payload.weekday,
        weekend: payload.weekend,
        parkingMotor: payload.motor,
        parkingCar: payload.car,
        actorName: user.name,
      });
      await partnerService.updateHours(
        activeDest.id,
        user.pokdarwisId,
        openTime,
        closeTime,
        user.name,
      );
      setPriceConfirmModalOpen(false);
      setPendingPricePayload(null);
      setSuccessBanner(
        `Tarif resmi ${formatRupiah(payload.weekday)} dan jam buka ${openTime}–${closeTime} WIB tersimpan.`,
      );
    } catch (err) {
      showToast({
        variant: 'danger',
        title: 'Gagal menyimpan perubahan',
        description: err instanceof Error ? err.message : 'Coba beberapa saat lagi.',
      });
    } finally {
      setSavingForm(false);
    }
  };

  if (!user) {
    return (
      <div className="space-y-3 p-4">
        <Skeleton className="h-24 w-full" rounded="card" />
        <Skeleton className="h-44 w-full" rounded="card" />
      </div>
    );
  }

  if (!activeDest) {
    return (
      <div className="p-4 pt-safe">
        <ErrorState
          title="Belum Ada Destinasi Terhubung"
          message="Akun Pokdarwis Anda belum memiliki destinasi aktif."
          retryLabel="Muat Ulang"
          onRetry={() => window.location.reload()}
        />
      </div>
    );
  }

  return (
    <div className="space-y-5 px-4 pb-24 pt-safe">
      {/* Offline Signal Banner */}
      {!isOnline && (
        <div className="mt-3 flex items-center gap-2.5 rounded-card border border-status-warningText/40 bg-status-warningBg px-4 py-3 text-label font-semibold text-status-warningText">
          <WifiOff className="h-5 w-5 shrink-0" strokeWidth={1.75} />
          <span>Tidak ada sinyal. Perubahan akan dikirim saat tersambung</span>
        </div>
      )}

      {/* High-Contrast Header */}
      <header className="flex items-start justify-between gap-3 pt-3">
        <div className="min-w-0">
          <p className="text-label font-bold text-ocean">WisataKita Mitra</p>
          <h1 className="text-[24px] font-extrabold leading-tight text-ink">
            Halo, {pokdarwis?.name ?? 'Pokdarwis'}
          </h1>
          <p className="mt-0.5 text-label font-medium text-ink/75">
            {pokdarwis?.village}, {pokdarwis?.regency}
          </p>
        </div>

        <a
          href={pokdarwis?.whatsappUrl ?? 'https://wa.me/6281199887766'}
          target="_blank"
          rel="noreferrer"
          className="tap-feedback inline-flex min-h-[52px] shrink-0 items-center gap-2 rounded-button bg-status-successBg px-4 text-label font-bold text-status-successText"
        >
          <MessageCircle className="h-5 w-5" strokeWidth={1.75} />
          <span>Bantuan WA Pendamping</span>
        </a>
      </header>

      {/* Large Mint Feedback Banner */}
      {successBanner && (
        <div className="flex items-start justify-between gap-3 rounded-card border-2 border-status-successText/30 bg-status-successBg p-4 text-status-successText">
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0" strokeWidth={2} />
            <p className="text-body font-bold leading-snug">{successBanner}</p>
          </div>
          <button
            type="button"
            onClick={() => setSuccessBanner(null)}
            className="text-caption font-bold underline"
          >
            Tutup
          </button>
        </div>
      )}

      {/* Compact Active Destination Selector (when Pokdarwis manages > 1 destination) */}
      {destinations.length > 1 && (
        <Card padding="md" className="space-y-2">
          <p className="flex items-center gap-1.5 text-label font-bold text-ink">
            <MapPin className="h-4 w-4 text-ocean" strokeWidth={1.75} />
            Destinasi yang Sedang Dikelola:
          </p>
          <div className="flex flex-wrap gap-2">
            {destinations.map((dest) => {
              const selected = dest.id === activeDest.id;
              return (
                <button
                  key={dest.id}
                  type="button"
                  onClick={() => setSelectedDestId(dest.id)}
                  className={cn(
                    'min-h-[48px] rounded-button border px-4 py-2 text-label font-bold transition-all',
                    selected
                      ? 'border-ocean bg-ocean text-white shadow-soft'
                      : 'border-line bg-surface text-ink hover:bg-canvas',
                  )}
                >
                  {dest.name}
                </button>
              );
            })}
          </div>
        </Card>
      )}

      {/* 1. Status Wisata Hari Ini */}
      <Card
        padding="lg"
        className={cn(
          'space-y-3 border-2',
          activeDest.isPartnerOpenOverride
            ? 'border-status-successText/30 bg-status-successBg/30'
            : 'border-status-warningText/30 bg-status-warningBg/40',
        )}
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-subtitle font-extrabold text-ink">Status Wisata Hari Ini</h2>
          <Badge variant={activeDest.isPartnerOpenOverride ? 'success' : 'warning'}>
            {activeDest.isPartnerOpenOverride
              ? 'BUKA — Menerima Pengunjung'
              : 'TUTUP SEMENTARA'}
          </Badge>
        </div>

        <Toggle
          size="mitra"
          label={
            activeDest.isPartnerOpenOverride
              ? 'BUKA — Menerima Pengunjung'
              : 'TUTUP — Pengunjung Tidak Bisa Pesan'
          }
          description="Geser untuk menutup sementara jika cuaca buruk atau perawatan jalur"
          checked={activeDest.isPartnerOpenOverride}
          disabled={savingStatus}
          onChange={(next) => void handleToggleSwitch(next)}
        />

        {!activeDest.isPartnerOpenOverride && activeDest.closureReason && (
          <p className="rounded-button bg-surface px-3.5 py-2.5 text-label font-semibold text-status-warningText">
            Alasan: {activeDest.closureReason} · Perkiraan buka: {activeDest.estimatedReopen ?? 'Menunggu cuaca membaik'}
          </p>
        )}
      </Card>

      {/* 2. Cek & Terima Tiket Pengunjung */}
      <Card padding="lg" className="space-y-4">
        <div>
          <h2 className="text-subtitle font-extrabold text-ink">Cek & Terima Tiket Pengunjung</h2>
          <p className="mt-0.5 text-label text-ink/75">
            Pindai kode QR dari HP pengunjung di pintu masuk
          </p>
        </div>

        <Button
          size="mitra"
          variant="secondary"
          fullWidth
          className="min-h-[60px] bg-iceblue text-[18px] font-extrabold text-ocean"
          leftIcon={<QrCode className="h-6 w-6" strokeWidth={2} />}
          onClick={() => navigate('/mitra/scan')}
        >
          Scan QR Tiket Pengunjung
        </Button>

        <div className="space-y-2.5 border-t border-line pt-3">
          <p className="text-label font-extrabold text-ink">
            Pesanan Masuk Hari Ini ({todayReadyOrders.length} Tiket)
          </p>

          {todayReadyOrders.length === 0 ? (
            <p className="rounded-button bg-canvas px-4 py-3 text-label text-ink/75">
              Semua tiket hari ini sudah dikonfirmasi masuk atau belum ada pesanan masuk.
            </p>
          ) : (
            <div className="space-y-2.5">
              {todayReadyOrders.map((order) => (
                <div
                  key={order.id}
                  className="flex flex-col gap-3 rounded-card border border-line bg-canvas p-3.5"
                >
                  <div>
                    <p className="text-[18px] font-extrabold text-ink">
                      Kode #{order.code} · {order.visitorCount} Orang
                    </p>
                    <p className="text-label font-semibold text-status-successText">
                      {order.visitorName} · Lunas {formatRupiah(order.ticketSubtotal)}
                    </p>
                  </div>
                  <Button
                    size="mitra"
                    variant="primary"
                    fullWidth
                    className="bg-status-successText hover:bg-emerald-800"
                    leftIcon={<CheckCircle2 className="h-5 w-5" strokeWidth={2} />}
                    onClick={() => navigate(`/mitra/hasil/${encodeURIComponent(order.code)}`)}
                  >
                    Konfirmasi Masuk
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      </Card>

      {/* 3. Atur Harga Tiket & Jam Buka */}
      <Card padding="lg" className="space-y-4">
        <div>
          <h2 className="text-subtitle font-extrabold text-ink">Atur Harga Tiket & Jam Buka</h2>
          <p className="mt-0.5 flex items-center gap-1.5 text-caption font-semibold text-ink/75">
            <CalendarClock className="h-4 w-4 text-ocean" strokeWidth={1.75} />
            Terakhir diperbarui: {formatRelativeUpdate(activeDest.htm.updatedAt)} (
            {formatTimeWib(activeDest.htm.updatedAt)})
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Input
            mitraSize
            label="Harga Tiket Masuk (Hari Kerja)"
            inputMode="numeric"
            value={weekdayHtm}
            onChange={(e) => setWeekdayHtm(e.target.value)}
            leftIcon={<span className="text-label font-bold text-ink">Rp</span>}
          />
          <Input
            mitraSize
            label="Harga Tiket (Akhir Pekan)"
            inputMode="numeric"
            value={weekendHtm}
            onChange={(e) => setWeekendHtm(e.target.value)}
            leftIcon={<span className="text-label font-bold text-ink">Rp</span>}
          />
          <Input
            mitraSize
            label="Parkir Motor"
            inputMode="numeric"
            value={parkingMotor}
            onChange={(e) => setParkingMotor(e.target.value)}
            leftIcon={<span className="text-label font-bold text-ink">Rp</span>}
          />
          <Input
            mitraSize
            label="Parkir Mobil"
            inputMode="numeric"
            value={parkingCar}
            onChange={(e) => setParkingCar(e.target.value)}
            leftIcon={<span className="text-label font-bold text-ink">Rp</span>}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="mitra-open-time" className="mb-1.5 block text-label font-bold text-ink">
              Jam Buka
            </label>
            <input
              id="mitra-open-time"
              type="time"
              value={openTime}
              onChange={(e) => setOpenTime(e.target.value)}
              className="min-h-[52px] w-full rounded-button border border-line bg-surface px-3.5 text-[18px] font-bold text-ink"
            />
          </div>
          <div>
            <label htmlFor="mitra-close-time" className="mb-1.5 block text-label font-bold text-ink">
              Jam Tutup
            </label>
            <input
              id="mitra-close-time"
              type="time"
              value={closeTime}
              onChange={(e) => setCloseTime(e.target.value)}
              className="min-h-[52px] w-full rounded-button border border-line bg-surface px-3.5 text-[18px] font-bold text-ink"
            />
          </div>
        </div>

        <Button
          size="mitra"
          fullWidth
          loading={savingForm}
          leftIcon={<Save className="h-5 w-5" strokeWidth={1.75} />}
          onClick={handleAttemptSavePricingAndHours}
        >
          Simpan Perubahan
        </Button>
      </Card>

      {/* Sticky Bottom Summary Pill */}
      {summary && (
        <div className="sticky bottom-3 z-20 pt-1">
          <button
            type="button"
            onClick={() => navigate('/mitra/retribusi')}
            className="tap-feedback flex min-h-[54px] w-full items-center justify-between gap-2 rounded-pill border border-ocean/30 bg-ocean px-5 py-3 text-left text-white shadow-card"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <Wallet className="h-5 w-5 shrink-0" strokeWidth={1.75} />
              <span className="truncate text-label font-bold">
                Total Retribusi Minggu Ini: {formatRupiah(summary.weeklyTicketRevenue)} · Jadwal Cair: Senin
              </span>
            </div>
          </button>
        </div>
      )}

      {/* Closure Reason Confirmation Sheet */}
      <BottomSheet
        open={closeSheetOpen}
        onClose={() => setCloseSheetOpen(false)}
        title="Tutup Wisata Sementara?"
      >
        <div className="space-y-4 pb-3">
          <div className="rounded-button bg-status-warningBg p-3.5 text-label font-semibold text-status-warningText">
            Pengunjung yang sudah punya tiket aktif akan langsung diberi tahu lewat notifikasi.
          </div>

          <div className="space-y-2">
            <p className="text-label font-bold text-ink">Pilih Alasan Penutupan</p>
            <div className="flex flex-wrap gap-2">
              {CLOSURE_REASONS.map((reason) => (
                <Chip
                  key={reason}
                  selected={closureReason === reason}
                  onClick={() => setClosureReason(reason)}
                >
                  {reason}
                </Chip>
              ))}
            </div>
          </div>

          <Input
            mitraSize
            label="Perkiraan Buka Kembali"
            value={estimatedReopen}
            onChange={(e) => setEstimatedReopen(e.target.value)}
            placeholder="Contoh: Besok pagi pukul 07:00 WIB"
          />

          <div className="grid grid-cols-2 gap-2.5 pt-2">
            <Button size="mitra" variant="outline" onClick={() => setCloseSheetOpen(false)}>
              Batal
            </Button>
            <Button
              size="mitra"
              variant="danger"
              loading={savingStatus}
              onClick={() => void handleConfirmClose()}
            >
              Ya, Tutup Sementara
            </Button>
          </div>
        </div>
      </BottomSheet>

      {/* Price Impact Confirmation Modal */}
      <Modal
        open={priceConfirmModalOpen}
        onClose={() => setPriceConfirmModalOpen(false)}
        title="Konfirmasi Ubah Harga Tiket?"
        footer={
          <div className="grid grid-cols-2 gap-2">
            <Button
              size="mitra"
              variant="outline"
              onClick={() => setPriceConfirmModalOpen(false)}
            >
              Batal
            </Button>
            <Button
              size="mitra"
              loading={savingForm}
              onClick={() =>
                pendingPricePayload && void handleExecuteSavePricingAndHours(pendingPricePayload)
              }
            >
              Ya, Simpan Harga
            </Button>
          </div>
        }
      >
        <div className="space-y-3">
          {pendingPricePayload?.warning && (
            <div className="flex items-start gap-2 rounded-button bg-status-warningBg p-3 text-label font-bold text-status-warningText">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" strokeWidth={1.75} />
              <span>{pendingPricePayload.warning}</span>
            </div>
          )}
          <p className="text-body leading-relaxed text-ink">
            Harga baru berlaku untuk pesanan berikutnya, sedangkan tiket yang sudah dibayar oleh
            pengunjung tetap mengikuti harga lama.
          </p>
        </div>
      </Modal>
    </div>
  );
}
