import { Button, Chip, EmptyState, ErrorState, Skeleton, TopBar } from '@/components/ui';
import { useSafeBack } from '@/hooks/useSafeBack';
import { formatDateId } from '@/lib/format';
import { notifications as notificationApi } from '@/services';
import { useAuthStore } from '@/store/useAuthStore';
import { useToastStore } from '@/store/useToastStore';
import type { AppNotification } from '@/types';
import { isToday, isYesterday, parseISO } from 'date-fns';
import { AlertTriangle, Bell, CheckCheck, CloudRain, Ticket } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

type NotificationFilter = 'semua' | 'tiket' | 'destinasi' | 'laporan';

function groupNotifications(list: AppNotification[]) {
  const groups: Array<{ label: string; items: AppNotification[] }> = [
    { label: 'Hari Ini', items: [] },
    { label: 'Kemarin', items: [] },
    { label: 'Sebelumnya', items: [] },
  ];

  list.forEach((item) => {
    const d = parseISO(item.createdAt);
    if (isToday(d)) {
      groups[0]!.items.push(item);
    } else if (isYesterday(d)) {
      groups[1]!.items.push(item);
    } else {
      groups[2]!.items.push(item);
    }
  });

  return groups.filter((g) => g.items.length > 0);
}

export function NotificationsPage() {
  const navigate = useNavigate();
  const safeBack = useSafeBack('/beranda');
  const user = useAuthStore((s) => s.currentUser);
  const showToast = useToastStore((s) => s.showToast);

  const [items, setItems] = useState<AppNotification[]>([]);
  const [filter, setFilter] = useState<NotificationFilter>('semua');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadNotifications = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const data = await notificationApi.list(user.id);
      setItems(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat notifikasi.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void loadNotifications();
  }, [loadNotifications]);

  const filteredItems = useMemo(() => {
    if (filter === 'semua') return items;
    if (filter === 'tiket') {
      return items.filter(
        (n) => n.category === 'pembayaran' || n.category === 'pencairan' || n.category === 'sistem',
      );
    }
    if (filter === 'destinasi') {
      return items.filter((n) => n.category === 'status_destinasi' || n.category === 'cuaca');
    }
    return items.filter((n) => n.category === 'laporan');
  }, [filter, items]);

  const unreadCount = items.filter((n) => !n.read).length;
  const groups = useMemo(() => groupNotifications(filteredItems), [filteredItems]);

  const handleOpenItem = async (notif: AppNotification) => {
    if (!notif.read) {
      setItems((prev) => prev.map((n) => (n.id === notif.id ? { ...n, read: true } : n)));
      await notificationApi.markRead(notif.id);
    }
    if (notif.linkTo) {
      const normalized = notif.linkTo.replace(/^\/wisatawan/, '');
      navigate(normalized || '/beranda');
    } else if (notif.category === 'laporan') {
      navigate('/profil/ulasan');
    } else if (notif.category === 'pembayaran') {
      navigate('/tiket');
    }
  };

  const handleMarkAllRead = async () => {
    if (!user) return;
    setItems((prev) => prev.map((n) => ({ ...n, read: true })));
    await notificationApi.markAllRead(user.id);
    showToast({ variant: 'info', title: 'Semua notifikasi ditandai dibaca' });
  };

  return (
    <div className="flex flex-1 flex-col overflow-hidden bg-canvas">
      <TopBar
        title="Notifikasi"
        subtitle="Status destinasi, tiket, cuaca, dan laporan"
        onBack={safeBack}
        rightSlot={
          unreadCount > 0 ? (
            <Button
              size="sm"
              variant="ghost"
              leftIcon={<CheckCheck className="h-4 w-4" strokeWidth={1.5} />}
              onClick={() => void handleMarkAllRead()}
            >
              Baca Semua
            </Button>
          ) : undefined
        }
      />

      <div className="flex gap-2 overflow-x-auto px-4 pb-2 no-scrollbar">
        {(
          [
            { id: 'semua', label: 'Semua' },
            { id: 'tiket', label: 'Tiket' },
            { id: 'destinasi', label: 'Destinasi' },
            { id: 'laporan', label: 'Laporan' },
          ] as const
        ).map((tab) => (
          <Chip
            key={tab.id}
            selected={filter === tab.id}
            onClick={() => setFilter(tab.id)}
          >
            {tab.label}
          </Chip>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto px-4 pb-8 no-scrollbar">
        {loading ? (
          <div className="space-y-3 pt-2">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-24 w-full" rounded="card" />
            ))}
          </div>
        ) : error ? (
          <ErrorState message={error} onRetry={() => void loadNotifications()} />
        ) : filteredItems.length === 0 ? (
          <EmptyState
            icon={<Bell className="h-6 w-6" strokeWidth={1.5} />}
            title="Belum Ada Notifikasi"
            description="Pembaruan status destinasi tersimpan, tiket, dan laporan Anda akan muncul di sini."
          />
        ) : (
          <div className="space-y-5 pt-2">
            {groups.map((group) => (
              <section key={group.label} className="space-y-2.5">
                <h2 className="text-caption font-bold uppercase tracking-wide text-muted">
                  {group.label}
                </h2>
                <div className="space-y-2.5">
                  {group.items.map((notif) => {
                    const isWeather = notif.category === 'cuaca';
                    const isAlert =
                      notif.category === 'status_destinasi' || notif.category === 'laporan';
                    const isPayment =
                      notif.category === 'pembayaran' || notif.category === 'pencairan';

                    return (
                      <button
                        key={notif.id}
                        type="button"
                        onClick={() => void handleOpenItem(notif)}
                        className={
                          notif.read
                            ? 'tap-feedback flex w-full items-start gap-3 rounded-card border border-line/80 bg-surface p-3.5 text-left transition-colors hover:bg-slate-50'
                            : 'tap-feedback flex w-full items-start gap-3 rounded-card border border-iceblue bg-editorial p-3.5 text-left transition-colors hover:bg-iceblue/60'
                        }
                      >
                        <span
                          className={
                            isAlert || isWeather
                              ? 'flex h-9 w-9 shrink-0 items-center justify-center rounded-button bg-status-warningBg text-status-warningText'
                              : isPayment
                                ? 'flex h-9 w-9 shrink-0 items-center justify-center rounded-button bg-status-successBg text-status-successText'
                                : 'flex h-9 w-9 shrink-0 items-center justify-center rounded-button bg-iceblue text-ocean'
                          }
                        >
                          {isWeather ? (
                            <CloudRain className="h-4 w-4" strokeWidth={1.5} />
                          ) : isAlert ? (
                            <AlertTriangle className="h-4 w-4" strokeWidth={1.5} />
                          ) : isPayment ? (
                            <Ticket className="h-4 w-4" strokeWidth={1.5} />
                          ) : (
                            <Bell className="h-4 w-4" strokeWidth={1.5} />
                          )}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-label font-bold text-ink">{notif.title}</p>
                            {!notif.read && (
                              <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-ocean" />
                            )}
                          </div>
                          <p className="mt-0.5 text-caption leading-relaxed text-muted">
                            {notif.body}
                          </p>
                          <p className="mt-1.5 text-[11px] font-medium text-placeholder">
                            {formatDateId(notif.createdAt, 'd MMM yyyy, HH:mm')} WIB
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
