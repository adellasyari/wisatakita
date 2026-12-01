import {
  Badge,
  Button,
  Card,
  Chip,
  EmptyState,
  SegmentedControl,
  Skeleton,
  TopBar,
} from '@/components/ui';
import { useSafeBack } from '@/hooks/useSafeBack';
import { formatBookingStatusLabel, formatDateId, formatRupiah } from '@/lib/format';
import { bookings as bookingsService } from '@/services';
import { useAppStore } from '@/store/useAppStore';
import { useAuthStore } from '@/store/useAuthStore';
import type { Booking, BookingStatus } from '@/types';
import {
  Calendar,
  Clock,
  Compass,
  QrCode,
  Star,
  Ticket,
  UserCheck,
  Users,
  WifiOff,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

type TicketTab = 'aktif' | 'riwayat';
type HistoryFilter = 'semua' | 'digunakan' | 'kedaluwarsa' | 'dibatalkan';

function formatShortCountdown(expiresAt: string, nowMs: number): string {
  const diff = Math.max(0, Math.floor((new Date(expiresAt).getTime() - nowMs) / 1000));
  const m = Math.floor(diff / 60);
  const s = diff % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function TicketsPage() {
  const navigate = useNavigate();
  const safeBack = useSafeBack('/beranda');

  const currentUser = useAuthStore((s) => s.currentUser);
  const destinations = useAppStore((s) => s.destinations);
  const guides = useAppStore((s) => s.guides);
  const storeBookings = useAppStore((s) => s.bookings);
  const storeReviews = useAppStore((s) => s.reviews);

  const [tab, setTab] = useState<TicketTab>('aktif');
  const [historyFilter, setHistoryFilter] = useState<HistoryFilter>('semua');
  const [loading, setLoading] = useState(true);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const refreshTickets = useCallback(async () => {
    if (!currentUser) return;
    try {
      setLoading(true);
      await bookingsService.listMine(currentUser.id);
    } finally {
      setLoading(false);
    }
  }, [currentUser]);

  useEffect(() => {
    void refreshTickets();
  }, [refreshTickets]);

  const myBookings = useMemo(() => {
    if (!currentUser) return [];
    return storeBookings
      .filter((b) => b.userId === currentUser.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [currentUser, storeBookings]);

  const pendingBookings = useMemo(
    () => myBookings.filter((b) => b.status === 'menunggu_pembayaran'),
    [myBookings],
  );

  const activePaidBookings = useMemo(
    () => myBookings.filter((b) => b.status === 'lunas'),
    [myBookings],
  );

  const historyBookings = useMemo(
    () =>
      myBookings.filter((b) =>
        b.status === 'digunakan' || b.status === 'kedaluwarsa' || b.status === 'dibatalkan',
      ),
    [myBookings],
  );

  const filteredHistory = useMemo(() => {
    if (historyFilter === 'semua') return historyBookings;
    return historyBookings.filter((b) => b.status === historyFilter);
  }, [historyBookings, historyFilter]);

  const groupedHistory = useMemo(() => {
    const groups = new Map<string, Booking[]>();
    for (const item of filteredHistory) {
      const monthLabel = formatDateId(item.visitDate, 'MMMM yyyy');
      const existing = groups.get(monthLabel) ?? [];
      existing.push(item);
      groups.set(monthLabel, existing);
    }
    return Array.from(groups.entries());
  }, [filteredHistory]);

  const hasOfflineActiveTickets = useMemo(
    () => activePaidBookings.some((b) => b.offlineReady),
    [activePaidBookings],
  );

  useEffect(() => {
    if (pendingBookings.length === 0) return;
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [pendingBookings.length]);

  const getStatusVariant = (status: BookingStatus) => {
    switch (status) {
      case 'lunas':
      case 'digunakan':
        return 'success' as const;
      case 'menunggu_pembayaran':
      case 'kedaluwarsa':
        return 'warning' as const;
      case 'dibatalkan':
        return 'danger' as const;
    }
  };

  return (
    <div className="min-h-full bg-canvas pb-6">
      <TopBar
        title="Tiket Saya"
        subtitle="E-Ticket QR resmi & riwayat kunjungan"
        largeTitle
        onBack={safeBack}
        rightSlot={
          hasOfflineActiveTickets ? (
            <Badge variant="ice" icon={<WifiOff className="h-3 w-3" strokeWidth={1.5} />}>
              Siap Offline
            </Badge>
          ) : undefined
        }
      />

      <div className="space-y-4 px-4 pt-3">
        <SegmentedControl<TicketTab>
          value={tab}
          onChange={setTab}
          options={[
            {
              value: 'aktif',
              label: `Tiket Aktif (${pendingBookings.length + activePaidBookings.length})`,
            },
            { value: 'riwayat', label: 'Riwayat' },
          ]}
        />

        {loading ? (
          <div className="space-y-3">
            <Skeleton className="h-44 w-full" rounded="card" />
            <Skeleton className="h-40 w-full" rounded="card" />
          </div>
        ) : tab === 'aktif' ? (
          pendingBookings.length === 0 && activePaidBookings.length === 0 ? (
            <EmptyState
              icon={<Ticket className="h-7 w-7" strokeWidth={1.5} />}
              title="Belum ada tiket"
              description="Belum ada tiket. Cari destinasi untuk akhir pekan ini."
              actionLabel="Jelajahi Wisata"
              onAction={() => navigate('/jelajah')}
            />
          ) : (
            <div className="space-y-3">
              {/* Pending Payment Highlight Cards */}
              {pendingBookings.map((booking) => {
                const dest = destinations.find((d) => d.id === booking.destinationId);
                return (
                  <Card
                    key={booking.id}
                    padding="md"
                    className="space-y-3 border border-status-warningText/30 bg-status-warningBg/35"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <Badge
                          variant="warning"
                          icon={<Clock className="h-3 w-3" strokeWidth={1.5} />}
                        >
                          Menunggu Pembayaran · {formatShortCountdown(booking.expiresAt, nowMs)}
                        </Badge>
                        <h3 className="mt-1.5 text-subtitle font-bold text-ink">
                          {dest?.name ?? 'Destinasi Wisata'}
                        </h3>
                        <p className="text-caption text-muted">
                          {formatDateId(booking.visitDate, 'EEE, d MMM yyyy')} ·{' '}
                          {booking.visitorCount} orang
                        </p>
                      </div>
                      <span className="font-mono text-caption font-bold text-ink">
                        {booking.code}
                      </span>
                    </div>

                    <div className="flex items-center justify-between border-t border-line/70 pt-3">
                      <span className="text-subtitle font-bold tabular-nums text-ink">
                        {formatRupiah(booking.totalAmount)}
                      </span>
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => navigate(`/bayar/${booking.id}`)}
                      >
                        Lanjutkan Pembayaran
                      </Button>
                    </div>
                  </Card>
                );
              })}

              {/* Paid Active Pass Cards with Dashed Divider */}
              {activePaidBookings.map((booking) => {
                const dest = destinations.find((d) => d.id === booking.destinationId);
                const guide = booking.guideId
                  ? guides.find((g) => g.id === booking.guideId)
                  : null;
                return (
                  <Card key={booking.id} padding="none" className="overflow-hidden">
                    <div className="flex items-start justify-between gap-2 px-4 pt-4">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge
                            variant="ice"
                            icon={<WifiOff className="h-3 w-3" strokeWidth={1.5} />}
                          >
                            {booking.offlineReady
                              ? 'Tersimpan Offline · Bisa di-scan tanpa sinyal'
                              : 'Siap Disimpan Offline'}
                          </Badge>
                        </div>
                        <h3 className="mt-2 truncate text-subtitle font-bold text-ink">
                          {dest?.name ?? 'Destinasi Wisata'}
                        </h3>
                        <p className="text-caption text-muted">{dest?.regency}</p>
                      </div>
                      <span className="shrink-0 rounded-button bg-canvas px-2.5 py-1 font-mono text-caption font-bold text-ink">
                        {booking.code}
                      </span>
                    </div>

                    {/* Dashed Pass Divider */}
                    <div className="relative my-3.5 flex items-center">
                      <span className="-ml-2 h-4 w-4 rounded-full border-r border-line/80 bg-canvas" />
                      <div className="mx-1.5 flex-1 border-t border-dashed border-line" />
                      <span className="-mr-2 h-4 w-4 rounded-full border-l border-line/80 bg-canvas" />
                    </div>

                    <div className="space-y-3 px-4 pb-4">
                      <div className="grid grid-cols-2 gap-2 text-caption">
                        <span className="flex items-center gap-1.5 text-ink">
                          <Calendar className="h-3.5 w-3.5 text-ocean" strokeWidth={1.5} />
                          {formatDateId(booking.visitDate, 'd MMM yyyy')} ·{' '}
                          {dest?.operationalHours.open ?? '06:00'} WIB
                        </span>
                        <span className="flex items-center gap-1.5 font-semibold text-ink">
                          <Users className="h-3.5 w-3.5 text-ocean" strokeWidth={1.5} />
                          {booking.visitorCount} Orang · Lunas {formatRupiah(booking.totalAmount)}
                        </span>
                        {guide && (
                          <div className="col-span-2">
                            <Badge
                              variant="neutral"
                              icon={<UserCheck className="h-3 w-3" strokeWidth={1.5} />}
                            >
                              Pemandu: {guide.name}
                            </Badge>
                          </div>
                        )}
                      </div>

                      <div className="pt-1">
                        <Button
                          variant="primary"
                          size="sm"
                          fullWidth
                          leftIcon={<QrCode className="h-4 w-4" strokeWidth={1.5} />}
                          onClick={() => navigate(`/tiket/${booking.code}`)}
                        >
                          Buka E-Ticket QR
                        </Button>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          )
        ) : (
          <div className="space-y-4">
            {/* History Status Filter Chips */}
            <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
              {(
                [
                  { id: 'semua', label: 'Semua' },
                  { id: 'digunakan', label: 'Sudah Digunakan' },
                  { id: 'kedaluwarsa', label: 'Kedaluwarsa' },
                  { id: 'dibatalkan', label: 'Dibatalkan' },
                ] as const
              ).map((item) => (
                <Chip
                  key={item.id}
                  selected={historyFilter === item.id}
                  onClick={() => setHistoryFilter(item.id)}
                >
                  {item.label}
                </Chip>
              ))}
            </div>

            {groupedHistory.length === 0 ? (
              <EmptyState
                icon={<Compass className="h-7 w-7" strokeWidth={1.5} />}
                title="Belum ada riwayat tiket"
                description="Tiket yang sudah digunakan, dibatalkan, atau kedaluwarsa akan tersimpan rapi di sini."
                actionLabel="Jelajahi Destinasi"
                onAction={() => navigate('/jelajah')}
              />
            ) : (
              groupedHistory.map(([monthLabel, list]) => (
                <div key={monthLabel} className="space-y-2.5">
                  <p className="text-caption font-bold uppercase tracking-[0.06em] text-muted">
                    {monthLabel}
                  </p>

                  {list.map((booking) => {
                    const dest = destinations.find((d) => d.id === booking.destinationId);
                    return (
                      <Card key={booking.id} padding="md" className="space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <Badge variant={getStatusVariant(booking.status)}>
                              {formatBookingStatusLabel(booking.status)}
                            </Badge>
                            <h3 className="mt-1.5 text-label font-bold text-ink">
                              {dest?.name ?? 'Destinasi Wisata'}
                            </h3>
                            <p className="text-caption text-muted">
                              {formatDateId(booking.visitDate, 'd MMM yyyy')} ·{' '}
                              {booking.visitorCount} orang ·{' '}
                              <span className="font-mono">{booking.code}</span>
                            </p>
                          </div>
                          <span className="text-label font-bold tabular-nums text-ink">
                            {formatRupiah(booking.totalAmount)}
                          </span>
                        </div>

                        {booking.status === 'dibatalkan' &&
                          typeof booking.refundAmount === 'number' && (
                            <p className="rounded-button bg-canvas px-3 py-1.5 text-caption text-muted">
                              Pengembalian dana:{' '}
                              <strong className="text-ink">
                                {formatRupiah(booking.refundAmount)}
                              </strong>
                            </p>
                          )}

                        <div className="flex items-center justify-end gap-2 border-t border-line/70 pt-2.5">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => navigate(`/tiket/${booking.code}`)}
                          >
                            Detail Pass
                          </Button>
                          {booking.status === 'digunakan' ? (
                            <Button
                              variant="secondary"
                              size="sm"
                              leftIcon={<Star className="h-3.5 w-3.5" strokeWidth={1.5} />}
                              onClick={() => {
                                const alreadyReviewed = storeReviews.some(
                                  (r) => r.bookingId === booking.id,
                                );
                                navigate(
                                  alreadyReviewed
                                    ? '/profil/ulasan'
                                    : `/ulasan/baru/${booking.id}`,
                                );
                              }}
                            >
                              {storeReviews.some((r) => r.bookingId === booking.id)
                                ? 'Lihat Ulasan'
                                : 'Tulis Ulasan'}
                            </Button>
                          ) : (
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() =>
                                navigate(
                                  `/pesan?dest=${encodeURIComponent(booking.destinationId)}&count=${booking.visitorCount}`,
                                )
                              }
                            >
                              Pesan Ulang
                            </Button>
                          )}
                        </div>
                      </Card>
                    );
                  })}
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
