import { Logo } from '@/components/ui';
import { useAuthStore } from '@/store/useAuthStore';
import { motion, useReducedMotion } from 'framer-motion';
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

export function SplashPage() {
  const navigate = useNavigate();
  const shouldReduceMotion = useReducedMotion();
  const currentUser = useAuthStore((s) => s.currentUser);
  const hasSeenOnboarding = useAuthStore((s) => s.hasSeenOnboarding);
  const setHasSeenSplash = useAuthStore((s) => s.setHasSeenSplash);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setHasSeenSplash(true);
      if (currentUser) {
        if (currentUser.role === 'mitra') {
          navigate(
            currentUser.verificationStatus === 'pending' ||
              currentUser.verificationStatus === 'ditolak'
              ? '/mitra/menunggu-verifikasi'
              : '/mitra',
            { replace: true },
          );
        } else if (currentUser.role === 'admin') {
          navigate('/admin', { replace: true });
        } else if (currentUser.preferences && !currentUser.preferences.completed) {
          navigate('/personalisasi', { replace: true });
        } else {
          navigate('/beranda', { replace: true });
        }
      } else if (!hasSeenOnboarding) {
        navigate('/onboarding', { replace: true });
      } else {
        navigate('/masuk', { replace: true });
      }
    }, 2200);

    return () => window.clearTimeout(timer);
  }, [currentUser, hasSeenOnboarding, navigate, setHasSeenSplash]);

  return (
    <div
      className="relative flex flex-1 flex-col items-center justify-between overflow-hidden px-6 pt-safe pb-10"
      style={{
        background: 'linear-gradient(180deg, #FFFFFF 0%, #E0F2FE 100%)',
      }}
    >
      {/* Two soft blurred ambient #BAE6FD circles behind logo */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-[38%] left-[44%] h-64 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#BAE6FD]/60 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-[48%] left-[58%] h-48 w-48 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#BAE6FD]/45 blur-2xl"
      />

      <div className="h-8" />

      {/* Centered Logo + Wordmark + Tagline */}
      <div className="relative z-10 flex flex-col items-center text-center">
        <div className="relative flex items-center justify-center">
          {/* Transparent breathing ring #38BDF8 */}
          {!shouldReduceMotion && (
            <motion.span
              aria-hidden="true"
              initial={{ scale: 0.92, opacity: 0.25 }}
              animate={{ scale: 1.48, opacity: 0 }}
              transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute h-20 w-20 rounded-[22px] border-2 border-skyaccent"
            />
          )}

          {/* Logo container scale 0.85 -> 1 + fade (0.7s, cubic-bezier(0.22,1,0.36,1)) */}
          <motion.div
            initial={shouldReduceMotion ? { opacity: 1 } : { scale: 0.85, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          >
            <Logo
              variant="mark"
              size="xl"
              animateNeedle={!shouldReduceMotion}
              className="shadow-card"
            />
          </motion.div>
        </div>

        {/* Wordmark slides up 12px at 0.3s delay */}
        <motion.h1
          initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: 0.45,
            delay: shouldReduceMotion ? 0 : 0.3,
            ease: [0.22, 1, 0.36, 1],
          }}
          className="mt-6 text-display font-bold tracking-[-0.02em] text-ink"
        >
          Wisata<span className="text-ocean">Kita</span>
        </motion.h1>

        {/* Tagline slides up 8px at 0.55s delay */}
        <motion.p
          initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: 0.45,
            delay: shouldReduceMotion ? 0 : 0.55,
            ease: [0.22, 1, 0.36, 1],
          }}
          className="mt-1.5 text-body font-medium text-muted"
        >
          Hidden Gems Jawa Timur, Info Pasti
        </motion.p>
      </div>

      {/* Slim bottom loading pill + Pokdarwis caption */}
      <div className="relative z-10 flex w-full max-w-[230px] flex-col items-center gap-3">
        <div className="h-1.5 w-full overflow-hidden rounded-pill bg-[#BAE6FD]">
          <motion.div
            initial={shouldReduceMotion ? { x: '0%' } : { x: '-100%' }}
            animate={shouldReduceMotion ? { x: '0%' } : { x: '100%' }}
            transition={
              shouldReduceMotion
                ? undefined
                : { duration: 1.25, repeat: Infinity, ease: 'easeInOut' }
            }
            className="h-full w-1/2 rounded-pill bg-ocean"
          />
        </div>
        <p className="text-caption font-medium text-muted">Terverifikasi bersama Pokdarwis Lokal</p>
      </div>
    </div>
  );
}
