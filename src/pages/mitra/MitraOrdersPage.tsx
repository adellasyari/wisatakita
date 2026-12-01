import {
  Badge,
  BottomSheet,
  Button,
  Card,
  EmptyState,
  Input,
  Modal,
  SegmentedControl,
  TopBar,
} from '@/components/ui';
import { useSafeBack } from '@/hooks/useSafeBack';
import { formatBookingStatusLabel, formatDateId, formatRupiah, formatTimeWib } from '@/lib/format';
import { getTodayDateKey } from '@/lib/partnerUtils';
import { partner as partnerService, tickets as ticketsService } from '@/services';
import { useAppStore } from '@/store/useAppStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useToastStore } from '@/store/useToastStore';
import type { Booking } from '@/types';
import {
  Calendar,
  CheckCircle2,
  ClipboardList,
  MessageCircle,
  Search,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

type OrdersTab = 'hari_ini' | 'mendatang' | 'selesai';

function toWaUrl(phone?: string): string {
  const digits = (phone ?? '').replace(/\D/g, '');
  if (!digits) return 'https://wa.me/6281199887766';
  const normalized = digits.startsWith('0') ? `62${digits.slice(1)}` : digits;
  return `https://wa.me/${normalized}`;
}

export function MitraOrdersPage() {
  const navigate = useNavigate();
  const safeBack = useSafeBack('/mitra');
  const user = useAuthStore((s) => s.currentUser);
  const showToast = useToastStore((s) => s.showToast);

  const allBookings = useAppStore((s) => s.bookings);
  const allDestinations = useAppStore((s) => s.destinations);
  const guides = useAppStore((s) => s.guides);

  const ownedDestinations = useMemo(
    () => allDestinations.filter((d) => d.pokdarwisId === user?.pokdarwisId),
    [allDestinations, user?.pokdarwisId],
  );
  const primaryDest = ownedDestinations[0];

  const bookings = useMemo(
    () => allBookings.filter((b) => b.pokdarwisId === user?.pokdarwisId),
    [allBookings, user?.pokdarwisId],
  );

  const [tab, setTab] = useState<OrdersTab>('hari_ini');
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [detailOrder, setDetailOrder] = useState<Booking | null>(null);

  // Quota edit modal
  const [quotaModalOpen, setQuotaModalOpen] = useState(false);
  const [quotaInput, setQuotaInput] = useState(String(primaryDest?.dailyQuota ?? 180));
  const [savingQuota, setSavingQuota] = useState(false);

  const todayKey = useMemo(() => getTodayDateKey(), []);

  const todayUsedVisitors = useMemo(() => {
    if (!primaryDest) return 0;
    return bookings
      .filter(
        (b) =>
          b.destinationId === primaryDest.id &&
          b.visitDate === todayKey &&
          (b.status === 'lunas' || b.status === 'digunakan'),
      )
      .reduce((acc, b) => acc + b.visitorCount, 0);
  }, [bookings, primaryDest, todayKey]);

  const filteredList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return bookings
      .filter((b) => {
        if (tab === 'hari_ini') {
          return b.visitDate === todayKey && (b.status === 'lunas' || b.status === 'menunggu_pembayaran');
        }
        if (tab === 'mendatang') {
          return b.visitDate > todayKey && (b.status === 'lunas' || b.status === 'menunggu_pembayaran');
        }
        return (
          b.status === 'digunakan' ||
          b.status === 'dibatalkan' ||
          b.status === 'kedaluwarsa'
        );
      })
      .filter((b) => (!dateFilter ? true : b.visitDate === dateFilter))
      .filter((b) => {
        if (!q) return true;
        return (
          b.code.toLowerCase().includes(q) ||
          b.visitorName.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => a.visitDate.localeCompare(b.visitDate));
  }, [bookings, dateFilter, searchQuery, tab, todayKey]);

  const handleConfirmEntry = async (order: Booking) => {
    setConfirmingId(order.id);
    try {
      const res = await ticketsService.validate(order.code, user?.pokdarwisId, {
        skipDateCheck: order.visitDate !== todayKey,
      });
      if (res.valid) {
        showToast({
          variant: 'success',
          title: 'Pengunjung Dikonfirmasi Masuk',
          description: `${order.visitorName} (${order.visitorCount} orang) berhasil ditandai masuk.`,
        });
        setDetailOrder(null);
      } else {
        showToast({ variant: 'warning', title: res.message });
      }
    } finally {
      setConfirmingId(null);
    }
  };

  const handleSaveQuota = async () => {
    if (!primaryDest || !user?.pokdarwisId) return;
    const nextQuota = Number(quotaInput.replace(/\D/g, '')) || 0;
    setSavingQuota(true);
    try {
      await partnerService.updateDailyQuota(
        primaryDest.id,
        user.pokdarwisId,
        nextQuota,
        user.name,
      );
      setQuotaModalOpen(false);
      showToast({
        variant: 'success',
        title: 'Kuota harian diperbarui',
        description: `Batas pengunjung ${primaryDest.name} kini ${nextQuota} orang/hari.`,
      });
    } catch (err) {
      showToast({
        variant: 'danger',
        title: 'Kuota tidak valid',
        description: err instanceof Error ? err.message : 'Periksa angka kuota.',
      });
    } finally {
      setSavingQuota(false);
    }
  };

  const detailDest = detailOrder
    ? allDestinations.find((d) => d.id === detailOrder.destinationId)
    : null;
  const detailGuide = detailOrder?.guideId
    ? guides.find((g) => g.id === detailOrder.guideId)
    : null;

  return (
    <div className="flex flex-1 flex-col bg-canvas pb-8">
      <TopBar
        title="Pesanan Pengunjung"
        subtitle="Daftar tiket resmi masuk ke lokasi Anda"
        onBack={safeBack}
      />

      <div className="space-y-4 px-4 pt-2">
        {/* Daily Quota Mini Card */}
        {primaryDest && (
          <Card padding="md" className="flex items-center justify-between gap-3 bg-iceblue/50">
            <div>
              <p className="text-caption font-bold text-ocean">{primaryDest.name}</p>
              <p className="text-label font-extrabold text-ink">
                Sisa kuota hari ini:{' '}
                {Math.max(0, primaryDest.dailyQuota - todayUsedVisitors)} dari{' '}
                {primaryDest.dailyQuota}
              </p>
            </div>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                setQuotaInput(String(primaryDest.dailyQuota));
                setQuotaModalOpen(true);
              }}
            >
              Ubah Kuota
            </Button>
          </Card>
        )}

        <SegmentedControl<OrdersTab>
          value={tab}
          onChange={setTab}
          options={[
            { value: 'hari_ini', label: 'Hari Ini' },
            { value: 'mendatang', label: 'Mendatang' },
            { value: 'selesai', label: 'Selesai' },
          ]}
        />

        {/* Search & Simple Date Filter */}
        <div className="flex gap-2">
          <div className="flex-1">
            <Input
              mitraSize
              placeholder="Cari kode WK atau nama..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              leftIcon={<Search className="h-5 w-5" strokeWidth={1.5} />}
              rightSlot={
                searchQuery ? (
                  <button
                    type="button"
                    aria-label="Hapus pencarian"
                    onClick={() => setSearchQuery('')}
                  >
                    <X className="h-4 w-4 text-muted" />
                  </button>
                ) : undefined
              }
            />
          </div>
          <input
            type="date"
            aria-label="Filter tanggal kunjungan"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="min-h-[52px] rounded-button border border-line bg-surface px-2.5 text-caption font-semibold text-ink"
          />
        </div>

        {dateFilter && (
          <div className="flex items-center justify-between rounded-button bg-iceblue/50 px-3 py-1.5 text-caption">
            <span>Menampilkan tanggal {formatDateId(dateFilter, 'd MMM yyyy')}</span>
            <button
              type="button"
              onClick={() => setDateFilter('')}
              className="font-bold text-ocean underline"
            >
              Reset tanggal
            </button>
          </div>
        )}

        {/* Orders List */}
        {filteredList.length === 0 ? (
          <EmptyState
            icon={<ClipboardList className="h-7 w-7" strokeWidth={1.5} />}
            title="Belum Ada Pesanan di Bagian Ini"
            description="Tiket yang dipesan wisatawan lewat WisataKita akan tampil otomatis di sini."
          />
        ) : (
          <div className="space-y-3">
            {filteredList.map((order) => {
              const dest = allDestinations.find((d) => d.id === order.destinationId);
              const guide = order.guideId
                ? guides.find((g) => g.id === order.guideId)
                : null;
              return (
                <Card key={order.id} padding="lg" className="space-y-3">
                  <button
                    type="button"
                    onClick={() => setDetailOrder(order)}
                    className="w-full text-left"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-mono text-[18px] font-extrabold text-ocean">
                          #{order.code}
                        </p>
                        <h3 className="text-[20px] font-extrabold text-ink">
                          {order.visitorName}
                        </h3>
                        <p className="mt-0.5 flex items-center gap-1.5 text-label font-medium text-ink/75">
                          <Calendar className="h-4 w-4 text-ocean" strokeWidth={1.5} />
                          {dest?.name} · {formatDateId(order.visitDate, 'd MMM yyyy')}
                        </p>
                      </div>
                      <Badge variant={order.status === 'lunas' ? 'success' : 'ice'}>
                        {order.visitorCount} Orang
                      </Badge>
                    </div>

                    {guide && (
                      <p className="mt-2 inline-flex items-center gap-1.5 rounded-pill bg-iceblue/60 px-3 py-1 text-caption font-semibold text-ocean">
                        <UserCheck className="h-3.5 w-3.5" strokeWidth={1.5} />
                        Pemandu: {guide.name}
                      </p>
                    )}
                  </button>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
                    <div>
                      <p className="text-caption font-medium text-ink/70">Nominal Retribusi</p>
                      <p className="text-[18px] font-extrabold tabular-nums text-ink">
                        {formatRupiah(order.ticketSubtotal + (order.parkingFee ?? 0))}
                      </p>
                    </div>

                    {order.status === 'lunas' ? (
                      <div className="flex gap-2">
                        <Button
                          size="mitra"
                          variant="outline"
                          onClick={() => setDetailOrder(order)}
                        >
                          Detail
                        </Button>
                        <Button
                          size="mitra"
                          loading={confirmingId === order.id}
                          leftIcon={<CheckCircle2 className="h-5 w-5" strokeWidth={2} />}
                          onClick={() => navigate(`/mitra/hasil/${encodeURIComponent(order.code)}`)}
                        >
                          Konfirmasi Masuk
                        </Button>
                      </div>
                    ) : (
                      <Badge variant={order.status === 'digunakan' ? 'success' : 'warning'}>
                        {order.usedAt
                          ? `Masuk ${formatTimeWib(order.usedAt)}`
                          : formatBookingStatusLabel(order.status)}
                      </Badge>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Order Detail BottomSheet */}
      <BottomSheet
        open={Boolean(detailOrder)}
        onClose={() => setDetailOrder(null)}
        title={detailOrder ? `Detail Tiket #${detailOrder.code}` : 'Detail Pesanan'}
      >
        {detailOrder && (
          <div className="space-y-4 pb-3">
            <div className="space-y-2 rounded-card bg-canvas p-4 text-label">
              <div className="flex justify-between">
                <span className="text-muted">Nama Pengunjung</span>
                <span className="font-bold text-ink">{detailOrder.visitorName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">Destinasi</span>
                <span className="font-bold text-ink">{detailDest?.name ?? '-'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">Tanggal Kunjungan</span>
                <span className="font-bold text-ink">
                  {formatDateId(detailOrder.visitDate, 'EEEE, d MMM yyyy')}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">Jumlah Orang</span>
                <span className="flex items-center gap-1 font-bold text-ink">
                  <Users className="h-4 w-4 text-ocean" strokeWidth={1.5} />
                  {detailOrder.visitorCount} Orang
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">Status Bayar</span>
                <Badge variant={detailOrder.status === 'lunas' ? 'success' : 'neutral'}>
                  {formatBookingStatusLabel(detailOrder.status)}
                </Badge>
              </div>
              {detailGuide && (
                <div className="flex justify-between">
                  <span className="text-muted">Pemandu Lokal</span>
                  <span className="font-bold text-ocean">{detailGuide.name}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-line pt-2 font-extrabold text-ink">
                <span>Total Retribusi & Parkir</span>
                <span className="tabular-nums text-ocean">
                  {formatRupiah(detailOrder.ticketSubtotal + (detailOrder.parkingFee ?? 0))}
                </span>
              </div>
            </div>

            {detailOrder.notes && (
              <div className="rounded-button border border-ocean/25 bg-iceblue/50 p-3.5 text-label text-ink">
                <p className="font-bold text-ocean">Catatan Khusus Pengunjung:</p>
                <p className="mt-1">{detailOrder.notes}</p>
              </div>
            )}

            <a
              href={toWaUrl(detailOrder.visitorPhone)}
              target="_blank"
              rel="noreferrer"
              className="tap-feedback flex min-h-[52px] items-center justify-center gap-2 rounded-button bg-status-successBg px-4 text-body font-bold text-status-successText"
            >
              <MessageCircle className="h-5 w-5" strokeWidth={1.75} />
              <span>Hubungi WA Pengunjung ({detailOrder.visitorPhone ?? 'Tersedia'})</span>
            </a>

            {detailOrder.status === 'lunas' && (
              <Button
                size="mitra"
                fullWidth
                loading={confirmingId === detailOrder.id}
                onClick={() => void handleConfirmEntry(detailOrder)}
              >
                Konfirmasi Masuk Sekarang
              </Button>
            )}
          </div>
        )}
      </BottomSheet>

      {/* Edit Quota Modal */}
      <Modal
        open={quotaModalOpen}
        onClose={() => setQuotaModalOpen(false)}
        title="Ubah Kuota Pengunjung Harian"
        footer={
          <div className="grid grid-cols-2 gap-2">
            <Button size="mitra" variant="outline" onClick={() => setQuotaModalOpen(false)}>
              Batal
            </Button>
            <Button
              size="mitra"
              loading={savingQuota}
              onClick={() => void handleSaveQuota()}
            >
              Simpan Kuota
            </Button>
          </div>
        }
      >
        <div className="space-y-3">
          <Input
            mitraSize
            label="Kuota Maksimal per Hari (Orang)"
            inputMode="numeric"
            value={quotaInput}
            onChange={(e) => setQuotaInput(e.target.value)}
            hint="Rentang wajar antara 10 hingga 2.000 pengunjung per hari."
          />
        </div>
      </Modal>
    </div>
  );
}
