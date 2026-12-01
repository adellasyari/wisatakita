import { isSubscriptionActiveNow } from '@/lib/trustUtils';
import { useAppStore } from '@/store/useAppStore';
import { useAuthStore } from '@/store/useAuthStore';
import type { SubscriptionRecord } from '@/types';
import { useMemo } from 'react';

export interface PremiumAccessState {
  isPremium: boolean;
  subscription: SubscriptionRecord;
  canAccessOfflineMapDetail: boolean;
  canAccessPriorityGuides: boolean;
  canReceiveWeatherAlerts: boolean;
  canAccessExclusiveContent: boolean;
}

/**
 * Hook tunggal penentu hak akses fitur WisataKita Premium di seluruh aplikasi.
 */
export function usePremium(): PremiumAccessState {
  const user = useAuthStore((s) => s.currentUser);
  const subscriptionsByUserId = useAppStore((s) => s.subscriptionsByUserId);

  return useMemo(() => {
    const userId = user?.id ?? 'usr-wisatawan-1';
    const fallbackSub: SubscriptionRecord = {
      userId,
      status: user?.isPremium ? 'aktif' : 'gratis',
      planName: 'WisataKita Premium',
      pricePerMonth: 25000,
      endDate: user?.premiumUntil,
      invoices: [],
    };
    const subscription = subscriptionsByUserId[userId] ?? fallbackSub;
    const isPremium = isSubscriptionActiveNow(subscription) || Boolean(user?.isPremium);

    return {
      isPremium,
      subscription,
      canAccessOfflineMapDetail: isPremium,
      canAccessPriorityGuides: isPremium,
      canReceiveWeatherAlerts: isPremium,
      canAccessExclusiveContent: isPremium,
    };
  }, [subscriptionsByUserId, user?.id, user?.isPremium, user?.premiumUntil]);
}
