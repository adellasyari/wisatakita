import {
  Badge,
  Button,
  Card,
  EmptyState,
  Modal,
  RatingStars,
  SegmentedControl,
  Skeleton,
  TopBar,
} from '@/components/ui';
import { useSafeBack } from '@/hooks/useSafeBack';
import { cn } from '@/lib/cn';
import { formatDateId, formatRupiah } from '@/lib/format';
import { canEditReview } from '@/lib/trustUtils';
import { reports as reportsService, reviews as reviewsService } from '@/services';
import { useAppStore } from '@/store/useAppStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useToastStore } from '@/store/useToastStore';
import type { ExtortionReportRecord, ExtortionReportStatus, Review } from '@/types';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Edit3,
  MessageSquare,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

type ActiveTab = 'ulasan' | 'laporan';

const REPORT_TIMELINE_STEPS: Array<{ status: ExtortionReportStatus; label: string }> = [
  { status: 'diterima', label: 'Diterima' },
  { status: 'ditinjau', label: 'Ditinjau Tim WisataKita' },
  { status: 'diteruskan_ke_pokdarwis', label: 'Diteruskan ke Pokdarwis' },
  { status: 'selesai', label: 'Selesai Ditindaklanjuti' },
];

export function MyReviewsReportsPage() {
  const navigate = useNavigate();
  const safeBack = useSafeBack('/profil');
  const user = useAuthStore((s) => s.currentUser);
  const showToast = useToastStore((s) => s.showToast);

  const destinations = useAppStore((s) => s.destinations);

  const [tab, setTab] = useState<ActiveTab>('ulasan');
  const [myReviews, setMyReviews] = useState<Review[]>([]);
  const [myReports, setMyReports] = useState<ExtortionReportRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<Review | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadMine = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [revs, reps] = await Promise.all([
        reviewsService.listMine(user.id),
        reportsService.listMine(user.id),
      ]);
      setMyReviews(revs);
      setMyReports(reps);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void loadMine();
  }, [loadMine]);

  const handleConfirmDeleteReview = async () => {
    if (!user || !deleteTarget) return;
    setDeleting(true);
    try {
      await reviewsService.remove(deleteTarget.id, user.id);
      setMyReviews((prev) => prev.filter((r) => r.id !== deleteTarget.id));
      setDeleteTarget(null);
      showToast({ variant: 'info', title: 'Ulasan berhasil dihapus' });
    } catch (err) {
      showToast({
        variant: 'danger',
        title: 'Gagal menghapus ulasan',
        description: err instanceof Error ? err.message : 'Coba lagi.',
      });
    } finally {
      setDeleting(false);
    }
  };

  const handleAdvanceDemoStatus = async (report: ExtortionReportRecord) => {
    const order: ExtortionReportStatus[] = [
      'diterima',
      'ditinjau',
      'diteruskan_ke_pokdarwis',
      'selesai',
    ];
    const currentIdx = order.indexOf(report.status);
    const nextStatus = order[Math.min(order.length - 1, currentIdx + 1)];
    if (!nextStatus || nextStatus === report.status) return;

    const updated = await reportsService.updateStatus(
      report.id,
      nextStatus,
      nextStatus === 'selesai'
        ? 'Petugas oknum telah ditertibkan bersama Pokdarwis setempat.'
        : 'Sedang diproses sesuai alur verifikasi laporan.',
    );
    setMyReports((prev) => prev.map((r) => (r.id === report.id ? updated : r)));
    showToast({
      variant: 'success',
      title: 'Status laporan diperbarui',
      description: 'Notifikasi pembaruan telah dikirim ke akun Anda.',
    });
  };

  return (
    <div className="flex flex-1 flex-col overflow-y-auto bg-canvas pb-8 no-scrollbar">
      <TopBar
        title="Ulasan & Laporan Saya"
        subtitle="Transparansi tarif resmi & riwayat feedback"
        leftSlot={
          <button
            type="button"
            aria-label="Kembali"
            onClick={safeBack}
            className="inline-flex h-10 w-10 items-center justify-center rounded-pill text-ink hover:bg-slate-100"
          >
            <ArrowLeft className="h-5 w-5" strokeWidth={1.5} />
          </button>
        }
      />

      <div className="space-y-4 px-4 pt-3">
        <SegmentedControl<ActiveTab>
          value={tab}
          onChange={setTab}
          options={[
            { value: 'ulasan', label: `Ulasan (${myReviews.length})` },
            { value: 'laporan', label: `Laporan (${myReports.length})` },
          ]}
        />

        {loading ? (
          <div className="space-y-3">
            <Skeleton className="h-36 w-full" rounded="card" />
            <Skeleton className="h-36 w-full" rounded="card" />
          </div>
        ) : tab === 'ulasan' ? (
          myReviews.length === 0 ? (
            <EmptyState
              icon={<MessageSquare className="h-6 w-6" strokeWidth={1.5} />}
              title="Belum ada ulasan tertulis"
              description="Setelah berkunjung menggunakan E-Ticket, bagikan pengalaman & cek transparansi biaya."
              actionLabel="Lihat Tiket Saya"
              onAction={() => navigate('/tiket')}
            />
          ) : (
            <div className="space-y-3">
              {myReviews.map((rev) => {
                const dest = destinations.find((d) => d.id === rev.destinationId);
                const editable = canEditReview(rev);
                return (
                  <Card key={rev.id} padding="md" className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-subtitle font-bold text-ink">
                          {dest?.name ?? 'Destinasi Wisata'}
                        </p>
                        <p className="text-caption text-muted">
                          {formatDateId(rev.createdAt, 'd MMM yyyy')}
                          {rev.updatedAt ? ' · Diedit' : ''}
                        </p>
                      </div>
                      <RatingStars value={rev.overallRating} size="sm" />
                    </div>

                    <p className="text-label leading-relaxed text-ink">{rev.comment}</p>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line/70 pt-2.5">
                      <Badge variant={rev.isFeeAccurate ? 'success' : 'danger'}>
                        {rev.isFeeAccurate ? 'Sesuai HTM Resmi' : 'Ada Pungli'}
                      </Badge>
                      <div className="flex items-center gap-1.5">
                        {editable && (
                          <Button
                            variant="secondary"
                            size="sm"
                            leftIcon={<Edit3 className="h-3.5 w-3.5" strokeWidth={1.5} />}
                            onClick={() =>
                              navigate(`/ulasan/baru/${rev.bookingId}?edit=${rev.id}`)
                            }
                          >
                            Edit
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          leftIcon={<Trash2 className="h-3.5 w-3.5 text-status-dangerText" strokeWidth={1.5} />}
                          onClick={() => setDeleteTarget(rev)}
                        >
                          Hapus
                        </Button>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          )
        ) : myReports.length === 0 ? (
          <EmptyState
            icon={<ShieldCheck className="h-6 w-6" strokeWidth={1.5} />}
            title="Belum ada laporan pungli"
            description="Jika menemukan pungutan di luar tarif resmi Pokdarwis, Anda dapat melaporkannya dari E-Ticket atau Detail Destinasi."
            actionLabel="Laporkan Sekarang"
            onAction={() => navigate('/lapor/baru')}
          />
        ) : (
          <div className="space-y-3">
            {myReports.map((rep) => {
              const dest = destinations.find((d) => d.id === rep.destinationId);
              const stepIdx = REPORT_TIMELINE_STEPS.findIndex((s) => s.status === rep.status);
              const isRejected = rep.status === 'ditolak';

              return (
                <Card key={rep.id} padding="md" className="space-y-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <Badge variant={rep.status === 'selesai' ? 'success' : isRejected ? 'danger' : 'warning'}>
                        {rep.status === 'selesai'
                          ? 'Selesai'
                          : isRejected
                            ? 'Ditolak'
                            : rep.status === 'diteruskan_ke_pokdarwis'
                              ? 'Diteruskan ke Pokdarwis'
                              : rep.status === 'ditinjau'
                                ? 'Ditinjau'
                                : 'Diterima'}
                      </Badge>
                      <h3 className="mt-1.5 text-subtitle font-bold text-ink">
                        {dest?.name ?? 'Destinasi Wisata'}
                      </h3>
                      <p className="text-caption text-muted">
                        Tambahan {formatRupiah(rep.nominalTambahan)} ·{' '}
                        {formatDateId(rep.createdAt, 'd MMM yyyy')}
                      </p>
                    </div>
                    <AlertTriangle className="h-5 w-5 shrink-0 text-status-warningText" strokeWidth={1.5} />
                  </div>

                  <p className="text-label text-ink">{rep.deskripsi}</p>

                  {rep.catatanAdmin && (
                    <div className="rounded-button bg-iceblue/60 px-3 py-2 text-caption text-ink">
                      <span className="font-bold text-ocean">Catatan Admin:</span> {rep.catatanAdmin}
                    </div>
                  )}

                  {/* Vertical Status Timeline */}
                  {!isRejected && (
                    <div className="space-y-2 border-t border-line/70 pt-3">
                      {REPORT_TIMELINE_STEPS.map((st, idx) => {
                        const completed = stepIdx >= idx;
                        const historyEntry = rep.riwayatStatus.find(
                          (h) => h.status === st.status,
                        );
                        return (
                          <div key={st.status} className="flex items-start gap-2.5">
                            <div className="flex flex-col items-center pt-0.5">
                              <span
                                className={cn(
                                  'flex h-4 w-4 items-center justify-center rounded-full',
                                  completed
                                    ? 'bg-ocean text-white'
                                    : 'border border-line bg-surface',
                                )}
                              >
                                {completed && <CheckCircle2 className="h-3 w-3" strokeWidth={2} />}
                              </span>
                            </div>
                            <div className="min-w-0 flex-1">
                              <p
                                className={cn(
                                  'text-caption font-semibold',
                                  completed ? 'text-ink' : 'text-muted',
                                )}
                              >
                                {st.label}
                              </p>
                              {historyEntry && (
                                <p className="text-[11px] text-muted">
                                  {formatDateId(historyEntry.timestamp, 'd MMM, HH:mm')} WIB
                                  {historyEntry.note ? ` · ${historyEntry.note}` : ''}
                                </p>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {rep.status !== 'selesai' && !isRejected && (
                    <Button
                      variant="secondary"
                      size="sm"
                      fullWidth
                      onClick={() => void handleAdvanceDemoStatus(rep)}
                    >
                      Simulasikan Tahap Verifikasi Berikutnya
                    </Button>
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Delete Review Confirmation Modal */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Hapus Ulasan Ini?"
        footer={
          <div className="flex gap-2">
            <Button variant="secondary" fullWidth onClick={() => setDeleteTarget(null)}>
              Batal
            </Button>
            <Button
              variant="danger"
              fullWidth
              loading={deleting}
              onClick={() => void handleConfirmDeleteReview()}
            >
              Ya, Hapus
            </Button>
          </div>
        }
      >
        <p className="text-label text-muted">
          Menghapus ulasan akan memperbarui nilai rata-rata dan persentase kesesuaian HTM
          destinasi secara langsung.
        </p>
      </Modal>
    </div>
  );
}
