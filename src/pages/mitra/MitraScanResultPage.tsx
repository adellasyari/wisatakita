import { Badge, Button, Card, Skeleton, TopBar } from '@/components/ui';
import { useSafeBack } from '@/hooks/useSafeBack';
import { formatDateId, formatRupiah } from '@/lib/format';
import { tickets as ticketsService } from '@/services';
import { useAppStore } from '@/store/useAppStore';
import { useAuthStore } from '@/store/useAuthStore';
import type { PartnerTicketValidateResult } from '@/types';
import {
  AlertTriangle,
  CheckCircle2,
  MessageCircle,
  RotateCcw,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

export function MitraScanResultPage() {
  const { kode } = useParams<{ kode: string }>();
  const navigate = useNavigate();
  const safeBack = useSafeBack('/mitra/scan');
  const user = useAuthStore((s) => s.currentUser);

  const destinations = useAppStore((s) => s.destinations);
  const guides = useAppStore((s) => s.guides);
  const pokdarwisList = useAppStore((s) => s.pokdarwis);

  const [result, setResult] = useState<PartnerTicketValidateResult | null>(null);
  const [loading, setLoading] = useState(true);
  const validatedCodeRef = useRef<string | null>(null);

  const runValidation = useCallback(
    async (skipDateCheck = false) => {
      if (!kode) return;
      setLoading(true);
      try {
        const res = await ticketsService.validate(kode, user?.pokdarwisId, {
          skipDateCheck,
        });
        setResult(res);
      } finally {
        setLoading(false);
      }
    },
    [kode, user?.pokdarwisId],
  );

  useEffect(() => {
    if (!kode) return;
    const key = `${kode}:${user?.pokdarwisId ?? ''}`;
    if (validatedCodeRef.current === key) return;
    validatedCodeRef.current = key;
    void runValidation(false);
  }, [kode, runValidation, user?.pokdarwisId]);

  if (loading || !result) {
    return (
      <div className="flex flex-1 flex-col bg-canvas">
        <TopBar title="Hasil Cek Tiket" onBack={safeBack} />
        <div className="space-y-4 p-4">
          <Skeleton className="h-36 w-full" rounded="card" />
          <Skeleton className="h-56 w-full" rounded="card" />
        </div>
      </div>
    );
  }

  const booking = result.booking;
  const dest = booking ? destinations.find((d) => d.id === booking.destinationId) : null;
  const guide = booking?.guideId ? guides.find((g) => g.id === booking.guideId) : null;
  const pokdarwis = pokdarwisList.find((p) => p.id === user?.pokdarwisId);

  const isAmberWarning =
    result.outcome === 'sudah_digunakan' || result.outcome === 'tanggal_salah';

  const headingByOutcome: Record<PartnerTicketValidateResult['outcome'], string> = {
    valid: 'TIKET VALID — SILAKAN MASUK',
    sudah_digunakan: 'TIKET SUDAH DIPAKAI',
    tanggal_salah: 'TANGGAL KUNJUNGAN BERBEDA',
    destinasi_salah: 'BUKAN UNTUK DESTINASI INI',
    belum_lunas: 'TIKET BELUM DIBAYAR LUNAS',
    dibatalkan: 'TIKET SUDAH DIBATALKAN',
    tidak_ditemukan: 'KODE TIKET TIDAK DITEMUKAN',
  };

  return (
    <div className="flex flex-1 flex-col overflow-hidden bg-canvas">
      <TopBar title="Hasil Cek Tiket" subtitle={booking?.code ?? kode} onBack={safeBack} />
      <div className="flex flex-1 flex-col justify-between overflow-y-auto px-4 pt-3 pb-8 no-scrollbar">
      <div className="space-y-4">
        {/* Outcome Banner */}
        {result.valid ? (
          <div className="rounded-card border-2 border-status-successText/30 bg-status-successBg p-6 text-center text-status-successText">
            <CheckCircle2 className="mx-auto h-16 w-16" strokeWidth={2} />
            <h1 className="mt-3 text-[24px] font-extrabold leading-tight">
              {headingByOutcome[result.outcome]}
            </h1>
            <p className="mt-1.5 text-body font-semibold">
              Pembayaran resmi terkonfirmasi. Tiket otomatis ditandai sudah dipakai.
            </p>
          </div>
        ) : isAmberWarning ? (
          <div className="rounded-card border-2 border-status-warningText/40 bg-status-warningBg p-6 text-center text-status-warningText">
            <AlertTriangle className="mx-auto h-16 w-16" strokeWidth={2} />
            <h1 className="mt-3 text-[24px] font-extrabold leading-tight">
              {headingByOutcome[result.outcome]}
            </h1>
            <p className="mt-1.5 text-body font-bold">{result.message}</p>
          </div>
        ) : (
          <div className="rounded-card border-2 border-status-dangerBorder bg-status-dangerBg p-6 text-center text-status-dangerText">
            <XCircle className="mx-auto h-16 w-16" strokeWidth={2} />
            <h1 className="mt-3 text-[24px] font-extrabold leading-tight">
              {headingByOutcome[result.outcome]}
            </h1>
            <p className="mt-1.5 text-body font-bold">{result.message}</p>
          </div>
        )}

        {/* High-Contrast Summary Card */}
        {booking && (
          <Card padding="lg" className="space-y-4">
            <div className="flex items-center justify-between gap-2 border-b border-line pb-3">
              <div>
                <p className="text-caption font-semibold text-ink/70">Kode Tiket</p>
                <p className="font-mono text-[24px] font-extrabold text-ink">
                  #{booking.code}
                </p>
              </div>
              <Badge variant={result.valid ? 'success' : isAmberWarning ? 'warning' : 'danger'}>
                {result.valid
                  ? `LUNAS ${formatRupiah(booking.ticketSubtotal)} (Kas Pokdarwis)`
                  : result.outcome.replace(/_/g, ' ').toUpperCase()}
              </Badge>
            </div>

            {/* Huge Visitor Count for Instant Gate Check */}
            <div className="rounded-card bg-iceblue/60 p-4 text-center">
              <p className="text-label font-bold text-ink">Jumlah Pengunjung</p>
              <p className="text-[38px] font-extrabold leading-tight text-ocean">
                {booking.visitorCount} Orang
              </p>
            </div>

            <div className="space-y-2.5 text-body">
              <div className="flex justify-between gap-3">
                <span className="font-medium text-ink/75">Nama Pemesan</span>
                <span className="text-right font-extrabold text-ink">{booking.visitorName}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="font-medium text-ink/75">Destinasi</span>
                <span className="text-right font-extrabold text-ink">{dest?.name ?? '-'}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="font-medium text-ink/75">Tanggal Tiket</span>
                <span className="text-right font-extrabold text-ink">
                  {formatDateId(booking.visitDate, 'EEEE, d MMM yyyy')}
                </span>
              </div>
              {guide && (
                <div className="flex items-center justify-between gap-3 rounded-button bg-canvas px-3 py-2 text-label">
                  <span className="flex items-center gap-1.5 font-semibold text-ocean">
                    <UserCheck className="h-4 w-4" strokeWidth={1.75} />
                    Pemandu Lokal
                  </span>
                  <span className="font-bold text-ink">{guide.name}</span>
                </div>
              )}
            </div>
          </Card>
        )}
      </div>

      {/* Action Buttons */}
      <div className="space-y-2.5 pt-5">
        {result.outcome === 'tanggal_salah' && (
          <Button
            size="mitra"
            variant="secondary"
            fullWidth
            onClick={() => void runValidation(true)}
          >
            Tetap Konfirmasi Masuk Hari Ini
          </Button>
        )}

        <Button
          size="mitra"
          variant="primary"
          fullWidth
          leftIcon={<RotateCcw className="h-5 w-5" strokeWidth={1.75} />}
          onClick={() => navigate('/mitra/scan', { replace: true })}
        >
          {result.valid ? 'Selesai & Scan Tiket Berikutnya' : 'Scan Ulang'}
        </Button>

        {!result.valid && (
          <a
            href={pokdarwis?.whatsappUrl ?? 'https://wa.me/6281199887766'}
            target="_blank"
            rel="noreferrer"
            className="tap-feedback flex min-h-[52px] items-center justify-center gap-2 rounded-button border border-line bg-surface px-4 text-body font-bold text-ink"
          >
            <MessageCircle className="h-5 w-5 text-ocean" strokeWidth={1.75} />
            <span>Hubungi Admin WisataKita</span>
          </a>
        )}

        <Button
          size="mitra"
          variant="outline"
          fullWidth
          onClick={() => navigate('/mitra', { replace: true })}
        >
          Kembali ke Beranda Mitra
        </Button>
      </div>
      </div>
    </div>
  );
}

