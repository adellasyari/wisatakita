import { Badge, Button, Card, IconButton, Input, Logo, SegmentedControl } from '@/components/ui';
import { DEMO_ACCOUNTS } from '@/data';
import { useSafeBack } from '@/hooks/useSafeBack';
import { loginSchema, type LoginFormValues } from '@/lib/validators';
import { authService } from '@/services';
import { useToastStore } from '@/store/useToastStore';
import type { UserRole } from '@/types';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, ArrowRight, ChevronLeft, Lock, Mail, ShieldCheck } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';

type PublicRole = 'wisatawan' | 'mitra';

export function LoginPage({ adminRoute = false }: { adminRoute?: boolean }) {
  const navigate = useNavigate();
  const safeBack = useSafeBack('/onboarding');
  const [searchParams] = useSearchParams();
  const showToast = useToastStore((s) => s.showToast);

  const initialRole: PublicRole =
    searchParams.get('role') === 'mitra' ? 'mitra' : 'wisatawan';
  const [roleTab, setRoleTab] = useState<PublicRole>(initialRole);
  const [adminMode, setAdminMode] = useState(adminRoute);
  const [credentialError, setCredentialError] = useState<string | null>(null);
  const [googleLoading, setGoogleLoading] = useState(false);

  const longPressTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setAdminMode(adminRoute);
  }, [adminRoute]);

  const activeRole: UserRole = adminMode ? 'admin' : roleTab;

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    mode: 'onBlur',
    defaultValues: {
      identifier: adminRoute ? 'admin@demo.id' : '',
      password: '',
      role: adminRoute ? 'admin' : 'wisatawan',
    },
  });

  useEffect(() => {
    setValue('role', activeRole);
    if (adminMode) {
      setValue('identifier', 'admin@demo.id');
    }
  }, [activeRole, adminMode, setValue]);

  const handleLogoPressStart = () => {
    if (adminMode) return;
    longPressTimerRef.current = window.setTimeout(() => {
      setAdminMode(true);
      setValue('role', 'admin');
      setValue('identifier', 'admin@demo.id');
      showToast({
        variant: 'info',
        title: 'Mode Masuk Admin Terbuka',
        description: 'Gunakan kredensial Admin WisataKita untuk masuk.',
      });
    }, 1500);
  };

  const handleLogoPressEnd = () => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const routeAfterLogin = (user: Awaited<ReturnType<typeof authService.login>>) => {
    if (user.role === 'admin') {
      navigate('/admin', { replace: true });
      return;
    }
    if (user.role === 'mitra') {
      navigate(
        user.verificationStatus === 'pending' || user.verificationStatus === 'ditolak'
          ? '/mitra/menunggu-verifikasi'
          : '/mitra',
        { replace: true },
      );
      return;
    }
    if (user.preferences && !user.preferences.completed) {
      navigate('/personalisasi', { replace: true });
      return;
    }
    navigate('/beranda', { replace: true });
  };

  const onSubmit = async (values: LoginFormValues) => {
    setCredentialError(null);
    try {
      const user = await authService.login(values.identifier, values.password, values.role);
      showToast({
        variant: 'success',
        title: `Selamat datang, ${user.name}`,
      });
      routeAfterLogin(user);
    } catch (error) {
      setCredentialError(
        error instanceof Error ? error.message : 'Email/WhatsApp atau kata sandi tidak sesuai.',
      );
    }
  };

  const handleGoogleDemoLogin = async () => {
    setCredentialError(null);
    setGoogleLoading(true);
    try {
      const targetRole: UserRole = adminMode ? 'admin' : roleTab;
      const user = await authService.loginDemoAccount(targetRole);
      showToast({
        variant: 'success',
        title: 'Masuk dengan Google Berhasil',
        description: `Terhubung sebagai ${user.name}`,
      });
      routeAfterLogin(user);
    } finally {
      setGoogleLoading(false);
    }
  };

  const fillDemo = (role: UserRole) => {
    const found = DEMO_ACCOUNTS.find((a) => a.user.role === role);
    if (!found) return;
    setCredentialError(null);
    setValue('role', role);
    setValue('identifier', found.user.email, { shouldValidate: true });
    setValue('password', found.password, { shouldValidate: true });
  };

  return (
    <div className="flex-1 overflow-y-auto bg-canvas px-5 pt-safe pb-8 no-scrollbar">
      {/* Header + long-pressable Logo */}
      <div className="flex items-center justify-between pt-4">
        <div className="flex items-center gap-1.5">
          <IconButton
            label="Kembali ke Onboarding"
            variant="ghost"
            onClick={() =>
              adminMode ? setAdminMode(false) : safeBack()
            }
          >
            <ChevronLeft className="h-5 w-5" strokeWidth={1.5} />
          </IconButton>
          <div
            onPointerDown={handleLogoPressStart}
            onPointerUp={handleLogoPressEnd}
            onPointerLeave={handleLogoPressEnd}
            onPointerCancel={handleLogoPressEnd}
            className="cursor-pointer select-none"
            title="WisataKita"
          >
            <Logo variant="lockup" size="md" />
          </div>
        </div>

        {adminMode && (
          <Badge variant="ice" icon={<ShieldCheck className="h-3 w-3" strokeWidth={1.5} />}>
            Akses Admin
          </Badge>
        )}
      </div>

      <div className="mt-6 space-y-1">
        <h1 className="text-title font-bold text-ink">
          {adminMode ? 'Masuk Konsol Admin' : 'Selamat Datang Kembali'}
        </h1>
        <p className="text-label text-muted">
          {adminMode
            ? 'Khusus pengelola verifikasi mitra, moderasi pungli, dan pencairan kas.'
            : 'Masuk untuk mengakses HTM resmi, peta offline, dan E-Ticket perjalananmu.'}
        </p>
      </div>

      {/* Public Role Toggle (Admin hidden from public toggle) */}
      {!adminMode ? (
        <div className="mt-5">
          <SegmentedControl<PublicRole>
            ariaLabel="Pilih peran"
            value={roleTab}
            onChange={(next) => {
              setRoleTab(next);
              setValue('role', next);
              setCredentialError(null);
            }}
            options={[
              { value: 'wisatawan', label: 'Wisatawan' },
              { value: 'mitra', label: 'Mitra Pokdarwis' },
            ]}
          />
        </div>
      ) : (
        <div className="mt-4">
          <button
            type="button"
            onClick={() => {
              setAdminMode(false);
              setValue('role', roleTab);
              setValue('identifier', '');
              setValue('password', '');
              setCredentialError(null);
            }}
            className="text-caption font-semibold text-ocean hover:underline"
          >
            Kembali ke masuk Wisatawan / Mitra
          </button>
        </div>
      )}

      {/* Credential Error Banner */}
      {credentialError && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2.5 rounded-card border border-status-dangerBorder bg-status-dangerBg px-3.5 py-3 text-caption font-medium text-status-dangerText"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} />
          <span>{credentialError}</span>
        </div>
      )}

      {/* Form Card */}
      <Card padding="md" className="mt-4">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <Input
            label="Email atau Nomor WhatsApp"
            placeholder="nama@email.id atau 081234567890"
            leftIcon={<Mail className="h-4 w-4" strokeWidth={1.5} />}
            error={errors.identifier?.message}
            {...register('identifier')}
          />

          <div className="space-y-1">
            <Input
              label="Kata Sandi"
              type="password"
              placeholder="Minimal 6 karakter"
              leftIcon={<Lock className="h-4 w-4" strokeWidth={1.5} />}
              error={errors.password?.message}
              {...register('password')}
            />
            <div className="space-y-1.5 pt-0.5">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => fillDemo(activeRole)}
                  className="text-caption font-medium text-muted hover:text-ocean"
                >
                  Isi akun demo ({activeRole})
                </button>
                <Link
                  to="/lupa-sandi"
                  className="inline-flex min-h-[36px] items-center text-caption font-semibold text-ocean hover:underline"
                >
                  Lupa Kata Sandi?
                </Link>
              </div>
              {activeRole === 'mitra' && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {[
                    { email: 'mitra@demo.id', label: 'Demo Disetujui' },
                    { email: 'mitra-menunggu@demo.id', label: 'Demo Menunggu' },
                    { email: 'mitra-ditolak@demo.id', label: 'Demo Ditolak' },
                  ].map((demo) => (
                    <button
                      key={demo.email}
                      type="button"
                      onClick={() => {
                        setValue('identifier', demo.email);
                        setValue('password', 'password123');
                        setCredentialError(null);
                      }}
                      className="rounded-pill border border-line bg-canvas px-2.5 py-1 text-[11px] font-semibold text-ocean hover:bg-iceblue"
                    >
                      {demo.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <Button
            type="submit"
            fullWidth
            size="lg"
            loading={isSubmitting}
            rightIcon={<ArrowRight className="h-4 w-4" strokeWidth={1.5} />}
          >
            Masuk
          </Button>
        </form>
      </Card>

      {!adminMode && (
        <>
          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-line" />
            <span className="text-caption text-muted">atau lanjutkan dengan</span>
            <div className="h-px flex-1 bg-line" />
          </div>

          <Button
            variant="outline"
            fullWidth
            size="lg"
            loading={googleLoading}
            onClick={() => void handleGoogleDemoLogin()}
            leftIcon={
              <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
            }
          >
            Masuk dengan Google (Demo {roleTab === 'mitra' ? 'Mitra' : 'Wisatawan'})
          </Button>

          <p className="mt-5 text-center text-label text-muted">
            Belum punya akun?{' '}
            <Link to="/daftar" className="font-semibold text-ocean hover:underline">
              Daftar sekarang
            </Link>
          </p>
        </>
      )}
    </div>
  );
}
