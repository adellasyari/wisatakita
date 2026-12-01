import { ProgressiveImage } from '@/components/domain/ProgressiveImage';
import {
  Badge,
  Button,
  Card,
  Chip,
  ErrorState,
  Input,
  Modal,
  Select,
  TopBar,
} from '@/components/ui';
import { useSafeBack } from '@/hooks/useSafeBack';
import { cn } from '@/lib/cn';
import { formatDateId, formatRupiah } from '@/lib/format';
import { compressImageFile } from '@/lib/imageCompressor';
import { canEditReview } from '@/lib/trustUtils';
import { reviewCreateSchema, standaloneExtortionReportSchema } from '@/lib/validators';
import { reports as reportsService, reviews as reviewsService } from '@/services';
import { useAppStore } from '@/store/useAppStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useToastStore } from '@/store/useToastStore';
import type { ExtortionLocation } from '@/types';
import {
  AlertTriangle,
  ArrowLeft,
  Camera,
  CheckCircle2,
  ShieldCheck,
  Star,
  Trash2,
} from 'lucide-react';
import { useEffect, useMemo, useState, type ChangeEvent } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';

const LOCATION_OPTIONS: Array<{ value: ExtortionLocation; label: string }> = [
  { value: 'loket_masuk', label: 'Loket Masuk' },
  { value: 'parkir_liar', label: 'Parkir Liar' },
  { value: 'akses_jalan', label: 'Akses Jalan' },
  { value: 'lainnya', label: 'Lainnya' },
];

function formatThousandInput(digitsOnly: string): string {
  const clean = digitsOnly.replace(/\D/g, '');
  if (!clean) return '';
  return Number(clean).toLocaleString('id-ID');
}

interface StarSelectorProps {
  label: string;
  value: number;
  onChange: (val: number) => void;
}

function InteractiveStarSelector({ label, value, onChange }: StarSelectorProps) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-label font-medium text-ink">{label}</span>
      <div className="flex items-center gap-1" role="radiogroup" aria-label={label}>
        {[1, 2, 3, 4, 5].map((star) => {
          const active = star <= value;
          return (
            <button
              key={star}
              type="button"
              onClick={() => onChange(star)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-button transition-transform active:scale-95"
              aria-label={`${star} bintang untuk ${label}`}
            >
              <Star
                className={cn(
                  'h-5 w-5',
                  active ? 'fill-amber-400 text-amber-400' : 'text-slate-300',
                )}
                strokeWidth={1.5}
              />
            </button>
          );
        })}
      </div>
    </div>
  );
}

export interface ReviewTransparencyPageProps {
  standalone?: boolean;
}

export function ReviewTransparencyPage({ standalone = false }: ReviewTransparencyPageProps) {
  const { bookingId } = useParams<{ bookingId?: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const safeBack = useSafeBack(standalone ? '/beranda' : '/tiket');

  const user = useAuthStore((s) => s.currentUser);
  const showToast = useToastStore((s) => s.showToast);

  const allBookings = useAppStore((s) => s.bookings);
  const allDestinations = useAppStore((s) => s.destinations);
  const allReviews = useAppStore((s) => s.reviews);

  const editReviewId = searchParams.get('edit') ?? '';
  const queryDestId = searchParams.get('dest') ?? '';
  const queryBookingId = bookingId ?? searchParams.get('bookingId') ?? '';

  const editingReview = useMemo(
    () => (editReviewId ? allReviews.find((r) => r.id === editReviewId) : undefined),
    [allReviews, editReviewId],
  );

  const targetBooking = useMemo(
    () =>
      allBookings.find(
        (b) => b.id === (editingReview?.bookingId ?? queryBookingId),
      ),
    [allBookings, editingReview?.bookingId, queryBookingId],
  );

  const [selectedDestId, setSelectedDestId] = useState<string>(
    editingReview?.destinationId ??
      targetBooking?.destinationId ??
      queryDestId ??
      allDestinations[0]?.id ??
      '',
  );

  const destination = useMemo(
    () => allDestinations.find((d) => d.id === selectedDestId),
    [allDestinations, selectedDestId],
  );

  const existingBookingReview = useMemo(
    () =>
      !editReviewId && targetBooking
        ? allReviews.find((r) => r.bookingId === targetBooking.id)
        : undefined,
    [allReviews, editReviewId, targetBooking],
  );

  const draftKey = useMemo(
    () =>
      `wisatakita-review-draft-${standalone ? `report-${selectedDestId}` : editReviewId || queryBookingId || 'new'}`,
    [editReviewId, queryBookingId, selectedDestId, standalone],
  );

  const savedDraft = useMemo(() => {
    if (editingReview) return null;
    try {
      const raw = window.sessionStorage.getItem(draftKey);
      return raw ? (JSON.parse(raw) as Record<string, unknown>) : null;
    } catch {
      return null;
    }
  }, [draftKey, editingReview]);

  const [isFeeAccurate, setIsFeeAccurate] = useState<boolean>(
    standalone
      ? false
      : editingReview
        ? editingReview.isFeeAccurate
        : typeof savedDraft?.isFeeAccurate === 'boolean'
          ? savedDraft.isFeeAccurate
          : true,
  );
  const [nominalFormatted, setNominalFormatted] = useState<string>(
    editingReview?.extortionReport
      ? formatThousandInput(String(editingReview.extortionReport.amount))
      : typeof savedDraft?.nominalFormatted === 'string'
        ? savedDraft.nominalFormatted
        : '10.000',
  );
  const [lokasiKejadian, setLokasiKejadian] = useState<ExtortionLocation>(
    editingReview?.extortionReport?.lokasiKejadian ??
      (savedDraft?.lokasiKejadian as ExtortionLocation | undefined) ??
      'parkir_liar',
  );
  const [photos, setPhotos] = useState<string[]>(
    editingReview?.photos ?? (Array.isArray(savedDraft?.photos) ? (savedDraft.photos as string[]) : []),
  );
  const [ratingService, setRatingService] = useState<number>(
    editingReview?.ratingService ?? (typeof savedDraft?.ratingService === 'number' ? savedDraft.ratingService : 5),
  );
  const [ratingAccess, setRatingAccess] = useState<number>(
    editingReview?.ratingAccess ?? (typeof savedDraft?.ratingAccess === 'number' ? savedDraft.ratingAccess : 4),
  );
  const [ratingCleanliness, setRatingCleanliness] = useState<number>(
    editingReview?.ratingCleanliness ??
      (typeof savedDraft?.ratingCleanliness === 'number' ? savedDraft.ratingCleanliness : 5),
  );
  const [comment, setComment] = useState<string>(
    editingReview?.comment ?? (typeof savedDraft?.comment === 'string' ? savedDraft.comment : ''),
  );

  const [fieldError, setFieldError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedState, setSubmittedState] = useState<{
    hasReport: boolean;
    destId: string;
  } | null>(null);
  const [exitModalOpen, setExitModalOpen] = useState(false);

  const isDirty = comment.trim().length > 0 || photos.length > 0;

  useEffect(() => {
    if (editingReview || submittedState) return;
    try {
      window.sessionStorage.setItem(
        draftKey,
        JSON.stringify({
          isFeeAccurate,
          nominalFormatted,
          lokasiKejadian,
          photos,
          ratingService,
          ratingAccess,
          ratingCleanliness,
          comment,
        }),
      );
    } catch {
      // Ignore quota errors on draft
    }
  }, [
    comment,
    draftKey,
    editingReview,
    isFeeAccurate,
    lokasiKejadian,
    nominalFormatted,
    photos,
    ratingAccess,
    ratingCleanliness,
    ratingService,
    submittedState,
  ]);

  const handlePhotoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (photos.length >= 3) {
      showToast({
        variant: 'warning',
        title: 'Maksimal 3 foto',
        description: 'Hapus salah satu foto sebelum menambah foto baru.',
      });
      return;
    }

    try {
      const compressed = await compressImageFile(file, { maxWidth: 800, quality: 0.7 });
      setPhotos((prev) => [...prev, compressed]);
      showToast({ variant: 'success', title: 'Foto berhasil dikompresi & dilampirkan' });
    } catch (err) {
      showToast({
        variant: 'danger',
        title: 'Gagal mengunggah foto',
        description: err instanceof Error ? err.message : 'Format atau ukuran foto tidak didukung.',
      });
    }
  };

  const handleBack = () => {
    if (isDirty && !submittedState) {
      setExitModalOpen(true);
    } else {
      safeBack();
    }
  };

  if (!standalone && (!targetBooking || !destination)) {
    return (
      <div className="p-4 pt-safe">
        <TopBar
          title="Ulasan & Transparansi"
          leftSlot={
            <button
              type="button"
              onClick={() => navigate('/tiket')}
              className="inline-flex h-10 w-10 items-center justify-center rounded-pill text-ink hover:bg-slate-100"
              aria-label="Kembali"
            >
              <ArrowLeft className="h-5 w-5" strokeWidth={1.5} />
            </button>
          }
        />
        <ErrorState
          title="Pesanan Tidak Ditemukan"
          message="Pastikan Anda membuka formulir ini dari tiket kunjungan yang valid."
          retryLabel="Kembali ke Tiket"
          onRetry={() => navigate('/tiket')}
        />
      </div>
    );
  }

  if (!standalone && targetBooking && targetBooking.status !== 'digunakan') {
    return (
      <div className="flex flex-1 flex-col bg-canvas">
        <TopBar title="Ulasan & Transparansi" onBack={safeBack} />
        <div className="p-4">
          <ErrorState
            title="Belum Dapat Mengulas"
            message="Ulasan resmi hanya dapat ditulis untuk tiket berstatus sudah digunakan."
            retryLabel="Kembali ke Tiket"
            onRetry={() => navigate('/tiket')}
          />
        </div>
      </div>
    );
  }

  if (!standalone && existingBookingReview) {
    return (
      <div className="flex flex-1 flex-col bg-canvas">
        <TopBar title="Ulasan & Transparansi" onBack={safeBack} />
        <div className="p-4">
          <ErrorState
            title="Ulasan Sudah Dikirim"
            message="Satu pesanan hanya dapat memiliki satu ulasan. Anda dapat melihat atau mengubahnya dalam 7 hari di menu Ulasan Saya."
            retryLabel="Lihat Ulasan Saya"
            onRetry={() => navigate('/profil/ulasan')}
          />
        </div>
      </div>
    );
  }

  if (editingReview && !canEditReview(editingReview)) {
    return (
      <div className="flex flex-1 flex-col bg-canvas">
        <TopBar title="Edit Ulasan" onBack={safeBack} />
        <div className="p-4">
          <ErrorState
            title="Batas Edit Berakhir"
            message="Ulasan hanya dapat diedit dalam waktu 7 hari setelah diterbitkan."
            retryLabel="Kembali ke Ulasan Saya"
            onRetry={() => navigate('/profil/ulasan')}
          />
        </div>
      </div>
    );
  }

  if (submittedState) {
    return (
      <div className="flex flex-1 flex-col overflow-y-auto bg-canvas pb-10 no-scrollbar">
        <TopBar title="Terima Kasih" onBack={() => navigate(standalone ? '/beranda' : '/tiket')} />
        <div className="px-4 pt-6">
          <Card padding="lg" className="flex flex-col items-center text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-status-successBg text-status-successText">
              <CheckCircle2 className="h-9 w-9" strokeWidth={1.5} />
            </div>
            <h1 className="mt-4 text-title font-bold text-ink">
              {submittedState.hasReport
                ? 'Ulasan & Laporan Pungli Terkirim'
                : editingReview
                  ? 'Perubahan Ulasan Disimpan'
                  : 'Ulasan Anda Diterima'}
            </h1>
            <p className="mt-2 text-label leading-relaxed text-muted">
              {submittedState.hasReport
                ? 'Laporan pungutan tambahan telah diteruskan secara aman ke tim verifikasi WisataKita dan Pokdarwis setempat.'
                : 'Kontribusi Anda membantu wisatawan lain merencanakan perjalanan dengan tarif resmi yang transparan.'}
            </p>
            <div className="mt-5 flex w-full flex-col gap-2.5">
              <Button
                variant="primary"
                fullWidth
                onClick={() => navigate('/profil/ulasan')}
              >
                Lihat laporan saya
              </Button>
              <Button
                variant="secondary"
                fullWidth
                onClick={() => navigate(`/destinasi/${submittedState.destId}`)}
              >
                Kembali ke Destinasi
              </Button>
            </div>
          </Card>
        </div>
      </div>
    );
  }

  const handleSubmit = async () => {
    if (!user) return;
    setFieldError(null);

    const nominal = Number(nominalFormatted.replace(/\D/g, '')) || 0;

    if (standalone) {
      const parsed = standaloneExtortionReportSchema.safeParse({
        destinationId: selectedDestId,
        nominalTambahan: nominal,
        lokasiKejadian,
        deskripsi: comment,
      });
      if (!parsed.success) {
        setFieldError(parsed.error.issues[0]?.message ?? 'Periksa isian laporan Anda.');
        return;
      }

      setSubmitting(true);
      try {
        await reportsService.create({
          destinationId: selectedDestId,
          bookingId: targetBooking?.id,
          userId: user.id,
          userName: user.name,
          nominalTambahan: nominal,
          lokasiKejadian,
          deskripsi: comment,
          photos,
        });
        window.sessionStorage.removeItem(draftKey);
        setSubmittedState({ hasReport: true, destId: selectedDestId });
      } catch (err) {
        setFieldError(err instanceof Error ? err.message : 'Gagal mengirim laporan.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (editingReview) {
      if (comment.trim().length < 20) {
        setFieldError('Ceritakan pengalaman minimal 20 karakter.');
        return;
      }
      setSubmitting(true);
      try {
        await reviewsService.update(editingReview.id, user.id, {
          ratingService,
          ratingAccess,
          ratingCleanliness,
          comment,
          photos,
        });
        setSubmittedState({ hasReport: false, destId: editingReview.destinationId });
      } catch (err) {
        setFieldError(err instanceof Error ? err.message : 'Gagal menyimpan perubahan ulasan.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (!targetBooking) return;
    const parsed = reviewCreateSchema.safeParse({
      ratingService,
      ratingAccess,
      ratingCleanliness,
      comment,
      isFeeAccurate,
      nominalTambahan: isFeeAccurate ? 0 : nominal,
      lokasiKejadian: isFeeAccurate ? undefined : lokasiKejadian,
    });
    if (!parsed.success) {
      setFieldError(parsed.error.issues[0]?.message ?? 'Periksa kembali data ulasan Anda.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await reviewsService.create({
        bookingId: targetBooking.id,
        userId: user.id,
        userName: user.name,
        ratingService,
        ratingAccess,
        ratingCleanliness,
        comment,
        photos,
        isFeeAccurate,
        nominalTambahan: isFeeAccurate ? 0 : nominal,
        lokasiKejadian,
        extortionDesc: comment,
        extortionPhotos: isFeeAccurate ? [] : photos,
      });
      window.sessionStorage.removeItem(draftKey);
      setSubmittedState({
        hasReport: Boolean(result.report),
        destId: targetBooking.destinationId,
      });
    } catch (err) {
      setFieldError(err instanceof Error ? err.message : 'Gagal mengirim ulasan.');
    } finally {
      setSubmitting(false);
    }
  };

  const officialHtm = destination?.htm.weekday ?? 15000;

  return (
    <div className="flex flex-1 flex-col overflow-hidden bg-canvas">
      <TopBar
        title={
          standalone
            ? 'Laporkan Pungli / Kendala'
            : editingReview
              ? 'Edit Ulasan Kunjungan'
              : 'Ulasan & Transparansi'
        }
        leftSlot={
          <button
            type="button"
            aria-label="Kembali"
            onClick={handleBack}
            className="inline-flex h-10 w-10 items-center justify-center rounded-pill text-ink hover:bg-slate-100"
          >
            <ArrowLeft className="h-5 w-5" strokeWidth={1.5} />
          </button>
        }
      />

      <div className="flex-1 space-y-4 overflow-y-auto px-4 pt-3 pb-6 no-scrollbar">
        {/* Visit Summary or Destination Picker */}
        {targetBooking && destination ? (
          <Card padding="md" className="flex items-center gap-3">
            <ProgressiveImage
              src={destination.images[0] ?? ''}
              alt={destination.name}
              containerClassName="h-16 w-16 shrink-0 rounded-button"
            />
            <div className="min-w-0 flex-1">
              <Badge variant="success">
                Kunjungan Terverifikasi (#{targetBooking.code})
              </Badge>
              <h2 className="mt-1 truncate text-subtitle font-bold text-ink">
                {destination.name}
              </h2>
              <p className="text-caption text-muted">
                {formatDateId(targetBooking.visitDate, 'd MMM yyyy')} · HTM Resmi{' '}
                {formatRupiah(officialHtm)}
              </p>
            </div>
          </Card>
        ) : (
          <Card padding="md">
            <Select
              label="Destinasi Terkait"
              value={selectedDestId}
              onChange={(e) => setSelectedDestId(e.target.value)}
              options={allDestinations.map((d) => ({
                value: d.id,
                label: `${d.name} (${d.regency})`,
              }))}
            />
          </Card>
        )}

        {/* Cost Transparency Check Card */}
        {!editingReview && (
          <Card
            padding="md"
            className="space-y-3 border-t-4 border-t-skyaccent"
          >
            <h2 className="text-subtitle font-bold text-ink">Cek Transparansi Biaya</h2>
            {!standalone && (
              <>
                <p className="text-label text-muted">
                  Apakah biaya di lokasi sesuai HTM resmi ({formatRupiah(officialHtm)})?
                </p>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setIsFeeAccurate(true)}
                    className={cn(
                      'flex flex-col items-center gap-2 rounded-card border p-3.5 text-center transition-all',
                      isFeeAccurate
                        ? 'border-status-successText bg-status-successBg text-status-successText shadow-soft'
                        : 'border-line bg-surface text-ink hover:bg-canvas',
                    )}
                  >
                    <CheckCircle2 className="h-6 w-6" strokeWidth={1.75} />
                    <span className="text-caption font-bold">Ya, Sesuai HTM</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsFeeAccurate(false)}
                    className={cn(
                      'flex flex-col items-center gap-2 rounded-card border p-3.5 text-center transition-all',
                      !isFeeAccurate
                        ? 'border-[#EF4444] bg-[#FEF2F2] text-[#B91C1C] shadow-soft'
                        : 'border-line bg-surface text-ink hover:bg-canvas',
                    )}
                  >
                    <AlertTriangle className="h-6 w-6" strokeWidth={1.75} />
                    <span className="text-caption font-bold">Ada Pungli / Biaya Tambahan</span>
                  </button>
                </div>
              </>
            )}

            {/* Expanded Extortion Report Detail */}
            {(!isFeeAccurate || standalone) && (
              <div className="space-y-4 rounded-card border border-[#FECACA] bg-[#FEF2F2]/50 p-3.5">
                <Input
                  label="Nominal Biaya Tambahan (di luar tarif resmi)"
                  value={nominalFormatted}
                  onChange={(e) => setNominalFormatted(formatThousandInput(e.target.value))}
                  leftIcon={<span className="text-caption font-bold text-ink">Rp</span>}
                  placeholder="10.000"
                  inputMode="numeric"
                />

                <div className="space-y-2">
                  <p className="text-label font-semibold text-ink">Lokasi Kejadian</p>
                  <div className="flex flex-wrap gap-1.5">
                    {LOCATION_OPTIONS.map((opt) => (
                      <Chip
                        key={opt.value}
                        selected={lokasiKejadian === opt.value}
                        onClick={() => setLokasiKejadian(opt.value)}
                      >
                        {opt.label}
                      </Chip>
                    ))}
                  </div>
                </div>

                {/* Photo Proof Upload */}
                <div className="space-y-2">
                  <p className="text-label font-semibold text-ink">
                    Foto Karcis / Bukti (Maks. 3 Foto)
                  </p>
                  <label className="flex min-h-[72px] cursor-pointer flex-col items-center justify-center gap-1 rounded-button border-2 border-dashed border-skyaccent bg-iceblue/30 px-3 py-3 text-center transition-colors hover:bg-iceblue/60">
                    <Camera className="h-5 w-5 text-ocean" strokeWidth={1.5} />
                    <span className="text-caption font-semibold text-ocean">
                      Unggah Foto Bukti ({photos.length}/3)
                    </span>
                    <span className="text-[11px] text-muted">
                      JPG, PNG, WebP · Otomatis dikompres di perangkat
                    </span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) => void handlePhotoUpload(e)}
                      className="sr-only"
                    />
                  </label>

                  {photos.length > 0 && (
                    <div className="grid grid-cols-3 gap-2">
                      {photos.map((src, idx) => (
                        <div key={idx} className="relative overflow-hidden rounded-button border border-line">
                          <img
                            src={src}
                            alt={`Bukti ${idx + 1}`}
                            className="h-20 w-full object-cover"
                          />
                          <button
                            type="button"
                            aria-label={`Hapus foto ${idx + 1}`}
                            onClick={() =>
                              setPhotos((prev) => prev.filter((_, i) => i !== idx))
                            }
                            className="absolute top-1 right-1 inline-flex h-6 w-6 items-center justify-center rounded-full bg-ink/75 text-white"
                          >
                            <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </Card>
        )}

        {/* Star Ratings & Story (when writing or editing a review) */}
        {!standalone && (
          <Card padding="md" className="space-y-3.5">
            <h2 className="text-subtitle font-bold text-ink">Penilaian Pengalaman</h2>
            <InteractiveStarSelector
              label="Kualitas Pelayanan"
              value={ratingService}
              onChange={setRatingService}
            />
            <InteractiveStarSelector
              label="Kondisi Akses Jalan"
              value={ratingAccess}
              onChange={setRatingAccess}
            />
            <InteractiveStarSelector
              label="Kebersihan Destinasi"
              value={ratingCleanliness}
              onChange={setRatingCleanliness}
            />
          </Card>
        )}

        <Card padding="md" className="space-y-2.5">
          <label htmlFor="review-comment" className="block text-label font-semibold text-ink">
            {standalone ? 'Kronologi Singkat Kejadian' : 'Ulasan & Tips Perjalanan'}
          </label>
          <textarea
            id="review-comment"
            rows={4}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder={
              standalone
                ? 'Jelaskan titik lokasi, waktu kejadian, atau bentuk pungutan tambahan...'
                : 'Ceritakan pengalaman atau tips rute untuk traveler lain...'
            }
            className="w-full rounded-button border border-line bg-surface p-3 text-body text-ink placeholder:text-subtle focus:border-skyaccent focus:outline-none focus:ring-2 focus:ring-iceblue"
          />
          <div className="flex items-center justify-between text-caption">
            <span className={comment.trim().length < (standalone ? 15 : 20) ? 'text-muted' : 'text-status-successText font-semibold'}>
              {comment.trim().length} / minimal {standalone ? 15 : 20} karakter
            </span>
          </div>
        </Card>

        {/* Privacy Shield Note */}
        <div className="flex items-start gap-2.5 rounded-button bg-iceblue/60 px-3.5 py-3 text-caption text-ink">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-ocean" strokeWidth={1.5} />
          <span>
            Laporan pungli diteruskan ke Pokdarwis & tim verifikasi WisataKita secara aman.
          </span>
        </div>

        {fieldError && (
          <p className="rounded-button bg-status-dangerBg px-3.5 py-2.5 text-caption font-semibold text-status-dangerText">
            {fieldError}
          </p>
        )}
      </div>

      {/* Sticky Submit Footer */}
      <div className="shrink-0 border-t border-line bg-surface px-4 py-3 pb-safe">
        <Button
          variant="primary"
          fullWidth
          loading={submitting}
          onClick={() => void handleSubmit()}
        >
          {standalone
            ? 'Kirim Laporan Pungli'
            : editingReview
              ? 'Simpan Perubahan Ulasan'
              : 'Kirim Ulasan & Laporan'}
        </Button>
      </div>

      {/* Confirm Exit Modal */}
      <Modal
        open={exitModalOpen}
        onClose={() => setExitModalOpen(false)}
        title="Keluar dari Formulir?"
        footer={
          <div className="flex gap-2">
            <Button
              variant="secondary"
              fullWidth
              onClick={() => {
                setExitModalOpen(false);
                safeBack();
              }}
            >
              Simpan Draf & Keluar
            </Button>
            <Button variant="primary" fullWidth onClick={() => setExitModalOpen(false)}>
              Lanjutkan Menulis
            </Button>
          </div>
        }
      >
        <p className="text-label text-muted">
          Isian ulasan atau laporan yang belum dikirim otomatis tersimpan sebagai draf sementara di
          sesi ini.
        </p>
      </Modal>
    </div>
  );
}
