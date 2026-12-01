import {
  Badge,
  BottomSheet,
  Button,
  Card,
  Input,
  Modal,
  SegmentedControl,
  TopBar,
} from '@/components/ui';
import { useSafeBack } from '@/hooks/useSafeBack';
import { formatDateId, formatRupiah } from '@/lib/format';
import { authService, partner as partnerService } from '@/services';
import { useAppStore } from '@/store/useAppStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useToastStore } from '@/store/useToastStore';
import type { MitraFontScale, Review } from '@/types';
import {
  AlertTriangle,
  ArrowLeftRight,
  ChevronRight,
  History,
  LogOut,
  MessageCircle,
  MessageSquare,
  Store,
  Wallet,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

export function MitraAccountPage() {
  const navigate = useNavigate();
  const safeBack = useSafeBack('/mitra');
  const user = useAuthStore((s) => s.currentUser);
  const showToast = useToastStore((s) => s.showToast);

  const pokdarwisList = useAppStore((s) => s.pokdarwis);
  const allDestinations = useAppStore((s) => s.destinations);
  const allReviews = useAppStore((s) => s.reviews);
  const allReports = useAppStore((s) => s.extortionReports);
  const changeLogs = useAppStore((s) => s.destinationChangeLogs);
  const mitraFontScale = useAppStore((s) => s.mitraFontScale);
  const setMitraFontScale = useAppStore((s) => s.setMitraFontScale);

  const pokdarwis = useMemo(
    () => pokdarwisList.find((p) => p.id === user?.pokdarwisId),
    [pokdarwisList, user?.pokdarwisId],
  );
  const ownedDestinations = useMemo(
    () => allDestinations.filter((d) => d.pokdarwisId === user?.pokdarwisId),
    [allDestinations, user?.pokdarwisId],
  );
  const primaryDest = ownedDestinations[0];

  const destIds = useMemo(() => new Set(ownedDestinations.map((d) => d.id)), [ownedDestinations]);

  const myReviews = useMemo(
    () => allReviews.filter((r) => destIds.has(r.destinationId)),
    [allReviews, destIds],
  );

  const myReports = useMemo(
    () => allReports.filter((rep) => destIds.has(rep.destinationId)),
    [allReports, destIds],
  );

  const myLogs = useMemo(
    () => changeLogs.filter((l) => l.pokdarwisId === user?.pokdarwisId),
    [changeLogs, user?.pokdarwisId],
  );

  // Edit destination info sheet
  const [infoSheetOpen, setInfoSheetOpen] = useState(false);
  const [descDraft, setDescDraft] = useState(primaryDest?.description ?? '');
  const [accessDraft, setAccessDraft] = useState(primaryDest?.accessSummary ?? '');
  const [facilitiesDraft, setFacilitiesDraft] = useState(
    (primaryDest?.facilities ?? ['Area Parkir Resmi', 'Mushola', 'Toilet Bersih', 'Warung Warga']).join(', '),
  );
  const [roadNoteDraft, setRoadNoteDraft] = useState(primaryDest?.partnerRoadNote ?? '');
  const [savingInfo, setSavingInfo] = useState(false);

  // Reply to review sheet
  const [replyReview, setReplyReview] = useState<Review | null>(null);
  const [replyText, setReplyText] = useState('');
  const [sendingReply, setSendingReply] = useState(false);

  // Report follow-up modal
  const [followReportId, setFollowReportId] = useState<string | null>(null);
  const [followNote, setFollowNote] = useState('');

  // Logout modal
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);

  const handleSaveDestInfo = async () => {
    if (!primaryDest || !user?.pokdarwisId) return;
    setSavingInfo(true);
    try {
      await partnerService.updateDestinationInfo(primaryDest.id, user.pokdarwisId, {
        description: descDraft,
        accessSummary: accessDraft,
        facilities: facilitiesDraft
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        partnerRoadNote: roadNoteDraft,
        actorName: user.name,
      });
      setInfoSheetOpen(false);
      showToast({
        variant: 'success',
        title: 'Info destinasi diperbarui',
        description: 'Info jalan & fasilitas baru langsung tampil di halaman wisatawan.',
      });
    } finally {
      setSavingInfo(false);
    }
  };

  const handleSendReply = async () => {
    if (!replyReview || !user?.pokdarwisId || replyText.trim().length < 5) return;
    setSendingReply(true);
    try {
      await partnerService.replyToReview(
        replyReview.id,
        user.pokdarwisId,
        pokdarwis?.name ?? user.name,
        replyText,
      );
      setReplyReview(null);
      setReplyText('');
      showToast({
        variant: 'success',
        title: 'Balasan resmi diterbitkan',
        description: 'Tampil di daftar ulasan destinasi wisatawan.',
      });
    } finally {
      setSendingReply(false);
    }
  };

  const handleConfirmFollowUp = async () => {
    if (!followReportId || !user?.pokdarwisId) return;
    await partnerService.markReportFollowedUp(
      followReportId,
      user.pokdarwisId,
      followNote.trim() || 'Oknum pungli telah ditertibkan di lapangan.',
    );
    setFollowReportId(null);
    setFollowNote('');
    showToast({
      variant: 'success',
      title: 'Laporan ditandai selesai',
      description: 'Wisatawan pelapor telah mendapat notifikasi tindak lanjut.',
    });
  };

  const handleSwitchTourist = async () => {
    await authService.loginDemoAccount('wisatawan');
    showToast({ variant: 'info', title: 'Beralih ke akun Wisatawan' });
    navigate('/beranda', { replace: true });
  };

  const handleConfirmLogout = async () => {
    setLogoutModalOpen(false);
    await authService.logout();
    navigate('/masuk?role=mitra', { replace: true });
  };

  return (
    <div className="flex flex-1 flex-col bg-canvas pb-8">
      <TopBar
        title="Akun Pokdarwis"
        subtitle={pokdarwis?.name ?? 'Pengelola Wisata'}
        onBack={safeBack}
      />

      <div className="space-y-4 px-4 pt-3">
        {/* Profile Summary */}
        <Card padding="lg" className="space-y-2">
          <div className="flex items-start justify-between gap-2">
            <div>
              <Badge variant="success">Terverifikasi Resmi</Badge>
              <h2 className="mt-1.5 text-[22px] font-extrabold text-ink">{pokdarwis?.name}</h2>
              <p className="text-label font-semibold text-ink/75">
                Koordinator: {pokdarwis?.coordinatorName} · {pokdarwis?.phone}
              </p>
            </div>
            <Store className="h-7 w-7 shrink-0 text-ocean" strokeWidth={1.75} />
          </div>
          <p className="text-caption font-medium text-ink/75">
            Destinasi dikelola: {ownedDestinations.map((d) => d.name).join(', ')}
          </p>
        </Card>

        {/* Font Scale Setting */}
        <Card padding="md" className="space-y-2.5">
          <p className="text-label font-extrabold text-ink">Ukuran Huruf Portal Mitra</p>
          <SegmentedControl<MitraFontScale>
            value={mitraFontScale}
            onChange={setMitraFontScale}
            options={[
              { value: 'normal', label: 'Normal' },
              { value: 'besar', label: 'Besar' },
              { value: 'sangat_besar', label: 'Sangat Besar' },
            ]}
          />
        </Card>

        {/* Quick Links & Info Destination Editor */}
        <Card padding="none" className="divide-y divide-line overflow-hidden">
          <Link
            to="/mitra/retribusi"
            className="flex min-h-[56px] items-center justify-between gap-3 px-4 py-3 hover:bg-canvas"
          >
            <div className="flex items-center gap-3">
              <Wallet className="h-5 w-5 text-ocean" strokeWidth={1.75} />
              <span className="text-label font-bold text-ink">
                Retribusi & Rekening Pencairan
              </span>
            </div>
            <ChevronRight className="h-5 w-5 text-ink/60" />
          </Link>

          <button
            type="button"
            onClick={() => {
              if (primaryDest) {
                setDescDraft(primaryDest.description);
                setAccessDraft(primaryDest.accessSummary);
                setRoadNoteDraft(primaryDest.partnerRoadNote ?? '');
              }
              setInfoSheetOpen(true);
            }}
            className="flex min-h-[56px] w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-canvas"
          >
            <div className="flex items-center gap-3">
              <Store className="h-5 w-5 text-ocean" strokeWidth={1.75} />
              <span className="text-label font-bold text-ink">
                Edit Info Destinasi & Kondisi Jalan Resmi
              </span>
            </div>
            <ChevronRight className="h-5 w-5 text-ink/60" />
          </button>
        </Card>

        {/* Wisatawan Reviews Reply Section */}
        <Card padding="md" className="space-y-3">
          <div className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5 text-ocean" strokeWidth={1.75} />
            <h3 className="text-subtitle font-extrabold text-ink">
              Balas Ulasan Wisatawan ({myReviews.length})
            </h3>
          </div>
          {myReviews.length === 0 ? (
            <p className="text-caption text-ink/75">Belum ada ulasan masuk untuk destinasi Anda.</p>
          ) : (
            <div className="space-y-2.5">
              {myReviews.slice(0, 4).map((rev) => (
                <div key={rev.id} className="rounded-button border border-line bg-canvas p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-label font-bold text-ink">{rev.userName}</span>
                    <span className="text-caption text-ink/70">
                      {formatDateId(rev.createdAt, 'd MMM yyyy')}
                    </span>
                  </div>
                  <p className="mt-1 text-caption leading-relaxed text-ink">{rev.comment}</p>
                  {rev.mitraReply ? (
                    <p className="mt-2 rounded-button bg-iceblue/60 px-3 py-1.5 text-caption text-ink">
                      <strong>Balasan Anda:</strong> {rev.mitraReply.body}
                    </p>
                  ) : (
                    <Button
                      size="sm"
                      variant="secondary"
                      className="mt-2"
                      onClick={() => {
                        setReplyReview(rev);
                        setReplyText('');
                      }}
                    >
                      Balas Ulasan
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Forwarded Extortion Reports */}
        <Card padding="md" className="space-y-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-status-warningText" strokeWidth={1.75} />
            <h3 className="text-subtitle font-extrabold text-ink">
              Laporan Pungli Lokasi ({myReports.length})
            </h3>
          </div>
          {myReports.length === 0 ? (
            <p className="text-caption font-semibold text-status-successText">
              Bersih — Tidak ada laporan pungli aktif untuk destinasi Anda.
            </p>
          ) : (
            <div className="space-y-2.5">
              {myReports.map((rep) => (
                <div key={rep.id} className="rounded-button border border-line bg-canvas p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <Badge variant={rep.status === 'selesai' ? 'success' : 'warning'}>
                      {rep.status.replace(/_/g, ' ')}
                    </Badge>
                    <span className="font-bold text-ink">
                      {formatRupiah(rep.nominalTambahan)}
                    </span>
                  </div>
                  <p className="text-caption text-ink">{rep.deskripsi}</p>
                  {rep.status !== 'selesai' && (
                    <Button
                      size="mitra"
                      variant="secondary"
                      fullWidth
                      onClick={() => {
                        setFollowReportId(rep.id);
                        setFollowNote('');
                      }}
                    >
                      Tandai Sudah Ditindaklanjuti
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Change Logs (Harga & Status) */}
        <Card padding="md" className="space-y-2.5">
          <p className="flex items-center gap-2 text-label font-extrabold text-ink">
            <History className="h-5 w-5 text-ocean" strokeWidth={1.75} />
            Riwayat Perubahan Harga & Status
          </p>
          {myLogs.length === 0 ? (
            <p className="text-caption text-ink/75">Belum ada perubahan tercatat.</p>
          ) : (
            <div className="space-y-2">
              {myLogs.slice(0, 5).map((log) => (
                <div key={log.id} className="rounded-button bg-canvas px-3 py-2 text-caption">
                  <p className="font-bold text-ink">
                    {log.fromValue} → {log.toValue}
                  </p>
                  <p className="text-ink/70">
                    Oleh {log.actorName} · {formatDateId(log.timestamp, 'd MMM, HH:mm')} WIB
                  </p>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Help, Switch Role & Logout */}
        <div className="space-y-2.5">
          <a
            href={pokdarwis?.whatsappUrl ?? 'https://wa.me/6281199887766'}
            target="_blank"
            rel="noreferrer"
            className="tap-feedback flex min-h-[52px] items-center justify-center gap-2 rounded-button bg-status-successBg px-4 text-body font-bold text-status-successText"
          >
            <MessageCircle className="h-5 w-5" strokeWidth={1.75} />
            <span>Bantuan WA Pendamping Pokdarwis</span>
          </a>

          <Button
            size="mitra"
            variant="secondary"
            fullWidth
            leftIcon={<ArrowLeftRight className="h-5 w-5" strokeWidth={1.75} />}
            onClick={() => void handleSwitchTourist()}
          >
            Beralih ke Akun Wisatawan
          </Button>

          <Button
            size="mitra"
            variant="danger"
            fullWidth
            leftIcon={<LogOut className="h-5 w-5" strokeWidth={1.75} />}
            onClick={() => setLogoutModalOpen(true)}
          >
            Keluar dari Portal Mitra
          </Button>
        </div>
      </div>

      {/* Edit Destination Info BottomSheet */}
      <BottomSheet
        open={infoSheetOpen}
        onClose={() => setInfoSheetOpen(false)}
        title={`Edit Info · ${primaryDest?.name ?? 'Destinasi'}`}
      >
        <div className="space-y-3 pb-3">
          <div>
            <label htmlFor="dest-desc" className="mb-1 block text-label font-bold text-ink">
              Deskripsi Singkat Destinasi
            </label>
            <textarea
              id="dest-desc"
              rows={3}
              value={descDraft}
              onChange={(e) => setDescDraft(e.target.value)}
              className="w-full rounded-button border border-line bg-surface p-3 text-body text-ink"
            />
          </div>

          <div>
            <label htmlFor="dest-access" className="mb-1 block text-label font-bold text-ink">
              Ringkasan Akses Resmi
            </label>
            <textarea
              id="dest-access"
              rows={2}
              value={accessDraft}
              onChange={(e) => setAccessDraft(e.target.value)}
              className="w-full rounded-button border border-line bg-surface p-3 text-body text-ink"
            />
          </div>

          <Input
            mitraSize
            label="Info Kondisi Jalan & Sinyal (Info dari Pokdarwis)"
            value={roadNoteDraft}
            onChange={(e) => setRoadNoteDraft(e.target.value)}
            placeholder="Contoh: Jalan cor baru selesai, sinyal Telkomsel ada di pos 1"
          />

          <Input
            mitraSize
            label="Fasilitas Tersedia (pisahkan dengan koma)"
            value={facilitiesDraft}
            onChange={(e) => setFacilitiesDraft(e.target.value)}
          />

          <Button
            size="mitra"
            fullWidth
            loading={savingInfo}
            onClick={() => void handleSaveDestInfo()}
          >
            Simpan Info Destinasi
          </Button>
        </div>
      </BottomSheet>

      {/* Reply Review BottomSheet */}
      <BottomSheet
        open={Boolean(replyReview)}
        onClose={() => setReplyReview(null)}
        title={`Balas Ulasan ${replyReview?.userName ?? ''}`}
      >
        <div className="space-y-3 pb-3">
          <textarea
            rows={3}
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            placeholder="Tulis tanggapan resmi yang ramah untuk pengunjung..."
            className="w-full rounded-button border border-line bg-surface p-3 text-body text-ink"
          />
          <Button
            size="mitra"
            fullWidth
            loading={sendingReply}
            disabled={replyText.trim().length < 5}
            onClick={() => void handleSendReply()}
          >
            Kirim Balasan Resmi
          </Button>
        </div>
      </BottomSheet>

      {/* Follow Up Report Modal */}
      <Modal
        open={Boolean(followReportId)}
        onClose={() => setFollowReportId(null)}
        title="Tandai Laporan Ditindaklanjuti?"
        footer={
          <div className="grid grid-cols-2 gap-2">
            <Button size="mitra" variant="outline" onClick={() => setFollowReportId(null)}>
              Batal
            </Button>
            <Button size="mitra" onClick={() => void handleConfirmFollowUp()}>
              Simpan & Tandai Selesai
            </Button>
          </div>
        }
      >
        <div className="space-y-3">
          <Input
            mitraSize
            label="Catatan Penanganan Pokdarwis"
            value={followNote}
            onChange={(e) => setFollowNote(e.target.value)}
            placeholder="Contoh: Penjaga parkir resmi sudah bertugas dengan karcis tercetak"
          />
        </div>
      </Modal>

      {/* Logout Modal */}
      <Modal
        open={logoutModalOpen}
        onClose={() => setLogoutModalOpen(false)}
        title="Keluar dari Portal Mitra?"
        footer={
          <div className="grid grid-cols-2 gap-2">
            <Button size="mitra" variant="outline" onClick={() => setLogoutModalOpen(false)}>
              Batal
            </Button>
            <Button size="mitra" variant="danger" onClick={() => void handleConfirmLogout()}>
              Ya, Keluar
            </Button>
          </div>
        }
      >
        <p className="text-label text-ink/80">
          Anda bisa masuk kembali kapan saja menggunakan email atau WhatsApp Pokdarwis.
        </p>
      </Modal>
    </div>
  );
}
