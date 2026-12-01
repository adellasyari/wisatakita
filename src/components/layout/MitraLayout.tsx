import { TabBar, type TabBarItem } from '@/components/ui';
import { cn } from '@/lib/cn';
import { useAppStore } from '@/store/useAppStore';
import type { MitraFontScale } from '@/types';
import { ClipboardList, Home, QrCode, UserCircle } from 'lucide-react';
import { Outlet } from 'react-router-dom';

const MITRA_TABS: TabBarItem[] = [
  {
    to: '/mitra',
    label: 'Beranda',
    icon: <Home className="h-6 w-6" strokeWidth={1.75} />,
    end: true,
  },
  {
    to: '/mitra/scan',
    label: 'Tiket',
    icon: <QrCode className="h-6 w-6" strokeWidth={1.75} />,
  },
  {
    to: '/mitra/pesanan',
    label: 'Pesanan',
    icon: <ClipboardList className="h-6 w-6" strokeWidth={1.75} />,
  },
  {
    to: '/mitra/akun',
    label: 'Akun',
    icon: <UserCircle className="h-6 w-6" strokeWidth={1.75} />,
  },
];

const FONT_SCALE_CLASS: Record<MitraFontScale, string> = {
  normal: 'text-[16px]',
  besar: 'text-[18px]',
  sangat_besar: 'text-[20px]',
};

export function MitraLayout() {
  const fontScale = useAppStore((s) => s.mitraFontScale);

  return (
    <div className={cn('flex flex-1 flex-col overflow-hidden text-ink', FONT_SCALE_CLASS[fontScale])}>
      <main className="flex-1 overflow-y-auto no-scrollbar">
        <Outlet />
      </main>
      <TabBar items={MITRA_TABS} mitraSize />
    </div>
  );
}
