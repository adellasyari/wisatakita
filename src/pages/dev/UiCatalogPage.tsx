import {
  Badge,
  BottomSheet,
  Button,
  Card,
  Chip,
  EmptyState,
  ErrorState,
  IconButton,
  Input,
  Modal,
  QRCard,
  RatingStars,
  SegmentedControl,
  Select,
  Skeleton,
  Stepper,
  TabBar,
  Toggle,
  TopBar,
} from '@/components/ui';
import { useAsync } from '@/hooks/useAsync';
import { useSafeBack } from '@/hooks/useSafeBack';
import { useScrollCollapse } from '@/hooks/useScrollCollapse';
import { destinationService } from '@/services';
import { useToastStore } from '@/store/useToastStore';
import {
  Bell,
  Compass,
  Filter,
  Home,
  MapPin,
  Search,
  ShieldCheck,
  Ticket,
  User,
  WifiOff,
} from 'lucide-react';
import { useState } from 'react';

export function UiCatalogPage() {
  const safeBack = useSafeBack('/dev/flows');
  const showToast = useToastStore((s) => s.showToast);
  const { collapsed, handleScroll } = useScrollCollapse(24);

  const [selectedChip, setSelectedChip] = useState('semua');
  const [segmentValue, setSegmentValue] = useState<'daftar' | 'peta'>('daftar');
  const [toggleOn, setToggleOn] = useState(true);
  const [mitraToggleOn, setMitraToggleOn] = useState(false);
  const [stepperCount, setStepperCount] = useState(2);
  const [rating, setRating] = useState(4);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectValue, setSelectValue] = useState('malang');

  const asyncTest = useAsync(
    (shouldFail: boolean) => destinationService.list({ forceError: shouldFail }),
    null,
  );

  return (
    <div className="flex flex-1 flex-col overflow-hidden bg-canvas">
      <TopBar
        title="Katalog UI"
        subtitle="Sistem desain Skandinavia WisataKita"
        collapsed={collapsed}
        onBack={safeBack}
        rightSlot={
          <IconButton
            label="Notifikasi"
            badgeCount={2}
            onClick={() =>
              showToast({
                variant: 'info',
                title: 'HTM Diperbarui',
                description: 'Pantai Banyu Anjlok terverifikasi Rp15.000 pagi ini.',
              })
            }
          >
            <Bell className="h-5 w-5" strokeWidth={1.5} />
          </IconButton>
        }
      />

      <div
        onScroll={handleScroll}
        className="flex-1 space-y-7 overflow-y-auto px-4 pb-10 no-scrollbar"
      >
        <Card variant="editorial" padding="md">
          <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-ocean">
            Standar Visual & Aksesibilitas
          </p>
          <p className="mt-1 text-label text-ink">
            Target sentuh minimal 44px (52px untuk Mitra), radius 16/12/24, dan kontras teks AA di
            atas kanvas <code className="font-mono text-caption text-ocean">#F8FAFC</code>.
          </p>
        </Card>

        <section className="space-y-3">
          <h2 className="text-subtitle font-bold text-ink">Aksi & Tombol</h2>
          <div className="flex flex-wrap gap-2">
            <Button variant="primary">Pesan Tiket</Button>
            <Button variant="secondary">Lihat Rute</Button>
            <Button variant="outline">Batal</Button>
            <Button variant="ghost">Lewati</Button>
            <Button variant="danger">Tolak</Button>
            <Button variant="primary" loading>
              Memproses
            </Button>
            <Button variant="primary" disabled>
              Nonaktif
            </Button>
          </div>
          <Button variant="primary" size="mitra" fullWidth>
            Aksi Utama Mitra (52px)
          </Button>
          <div className="flex items-center gap-3">
            <IconButton label="Cari" variant="surface">
              <Search className="h-5 w-5" strokeWidth={1.5} />
            </IconButton>
            <IconButton label="Filter" variant="ice">
              <Filter className="h-5 w-5" strokeWidth={1.5} />
            </IconButton>
            <IconButton label="Lokasi" variant="ocean">
              <MapPin className="h-5 w-5" strokeWidth={1.5} />
            </IconButton>
            <IconButton label="Notifikasi Mitra" variant="surface" size="mitra" badgeCount={5}>
              <Bell className="h-6 w-6" strokeWidth={1.5} />
            </IconButton>
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-subtitle font-bold text-ink">Badge & Filter Chip</h2>
          <div className="flex flex-wrap gap-2">
            <Badge variant="success" icon={<ShieldCheck className="h-3 w-3" strokeWidth={1.5} />}>
              Bebas Pungli 96%
            </Badge>
            <Badge variant="ice" icon={<WifiOff className="h-3 w-3" strokeWidth={1.5} />}>
              Siap Offline
            </Badge>
            <Badge variant="warning">Makadam 4 km</Badge>
            <Badge variant="danger">Gelombang Tinggi</Badge>
            <Badge variant="neutral">Draf</Badge>
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
            {[
              { id: 'semua', label: 'Semua' },
              { id: 'air_terjun', label: 'Air Terjun' },
              { id: 'pantai', label: 'Pantai Rintisan' },
              { id: 'bebas_pungli', label: 'Bebas Pungli' },
            ].map((chip) => (
              <Chip
                key={chip.id}
                selected={selectedChip === chip.id}
                onClick={() => setSelectedChip(chip.id)}
              >
                {chip.label}
              </Chip>
            ))}
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-subtitle font-bold text-ink">Kontrol Formulir</h2>
          <Card className="space-y-4">
            <Input
              label="Cari Destinasi"
              placeholder="Contoh: Kapas Biru, Lumajang"
              leftIcon={<Search className="h-4 w-4" strokeWidth={1.5} />}
              hint="Mendukung pencarian nama wisata atau kabupaten"
            />
            <Input label="Validasi Email" defaultValue="budi@" error="Alamat email belum lengkap" />
            <Select
              label="Kabupaten / Kota"
              value={selectValue}
              onChange={(e) => setSelectValue(e.target.value)}
              options={[
                { value: 'malang', label: 'Kab. Malang' },
                { value: 'lumajang', label: 'Kab. Lumajang' },
                { value: 'banyuwangi', label: 'Kab. Banyuwangi' },
                { value: 'pacitan', label: 'Kab. Pacitan' },
              ]}
            />
            <SegmentedControl<'daftar' | 'peta'>
              value={segmentValue}
              onChange={setSegmentValue}
              options={[
                { value: 'daftar', label: 'Daftar' },
                { value: 'peta', label: 'Peta Rute' },
              ]}
            />
            <Toggle
              label="Sertakan Pemandu Lokal"
              description="Tarif transparan langsung ke pemandu desa"
              checked={toggleOn}
              onChange={setToggleOn}
            />
            <Toggle
              size="mitra"
              label="Status Wisata Hari Ini"
              description="Saklar besar khusus Mitra Pokdarwis"
              checked={mitraToggleOn}
              onChange={setMitraToggleOn}
            />
            <Stepper label="Jumlah Pengunjung" value={stepperCount} onChange={setStepperCount} />
            <div className="flex items-center justify-between">
              <span className="text-label font-semibold text-ink">Penilaian</span>
              <RatingStars value={rating} onChange={setRating} size="lg" />
            </div>
          </Card>
        </section>

        <section className="space-y-3">
          <h2 className="text-subtitle font-bold text-ink">Sheet, Modal & Toast</h2>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="secondary" onClick={() => setSheetOpen(true)}>
              Buka BottomSheet
            </Button>
            <Button variant="outline" onClick={() => setModalOpen(true)}>
              Buka Modal
            </Button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                showToast({
                  variant: 'success',
                  title: 'Tiket Tervalidasi',
                  description: 'Kode WK-842910 dikonfirmasi masuk.',
                })
              }
            >
              Toast Sukses
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                showToast({
                  variant: 'warning',
                  title: 'Blank Spot Sinyal',
                  description: 'Simpan peta offline sebelum melewati Dampit.',
                })
              }
            >
              Toast Peringatan
            </Button>
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-subtitle font-bold text-ink">E-Ticket Offline (QRCard)</h2>
          <QRCard
            code="WK-842910"
            destinationName="Pantai Banyu Anjlok"
            visitDate="2026-11-29"
            visitorCount={2}
            visitorName="Raka Pratama"
            totalPaid={209000}
            offlineReady
          />
        </section>

        <section className="space-y-3">
          <h2 className="text-subtitle font-bold text-ink">Uji Layanan Async (300–900 ms)</h2>
          <Card className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <Button
                variant="primary"
                size="sm"
                loading={asyncTest.loading}
                onClick={() => void asyncTest.execute(false)}
              >
                Muat Sukses
              </Button>
              <Button
                variant="danger"
                size="sm"
                loading={asyncTest.loading}
                onClick={() => void asyncTest.execute(true)}
              >
                Simulasi Gagal
              </Button>
            </div>
            {asyncTest.loading && (
              <div className="space-y-2">
                <Skeleton className="h-5 w-2/3" />
                <Skeleton className="h-16 w-full" rounded="card" />
              </div>
            )}
            {!asyncTest.loading && asyncTest.error && (
              <ErrorState message={asyncTest.error} onRetry={() => void asyncTest.execute(false)} />
            )}
            {!asyncTest.loading && !asyncTest.error && asyncTest.data && (
              <p className="text-label font-medium text-status-successText">
                Berhasil memuat {asyncTest.data.length} destinasi Jawa Timur dari layanan mock.
              </p>
            )}
            {!asyncTest.loading && !asyncTest.error && !asyncTest.data && (
              <EmptyState
                icon={<Compass className="h-6 w-6" strokeWidth={1.5} />}
                title="Belum Ada Data Dimuat"
                description="Tekan Muat Sukses untuk menguji latensi acak 300–900 ms."
              />
            )}
          </Card>
        </section>

        <section className="space-y-3">
          <h2 className="text-subtitle font-bold text-ink">Pratinjau TabBar</h2>
          <div className="overflow-hidden rounded-card border border-line bg-surface">
            <TabBar
              items={[
                {
                  to: '/dev/ui',
                  label: 'Beranda',
                  icon: <Home className="h-5 w-5" strokeWidth={1.5} />,
                  end: true,
                },
                {
                  to: '/masuk',
                  label: 'Jelajah',
                  icon: <Search className="h-5 w-5" strokeWidth={1.5} />,
                },
                {
                  to: '/wisatawan/tiket',
                  label: 'Tiket',
                  icon: <Ticket className="h-5 w-5" strokeWidth={1.5} />,
                  badgeCount: 1,
                },
                {
                  to: '/wisatawan/profil',
                  label: 'Profil',
                  icon: <User className="h-5 w-5" strokeWidth={1.5} />,
                },
              ]}
            />
          </div>
        </section>
      </div>

      <BottomSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="Filter Destinasi"
        footer={
          <Button fullWidth onClick={() => setSheetOpen(false)}>
            Terapkan Filter
          </Button>
        }
      >
        <p className="text-label text-muted">
          Tarik pegangan atas ke bawah untuk menutup sheet, atau tekan tombol tutup.
        </p>
      </BottomSheet>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Aturan Pembatalan"
        footer={
          <div className="flex gap-2">
            <Button variant="outline" fullWidth onClick={() => setModalOpen(false)}>
              Tutup
            </Button>
            <Button fullWidth onClick={() => setModalOpen(false)}>
              Mengerti
            </Button>
          </div>
        }
      >
        <p className="text-label text-muted">
          Pembatalan maksimal H-1 mengembalikan 90% nominal tiket HTM ke metode pembayaran awal.
        </p>
      </Modal>
    </div>
  );
}
