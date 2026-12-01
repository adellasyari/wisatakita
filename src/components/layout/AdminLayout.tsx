import { TabBar, type TabBarItem } from '@/components/ui';
import { BarChart3, MapPin, ShieldAlert, ShieldCheck, SlidersHorizontal } from 'lucide-react';
import { Outlet } from 'react-router-dom';

const ADMIN_TABS: TabBarItem[] = [
  {
    to: '/admin',
    label: 'Ringkasan',
    icon: <BarChart3 className="h-5 w-5" strokeWidth={1.5} />,
    end: true,
  },
  {
    to: '/admin/destinasi',
    label: 'Destinasi',
    icon: <MapPin className="h-5 w-5" strokeWidth={1.5} />,
  },
  {
    to: '/admin/verifikasi',
    label: 'Verifikasi',
    icon: <ShieldCheck className="h-5 w-5" strokeWidth={1.5} />,
  },
  {
    to: '/admin/moderasi',
    label: 'Moderasi',
    icon: <ShieldAlert className="h-5 w-5" strokeWidth={1.5} />,
  },
  {
    to: '/admin/pengaturan',
    label: 'Lainnya',
    icon: <SlidersHorizontal className="h-5 w-5" strokeWidth={1.5} />,
  },
];

export function AdminLayout() {
  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <main className="flex-1 overflow-y-auto no-scrollbar">
        <Outlet />
      </main>
      <TabBar items={ADMIN_TABS} />
    </div>
  );
}
