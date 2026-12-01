import { z } from 'zod';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const WA_REGEX = /^(\+62|62|0)8[1-9][0-9]{6,10}$/;

export function isValidWhatsApp(value: string): boolean {
  const cleaned = value.replace(/[\s-]/g, '');
  return /^(\+62|0)8[1-9][0-9]{6,10}$/.test(cleaned);
}

export const loginSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(1, 'Email atau nomor WhatsApp wajib diisi')
    .refine(
      (val) => {
        const cleaned = val.replace(/[\s-]/g, '');
        if (cleaned.includes('@')) {
          return EMAIL_REGEX.test(cleaned);
        }
        return /^(\+62|0)8[1-9][0-9]{6,10}$/.test(cleaned);
      },
      {
        message: 'Masukkan email valid atau nomor WhatsApp yang diawali 08 atau +62',
      },
    ),
  password: z.string().min(6, 'Kata sandi minimal 6 karakter'),
  role: z.enum(['wisatawan', 'mitra', 'admin']),
});

export const registerSchema = z
  .object({
    name: z.string().trim().min(3, 'Nama lengkap minimal 3 karakter'),
    email: z.string().trim().email('Masukkan alamat email yang valid'),
    phone: z
      .string()
      .trim()
      .refine((val) => /^(\+62|0)8[1-9][0-9]{6,10}$/.test(val.replace(/[\s-]/g, '')), {
        message: 'Nomor WhatsApp harus diawali 08 atau +62',
      }),
    password: z.string().min(6, 'Kata sandi minimal 6 karakter'),
    role: z.enum(['wisatawan', 'mitra']),
    pokdarwisName: z.string().trim().optional(),
    regency: z.string().trim().optional(),
    agreedTerms: z.boolean().refine((v) => v, {
      message: 'Anda harus menyetujui Syarat & Ketentuan WisataKita',
    }),
  })
  .superRefine((data, ctx) => {
    if (data.role === 'mitra') {
      if (!data.pokdarwisName || data.pokdarwisName.trim().length < 3) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Nama Pokdarwis minimal 3 karakter',
          path: ['pokdarwisName'],
        });
      }
      if (!data.regency || data.regency.trim().length < 3) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Pilih atau isi kabupaten/kota wisata',
          path: ['regency'],
        });
      }
    }
  });

export const forgotIdentifierSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(1, 'Email atau nomor WhatsApp wajib diisi')
    .refine(
      (val) => {
        const cleaned = val.replace(/[\s-]/g, '');
        if (cleaned.includes('@')) return EMAIL_REGEX.test(cleaned);
        return WA_REGEX.test(cleaned);
      },
      {
        message: 'Nomor WhatsApp harus diawali 08 atau +62, atau gunakan email valid',
      },
    ),
});

export const resetPasswordSchema = z
  .object({
    password: z.string().min(6, 'Kata sandi baru minimal 6 karakter'),
    confirmPassword: z.string().min(6, 'Konfirmasi sandi minimal 6 karakter'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Konfirmasi kata sandi tidak cocok',
    path: ['confirmPassword'],
  });

export const bookingStep1Schema = z.object({
  destinationId: z.string().min(1, 'Pilih destinasi tujuan'),
  visitDate: z.string().min(1, 'Pilih tanggal kunjungan'),
  visitorCount: z.number().int().min(1, 'Minimal 1 orang').max(20, 'Maksimal 20 orang per transaksi'),
  parkingOption: z.enum(['tanpa_parkir', 'motor', 'mobil']),
  includeGuide: z.boolean(),
  guideId: z.string().optional(),
});

export const bookingStep2Schema = z.object({
  visitorName: z.string().trim().min(3, 'Nama pemesan minimal 3 karakter'),
  visitorPhone: z
    .string()
    .trim()
    .refine((val) => /^(\+62|0)8[1-9][0-9]{6,10}$/.test(val.replace(/[\s-]/g, '')), {
      message: 'Nomor WhatsApp harus diawali 08 atau +62',
    }),
  notes: z.string().max(240, 'Catatan maksimal 240 karakter').optional(),
  agreedTerms: z.boolean().refine((v) => v, {
    message: 'Setujui ketentuan tarif resmi dan kebijakan pembatalan',
  }),
});

export const rescheduleSchema = z.object({
  newVisitDate: z.string().min(1, 'Pilih tanggal kunjungan baru'),
});

export const cancelBookingSchema = z.object({
  reason: z.string().trim().max(200).optional(),
});

export const reviewCreateSchema = z
  .object({
    ratingService: z.number().int().min(1).max(5),
    ratingAccess: z.number().int().min(1).max(5),
    ratingCleanliness: z.number().int().min(1).max(5),
    comment: z.string().trim().min(20, 'Ceritakan pengalaman minimal 20 karakter'),
    isFeeAccurate: z.boolean(),
    nominalTambahan: z.number().nonnegative().optional(),
    lokasiKejadian: z.enum(['loket_masuk', 'parkir_liar', 'akses_jalan', 'lainnya']).optional(),
  })
  .refine(
    (data) => {
      if (!data.isFeeAccurate) {
        return typeof data.nominalTambahan === 'number' && data.nominalTambahan > 0;
      }
      return true;
    },
    {
      message: 'Masukkan nominal biaya tambahan di luar HTM resmi',
      path: ['nominalTambahan'],
    },
  );

export const standaloneExtortionReportSchema = z.object({
  destinationId: z.string().min(1, 'Pilih destinasi wisata'),
  nominalTambahan: z.number().positive('Nominal tambahan harus lebih dari Rp0'),
  lokasiKejadian: z.enum(['loket_masuk', 'parkir_liar', 'akses_jalan', 'lainnya']),
  deskripsi: z.string().trim().min(15, 'Jelaskan kronologi kejadian minimal 15 karakter'),
});

export const editProfileSchema = z.object({
  name: z.string().trim().min(3, 'Nama lengkap minimal 3 karakter'),
  phone: z
    .string()
    .trim()
    .refine((val) => /^(\+62|0)8[1-9][0-9]{6,10}$/.test(val.replace(/[\s-]/g, '')), {
      message: 'Nomor WhatsApp harus diawali 08 atau +62',
    }),
  city: z.string().trim().min(2, 'Isi kota domisili Anda'),
});

export const communityPostSchema = z.object({
  destinationId: z.string().min(1, 'Pilih destinasi terkait'),
  postKind: z.enum(['kondisi_rute', 'ulasan', 'cerita']),
  title: z.string().trim().min(6, 'Judul info minimal 6 karakter'),
  body: z.string().trim().min(15, 'Isi informasi minimal 15 karakter'),
});

export const bookingFormSchema = z.object({
  visitDate: z.string().min(1, 'Pilih tanggal kunjungan'),
  visitorCount: z.number().int().min(1, 'Minimal 1 pengunjung').max(20, 'Maksimal 20 pengunjung'),
  includeGuide: z.boolean(),
  guideId: z.string().optional(),
  paymentMethod: z.enum(['qris', 'ewallet', 'va_bank']),
});

export const reviewFormSchema = z
  .object({
    ratingService: z.number().min(1).max(5),
    ratingAccess: z.number().min(1).max(5),
    ratingCleanliness: z.number().min(1).max(5),
    comment: z.string().trim().min(20, 'Tulis pengalaman atau tips rute minimal 20 karakter'),
    isFeeAccurate: z.boolean(),
    extortionAmount: z.number().nonnegative().optional(),
    extortionLocation: z.enum(['loket_masuk', 'parkir_liar', 'akses_jalan', 'lainnya']).optional(),
    extortionLocationNote: z.string().optional(),
  })
  .refine(
    (data) => {
      if (!data.isFeeAccurate) {
        return typeof data.extortionAmount === 'number' && data.extortionAmount > 0;
      }
      return true;
    },
    {
      message: 'Masukkan nominal biaya tambahan di lokasi',
      path: ['extortionAmount'],
    },
  );

export const standaloneReportSchema = z.object({
  destinationId: z.string().min(1, 'Pilih destinasi kejadian'),
  nominalTambahan: z.number().positive('Masukkan nominal biaya tambahan lebih dari Rp0'),
  lokasiKejadian: z.enum(['loket_masuk', 'parkir_liar', 'akses_jalan', 'lainnya']),
  deskripsi: z.string().trim().min(15, 'Jelaskan kronologi singkat minimal 15 karakter'),
});

export type LoginFormValues = z.infer<typeof loginSchema>;
export type RegisterFormValues = z.infer<typeof registerSchema>;
export type ForgotIdentifierValues = z.infer<typeof forgotIdentifierSchema>;
export type ResetPasswordValues = z.infer<typeof resetPasswordSchema>;
export type BookingFormValues = z.infer<typeof bookingFormSchema>;
export type ReviewFormValues = z.infer<typeof reviewFormSchema>;
