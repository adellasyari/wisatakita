import { TabBar, type TabBarItem } from '@/components/ui';
import { Compass, Home, Ticket, User, Users } from 'lucide-react';
import { Outlet } from 'react-router-dom';

const WISATAWAN_TABS: TabBarItem[] = [
  {
    to: '/beranda',
    label: 'Beranda',
    icon: <Home className="h-5 w-5" strokeWidth={1.5} />,
    end: true,
  },
  {
    to: '/pemandu',
    label: 'Pemandu',
    icon: <Users className="h-5 w-5" strokeWidth={1.5} />,
  },
  {
    to: '/tiket',
    label: 'Tiket',
    icon: <Ticket className="h-5 w-5" strokeWidth={1.5} />,
  },
  {
    to: '/komunitas',
    label: 'Komunitas',
    icon: <Compass className="h-5 w-5" strokeWidth={1.5} />,
  },
  {
    to: '/profil',
    label: 'Profil',
    icon: <User className="h-5 w-5" strokeWidth={1.5} />,
  },
];

export function WisatawanLayout() {
  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <main className="flex-1 overflow-y-auto no-scrollbar">
        <Outlet />
      </main>
      <TabBar items={WISATAWAN_TABS} />
    </div>
  );
}
