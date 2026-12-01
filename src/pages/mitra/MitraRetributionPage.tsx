import { Badge, BottomSheet, Button, Card, Input, TopBar } from '@/components/ui';
import { useSafeBack } from '@/hooks/useSafeBack';
import { formatDateId, formatRupiah } from '@/lib/format';
import {
  computePartnerRetributionSummary,
  maskBankAccountNumber,
} from '@/lib/partnerUtils';
import { partner as partnerService } from '@/services';
import { useAppStore } from '@/store/useAppStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useToastStore } from '@/store/useToastStore';
import {
  Building2,
  Calendar,
  Share2,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

export function MitraRetributionPage() {
  const safeBack = useSafeBack('/mitra');
  const user = useAuthStore((s) => s.currentUser);
  const showToast = useToastStore((s) => s.showToast);

  const pokdarwisList = useAppStore((s) => s.pokdarwis);
  const allPayouts = useAppStore((s) => s.payouts);
  const allBookings = useAppStore((s) => s.bookings);

  const pokdarwis = useMemo(
    () => pokdarwisList.find((p) => p.id === user?.pokdarwisId),
    [pokdarwisList, user?.pokdarwisId],
  );
  const payouts = useMemo(
    () => allPayouts.filter((p) => p.pokdarwisId === user?.pokdarwisId),
    [allPayouts, user?.pokdarwisId],
  );

  const summary = useMemo(
    () =>
      user?.pokdarwisId
        ? computePartnerRetributionSummary(allBookings, user.pokdarwisId)
        : null,
    [allBookings, user?.pokdarwisId],
  );

  // Bank Account Edit Sheet with OTP confirmation
  const [bankSheetOpen, setBankSheetOpen] = useState(false);
  const [bankStep, setBankStep] = useState<'form' | 'otp'>('form');
  const [bankName, setBankName] = useState(pokdarwis?.bankName ?? 'Bank Jatim');
  const [bankNumber, setBankNumber] = useState(pokdarwis?.bankAccountNumber ?? '');
  const [bankHolder, setBankHolder] = useState(pokdarwis?.bankAccountHolder ?? '');
  const [otpInput, setOtpInput] = useState('');
  const [savingBank, setSavingBank] = useState(false);

  const handleShareSummary = async () => {
    if (!summary) return;
    const text = `Ringkasan Retribusi ${pokdarwis?.name ?? 'Pokdarwis'}\nSaldo Siap Cair: ${formatRupiah(summary.weeklyTicketRevenue)} (${summary.heldTicketCount} tiket)\nJadwal Cair: ${summary.nextMondayLabel}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Ringkasan Retribusi WisataKita', text });
        return;
      } catch {
        // Fallback clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Ignore
    }
    showToast({
      variant: 'success',
      title: 'Ringkasan retribusi disalin',
      description: 'Siap dibagikan ke rapat bendahara Pokdarwis.',
    });
  };

  const handleProceedOtp = () => {
    const cleanNum = bankNumber.replace(/\D/g, '');
    if (bankName.trim().length < 2 || cleanNum.length < 8 || bankHolder.trim().length < 3) {
      showToast({
        variant: 'warning',
        title: 'Lengkapi data rekening',
        description: 'Nomor rekening minimal 8 digit dan atas nama kas Pokdarwis.',
      });
      return;
    }
    setBankStep('otp');
    showToast({
      variant: 'info',
      title: 'Kode OTP Demo Dikirim',
      description: 'Masukkan kode OTP 123456 yang dikirim ke WhatsApp koordinator.',
    });
  };

  const handleConfirmSaveBank = async () => {
    if (!pokdarwis) return;
    if (otpInput.trim() !== '123456') {
      showToast({
        variant: 'danger',
        title: 'Kode OTP salah',
        description: 'Gunakan kode OTP demo 123456.',
      });
      return;
    }
    setSavingBank(true);
    try {
      await partnerService.updateBankAccount(pokdarwis.id, {
        bankName,
        bankAccountNumber: bankNumber,
        bankAccountHolder: bankHolder,
      });
      setBankSheetOpen(false);
      setBankStep('form');
      setOtpInput('');
      showToast({
        variant: 'success',
        title: 'Rekening pencairan diperbarui',
      });
    } finally {
      setSavingBank(false);
    }
  };

  return (
    <div className="flex flex-1 flex-col bg-canvas pb-8">
      <TopBar
        title="Retribusi & Pencairan"
        subtitle={pokdarwis?.name ?? 'Kas Pokdarwis'}
        onBack={safeBack}
        rightSlot={
          <Button
            size="sm"
            variant="secondary"
            leftIcon={<Share2 className="h-4 w-4" strokeWidth={1.75} />}
            onClick={() => void handleShareSummary()}
          >
            Bagikan
          </Button>
        }
      />

      <div className="space-y-4 px-4 pt-3">
        {/* Big Weekly Retribution Card */}
        {summary && (
          <Card variant="editorial" padding="lg" className="space-y-3 border border-iceblue">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-label font-extrabold text-ocean">
                <Wallet className="h-5 w-5" strokeWidth={1.75} />
                <span>Retribusi Minggu Ini</span>
              </span>
              <Badge variant="ice">Cair Tiap Senin</Badge>
            </div>
            <p className="text-[32px] font-extrabold tabular-nums leading-tight text-ink">
              {formatRupiah(summary.weeklyTicketRevenue)}
            </p>
            <p className="text-label font-bold text-ocean">
              Jadwal Cair: {summary.nextMondayLabel}
            </p>
            <p className="text-caption font-medium text-ink/75">
              Saldo tertahan total: {formatRupiah(summary.heldBalanceAmount)} (
              {summary.heldTicketCount} pengunjung terbayar)
            </p>
          </Card>
        )}

        {/* Transparent Guarantee Banner */}
        <div className="flex items-start gap-2.5 rounded-card bg-status-successBg px-4 py-3 text-label font-bold text-status-successText">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0" strokeWidth={1.75} />
          <span>Dana tiket langsung milik Pokdarwis. WisataKita tidak memotong HTM</span>
        </div>

        {/* 3-Step Disbursement Explanation */}
        <Card padding="md" className="space-y-2.5">
          <p className="text-label font-extrabold text-ink">Alur Pencairan Kas Desa</p>
          <ol className="list-inside list-decimal space-y-1.5 text-caption leading-relaxed text-ink/80">
            <li>Wisatawan membayar tiket resmi (QRIS/E-Wallet/VA) langsung ke sistem.</li>
            <li>Seluruh nominal HTM & parkir tercatat utuh ke saldo Pokdarwis.</li>
            <li>Dana ditransfer otomatis setiap hari Senin ke rekening kas Pokdarwis.</li>
          </ol>
        </Card>

        {/* Weekly Recharts Bar Chart */}
        {summary && (
          <Card padding="md" className="space-y-3">
            <h2 className="text-subtitle font-extrabold text-ink">Grafik Pemasukan Mingguan</h2>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={summary.dailyBreakdown} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="dayLabel" tick={{ fontSize: 12, fill: '#0F172A', fontWeight: 600 }} />
                  <YAxis
                    tickFormatter={(v: number) => (v >= 1000 ? `${Math.round(v / 1000)}rb` : String(v))}
                    tick={{ fontSize: 12, fill: '#0F172A', fontWeight: 600 }}
                  />
                  <Tooltip
                    formatter={(val) => [formatRupiah(Number(val ?? 0)), 'Retribusi']}
                  />
                  <Bar dataKey="revenueAmount" fill="#0284C7" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="divide-y divide-line border-t border-line pt-2">
              {summary.dailyBreakdown.map((row) => (
                <div key={row.dateKey} className="flex items-center justify-between py-2 text-caption">
                  <span className="font-semibold text-ink">{row.dayLabel}</span>
                  <span className="text-muted">{row.ticketCount} tiket</span>
                  <span className="font-bold tabular-nums text-ink">
                    {formatRupiah(row.revenueAmount)}
                  </span>
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* Bank Account Card */}
        {pokdarwis && (
          <Card padding="md" className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-button bg-iceblue text-ocean">
                <Building2 className="h-6 w-6" strokeWidth={1.75} />
              </span>
              <div className="min-w-0">
                <p className="text-label font-extrabold text-ink">
                  {pokdarwis.bankName} · {maskBankAccountNumber(pokdarwis.bankAccountNumber)}
                </p>
                <p className="truncate text-caption text-ink/75">
                  a.n. {pokdarwis.bankAccountHolder}
                </p>
              </div>
            </div>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                setBankName(pokdarwis.bankName);
                setBankNumber(pokdarwis.bankAccountNumber);
                setBankHolder(pokdarwis.bankAccountHolder);
                setBankStep('form');
                setBankSheetOpen(true);
              }}
            >
              Ubah Rekening
            </Button>
          </Card>
        )}

        {/* Payout History */}
        <section className="space-y-2.5">
          <h2 className="text-subtitle font-extrabold text-ink">Riwayat Pencairan</h2>
          {payouts.map((pay) => (
            <Card key={pay.id} padding="md" className="space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-body font-extrabold text-ink">{pay.periodLabel}</p>
                  <p className="flex items-center gap-1.5 text-caption text-ink/75">
                    <Calendar className="h-4 w-4" strokeWidth={1.5} />
                    <span>Jadwal: {formatDateId(pay.scheduledMonday, 'd MMM yyyy')}</span>
                  </p>
                </div>
                <Badge
                  variant={
                    pay.status === 'disetujui'
                      ? 'success'
                      : pay.status === 'ditolak'
                        ? 'danger'
                        : 'warning'
                  }
                >
                  {pay.status === 'disetujui'
                    ? 'Cair'
                    : pay.status === 'ditolak'
                      ? 'Gagal / Perlu Cek'
                      : 'Dijadwalkan'}
                </Badge>
              </div>
              <div className="flex items-center justify-between border-t border-line pt-2 text-label">
                <span className="text-ink/75">{pay.bookingCount} transaksi</span>
                <span className="text-[18px] font-extrabold tabular-nums text-ocean">
                  {formatRupiah(pay.netAmount)}
                </span>
              </div>
              {pay.adminNote && (
                <p className="text-caption font-medium text-ink/75">Catatan: {pay.adminNote}</p>
              )}
            </Card>
          ))}
        </section>
      </div>

      {/* Secure Bank Account Update Sheet */}
      <BottomSheet
        open={bankSheetOpen}
        onClose={() => setBankSheetOpen(false)}
        title="Ubah Rekening Kas Pokdarwis"
      >
        {bankStep === 'form' ? (
          <div className="space-y-3 pb-3">
            <Input
              mitraSize
              label="Nama Bank"
              value={bankName}
              onChange={(e) => setBankName(e.target.value)}
            />
            <Input
              mitraSize
              label="Nomor Rekening"
              inputMode="numeric"
              value={bankNumber}
              onChange={(e) => setBankNumber(e.target.value)}
            />
            <Input
              mitraSize
              label="Nama Pemilik Rekening"
              value={bankHolder}
              onChange={(e) => setBankHolder(e.target.value)}
            />
            <Button size="mitra" fullWidth onClick={handleProceedOtp}>
              Minta Kode OTP Konfirmasi
            </Button>
          </div>
        ) : (
          <div className="space-y-3 pb-3">
            <p className="text-label text-ink">
              Masukkan 6 digit kode OTP konfirmasi yang dikirim ke WhatsApp koordinator (kode demo:{' '}
              <strong>123456</strong>).
            </p>
            <Input
              mitraSize
              label="Kode OTP"
              inputMode="numeric"
              placeholder="123456"
              value={otpInput}
              onChange={(e) => setOtpInput(e.target.value)}
            />
            <div className="grid grid-cols-2 gap-2">
              <Button size="mitra" variant="outline" onClick={() => setBankStep('form')}>
                Kembali
              </Button>
              <Button
                size="mitra"
                loading={savingBank}
                onClick={() => void handleConfirmSaveBank()}
              >
                Simpan Rekening
              </Button>
            </div>
          </div>
        )}
      </BottomSheet>
    </div>
  );
}
