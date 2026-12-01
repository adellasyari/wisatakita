import { ProgressiveImage } from '@/components/domain/ProgressiveImage';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Modal,
  Select,
  Toggle,
  TopBar,
} from '@/components/ui';
import { usePremium } from '@/hooks/usePremium';
import { useSafeBack } from '@/hooks/useSafeBack';
import { formatRupiah } from '@/lib/format';
import { compressImageFile } from '@/lib/imageCompressor';
import { editProfileSchema } from '@/lib/validators';
import { offline as offlineService, profile as profileService } from '@/services';
import { useAppStore } from '@/store/useAppStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useToastStore } from '@/store/useToastStore';
import type { UserPreferences } from '@/types';
import {
  ArrowLeft,
  Bookmark,
  Camera,
  ChevronDown,
  ChevronUp,
  Lock,
  MessageCircle,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  WifiOff,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState, type ChangeEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';

const SUGGESTED_LANGUAGES = ['Indonesia', 'Jawa', 'Madura', 'Osing', 'Inggris', 'Mandarin'];

export function EditProfilePage() {
  const safeBack = useSafeBack('/profil');
  const user = useAuthStore((s) => s.currentUser);
  const showToast = useToastStore((s) => s.showToast);

  const [name, setName] = useState(user?.name ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [city, setCity] = useState(user?.city ?? 'Kota Malang');
  const [avatarUrl, setAvatarUrl] = useState(
    user?.avatarUrl ??
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=300&q=80',
  );
  const [travelStyle, setTravelStyle] = useState<UserPreferences['travelStyle']>(
    user?.preferences?.travelStyle ?? 'petualang',
  );
  const [languages, setLanguages] = useState<string[]>(
    user?.guideLanguagePrefs ?? ['Indonesia', 'Jawa'],
  );
  const [customLang, setCustomLang] = useState('');
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [discardModalOpen, setDiscardModalOpen] = useState(false);

  const isDirty = useMemo(() => {
    if (!user) return false;
    return (
      name !== user.name ||
      phone !== user.phone ||
      city !== (user.city ?? 'Kota Malang') ||
      avatarUrl !== (user.avatarUrl ?? '') ||
      travelStyle !== (user.preferences?.travelStyle ?? 'petualang') ||
      JSON.stringify(languages) !== JSON.stringify(user.guideLanguagePrefs ?? ['Indonesia', 'Jawa'])
    );
  }, [avatarUrl, city, languages, name, phone, travelStyle, user]);

  const handleAvatarUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const squareAvatar = await compressImageFile(file, {
        squareCrop: true,
        maxWidth: 420,
        quality: 0.78,
      });
      setAvatarUrl(squareAvatar);
      showToast({ variant: 'success', title: 'Foto profil diperbarui' });
    } catch (err) {
      showToast({
        variant: 'danger',
        title: 'Gagal memuat foto',
        description: err instanceof Error ? err.message : 'Format foto tidak didukung.',
      });
    }
  };

  const handleAddLanguage = (lang: string) => {
    const clean = lang.trim();
    if (!clean) return;
    if (!languages.some((l) => l.toLowerCase() === clean.toLowerCase())) {
      setLanguages((prev) => [...prev, clean]);
    }
    setCustomLang('');
  };

  const handleSave = async () => {
    if (!user) return;
    setErrors({});
    const parsed = editProfileSchema.safeParse({ name, phone, city });
    if (!parsed.success) {
      const nextErr: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        nextErr[String(issue.path[0] ?? 'form')] = issue.message;
      }
      setErrors(nextErr);
      return;
    }

    setSaving(true);
    try {
      const nextPrefs: UserPreferences = {
        travelStyle,
        categories: user.preferences?.categories ?? ['air_terjun', 'pantai_rintisan'],
        needs: user.preferences?.needs ?? ['bebas_pungli'],
        favoriteTags: user.preferences?.favoriteTags,
        travelNeeds: user.preferences?.travelNeeds,
        completed: true,
      };
      await profileService.update(user.id, {
        name: name.trim(),
        phone: phone.trim(),
        city: city.trim(),
        avatarUrl,
        preferences: nextPrefs,
        guideLanguagePrefs: languages,
      });
      showToast({ variant: 'success', title: 'Perubahan profil disimpan' });
      safeBack();
    } catch (err) {
      showToast({
        variant: 'danger',
        title: 'Gagal menyimpan profil',
        description: err instanceof Error ? err.message : 'Coba beberapa saat lagi.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleBack = () => {
    if (isDirty) {
      setDiscardModalOpen(true);
    } else {
      safeBack();
    }
  };

  return (
    <div className="flex flex-1 flex-col overflow-hidden bg-canvas">
      <TopBar
        title="Edit Profil"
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
        rightSlot={
          <button
            type="button"
            onClick={() => void handleSave()}
            disabled={saving}
            className="px-2 py-1 text-label font-bold text-ocean hover:underline"
          >
            Simpan
          </button>
        }
      />

      <div className="flex-1 space-y-4 overflow-y-auto px-4 pt-4 pb-6 no-scrollbar">
        {/* Square-Cropped Avatar Uploader */}
        <div className="flex flex-col items-center">
          <div className="relative">
            <img
              src={avatarUrl}
              alt={name}
              className="h-24 w-24 rounded-full border-2 border-iceblue object-cover shadow-soft"
            />
            <label
              aria-label="Ganti foto profil"
              className="absolute right-0 bottom-0 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-surface bg-ocean text-white shadow-soft"
            >
              <Camera className="h-4 w-4" strokeWidth={1.5} />
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => void handleAvatarUpload(e)}
                className="sr-only"
              />
            </label>
          </div>
          <p className="mt-2 text-caption text-muted">Ketuk ikon kamera untuk mengganti foto</p>
        </div>

        <Card padding="md" className="space-y-4">
          <Input
            label="Nama Lengkap"
            value={name}
            onChange={(e) => setName(e.target.value)}
            error={errors.name}
          />

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-label font-semibold text-ink">Email</span>
              <Badge variant="success" icon={<ShieldCheck className="h-3 w-3" strokeWidth={1.5} />}>
                Terverifikasi
              </Badge>
            </div>
            <Input value={user?.email ?? ''} disabled />
          </div>

          <Input
            label="Nomor WhatsApp"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            error={errors.phone}
          />

          <Input
            label="Kota Domisili"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            error={errors.city}
          />

          <Select
            label="Gaya Perjalanan"
            value={travelStyle}
            onChange={(e) =>
              setTravelStyle(e.target.value as UserPreferences['travelStyle'])
            }
            options={[
              { value: 'petualang', label: 'Petualang / Backpacker' },
              { value: 'keluarga', label: 'Keluarga & Ramah Anak' },
              { value: 'fotografi', label: 'Fotografi Alam' },
              { value: 'santai', label: 'Penjelajah Santai' },
            ]}
          />

          {/* Guide Language Tags */}
          <div className="space-y-2 pt-1">
            <p className="text-label font-semibold text-ink">Preferensi Bahasa Pemandu</p>
            <div className="flex flex-wrap gap-1.5">
              {languages.map((lang) => (
                <span
                  key={lang}
                  className="inline-flex items-center gap-1 rounded-pill bg-iceblue px-3 py-1 text-caption font-semibold text-ocean"
                >
                  {lang}
                  <button
                    type="button"
                    aria-label={`Hapus bahasa ${lang}`}
                    onClick={() =>
                      setLanguages((prev) => prev.filter((item) => item !== lang))
                    }
                    className="rounded-full p-0.5 hover:bg-ocean/15"
                  >
                    <X className="h-3 w-3" strokeWidth={2} />
                  </button>
                </span>
              ))}
            </div>

            <div className="flex gap-2">
              <div className="flex-1">
                <Input
                  placeholder="Tambah bahasa lain (mis. Mandarin)"
                  value={customLang}
                  onChange={(e) => setCustomLang(e.target.value)}
                />
              </div>
              <Button
                variant="secondary"
                size="sm"
                leftIcon={<Plus className="h-4 w-4" strokeWidth={1.5} />}
                onClick={() => handleAddLanguage(customLang)}
                disabled={!customLang.trim()}
              >
                Tambah
              </Button>
            </div>

            <div className="flex flex-wrap gap-1.5 pt-1">
              {SUGGESTED_LANGUAGES.filter((l) => !languages.includes(l)).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => handleAddLanguage(lang)}
                  className="rounded-pill border border-line bg-surface px-2.5 py-1 text-[11px] font-medium text-muted hover:text-ocean"
                >
                  + {lang}
                </button>
              ))}
            </div>
          </div>
        </Card>
      </div>

      {/* Sticky Footer */}
      <div className="shrink-0 border-t border-line bg-surface px-4 py-3 pb-safe">
        <Button variant="primary" fullWidth loading={saving} onClick={() => void handleSave()}>
          Simpan Perubahan
        </Button>
      </div>

      <Modal
        open={discardModalOpen}
        onClose={() => setDiscardModalOpen(false)}
        title="Buang Perubahan?"
        footer={
          <div className="flex gap-2">
            <Button variant="secondary" fullWidth onClick={() => setDiscardModalOpen(false)}>
              Lanjut Edit
            </Button>
            <Button
              variant="danger"
              fullWidth
              onClick={() => {
                setDiscardModalOpen(false);
                safeBack();
              }}
            >
              Buang & Keluar
            </Button>
          </div>
        }
      >
        <p className="text-label text-muted">
          Perubahan data profil Anda belum disimpan dan akan hilang jika keluar sekarang.
        </p>
      </Modal>
    </div>
  );
}

export function NotificationPrefsPage() {
  const navigate = useNavigate();
  const safeBack = useSafeBack('/profil');
  const user = useAuthStore((s) => s.currentUser);
  const showToast = useToastStore((s) => s.showToast);
  const { canReceiveWeatherAlerts } = usePremium();

  const prefs = user?.notificationPrefs ?? {
    booking: true,
    destinationStatus: true,
    weatherAndRoute: true,
    community: true,
    promo: false,
  };

  const togglePref = async (key: keyof typeof prefs, value: boolean) => {
    if (!user) return;
    if (key === 'weatherAndRoute' && value && !canReceiveWeatherAlerts) {
      showToast({
        variant: 'info',
        title: 'Khusus Anggota Premium',
        description: 'Aktifkan WisataKita Premium untuk peringatan cuaca real-time.',
      });
      navigate('/premium');
      return;
    }
    await profileService.update(user.id, {
      notificationPrefs: { ...prefs, [key]: value },
    });
    showToast({ variant: 'info', title: 'Preferensi notifikasi disimpan' });
  };

  return (
    <div className="flex flex-1 flex-col overflow-y-auto bg-canvas pb-8 no-scrollbar">
      <TopBar
        title="Preferensi Notifikasi"
        subtitle="Atur peringatan yang masuk ke pusat notifikasi"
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

      <div className="space-y-3 px-4 pt-3">
        <Card padding="md" className="space-y-4">
          <Toggle
            label="Update Status Buka/Tutup Destinasi Tersimpan"
            description="Info langsung bila Pokdarwis menutup atau membuka kembali lokasi favorit Anda"
            checked={prefs.destinationStatus}
            onChange={(val) => void togglePref('destinationStatus', val)}
          />

          <div className="border-t border-line/70 pt-3">
            <div className="mb-1 flex items-center gap-1.5">
              <Badge
                variant={canReceiveWeatherAlerts ? 'ice' : 'warning'}
                icon={!canReceiveWeatherAlerts ? <Lock className="h-3 w-3" strokeWidth={1.5} /> : undefined}
              >
                {canReceiveWeatherAlerts ? 'Premium Aktif' : 'Fitur Premium'}
              </Badge>
            </div>
            <Toggle
              label="Peringatan Cuaca & Kondisi Medan"
              description="Pemberitahuan dini gelombang tinggi, hujan lebat, dan jalur licin (Premium)"
              checked={canReceiveWeatherAlerts && (prefs.weatherAndRoute ?? true)}
              onChange={(val) => void togglePref('weatherAndRoute', val)}
            />
          </div>

          <div className="border-t border-line/70 pt-3">
            <Toggle
              label="Promo & Konten Trivia Mingguan"
              description="Cerita budaya baru desa wisata dan paket pilihan akhir pekan"
              checked={prefs.promo}
              onChange={(val) => void togglePref('promo', val)}
            />
          </div>
        </Card>
      </div>
    </div>
  );
}

export function OfflineSavedPage() {
  const navigate = useNavigate();
  const safeBack = useSafeBack('/profil');
  const showToast = useToastStore((s) => s.showToast);
  const destinations = useAppStore((s) => s.destinations);
  const offlineIds = useAppStore((s) => s.offlineDestinationIds);

  const [packages, setPackages] = useState<
    Array<{ destinationId: string; hasMapTiles: boolean; estimatedSizeLabel: string }>
  >([]);
  const [refreshingId, setRefreshingId] = useState<string | null>(null);

  useEffect(() => {
    void offlineService.list().then(setPackages);
  }, [offlineIds]);

  const handleRefresh = async (destId: string, name: string) => {
    setRefreshingId(destId);
    try {
      await offlineService.refreshPackage(destId);
      const next = await offlineService.list();
      setPackages(next);
      showToast({
        variant: 'success',
        title: `Paket ${name} diperbarui`,
        description: 'HTM resmi dan data jalur terbaru berhasil disinkronkan.',
      });
    } finally {
      setRefreshingId(null);
    }
  };

  const handleRemove = async (destId: string) => {
    await offlineService.remove(destId);
    setPackages((prev) => prev.filter((p) => p.destinationId !== destId));
    showToast({ variant: 'info', title: 'Paket offline dihapus' });
  };

  return (
    <div className="flex flex-1 flex-col overflow-y-auto bg-canvas pb-8 no-scrollbar">
      <TopBar
        title="Peta & Info Offline"
        subtitle={`${packages.length} destinasi siap dibuka tanpa sinyal`}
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

      <div className="space-y-3 px-4 pt-3">
        {packages.length === 0 ? (
          <EmptyState
            icon={<WifiOff className="h-6 w-6" strokeWidth={1.5} />}
            title="Belum Ada Paket Offline"
            description="Simpan destinasi agar HTM resmi, rute, dan kontak Pokdarwis bisa dibuka tanpa internet."
            actionLabel="Jelajah Destinasi"
            onAction={() => navigate('/jelajah')}
          />
        ) : (
          packages.map((pkg) => {
            const dest = destinations.find((d) => d.id === pkg.destinationId);
            if (!dest) return null;
            return (
              <Card key={dest.id} padding="md" className="space-y-3">
                <div className="flex items-center gap-3">
                  <Link to={`/destinasi/${dest.id}`} className="shrink-0">
                    <ProgressiveImage
                      src={dest.images[0] ?? ''}
                      alt={dest.name}
                      containerClassName="h-16 w-16 rounded-button"
                    />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <Link to={`/destinasi/${dest.id}`}>
                      <p className="truncate text-subtitle font-bold text-ink">{dest.name}</p>
                    </Link>
                    <p className="text-caption text-muted">
                      HTM {formatRupiah(dest.htm.weekday)} · {dest.regency}
                    </p>
                    <div className="mt-1 flex items-center gap-2">
                      <Badge variant="ice">{pkg.estimatedSizeLabel}</Badge>
                      <span className="text-[11px] text-status-successText font-semibold">
                        Siap offline
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 border-t border-line/70 pt-2.5">
                  <Button
                    variant="secondary"
                    size="sm"
                    loading={refreshingId === dest.id}
                    leftIcon={<RefreshCw className="h-3.5 w-3.5" strokeWidth={1.5} />}
                    onClick={() => void handleRefresh(dest.id, dest.name)}
                  >
                    Perbarui
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    leftIcon={<Trash2 className="h-3.5 w-3.5 text-status-dangerText" strokeWidth={1.5} />}
                    onClick={() => void handleRemove(dest.id)}
                  >
                    Hapus
                  </Button>
                </div>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}

export function SavedDestinationsPage() {
  const navigate = useNavigate();
  const safeBack = useSafeBack('/profil');
  const user = useAuthStore((s) => s.currentUser);
  const destinations = useAppStore((s) => s.destinations);
  const savedByUserId = useAppStore((s) => s.savedByUserId);
  const toggleSavedDestination = useAppStore((s) => s.toggleSavedDestination);
  const showToast = useToastStore((s) => s.showToast);

  const userId = user?.id ?? 'usr-wisatawan-1';
  const savedDests = useMemo(() => {
    const savedIds = savedByUserId[userId] ?? [];
    return destinations.filter((d) => savedIds.includes(d.id));
  }, [destinations, savedByUserId, userId]);

  return (
    <div className="flex flex-1 flex-col overflow-y-auto bg-canvas pb-8 no-scrollbar">
      <TopBar
        title="Destinasi Tersimpan"
        subtitle={`${savedDests.length} hidden gem favorit Anda`}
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

      <div className="space-y-3 px-4 pt-3">
        {savedDests.length === 0 ? (
          <EmptyState
            icon={<Bookmark className="h-6 w-6" strokeWidth={1.5} />}
            title="Belum Ada Destinasi Tersimpan"
            description="Ketuk ikon simpan pada kartu wisata untuk menyimpannya sebagai rencana perjalanan Anda."
            actionLabel="Jelajahi Wisata"
            onAction={() => navigate('/jelajah')}
          />
        ) : (
          savedDests.map((dest) => (
            <Card key={dest.id} padding="sm" className="flex items-center gap-3">
              <Link to={`/destinasi/${dest.id}`} className="shrink-0">
                <ProgressiveImage
                  src={dest.images[0] ?? ''}
                  alt={dest.name}
                  containerClassName="h-16 w-16 rounded-button"
                />
              </Link>
              <div className="min-w-0 flex-1">
                <Link to={`/destinasi/${dest.id}`}>
                  <p className="truncate text-label font-bold text-ink">{dest.name}</p>
                </Link>
                <p className="text-caption text-muted">
                  {dest.regency} · HTM {formatRupiah(dest.htm.weekday)}
                </p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                aria-label={`Hapus ${dest.name}`}
                onClick={() => {
                  toggleSavedDestination(userId, dest.id);
                  showToast({ variant: 'info', title: 'Dihapus dari tersimpan' });
                }}
              >
                <Trash2 className="h-4 w-4 text-status-dangerText" strokeWidth={1.5} />
              </Button>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}

const FAQ_ITEMS = [
  {
    id: 'faq-pemesanan',
    topic: 'Pemesanan',
    q: 'Bagaimana cara memesan tiket dan pemandu lokal?',
    a: 'Pilih destinasi yang diinginkan lalu ketuk "Pesan Tiket Digital". Pilih tanggal sesuai kuota harian, tentukan jumlah orang, opsi parkir, dan pemandu lokal opsional.',
  },
  {
    id: 'faq-pembayaran',
    topic: 'Pembayaran',
    q: 'Apakah ada biaya admin tambahan saat membayar pakai QRIS?',
    a: 'Pembayaran melalui QRIS bebas biaya layanan (Rp0) bagi wisatawan. E-Wallet dikenai biaya admin Rp2.500 dan Virtual Account Rp4.000.',
  },
  {
    id: 'faq-refund',
    topic: 'Refund',
    q: 'Bagaimana aturan ubah jadwal dan pengembalian dana (refund)?',
    a: 'Anda berhak 1x ubah jadwal gratis selama kuota tersedia. Pembatalan lebih dari 24 jam sebelum kunjungan mendapat refund 100%, sedangkan 24 jam atau kurang tidak mendapat pengembalian dana (Rp0).',
  },
  {
    id: 'faq-pungli',
    topic: 'Pungli',
    q: 'Apa yang harus dilakukan jika diminta pungutan tambahan di luar HTM resmi?',
    a: 'Tunjukkan E-Ticket WisataKita Anda yang terverifikasi. Bila tetap terjadi pungutan tidak resmi, laporkan melalui menu Ulasan & Transparansi atau tombol Laporkan Pungli di E-Ticket.',
  },
  {
    id: 'faq-offline',
    topic: 'Offline',
    q: 'Apakah E-Ticket bisa dibuka saat berada di lokasi tanpa sinyal?',
    a: 'Ya. Tiket berstatus Lunas otomatis tersimpan di penyimpanan perangkat agar tetap bisa di-scan petugas loket Pokdarwis meskipun ponsel dalam mode pesawat.',
  },
  {
    id: 'faq-premium',
    topic: 'Premium',
    q: 'Apa manfaat berlangganan WisataKita Premium Rp25.000/bulan?',
    a: 'Anggota Premium mendapat peta rute offline detail beserta penanda blank spot, prioritas urutan pemandu lokal terverifikasi, peringatan cuaca real-time, serta artikel spot foto rahasia.',
  },
];

export function HelpTermsPage({ mode = 'help' }: { mode?: 'help' | 'terms' }) {
  const safeBack = useSafeBack('/profil');
  const [faqQuery, setFaqQuery] = useState('');
  const [openFaqId, setOpenFaqId] = useState<string | null>(FAQ_ITEMS[0]?.id ?? null);

  const filteredFaqs = useMemo(() => {
    const q = faqQuery.trim().toLowerCase();
    if (!q) return FAQ_ITEMS;
    return FAQ_ITEMS.filter(
      (item) =>
        item.q.toLowerCase().includes(q) ||
        item.a.toLowerCase().includes(q) ||
        item.topic.toLowerCase().includes(q),
    );
  }, [faqQuery]);

  return (
    <div className="flex flex-1 flex-col overflow-y-auto bg-canvas pb-8 no-scrollbar">
      <TopBar
        title={mode === 'help' ? 'Pusat Bantuan' : 'Syarat & Privasi'}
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
        {mode === 'help' ? (
          <>
            <Input
              placeholder="Cari topik (pemesanan, QRIS, refund, pungli, offline)..."
              value={faqQuery}
              onChange={(e) => setFaqQuery(e.target.value)}
              leftIcon={<Search className="h-4 w-4" strokeWidth={1.5} />}
            />

            <div className="space-y-2.5">
              {filteredFaqs.map((item) => {
                const open = openFaqId === item.id;
                return (
                  <Card key={item.id} padding="none" className="overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setOpenFaqId(open ? null : item.id)}
                      className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left"
                    >
                      <div>
                        <Badge variant="ice">{item.topic}</Badge>
                        <p className="mt-1 text-label font-bold text-ink">{item.q}</p>
                      </div>
                      {open ? (
                        <ChevronUp className="h-4 w-4 shrink-0 text-muted" strokeWidth={1.5} />
                      ) : (
                        <ChevronDown className="h-4 w-4 shrink-0 text-muted" strokeWidth={1.5} />
                      )}
                    </button>
                    {open && (
                      <p className="border-t border-line/70 bg-canvas px-4 py-3 text-caption leading-relaxed text-muted">
                        {item.a}
                      </p>
                    )}
                  </Card>
                );
              })}
            </div>

            <Card variant="editorial" padding="md" className="space-y-2.5">
              <p className="text-label font-bold text-ink">Butuh Bantuan Langsung?</p>
              <p className="text-caption text-muted">
                Tim pendamping wisata & verifikasi WisataKita siap membantu pukul 07.00–20.00 WIB.
              </p>
              <a
                href="https://wa.me/6281199887766?text=Halo%20Pendamping%20WisataKita%2C%20saya%20butuh%20bantuan"
                target="_blank"
                rel="noreferrer"
                className="inline-flex w-full items-center justify-center gap-2 rounded-button bg-ocean px-4 py-2.5 text-label font-semibold text-white"
              >
                <MessageCircle className="h-4 w-4" strokeWidth={1.5} />
                Hubungi WhatsApp Pendamping
              </a>
            </Card>
          </>
        ) : null}

        {/* Syarat & Ketentuan + Kebijakan Privasi + Tentang Aplikasi */}
        <Card padding="md" className="space-y-3 text-caption leading-relaxed text-muted">
          <h2 className="text-subtitle font-bold text-ink">Syarat & Ketentuan</h2>
          <p>
            Tarif retribusi wisata dan jasa pemandu yang tertera adalah tarif resmi yang disepakati
            bersama Pokdarwis desa mitra. Komisi platform untuk pendampingan digital dikelola secara
            internal dan pembayaran QRIS bebas biaya layanan tambahan bagi wisatawan.
          </p>

          <h2 className="pt-2 text-subtitle font-bold text-ink">Kebijakan Privasi</h2>
          <p>
            Data nomor WhatsApp dan nama pemesan hanya digunakan untuk penerbitan E-Ticket, koordinasi
            pemandu, serta perlindungan anonimitas saat pelaporan pungutan liar.
          </p>

          <div className="border-t border-line/70 pt-3">
            <h2 className="text-subtitle font-bold text-ink">Tentang Aplikasi</h2>
            <p className="mt-1">
              <strong>WisataKita Jawa Timur</strong> · Versi 1.0.0
            </p>
            <p>Dikembangkan oleh Tim 8 KWU-TI bersama Pokdarwis Lokal Jawa Timur.</p>
          </div>
        </Card>
      </div>
    </div>
  );
}
