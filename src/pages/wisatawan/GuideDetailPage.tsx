import { ProgressiveImage } from '@/components/domain/ProgressiveImage';
import {
  Badge,
  BottomSheet,
  Button,
  Card,
  ErrorState,
  Input,
  Modal,
  RatingStars,
  Skeleton,
  TopBar,
} from '@/components/ui';
import { useSafeBack } from '@/hooks/useSafeBack';
import { cn } from '@/lib/cn';
import { formatDateId, formatRupiah, formatTimeWib } from '@/lib/format';
import { guides as guidesService, type GuideAvailabilityDay } from '@/services';
import { useAppStore } from '@/store/useAppStore';
import type { Guide, Review } from '@/types';
import {
  ArrowLeft,
  Calendar,
  Globe,
  MapPin,
  MessageCircle,
  Send,
  ShieldCheck,
  Star,
  UserCheck,
  Users,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';

const QUICK_CHAT_QUESTIONS = [
  'Apakah rute ini aman untuk pemula?',
  'Jam berapa titik kumpul di pos awal?',
  'Apakah tersedia helm atau pelampung?',
];

export function GuideDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const destIdParam = searchParams.get('dest') ?? '';
  const navigate = useNavigate();
  const safeBack = useSafeBack(destIdParam ? `/pemandu?dest=${encodeURIComponent(destIdParam)}` : '/pemandu');

  const destinations = useAppStore((s) => s.destinations);
  const guideChats = useAppStore((s) => s.guideChats);
  const addGuideChatMessage = useAppStore((s) => s.addGuideChatMessage);

  const [guide, setGuide] = useState<Guide | null>(null);
  const [availability, setAvailability] = useState<GuideAvailabilityDay[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedDate, setSelectedDate] = useState<string>('');
  const [previewPhoto, setPreviewPhoto] = useState<string | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatDraft, setChatDraft] = useState('');

  const loadDetail = useCallback(async () => {
    if (!id) return;
    try {
      setError(null);
      setLoading(true);
      const [g, avail, revs] = await Promise.all([
        guidesService.getById(id),
        guidesService.getAvailability(id, 14),
        guidesService.getReviews(id),
      ]);
      setGuide(g);
      setAvailability(avail);
      setReviews(revs);
      const firstOpen = avail.find((d) => d.available);
      setSelectedDate((prev) => prev || firstOpen?.date || '');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat detail pemandu.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  const messages = useMemo(() => {
    if (!guide) return [];
    const existing = guideChats[guide.id] ?? [];
    if (existing.length > 0) return existing;
    return [
      {
        id: 'welcome-msg',
        sender: 'pemandu' as const,
        text: `Halo! Saya ${guide.name}. Silakan tanya kondisi jalur terbaru, perlengkapan, atau titik kumpul di ${guide.regency}.`,
        createdAt: new Date().toISOString(),
      },
    ];
  }, [guide, guideChats]);

  const guideDestinations = useMemo(() => {
    if (!guide) return [];
    return destinations.filter((d) => guide.destinationIds.includes(d.id));
  }, [destinations, guide]);

  const handleSendChat = (textToSend?: string) => {
    if (!guide) return;
    const clean = (textToSend ?? chatDraft).trim();
    if (!clean) return;

    const now = new Date().toISOString();
    addGuideChatMessage(guide.id, {
      id: `msg-u-${Date.now()}`,
      sender: 'wisatawan',
      text: clean,
      createdAt: now,
    });
    if (!textToSend) setChatDraft('');

    window.setTimeout(() => {
      addGuideChatMessage(guide.id, {
        id: `msg-g-${Date.now()}`,
        sender: 'pemandu',
        text: `Siap, terima kasih pesannya! Untuk tanggal ${selectedDate ? formatDateId(selectedDate, 'd MMM yyyy') : 'rencana kunjungan Anda'}, saya siap mendampingi dari titik loket resmi ${guideDestinations[0]?.name ?? guide.regency}.`,
        createdAt: new Date().toISOString(),
      });
    }, 550);
  };

  const handleBookNow = () => {
    if (!guide) return;
    const qs = new URLSearchParams({ guideId: guide.id });
    const targetDest = destIdParam || guide.destinationIds[0] || '';
    if (targetDest) qs.set('dest', targetDest);
    if (selectedDate) qs.set('date', selectedDate);
    navigate(`/pesan?${qs.toString()}`);
  };

  if (loading) {
    return (
      <div className="flex flex-1 flex-col bg-canvas">
        <TopBar
          title="Detail Pemandu"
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
        <div className="space-y-4 p-4">
          <Skeleton className="h-36 w-full" rounded="card" />
          <Skeleton className="h-24 w-full" rounded="card" />
          <Skeleton className="h-44 w-full" rounded="card" />
        </div>
      </div>
    );
  }

  if (error || !guide) {
    return (
      <div className="flex flex-1 flex-col bg-canvas">
        <TopBar
          title="Detail Pemandu"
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
        <div className="p-4">
          <ErrorState message={error ?? 'Pemandu tidak ditemukan.'} onRetry={() => void loadDetail()} />
        </div>
      </div>
    );
  }

  const galleryPhotos = guide.galleryUrls.slice(0, 3);

  return (
    <div className="flex flex-1 flex-col overflow-hidden bg-canvas">
      <TopBar
        title="Profil Pemandu"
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

      <div className="flex-1 space-y-4 overflow-y-auto px-4 pt-3 pb-6 no-scrollbar">
        {/* Hero Profile Card */}
        <Card padding="md" className="space-y-4">
          <div className="flex items-start gap-3.5">
            <ProgressiveImage
              src={guide.avatarUrl}
              alt={guide.name}
              containerClassName="h-20 w-20 shrink-0 rounded-full border-2 border-iceblue"
            />
            <div className="min-w-0 flex-1 space-y-1.5">
              <Badge
                variant="success"
                icon={<ShieldCheck className="h-3 w-3" strokeWidth={1.5} />}
              >
                Terverifikasi Pokdarwis
              </Badge>
              <h1 className="text-title font-bold text-ink">{guide.name}</h1>
              <div className="flex flex-wrap items-center gap-2 text-caption text-ink">
                <span className="inline-flex items-center gap-1 font-bold">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" strokeWidth={1.5} />
                  {guide.rating.toFixed(1).replace('.', ',')}
                </span>
                <span className="text-muted">• {guide.reviewCount} trip selesai</span>
                <span className="text-muted">
                  • Aktif sejak {guide.activeSince ?? '2021'} • {guide.regency}
                </span>
              </div>
            </div>
          </div>

          {/* 4 Identity Info Chips */}
          <div className="grid grid-cols-2 gap-2">
            <div className="flex items-center gap-2 rounded-button bg-canvas px-3 py-2 text-caption">
              <UserCheck className="h-4 w-4 shrink-0 text-ocean" strokeWidth={1.5} />
              <div>
                <p className="text-[10px] text-muted">Gender</p>
                <p className="font-semibold text-ink">
                  {guide.gender === 'L' ? 'Laki-laki' : 'Perempuan'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 rounded-button bg-canvas px-3 py-2 text-caption">
              <Users className="h-4 w-4 shrink-0 text-ocean" strokeWidth={1.5} />
              <div>
                <p className="text-[10px] text-muted">Kapasitas Maks.</p>
                <p className="font-semibold text-ink">{guide.maxGroupSize} orang / trip</p>
              </div>
            </div>
            <div className="flex items-center gap-2 rounded-button bg-canvas px-3 py-2 text-caption">
              <Globe className="h-4 w-4 shrink-0 text-ocean" strokeWidth={1.5} />
              <div className="min-w-0">
                <p className="text-[10px] text-muted">Bahasa</p>
                <p className="truncate font-semibold text-ink">{guide.languages.join(', ')}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 rounded-button bg-canvas px-3 py-2 text-caption">
              <MapPin className="h-4 w-4 shrink-0 text-ocean" strokeWidth={1.5} />
              <div className="min-w-0">
                <p className="text-[10px] text-muted">Spesialisasi</p>
                <p className="truncate font-semibold text-ink">
                  {guide.specialty ?? guide.regency}
                </p>
              </div>
            </div>
          </div>
        </Card>

        {/* Tentang Pemandu */}
        <Card padding="md" className="space-y-2">
          <h2 className="text-subtitle font-bold text-ink">Tentang Pemandu</h2>
          {guide.specialty && (
            <p className="text-caption font-semibold text-ocean">
              Fokus jalur: {guide.specialty}
            </p>
          )}
          <p className="line-clamp-3 text-label leading-relaxed text-muted">{guide.bio}</p>
          {guideDestinations.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {guideDestinations.map((dest) => (
                <Badge key={dest.id} variant="ice">
                  {dest.name}
                </Badge>
              ))}
            </div>
          )}
        </Card>

        {/* 14-day Availability Strip */}
        <Card padding="md" className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-1.5 text-subtitle font-bold text-ink">
              <Calendar className="h-4 w-4 text-ocean" strokeWidth={1.5} />
              Ketersediaan Tanggal
            </h2>
            <span className="text-caption text-muted">14 hari ke depan</span>
          </div>

          <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
            {availability.map((day) => {
              const isSelected = selectedDate === day.date;
              return (
                <button
                  key={day.date}
                  type="button"
                  disabled={!day.available}
                  onClick={() => setSelectedDate(day.date)}
                  className={cn(
                    'flex min-w-[64px] shrink-0 flex-col items-center rounded-button border px-2.5 py-2 text-center transition-all',
                    isSelected
                      ? 'border-ocean bg-ocean text-surface shadow-soft'
                      : day.available
                        ? 'border-line bg-surface text-ink hover:border-ocean/50'
                        : 'cursor-not-allowed border-line/60 bg-slate-100 text-slate-300',
                  )}
                >
                  <span className="text-[10px] font-medium uppercase">
                    {formatDateId(day.date, 'EEE')}
                  </span>
                  <span className="mt-0.5 text-subtitle font-bold tabular-nums">
                    {formatDateId(day.date, 'd')}
                  </span>
                  <span className="text-[10px]">{formatDateId(day.date, 'MMM')}</span>
                </button>
              );
            })}
          </div>

          {selectedDate && (
            <p className="text-caption font-medium text-ocean">
              Tanggal terpilih: {formatDateId(selectedDate, 'EEEE, d MMM yyyy')}
            </p>
          )}
        </Card>

        {/* Galeri Trip (3 photos) */}
        {galleryPhotos.length > 0 && (
          <Card padding="md" className="space-y-2.5">
            <h2 className="text-subtitle font-bold text-ink">Galeri Trip</h2>
            <div className="grid grid-cols-3 gap-2">
              {galleryPhotos.map((photo, index) => (
                <button
                  key={photo}
                  type="button"
                  onClick={() => setPreviewPhoto(photo)}
                  className="overflow-hidden rounded-button border border-line/70"
                  aria-label={`Perbesar foto trip ${index + 1}`}
                >
                  <ProgressiveImage
                    src={photo}
                    alt={`${guide.name} trip ${index + 1}`}
                    containerClassName="h-24 w-full rounded-button"
                    className="transition-transform hover:scale-105"
                  />
                </button>
              ))}
            </div>
          </Card>
        )}

        {/* Ulasan Pemandu */}
        <Card padding="md" className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-subtitle font-bold text-ink">Ulasan Pemandu</h2>
            <span className="text-caption font-semibold text-muted">{reviews.length} ulasan</span>
          </div>

          {reviews.length === 0 ? (
            <p className="rounded-button bg-canvas px-3 py-3 text-caption text-muted">
              Pemandu ini baru bergabung di WisataKita dan siap melayani trip pertama Anda.
            </p>
          ) : (
            <div className="space-y-2.5">
              {reviews.map((rev) => (
                <div key={rev.id} className="rounded-button border border-line/70 bg-canvas p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-label font-bold text-ink">{rev.userName}</span>
                    <RatingStars value={rev.overallRating} size="sm" />
                  </div>
                  <p className="mt-1.5 text-caption leading-relaxed text-ink">{rev.comment}</p>
                  <p className="mt-1.5 text-[11px] text-muted">
                    {formatDateId(rev.createdAt, 'd MMM yyyy')}
                  </p>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Bottom Sticky CTA */}
      <div className="shrink-0 border-t border-line bg-surface px-4 py-3 pb-safe">
        <div className="flex items-center justify-between gap-2.5">
          <div className="min-w-0">
            <p className="text-[11px] font-medium text-muted">Tarif Resmi</p>
            <p className="truncate text-subtitle font-bold tabular-nums text-ink">
              {formatRupiah(guide.pricePerDay)}{' '}
              <span className="text-caption font-normal text-muted">/ trip</span>
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<MessageCircle className="h-4 w-4" strokeWidth={1.5} />}
              onClick={() => setChatOpen(true)}
            >
              Chat
            </Button>
            <Button variant="primary" size="sm" onClick={handleBookNow}>
              Booking Pemandu
            </Button>
          </div>
        </div>
      </div>

      {/* Enlarged Photo Modal */}
      <Modal
        open={Boolean(previewPhoto)}
        onClose={() => setPreviewPhoto(null)}
        title={`Galeri Trip • ${guide.name}`}
      >
        {previewPhoto && (
          <img
            src={previewPhoto}
            alt="Dokumentasi trip pemandu"
            className="h-auto w-full rounded-button object-cover"
          />
        )}
      </Modal>

      {/* Local Persistent Chat BottomSheet */}
      <BottomSheet
        open={chatOpen}
        onClose={() => setChatOpen(false)}
        title={`Chat · ${guide.name}`}
      >
        <div className="space-y-3 pb-2">
          <div className="max-h-64 space-y-2 overflow-y-auto rounded-button bg-canvas p-3">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={cn(
                  'max-w-[85%] rounded-card px-3 py-2 text-caption',
                  msg.sender === 'wisatawan'
                    ? 'ml-auto bg-ocean text-surface'
                    : 'bg-surface text-ink shadow-soft',
                )}
              >
                <p className="leading-relaxed">{msg.text}</p>
                <p
                  className={cn(
                    'mt-1 text-[10px]',
                    msg.sender === 'wisatawan' ? 'text-iceblue/90' : 'text-muted',
                  )}
                >
                  {formatTimeWib(msg.createdAt)}
                  {msg.sender === 'wisatawan' ? ' · Terkirim' : ''}
                </p>
              </div>
            ))}
          </div>

          <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
            {QUICK_CHAT_QUESTIONS.map((qText) => (
              <button
                key={qText}
                type="button"
                onClick={() => handleSendChat(qText)}
                className="shrink-0 rounded-pill border border-line bg-surface px-3 py-1.5 text-[11px] font-medium text-ocean hover:bg-iceblue"
              >
                {qText}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendChat();
            }}
            className="flex items-center gap-2"
          >
            <div className="flex-1">
              <Input
                placeholder="Tulis pertanyaan ke pemandu..."
                value={chatDraft}
                onChange={(e) => setChatDraft(e.target.value)}
              />
            </div>
            <Button
              type="submit"
              size="sm"
              leftIcon={<Send className="h-4 w-4" strokeWidth={1.5} />}
              disabled={!chatDraft.trim()}
            >
              Kirim
            </Button>
          </form>
        </div>
      </BottomSheet>
    </div>
  );
}
