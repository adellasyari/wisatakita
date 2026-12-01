import { useAuthStore } from '@/store/useAuthStore';
import type { UserRole } from '@/types';
import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';

const ROLE_HOME: Record<UserRole, string> = {
  wisatawan: '/beranda',
  mitra: '/mitra',
  admin: '/admin',
};

function getHomePathForUser(user: ReturnType<typeof useAuthStore.getState>['currentUser']): string {
  if (!user) return '/masuk';
  if (
    user.role === 'mitra' &&
    (user.verificationStatus === 'pending' || user.verificationStatus === 'ditolak')
  ) {
    return '/mitra/menunggu-verifikasi';
  }
  return ROLE_HOME[user.role];
}

export interface RoleGuardProps {
  allowedRole: UserRole;
  allowPendingMitra?: boolean;
  children: ReactNode;
}

export function RoleGuard({ allowedRole, allowPendingMitra = false, children }: RoleGuardProps) {
  const currentUser = useAuthStore((s) => s.currentUser);

  if (!currentUser) {
    return <Navigate to="/masuk" replace />;
  }

  if (currentUser.role !== allowedRole) {
    return <Navigate to={getHomePathForUser(currentUser)} replace />;
  }

  if (
    allowedRole === 'mitra' &&
    !allowPendingMitra &&
    (currentUser.verificationStatus === 'pending' ||
      currentUser.verificationStatus === 'ditolak')
  ) {
    return <Navigate to="/mitra/menunggu-verifikasi" replace />;
  }

  return <>{children}</>;
}

export function PublicOnlyGuard({ children }: { children: ReactNode }) {
  const currentUser = useAuthStore((s) => s.currentUser);

  if (currentUser) {
    return <Navigate to={getHomePathForUser(currentUser)} replace />;
  }

  return <>{children}</>;
}

export function RootRedirect() {
  const currentUser = useAuthStore((s) => s.currentUser);
  const hasSeenSplash = useAuthStore((s) => s.hasSeenSplash);
  const hasSeenOnboarding = useAuthStore((s) => s.hasSeenOnboarding);

  if (!hasSeenSplash) {
    return <Navigate to="/splash" replace />;
  }

  if (!currentUser) {
    return <Navigate to={hasSeenOnboarding ? '/masuk' : '/onboarding'} replace />;
  }

  if (
    currentUser.role === 'wisatawan' &&
    currentUser.preferences &&
    !currentUser.preferences.completed
  ) {
    return <Navigate to="/personalisasi" replace />;
  }

  return <Navigate to={getHomePathForUser(currentUser)} replace />;
}
