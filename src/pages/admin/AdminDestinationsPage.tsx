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
import { formatCategoryLabel, formatRupiah } from '@/lib/format';
import { useAppStore } from '@/store/useAppStore';
import { useToastStore } from '@/store/useToastStore';
import type { Destination, DestinationCategory } from '@/types';
import { Edit3, Plus, Search, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';

export function AdminDestinationsPage() {
  const safeBack = useSafeBack('/admin');
  const showToast = useToastStore((s) => s.showToast);
  const destinations = useAppStore((s) => s.destinations);
  const setDestinations = useAppStore((s) => s.setDestinations);
  const pokdarwis = useAppStore((s) => s.pokdarwis);

  const [query, setQuery] = useState('');
  const [statusTab, setStatusTab] = useState<'semua' | 'tayang' | 'draf'>('semua');
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Form fields
  const [name, setName] = useState('');
  const [regency, setRegency] = useState('Kab. Malang');
  const [district, setDistrict] = useState('');
  const [category, setCategory] = useState<DestinationCategory>('pantai_rintisan');
  const [htmWeekday, setHtmWeekday] = useState('15000');
  const [dailyQuota, setDailyQuota] = useState('200');
  const [pokdarwisId, setPokdarwisId] = useState(pokdarwis[0]?.id ?? 'pok-1');
  const [accessSummary, setAccessSummary] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return destinations.filter((d) => {
      if (statusTab !== 'semua' && d.status !== statusTab) return false;
      if (q && !d.name.toLowerCase().includes(q) && !d.regency.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [destinations, query, statusTab]);

  const openNew = () => {
    setEditingId(null);
    setName('');
    setRegency('Kab. Malang');
    setDistrict('');
    setCategory('pantai_rintisan');
    setHtmWeekday('15000');
    setDailyQuota('200');
    setPokdarwisId(pokdarwis[0]?.id ?? 'pok-1');
    setAccessSummary('');
    setEditorOpen(true);
  };

  const openEdit = (dest: Destination) => {
    setEditingId(dest.id);
    setName(dest.name);
    setRegency(dest.regency);
    setDistrict(dest.district);
    setCategory(dest.category);
    setHtmWeekday(String(dest.htm.weekday));
    setDailyQuota(String(dest.dailyQuota));
    setPokdarwisId(dest.pokdarwisId);
    setAccessSummary(dest.accessSummary);
    setEditorOpen(true);
  };

  const handleSave = () => {
    if (name.trim().length < 3 || !district.trim()) {
      showToast({ variant: 'warning', title: 'Lengkapi nama destinasi dan kecamatan' });
      return;
    }

    const parsedHtm = Number(htmWeekday.replace(/\D/g, '')) || 15000;
    const parsedQuota = Number(dailyQuota.replace(/\D/g, '')) || 200;

    if (editingId) {
      setDestinations(
        destinations.map((d) =>
          d.id === editingId
            ? {
                ...d,
                name: name.trim(),
                regency: regency.trim(),
                district: district.trim(),
                category,
                dailyQuota: parsedQuota,
                pokdarwisId,
                accessSummary: accessSummary.trim() || d.accessSummary,
                htm: {
                  ...d.htm,
                  weekday: parsedHtm,
                  weekend: parsedHtm + 5000,
                  updatedAt: new Date().toISOString(),
                },
              }
            : d,
        ),
      );
      showToast({ variant: 'success', title: 'Destinasi Diperbarui' });
    } else {
      const created: Destination = {
        id: `dest-${Date.now()}`,
        slug: name.trim().toLowerCase().replace(/\s+/g, '-'),
        name: name.trim(),
        regency: regency.trim(),
        district: district.trim(),
        category,
        description: `Destinasi rintisan di ${district.trim()}, ${regency.trim()} yang dikelola bersama Pokdarwis.`,
        accessSummary:
          accessSummary.trim() ||
          'Sekitar 1 jam dari pusat kota. Sebagian jalur berupa jalan desa.',
        coordinates: { lat: -8.25, lng: 112.75 },
        htm: {
          weekday: parsedHtm,
          weekend: parsedHtm + 5000,
          parkingMotor: 5000,
          parkingCar: 10000,
          updatedAt: new Date().toISOString(),
          updatedByName: 'Admin WisataKita',
        },
        operationalHours: { open: '07:00', close: '17:00' },
        isPartnerOpenOverride: true,
        dailyQuota: parsedQuota,
        pokdarwisId,
        roadDifficulty: 'sedang',
        roadSegments: [],
        blankSpotPoints: [],
        culturalTrivia: [],
        images: [
          'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=900&q=80',
        ],
        rating: 4.5,
        reviewCount: 0,
        bebasPungliPercentage: 100,
        extortionReportCount: 0,
        status: 'tayang',
        verifiedToday: true,
      };
      setDestinations([created, ...destinations]);
      showToast({ variant: 'success', title: 'Destinasi Baru Ditambahkan' });
    }
    setEditorOpen(false);
  };

  const togglePublishStatus = (dest: Destination) => {
    const nextStatus = dest.status === 'tayang' ? 'draf' : 'tayang';
    setDestinations(destinations.map((d) => (d.id === dest.id ? { ...d, status: nextStatus } : d)));
    showToast({
      variant: 'info',
      title: `${dest.name} diubah ke ${nextStatus.toUpperCase()}`,
    });
  };

  const handleDelete = (id: string, title: string) => {
    setDestinations(destinations.filter((d) => d.id !== id));
    showToast({ variant: 'info', title: `${title} dihapus` });
  };

  return (
    <div className="flex flex-1 flex-col bg-canvas pb-8">
      <TopBar
        title="Kelola Destinasi"
        onBack={safeBack}
        rightSlot={
          <Button
            size="sm"
            leftIcon={<Plus className="h-4 w-4" strokeWidth={1.5} />}
            onClick={openNew}
          >
            Tambah
          </Button>
        }
      />

      <div className="space-y-3 px-4">
        <Input
          placeholder="Cari nama wisata atau kabupaten..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          leftIcon={<Search className="h-4 w-4" strokeWidth={1.5} />}
        />

        <SegmentedControl<'semua' | 'tayang' | 'draf'>
          value={statusTab}
          onChange={setStatusTab}
          options={[
            { value: 'semua', label: `Semua (${destinations.length})` },
            { value: 'tayang', label: 'Tayang' },
            { value: 'draf', label: 'Draf' },
          ]}
        />

        <div className="space-y-2.5 pt-1">
          {filtered.map((dest) => (
            <Card key={dest.id} padding="md" className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-body font-bold text-ink">{dest.name}</h3>
                  <p className="text-caption text-muted">
                    {formatCategoryLabel(dest.category)} · {dest.regency}
                  </p>
                </div>
                <Badge variant={dest.status === 'tayang' ? 'success' : 'neutral'}>
                  {dest.status === 'tayang' ? 'Tayang' : 'Draf'}
                </Badge>
              </div>

              <div className="flex items-center justify-between border-t border-line pt-2.5">
                <span className="text-label font-bold text-ocean">
                  HTM {formatRupiah(dest.htm.weekday)}
                </span>
                <div className="flex items-center gap-1.5">
                  <Button size="sm" variant="secondary" onClick={() => togglePublishStatus(dest)}>
                    {dest.status === 'tayang' ? 'Jadikan Draf' : 'Tayangkan'}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => openEdit(dest)}
                    aria-label={`Edit ${dest.name}`}
                  >
                    <Edit3 className="h-4 w-4" strokeWidth={1.5} />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => handleDelete(dest.id, dest.name)}
                    aria-label={`Hapus ${dest.name}`}
                  >
                    <Trash2 className="h-4 w-4 text-status-dangerText" strokeWidth={1.5} />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </div>

      <BottomSheet
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        title={editingId ? 'Edit Destinasi' : 'Tambah Destinasi Baru'}
        footer={
          <Button fullWidth onClick={handleSave}>
            Simpan Destinasi
          </Button>
        }
      >
        <div className="space-y-3.5">
          <Input label="Nama Destinasi" value={name} onChange={(e) => setName(e.target.value)} />
          <div className="grid grid-cols-2 gap-2.5">
            <Input
              label="Kabupaten/Kota"
              value={regency}
              onChange={(e) => setRegency(e.target.value)}
            />
            <Input
              label="Kecamatan"
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
            />
          </div>
          <Select
            label="Kategori"
            value={category}
            onChange={(e) => setCategory(e.target.value as DestinationCategory)}
            options={[
              { value: 'pantai_rintisan', label: 'Pantai Rintisan' },
              { value: 'air_terjun', label: 'Air Terjun' },
              { value: 'desa_wisata', label: 'Desa Wisata' },
              { value: 'pegunungan', label: 'Pegunungan' },
              { value: 'goa_karst', label: 'Goa & Karst' },
            ]}
          />
          <div className="grid grid-cols-2 gap-2.5">
            <Input
              label="HTM Hari Biasa (Rp)"
              type="number"
              value={htmWeekday}
              onChange={(e) => setHtmWeekday(e.target.value)}
            />
            <Input
              label="Kuota Harian"
              type="number"
              value={dailyQuota}
              onChange={(e) => setDailyQuota(e.target.value)}
            />
          </div>
          <Select
            label="Pengelola Pokdarwis"
            value={pokdarwisId}
            onChange={(e) => setPokdarwisId(e.target.value)}
            options={pokdarwis.map((p) => ({ value: p.id, label: p.name }))}
          />
          <Input
            label="Ringkasan Kondisi Akses"
            value={accessSummary}
            onChange={(e) => setAccessSummary(e.target.value)}
            placeholder="Estimasi waktu tempuh dan kondisi jalan akhir"
          />
        </div>
      </BottomSheet>
    </div>
  );
}
