import { Button, Card, Input, TopBar } from '@/components/ui';
import { cn } from '@/lib/cn';
import {
  forgotIdentifierSchema,
  resetPasswordSchema,
  type ForgotIdentifierValues,
  type ResetPasswordValues,
} from '@/lib/validators';
import { authService } from '@/services';
import { useToastStore } from '@/store/useToastStore';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, Lock, Mail, ShieldCheck } from 'lucide-react';
import { useEffect, useRef, useState, type ClipboardEvent, type KeyboardEvent } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';

const DEMO_OTP = '123456';

export function ForgotPasswordPage() {
  const navigate = useNavigate();
  const showToast = useToastStore((s) => s.showToast);

  const [step, setStep] = useState<'identifier' | 'otp' | 'reset'>('identifier');
  const [targetIdentifier, setTargetIdentifier] = useState('');
  const [otpDigits, setOtpDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [otpError, setOtpError] = useState<string | null>(null);
  const [countdown, setCountdown] = useState(0);
  const [verifyingOtp, setVerifyingOtp] = useState(false);

  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = window.setInterval(() => {
      setCountdown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [countdown]);

  useEffect(() => {
    if (step === 'otp') {
      inputRefs.current[0]?.focus();
    }
  }, [step]);

  const identifierForm = useForm<ForgotIdentifierValues>({
    resolver: zodResolver(forgotIdentifierSchema),
    mode: 'onBlur',
    defaultValues: { identifier: '' },
  });

  const resetForm = useForm<ResetPasswordValues>({
    resolver: zodResolver(resetPasswordSchema),
    mode: 'onBlur',
  });

  const handleRequestOtp = async (values: ForgotIdentifierValues) => {
    const sentTo = await authService.requestOtp(values.identifier);
    setTargetIdentifier(sentTo);
    setOtpDigits(['', '', '', '', '', '']);
    setOtpError(null);
    setCountdown(30);
    setStep('otp');
    showToast({
      variant: 'info',
      title: 'Kode OTP Terkirim',
      description: `Kode demo verifikasi: ${DEMO_OTP}`,
    });
  };

  const handleOtpChange = (index: number, raw: string) => {
    const digit = raw.replace(/\D/g, '').slice(-1);
    const next = [...otpDigits];
    next[index] = digit;
    setOtpDigits(next);
    setOtpError(null);

    if (digit && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleOtpPaste = (e: ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;
    const next = Array.from({ length: 6 }, (_, i) => pasted[i] ?? '');
    setOtpDigits(next);
    const focusIdx = Math.min(5, pasted.length);
    inputRefs.current[focusIdx]?.focus();
  };

  const handleVerifyOtp = async () => {
    const code = otpDigits.join('');
    if (code.length !== 6) {
      setOtpError('Masukkan lengkap 6 digit kode OTP');
      return;
    }
    setOtpError(null);
    setVerifyingOtp(true);
    try {
      await authService.verifyOtp(code);
      setStep('reset');
    } catch (error) {
      setOtpError(error instanceof Error ? error.message : 'Kode OTP tidak sesuai.');
    } finally {
      setVerifyingOtp(false);
    }
  };

  const handleResetPassword = async () => {
    await authService.resetPassword(targetIdentifier);
    showToast({
      variant: 'success',
      title: 'Kata Sandi Diperbarui',
      description: 'Silakan masuk dengan kata sandi baru Anda.',
    });
    navigate('/masuk', { replace: true });
  };

  return (
    <div className="flex flex-1 flex-col overflow-hidden bg-canvas">
      <TopBar
        title="Lupa Kata Sandi"
        subtitle={
          step === 'identifier'
            ? 'Masukkan email atau nomor WhatsApp terdaftar'
            : step === 'otp'
              ? `Kode verifikasi dikirim ke ${targetIdentifier}`
              : 'Buat kata sandi baru untuk akunmu'
        }
        onBack={() =>
          step === 'identifier'
            ? navigate('/masuk')
            : step === 'otp'
              ? setStep('identifier')
              : setStep('otp')
        }
      />

      <div className="flex-1 overflow-y-auto px-5 pb-8 no-scrollbar">
        {step === 'identifier' && (
          <Card padding="md">
            <form
              onSubmit={identifierForm.handleSubmit(handleRequestOtp)}
              className="space-y-4"
              noValidate
            >
              <Input
                label="Email atau Nomor WhatsApp"
                placeholder="nama@email.id atau 081234567890"
                leftIcon={<Mail className="h-4 w-4" strokeWidth={1.5} />}
                error={identifierForm.formState.errors.identifier?.message}
                {...identifierForm.register('identifier')}
              />
              <Button
                type="submit"
                fullWidth
                size="lg"
                loading={identifierForm.formState.isSubmitting}
              >
                Kirim Kode OTP
              </Button>
            </form>
          </Card>
        )}

        {step === 'otp' && (
          <div className="space-y-4">
            <Card variant="editorial" padding="sm" className="flex items-center gap-2.5">
              <ShieldCheck className="h-4 w-4 shrink-0 text-ocean" strokeWidth={1.5} />
              <p className="text-caption text-ink">
                Kode OTP demo untuk pengujian: <strong className="font-mono">{DEMO_OTP}</strong>
              </p>
            </Card>

            {otpError && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-card border border-status-dangerBorder bg-status-dangerBg px-3.5 py-2.5 text-caption font-medium text-status-dangerText"
              >
                <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                <span>{otpError}</span>
              </div>
            )}

            <Card padding="md" className="space-y-4">
              <div className="space-y-2">
                <p className="text-label font-semibold text-ink">Masukkan 6 Digit Kode OTP</p>
                <div className="grid grid-cols-6 gap-2">
                  {otpDigits.map((digit, index) => (
                    <input
                      key={index}
                      ref={(el) => {
                        inputRefs.current[index] = el;
                      }}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      aria-label={`Digit OTP ke-${index + 1}`}
                      value={digit}
                      onChange={(e) => handleOtpChange(index, e.target.value)}
                      onKeyDown={(e) => handleOtpKeyDown(index, e)}
                      onPaste={handleOtpPaste}
                      className={cn(
                        'h-12 w-full rounded-button border bg-surface text-center font-mono text-title font-bold text-ink',
                        'focus-visible:border-ocean focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-skyaccent',
                        otpError ? 'border-status-dangerBorder' : 'border-line',
                      )}
                    />
                  ))}
                </div>
              </div>

              <Button
                fullWidth
                size="lg"
                loading={verifyingOtp}
                onClick={() => void handleVerifyOtp()}
              >
                Verifikasi Kode OTP
              </Button>

              <div className="text-center">
                <button
                  type="button"
                  disabled={countdown > 0}
                  onClick={() => {
                    setCountdown(30);
                    showToast({
                      variant: 'info',
                      title: 'OTP Dikirim Ulang',
                      description: `Gunakan kode demo ${DEMO_OTP}`,
                    });
                  }}
                  className="min-h-[44px] text-label font-semibold text-ocean disabled:text-muted"
                >
                  {countdown > 0
                    ? `Kirim ulang kode dalam ${countdown} detik`
                    : 'Kirim ulang kode OTP'}
                </button>
              </div>
            </Card>
          </div>
        )}

        {step === 'reset' && (
          <Card padding="md">
            <form
              onSubmit={resetForm.handleSubmit(handleResetPassword)}
              className="space-y-4"
              noValidate
            >
              <Input
                label="Kata Sandi Baru"
                type="password"
                placeholder="Minimal 6 karakter"
                leftIcon={<Lock className="h-4 w-4" strokeWidth={1.5} />}
                error={resetForm.formState.errors.password?.message}
                {...resetForm.register('password')}
              />
              <Input
                label="Konfirmasi Kata Sandi Baru"
                type="password"
                placeholder="Ketik ulang kata sandi baru"
                leftIcon={<Lock className="h-4 w-4" strokeWidth={1.5} />}
                error={resetForm.formState.errors.confirmPassword?.message}
                {...resetForm.register('confirmPassword')}
              />
              <Button type="submit" fullWidth size="lg" loading={resetForm.formState.isSubmitting}>
                Simpan Kata Sandi Baru
              </Button>
            </form>
          </Card>
        )}
      </div>
    </div>
  );
}
