import { Button, Card, Input, SegmentedControl, TopBar } from '@/components/ui';
import { cn } from '@/lib/cn';
import { registerSchema, type RegisterFormValues } from '@/lib/validators';
import { authService } from '@/services';
import { useToastStore } from '@/store/useToastStore';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, Building2, Lock, Mail, MapPin, Phone, User as UserIcon } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';

function evaluatePasswordStrength(password: string): {
  level: 0 | 1 | 2 | 3;
  label: string;
} {
  if (!password) return { level: 0, label: '' };
  let score = 0;
  if (password.length >= 6) score += 1;
  if (password.length >= 8 && /[A-Z]/.test(password) && /[0-9]/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password) || password.length >= 11) score += 1;

  if (score <= 1) return { level: 1, label: 'Lemah' };
  if (score === 2) return { level: 2, label: 'Sedang' };
  return { level: 3, label: 'Kuat' };
}

export function RegisterPage() {
  const navigate = useNavigate();
  const showToast = useToastStore((s) => s.showToast);
  const [role, setRole] = useState<'wisatawan' | 'mitra'>('wisatawan');
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    mode: 'onBlur',
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      password: '',
      role: 'wisatawan',
      pokdarwisName: '',
      regency: '',
      agreedTerms: true,
    },
  });

  const passwordValue = watch('password');
  const strength = evaluatePasswordStrength(passwordValue ?? '');

  const handleRoleChange = (nextRole: 'wisatawan' | 'mitra') => {
    setRole(nextRole);
    setValue('role', nextRole);
    setSubmitError(null);
  };

  const onSubmit = async (values: RegisterFormValues) => {
    setSubmitError(null);
    try {
      const user = await authService.register({
        name: values.name,
        email: values.email,
        phone: values.phone,
        role: values.role,
        pokdarwisName: values.pokdarwisName,
        regency: values.regency,
      });

      showToast({
        variant: 'success',
        title: 'Pendaftaran Berhasil',
        description:
          user.role === 'mitra'
            ? 'Pengajuan Mitra Pokdarwis telah dikirim ke Admin WisataKita.'
            : `Selamat bergabung, ${user.name}.`,
      });

      if (user.role === 'wisatawan') {
        navigate('/personalisasi', { replace: true });
      } else {
        navigate('/mitra/menunggu-verifikasi', { replace: true });
      }
    } catch (error) {
      setSubmitError(
        error instanceof Error ? error.message : 'Gagal mendaftar. Periksa kembali data Anda.',
      );
    }
  };

  return (
    <div className="flex flex-1 flex-col overflow-hidden bg-canvas">
      <TopBar
        title="Buat Akun Baru"
        subtitle="Gabung bersama ekosistem wisata rintisan Jawa Timur"
        onBack={() => navigate('/masuk')}
      />

      <div className="flex-1 overflow-y-auto px-5 pb-8 no-scrollbar">
        <div className="mb-4">
          <SegmentedControl<'wisatawan' | 'mitra'>
            ariaLabel="Daftar sebagai"
            value={role}
            onChange={handleRoleChange}
            options={[
              { value: 'wisatawan', label: 'Wisatawan' },
              { value: 'mitra', label: 'Mitra Pokdarwis' },
            ]}
          />
        </div>

        {submitError && (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2.5 rounded-card border border-status-dangerBorder bg-status-dangerBg px-3.5 py-3 text-caption font-medium text-status-dangerText"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} />
            <span>{submitError}</span>
          </div>
        )}

        <Card padding="md">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5" noValidate>
            <Input
              label="Nama Lengkap"
              placeholder="Contoh: Nadya Kusuma"
              leftIcon={<UserIcon className="h-4 w-4" strokeWidth={1.5} />}
              error={errors.name?.message}
              {...register('name')}
            />

            <Input
              label="Alamat Email"
              type="email"
              placeholder="nama@email.id"
              leftIcon={<Mail className="h-4 w-4" strokeWidth={1.5} />}
              error={errors.email?.message}
              {...register('email')}
            />

            <Input
              label="Nomor WhatsApp"
              type="tel"
              placeholder="081234567890 atau +62812..."
              leftIcon={<Phone className="h-4 w-4" strokeWidth={1.5} />}
              error={errors.phone?.message}
              {...register('phone')}
            />

            {role === 'mitra' && (
              <div className="space-y-3.5 rounded-card border border-iceblue bg-editorial p-3.5">
                <p className="text-caption font-bold text-ocean">Informasi Pokdarwis / Pengelola</p>
                <Input
                  label="Nama Pokdarwis"
                  placeholder="Contoh: Pokdarwis Tirta Asri"
                  leftIcon={<Building2 className="h-4 w-4" strokeWidth={1.5} />}
                  error={errors.pokdarwisName?.message}
                  {...register('pokdarwisName')}
                />
                <Input
                  label="Kabupaten / Kota"
                  placeholder="Contoh: Kab. Malang"
                  leftIcon={<MapPin className="h-4 w-4" strokeWidth={1.5} />}
                  error={errors.regency?.message}
                  {...register('regency')}
                />
              </div>
            )}

            <div className="space-y-1.5">
              <Input
                label="Kata Sandi"
                type="password"
                placeholder="Minimal 6 karakter"
                leftIcon={<Lock className="h-4 w-4" strokeWidth={1.5} />}
                error={errors.password?.message}
                {...register('password')}
              />

              {strength.level > 0 && (
                <div className="space-y-1 pt-0.5">
                  <div className="grid grid-cols-3 gap-1.5">
                    {[1, 2, 3].map((step) => (
                      <div
                        key={step}
                        className={cn(
                          'h-1.5 rounded-pill transition-colors',
                          strength.level >= step
                            ? strength.level === 1
                              ? 'bg-status-dangerBorder'
                              : strength.level === 2
                                ? 'bg-amber-400'
                                : 'bg-status-successText'
                            : 'bg-slate-200',
                        )}
                      />
                    ))}
                  </div>
                  <p className="text-[11px] font-medium text-muted">
                    Kekuatan sandi:{' '}
                    <span
                      className={cn(
                        'font-bold',
                        strength.level === 1
                          ? 'text-status-dangerText'
                          : strength.level === 2
                            ? 'text-status-warningText'
                            : 'text-status-successText',
                      )}
                    >
                      {strength.label}
                    </span>
                  </p>
                </div>
              )}
            </div>

            <div className="space-y-1 pt-1">
              <label className="flex min-h-[44px] cursor-pointer items-start gap-2.5 text-caption text-muted">
                <input
                  type="checkbox"
                  className="mt-0.5 h-4 w-4 rounded border-line text-ocean focus:ring-skyaccent"
                  {...register('agreedTerms')}
                />
                <span>
                  Saya menyetujui <span className="font-semibold text-ink">Syarat & Ketentuan</span>{' '}
                  serta prinsip transparansi tarif resmi WisataKita.
                </span>
              </label>
              {errors.agreedTerms && (
                <p className="text-caption font-medium text-status-dangerText">
                  {errors.agreedTerms.message}
                </p>
              )}
            </div>

            <Button type="submit" fullWidth size="lg" loading={isSubmitting}>
              {role === 'mitra' ? 'Daftar sebagai Mitra Pokdarwis' : 'Daftar & Lanjutkan'}
            </Button>
          </form>
        </Card>

        <p className="mt-5 text-center text-label text-muted">
          Sudah punya akun?{' '}
          <Link to="/masuk" className="font-semibold text-ocean hover:underline">
            Masuk di sini
          </Link>
        </p>
      </div>
    </div>
  );
}
