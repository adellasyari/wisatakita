import {
  Badge,
  BottomSheet,
  Button,
  Card,
  Modal,
  TopBar,
} from '@/components/ui';
import { usePremium } from '@/hooks/usePremium';
import { useSafeBack } from '@/hooks/useSafeBack';
import { cn } from '@/lib/cn';
import { formatDateId, formatRupiah } from '@/lib/format';
import { getServiceFeeForMethod } from '@/lib/pricing';
import { PREMIUM_MONTHLY_PRICE } from '@/lib/trustUtils';
import { subscription as subscriptionService } from '@/services';
import { useAuthStore } from '@/store/useAuthStore';
import { useToastStore } from '@/store/useToastStore';
import type { PaymentMethod } from '@/types';
import {
  CheckCircle2,
  Compass,
  CreditCard,
  Crown,
  Receipt,
  RefreshCw,
  Smartphone,
  Sparkles,
  Wallet,
  XCircle,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useState } from 'react';

const BENEFITS = [
  {
    title: 'Peta Rute Offline Detail + Peringatan Medan & Titik Blank Spot',
    desc: 'Unduh paket jalur lengkap, titik rawan licin, dan peringatan blank spot sinyal sebelum berangkat.',
  },
  {
    title: 'Prioritas Booking Pemandu Lokal Terverifikasi',
    desc: 'Pemandu prioritas tampil lebih dulu di direktori saat musim libur dan akhir pekan.',
  },
  {
    title: 'Notifikasi Real-Time Cuaca & Status Buka/Tutup Destinasi',
    desc: 'Peringatan cuaca lapangan dan penutupan akses oleh Pokdarwis langsung ke perangkat Anda.',
  },
  {
    title: 'Akses Eksklusif Cerita Budaya & Spot Foto Rahasia',
    desc: 'Buka arsip kisah desa wisata bersama Pokdarwis serta koordinat spot foto pagi terbaik.',
  },
];

type CheckoutStage = 'select_method' | 'awaiting_pay' | 'success' | 'failed';

export function PremiumPage() {
  const safeBack = useSafeBack('/profil');
  const user = useAuthStore((s) => s.currentUser);
  const showToast = useToastStore((s) => s.showToast);
  const { isPremium, subscription } = usePremium();

  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [stage, setStage] = useState<CheckoutStage>('select_method');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('qris');
  const [processing, setProcessing] = useState(false);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);

  const userId = user?.id ?? 'usr-wisatawan-1';
  const serviceFee = getServiceFeeForMethod(paymentMethod);
  const totalAmount = PREMIUM_MONTHLY_PRICE + serviceFee;

  const openCheckout = () => {
    setStage('select_method');
    setCheckoutOpen(true);
  };

  const handleConfirmPayment = async (outcome: 'sukses' | 'gagal') => {
    setProcessing(true);
    try {
      if (outcome === 'gagal') {
        setStage('failed');
        return;
      }
      await subscriptionService.subscribe(userId, paymentMethod);
      setStage('success');
      showToast({
        variant: 'success',
        title: 'WisataKita Premium Aktif',
        description: 'Seluruh manfaat Premium langsung terbuka untuk akun Anda.',
      });
    } catch (err) {
      showToast({
        variant: 'danger',
        title: 'Gagal mengaktifkan Premium',
        description: err instanceof Error ? err.message : 'Coba lagi.',
      });
    } finally {
      setProcessing(false);
    }
  };

  const handleCancelSubscription = async () => {
    setProcessing(true);
    try {
      await subscriptionService.cancel(userId);
      setCancelModalOpen(false);
      showToast({
        variant: 'info',
        title: 'Langganan dibatalkan',
        description: 'Manfaat Premium tetap aktif sampai akhir periode penagihan Anda.',
      });
    } finally {
      setProcessing(false);
    }
  };

  const handleResumeSubscription = async () => {
    setProcessing(true);
    try {
      await subscriptionService.resume(userId);
      showToast({
        variant: 'success',
        title: 'Langganan dilanjutkan',
        description: 'Perpanjangan otomatis WisataKita Premium diaktifkan kembali.',
      });
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="flex flex-1 flex-col overflow-y-auto bg-canvas pb-10 no-scrollbar">
      <TopBar title="WisataKita Premium" onBack={safeBack} />

      <div className="space-y-4 px-4 pt-3">
        {/* Soft Sky Blue Gradient Hero Card (only gradient outside Splash) */}
        <div className="rounded-card bg-gradient-to-br from-[#38BDF8] via-[#0EA5E9] to-[#0284C7] p-5 text-white shadow-card">
          <div className="flex items-start justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-pill bg-white/20 px-3 py-1 text-caption font-semibold">
              <Crown className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>
                {subscription.status === 'aktif'
                  ? 'Anggota Aktif'
                  : subscription.status === 'dibatalkan_berlaku_sampai'
                    ? 'Aktif s.d Akhir Periode'
                    : 'Paket Bulanan'}
              </span>
            </span>
            <span className="rounded-pill bg-white/90 px-2.5 py-1 text-[11px] font-bold text-ocean">
              Batal kapan saja
            </span>
          </div>

          <div className="mt-4 flex items-center gap-2.5">
            <Compass className="h-7 w-7 text-white" strokeWidth={1.5} />
            <h1 className="text-title font-bold">WisataKita Premium</h1>
          </div>

          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-display font-extrabold tabular-nums">Rp25.000</span>
            <span className="text-label text-white/90">/ bulan</span>
          </div>
          <p className="mt-1.5 text-caption leading-relaxed text-white/90">
            Mendukung pemetaan jalur desa rintisan dan menjaga informasi HTM tetap bebas pungli.
          </p>
        </div>

        {/* 4 Benefits List */}
        <Card padding="md" className="space-y-3.5">
          <h2 className="text-subtitle font-bold text-ink">4 Manfaat WisataKita Premium</h2>
          <div className="space-y-3">
            {BENEFITS.map((item) => (
              <div key={item.title} className="flex items-start gap-3">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-pill bg-iceblue text-ocean">
                  <CheckCircle2 className="h-4 w-4" strokeWidth={1.75} />
                </span>
                <div>
                  <p className="text-label font-bold text-ink">{item.title}</p>
                  <p className="mt-0.5 text-caption leading-relaxed text-muted">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Manage Active / Cancelled Subscription OR Subscribe CTA */}
        {subscription.status !== 'gratis' || isPremium ? (
          <Card padding="md" className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-ocean" strokeWidth={1.5} />
                <h2 className="text-subtitle font-bold text-ink">Kelola Langganan</h2>
              </div>
              <Badge variant={subscription.status === 'aktif' ? 'success' : 'warning'}>
                {subscription.status === 'aktif' ? 'Aktif' : 'Dibatalkan (Tetap Aktif)'}
              </Badge>
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-button bg-canvas p-3 text-caption">
              <div>
                <p className="text-muted">Mulai Aktif</p>
                <p className="font-semibold text-ink">
                  {subscription.startDate
                    ? formatDateId(subscription.startDate, 'd MMM yyyy')
                    : 'Hari ini'}
                </p>
              </div>
              <div>
                <p className="text-muted">
                  {subscription.status === 'aktif' ? 'Perpanjangan Berikutnya' : 'Berlaku Sampai'}
                </p>
                <p className="font-semibold text-ink">
                  {subscription.endDate
                    ? formatDateId(subscription.endDate, 'd MMM yyyy')
                    : '30 hari'}
                </p>
              </div>
            </div>

            {subscription.invoices.length > 0 && (
              <div className="space-y-2">
                <p className="flex items-center gap-1.5 text-caption font-bold text-ink">
                  <Receipt className="h-4 w-4 text-ocean" strokeWidth={1.5} />
                  Riwayat Tagihan
                </p>
                {subscription.invoices.map((inv) => (
                  <div
                    key={inv.id}
                    className="flex items-center justify-between rounded-button border border-line/80 bg-surface px-3 py-2 text-caption"
                  >
                    <div>
                      <p className="font-semibold text-ink">{inv.periodLabel}</p>
                      <p className="text-[11px] text-muted">
                        {formatDateId(inv.date, 'd MMM yyyy')} · {inv.method.toUpperCase()}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold tabular-nums text-ink">{formatRupiah(inv.amount)}</p>
                      <Badge variant="success">Lunas</Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {subscription.status === 'aktif' ? (
              <Button
                variant="secondary"
                fullWidth
                onClick={() => setCancelModalOpen(true)}
              >
                Batalkan Langganan
              </Button>
            ) : (
              <Button
                variant="primary"
                fullWidth
                loading={processing}
                leftIcon={<RefreshCw className="h-4 w-4" strokeWidth={1.5} />}
                onClick={() => void handleResumeSubscription()}
              >
                Lanjutkan Kembali Langganan
              </Button>
            )}
          </Card>
        ) : (
          <div className="space-y-2.5 pt-1">
            <Button variant="primary" fullWidth onClick={openCheckout}>
              Coba Premium Rp25.000/bln
            </Button>
            <Button variant="ghost" fullWidth onClick={safeBack}>
              Lanjutkan dengan Akun Gratis
            </Button>
          </div>
        )}
      </div>

      {/* Checkout Payment BottomSheet (same methods & flow as Fase 4) */}
      <BottomSheet
        open={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        title={
          stage === 'select_method'
            ? 'Aktifkan WisataKita Premium'
            : stage === 'awaiting_pay'
              ? 'Selesaikan Pembayaran'
              : stage === 'success'
                ? 'Langganan Aktif'
                : 'Pembayaran Gagal'
        }
      >
        {stage === 'select_method' && (
          <div className="space-y-4 pb-2">
            <div className="rounded-button bg-canvas p-3 text-caption">
              <div className="flex justify-between">
                <span className="text-muted">Paket Bulanan</span>
                <span className="font-semibold text-ink">
                  {formatRupiah(PREMIUM_MONTHLY_PRICE)}
                </span>
              </div>
              <div className="mt-1 flex justify-between">
                <span className="text-muted">Biaya Layanan</span>
                <span className="font-semibold text-ink">
                  {serviceFee === 0 ? 'Rp0 (Gratis QRIS)' : formatRupiah(serviceFee)}
                </span>
              </div>
              <div className="mt-2 flex justify-between border-t border-line pt-2 text-label font-bold text-ink">
                <span>Total Bayar</span>
                <span className="tabular-nums text-ocean">{formatRupiah(totalAmount)}</span>
              </div>
            </div>

            <div className="space-y-2">
              {(
                [
                  {
                    id: 'qris',
                    title: 'QRIS (Bebas Biaya Admin)',
                    fee: 'Rp0',
                    icon: <Smartphone className="h-4 w-4 text-ocean" strokeWidth={1.5} />,
                  },
                  {
                    id: 'ewallet',
                    title: 'E-Wallet (GoPay / OVO / DANA)',
                    fee: '+Rp2.500',
                    icon: <Wallet className="h-4 w-4 text-ocean" strokeWidth={1.5} />,
                  },
                  {
                    id: 'va_bank',
                    title: 'Virtual Account Bank',
                    fee: '+Rp4.000',
                    icon: <CreditCard className="h-4 w-4 text-ocean" strokeWidth={1.5} />,
                  },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setPaymentMethod(opt.id)}
                  className={cn(
                    'flex w-full items-center justify-between rounded-button border px-3.5 py-3 text-left text-caption font-semibold',
                    paymentMethod === opt.id
                      ? 'border-ocean bg-iceblue text-ocean'
                      : 'border-line bg-surface text-ink',
                  )}
                >
                  <span className="flex items-center gap-2">
                    {opt.icon}
                    {opt.title}
                  </span>
                  <span>{opt.fee}</span>
                </button>
              ))}
            </div>

            <Button variant="primary" fullWidth onClick={() => setStage('awaiting_pay')}>
              Lanjut ke Pembayaran ({formatRupiah(totalAmount)})
            </Button>
          </div>
        )}

        {stage === 'awaiting_pay' && (
          <div className="space-y-4 pb-2">
            <div className="flex flex-col items-center rounded-card bg-canvas p-4 text-center">
              {paymentMethod === 'qris' ? (
                <div className="rounded-button border border-line bg-white p-3">
                  <QRCodeSVG
                    value={`WISATAKITA-PREMIUM-${userId}-${totalAmount}`}
                    size={148}
                    fgColor="#0F172A"
                  />
                </div>
              ) : (
                <p className="font-mono text-title font-bold text-ink">
                  {paymentMethod === 'va_bank' ? '8801902202500' : 'GoPay / OVO / DANA'}
                </p>
              )}
              <p className="mt-2.5 text-subtitle font-bold tabular-nums text-ink">
                {formatRupiah(totalAmount)}
              </p>
              <p className="text-caption text-muted">
                Simulasikan hasil pembayaran langganan di bawah ini.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <Button
                variant="secondary"
                disabled={processing}
                onClick={() => void handleConfirmPayment('gagal')}
              >
                Simulasi Gagal
              </Button>
              <Button
                variant="primary"
                loading={processing}
                onClick={() => void handleConfirmPayment('sukses')}
              >
                Simulasi Sukses
              </Button>
            </div>
          </div>
        )}

        {stage === 'success' && (
          <div className="flex flex-col items-center space-y-3 py-3 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-status-successBg text-status-successText">
              <CheckCircle2 className="h-8 w-8" strokeWidth={1.5} />
            </div>
            <p className="text-subtitle font-bold text-ink">Selamat Datang di WisataKita Premium!</p>
            <p className="text-caption text-muted">
              Peta offline detail, prioritas pemandu, dan artikel eksklusif kini aktif di akun Anda.
            </p>
            <Button variant="primary" fullWidth onClick={() => setCheckoutOpen(false)}>
              Mulai Jelajah Fitur Premium
            </Button>
          </div>
        )}

        {stage === 'failed' && (
          <div className="flex flex-col items-center space-y-3 py-3 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-status-dangerBg text-status-dangerText">
              <XCircle className="h-8 w-8" strokeWidth={1.5} />
            </div>
            <p className="text-subtitle font-bold text-ink">Pembayaran Tidak Berhasil</p>
            <p className="text-caption text-muted">
              Penyedia pembayaran menolak transaksi simulasi. Anda dapat mencoba metode lain.
            </p>
            <Button variant="primary" fullWidth onClick={() => setStage('select_method')}>
              Coba Metode Lain
            </Button>
          </div>
        )}
      </BottomSheet>

      {/* Cancel Subscription Confirmation Modal */}
      <Modal
        open={cancelModalOpen}
        onClose={() => setCancelModalOpen(false)}
        title="Batalkan Perpanjangan Premium?"
        footer={
          <div className="flex gap-2">
            <Button variant="secondary" fullWidth onClick={() => setCancelModalOpen(false)}>
              Tetap Berlangganan
            </Button>
            <Button
              variant="danger"
              fullWidth
              loading={processing}
              onClick={() => void handleCancelSubscription()}
            >
              Ya, Batalkan
            </Button>
          </div>
        }
      >
        <p className="text-label leading-relaxed text-muted">
          Anda tidak akan ditagih bulan berikutnya. Seluruh akses WisataKita Premium Anda tetap aktif
          hingga{' '}
          <strong className="text-ink">
            {subscription.endDate
              ? formatDateId(subscription.endDate, 'd MMM yyyy')
              : 'akhir periode'}
          </strong>
          .
        </p>
      </Modal>
    </div>
  );
}
