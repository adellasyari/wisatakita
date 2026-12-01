import { Badge, Button, Card, Input, Modal, SegmentedControl, TopBar } from '@/components/ui';
import { useSafeBack } from '@/hooks/useSafeBack';
import { formatDateId, formatRupiah } from '@/lib/format';
import { adminService } from '@/services';
import { useAppStore } from '@/store/useAppStore';
import { useToastStore } from '@/store/useToastStore';
import { Check, X } from 'lucide-react';
import { useState } from 'react';

export function AdminVerificationPage() {
  const safeBack = useSafeBack('/admin');
  const showToast = useToastStore((s) => s.showToast);
  const pokdarwis = useAppStore((s) => s.pokdarwis);
  const guides = useAppStore((s) => s.guides);
  const payouts = useAppStore((s) => s.payouts);

  const [tab, setTab] = useState<'mitra' | 'pemandu' | 'pencairan'>('mitra');
  const [rejectModal, setRejectModal] = useState<{
    kind: 'mitra' | 'pemandu' | 'pencairan';
    id: string;
    name: string;
  } | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const handleApprove = async (kind: 'mitra' | 'pemandu' | 'pencairan', id: string) => {
    setBusyId(id);
    try {
      if (kind === 'mitra') {
        await adminService.verifyPokdarwis(id, 'disetujui');
      } else if (kind === 'pemandu') {
        await adminService.verifyGuide(id, 'disetujui');
      } else {
        await adminService.processPayout(id, 'disetujui', 'Disetujui admin untuk pencairan Senin');
      }
      showToast({ variant: 'success', title: 'Berhasil Disetujui' });
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmReject = async () => {
    if (!rejectModal) return;
    if (rejectReason.trim().length < 5) {
      showToast({ variant: 'warning', title: 'Isi alasan penolakan minimal 5 karakter' });
      return;
    }
    setBusyId(rejectModal.id);
    try {
      if (rejectModal.kind === 'mitra') {
        await adminService.verifyPokdarwis(rejectModal.id, 'ditolak', rejectReason.trim());
      } else if (rejectModal.kind === 'pemandu') {
        await adminService.verifyGuide(rejectModal.id, 'ditolak', rejectReason.trim());
      } else {
        await adminService.processPayout(rejectModal.id, 'ditolak', rejectReason.trim());
      }
      showToast({ variant: 'info', title: `${rejectModal.name} ditolak` });
      setRejectModal(null);
      setRejectReason('');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="flex flex-1 flex-col bg-canvas pb-8">
      <TopBar
        title="Verifikasi & Pencairan"
        subtitle="Mitra Pokdarwis, Pemandu & Dana Senin"
        onBack={safeBack}
      />

      <div className="space-y-4 px-4">
        <SegmentedControl<'mitra' | 'pemandu' | 'pencairan'>
          value={tab}
          onChange={setTab}
          options={[
            { value: 'mitra', label: 'Pokdarwis' },
            { value: 'pemandu', label: 'Pemandu' },
            { value: 'pencairan', label: 'Pencairan' },
          ]}
        />

        {tab === 'mitra' && (
          <div className="space-y-3">
            {pokdarwis.map((item) => (
              <Card key={item.id} padding="md" className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-body font-bold text-ink">{item.name}</h3>
                    <p className="text-caption text-muted">
                      {item.village}, {item.regency} · Koordinator: {item.coordinatorName}
                    </p>
                    <p className="text-caption text-muted">
                      {item.bankName} {item.bankAccountNumber}
                    </p>
                  </div>
                  <Badge
                    variant={
                      item.verificationStatus === 'disetujui'
                        ? 'success'
                        : item.verificationStatus === 'ditolak'
                          ? 'danger'
                          : 'warning'
                    }
                  >
                    {item.verificationStatus}
                  </Badge>
                </div>

                {item.rejectedReason && (
                  <p className="text-caption text-status-dangerText">
                    Alasan tolak: {item.rejectedReason}
                  </p>
                )}

                {item.verificationStatus === 'pending' && (
                  <div className="grid grid-cols-2 gap-2 border-t border-line pt-3">
                    <Button
                      size="sm"
                      variant="danger"
                      leftIcon={<X className="h-4 w-4" />}
                      onClick={() =>
                        setRejectModal({ kind: 'mitra', id: item.id, name: item.name })
                      }
                    >
                      Tolak
                    </Button>
                    <Button
                      size="sm"
                      loading={busyId === item.id}
                      leftIcon={<Check className="h-4 w-4" />}
                      onClick={() => void handleApprove('mitra', item.id)}
                    >
                      Setujui
                    </Button>
                  </div>
                )}
              </Card>
            ))}
          </div>
        )}

        {tab === 'pemandu' && (
          <div className="space-y-3">
            {guides.map((g) => (
              <Card key={g.id} padding="md" className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <img
                      src={g.avatarUrl}
                      alt={g.name}
                      className="h-11 w-11 shrink-0 rounded-full object-cover"
                    />
                    <div className="min-w-0">
                      <h3 className="truncate text-label font-bold text-ink">{g.name}</h3>
                      <p className="truncate text-caption text-muted">
                        {g.regency} · {g.languages.join(', ')}
                      </p>
                    </div>
                  </div>
                  <Badge
                    variant={
                      g.verificationStatus === 'disetujui'
                        ? 'success'
                        : g.verificationStatus === 'ditolak'
                          ? 'danger'
                          : 'warning'
                    }
                  >
                    {g.verificationStatus}
                  </Badge>
                </div>

                {g.rejectedReason && (
                  <p className="text-caption text-status-dangerText">
                    Alasan tolak: {g.rejectedReason}
                  </p>
                )}

                {g.verificationStatus === 'pending' && (
                  <div className="grid grid-cols-2 gap-2 border-t border-line pt-3">
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => setRejectModal({ kind: 'pemandu', id: g.id, name: g.name })}
                    >
                      Tolak
                    </Button>
                    <Button
                      size="sm"
                      loading={busyId === g.id}
                      onClick={() => void handleApprove('pemandu', g.id)}
                    >
                      Setujui
                    </Button>
                  </div>
                )}
              </Card>
            ))}
          </div>
        )}

        {tab === 'pencairan' && (
          <div className="space-y-3">
            {payouts.map((pay) => (
              <Card key={pay.id} padding="md" className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-body font-bold text-ink">{pay.pokdarwisName}</h3>
                    <p className="text-caption text-muted">
                      Periode {pay.periodLabel} · Cair {formatDateId(pay.scheduledMonday, 'd MMM')}
                    </p>
                    <p className="mt-1 text-label font-bold tabular-nums text-ocean">
                      Bersih: {formatRupiah(pay.netAmount)}{' '}
                      <span className="text-caption font-normal text-muted">
                        (dari {formatRupiah(pay.grossAmount)})
                      </span>
                    </p>
                  </div>
                  <Badge
                    variant={
                      pay.status === 'disetujui'
                        ? 'success'
                        : pay.status === 'ditolak'
                          ? 'danger'
                          : 'warning'
                    }
                  >
                    {pay.status}
                  </Badge>
                </div>

                {pay.adminNote && (
                  <p className="text-caption text-muted">Catatan: {pay.adminNote}</p>
                )}

                {pay.status === 'menunggu' && (
                  <div className="grid grid-cols-2 gap-2 border-t border-line pt-3">
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() =>
                        setRejectModal({
                          kind: 'pencairan',
                          id: pay.id,
                          name: pay.pokdarwisName,
                        })
                      }
                    >
                      Tolak
                    </Button>
                    <Button
                      size="sm"
                      loading={busyId === pay.id}
                      onClick={() => void handleApprove('pencairan', pay.id)}
                    >
                      Setujui Cair
                    </Button>
                  </div>
                )}
              </Card>
            ))}
          </div>
        )}
      </div>

      <Modal
        open={Boolean(rejectModal)}
        onClose={() => setRejectModal(null)}
        title={`Tolak ${rejectModal?.name ?? ''}`}
        footer={
          <div className="flex gap-2">
            <Button variant="outline" fullWidth onClick={() => setRejectModal(null)}>
              Batal
            </Button>
            <Button
              variant="danger"
              fullWidth
              loading={busyId === rejectModal?.id}
              onClick={() => void handleConfirmReject()}
            >
              Konfirmasi Tolak
            </Button>
          </div>
        }
      >
        <Input
          label="Alasan Penolakan"
          value={rejectReason}
          onChange={(e) => setRejectReason(e.target.value)}
          placeholder="Contoh: Nomor rekening belum atas nama kas Pokdarwis"
        />
      </Modal>
    </div>
  );
}
