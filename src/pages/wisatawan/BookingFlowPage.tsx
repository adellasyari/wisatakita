import { BookingCalendar } from '@/components/domain/BookingCalendar';
import { ProgressiveImage } from '@/components/domain/ProgressiveImage';
import {
  Badge,
  Button,
  Card,
  Input,
  Modal,
  Select,
  Stepper,
  Toggle,
  TopBar,
} from '@/components/ui';
import { usePremium } from '@/hooks/usePremium';
import { useSafeBack } from '@/hooks/useSafeBack';
import { cn } from '@/lib/cn';
import { formatDateId, formatRupiah } from '@/lib/format';
import { calculateBookingPricing } from '@/lib/pricing';
import { bookingStep1Schema, bookingStep2Schema } from '@/lib/validators';
import { bookings as bookingsService } from '@/services';
import { selectRecommendedGuides } from '@/store/selectors';
import { useAppStore } from '@/store/useAppStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useToastStore } from '@/store/useToastStore';
import type { ParkingOption, PaymentMethod } from '@/types';
import {
  ArrowLeft,
  CalendarDays,
  Check,
  CreditCard,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Star,
  UserCheck,
  Wallet,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';

const DRAFT_STORAGE_KEY = 'wisatakita-booking-draft-v1';

interface BookingDraft {
  step: 1 | 2 | 3 | 4;
  destinationId: string;
  visitDate: string;
  visitorCount: number;
  parkingOption: ParkingOption;
  includeGuide: boolean;
  guideId: string;
  visitorName: string;
  visitorPhone: string;
  notes: string;
  agreedTerms: boolean;
  paymentMethod: PaymentMethod;
}

const STEP_LABELS = ['Pilih', 'Data', 'Ringkasan', 'Bayar'] as const;

function readDraft(): Partial<BookingDraft> | null {
  try {
    const raw = window.sessionStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as Partial<BookingDraft>;
  } catch {
    return null;
  }
}

function writeDraft(draft: BookingDraft): void {
  try {
    window.sessionStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
  } catch {
    // Ignore storage restriction
  }
}

function clearDraft(): void {
  try {
    window.sessionStorage.removeItem(DRAFT_STORAGE_KEY);
  } catch {
    // Ignore
  }
}

function buildDefaultVisitDate(): string {
  const date = new Date();
  date.setDate(date.getDate() + 3);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function BookingFlowPage() {
  const navigate = useNavigate();
  const safeBack = useSafeBack('/beranda');
  const [searchParams] = useSearchParams();
  const showToast = useToastStore((s) => s.showToast);
  const { canAccessPriorityGuides } = usePremium();

  const currentUser = useAuthStore((s) => s.currentUser);
  const destinations = useAppStore((s) => s.destinations);
  const guides = useAppStore((s) => s.guides);
  const allBookings = useAppStore((s) => s.bookings);

  const queryDest = searchParams.get('dest') ?? '';
  const queryGuideId = searchParams.get('guideId') ?? '';
  const queryDate = searchParams.get('date') ?? '';
  const queryCount = Number(searchParams.get('count') ?? '0');
  const queryParking = searchParams.get('parking') as ParkingOption | null;

  const publishedDestinations = useMemo(
    () => destinations.filter((d) => d.status === 'tayang'),
    [destinations],
  );
  const approvedGuides = useMemo(
    () => guides.filter((g) => g.verificationStatus === 'disetujui'),
    [guides],
  );

  const initialDraft = useMemo(() => {
    const saved = readDraft();
    const hasQueryOverride = Boolean(queryDest || queryGuideId || queryDate);

    const fallbackDest = publishedDestinations[0]?.id ?? 'dest-1';
    let resolvedDest = queryDest || (!hasQueryOverride ? saved?.destinationId : '') || fallbackDest;

    const guideFromQuery = queryGuideId
      ? approvedGuides.find((g) => g.id === queryGuideId)
      : undefined;
    if (guideFromQuery && !queryDest && guideFromQuery.destinationIds[0]) {
      resolvedDest = guideFromQuery.destinationIds[0];
    }

    const validParking: ParkingOption =
      queryParking === 'tanpa_parkir' || queryParking === 'motor' || queryParking === 'mobil'
        ? queryParking
        : !hasQueryOverride && saved?.parkingOption
          ? saved.parkingOption
          : 'motor';

    return {
      step: (!hasQueryOverride && saved?.step ? saved.step : 1) as 1 | 2 | 3 | 4,
      destinationId: resolvedDest,
      visitDate: queryDate || (!hasQueryOverride ? saved?.visitDate : '') || buildDefaultVisitDate(),
      visitorCount:
        queryCount > 0
          ? queryCount
          : !hasQueryOverride && saved?.visitorCount
            ? saved.visitorCount
            : 2,
      parkingOption: validParking,
      includeGuide: Boolean(guideFromQuery) || (!hasQueryOverride ? Boolean(saved?.includeGuide) : false),
      guideId: queryGuideId || (!hasQueryOverride ? saved?.guideId ?? '' : ''),
      visitorName: saved?.visitorName || currentUser?.name || '',
      visitorPhone: saved?.visitorPhone || currentUser?.phone || '',
      notes: saved?.notes || '',
      agreedTerms: saved?.agreedTerms ?? false,
      paymentMethod: (saved?.paymentMethod ?? 'qris') as PaymentMethod,
    };
  }, [approvedGuides, currentUser?.name, currentUser?.phone, publishedDestinations, queryCount, queryDate, queryDest, queryGuideId, queryParking]);

  const [step, setStep] = useState<1 | 2 | 3 | 4>(initialDraft.step);
  const [destinationId, setDestinationId] = useState(initialDraft.destinationId);
  const [visitDate, setVisitDate] = useState(initialDraft.visitDate);
  const [visitorCount, setVisitorCount] = useState(initialDraft.visitorCount);
  const [parkingOption, setParkingOption] = useState<ParkingOption>(initialDraft.parkingOption);
  const [includeGuide, setIncludeGuide] = useState(initialDraft.includeGuide);
  const [guideId, setGuideId] = useState(initialDraft.guideId);

  const [visitorName, setVisitorName] = useState(initialDraft.visitorName);
  const [visitorPhone, setVisitorPhone] = useState(initialDraft.visitorPhone);
  const [notes, setNotes] = useState(initialDraft.notes);
  const [agreedTerms, setAgreedTerms] = useState(initialDraft.agreedTerms);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(initialDraft.paymentMethod);

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [exitModalOpen, setExitModalOpen] = useState(false);

  // Persist draft in sessionStorage automatically
  useEffect(() => {
    writeDraft({
      step,
      destinationId,
      visitDate,
      visitorCount,
      parkingOption,
      includeGuide,
      guideId,
      visitorName,
      visitorPhone,
      notes,
      agreedTerms,
      paymentMethod,
    });
  }, [
    agreedTerms,
    destinationId,
    guideId,
    includeGuide,
    notes,
    parkingOption,
    paymentMethod,
    step,
    visitDate,
    visitorCount,
    visitorName,
    visitorPhone,
  ]);

  const selectedDestination = useMemo(
    () => publishedDestinations.find((d) => d.id === destinationId) ?? publishedDestinations[0],
    [destinationId, publishedDestinations],
  );

  const matchingGuides = useMemo(() => {
    return selectRecommendedGuides(approvedGuides, {
      destinationId: selectedDestination?.id,
      visitDate,
      visitorCount,
      prefs: currentUser?.preferences,
      isPremiumUser: canAccessPriorityGuides,
    });
  }, [
    approvedGuides,
    canAccessPriorityGuides,
    currentUser?.preferences,
    selectedDestination?.id,
    visitDate,
    visitorCount,
  ]);

  const topRecommendedGuides = useMemo(
    () => matchingGuides.slice(0, 3),
    [matchingGuides],
  );

  const selectedGuide = useMemo(() => {
    if (!includeGuide) return null;
    return approvedGuides.find((g) => g.id === guideId) ?? matchingGuides[0] ?? null;
  }, [approvedGuides, guideId, includeGuide, matchingGuides]);

  useEffect(() => {
    if (includeGuide && !guideId && matchingGuides[0]) {
      const bestAvailable = matchingGuides.find((g) => g.isAvailableOnDate) ?? matchingGuides[0];
      if (bestAvailable) {
        setGuideId(bestAvailable.id);
      }
    }
  }, [guideId, includeGuide, matchingGuides]);

  const maxAllowedVisitors = useMemo(() => {
    const destCap = selectedDestination?.dailyQuota ?? 20;
    const guideCap = selectedGuide ? selectedGuide.maxGroupSize : 20;
    return Math.max(1, Math.min(20, destCap, guideCap));
  }, [selectedDestination?.dailyQuota, selectedGuide]);

  useEffect(() => {
    if (visitorCount > maxAllowedVisitors) {
      setVisitorCount(maxAllowedVisitors);
    }
  }, [maxAllowedVisitors, visitorCount]);

  const pricing = useMemo(() => {
    if (!selectedDestination) return null;
    return calculateBookingPricing({
      destination: selectedDestination,
      visitDate,
      visitorCount,
      parkingOption,
      guide: selectedGuide,
      paymentMethod,
    });
  }, [parkingOption, paymentMethod, selectedDestination, selectedGuide, visitDate, visitorCount]);

  const handleBackAction = () => {
    if (step > 1) {
      setFieldErrors({});
      setStep((prev) => (prev - 1) as 1 | 2 | 3 | 4);
      return;
    }
    setExitModalOpen(true);
  };

  const handleNextStep = () => {
    setFieldErrors({});
    if (step === 1) {
      if (!selectedDestination) return;
      if (!selectedDestination.isPartnerOpenOverride) {
        showToast({
          variant: 'warning',
          title: 'Destinasi sedang tutup',
          description: 'Pokdarwis menutup akses kunjungan sementara. Silakan pilih destinasi lain.',
        });
        return;
      }
      const parsed = bookingStep1Schema.safeParse({
        destinationId: selectedDestination.id,
        visitDate,
        visitorCount,
        parkingOption,
        includeGuide,
        guideId: includeGuide ? selectedGuide?.id : undefined,
      });
      if (!parsed.success) {
        const errs: Record<string, string> = {};
        for (const issue of parsed.error.issues) {
          const key = String(issue.path[0] ?? 'form');
          errs[key] = issue.message;
        }
        setFieldErrors(errs);
        return;
      }
      if (includeGuide && selectedGuide?.unavailableDates.includes(visitDate)) {
        setFieldErrors({
          visitDate: `${selectedGuide.name} tidak tersedia pada tanggal ini. Pilih tanggal lain.`,
        });
        return;
      }
      setStep(2);
      return;
    }

    if (step === 2) {
      const parsed = bookingStep2Schema.safeParse({
        visitorName,
        visitorPhone,
        notes,
        agreedTerms,
      });
      if (!parsed.success) {
        const errs: Record<string, string> = {};
        for (const issue of parsed.error.issues) {
          const key = String(issue.path[0] ?? 'form');
          errs[key] = issue.message;
        }
        setFieldErrors(errs);
        return;
      }
      setStep(3);
      return;
    }

    if (step === 3) {
      setStep(4);
    }
  };

  const handleSubmitOrder = async () => {
    if (!currentUser || !selectedDestination) return;
    setSubmitting(true);
    try {
      const created = await bookingsService.create({
        userId: currentUser.id,
        visitorName: visitorName.trim(),
        visitorPhone: visitorPhone.trim(),
        notes: notes.trim() || undefined,
        destinationId: selectedDestination.id,
        visitDate,
        visitorCount,
        parkingOption,
        guideId: includeGuide ? selectedGuide?.id : undefined,
        paymentMethod,
      });
      clearDraft();
      navigate(`/bayar/${created.id}`, { replace: true });
    } catch (err) {
      showToast({
        variant: 'danger',
        title: 'Gagal membuat pesanan',
        description: err instanceof Error ? err.message : 'Silakan periksa kembali data kunjungan.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (!selectedDestination || !pricing) {
    return null;
  }

  return (
    <div className="flex flex-1 flex-col overflow-hidden bg-canvas">
      <TopBar
        title="Pesan Tiket Digital"
        subtitle={`Langkah ${step} dari 4 · ${STEP_LABELS[step - 1]}`}
        leftSlot={
          <button
            type="button"
            aria-label="Kembali"
            onClick={handleBackAction}
            className="inline-flex h-10 w-10 items-center justify-center rounded-pill text-ink hover:bg-slate-100"
          >
            <ArrowLeft className="h-5 w-5" strokeWidth={1.5} />
          </button>
        }
      />

      {/* 4-Step Visual Progress Stepper */}
      <div className="shrink-0 border-b border-line bg-surface px-4 py-3">
        <div className="grid grid-cols-4 gap-1.5">
          {STEP_LABELS.map((label, idx) => {
            const num = (idx + 1) as 1 | 2 | 3 | 4;
            const isCompleted = step > num;
            const isActive = step === num;
            return (
              <div key={label} className="flex flex-col items-center gap-1 text-center">
                <div
                  className={cn(
                    'flex h-7 w-7 items-center justify-center rounded-full text-caption font-bold transition-colors',
                    isCompleted
                      ? 'bg-status-successBg text-status-successText'
                      : isActive
                        ? 'bg-ocean text-surface shadow-soft'
                        : 'bg-slate-100 text-muted',
                  )}
                >
                  {isCompleted ? <Check className="h-4 w-4" strokeWidth={2} /> : num}
                </div>
                <span
                  className={cn(
                    'text-[11px] font-semibold',
                    isActive ? 'text-ocean' : isCompleted ? 'text-ink' : 'text-muted',
                  )}
                >
                  {label}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto px-4 pt-4 pb-6 no-scrollbar">
        {/* STEP 1: PILIH */}
        {step === 1 && (
          <>
            <Card padding="md" className="space-y-3">
              <Select
                label="Destinasi Wisata"
                value={selectedDestination.id}
                onChange={(e) => {
                  setDestinationId(e.target.value);
                  setFieldErrors({});
                }}
                options={publishedDestinations.map((d) => ({
                  value: d.id,
                  label: `${d.name} (${d.regency})`,
                }))}
              />
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-button bg-canvas px-3 py-2 text-caption">
                <span className="text-muted">
                  HTM Hari Kerja{' '}
                  <strong className="text-ink">{formatRupiah(selectedDestination.htm.weekday)}</strong>
                  {' · '}Akhir Pekan{' '}
                  <strong className="text-ink">{formatRupiah(selectedDestination.htm.weekend)}</strong>
                </span>
                <Badge variant={selectedDestination.isPartnerOpenOverride ? 'success' : 'warning'}>
                  {selectedDestination.isPartnerOpenOverride ? 'Buka' : 'Tutup Sementara'}
                </Badge>
              </div>
            </Card>

            <div className="space-y-2">
              <label className="flex items-center gap-1.5 text-label font-semibold text-ink">
                <CalendarDays className="h-4 w-4 text-ocean" strokeWidth={1.5} />
                Tanggal Kunjungan
              </label>
              <BookingCalendar
                destination={selectedDestination}
                bookings={allBookings}
                selectedDate={visitDate}
                onSelectDate={(dateKey) => {
                  setVisitDate(dateKey);
                  setFieldErrors((prev) => ({ ...prev, visitDate: '' }));
                }}
                visitorCount={visitorCount}
                selectedGuide={selectedGuide}
              />
              {fieldErrors.visitDate && (
                <p className="text-caption font-medium text-status-dangerText">
                  {fieldErrors.visitDate}
                </p>
              )}
            </div>

            <Card padding="md" className="space-y-4">
              <Stepper
                label="Jumlah Pengunjung"
                value={visitorCount}
                min={1}
                max={maxAllowedVisitors}
                onChange={setVisitorCount}
              />
              {selectedGuide && (
                <p className="text-caption text-muted">
                  Maksimal {selectedGuide.maxGroupSize} orang sesuai kapasitas {selectedGuide.name}.
                </p>
              )}

              <div className="border-t border-line/70 pt-3">
                <p className="mb-2 text-label font-semibold text-ink">Opsi Parkir Resmi</p>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'tanpa_parkir', label: 'Tanpa Parkir', fee: 0 },
                      { id: 'motor', label: 'Motor', fee: selectedDestination.htm.parkingMotor },
                      { id: 'mobil', label: 'Mobil', fee: selectedDestination.htm.parkingCar },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setParkingOption(opt.id)}
                      className={cn(
                        'rounded-button border px-2.5 py-2.5 text-center transition-all',
                        parkingOption === opt.id
                          ? 'border-ocean bg-iceblue text-ocean'
                          : 'border-line bg-surface text-ink hover:bg-canvas',
                      )}
                    >
                      <p className="text-caption font-bold">{opt.label}</p>
                      <p className="mt-0.5 text-[11px] tabular-nums text-muted">
                        {formatRupiah(opt.fee)}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            </Card>

            <Card padding="md" className="space-y-3">
              <Toggle
                label="Tambah Pemandu Lokal"
                description="Didampingi warga desa terverifikasi selama perjalanan"
                checked={includeGuide}
                onChange={(next) => {
                  setIncludeGuide(next);
                  if (next) {
                    const bestAvailable =
                      matchingGuides.find((g) => g.isAvailableOnDate) ?? matchingGuides[0];
                    if (bestAvailable) {
                      setGuideId(bestAvailable.id);
                    }
                  }
                }}
              />

              {includeGuide && (
                <div className="space-y-3 border-t border-line/70 pt-3">
                  {/* Rekomendasi Pemandu Otomatis saat Pemandu dipilih */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-caption font-bold uppercase tracking-wide text-ocean">
                        <Sparkles className="h-3.5 w-3.5" strokeWidth={1.75} />
                        Rekomendasi Pemandu Untukmu
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          navigate(`/pemandu?dest=${encodeURIComponent(selectedDestination.id)}`)
                        }
                        className="text-caption font-semibold text-ocean hover:underline"
                      >
                        Lihat Direktori
                      </button>
                    </div>

                    <div className="space-y-2">
                      {topRecommendedGuides.map((rec, idx) => {
                        const isPicked = selectedGuide?.id === rec.id;
                        return (
                          <div
                            key={rec.id}
                            className={cn(
                              'rounded-button border p-3 transition-colors',
                              isPicked
                                ? 'border-ocean bg-iceblue/60 shadow-soft'
                                : 'border-line bg-canvas hover:bg-surface',
                            )}
                          >
                            <div className="flex items-start gap-2.5">
                              <ProgressiveImage
                                src={rec.avatarUrl}
                                alt={rec.name}
                                containerClassName="h-12 w-12 shrink-0 rounded-card"
                              />
                              <div className="min-w-0 flex-1 space-y-1">
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0">
                                    <p className="truncate text-label font-bold text-ink">
                                      {rec.name}
                                    </p>
                                    <p className="text-[11px] font-medium text-ocean">
                                      {idx === 0 ? '★ Pilihan Terbaik · ' : ''}
                                      {rec.matchReason}
                                    </p>
                                  </div>
                                  <Badge variant={rec.isAvailableOnDate ? 'success' : 'warning'}>
                                    {rec.isAvailableOnDate ? 'Tersedia' : 'Jadwal Penuh'}
                                  </Badge>
                                </div>

                                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-caption text-muted">
                                  <span className="inline-flex items-center gap-0.5 font-semibold text-ink">
                                    <Star
                                      className="h-3 w-3 fill-amber-400 text-amber-400"
                                      strokeWidth={1.5}
                                    />
                                    {rec.rating.toFixed(1).replace('.', ',')}
                                  </span>
                                  <span>Maks. {rec.maxGroupSize} org</span>
                                  <span>·</span>
                                  <span className="truncate">{rec.languages.slice(0, 2).join(', ')}</span>
                                </div>

                                <div className="flex items-center justify-between gap-2 pt-1">
                                  <span className="text-caption font-bold tabular-nums text-ink">
                                    {formatRupiah(rec.pricePerDay)}
                                    <span className="font-normal text-muted"> / trip</span>
                                  </span>
                                  <div className="flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        navigate(
                                          `/pemandu/${rec.id}?dest=${encodeURIComponent(selectedDestination.id)}`,
                                        )
                                      }
                                      className="rounded-button px-2 py-1 text-caption font-semibold text-ocean hover:bg-surface"
                                    >
                                      Profil
                                    </button>
                                    <Button
                                      type="button"
                                      size="sm"
                                      variant={isPicked ? 'primary' : 'outline'}
                                      onClick={() => setGuideId(rec.id)}
                                    >
                                      {isPicked ? 'Dipilih' : 'Pilih'}
                                    </Button>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <Select
                    label="Atau pilih dari semua pemandu"
                    value={selectedGuide?.id ?? ''}
                    onChange={(e) => setGuideId(e.target.value)}
                    options={matchingGuides.map((g) => ({
                      value: g.id,
                      label: `${g.name} · ${formatRupiah(g.pricePerDay)} (Maks. ${g.maxGroupSize} org)`,
                    }))}
                  />
                  {selectedGuide && (
                    <div className="flex items-center gap-2 rounded-button bg-iceblue/50 px-3 py-2 text-caption text-ink">
                      <UserCheck className="h-4 w-4 shrink-0 text-ocean" strokeWidth={1.5} />
                      <span>
                        {selectedGuide.name} · Bahasa {selectedGuide.languages.join(', ')}
                      </span>
                    </div>
                  )}
                </div>
              )}
            </Card>
          </>
        )}

        {/* STEP 2: DATA PEMESAN */}
        {step === 2 && (
          <Card padding="md" className="space-y-4">
            <h2 className="text-subtitle font-bold text-ink">Data Pemesan</h2>

            <Input
              label="Nama Lengkap Pemesan"
              placeholder="Contoh: Raka Pratama"
              value={visitorName}
              onChange={(e) => setVisitorName(e.target.value)}
              error={fieldErrors.visitorName}
            />

            <Input
              label="Nomor WhatsApp Aktif"
              placeholder="Contoh: 081234567890"
              value={visitorPhone}
              onChange={(e) => setVisitorPhone(e.target.value)}
              hint="Digunakan untuk pengiriman cadangan kode E-Ticket"
              error={fieldErrors.visitorPhone}
            />

            <div>
              <label
                htmlFor="booking-notes"
                className="mb-1.5 block text-label font-semibold text-ink"
              >
                Catatan Kunjungan (Opsional)
              </label>
              <textarea
                id="booking-notes"
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Contoh: Membawa anak-anak, berangkat pagi pukul 07.00 WIB"
                className="w-full rounded-button border border-line bg-surface px-3.5 py-2.5 text-body text-ink placeholder:text-subtle focus:border-skyaccent focus:outline-none focus:ring-2 focus:ring-iceblue"
              />
              {fieldErrors.notes && (
                <p className="mt-1 text-caption font-medium text-status-dangerText">
                  {fieldErrors.notes}
                </p>
              )}
            </div>

            <label className="flex cursor-pointer items-start gap-2.5 rounded-button border border-line bg-canvas p-3">
              <input
                type="checkbox"
                checked={agreedTerms}
                onChange={(e) => setAgreedTerms(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-line text-ocean focus:ring-skyaccent"
              />
              <span className="text-caption leading-relaxed text-ink">
                Saya menyetujui tarif resmi Pokdarwis serta ketentuan pembatalan (refund 100% jika
                batal lebih dari 24 jam sebelum kunjungan; Rp0 jika 24 jam atau kurang).
              </span>
            </label>
            {fieldErrors.agreedTerms && (
              <p className="text-caption font-medium text-status-dangerText">
                {fieldErrors.agreedTerms}
              </p>
            )}
          </Card>
        )}

        {/* STEP 3: RINGKASAN */}
        {step === 3 && (
          <div className="space-y-3">
            <Card padding="md" className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-ocean">
                    Ringkasan Kunjungan
                  </p>
                  <h2 className="mt-0.5 text-subtitle font-bold text-ink">
                    {selectedDestination.name}
                  </h2>
                  <p className="text-caption text-muted">{selectedDestination.regency}</p>
                </div>
                <Badge
                  variant="success"
                  icon={<ShieldCheck className="h-3 w-3" strokeWidth={1.5} />}
                >
                  Tarif Resmi Pokdarwis
                </Badge>
              </div>

              <div className="grid grid-cols-2 gap-3 border-t border-line/70 pt-3 text-caption">
                <div>
                  <p className="text-muted">Tanggal</p>
                  <p className="font-semibold text-ink">
                    {formatDateId(visitDate, 'EEE, d MMM yyyy')}
                  </p>
                </div>
                <div>
                  <p className="text-muted">Pengunjung</p>
                  <p className="font-semibold text-ink">{visitorCount} orang</p>
                </div>
                <div>
                  <p className="text-muted">Pemesan</p>
                  <p className="font-semibold text-ink">{visitorName}</p>
                </div>
                <div>
                  <p className="text-muted">WhatsApp</p>
                  <p className="font-semibold text-ink">{visitorPhone}</p>
                </div>
              </div>

              {selectedGuide && (
                <div className="rounded-button bg-iceblue/60 px-3 py-2 text-caption text-ink">
                  Pemandu Lokal: <strong>{selectedGuide.name}</strong> ({selectedGuide.regency})
                </div>
              )}
            </Card>

            <Card padding="md" className="space-y-2.5">
              <h3 className="text-subtitle font-bold text-ink">Rincian Biaya Transparan</h3>
              <div className="space-y-2 text-label">
                <div className="flex justify-between">
                  <span className="text-muted">
                    Tiket Retribusi Desa {visitorCount} x {formatRupiah(pricing.unitTicketPrice)} (
                    {pricing.isWeekend ? 'Akhir Pekan' : 'Hari Kerja'})
                  </span>
                  <span className="font-semibold tabular-nums text-ink">
                    {formatRupiah(pricing.ticketSubtotal)}
                  </span>
                </div>

                {parkingOption !== 'tanpa_parkir' && (
                  <div className="flex justify-between">
                    <span className="text-muted">
                      Parkir {parkingOption === 'motor' ? 'Motor' : 'Mobil'} Resmi
                    </span>
                    <span className="font-semibold tabular-nums text-ink">
                      {formatRupiah(pricing.parkingFee)}
                    </span>
                  </div>
                )}

                {selectedGuide && (
                  <div className="flex justify-between">
                    <span className="text-muted">Pemandu Lokal ({selectedGuide.name})</span>
                    <span className="font-semibold tabular-nums text-ink">
                      {formatRupiah(pricing.guideFee)}
                    </span>
                  </div>
                )}

                <div className="flex justify-between">
                  <span className="text-muted">Biaya Layanan Platform</span>
                  <span className="font-semibold tabular-nums text-status-successText">
                    {pricing.serviceFee === 0
                      ? 'Rp0 (Gratis via QRIS)'
                      : formatRupiah(pricing.serviceFee)}
                  </span>
                </div>

                <div className="flex justify-between border-t border-line pt-2.5 text-subtitle font-bold text-ink">
                  <span>Total Bayar</span>
                  <span className="tabular-nums text-ocean">
                    {formatRupiah(pricing.totalAmount)}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 rounded-button bg-status-successBg px-3 py-2 text-caption font-semibold text-status-successText">
                <ShieldCheck className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                <span>Garansi tiket resmi WisataKita: langsung masuk kas Pokdarwis, bebas pungli.</span>
              </div>
            </Card>
          </div>
        )}

        {/* STEP 4: BAYAR */}
        {step === 4 && (
          <div className="space-y-3">
            <Card padding="md" className="space-y-3">
              <h2 className="text-subtitle font-bold text-ink">Pilih Metode Pembayaran</h2>

              <div className="space-y-2.5">
                {(
                  [
                    {
                      id: 'qris',
                      title: 'QRIS (Direkomendasikan · Bebas Biaya Admin)',
                      desc: 'Pindai dari semua e-wallet & mobile banking',
                      feeLabel: 'Rp0',
                      icon: <Smartphone className="h-5 w-5 text-ocean" strokeWidth={1.5} />,
                    },
                    {
                      id: 'ewallet',
                      title: 'E-Wallet (GoPay / OVO / DANA / ShopeePay)',
                      desc: 'Buka aplikasi dompet digital langsung',
                      feeLabel: '+Rp2.500',
                      icon: <Wallet className="h-5 w-5 text-ocean" strokeWidth={1.5} />,
                    },
                    {
                      id: 'va_bank',
                      title: 'Virtual Account Bank (BCA / BRI / Mandiri / BNI)',
                      desc: 'Transfer mudah via ATM atau m-banking',
                      feeLabel: '+Rp4.000',
                      icon: <CreditCard className="h-5 w-5 text-ocean" strokeWidth={1.5} />,
                    },
                  ] as const
                ).map((option) => {
                  const selected = paymentMethod === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => setPaymentMethod(option.id)}
                      className={cn(
                        'flex w-full items-start gap-3 rounded-card border p-3.5 text-left transition-all',
                        selected
                          ? 'border-ocean bg-iceblue/50 shadow-soft'
                          : 'border-line bg-surface hover:bg-canvas',
                      )}
                    >
                      <span
                        className={cn(
                          'mt-3 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border',
                          selected ? 'border-ocean bg-ocean' : 'border-slate-300 bg-surface',
                        )}
                      >
                        {selected && <span className="h-1.5 w-1.5 rounded-full bg-surface" />}
                      </span>
                      <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-button bg-iceblue">
                        {option.icon}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-label font-bold text-ink">{option.title}</p>
                          <Badge variant={option.id === 'qris' ? 'success' : 'neutral'}>
                            {option.feeLabel}
                          </Badge>
                        </div>
                        <p className="mt-0.5 text-caption text-muted">{option.desc}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </Card>

            <Card padding="md" className="space-y-2">
              <div className="flex justify-between text-caption text-muted">
                <span>Subtotal Retribusi{selectedGuide ? ' & Pemandu' : ''}</span>
                <span className="tabular-nums text-ink">
                  {formatRupiah(pricing.ticketSubtotal + pricing.parkingFee + pricing.guideFee)}
                </span>
              </div>
              <div className="flex justify-between text-caption text-muted">
                <span>Biaya Layanan</span>
                <span className="tabular-nums text-ink">
                  {pricing.serviceFee === 0 ? 'Rp0' : formatRupiah(pricing.serviceFee)}
                </span>
              </div>
              <div className="flex justify-between border-t border-line pt-2 text-subtitle font-bold text-ink">
                <span>Total Dibayar</span>
                <span className="tabular-nums text-ocean">
                  {formatRupiah(pricing.totalAmount)}
                </span>
              </div>
            </Card>
          </div>
        )}
      </div>

      {/* Bottom Sticky Navigation Footer */}
      <div className="shrink-0 border-t border-line bg-surface px-4 py-3 pb-safe">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-medium text-muted">Total Pembayaran</p>
            <p className="text-subtitle font-bold tabular-nums text-ink">
              {formatRupiah(pricing.totalAmount)}
            </p>
          </div>

          {step < 4 ? (
            <Button variant="primary" size="md" onClick={handleNextStep}>
              {step === 1
                ? 'Lanjut ke Data Pemesan'
                : step === 2
                  ? 'Lihat Ringkasan'
                  : 'Pilih Metode Bayar'}
            </Button>
          ) : (
            <Button
              variant="primary"
              size="md"
              loading={submitting}
              disabled={submitting}
              onClick={() => void handleSubmitOrder()}
            >
              Bayar & Terbitkan E-Ticket
            </Button>
          )}
        </div>
      </div>

      {/* Confirm Exit Draft Modal */}
      <Modal
        open={exitModalOpen}
        onClose={() => setExitModalOpen(false)}
        title="Keluar dari Pemesanan?"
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
              Lanjut Pesan
            </Button>
          </div>
        }
      >
        <p className="text-label leading-relaxed text-muted">
          Data tanggal, jumlah pengunjung, dan pilihan pemandu Anda otomatis tersimpan selama sesi
          berlangsung.
        </p>
      </Modal>
    </div>
  );
}
