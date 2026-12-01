import {
  Badge,
  BottomSheet,
  Button,
  Card,
  Input,
  SegmentedControl,
  Select,
  TopBar,
} from '@/components/ui';
import { useSafeBack } from '@/hooks/useSafeBack';
import { formatBookingStatusLabel, formatDateId, formatRupiah } from '@/lib/format';
import { reports as reportsService } from '@/services';
import { useAppStore } from '@/store/useAppStore';
import { useToastStore } from '@/store/useToastStore';
import type { ExtortionReportRecord, ExtortionReportStatus } from '@/types';
import { AlertTriangle, Send, ShieldCheck } from 'lucide-react';
import { useState } from 'react';

export function AdminModerationPage() {
  const safeBack = useSafeBack('/admin');
  const showToast = useToastStore((s) => s.showToast);
  const extortionReports = useAppStore((s) => s.extortionReports);
  const reviews = useAppStore((s) => s.reviews);
  const destinations = useAppStore((s) => s.destinations);
  const bookings = useAppStore((s) => s.bookings);
  const addNotification = useAppStore((s) => s.addNotification);

  const [tab, setTab] = useState<'pungli' | 'ulasan' | 'booking'>('pungli');
  const [selectedReport, setSelectedReport] = useState<ExtortionReportRecord | null>(null);
  const [nextStatus, setNextStatus] = useState<ExtortionReportStatus>('ditinjau');
  const [adminNote, setAdminNote] = useState('');
  const [saving, setSaving] = useState(false);

  const openModeration = (rep: ExtortionReportRecord) => {
    setSelectedReport(rep);
    setNextStatus(rep.status);
    setAdminNote(rep.catatanAdmin ?? '');
  };

  const handleSaveModeration = async (forwardToPokdarwis: boolean) => {
    if (!selectedReport) return;
    const targetStatus: ExtortionReportStatus = forwardToPokdarwis
      ? 'diteruskan_ke_pokdarwis'
      : nextStatus;

    setSaving(true);
    try {
      await reportsService.updateStatus(selectedReport.id, targetStatus, adminNote);

      if (forwardToPokdarwis) {
        const dest = destinations.find((d) => d.id === selectedReport.destinationId);
        addNotification({
          id: `notif-adm-fwd-${Date.now()}`,
          userId: 'usr-mitra-1',
          title: `Tindak Lanjut Laporan Pungli — ${dest?.name ?? ''}`,
          body:
            adminNote.trim() ||
            `Mohon periksa area ${selectedReport.lokasiKejadian.replace(/_/g, ' ')}.`,
          category: 'laporan',
          read: false,
          linkTo: '/mitra/akun',
          createdAt: new Date().toISOString(),
        });
      }

      showToast({
        variant: 'success',
        title: forwardToPokdarwis ? 'Diteruskan ke Pokdarwis' : 'Status Moderasi Diperbarui',
      });
      setSelectedReport(null);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-1 flex-col bg-canvas pb-8">
      <TopBar
        title="Moderasi & Transaksi"
        subtitle="Laporan pungli, ulasan, dan booking"
        onBack={safeBack}
      />

      <div className="space-y-4 px-4">
        <SegmentedControl<'pungli' | 'ulasan' | 'booking'>
          value={tab}
          onChange={setTab}
          options={[
            { value: 'pungli', label: `Pungli (${extortionReports.length})` },
            { value: 'ulasan', label: `Ulasan (${reviews.length})` },
            { value: 'booking', label: `Booking (${bookings.length})` },
          ]}
        />

        {tab === 'pungli' && (
          <div className="space-y-3">
            {extortionReports.map((rep) => {
              const dest = destinations.find((d) => d.id === rep.destinationId);
              return (
                <Card
                  key={rep.id}
                  padding="md"
                  className="space-y-2.5 border border-status-dangerBorder/30"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="inline-flex items-center gap-1 text-caption font-bold text-status-dangerText">
                        <AlertTriangle className="h-3.5 w-3.5" strokeWidth={1.75} />
                        <span>Pungutan Tambahan {formatRupiah(rep.nominalTambahan)}</span>
                      </p>
                      <h3 className="text-body font-bold text-ink">{dest?.name ?? '-'}</h3>
                      <p className="text-caption text-muted">
                        Pelapor: {rep.userName} · Lokasi: {rep.lokasiKejadian.replace(/_/g, ' ')}
                      </p>
                    </div>
                    <Badge
                      variant={
                        rep.status === 'selesai'
                          ? 'success'
                          : rep.status === 'ditolak'
                            ? 'neutral'
                            : 'warning'
                      }
                    >
                      {rep.status.replace(/_/g, ' ')}
                    </Badge>
                  </div>

                  <p className="text-label text-muted">{rep.deskripsi}</p>
                  {rep.catatanAdmin && (
                    <p className="rounded-button bg-canvas p-2 text-caption text-ink">
                      Catatan Admin: {rep.catatanAdmin}
                    </p>
                  )}

                  <Button
                    size="sm"
                    variant="secondary"
                    fullWidth
                    onClick={() => openModeration(rep)}
                  >
                    Tindak Lanjuti Laporan
                  </Button>
                </Card>
              );
            })}
          </div>
        )}

        {tab === 'ulasan' && (
          <div className="space-y-2.5">
            {reviews.map((rev) => {
              const dest = destinations.find((d) => d.id === rev.destinationId);
              return (
                <Card key={rev.id} padding="md" className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-label font-bold text-ink">{rev.userName}</span>
                    <Badge variant={rev.isFeeAccurate ? 'success' : 'danger'}>
                      {rev.isFeeAccurate ? 'Sesuai HTM' : 'Ada Pungli'}
                    </Badge>
                  </div>
                  <p className="text-caption font-semibold text-ocean">{dest?.name}</p>
                  <p className="text-label text-muted">{rev.comment}</p>
                </Card>
              );
            })}
          </div>
        )}

        {tab === 'booking' && (
          <div className="space-y-2.5">
            {bookings.map((b) => {
              const dest = destinations.find((d) => d.id === b.destinationId);
              return (
                <Card key={b.id} padding="md" className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-mono text-caption font-bold text-ocean">{b.code}</p>
                    <p className="truncate text-label font-bold text-ink">
                      {b.visitorName} · {dest?.name}
                    </p>
                    <p className="text-caption text-muted">
                      {formatDateId(b.visitDate, 'd MMM yyyy')} · {b.visitorCount} org
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-label font-bold tabular-nums text-ink">
                      {formatRupiah(b.totalAmount)}
                    </p>
                    <Badge variant={b.status === 'lunas' ? 'success' : 'ice'}>
                      {formatBookingStatusLabel(b.status)}
                    </Badge>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      <BottomSheet
        open={Boolean(selectedReport)}
        onClose={() => setSelectedReport(null)}
        title="Tindak Lanjut Laporan Pungli"
        footer={
          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="secondary"
              loading={saving}
              leftIcon={<ShieldCheck className="h-4 w-4" />}
              onClick={() => void handleSaveModeration(false)}
            >
              Simpan Status
            </Button>
            <Button
              loading={saving}
              leftIcon={<Send className="h-4 w-4" />}
              onClick={() => void handleSaveModeration(true)}
            >
              Teruskan Pokdarwis
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          <Select
            label="Status Penanganan"
            value={nextStatus}
            onChange={(e) => setNextStatus(e.target.value as ExtortionReportStatus)}
            options={[
              { value: 'diterima', label: 'Diterima' },
              { value: 'ditinjau', label: 'Ditinjau Tim WisataKita' },
              { value: 'diteruskan_ke_pokdarwis', label: 'Diteruskan ke Pokdarwis' },
              { value: 'selesai', label: 'Selesai Ditertibkan' },
              { value: 'ditolak', label: 'Ditolak (Tidak Terbukti)' },
            ]}
          />
          <Input
            label="Catatan Admin"
            value={adminNote}
            onChange={(e) => setAdminNote(e.target.value)}
            placeholder="Catat hasil konfirmasi dengan koordinator desa..."
          />
        </div>
      </BottomSheet>
    </div>
  );
}
