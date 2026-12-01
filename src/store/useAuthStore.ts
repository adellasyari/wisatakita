import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User, UserPreferences, UserRole } from '@/types';
import { DEMO_ACCOUNTS } from '@/data';

interface AuthState {
  currentUser: User | null;
  hasSeenSplash: boolean;
  hasSeenOnboarding: boolean;
  setHasSeenSplash: (seen: boolean) => void;
  setHasSeenOnboarding: (seen: boolean) => void;
  loginWithUser: (user: User) => void;
  loginDemo: (role: UserRole) => User;
  logout: () => void;
  resetSession: () => void;
  updateCurrentUser: (patch: Partial<User>) => void;
  updatePreferences: (preferences: UserPreferences) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      currentUser: null,
      hasSeenSplash: false,
      hasSeenOnboarding: false,
      setHasSeenSplash: (seen) => set({ hasSeenSplash: seen }),
      setHasSeenOnboarding: (seen) => set({ hasSeenOnboarding: seen }),
      loginWithUser: (user) => set({ currentUser: user }),
      loginDemo: (role) => {
        const match = DEMO_ACCOUNTS.find((account) => account.user.role === role);
        const user = match ? match.user : DEMO_ACCOUNTS[0]!.user;
        set({ currentUser: user, hasSeenOnboarding: true });
        return user;
      },
      logout: () => set({ currentUser: null }),
      resetSession: () =>
        set({
          currentUser: null,
          hasSeenSplash: false,
          hasSeenOnboarding: false,
        }),
      updateCurrentUser: (patch) =>
        set((state) => ({
          currentUser: state.currentUser ? { ...state.currentUser, ...patch } : null,
        })),
      updatePreferences: (preferences) =>
        set((state) => ({
          currentUser: state.currentUser ? { ...state.currentUser, preferences } : null,
        })),
    }),
    {
      name: 'wisatakita-auth-v1',
      partialize: (state) => ({
        currentUser: state.currentUser,
        hasSeenOnboarding: state.hasSeenOnboarding,
      }),
    },
  ),
);
