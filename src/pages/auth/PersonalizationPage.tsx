import { Badge, Button, Card, Chip, IconButton } from '@/components/ui';
import { cn } from '@/lib/cn';
import { authService } from '@/services';
import { useAuthStore } from '@/store/useAuthStore';
import { useToastStore } from '@/store/useToastStore';
import type { DestinationCategory, UserPreferences } from '@/types';
import { Check, ChevronLeft, Compass, Navigation, ShieldCheck, Users, WifiOff } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';

type TravelStyle = UserPreferences['travelStyle'];
type TravelNeedTag = NonNullable<UserPreferences['travelNeeds']>[number];

const TRAVEL_STYLE_CARDS: Array<{
  value: TravelStyle;
  label: string;
  desc: string;
  icon: ReactNode;
}> = [
  {
    value: 'petualang',
    label: 'Solo / Backpacker',
    desc: 'Fleksibel & eksploratif',
    icon: <Compass className="h-5 w-5" strokeWidth={1.5} />,
  },
  {
    value: 'keluarga',
    label: 'Keluarga',
    desc: 'Akses aman & nyaman',
    icon: <Users className="h-5 w-5" strokeWidth={1.5} />,
  },
  {
    value: 'santai',
    label: 'Bareng Teman',
    desc: 'Rombongan & seru',
    icon: <Users className="h-5 w-5" strokeWidth={1.5} />,
  },
];

const FAVORITE_CATEGORY_CHIPS: Array<{
  label: string;
  mappedCategory?: DestinationCategory;
}> = [
  { label: 'Air Terjun', mappedCategory: 'air_terjun' },
  { label: 'Pantai Rintisan', mappedCategory: 'pantai_rintisan' },
  { label: 'Desa Wisata', mappedCategory: 'desa_wisata' },
  { label: 'Bukit & Pegunungan', mappedCategory: 'pegunungan' },
  { label: 'Trivia Budaya & Sejarah' },
  { label: 'Wisata Ramah Anak' },
  { label: 'Spot Fotografi Alam' },
];

const TRAVEL_NEED_CHIPS: Array<{
  value: TravelNeedTag;
  label: string;
  icon: ReactNode;
}> = [
  {
    value: 'kondisi_jalan_sinyal',
    label: 'Info Kondisi Jalan & Sinyal',
    icon: <Navigation className="h-3.5 w-3.5" strokeWidth={1.5} />,
  },
  {
    value: 'peta_offline',
    label: 'Peta Mode Offline',
    icon: <WifiOff className="h-3.5 w-3.5" strokeWidth={1.5} />,
  },
  {
    value: 'butuh_pemandu',
    label: 'Butuh Pemandu Lokal',
    icon: <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.5} />,
  },
];

export function PersonalizationPage() {
  const navigate = useNavigate();
  const currentUser = useAuthStore((s) => s.currentUser);
  const showToast = useToastStore((s) => s.showToast);

  const [step, setStep] = useState<1 | 2>(1);
  const [travelStyle, setTravelStyle] = useState<TravelStyle>(
    currentUser?.preferences?.travelStyle ?? 'petualang',
  );
  const [favoriteTags, setFavoriteTags] = useState<string[]>(
    currentUser?.preferences?.favoriteTags ?? ['Air Terjun', 'Pantai Rintisan', 'Desa Wisata'],
  );
  const [travelNeeds, setTravelNeeds] = useState<TravelNeedTag[]>(
    currentUser?.preferences?.travelNeeds ?? ['kondisi_jalan_sinyal', 'peta_offline'],
  );
  const [saving, setSaving] = useState(false);

  const toggleFavoriteTag = (label: string) => {
    setFavoriteTags((prev) =>
      prev.includes(label)
        ? prev.length > 1
          ? prev.filter((item) => item !== label)
          : prev
        : [...prev, label],
    );
  };

  const toggleTravelNeed = (need: TravelNeedTag) => {
    setTravelNeeds((prev) =>
      prev.includes(need) ? prev.filter((item) => item !== need) : [...prev, need],
    );
  };

  const deriveCategories = (): DestinationCategory[] => {
    const mapped = FAVORITE_CATEGORY_CHIPS.filter(
      (chip) => chip.mappedCategory && favoriteTags.includes(chip.label),
    ).map((chip) => chip.mappedCategory!);
    return mapped.length > 0 ? mapped : ['air_terjun', 'pantai_rintisan'];
  };

  const deriveLegacyNeeds = (): UserPreferences['needs'] => {
    const list: UserPreferences['needs'] = ['bebas_pungli'];
    if (travelStyle === 'keluarga' || favoriteTags.includes('Wisata Ramah Anak')) {
      list.push('ramah_anak', 'akses_mobil');
    }
    if (travelNeeds.includes('kondisi_jalan_sinyal')) {
      list.push('sinyal_stabil');
    }
    return Array.from(new Set(list));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await authService.savePreferences({
        travelStyle,
        categories: deriveCategories(),
        favoriteTags,
        needs: deriveLegacyNeeds(),
        travelNeeds,
        completed: true,
      });
      showToast({
        variant: 'success',
        title: 'Preferensi Disimpan',
        description: 'Rekomendasi Beranda kini disesuaikan dengan minat liburanmu.',
      });
      navigate('/beranda', { replace: true });
    } finally {
      setSaving(false);
    }
  };

  const activeStyleLabel =
    TRAVEL_STYLE_CARDS.find((c) => c.value === travelStyle)?.label ?? 'Solo / Backpacker';

  return (
    <div className="flex flex-1 flex-col overflow-hidden bg-canvas">
      {/* Slim #38BDF8 progress header */}
      <header className="px-4 pt-safe">
        <div className="flex min-h-[52px] items-center justify-between gap-3">
          <IconButton
            label="Kembali"
            variant="ghost"
            onClick={() => (step === 2 ? setStep(1) : navigate('/beranda'))}
          >
            <ChevronLeft className="h-5 w-5" strokeWidth={1.5} />
          </IconButton>

          <div className="flex-1">
            <div className="h-1.5 w-full overflow-hidden rounded-pill bg-iceblue">
              <div
                className={cn(
                  'h-full rounded-pill bg-skyaccent transition-all duration-300',
                  step === 1 ? 'w-1/2' : 'w-full',
                )}
              />
            </div>
            <p className="mt-1 text-center text-[11px] font-semibold text-muted">
              Langkah {step} dari 2
            </p>
          </div>

          <button
            type="button"
            onClick={() => navigate('/beranda', { replace: true })}
            className="min-h-[44px] px-2 text-label font-semibold text-muted hover:text-ink"
          >
            Lewati
          </button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-5 pt-3 pb-24 no-scrollbar">
        {step === 1 ? (
          <div className="space-y-6">
            <div>
              <h1 className="text-title font-bold text-ink">
                Biasanya Kamu Berwisata dengan Siapa?
              </h1>
              <p className="mt-1 text-label text-muted">
                Membantu kami menyarankan akses jalan dan destinasi Jawa Timur yang paling pas.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              {TRAVEL_STYLE_CARDS.map((card) => {
                const selected = travelStyle === card.value;
                return (
                  <button
                    key={card.value}
                    type="button"
                    onClick={() => setTravelStyle(card.value)}
                    className={cn(
                      'tap-feedback flex flex-col items-center rounded-card border p-3 text-center transition-all',
                      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-skyaccent',
                      selected
                        ? 'border-ocean bg-iceblue/70 text-ocean shadow-soft'
                        : 'border-line bg-surface text-ink hover:border-slate-300',
                    )}
                  >
                    <span
                      className={cn(
                        'mb-2 flex h-10 w-10 items-center justify-center rounded-button',
                        selected ? 'bg-ocean text-white' : 'bg-canvas text-ocean',
                      )}
                    >
                      {card.icon}
                    </span>
                    <span className="text-caption font-bold leading-tight text-ink">
                      {card.label}
                    </span>
                    <span className="mt-0.5 text-[11px] leading-tight text-muted">{card.desc}</span>
                  </button>
                );
              })}
            </div>

            <section className="space-y-3">
              <h2 className="text-subtitle font-bold text-ink">Kategori Hidden Gems Favorit</h2>
              <div className="flex flex-wrap gap-2">
                {FAVORITE_CATEGORY_CHIPS.map((chip) => {
                  const selected = favoriteTags.includes(chip.label);
                  return (
                    <Chip
                      key={chip.label}
                      selected={selected}
                      icon={
                        selected ? <Check className="h-3.5 w-3.5" strokeWidth={2} /> : undefined
                      }
                      onClick={() => toggleFavoriteTag(chip.label)}
                    >
                      {chip.label}
                    </Chip>
                  );
                })}
              </div>
            </section>
          </div>
        ) : (
          <div className="space-y-6">
            <div>
              <h1 className="text-title font-bold text-ink">Kebutuhan Penting Saat Perjalanan</h1>
              <p className="mt-1 text-label text-muted">
                Aktifkan prioritas informasi yang ingin ditonjolkan sebelum berangkat.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {TRAVEL_NEED_CHIPS.map((need) => {
                const selected = travelNeeds.includes(need.value);
                return (
                  <Chip
                    key={need.value}
                    selected={selected}
                    icon={need.icon}
                    onClick={() => toggleTravelNeed(need.value)}
                  >
                    {need.label}
                  </Chip>
                );
              })}
            </div>

            {/* Selection Summary */}
            <Card variant="editorial" padding="md" className="space-y-3">
              <p className="text-[11px] font-bold uppercase tracking-wide text-ocean">
                Ringkasan Pilihanmu
              </p>
              <div className="space-y-2 text-label">
                <div>
                  <span className="text-caption text-muted">Gaya Perjalanan:</span>
                  <p className="font-bold text-ink">{activeStyleLabel}</p>
                </div>
                <div>
                  <span className="text-caption text-muted">Kategori Favorit:</span>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {favoriteTags.map((tag) => (
                      <Badge key={tag} variant="ice">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                </div>
                <div>
                  <span className="text-caption text-muted">Kebutuhan Utama:</span>
                  <p className="font-medium text-ink">
                    {travelNeeds.length > 0
                      ? TRAVEL_NEED_CHIPS.filter((n) => travelNeeds.includes(n.value))
                          .map((n) => n.label)
                          .join(' · ')
                      : 'Tidak ada pilihan khusus'}
                  </p>
                </div>
              </div>
            </Card>
          </div>
        )}
      </div>

      {/* Sticky bottom CTA */}
      <div className="border-t border-line bg-surface px-5 py-3.5 pb-safe">
        {step === 1 ? (
          <Button fullWidth size="lg" onClick={() => setStep(2)}>
            Lanjut ke Kebutuhan Rute
          </Button>
        ) : (
          <Button fullWidth size="lg" loading={saving} onClick={() => void handleSave()}>
            Simpan & Jelajahi Jawa Timur
          </Button>
        )}
      </div>
    </div>
  );
}
