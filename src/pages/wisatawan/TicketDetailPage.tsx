import { BookingCalendar } from '@/components/domain/BookingCalendar';
import {
  BottomSheet,
  Button,
  Chip,
  ErrorState,
  SegmentedControl,
  Skeleton,
  TopBar,
} from '@/components/ui';
import { calculateRefund, canRescheduleBooking } from '@/lib/bookingMachine';
import { cn } from '@/lib/cn';
import { formatBookingStatusLabel, formatDateId, formatRupiah } from '@/lib/format';
import { bookings as bookingsService, tickets as ticketsService } from '@/services';
import { useAppStore } from '@/store/useAppStore';
import { useToastStore } from '@/store/useToastStore';
import type { Booking } from '@/types';
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Lock,
  Map as MapIcon,
  Share2,
  ShieldCheck,
  Sun,
  UserCheck,
  WifiOff,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

type ManageSheetTab = 'reschedule' | 'cancel';

const CANCEL_REASONS = [
  'Perubahan rencana perjalanan',
  'Cuaca atau akses kurang mendukung',
  'Salah memilih tanggal atau jumlah orang',
  'Kendala mendadak keluarga/pekerjaan',
];

export function TicketDetailPage() {
  const { kode } = useParams<{ kode: string }>();
  const navigate = useNavigate();
  const showToast = useToastStore((s) => s.showToast);

  const storeBookings = useAppStore((s) => s.bookings);
  const destinations = useAppStore((s) => s.destinations);
  const guides = useAppStore((s) => s.guides);

  const [booking, setBooking] = useState<Booking | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [brightnessBoost, setBrightnessBoost] = useState(true);

  const [manageOpen, setManageOpen] = useState(false);
  const [manageTab, setManageTab] = useState<ManageSheetTab>('reschedule');
  const [newVisitDate, setNewVisitDate] = useState('');
  const [cancelReason, setCancelReason] = useState('');
  const [submittingAction, setSubmittingAction] = useState(false);

  const loadTicket = useCallback(async () => {
    if (!kode) return;
    try {
      setError(null);
      setLoading(true);
      const found = await ticketsService.getByCode(kode);
      if (found.status === 'lunas' && !found.offlineReady) {
        const synced = await ticketsService.ensureOfflineReady(found.code);
        setBooking(synced);
        setNewVisitDate(synced.visitDate);
      } else {
        setBooking(found);
        setNewVisitDate(found.visitDate);
      }
    } catch {
      // Offline fallback directly from persisted Zustand cache
      const offlineMatch = storeBookings.find(
        (b) => b.code.toUpperCase() === kode.trim().toUpperCase(),
      );
      if (offlineMatch) {
        setBooking(offlineMatch);
        setNewVisitDate(offlineMatch.visitDate);
      } else {
        setError(`E-Ticket ${kode} tidak ditemukan di penyimpanan lokal.`);
      }
    } finally {
      setLoading(false);
    }
  }, [kode, storeBookings]);

  useEffect(() => {
    void loadTicket();
  }, [loadTicket]);

  // Screen WakeLock attempt when viewing an active QR pass
  useEffect(() => {
    if (!brightnessBoost || booking?.status !== 'lunas') return;
    let wakeLock: { release: () => Promise<void> } | null = null;
    const navWithWakeLock = navigator as Navigator & {
      wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> };
    };
    if (navWithWakeLock.wakeLock) {
      void navWithWakeLock.wakeLock
        .request('screen')
        .then((sentinel) => {
          wakeLock = sentinel;
        })
        .catch(() => {
          // Ignore permission / unsupported browser error
        });
    }
    return () => {
      if (wakeLock) {
        void wakeLock.release().catch(() => {});
      }
    };
  }, [booking?.status, brightnessBoost]);

  const destination = useMemo(
    () => destinations.find((d) => d.id === booking?.destinationId),
    [booking?.destinationId, destinations],
  );

  const guide = useMemo(
    () => (booking?.guideId ? guides.find((g) => g.id === booking.guideId) ?? null : null),
    [booking?.guideId, guides],
  );

  const refundEvaluation = useMemo(
    () => (booking ? calculateRefund(booking) : null),
    [booking],
  );

  const isReschedulable = booking ? canRescheduleBooking(booking) : false;

  const handleSharePass = async () => {
    if (!booking) return;
    const text = `E-Ticket WisataKita (${booking.code})\nDestinasi: ${destination?.name ?? '-'}\nTanggal: ${formatDateId(booking.visitDate, 'EEEE, d MMM yyyy')}\nJumlah: ${booking.visitorCount} orang\nTotal Resmi: ${formatRupiah(booking.totalAmount)}`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: `E-Ticket ${booking.code}`,
          text,
        });
        return;
      } catch {
        // Fallback to clipboard copy
      }
    }
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Ignore
    }
    showToast({
      variant: 'success',
      title: 'Info E-Ticket disalin',
      description: 'Ringkasan tiket siap ditempel ke WhatsApp atau catatan Anda.',
    });
  };

  const handleConfirmReschedule = async () => {
    if (!booking || !newVisitDate || newVisitDate === booking.visitDate) return;
    setSubmittingAction(true);
    try {
      const updated = await bookingsService.reschedule(booking.id, newVisitDate);
      setBooking(updated);
      setManageOpen(false);
      showToast({
        variant: 'success',
        title: 'Jadwal kunjungan diperbarui',
        description: `Jadwal baru Anda adalah ${formatDateId(updated.visitDate, 'EEEE, d MMM yyyy')}.`,
      });
    } catch (err) {
      showToast({
        variant: 'danger',
        title: 'Gagal mengubah jadwal',
        description: err instanceof Error ? err.message : 'Silakan pilih tanggal lain.',
      });
    } finally {
      setSubmittingAction(false);
    }
  };

  const handleConfirmCancel = async () => {
    if (!booking) return;
    setSubmittingAction(true);
    try {
      const cancelled = await bookingsService.cancel(
        booking.id,
        cancelReason || undefined,
      );
      setBooking(cancelled);
      setManageOpen(false);
      showToast({
        variant: 'info',
        title: `Pesanan ${cancelled.code} dibatalkan`,
        description:
          (cancelled.refundAmount ?? 0) > 0
            ? `Refund ${formatRupiah(cancelled.refundAmount ?? 0)} sedang diproses.`
            : 'Kuota kunjungan Anda telah dilepas kembali.',
      });
    } catch (err) {
      showToast({
        variant: 'danger',
        title: 'Gagal membatalkan pesanan',
        description: err instanceof Error ? err.message : 'Coba beberapa saat lagi.',
      });
    } finally {
      setSubmittingAction(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-full bg-canvas p-4 space-y-4">
        <Skeleton className="h-12 w-40" />
        <Skeleton className="h-[420px] w-full" rounded="card" />
      </div>
    );
  }

  if (error || !booking) {
    return (
      <div className="min-h-full bg-canvas">
        <TopBar
          title="E-Ticket"
          leftSlot={
            <button
              type="button"
              aria-label="Kembali"
              onClick={() => navigate('/tiket')}
              className="inline-flex h-10 w-10 items-center justify-center rounded-pill text-ink hover:bg-slate-100"
            >
              <ArrowLeft className="h-5 w-5" strokeWidth={1.5} />
            </button>
          }
        />
        <div className="p-4">
          <ErrorState message={error ?? 'E-Ticket tidak ditemukan.'} onRetry={() => void loadTicket()} />
        </div>
      </div>
    );
  }

  const isUsed = booking.status === 'digunakan';
  const isCancelledOrExpired =
    booking.status === 'dibatalkan' || booking.status === 'kedaluwarsa';
  const qrPayload = JSON.stringify({
    code: booking.code,
    signature: booking.qrSignature ?? `SIG-${booking.code}`,
    destinationId: booking.destinationId,
    visitDate: booking.visitDate,
    visitorCount: booking.visitorCount,
  });

  return (
    <div
      className={cn(
        'flex flex-1 flex-col overflow-y-auto pb-10 transition-colors no-scrollbar',
        brightnessBoost && booking.status === 'lunas' ? 'bg-white' : 'bg-canvas',
      )}
    >
      <TopBar
        title="E-Ticket Digital"
        subtitle={booking.code}
        leftSlot={
          <button
            type="button"
            aria-label="Kembali ke Tiket Saya"
            onClick={() => navigate('/tiket')}
            className="inline-flex h-10 w-10 items-center justify-center rounded-pill text-ink hover:bg-slate-100"
          >
            <ArrowLeft className="h-5 w-5" strokeWidth={1.5} />
          </button>
        }
        rightSlot={
          booking.status === 'lunas' ? (
            <button
              type="button"
              onClick={() => setBrightnessBoost((v) => !v)}
              className={cn(
                'inline-flex items-center gap-1 rounded-pill border px-2.5 py-1 text-[11px] font-semibold transition-colors',
                brightnessBoost
                  ? 'border-ocean bg-iceblue text-ocean'
                  : 'border-line bg-surface text-muted',
              )}
              aria-label="Mode layar terang untuk pindai QR"
            >
              <Sun className="h-3.5 w-3.5" strokeWidth={1.5} />
              Terang
            </button>
          ) : undefined
        }
      />

      <div className="space-y-4 px-4 pt-3">
        {/* Main Digital Pass Card */}
        <div className="overflow-hidden rounded-card border border-line bg-surface shadow-card">
          {/* Sky Blue Official Header */}
          <div className="bg-gradient-to-r from-ocean to-skyaccent px-5 py-4 text-surface">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-iceblue">
                  WisataKita · Tiket Retribusi Resmi Pokdarwis
                </p>
                <h1 className="mt-1 text-title font-bold leading-snug text-surface">
                  {destination?.name ?? 'Destinasi Jawa Timur'}
                </h1>
                <p className="text-caption text-iceblue/90">{destination?.regency}</p>
              </div>
              {booking.offlineReady && (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-pill bg-surface/20 px-2.5 py-1 text-[11px] font-semibold text-surface">
                  <WifiOff className="h-3 w-3" strokeWidth={1.5} />
                  Siap Offline
                </span>
              )}
            </div>
          </div>

          {/* QR Centerpiece */}
          <div className="relative mx-5 mt-5 flex flex-col items-center rounded-card bg-canvas px-4 py-5">
            <div
              className={cn(
                'relative rounded-button border border-line bg-white p-3.5 shadow-soft',
                (isUsed || isCancelledOrExpired) && 'opacity-25',
              )}
            >
              <QRCodeSVG
                value={qrPayload}
                size={172}
                fgColor="#0F172A"
                bgColor="#FFFFFF"
                level="M"
              />
            </div>

            {isUsed && (
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <div className="-rotate-6 rounded-button border-2 border-status-successText bg-status-successBg/95 px-4 py-2 text-center shadow-card">
                  <p className="flex items-center justify-center gap-1.5 text-subtitle font-extrabold tracking-wider text-status-successText">
                    <CheckCircle2 className="h-5 w-5" strokeWidth={2} />
                    SUDAH DIGUNAKAN
                  </p>
                  {booking.usedAt && (
                    <p className="mt-0.5 text-[11px] font-semibold text-status-successText">
                      Divalidasi {formatDateId(booking.usedAt, 'd MMM yyyy, HH:mm')} WIB
                    </p>
                  )}
                </div>
              </div>
            )}

            {isCancelledOrExpired && (
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <div className="flex items-center gap-1.5 rounded-button border border-status-dangerText/40 bg-status-dangerBg/95 px-3.5 py-2 text-label font-bold text-status-dangerText">
                  <Lock className="h-4 w-4" strokeWidth={1.5} />
                  {formatBookingStatusLabel(booking.status).toUpperCase()}
                </div>
              </div>
            )}

            <p className="mt-3 font-mono text-title font-extrabold tracking-[0.14em] text-ink">
              {booking.code}
            </p>
            <p className="mt-0.5 text-center text-caption text-muted">
              {isUsed
                ? 'QR dinonaktifkan setelah validasi di pintu masuk.'
                : 'Tunjukkan ke petugas Pokdarwis di loket masuk'}
            </p>
          </div>

          {/* Perforated Divider */}
          <div className="relative my-4 flex items-center">
            <span className="-ml-2.5 h-5 w-5 rounded-full border-r border-line/80 bg-canvas" />
            <div className="mx-2 flex-1 border-t border-dashed border-line" />
            <span className="-mr-2.5 h-5 w-5 rounded-full border-l border-line/80 bg-canvas" />
          </div>

          {/* Visit Metadata Rows */}
          <div className="grid grid-cols-2 gap-x-4 gap-y-3 px-5 pb-4 text-label">
            <div>
              <p className="text-caption text-muted">Destinasi</p>
              <p className="truncate font-semibold text-ink">
                {destination?.name ?? 'Destinasi Wisata'}
              </p>
            </div>
            <div>
              <p className="text-caption text-muted">Tanggal Kunjungan</p>
              <p className="font-semibold text-ink">
                {formatDateId(booking.visitDate, 'EEE, d MMM yyyy')}
              </p>
            </div>
            <div>
              <p className="text-caption text-muted">Nama Pemesan</p>
              <p className="truncate font-semibold text-ink">{booking.visitorName}</p>
            </div>
            <div>
              <p className="text-caption text-muted">Jumlah Pengunjung</p>
              <p className="font-semibold text-ink">{booking.visitorCount} orang</p>
            </div>
            <div>
              <p className="text-caption text-muted">Metode Bayar</p>
              <p className="font-semibold text-ink">
                {booking.paymentMethod === 'qris'
                  ? 'QRIS'
                  : booking.paymentMethod === 'ewallet'
                    ? 'E-Wallet'
                    : 'Virtual Account Bank'}
              </p>
            </div>
            <div>
              <p className="text-caption text-muted">Waktu Terbit</p>
              <p className="font-semibold text-ink">
                {formatDateId(booking.paidAt ?? booking.createdAt, 'd MMM yyyy, HH:mm')} WIB
              </p>
            </div>
            {guide && (
              <div className="col-span-2 flex items-center gap-2 rounded-button bg-iceblue/60 px-3 py-2 text-caption text-ink">
                <UserCheck className="h-4 w-4 shrink-0 text-ocean" strokeWidth={1.5} />
                <span>
                  Pemandu Lokal: <strong>{guide.name}</strong> · {guide.phone}
                </span>
              </div>
            )}
          </div>

          {/* Mint Verification & Cost Breakdown Box (No internal commission exposed) */}
          <div className="border-t border-status-successText/15 bg-status-successBg px-5 py-3.5 text-status-successText">
            <div className="flex items-start gap-2 text-caption font-bold">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.5} />
              <span>
                Lunas {formatRupiah(booking.totalAmount)} ({booking.visitorCount} x HTM{' '}
                {formatRupiah(
                  Math.round(booking.ticketSubtotal / Math.max(1, booking.visitorCount)),
                )}
                ). Tidak ada biaya tambahan di loket (Bebas Pungli)
              </span>
            </div>
            <div className="mt-2 space-y-1 border-t border-status-successText/15 pt-2 text-caption">
              <div className="flex justify-between">
                <span>Tiket Retribusi</span>
                <span className="font-semibold tabular-nums">
                  {formatRupiah(booking.ticketSubtotal)}
                </span>
              </div>
              {(booking.parkingFee ?? 0) > 0 && (
                <div className="flex justify-between">
                  <span>Parkir Resmi</span>
                  <span className="font-semibold tabular-nums">
                    {formatRupiah(booking.parkingFee ?? 0)}
                  </span>
                </div>
              )}
              {booking.guideFee > 0 && (
                <div className="flex justify-between">
                  <span>Pemandu Lokal</span>
                  <span className="font-semibold tabular-nums">
                    {formatRupiah(booking.guideFee)}
                  </span>
                </div>
              )}
              <div className="flex justify-between font-bold">
                <span>Total Dibayar Lunas</span>
                <span className="tabular-nums">{formatRupiah(booking.totalAmount)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="space-y-2.5">
          <div className="grid grid-cols-2 gap-2.5">
            <Button
              variant="secondary"
              leftIcon={<MapIcon className="h-4 w-4" strokeWidth={1.5} />}
              onClick={() => navigate(`/destinasi/${booking.destinationId}/peta`)}
            >
              Buka Peta Offline
            </Button>
            <Button
              variant="secondary"
              leftIcon={<Share2 className="h-4 w-4" strokeWidth={1.5} />}
              onClick={() => void handleSharePass()}
            >
              Bagikan Tiket
            </Button>
          </div>

          {booking.status === 'lunas' && (
            <Button
              variant="secondary"
              fullWidth
              leftIcon={<Calendar className="h-4 w-4" strokeWidth={1.5} />}
              onClick={() => {
                setManageTab('reschedule');
                setManageOpen(true);
              }}
            >
              Batalkan / Ubah Jadwal
            </Button>
          )}

          <Button
            variant="ghost"
            fullWidth
            leftIcon={<AlertTriangle className="h-4 w-4 text-status-warningText" strokeWidth={1.5} />}
            onClick={() =>
              navigate(
                `/lapor/baru?dest=${encodeURIComponent(booking.destinationId)}&bookingId=${encodeURIComponent(booking.id)}`,
              )
            }
          >
            Laporkan Kendala / Pungli
          </Button>
        </div>
      </div>

      {/* Cancel & Reschedule BottomSheet */}
      <BottomSheet
        open={manageOpen}
        onClose={() => setManageOpen(false)}
        title={`Kelola Tiket ${booking.code}`}
      >
        <div className="space-y-4 pb-3">
          <SegmentedControl<ManageSheetTab>
            value={manageTab}
            onChange={setManageTab}
            options={[
              { value: 'reschedule', label: 'Ubah Jadwal' },
              { value: 'cancel', label: 'Batalkan Pesanan' },
            ]}
          />

          {manageTab === 'reschedule' ? (
            <div className="space-y-3">
              <div className="rounded-button bg-iceblue/60 p-3 text-caption text-ink">
                {isReschedulable
                  ? 'Anda berhak 1x perubahan jadwal kunjungan gratis sebelum hari keberangkatan.'
                  : 'Kesempatan ubah jadwal gratis (1 kali) untuk tiket ini sudah digunakan.'}
              </div>

              {destination && isReschedulable && (
                <BookingCalendar
                  destination={destination}
                  bookings={storeBookings}
                  selectedDate={newVisitDate}
                  onSelectDate={setNewVisitDate}
                  visitorCount={booking.visitorCount}
                  selectedGuide={guide}
                  excludeBookingId={booking.id}
                />
              )}

              <Button
                variant="primary"
                fullWidth
                loading={submittingAction}
                disabled={
                  !isReschedulable || !newVisitDate || newVisitDate === booking.visitDate
                }
                onClick={() => void handleConfirmReschedule()}
              >
                Simpan Jadwal Baru
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {refundEvaluation && (
                <div
                  className={cn(
                    'rounded-button p-3.5 text-caption',
                    refundEvaluation.eligibleForFullRefund
                      ? 'bg-status-successBg text-status-successText'
                      : 'bg-status-warningBg text-status-warningText',
                  )}
                >
                  <p className="font-bold">
                    Estimasi Pengembalian Dana:{' '}
                    {formatRupiah(refundEvaluation.refundAmount)} (
                    {refundEvaluation.refundPercentage}%)
                  </p>
                  <p className="mt-1 leading-relaxed">{refundEvaluation.ruleSummary}</p>
                </div>
              )}

              <div className="space-y-2">
                <p className="text-caption font-semibold text-ink">
                  Alasan Pembatalan (Opsional)
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {CANCEL_REASONS.map((reason) => (
                    <Chip
                      key={reason}
                      selected={cancelReason === reason}
                      onClick={() =>
                        setCancelReason((prev) => (prev === reason ? '' : reason))
                      }
                    >
                      {reason}
                    </Chip>
                  ))}
                </div>
              </div>

              <Button
                variant="danger"
                fullWidth
                loading={submittingAction}
                onClick={() => void handleConfirmCancel()}
              >
                Konfirmasi Pembatalan
              </Button>
            </div>
          )}
        </div>
      </BottomSheet>
    </div>
  );
}
