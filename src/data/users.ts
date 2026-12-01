import type { User } from '@/types';

export interface DemoAccountCredential {
  user: User;
  password: string;
  label: string;
  description: string;
}

export const DEMO_ACCOUNTS: DemoAccountCredential[] = [
  {
    user: {
      id: 'usr-wisatawan-1',
      name: 'Raka Pratama',
      email: 'wisatawan@demo.id',
      emailVerified: true,
      phone: '081234567890',
      city: 'Surabaya',
      role: 'wisatawan',
      avatarUrl:
        'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=300&q=80',
      isPremium: false,
      guideLanguagePrefs: ['Indonesia', 'Jawa'],
      preferences: {
        travelStyle: 'petualang',
        categories: ['air_terjun', 'pantai_rintisan'],
        needs: ['bebas_pungli', 'akses_mobil'],
        completed: true,
      },
      notificationPrefs: {
        booking: true,
        destinationStatus: true,
        weatherAndRoute: false,
        community: true,
        promo: false,
      },
      createdAt: '2026-09-10T08:30:00+07:00',
    },
    password: 'password123',
    label: 'Wisatawan',
    description: 'Jelajah destinasi, booking tiket & pemandu, mode offline',
  },
  {
    user: {
      id: 'usr-mitra-1',
      name: 'Pak Slamet Riyadi',
      email: 'mitra@demo.id',
      phone: '085233445566',
      role: 'mitra',
      pokdarwisId: 'pok-1',
      verificationStatus: 'disetujui',
      avatarUrl:
        'https://images.unsplash.com/photo-1552058544-f2b08422138a?auto=format&fit=crop&w=300&q=80',
      isPremium: false,
      notificationPrefs: {
        booking: true,
        destinationStatus: true,
        community: false,
        promo: false,
      },
      createdAt: '2026-08-15T07:00:00+07:00',
    },
    password: 'password123',
    label: 'Mitra Pokdarwis',
    description: 'Kelola status buka, perbarui HTM resmi, scan QR tiket',
  },
  {
    user: {
      id: 'usr-mitra-pending',
      name: 'Moh. Fauzan',
      email: 'mitra-menunggu@demo.id',
      phone: '087766554433',
      role: 'mitra',
      pokdarwisId: 'pok-5',
      verificationStatus: 'pending',
      isPremium: false,
      notificationPrefs: {
        booking: true,
        destinationStatus: true,
        community: false,
        promo: false,
      },
      createdAt: '2026-11-24T16:10:00+07:00',
    },
    password: 'password123',
    label: 'Mitra Menunggu',
    description: 'Akun mitra Pokdarwis berstatus menunggu verifikasi admin',
  },
  {
    user: {
      id: 'usr-mitra-rejected',
      name: 'Bapak Sutrisno',
      email: 'mitra-ditolak@demo.id',
      phone: '085230112244',
      role: 'mitra',
      pokdarwisId: 'pok-6',
      verificationStatus: 'ditolak',
      isPremium: false,
      notificationPrefs: {
        booking: true,
        destinationStatus: true,
        community: false,
        promo: false,
      },
      createdAt: '2026-11-20T10:00:00+07:00',
    },
    password: 'password123',
    label: 'Mitra Ditolak',
    description: 'Akun mitra Pokdarwis dengan pengajuan ditolak (uji ajukan ulang)',
  },
  {
    user: {
      id: 'usr-admin-1',
      name: 'Nadia Kusuma',
      email: 'admin@demo.id',
      phone: '081199887766',
      role: 'admin',
      avatarUrl:
        'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=300&q=80',
      isPremium: true,
      premiumUntil: '2027-12-31T23:59:59+07:00',
      notificationPrefs: {
        booking: true,
        destinationStatus: true,
        weatherAndRoute: true,
        community: true,
        promo: false,
      },
      createdAt: '2026-06-01T09:00:00+07:00',
    },
    password: 'password123',
    label: 'Admin WisataKita',
    description: 'Verifikasi mitra, moderasi laporan pungli, pencairan dana',
  },
];

export const SEED_USERS: User[] = [
  ...DEMO_ACCOUNTS.map((item) => item.user),
  {
    id: 'usr-wisatawan-2',
    name: 'Dina Maharani',
    email: 'dina.maharani@contoh.id',
    phone: '081355667788',
    role: 'wisatawan',
    avatarUrl:
      'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=300&q=80',
    isPremium: true,
    premiumUntil: '2026-12-20T23:59:59+07:00',
    preferences: {
      travelStyle: 'fotografi',
      categories: ['pantai_rintisan', 'desa_wisata'],
      needs: ['bebas_pungli'],
      completed: true,
    },
    notificationPrefs: {
      booking: true,
      destinationStatus: true,
      community: true,
      promo: true,
    },
    createdAt: '2026-10-02T10:15:00+07:00',
  },
];
