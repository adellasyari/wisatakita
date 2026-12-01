import { Badge, Button, IconButton, Logo } from '@/components/ui';
import { cn } from '@/lib/cn';
import { useAuthStore } from '@/store/useAuthStore';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  MapPin,
  Navigation,
  QrCode,
  ShieldCheck,
  Star,
  Users,
  WifiOff,
} from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

interface SlideData {
  id: number;
  title: string;
  description: string;
}

const SLIDES: SlideData[] = [
  {
    id: 0,
    title: 'Info HTM Pasti, Bebas Pungli',
    description:
      'Cek harga tiket resmi, biaya parkir, dan status buka atau tutup real-time yang diverifikasi langsung oleh Pokdarwis desa wisata.',
  },
  {
    id: 1,
    title: 'Peta Medan & Siap Mode Offline',
    description:
      'Kenali jalur aspal atau makadam dan titik lemah sinyal sebelum berangkat, lalu simpan paket destinasi agar tetap aman tanpa internet.',
  },
  {
    id: 2,
    title: 'Pilih Pemandu & Pesan Tiket Digital',
    description:
      'Saring pemandu warga berdasarkan gender, bahasa, dan kapasitas grup, lalu pesan tiket QR resmi tanpa antre di loket masuk.',
  },
];

export function OnboardingPage() {
  const navigate = useNavigate();
  const shouldReduceMotion = useReducedMotion();
  const setHasSeenOnboarding = useAuthStore((s) => s.setHasSeenOnboarding);
  const [activeSlide, setActiveSlide] = useState(0);
  const [direction, setDirection] = useState(1);

  const goToSlide = (nextIndex: number) => {
    setDirection(nextIndex >= activeSlide ? 1 : -1);
    setActiveSlide(nextIndex);
  };

  const finishOnboarding = (path: string) => {
    setHasSeenOnboarding(true);
    navigate(path, { replace: true });
  };

  const handleNext = () => {
    if (activeSlide < SLIDES.length - 1) {
      goToSlide(activeSlide + 1);
    } else {
      finishOnboarding('/daftar');
    }
  };

  const current = SLIDES[activeSlide] ?? SLIDES[0]!;

  const floatAnim = (delay: number, duration: number) =>
    shouldReduceMotion
      ? undefined
      : {
          y: [-5, 5, -5],
          transition: { duration, delay, repeat: Infinity, ease: 'easeInOut' as const },
        };

  return (
    <div className="flex flex-1 flex-col justify-between bg-canvas px-5 pt-safe pb-7">
      {/* Top Bar: back on slide 2-3 + mini logo left, muted "Lewati" right */}
      <header className="flex items-center justify-between pt-2">
        <div className="flex items-center gap-1.5">
          {activeSlide > 0 && (
            <IconButton
              label="Slide sebelumnya"
              variant="ghost"
              onClick={() => goToSlide(activeSlide - 1)}
            >
              <ChevronLeft className="h-5 w-5" strokeWidth={1.5} />
            </IconButton>
          )}
          <Logo variant="lockup" size="sm" />
        </div>
        <button
          type="button"
          onClick={() => finishOnboarding('/masuk')}
          className="min-h-[44px] rounded-button px-3 text-label font-semibold text-muted transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-skyaccent"
        >
          Lewati
        </button>
      </header>

      {/* Upper 52% visual stage (#E0F2FE radius 24) */}
      <div className="relative my-3 flex min-h-[320px] flex-[1.08] items-center justify-center overflow-hidden rounded-[24px] bg-iceblue p-4">
        <AnimatePresence mode="wait" custom={direction}>
          <motion.div
            key={activeSlide}
            custom={direction}
            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, x: direction * 36 }}
            animate={{ opacity: 1, x: 0 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, x: direction * -36 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.22}
            onDragEnd={(_, info) => {
              if (info.offset.x < -45 && activeSlide < SLIDES.length - 1) {
                goToSlide(activeSlide + 1);
              } else if (info.offset.x > 45 && activeSlide > 0) {
                goToSlide(activeSlide - 1);
              }
            }}
            className="w-full cursor-grab active:cursor-grabbing"
          >
            {activeSlide === 0 && (
              <div className="relative mx-auto w-full max-w-[300px] space-y-2.5">
                {/* Main Waterfall Photo Card (1x parallax layer) */}
                <div className="overflow-hidden rounded-card bg-surface shadow-card">
                  <div className="relative h-36 bg-slate-200">
                    <img
                      src="https://images.unsplash.com/photo-1432405972618-c60b0225b8f9?auto=format&fit=crop&w=700&q=80"
                      alt="Air Terjun Jawa Timur"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="p-3.5">
                    <p className="text-caption text-muted">Pronojiwo, Kab. Lumajang</p>
                    <h3 className="text-body font-bold text-ink">Air Terjun Kapas Biru</h3>
                  </div>
                </div>

                {/* 3 Floating Badges (1.25x parallax + staggered +-5px float) */}
                <motion.div
                  initial={shouldReduceMotion ? false : { x: direction * 20 }}
                  animate={{ x: 0 }}
                  transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
                  className="flex flex-wrap gap-2"
                >
                  <motion.div animate={floatAnim(0, 3.1)}>
                    <Badge
                      variant="success"
                      className="px-3 py-1.5 shadow-soft"
                      icon={<CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.75} />}
                    >
                      HTM Resmi Rp15.000
                    </Badge>
                  </motion.div>
                  <motion.div animate={floatAnim(0.35, 3.5)}>
                    <Badge variant="ice" className="bg-surface px-3 py-1.5 text-ink shadow-soft">
                      Buka · Update Pokdarwis
                    </Badge>
                  </motion.div>
                  <motion.div animate={floatAnim(0.7, 3.8)}>
                    <Badge
                      variant="success"
                      className="px-3 py-1.5 shadow-soft"
                      icon={<ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.75} />}
                    >
                      Bebas Pungli
                    </Badge>
                  </motion.div>
                </motion.div>
              </div>
            )}

            {activeSlide === 1 && (
              <div className="relative mx-auto w-full max-w-[300px] space-y-2.5">
                <div className="rounded-card bg-surface p-4 shadow-card">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-9 w-9 items-center justify-center rounded-button bg-iceblue text-ocean">
                      <Navigation className="h-4 w-4" strokeWidth={1.5} />
                    </span>
                    <div>
                      <p className="text-label font-bold text-ink">Rute Pantai Banyu Anjlok</p>
                      <p className="text-caption text-muted">1 jam 20 mnt · 38 km dari Malang</p>
                    </div>
                  </div>
                  <div className="mt-3.5 flex h-2.5 overflow-hidden rounded-pill bg-slate-100">
                    <div className="w-[74%] bg-ocean" />
                    <div className="w-[26%] bg-amber-400" />
                  </div>
                  <div className="mt-1.5 flex justify-between text-[11px] font-semibold">
                    <span className="text-ocean">Aspal Baik</span>
                    <span className="text-status-warningText">Makadam 5 km</span>
                  </div>
                </div>

                <motion.div
                  initial={shouldReduceMotion ? false : { x: direction * 20 }}
                  animate={{ x: 0 }}
                  transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
                  className="flex flex-wrap gap-2"
                >
                  <motion.div animate={floatAnim(0, 3.2)}>
                    <Badge variant="warning" className="px-3 py-1.5 shadow-soft">
                      Jalan Makadam · Disarankan Motor
                    </Badge>
                  </motion.div>
                  <motion.div animate={floatAnim(0.4, 3.6)}>
                    <Badge
                      variant="neutral"
                      className="bg-surface px-3 py-1.5 text-ink shadow-soft"
                      icon={
                        <MapPin className="h-3.5 w-3.5 text-status-warningText" strokeWidth={1.5} />
                      }
                    >
                      Sinyal Lemah di 5 km Terakhir
                    </Badge>
                  </motion.div>
                  <motion.div animate={floatAnim(0.8, 3.4)}>
                    <Badge
                      variant="ice"
                      className="bg-surface px-3 py-1.5 text-ocean shadow-soft"
                      icon={<WifiOff className="h-3.5 w-3.5" strokeWidth={1.5} />}
                    >
                      Mode Offline Siap
                    </Badge>
                  </motion.div>
                </motion.div>
              </div>
            )}

            {activeSlide === 2 && (
              <div className="relative mx-auto w-full max-w-[300px] space-y-3">
                <div className="rounded-card bg-surface p-4 shadow-card">
                  <div className="flex items-center gap-3">
                    <img
                      src="https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=200&q=80"
                      alt="Budi Santoso"
                      className="h-12 w-12 rounded-full object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-label font-bold text-ink">Budi Santoso</p>
                        <span className="inline-flex items-center gap-1 text-caption font-bold text-ink">
                          <Star
                            className="h-3.5 w-3.5 fill-amber-400 text-amber-400"
                            strokeWidth={1.5}
                          />
                          4,9
                        </span>
                      </div>
                      <p className="text-caption text-muted">Indonesia, Inggris · Maks. 6 Orang</p>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center gap-2 border-t border-line pt-2.5 text-caption font-medium text-ocean">
                    <Users className="h-4 w-4" strokeWidth={1.5} />
                    <span>Profil transparan & terverifikasi desa</span>
                  </div>
                </div>

                <motion.div
                  initial={shouldReduceMotion ? false : { x: direction * 20 }}
                  animate={{ x: 0 }}
                  transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
                >
                  <motion.div
                    animate={floatAnim(0.2, 3.3)}
                    className="flex items-center justify-between rounded-card bg-surface px-4 py-3 shadow-card"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-9 w-9 items-center justify-center rounded-button bg-iceblue text-ocean">
                        <QrCode className="h-5 w-5" strokeWidth={1.5} />
                      </span>
                      <div>
                        <p className="font-mono text-label font-bold text-ink">WK-842910</p>
                        <p className="text-caption text-muted">E-Ticket QR · Bebas Antre</p>
                      </div>
                    </div>
                    <Badge variant="success">Lunas</Badge>
                  </motion.div>
                </motion.div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Lower 48% Text + Indicator + Action Stack */}
      <div className="flex flex-[0.92] flex-col justify-between pt-2">
        <motion.div
          key={`copy-${activeSlide}`}
          initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="space-y-2"
        >
          <h1 className="text-title font-bold leading-snug text-ink">{current.title}</h1>
          <p className="text-label leading-relaxed text-muted">{current.description}</p>
        </motion.div>

        <div className="space-y-4 pt-3">
          {/* 3-dot morphing pill indicator (0.35s) */}
          <div className="flex items-center gap-2" role="tablist" aria-label="Slide onboarding">
            {SLIDES.map((slide, index) => {
              const isActive = index === activeSlide;
              return (
                <button
                  key={slide.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-label={`Slide ${index + 1}`}
                  onClick={() => goToSlide(index)}
                  style={{ transitionDuration: '350ms' }}
                  className={cn(
                    'h-2 rounded-pill transition-all ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-skyaccent',
                    isActive ? 'w-6 bg-ocean' : 'w-2 bg-[#CBD5E1] hover:bg-slate-400',
                  )}
                />
              );
            })}
          </div>

          <div className="space-y-1.5">
            <Button
              fullWidth
              size="lg"
              onClick={handleNext}
              rightIcon={<ArrowRight className="h-4 w-4" strokeWidth={1.5} />}
            >
              {activeSlide < SLIDES.length - 1 ? 'Lanjut' : 'Mulai Jelajah'}
            </Button>

            {activeSlide === SLIDES.length - 1 && (
              <button
                type="button"
                onClick={() => finishOnboarding('/masuk')}
                className="flex min-h-[44px] w-full items-center justify-center text-label font-semibold text-ocean hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-skyaccent"
              >
                Sudah punya akun? Masuk
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
