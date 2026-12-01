import { Badge, Button, Card, Input, Logo } from '@/components/ui';
import { authService, partner as partnerService } from '@/services';
import { useAppStore } from '@/store/useAppStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useToastStore } from '@/store/useToastStore';
import { AlertTriangle, CheckCircle2, Clock, LogOut, MessageCircle, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const VERIFICATION_STEPS = [
  {
    num: 1,
    title: 'Data Diterima',
    desc: 'Formulir Pokdarwis dan informasi rekening desa sudah tersimpan.',
    done: true,
  },
  {
    num: 2,
    title: 'Ditinjau Tim Admin',
    desc: 'Tim WisataKita mencocokkan surat tugas Pokdarwis dengan data desa.',
    done: false,
  },
  {
    num: 3,
    title: 'Siap Dipakai',
    desc: 'Loket tiket QR dan penarikan dana retribusi setiap Senin langsung aktif.',
    done: false,
  },
];

export function MitraPendingPage() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.currentUser);
  const pokdarwisList = useAppStore((s) => s.pokdarwis);
  const showToast = useToastStore((s) => s.showToast);

  const pokdarwis = pokdarwisList.find((p) => p.id === user?.pokdarwisId);
  const isRejected =
    user?.verificationStatus === 'ditolak' || pokdarwis?.verificationStatus === 'ditolak';

  const [showResubmitForm, setShowResubmitForm] = useState(false);
  const [coordinatorName, setCoordinatorName] = useState(
    pokdarwis?.coordinatorName ?? user?.name ?? '',
  );
  const [phone, setPhone] = useState(pokdarwis?.phone ?? user?.phone ?? '');
  const [bankName, setBankName] = useState(pokdarwis?.bankName ?? 'Bank Jatim');
  const [bankAccountNumber, setBankAccountNumber] = useState(
    pokdarwis?.bankAccountNumber ?? '',
  );
  const [bankAccountHolder, setBankAccountHolder] = useState(
    pokdarwis?.bankAccountHolder ?? '',
  );
  const [submitting, setSubmitting] = useState(false);

  const handleLogout = async () => {
    await authService.logout();
    navigate('/masuk?role=mitra', { replace: true });
  };

  const handleResubmit = async () => {
    if (!pokdarwis) return;
    if (
      coordinatorName.trim().length < 3 ||
      bankAccountNumber.trim().length < 6 ||
      bankAccountHolder.trim().length < 3
    ) {
      showToast({
        variant: 'warning',
        title: 'Lengkapi data perbaikan',
        description: 'Nama koordinator, nomor rekening, dan pemilik rekening wajib diisi jelas.',
      });
      return;
    }
    setSubmitting(true);
    try {
      await partnerService.resubmitVerification(pokdarwis.id, {
        coordinatorName: coordinatorName.trim(),
        phone: phone.trim(),
        bankName: bankName.trim(),
        bankAccountNumber: bankAccountNumber.trim(),
        bankAccountHolder: bankAccountHolder.trim(),
      });
      setShowResubmitForm(false);
      showToast({
        variant: 'success',
        title: 'Pengajuan Ulang Terkirim',
        description: 'Tim WisataKita akan meninjau kembali dokumen Anda dalam 1–2 hari kerja.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-1 flex-col justify-between gap-5 bg-canvas px-4 pt-safe pb-8">
      <header className="pt-4">
        <Logo variant="lockup" size="md" subtitle="Mitra Pokdarwis" />
      </header>

      {isRejected ? (
        <div className="space-y-4">
          <Card padding="lg" className="space-y-4 border-2 border-status-dangerBorder">
            <div className="flex items-start gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-status-dangerBg text-status-dangerText">
                <AlertTriangle className="h-6 w-6" strokeWidth={1.75} />
              </div>
              <div>
                <Badge variant="danger">Pengajuan Ditolak</Badge>
                <h1 className="mt-1.5 text-title font-bold text-ink">
                  Perlu Perbaikan Data Pokdarwis
                </h1>
              </div>
            </div>

            <div className="rounded-button bg-status-dangerBg/60 p-4 text-body text-ink">
              <p className="font-bold text-status-dangerText">Alasan dari Admin:</p>
              <p className="mt-1 leading-relaxed">
                {pokdarwis?.rejectedReason ??
                  'Data dokumen Pokdarwis atau rekening kas desa belum sesuai ketentuan.'}
              </p>
            </div>

            {!showResubmitForm ? (
              <Button
                size="mitra"
                fullWidth
                leftIcon={<RefreshCw className="h-5 w-5" strokeWidth={1.75} />}
                onClick={() => setShowResubmitForm(true)}
              >
                Perbaiki & Ajukan Ulang
              </Button>
            ) : (
              <div className="space-y-3 border-t border-line pt-4">
                <Input
                  mitraSize
                  label="Nama Koordinator Pokdarwis"
                  value={coordinatorName}
                  onChange={(e) => setCoordinatorName(e.target.value)}
                />
                <Input
                  mitraSize
                  label="Nomor WhatsApp Aktif"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
                <Input
                  mitraSize
                  label="Nama Bank Kas Desa"
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                />
                <Input
                  mitraSize
                  label="Nomor Rekening Resmi"
                  value={bankAccountNumber}
                  onChange={(e) => setBankAccountNumber(e.target.value)}
                />
                <Input
                  mitraSize
                  label="Nama Pemilik Rekening (Atas Nama Pokdarwis)"
                  value={bankAccountHolder}
                  onChange={(e) => setBankAccountHolder(e.target.value)}
                />
                <div className="grid grid-cols-2 gap-2 pt-2">
                  <Button
                    size="mitra"
                    variant="outline"
                    onClick={() => setShowResubmitForm(false)}
                  >
                    Batal
                  </Button>
                  <Button
                    size="mitra"
                    loading={submitting}
                    onClick={() => void handleResubmit()}
                  >
                    Kirim Ulang
                  </Button>
                </div>
              </div>
            )}
          </Card>
        </div>
      ) : (
        <Card padding="lg" className="space-y-5">
          <div className="text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-status-warningBg text-status-warningText">
              <Clock className="h-8 w-8" strokeWidth={1.75} />
            </div>
            <div className="mt-3">
              <Badge variant="warning">Menunggu Verifikasi Admin</Badge>
            </div>
            <h1 className="mt-2 text-title font-bold text-ink">Pendaftaran Sedang Ditinjau</h1>
            <p className="mt-1 text-body leading-relaxed text-muted">
              Halo <strong>{user?.name}</strong>, pengajuan untuk{' '}
              <strong>{pokdarwis?.name ?? 'Pokdarwis Anda'}</strong> sedang diproses (perkiraan{' '}
              <strong>1–2 hari kerja</strong>).
            </p>
          </div>

          {/* 3 Steps Verification Progress */}
          <div className="space-y-3 border-t border-line pt-4">
            {VERIFICATION_STEPS.map((st) => (
              <div key={st.num} className="flex items-start gap-3">
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-label font-bold ${
                    st.done
                      ? 'bg-status-successBg text-status-successText'
                      : 'bg-iceblue text-ocean'
                  }`}
                >
                  {st.done ? <CheckCircle2 className="h-5 w-5" strokeWidth={1.75} /> : st.num}
                </span>
                <div>
                  <p className="text-label font-bold text-ink">{st.title}</p>
                  <p className="text-caption leading-relaxed text-muted">{st.desc}</p>
                </div>
              </div>
            ))}
          </div>

          <a
            href="https://wa.me/6281199887766?text=Halo%20Pendamping%20WisataKita%2C%20saya%20menanyakan%20verifikasi%20Pokdarwis"
            target="_blank"
            rel="noreferrer"
            className="tap-feedback flex min-h-[52px] items-center justify-center gap-2 rounded-button bg-status-successBg px-4 text-body font-bold text-status-successText"
          >
            <MessageCircle className="h-5 w-5" strokeWidth={1.75} />
            <span>Bantuan WhatsApp Pendamping</span>
          </a>
        </Card>
      )}

      <Button
        size="mitra"
        variant="outline"
        fullWidth
        leftIcon={<LogOut className="h-5 w-5" strokeWidth={1.5} />}
        onClick={() => void handleLogout()}
      >
        Keluar & Kembali ke Masuk
      </Button>
    </div>
  );
}
