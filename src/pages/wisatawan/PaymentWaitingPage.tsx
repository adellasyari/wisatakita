import {
  Badge,
  Button,
  Card,
  ErrorState,
  Skeleton,
  TopBar,
} from '@/components/ui';
import { cn } from '@/lib/cn';
import { formatDateId, formatRupiah } from '@/lib/format';
import {
  bookings as bookingsService,
  payments as paymentsService,
  type PaymentChargeInfo,
  type PaymentStatusResult,
} from '@/services';
import { useAppStore, type PaymentDemoOutcome } from '@/store/useAppStore';
import { useToastStore } from '@/store/useToastStore';
import type { Booking } from '@/types';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  Download,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Ticket,
  XCircle,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { motion } from 'framer-motion';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

function formatCountdown(remainingMs: number): string {
  const clamped = Math.max(0, Math.floor(remainingMs / 1000));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function PaymentWaitingPage() {
  const { bookingId } = useParams<{ bookingId: string }>();
  const navigate = useNavigate();
  const showToast = useToastStore((s) => s.showToast);

  const destinations = useAppStore((s) => s.destinations);
  const demoOutcome = useAppStore((s) => s.paymentDemoOutcome);
  const setDemoOutcome = useAppStore((s) => s.setPaymentDemoOutcome);

  const [booking, setBooking] = useState<Booking | null>(null);
  const [charge, setCharge] = useState<PaymentChargeInfo | null>(null);
  const [statusResult, setStatusResult] = useState<PaymentStatusResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [nowMs, setNowMs] = useState(() => Date.now());
  const [selectedEwallet, setSelectedEwallet] = useState<'GoPay' | 'OVO' | 'DANA' | 'ShopeePay'>('GoPay');
  const [bankAccordionOpen, setBankAccordionOpen] = useState<string | null>('BCA / BRI / Mandiri');
  const [processingDemo, setProcessingDemo] = useState(false);

  const qrSvgWrapperRef = useRef<HTMLDivElement | null>(null);

  const loadPaymentData = useCallback(async () => {
    if (!bookingId) return;
    try {
      setError(null);
      setLoading(true);
      const found = await bookingsService.getById(bookingId);
      setBooking(found);

      if (found.status === 'menunggu_pembayaran') {
        const info = await paymentsService.createCharge(found.id, found.paymentMethod);
        setCharge(info);
      } else {
        setStatusResult({
          booking: found,
          paymentStatus:
            found.status === 'lunas' || found.status === 'digunakan'
              ? 'lunas'
              : found.status === 'kedaluwarsa'
                ? 'kedaluwarsa'
                : 'gagal',
          message: '',
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat informasi pembayaran.');
    } finally {
      setLoading(false);
    }
  }, [bookingId]);

  useEffect(() => {
    void loadPaymentData();
  }, [loadPaymentData]);

  // Live 1-second countdown timer based on expiresAt
  useEffect(() => {
    if (!booking || booking.status !== 'menunggu_pembayaran') return;
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [booking]);

  // Auto-expire immediately when countdown reaches 0
  const remainingMs = useMemo(() => {
    if (!booking) return 0;
    return Math.max(0, new Date(booking.expiresAt).getTime() - nowMs);
  }, [booking, nowMs]);

  useEffect(() => {
    if (!booking || booking.status !== 'menunggu_pembayaran') return;
    if (remainingMs <= 0) {
      void paymentsService.checkStatus(booking.id, 'auto').then((res) => {
        setBooking(res.booking);
        setStatusResult(res);
      });
    }
  }, [booking, remainingMs]);

  // 3-second polling while awaiting payment
  useEffect(() => {
    if (!booking || booking.status !== 'menunggu_pembayaran') return;
    const interval = window.setInterval(() => {
      void paymentsService.checkStatus(booking.id).then((res) => {
        setBooking(res.booking);
        if (res.paymentStatus !== 'menunggu_pembayaran') {
          setStatusResult(res);
        }
      });
    }, 3000);
    return () => window.clearInterval(interval);
  }, [booking]);

  const destination = useMemo(
    () => destinations.find((d) => d.id === booking?.destinationId),
    [booking?.destinationId, destinations],
  );

  const handleSaveQrImage = () => {
    const svg = qrSvgWrapperRef.current?.querySelector('svg');
    if (!svg || !booking) return;

    const serializer = new XMLSerializer();
    const svgStr = serializer.serializeToString(svg);
    const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);

    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 480;
      canvas.height = 480;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 40, 40, 400, 400);
        const pngUrl = canvas.toDataURL('image/png');
        const link = document.createElement('a');
        link.href = pngUrl;
        link.download = `QRIS-WisataKita-${booking.code}.png`;
        link.click();
      }
      URL.revokeObjectURL(url);
      showToast({
        variant: 'success',
        title: 'Gambar QR tersimpan',
        description: `File QRIS-WisataKita-${booking.code}.png siap dipindai dari galeri.`,
      });
    };
    img.src = url;
  };

  const handleCopyVa = async () => {
    if (!charge?.virtualAccountNumber) return;
    try {
      await navigator.clipboard.writeText(charge.virtualAccountNumber);
    } catch {
      // Clipboard fallback
    }
    showToast({
      variant: 'success',
      title: 'Nomor VA disalin',
      description: `${charge.virtualAccountNumber} siap ditempel di aplikasi bank Anda.`,
    });
  };

  const handleTriggerOutcome = async (outcome: PaymentDemoOutcome) => {
    if (!booking) return;
    setProcessingDemo(true);
    setDemoOutcome(outcome);
    try {
      const res = await paymentsService.checkStatus(booking.id, outcome);
      setBooking(res.booking);
      setStatusResult(res);
      if (outcome === 'sukses') {
        setDemoOutcome('auto');
      }
    } catch (err) {
      showToast({
        variant: 'danger',
        title: 'Gagal memproses simulasi',
        description: err instanceof Error ? err.message : 'Coba lagi.',
      });
    } finally {
      setProcessingDemo(false);
    }
  };

  const handleRetryPayment = () => {
    setDemoOutcome('auto');
    setStatusResult(null);
  };

  const handleSwitchMethodOnFail = async (nextMethod: 'qris' | 'ewallet' | 'va_bank') => {
    if (!booking) return;
    setProcessingDemo(true);
    setDemoOutcome('auto');
    try {
      const updatedCharge = await paymentsService.createCharge(booking.id, nextMethod);
      setCharge(updatedCharge);
      const refreshed = await bookingsService.getById(booking.id);
      setBooking(refreshed);
      setStatusResult(null);
    } finally {
      setProcessingDemo(false);
    }
  };

  const handleReorder = () => {
    if (!booking) return;
    const qs = new URLSearchParams({
      dest: booking.destinationId,
      count: String(booking.visitorCount),
    });
    if (booking.parkingOption) qs.set('parking', booking.parkingOption);
    if (booking.guideId) qs.set('guideId', booking.guideId);
    navigate(`/pesan?${qs.toString()}`);
  };

  if (loading) {
    return (
      <div className="flex flex-1 flex-col bg-canvas">
        <TopBar title="Memuat Pembayaran" onBack={() => navigate('/tiket')} />
        <div className="space-y-4 p-4">
          <Skeleton className="h-12 w-48" />
          <Skeleton className="h-64 w-full" rounded="card" />
          <Skeleton className="h-32 w-full" rounded="card" />
        </div>
      </div>
    );
  }

  if (error || !booking) {
    return (
      <div className="min-h-full bg-canvas">
        <TopBar
          title="Pembayaran"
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
          <ErrorState
            message={error ?? 'Transaksi pembayaran tidak ditemukan.'}
            onRetry={() => void loadPaymentData()}
          />
        </div>
      </div>
    );
  }

  // DEDICATED RESULT SCREEN: LUNAS / SUDAH DIGUNAKAN (Double-payment protection)
  if (
    booking.status === 'lunas' ||
    booking.status === 'digunakan' ||
    statusResult?.paymentStatus === 'lunas'
  ) {
    return (
      <div className="flex flex-1 flex-col overflow-y-auto bg-canvas pb-8 no-scrollbar">
        <TopBar title="Status Pembayaran" onBack={() => navigate('/tiket')} />
        <div className="space-y-4 px-4 pt-6">
          <Card padding="lg" className="flex flex-col items-center text-center">
            <motion.div
              initial={{ scale: 0.72, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 260, damping: 18 }}
              className="flex h-16 w-16 items-center justify-center rounded-full bg-status-successBg text-status-successText"
            >
              <CheckCircle2 className="h-9 w-9" strokeWidth={1.5} />
            </motion.div>
            <Badge variant="success" className="mt-4">
              Pembayaran Berhasil
            </Badge>
            <h1 className="mt-2 text-title font-bold text-ink">E-Ticket {booking.code} Aktif</h1>
            <p className="mt-1.5 text-label text-muted">
              Pembayaran untuk <strong>{destination?.name ?? 'Destinasi Wisata'}</strong> (
              {formatDateId(booking.visitDate, 'd MMM yyyy')}) telah diverifikasi dan tersimpan
              untuk mode offline.
            </p>

            <div className="mt-5 w-full rounded-button bg-canvas p-3.5 text-left text-label">
              <div className="flex justify-between">
                <span className="text-muted">Kode Booking</span>
                <span className="font-mono font-bold text-ink">{booking.code}</span>
              </div>
              <div className="mt-1.5 flex justify-between">
                <span className="text-muted">Total Dibayar</span>
                <span className="font-bold tabular-nums text-ocean">
                  {formatRupiah(booking.totalAmount)}
                </span>
              </div>
            </div>

            <div className="mt-5 flex w-full flex-col gap-2.5">
              <Button
                variant="primary"
                fullWidth
                leftIcon={<Ticket className="h-4 w-4" strokeWidth={1.5} />}
                onClick={() => navigate(`/tiket/${booking.code}`)}
              >
                Lihat E-Ticket
              </Button>
              <Button variant="secondary" fullWidth onClick={() => navigate('/beranda')}>
                Kembali ke Beranda
              </Button>
            </div>
          </Card>
        </div>
      </div>
    );
  }

  // DEDICATED RESULT SCREEN: KEDALUWARSA
  if (booking.status === 'kedaluwarsa' || statusResult?.paymentStatus === 'kedaluwarsa') {
    return (
      <div className="flex flex-1 flex-col overflow-y-auto bg-canvas pb-8 no-scrollbar">
        <TopBar title="Status Pembayaran" onBack={() => navigate('/tiket')} />
        <div className="space-y-4 px-4 pt-6">
          <Card padding="lg" className="flex flex-col items-center text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-status-warningBg text-status-warningText">
              <Clock className="h-9 w-9" strokeWidth={1.5} />
            </div>
            <Badge variant="warning" className="mt-4">
              Batas Waktu Habis
            </Badge>
            <h1 className="mt-2 text-title font-bold text-ink">Pembayaran Kedaluwarsa</h1>
            <p className="mt-1.5 text-label text-muted">
              Batas waktu pembayaran 15 menit untuk kode <strong>{booking.code}</strong> telah
              berakhir dan kuota kunjungan dilepas kembali.
            </p>
            <div className="mt-5 flex w-full flex-col gap-2.5">
              <Button
                variant="primary"
                fullWidth
                leftIcon={<RefreshCw className="h-4 w-4" strokeWidth={1.5} />}
                onClick={handleReorder}
              >
                Pesan Ulang
              </Button>
              <Button variant="secondary" fullWidth onClick={() => navigate('/tiket')}>
                Ke Daftar Tiket
              </Button>
            </div>
          </Card>
        </div>
      </div>
    );
  }

  // DEDICATED RESULT SCREEN: GAGAL
  if (statusResult?.paymentStatus === 'gagal') {
    return (
      <div className="flex flex-1 flex-col overflow-y-auto bg-canvas pb-8 no-scrollbar">
        <TopBar title="Status Pembayaran" onBack={() => navigate('/tiket')} />
        <div className="space-y-4 px-4 pt-6">
          <Card padding="lg" className="flex flex-col items-center text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-status-dangerBg text-status-dangerText">
              <XCircle className="h-9 w-9" strokeWidth={1.5} />
            </div>
            <Badge variant="danger" className="mt-4">
              Pembayaran Gagal
            </Badge>
            <h1 className="mt-2 text-title font-bold text-ink">Transaksi Tidak Berhasil</h1>
            <p className="mt-1.5 text-label text-muted">{statusResult.message}</p>
            <div className="mt-5 flex w-full flex-col gap-2.5">
              <Button variant="primary" fullWidth onClick={handleRetryPayment}>
                Coba Bayar Ulang
              </Button>
              <Button
                variant="secondary"
                fullWidth
                disabled={processingDemo}
                onClick={() =>
                  void handleSwitchMethodOnFail(
                    booking.paymentMethod === 'qris' ? 'va_bank' : 'qris',
                  )
                }
              >
                Coba Metode Lain ({booking.paymentMethod === 'qris' ? 'Virtual Account' : 'QRIS'})
              </Button>
            </div>
          </Card>
        </div>
      </div>
    );
  }

  const isUnderThreeMinutes = remainingMs < 3 * 60 * 1000;

  return (
    <div className="flex flex-1 flex-col overflow-y-auto bg-canvas pb-10 no-scrollbar">
      <TopBar
        title="Selesaikan Pembayaran"
        subtitle={`Kode Pesanan ${booking.code}`}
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
      />

      <div className="space-y-4 px-4 pt-3">
        {/* Live 15-minute Countdown Banner */}
        <div
          className={cn(
            'flex items-center justify-between rounded-card px-4 py-3',
            isUnderThreeMinutes
              ? 'bg-status-warningBg text-status-warningText'
              : 'bg-iceblue text-ocean',
          )}
        >
          <div className="flex items-center gap-2 text-caption font-semibold">
            {isUnderThreeMinutes ? (
              <AlertTriangle className="h-4 w-4 shrink-0" strokeWidth={1.5} />
            ) : (
              <Clock className="h-4 w-4 shrink-0" strokeWidth={1.5} />
            )}
            <span>
              {isUnderThreeMinutes ? 'Segera bayar sebelum kedaluwarsa' : 'Sisa waktu pembayaran'}
            </span>
          </div>
          <span className="font-mono text-subtitle font-bold tabular-nums">
            {formatCountdown(remainingMs)}
          </span>
        </div>

        {/* Summary Card */}
        <Card padding="md" className="flex items-center justify-between">
          <div>
            <p className="text-caption text-muted">{destination?.name ?? 'Tiket WisataKita'}</p>
            <p className="text-title font-bold tabular-nums text-ink">
              {formatRupiah(booking.totalAmount)}
            </p>
          </div>
          <Badge variant="ice">
            {booking.paymentMethod === 'qris'
              ? 'QRIS'
              : booking.paymentMethod === 'ewallet'
                ? 'E-Wallet'
                : 'Virtual Account'}
          </Badge>
        </Card>

        {/* Method-specific View: QRIS */}
        {booking.paymentMethod === 'qris' && charge && (
          <Card padding="md" className="space-y-4">
            <div className="flex flex-col items-center rounded-card bg-canvas px-4 py-5">
              <div
                ref={qrSvgWrapperRef}
                className="rounded-button border border-line bg-surface p-3.5 shadow-soft"
              >
                <QRCodeSVG
                  value={charge.qrisPayload}
                  size={188}
                  fgColor="#0F172A"
                  bgColor="#FFFFFF"
                  level="M"
                />
              </div>
              <p className="mt-3 text-caption font-semibold text-ink">
                QRIS Resmi WisataKita · {booking.code}
              </p>
              <Button
                variant="secondary"
                size="sm"
                className="mt-3"
                leftIcon={<Download className="h-4 w-4" strokeWidth={1.5} />}
                onClick={handleSaveQrImage}
              >
                Simpan QR
              </Button>
            </div>

            <div className="space-y-2 border-t border-line/70 pt-3">
              <p className="text-caption font-bold text-ink">Cara Bayar via QRIS</p>
              <ol className="list-inside list-decimal space-y-1.5 text-caption text-muted">
                <li>Buka aplikasi e-wallet atau mobile banking di ponsel Anda.</li>
                <li>Pilih menu Scan QR lalu pindai kode di atas atau unggah gambar QR tersimpan.</li>
                <li>Pastikan nominal {formatRupiah(booking.totalAmount)} sesuai, lalu konfirmasi PIN.</li>
              </ol>
            </div>
          </Card>
        )}

        {/* Method-specific View: E-WALLET */}
        {booking.paymentMethod === 'ewallet' && charge && (
          <Card padding="md" className="space-y-4">
            <p className="text-subtitle font-bold text-ink">Bayar dengan Dompet Digital</p>
            <div className="grid grid-cols-2 gap-2">
              {(['GoPay', 'OVO', 'DANA', 'ShopeePay'] as const).map((wallet) => (
                <button
                  key={wallet}
                  type="button"
                  onClick={() => setSelectedEwallet(wallet)}
                  className={cn(
                    'rounded-button border py-2.5 text-caption font-bold transition-colors',
                    selectedEwallet === wallet
                      ? 'border-ocean bg-iceblue text-ocean'
                      : 'border-line bg-surface text-ink',
                  )}
                >
                  {wallet}
                </button>
              ))}
            </div>

            <div className="rounded-button bg-canvas p-3 text-caption text-muted">
              Ketuk tombol di bawah untuk membuka aplikasi <strong>{selectedEwallet}</strong> dan
              menyetujui tagihan sebesar{' '}
              <strong className="text-ink">{formatRupiah(charge.amount)}</strong>.
            </div>

            <Button
              variant="primary"
              fullWidth
              loading={processingDemo}
              leftIcon={<Smartphone className="h-4 w-4" strokeWidth={1.5} />}
              onClick={() => void handleTriggerOutcome('sukses')}
            >
              Buka Aplikasi {selectedEwallet}
            </Button>
          </Card>
        )}

        {/* Method-specific View: VIRTUAL ACCOUNT */}
        {booking.paymentMethod === 'va_bank' && charge && (
          <Card padding="md" className="space-y-4">
            <div>
              <p className="text-caption text-muted">Nomor Virtual Account</p>
              <div className="mt-1.5 flex items-center justify-between gap-2 rounded-button border border-line bg-canvas px-3.5 py-2.5">
                <span className="font-mono text-subtitle font-bold tracking-wider text-ink">
                  {charge.virtualAccountNumber}
                </span>
                <Button
                  variant="secondary"
                  size="sm"
                  leftIcon={<Copy className="h-3.5 w-3.5" strokeWidth={1.5} />}
                  onClick={() => void handleCopyVa()}
                >
                  Salin
                </Button>
              </div>
            </div>

            <div className="space-y-2 border-t border-line/70 pt-3">
              <p className="text-caption font-bold text-ink">Petunjuk Transfer Bank</p>
              {[
                {
                  bank: 'BCA / BRI / Mandiri',
                  steps:
                    'Pilih menu Transfer > Virtual Account, masukkan nomor VA di atas, pastikan nominal sesuai.',
                },
                {
                  bank: 'Bank Jatim / ATM Bersama',
                  steps:
                    'Pilih Pembayaran > Multi Payment / Virtual Account WisataKita, lalu konfirmasi transaksi.',
                },
              ].map((acc) => {
                const open = bankAccordionOpen === acc.bank;
                return (
                  <div key={acc.bank} className="rounded-button border border-line/80 bg-surface">
                    <button
                      type="button"
                      onClick={() => setBankAccordionOpen(open ? null : acc.bank)}
                      className="flex w-full items-center justify-between px-3 py-2.5 text-left text-caption font-semibold text-ink"
                    >
                      <span>{acc.bank}</span>
                      {open ? (
                        <ChevronUp className="h-4 w-4 text-muted" strokeWidth={1.5} />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-muted" strokeWidth={1.5} />
                      )}
                    </button>
                    {open && (
                      <p className="border-t border-line/60 px-3 py-2 text-caption leading-relaxed text-muted">
                        {acc.steps}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </Card>
        )}

        {/* Polling status note & Transparent Guarantee */}
        <div className="flex items-center justify-between rounded-button border border-line bg-surface px-3.5 py-2.5 text-caption text-muted">
          <span className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-ocean" strokeWidth={1.5} />
            Status dicek otomatis setiap 3 detik
          </span>
          <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-ocean" />
        </div>

        {/* Mode Demo Pembayaran Panel */}
        <Card padding="md" className="space-y-2.5 border border-dashed border-skyaccent bg-iceblue/30">
          <div className="flex items-center justify-between">
            <p className="text-caption font-bold text-ink">Simulasi Hasil Pembayaran (Mode Demo)</p>
            <Badge variant="ice">Saat ini: {demoOutcome}</Badge>
          </div>
          <p className="text-[11px] text-muted">
            Pilih hasil simulasi untuk menguji alur sukses, gagal, atau kedaluwarsa secara instan.
          </p>
          <div className="grid grid-cols-3 gap-2">
            <Button
              variant="primary"
              size="sm"
              loading={processingDemo}
              onClick={() => void handleTriggerOutcome('sukses')}
            >
              Sukses
            </Button>
            <Button
              variant="secondary"
              size="sm"
              loading={processingDemo}
              onClick={() => void handleTriggerOutcome('gagal')}
            >
              Gagal
            </Button>
            <Button
              variant="secondary"
              size="sm"
              loading={processingDemo}
              onClick={() => void handleTriggerOutcome('kedaluwarsa')}
            >
              Kedaluwarsa
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
}
