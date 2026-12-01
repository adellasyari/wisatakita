import { DEMO_ACCOUNTS } from '@/data';
import { useAppStore } from '@/store/useAppStore';
import { useAuthStore } from '@/store/useAuthStore';
import type { Pokdarwis, User, UserPreferences, UserRole } from '@/types';
import { ServiceError, withMockNetwork } from './mockClient';

function normalizePhone(raw: string): string {
  const digits = raw.replace(/[\s-]/g, '');
  if (digits.startsWith('+62')) return `0${digits.slice(3)}`;
  if (digits.startsWith('62')) return `0${digits.slice(2)}`;
  return digits;
}

export const authService = {
  async login(identifier: string, password: string, expectedRole?: UserRole): Promise<User> {
    return withMockNetwork(() => {
      const normalized = identifier.trim().toLowerCase();
      const normalizedPhone = normalizePhone(identifier.trim());
      const users = useAppStore.getState().users;

      const existingUser = users.find(
        (u) => u.email.toLowerCase() === normalized || normalizePhone(u.phone) === normalizedPhone,
      );

      if (!existingUser) {
        throw new ServiceError(
          'Email atau nomor WhatsApp tidak ditemukan. Periksa kembali atau daftar akun baru.',
          'AUTH_NOT_FOUND',
        );
      }

      const demo = DEMO_ACCOUNTS.find(
        (acc) => acc.user.email.toLowerCase() === existingUser.email.toLowerCase(),
      );

      if (demo && password !== demo.password) {
        throw new ServiceError(
          'Kata sandi salah. Silakan periksa kembali.',
          'AUTH_INVALID_CREDENTIALS',
        );
      }

      if (!demo && password.length < 6) {
        throw new ServiceError(
          'Kata sandi salah. Silakan periksa kembali.',
          'AUTH_INVALID_CREDENTIALS',
        );
      }

      if (expectedRole && existingUser.role !== expectedRole) {
        throw new ServiceError(
          `Akun ini terdaftar sebagai ${
            existingUser.role === 'mitra'
              ? 'Mitra Pokdarwis'
              : existingUser.role === 'admin'
                ? 'Admin'
                : 'Wisatawan'
          }.`,
          'AUTH_ROLE_MISMATCH',
        );
      }

      useAuthStore.getState().loginWithUser(existingUser);
      return existingUser;
    });
  },

  async loginDemoAccount(role: UserRole): Promise<User> {
    return withMockNetwork(
      () => {
        const user = useAuthStore.getState().loginDemo(role);
        return user;
      },
      { minMs: 320, maxMs: 520 },
    );
  },

  async register(payload: {
    name: string;
    email: string;
    phone: string;
    role: 'wisatawan' | 'mitra';
    pokdarwisName?: string;
    regency?: string;
  }): Promise<User> {
    return withMockNetwork(() => {
      const { users, setUsers, pokdarwis, setPokdarwis, addNotification } = useAppStore.getState();
      const normalizedEmail = payload.email.trim().toLowerCase();
      if (users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
        throw new ServiceError('Email sudah digunakan akun lain.', 'AUTH_EMAIL_TAKEN');
      }

      let createdPokdarwisId: string | undefined;
      if (payload.role === 'mitra') {
        createdPokdarwisId = `pok-${Date.now()}`;
        const newPokdarwis: Pokdarwis = {
          id: createdPokdarwisId,
          name: payload.pokdarwisName?.trim() || `Pokdarwis ${payload.name.trim()}`,
          village: 'Desa Wisata Baru',
          regency: payload.regency?.trim() || 'Jawa Timur',
          coordinatorName: payload.name.trim(),
          phone: normalizePhone(payload.phone),
          whatsappUrl: `https://wa.me/62${normalizePhone(payload.phone).slice(1)}`,
          bankName: 'Bank Jatim',
          bankAccountNumber: '-',
          bankAccountHolder: payload.pokdarwisName?.trim() || payload.name.trim(),
          verificationStatus: 'pending',
          active: false,
          createdAt: new Date().toISOString(),
        };
        setPokdarwis([newPokdarwis, ...pokdarwis]);
        addNotification({
          id: `notif-${Date.now()}`,
          userId: 'usr-admin-1',
          title: 'Pendaftaran Mitra Pokdarwis Baru',
          body: `${newPokdarwis.name} (${newPokdarwis.regency}) menunggu verifikasi admin.`,
          category: 'sistem',
          read: false,
          linkTo: '/admin/verifikasi',
          createdAt: new Date().toISOString(),
        });
      }

      const newUser: User = {
        id: `usr-${Date.now()}`,
        name: payload.name.trim(),
        email: normalizedEmail,
        phone: normalizePhone(payload.phone),
        role: payload.role,
        isPremium: false,
        pokdarwisId: createdPokdarwisId,
        verificationStatus: payload.role === 'mitra' ? 'pending' : 'disetujui',
        preferences:
          payload.role === 'wisatawan'
            ? {
                travelStyle: 'petualang',
                categories: ['pantai_rintisan', 'air_terjun'],
                needs: ['bebas_pungli'],
                completed: false,
              }
            : undefined,
        notificationPrefs: {
          booking: true,
          destinationStatus: true,
          community: true,
          promo: false,
        },
        createdAt: new Date().toISOString(),
      };

      setUsers([...users, newUser]);
      useAuthStore.getState().loginWithUser(newUser);
      return newUser;
    });
  },

  async requestOtp(identifier: string): Promise<string> {
    return withMockNetwork(() => {
      return identifier.trim();
    });
  },

  async verifyOtp(code: string): Promise<boolean> {
    return withMockNetwork(() => {
      if (code.trim() !== '123456') {
        throw new ServiceError('Kode OTP tidak sesuai. Gunakan kode demo 123456.', 'OTP_INVALID');
      }
      return true;
    });
  },

  async resetPassword(identifier: string): Promise<void> {
    return withMockNetwork(() => {
      // Selesai simulasi pembaruan kata sandi untuk akun terkait
      return void identifier;
    });
  },

  async savePreferences(preferences: UserPreferences): Promise<User> {
    return withMockNetwork(() => {
      const current = useAuthStore.getState().currentUser;
      if (!current) {
        throw new ServiceError('Sesi berakhir, silakan masuk kembali.', 'AUTH_REQUIRED');
      }
      const updatedUser: User = { ...current, preferences };
      const { users, setUsers } = useAppStore.getState();
      setUsers(users.map((u) => (u.id === current.id ? updatedUser : u)));
      useAuthStore.getState().updatePreferences(preferences);
      return updatedUser;
    });
  },

  async logout(): Promise<void> {
    return withMockNetwork(
      () => {
        useAuthStore.getState().logout();
      },
      { minMs: 300, maxMs: 450 },
    );
  },
};
