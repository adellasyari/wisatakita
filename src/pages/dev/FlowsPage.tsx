import { Badge, Button, Card, Chip, TopBar } from '@/components/ui';
import { useSafeBack } from '@/hooks/useSafeBack';
import { cn } from '@/lib/cn';
import { useAppStore, type PaymentDemoOutcome } from '@/store/useAppStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useToastStore } from '@/store/useToastStore';
import type { UserRole } from '@/types';
import {
  ChevronRight,
  Compass,
  Layers,
  Play,
  RotateCcw,
  ShieldCheck,
  Store,
  User,
} from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

type ScenarioRole = 'public' | UserRole;
type ScenarioFilter = 'semua' | 'auth' | 'wisatawan' | 'mitra' | 'admin';

interface FlowStepItem {
  path: string;
  title: string;
  desc: string;
  role: ScenarioRole;
}

interface PresentationScenario {
  id: Exclude<ScenarioFilter, 'semua'>;
  number: string;
  title: string;
  badge: string;
  badgeVariant: 'ice' | 'success' | 'warning' | 'neutral';
  summary: string;
  steps: FlowStepItem[];
}

const PRESENTATION_SCENARIOS: PresentationScenario[] = [
  {
    id: 'auth',
    number: 'Skenario 1',
    title: 'Alur Masuk, Daftar & Personalisasi',
    badge: 'Tamu / Awal',
    badgeVariant: 'neutral',
    summary:
      'Memperkenalkan nilai transparansi HTM, alur masuk multi-peran (Wisatawan/Mitra/Admin), OTP, dan kuis minat perjalanan.',
    steps: [
      {
        path: '/splash',
        title: 'Splash Screen Pembuka',
        desc: 'Animasi kompas-pin & transisi otomatis 2,2 detik',
        role: 'public',
      },
      {
        path: '/onboarding',
        title: 'Onboarding 3 Slide Interaktif',
        desc: 'Pengenalan info HTM pasti, peta offline, dan pilih pemandu',
        role: 'public',
      },
      {
        path: '/masuk',
        title: 'Masuk Akun (Wisatawan / Mitra)',
        desc: 'Form login validasi, isi demo cepat & akses Admin tersembunyi',
        role: 'public',
      },
      {
        path: '/daftar',
        title: 'Daftar Akun Baru',
        desc: 'Registrasi wisatawan atau pengajuan akun Mitra Pokdarwis',
        role: 'public',
      },
      {
        path: '/lupa-sandi',
        title: 'Lupa Kata Sandi (OTP)',
        desc: 'Verifikasi 6 digit OTP (kode demo 123456) & reset sandi',
        role: 'public',
      },
      {
        path: '/masuk/admin',
        title: 'Masuk Konsol Admin (Khusus)',
        desc: 'Pintu masuk khusus tim pengelola & moderasi WisataKita',
        role: 'public',
      },
      {
        path: '/personalisasi',
        title: 'Personalisasi Minat (2 Langkah)',
        desc: 'Menentukan rekomendasi destinasi & pemandu sesuai gaya wisata',
        role: 'wisatawan',
      },
    ],
  },
  {
    id: 'wisatawan',
    number: 'Skenario 2',
    title: 'Perjalanan Wisatawan End-to-End',
    badge: 'Wisatawan',
    badgeVariant: 'ice',
    summary:
      'Alur utama pengguna: cari hidden gems, cek peta blank spot, pilih rekomendasi pemandu otomatis, pesan tiket QR, hingga lapor pungli.',
    steps: [
      {
        path: '/beranda',
        title: 'Beranda Wisatawan',
        desc: 'Destinasi terverifikasi hari ini, rekomendasi personal & filter cepat',
        role: 'wisatawan',
      },
      {
        path: '/cari',
        title: 'Pencarian Penuh & Saran Cepat',
        desc: 'Riwayat pencarian & saran otomatis destinasi/pemandu',
        role: 'wisatawan',
      },
      {
        path: '/jelajah',
        title: 'Jelajah Katalog & Peta Cluster',
        desc: 'Filter kabupaten, medan jalan, HTM, bebas pungli & peta Leaflet',
        role: 'wisatawan',
      },
      {
        path: '/destinasi/dest-1',
        title: 'Detail Destinasi & Transparansi HTM',
        desc: 'Harga resmi Pokdarwis, akurasi HTM, rekomendasi pemandu & simpan offline',
        role: 'wisatawan',
      },
      {
        path: '/destinasi/dest-1/peta',
        title: 'Peta Rute Layar Penuh & Blank Spot',
        desc: 'Jalur aspal/makadam, titik sinyal lemah & navigasi simulasi offline',
        role: 'wisatawan',
      },
      {
        path: '/pemandu',
        title: 'Direktori & Rekomendasi Pemandu',
        desc: 'Strip rekomendasi otomatis + filter gender, bahasa & kapasitas',
        role: 'wisatawan',
      },
      {
        path: '/pemandu/guide-1',
        title: 'Profil Pemandu & Chat Langsung',
        desc: 'Jadwal ketersediaan 14 hari, galeri & tanya kondisi lokasi',
        role: 'wisatawan',
      },
      {
        path: '/pesan?dest=dest-1',
        title: 'Booking 4 Langkah + Rekomendasi Pemandu',
        desc: 'Kalender kuota, aktifkan pemandu untuk melihat rekomendasi otomatis, & rincian tarif',
        role: 'wisatawan',
      },
      {
        path: '/tiket',
        title: 'Tiket Saya & Riwayat Kunjungan',
        desc: 'Status menunggu bayar (timer 15 mnt), E-Ticket aktif & riwayat',
        role: 'wisatawan',
      },
      {
        path: '/tiket/WK-105',
        title: 'E-Ticket QR Offline, Reschedule & Batal',
        desc: 'Mode terang scan loket, ubah jadwal & kalkulasi refund otomatis',
        role: 'wisatawan',
      },
      {
        path: '/ulasan/baru/bkg-2',
        title: 'Tulis Ulasan & Lapor Pungli',
        desc: 'Verifikasi kesesuaian HTM, nominal pungli & upload bukti foto',
        role: 'wisatawan',
      },
      {
        path: '/destinasi/dest-1/ulasan',
        title: 'Daftar Ulasan & Balasan Pokdarwis',
        desc: 'Skor persentase sesuai HTM & evaluasi badge Bebas Pungli',
        role: 'wisatawan',
      },
      {
        path: '/komunitas',
        title: 'Komunitas Rute & Trivia Budaya',
        desc: 'Laporan jalan dari traveler & artikel lokal (dengan gating Premium)',
        role: 'wisatawan',
      },
      {
        path: '/premium',
        title: 'WisataKita Premium',
        desc: 'Paket Rp25.000/bln: peta offline detail, prioritas pemandu & cuaca',
        role: 'wisatawan',
      },
      {
        path: '/notifikasi',
        title: 'Pusat Notifikasi',
        desc: 'Notifikasi status lokasi, pembayaran, cuaca & tindak lanjut pungli',
        role: 'wisatawan',
      },
      {
        path: '/profil',
        title: 'Profil, Paket Offline & Laporan Saya',
        desc: 'Statistik kunjungan, paket offline tersimpan & progres laporan pungli',
        role: 'wisatawan',
      },
    ],
  },
  {
    id: 'mitra',
    number: 'Skenario 3',
    title: 'Portal Mitra Pokdarwis (Pengelola Desa)',
    badge: 'Mitra',
    badgeVariant: 'success',
    summary:
      'Dirancang kontras tinggi dengan target sentuh 52px untuk penggunaan lapangan: update HTM real-time, cek tiket QR, & pantau retribusi.',
    steps: [
      {
        path: '/mitra',
        title: 'Beranda Mitra Pokdarwis',
        desc: 'Saklar Buka/Tutup lokasi & ubah HTM yang langsung sinkron ke wisatawan',
        role: 'mitra',
      },
      {
        path: '/mitra/scan',
        title: 'Cek Tiket Pengunjung (Scan QR)',
        desc: 'Pemindai kamera jsQR, contoh tiket valid/dipakai/kadaluarsa & input kode',
        role: 'mitra',
      },
      {
        path: '/mitra/pesanan',
        title: 'Daftar Pesanan & Kuota Harian',
        desc: 'Kelola kedatangan hari ini, konfirmasi masuk & atur kuota kunjungan',
        role: 'mitra',
      },
      {
        path: '/mitra/retribusi',
        title: 'Retribusi & Pencairan Hari Senin',
        desc: 'Grafik pendapatan mingguan, 100% HTM ke desa & ubah rekening OTP',
        role: 'mitra',
      },
      {
        path: '/mitra/akun',
        title: 'Akun Pokdarwis & Tindak Lanjut Pungli',
        desc: 'Balas ulasan, selesaikan laporan pungli & ubah ukuran huruf (Normal/Besar/Sangat Besar)',
        role: 'mitra',
      },
    ],
  },
  {
    id: 'admin',
    number: 'Skenario 4',
    title: 'Konsol Admin & Pengawasan Ekosistem',
    badge: 'Admin',
    badgeVariant: 'warning',
    summary:
      'Monitoring GMV & komisi 10%, persetujuan mitra/pemandu baru, serta moderasi laporan pungli yang memengaruhi badge lokasi.',
    steps: [
      {
        path: '/admin',
        title: 'Dashboard GMV & Komisi',
        desc: 'Ringkasan transaksi terverifikasi, pendapatan platform & grafik 12 bulan',
        role: 'admin',
      },
      {
        path: '/admin/destinasi',
        title: 'Kelola Destinasi Wisata',
        desc: 'Daftar destinasi tayang, jam operasional, dan status verifikasi Pokdarwis',
        role: 'admin',
      },
      {
        path: '/admin/verifikasi',
        title: 'Verifikasi Mitra, Pemandu & Dana Senin',
        desc: 'Setujui atau tolak pengajuan Pokdarwis serta proses pencairan kas desa',
        role: 'admin',
      },
      {
        path: '/admin/moderasi',
        title: 'Moderasi Laporan Pungli',
        desc: 'Tinjau laporan, teruskan ke Pokdarwis & pulihkan badge Bebas Pungli',
        role: 'admin',
      },
      {
        path: '/admin/pengaturan',
        title: 'Pengaturan Komisi & Pengguna',
        desc: 'Atur komisi pemandu, ambang laporan pungli & akses Premium pengguna',
        role: 'admin',
      },
    ],
  },
];

const PAYMENT_MODES: Array<{ value: PaymentDemoOutcome; label: string }> = [
  { value: 'auto', label: 'Auto (Otomatis)' },
  { value: 'sukses', label: 'Sukses' },
  { value: 'gagal', label: 'Gagal' },
  { value: 'kedaluwarsa', label: 'Kedaluwarsa' },
];

export function FlowsPage() {
  const navigate = useNavigate();
  const safeBack = useSafeBack('/beranda');
  const currentUser = useAuthStore((s) => s.currentUser);
  const loginDemo = useAuthStore((s) => s.loginDemo);
  const logout = useAuthStore((s) => s.logout);
  const resetSession = useAuthStore((s) => s.resetSession);
  const paymentDemoOutcome = useAppStore((s) => s.paymentDemoOutcome);
  const setPaymentDemoOutcome = useAppStore((s) => s.setPaymentDemoOutcome);
  const resetAllSeedData = useAppStore((s) => s.resetAllSeedData);
  const showToast = useToastStore((s) => s.showToast);

  const [scenarioFilter, setScenarioFilter] = useState<ScenarioFilter>('semua');

  const handleResetAndPlay = () => {
    resetSession();
    showToast({
      variant: 'info',
      title: 'Memulai Ulang Presentasi',
      description: 'Alur dimulai dari Splash -> Onboarding -> Masuk/Daftar.',
    });
    navigate('/splash', { replace: true });
  };

  const handleQuickSwitchRole = (role: UserRole, path: string, label: string) => {
    const user = loginDemo(role);
    showToast({
      variant: 'success',
      title: `Mode ${label} Aktif`,
      description: `Masuk sebagai ${user.name}`,
    });
    navigate(path);
  };

  const handleOpenFlowStep = (item: FlowStepItem) => {
    if (item.role === 'public') {
      if (currentUser) {
        logout();
      }
      if (item.path === '/splash') {
        resetSession();
      }
      navigate(item.path);
      return;
    }

    if (currentUser?.role !== item.role) {
      const switched = loginDemo(item.role);
      showToast({
        variant: 'info',
        title: `Otomatis masuk sebagai ${item.role}`,
        description: `Akun demo aktif: ${switched.name}`,
      });
    }
    navigate(item.path);
  };

  const visibleScenarios =
    scenarioFilter === 'semua'
      ? PRESENTATION_SCENARIOS
      : PRESENTATION_SCENARIOS.filter((s) => s.id === scenarioFilter);

  return (
    <div className="flex flex-1 flex-col overflow-hidden bg-canvas">
      <TopBar
        title="Peta Alur & Presentasi"
        subtitle="Panduan demo terstruktur per peran WisataKita"
        onBack={safeBack}
      />

      <div className="flex-1 space-y-4 overflow-y-auto px-4 pt-2 pb-10 no-scrollbar">
        {/* Session & Quick Presentation Controls */}
        <Card variant="editorial" padding="md" className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wide text-ocean">
                Sesi Presentasi Aktif
              </p>
              <p className="truncate text-label font-semibold text-ink">
                {currentUser
                  ? `${currentUser.name} (${currentUser.role})`
                  : 'Mode Tamu (Belum Masuk)'}
              </p>
            </div>
            <Badge variant={currentUser ? 'success' : 'neutral'}>
              {currentUser ? 'Aktif' : 'Tamu'}
            </Badge>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <Button
              size="sm"
              variant={currentUser?.role === 'wisatawan' ? 'primary' : 'secondary'}
              leftIcon={<User className="h-3.5 w-3.5" strokeWidth={1.75} />}
              onClick={() => handleQuickSwitchRole('wisatawan', '/beranda', 'Wisatawan')}
            >
              Wisatawan
            </Button>
            <Button
              size="sm"
              variant={currentUser?.role === 'mitra' ? 'primary' : 'secondary'}
              leftIcon={<Store className="h-3.5 w-3.5" strokeWidth={1.75} />}
              onClick={() => handleQuickSwitchRole('mitra', '/mitra', 'Mitra')}
            >
              Mitra
            </Button>
            <Button
              size="sm"
              variant={currentUser?.role === 'admin' ? 'primary' : 'secondary'}
              leftIcon={<ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.75} />}
              onClick={() => handleQuickSwitchRole('admin', '/admin', 'Admin')}
            >
              Admin
            </Button>
          </div>

          <div className="grid grid-cols-2 gap-2 border-t border-line/70 pt-2.5">
            <Button
              variant="outline"
              size="sm"
              leftIcon={<RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />}
              onClick={() => {
                resetAllSeedData();
                resetSession();
                showToast({
                  variant: 'info',
                  title: 'Data & sesi direset',
                  description: 'Semua seed data dan status login kembali seperti awal.',
                });
              }}
            >
              Reset Seed & Sesi
            </Button>
            <Button
              variant="primary"
              size="sm"
              leftIcon={<Play className="h-3.5 w-3.5" strokeWidth={1.5} />}
              onClick={handleResetAndPlay}
            >
              Putar dari Splash
            </Button>
          </div>
        </Card>

        {/* Payment Simulation Mode */}
        <Card padding="md" className="space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wide text-ocean">
                Mode Demo Pembayaran
              </p>
              <p className="text-caption text-muted">
                Atur hasil otomatis saat menguji halaman pembayaran tiket
              </p>
            </div>
            <Badge variant="ice" className="shrink-0 capitalize">
              {paymentDemoOutcome}
            </Badge>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {PAYMENT_MODES.map((mode) => (
              <Button
                key={mode.value}
                variant={paymentDemoOutcome === mode.value ? 'primary' : 'secondary'}
                size="sm"
                fullWidth
                onClick={() => {
                  setPaymentDemoOutcome(mode.value);
                  showToast({
                    variant: 'info',
                    title: `Hasil pembayaran disetel: ${mode.label}`,
                  });
                }}
              >
                {mode.label}
              </Button>
            ))}
          </div>
        </Card>

        {/* Scenario Filter Chips */}
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
          {(
            [
              { id: 'semua', label: 'Semua Skenario' },
              { id: 'auth', label: '1. Masuk & Daftar' },
              { id: 'wisatawan', label: '2. Wisatawan' },
              { id: 'mitra', label: '3. Mitra Pokdarwis' },
              { id: 'admin', label: '4. Admin' },
            ] as Array<{ id: ScenarioFilter; label: string }>
          ).map((tab) => (
            <Chip
              key={tab.id}
              selected={scenarioFilter === tab.id}
              onClick={() => setScenarioFilter(tab.id)}
            >
              {tab.label}
            </Chip>
          ))}
        </div>

        {/* Structured Scenarios */}
        <div className="space-y-4">
          {visibleScenarios.map((scenario) => (
            <section key={scenario.id} className="space-y-2">
              <div className="px-0.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wide text-ocean">
                    {scenario.number}
                  </span>
                  <Badge variant={scenario.badgeVariant}>{scenario.badge}</Badge>
                </div>
                <h2 className="mt-0.5 text-subtitle font-bold text-ink">{scenario.title}</h2>
                <p className="mt-0.5 text-caption leading-relaxed text-muted">
                  {scenario.summary}
                </p>
              </div>

              <Card padding="none" className="divide-y divide-line overflow-hidden">
                {scenario.steps.map((item, idx) => (
                  <button
                    key={item.path}
                    type="button"
                    onClick={() => handleOpenFlowStep(item)}
                    className="tap-feedback flex min-h-[58px] w-full items-center justify-between gap-3 px-3.5 py-3 text-left transition-colors hover:bg-canvas"
                  >
                    <span
                      className={cn(
                        'flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-caption font-bold',
                        currentUser?.role === item.role
                          ? 'bg-ocean text-white'
                          : 'bg-iceblue text-ocean',
                      )}
                    >
                      {idx + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-label font-bold text-ink">{item.title}</p>
                      <p className="mt-0.5 line-clamp-2 text-caption text-muted">{item.desc}</p>
                      <p className="mt-0.5 font-mono text-[11px] text-ocean">{item.path}</p>
                    </div>
                    <ChevronRight className="h-4 w-4 shrink-0 text-muted" strokeWidth={1.5} />
                  </button>
                ))}
              </Card>
            </section>
          ))}
        </div>

        {/* UI System Reference */}
        <Card padding="none" className="overflow-hidden">
          <button
            type="button"
            onClick={() => navigate('/dev/ui')}
            className="flex min-h-[56px] w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-canvas"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-button bg-iceblue text-ocean">
                <Layers className="h-4 w-4" strokeWidth={1.75} />
              </span>
              <div>
                <p className="text-label font-bold text-ink">Katalog Komponen UI</p>
                <p className="text-caption text-muted">
                  Lihat semua komponen, warna desain & state
                </p>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 shrink-0 text-muted" strokeWidth={1.5} />
          </button>
        </Card>

        <div className="flex items-center justify-center gap-1.5 pb-2 text-caption text-muted">
          <Compass className="h-3.5 w-3.5 text-ocean" strokeWidth={1.5} />
          <span>Klik langkah mana saja untuk membuka layar & menyesuaikan peran otomatis.</span>
        </div>
      </div>
    </div>
  );
}
