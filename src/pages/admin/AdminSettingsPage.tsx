import { Badge, Button, Card, Input, Toggle, TopBar } from '@/components/ui';
import { useSafeBack } from '@/hooks/useSafeBack';
import { authService } from '@/services';
import { useAppStore } from '@/store/useAppStore';
import { useToastStore } from '@/store/useToastStore';
import type { PaymentMethod } from '@/types';
import { LogOut, RotateCcw, Save } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

export function AdminSettingsPage() {
  const navigate = useNavigate();
  const safeBack = useSafeBack('/admin');
  const showToast = useToastStore((s) => s.showToast);

  const users = useAppStore((s) => s.users);
  const setUsers = useAppStore((s) => s.setUsers);
  const settings = useAppStore((s) => s.settings);
  const setSettings = useAppStore((s) => s.setSettings);
  const resetAllSeedData = useAppStore((s) => s.resetAllSeedData);

  const [commissionPct, setCommissionPct] = useState(
    String(Math.round(settings.commissionRate * 100)),
  );
  const [thresholdCount, setThresholdCount] = useState(String(settings.extortionThresholdCount));

  const toggleMethod = (method: PaymentMethod, enabled: boolean) => {
    const next = enabled
      ? Array.from(new Set([...settings.enabledPaymentMethods, method]))
      : settings.enabledPaymentMethods.filter((m) => m !== method);
    if (next.length === 0) {
      showToast({ variant: 'warning', title: 'Minimal satu metode bayar harus aktif' });
      return;
    }
    setSettings({ ...settings, enabledPaymentMethods: next });
  };

  const handleSaveSettings = () => {
    const rate = Math.max(1, Math.min(30, Number(commissionPct) || 10)) / 100;
    const threshold = Math.max(1, Number(thresholdCount) || 3);
    setSettings({
      ...settings,
      commissionRate: rate,
      extortionThresholdCount: threshold,
    });
    showToast({ variant: 'success', title: 'Pengaturan Platform Disimpan' });
  };

  const toggleUserPremium = (userId: string) => {
    setUsers(users.map((u) => (u.id === userId ? { ...u, isPremium: !u.isPremium } : u)));
    showToast({ variant: 'info', title: 'Status Premium pengguna diperbarui' });
  };

  const handleLogout = async () => {
    await authService.logout();
    navigate('/masuk', { replace: true });
  };

  return (
    <div className="flex flex-1 flex-col bg-canvas pb-8">
      <TopBar title="Pengaturan & Pengguna" onBack={safeBack} />

      <div className="space-y-5 px-4">
        {/* Platform Rules */}
        <Card padding="md" className="space-y-4">
          <h2 className="text-subtitle font-bold text-ink">Tarif & Kebijakan Platform</h2>
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Komisi Platform (%)"
              type="number"
              value={commissionPct}
              onChange={(e) => setCommissionPct(e.target.value)}
            />
            <Input
              label="Ambang Pungli Badge"
              type="number"
              value={thresholdCount}
              onChange={(e) => setThresholdCount(e.target.value)}
            />
          </div>

          <div className="space-y-3 border-t border-line pt-3">
            <p className="text-label font-semibold text-ink">Metode Pembayaran Aktif</p>
            <Toggle
              label="QRIS (Biaya Layanan Rp0)"
              checked={settings.enabledPaymentMethods.includes('qris')}
              onChange={(val) => toggleMethod('qris', val)}
            />
            <Toggle
              label="E-Wallet (GoPay / OVO / DANA)"
              checked={settings.enabledPaymentMethods.includes('ewallet')}
              onChange={(val) => toggleMethod('ewallet', val)}
            />
            <Toggle
              label="Virtual Account Bank"
              checked={settings.enabledPaymentMethods.includes('va_bank')}
              onChange={(val) => toggleMethod('va_bank', val)}
            />
          </div>

          <Button
            fullWidth
            leftIcon={<Save className="h-4 w-4" strokeWidth={1.5} />}
            onClick={handleSaveSettings}
          >
            Simpan Pengaturan
          </Button>
        </Card>

        {/* Users & Premium */}
        <section className="space-y-2.5">
          <h2 className="text-subtitle font-bold text-ink">Pengguna & Langganan Premium</h2>
          <Card padding="none" className="divide-y divide-line overflow-hidden">
            {users.map((u) => (
              <div key={u.id} className="flex items-center justify-between gap-2 px-4 py-3">
                <div className="min-w-0">
                  <p className="truncate text-label font-bold text-ink">{u.name}</p>
                  <p className="truncate text-caption text-muted">
                    {u.email} · <span className="capitalize">{u.role}</span>
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Badge variant={u.isPremium ? 'success' : 'neutral'}>
                    {u.isPremium ? 'Premium' : 'Gratis'}
                  </Badge>
                  <Button size="sm" variant="outline" onClick={() => toggleUserPremium(u.id)}>
                    Ubah
                  </Button>
                </div>
              </div>
            ))}
          </Card>
        </section>

        {/* Reset & Logout */}
        <div className="space-y-2">
          <Button
            variant="secondary"
            fullWidth
            leftIcon={<RotateCcw className="h-4 w-4" strokeWidth={1.5} />}
            onClick={() => {
              resetAllSeedData();
              showToast({ variant: 'info', title: 'Seluruh Data Demo Direset ke Awal' });
            }}
          >
            Reset Semua Data Seed
          </Button>
          <Button
            variant="danger"
            fullWidth
            leftIcon={<LogOut className="h-4 w-4" strokeWidth={1.5} />}
            onClick={() => void handleLogout()}
          >
            Keluar dari Akun Admin
          </Button>
        </div>
      </div>
    </div>
  );
}
