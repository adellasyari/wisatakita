import { Badge, Button, Card, Modal, TopBar } from '@/components/ui';
import { usePremium } from '@/hooks/usePremium';
import { useSafeBack } from '@/hooks/useSafeBack';
import { computeProfileStats } from '@/lib/trustUtils';
import { authService } from '@/services';
import { useAppStore } from '@/store/useAppStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useToastStore } from '@/store/useToastStore';
import {
  Bell,
  Bookmark,
  ChevronRight,
  Compass,
  Crown,
  HelpCircle,
  LogOut,
  MapPin,
  ShieldCheck,
  Sliders,
  Store,
  Ticket,
  WifiOff,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

function formatTravelStyleLabel(style?: string): string {
  switch (style) {
    case 'keluarga':
      return 'Wisata Keluarga';
    case 'fotografi':
      return 'Fotografi Alam';
    case 'santai':
      return 'Penjelajah Santai';
    default:
      return 'Petualang Lokal';
  }
}

export function ProfilePage() {
  const navigate = useNavigate();
  const safeBack = useSafeBack('/beranda');
  const user = useAuthStore((s) => s.currentUser);
  const showToast = useToastStore((s) => s.showToast);
  const { isPremium, subscription } = usePremium();

  const bookings = useAppStore((s) => s.bookings);
  const reviews = useAppStore((s) => s.reviews);
  const extortionReports = useAppStore((s) => s.extortionReports);
  const offlineIds = useAppStore((s) => s.offlineDestinationIds);
  const savedByUserId = useAppStore((s) => s.savedByUserId);

  const [logoutModalOpen, setLogoutModalOpen] = useState(false);

  const userId = user?.id ?? 'usr-wisatawan-1';
  const savedIds = useMemo(() => savedByUserId[userId] ?? [], [savedByUserId, userId]);

  const stats = useMemo(
    () => computeProfileStats(userId, bookings, savedIds, reviews, extortionReports),
    [bookings, extortionReports, reviews, savedIds, userId],
  );

  const prefSummary = useMemo(() => {
    const count = user?.preferences?.categories.length ?? 0;
    const style = formatTravelStyleLabel(user?.preferences?.travelStyle);
    return count > 0 ? `${style} · ${count} minat kategori` : style;
  }, [user?.preferences]);

  const handleConfirmLogout = async () => {
    setLogoutModalOpen(false);
    await authService.logout();
    navigate('/masuk', { replace: true });
  };

  const handleSwitchMitra = async () => {
    await authService.logout();
    showToast({
      variant: 'info',
      title: 'Masuk sebagai Mitra Pokdarwis',
      description: 'Pilih peran Mitra atau masuk menggunakan akun Pokdarwis desa Anda.',
    });
    navigate('/masuk?role=mitra');
  };

  return (
    <div className="min-h-full bg-canvas pb-8">
      <TopBar title="Profil Saya" largeTitle onBack={safeBack} />

      <div className="space-y-4 px-4 pt-3">
        {/* Header User Card */}
        <Card padding="md" className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3.5">
            <img
              src={
                user?.avatarUrl ??
                'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=300&q=80'
              }
              alt={user?.name ?? 'Foto profil'}
              className="h-16 w-16 shrink-0 rounded-full border border-line object-cover"
            />
            <div className="min-w-0">
              <h2 className="truncate text-subtitle font-bold text-ink">
                {user?.name ?? 'Wisatawan'}
              </h2>
              <p className="mt-0.5 flex items-center gap-1 text-caption text-muted">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-ocean" strokeWidth={1.5} />
                <span className="truncate">{user?.city ?? 'Kota Malang, Jawa Timur'}</span>
              </p>
              <div className="mt-1.5">
                <Badge variant="ice" icon={<Compass className="h-3 w-3" strokeWidth={1.5} />}>
                  {formatTravelStyleLabel(user?.preferences?.travelStyle)}
                </Badge>
              </div>
            </div>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate('/profil/edit')}
          >
            Edit Profil
          </Button>
        </Card>

        {/* Compact Ice Blue Premium Status Banner */}
        <div className="flex items-center justify-between gap-3 rounded-card border border-skyaccent/40 bg-iceblue px-4 py-3.5">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-button bg-ocean text-white">
              <Crown className="h-5 w-5" strokeWidth={1.5} />
            </span>
            <div className="min-w-0">
              <p className="truncate text-label font-bold text-ink">
                {isPremium
                  ? subscription.status === 'dibatalkan_berlaku_sampai'
                    ? 'Premium (Berlaku s/d Akhir Periode)'
                    : 'WisataKita Premium Aktif'
                  : 'Akun WisataKita Gratis'}
              </p>
              <p className="truncate text-caption text-muted">
                {isPremium
                  ? 'Peta offline detail & prioritas pemandu terbuka'
                  : 'Peta offline detail & prioritas pemandu Rp25rb/bln'}
              </p>
            </div>
          </div>
          <Button
            size="sm"
            variant={isPremium ? 'secondary' : 'primary'}
            onClick={() => navigate('/premium')}
          >
            {isPremium ? 'Kelola' : 'Upgrade'}
          </Button>
        </div>

        {/* 3 Real-Data Statistics */}
        <div className="grid grid-cols-3 gap-2.5">
          <Card padding="sm" className="text-center">
            <p className="text-title font-bold tabular-nums text-ink">{stats.completedTrips}</p>
            <p className="text-caption text-muted">Trip Selesai</p>
          </Card>
          <Card padding="sm" className="text-center">
            <p className="text-title font-bold tabular-nums text-ink">{stats.savedCount}</p>
            <p className="text-caption text-muted">Tersimpan</p>
          </Card>
          <Card padding="sm" className="text-center">
            <p className="text-title font-bold tabular-nums text-ink">
              {stats.reviewAndReportCount}
            </p>
            <p className="text-caption text-muted">Ulasan</p>
          </Card>
        </div>

        {/* Group 1: Personalisasi & Akses */}
        <div className="space-y-1.5">
          <p className="px-1 text-[11px] font-bold uppercase tracking-wider text-muted">
            Personalisasi & Akses
          </p>
          <Card padding="none" className="divide-y divide-line overflow-hidden">
            <Link
              to="/personalisasi"
              className="flex min-h-[54px] items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-canvas"
            >
              <div className="flex min-w-0 items-center gap-3">
                <Sliders className="h-4 w-4 shrink-0 text-ocean" strokeWidth={1.5} />
                <div className="min-w-0">
                  <p className="text-label font-semibold text-ink">Preferensi Wisata Saya</p>
                  <p className="truncate text-caption text-muted">{prefSummary}</p>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-muted" strokeWidth={1.5} />
            </Link>

            <Link
              to="/profil/offline"
              className="flex min-h-[52px] items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-canvas"
            >
              <div className="flex items-center gap-3">
                <WifiOff className="h-4 w-4 shrink-0 text-ocean" strokeWidth={1.5} />
                <span className="text-label font-semibold text-ink">
                  Peta & Info Offline Tersimpan
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="ice">{offlineIds.length}</Badge>
                <ChevronRight className="h-4 w-4 text-muted" strokeWidth={1.5} />
              </div>
            </Link>

            <Link
              to="/profil/notifikasi"
              className="flex min-h-[52px] items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-canvas"
            >
              <div className="flex items-center gap-3">
                <Bell className="h-4 w-4 shrink-0 text-ocean" strokeWidth={1.5} />
                <span className="text-label font-semibold text-ink">
                  Notifikasi Status Destinasi
                </span>
              </div>
              <ChevronRight className="h-4 w-4 text-muted" strokeWidth={1.5} />
            </Link>
          </Card>
        </div>

        {/* Group 2: Aktivitas & Transparansi */}
        <div className="space-y-1.5">
          <p className="px-1 text-[11px] font-bold uppercase tracking-wider text-muted">
            Aktivitas & Transparansi
          </p>
          <Card padding="none" className="divide-y divide-line overflow-hidden">
            <Link
              to="/tiket"
              className="flex min-h-[52px] items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-canvas"
            >
              <div className="flex items-center gap-3">
                <Ticket className="h-4 w-4 shrink-0 text-ocean" strokeWidth={1.5} />
                <span className="text-label font-semibold text-ink">
                  Riwayat Tiket & Booking Pemandu
                </span>
              </div>
              <ChevronRight className="h-4 w-4 text-muted" strokeWidth={1.5} />
            </Link>

            <Link
              to="/profil/ulasan"
              className="flex min-h-[52px] items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-canvas"
            >
              <div className="flex items-center gap-3">
                <ShieldCheck className="h-4 w-4 shrink-0 text-ocean" strokeWidth={1.5} />
                <span className="text-label font-semibold text-ink">
                  Ulasan & Laporan Pungli Saya
                </span>
              </div>
              <ChevronRight className="h-4 w-4 text-muted" strokeWidth={1.5} />
            </Link>

            <Link
              to="/profil/tersimpan"
              className="flex min-h-[52px] items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-canvas"
            >
              <div className="flex items-center gap-3">
                <Bookmark className="h-4 w-4 shrink-0 text-ocean" strokeWidth={1.5} />
                <span className="text-label font-semibold text-ink">Destinasi Tersimpan</span>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="neutral">{savedIds.length}</Badge>
                <ChevronRight className="h-4 w-4 text-muted" strokeWidth={1.5} />
              </div>
            </Link>
          </Card>
        </div>

        {/* Group 3: Akun & Mitra */}
        <div className="space-y-1.5">
          <p className="px-1 text-[11px] font-bold uppercase tracking-wider text-muted">
            Akun & Mitra
          </p>
          <Card padding="none" className="divide-y divide-line overflow-hidden">
            <button
              type="button"
              onClick={() => void handleSwitchMitra()}
              className="flex min-h-[52px] w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-canvas"
            >
              <div className="flex items-center gap-3">
                <Store className="h-4 w-4 shrink-0 text-ocean" strokeWidth={1.5} />
                <span className="text-label font-semibold text-ink">
                  Beralih ke WisataKita Mitra (Pokdarwis)
                </span>
              </div>
              <ChevronRight className="h-4 w-4 text-muted" strokeWidth={1.5} />
            </button>

            <Link
              to="/profil/bantuan"
              className="flex min-h-[52px] items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-canvas"
            >
              <div className="flex items-center gap-3">
                <HelpCircle className="h-4 w-4 shrink-0 text-ocean" strokeWidth={1.5} />
                <span className="text-label font-semibold text-ink">Pusat Bantuan</span>
              </div>
              <ChevronRight className="h-4 w-4 text-muted" strokeWidth={1.5} />
            </Link>

            <button
              type="button"
              onClick={() => setLogoutModalOpen(true)}
              className="flex min-h-[52px] w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-[#FEF2F2]"
            >
              <div className="flex items-center gap-3 text-[#DC2626]">
                <LogOut className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                <span className="text-label font-semibold">Keluar Akun</span>
              </div>
            </button>
          </Card>
        </div>
      </div>

      {/* Confirm Logout Modal */}
      <Modal
        open={logoutModalOpen}
        onClose={() => setLogoutModalOpen(false)}
        title="Keluar dari Akun?"
        footer={
          <div className="flex gap-2">
            <Button variant="secondary" fullWidth onClick={() => setLogoutModalOpen(false)}>
              Batal
            </Button>
            <Button variant="danger" fullWidth onClick={() => void handleConfirmLogout()}>
              Ya, Keluar
            </Button>
          </div>
        }
      >
        <p className="text-label text-muted">
          E-Ticket offline dan data favorit Anda tetap aman tersimpan ketika masuk kembali.
        </p>
      </Modal>
    </div>
  );
}
