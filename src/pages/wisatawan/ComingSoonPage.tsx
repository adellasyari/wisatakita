import { EmptyState, TopBar } from '@/components/ui';
import { useScrollCollapse } from '@/hooks/useScrollCollapse';
import { Clock } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export interface ComingSoonPageProps {
  title: string;
  subtitle: string;
  description: string;
  showBack?: boolean;
}

export function ComingSoonPage({
  title,
  subtitle,
  description,
  showBack = false,
}: ComingSoonPageProps) {
  const navigate = useNavigate();
  const { collapsed, handleScroll } = useScrollCollapse(20);

  return (
    <div className="flex flex-1 flex-col overflow-hidden bg-canvas">
      <TopBar
        title={title}
        subtitle={subtitle}
        collapsed={collapsed}
        onBack={showBack ? () => navigate(-1) : undefined}
      />
      <div onScroll={handleScroll} className="flex-1 overflow-y-auto px-4 pt-4 pb-8 no-scrollbar">
        <EmptyState
          icon={<Clock className="h-6 w-6" strokeWidth={1.5} />}
          title="Segera hadir"
          description={description}
          actionLabel="Kembali ke Beranda"
          onAction={() => navigate('/beranda')}
        />
      </div>
    </div>
  );
}

