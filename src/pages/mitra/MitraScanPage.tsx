import { Button, Input } from '@/components/ui';
import { getTodayDateKey } from '@/lib/partnerUtils';
import { useAppStore } from '@/store/useAppStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useToastStore } from '@/store/useToastStore';
import jsQR from 'jsqr';
import {
  Camera,
  ChevronLeft,
  Flashlight,
  QrCode,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';

function playScanBeep() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = 880;
    gain.gain.value = 0.08;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.11);
  } catch {
    // Ignore audio context blocked errors
  }
}

export function MitraScanPage() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.currentUser);
  const showToast = useToastStore((s) => s.showToast);

  const bookings = useAppStore((s) => s.bookings);

  const [manualCode, setManualCode] = useState('');
  const [flashOn, setFlashOn] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [cameraState, setCameraState] = useState<'initializing' | 'active' | 'fallback'>(
    'initializing',
  );
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraAttempt, setCameraAttempt] = useState(0);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanLockRef = useRef(false);

  const todayKey = getTodayDateKey();
  const pokdarwisBookings = bookings.filter((b) => b.pokdarwisId === user?.pokdarwisId);
  const sampleValidToday =
    pokdarwisBookings.find((b) => b.status === 'lunas' && b.visitDate === todayKey) ??
    pokdarwisBookings.find((b) => b.status === 'lunas');
  const sampleUsed = pokdarwisBookings.find((b) => b.status === 'digunakan');
  const sampleWrongDate = pokdarwisBookings.find(
    (b) => b.status === 'lunas' && b.visitDate !== todayKey,
  );
  const sampleUnpaid = pokdarwisBookings.find((b) => b.status === 'menunggu_pembayaran');

  const handleDetectedCode = useCallback(
    (rawCode: string) => {
      const clean = rawCode.trim();
      if (!clean || scanLockRef.current) return;
      scanLockRef.current = true;

      if (soundEnabled) {
        playScanBeep();
      }
      if (navigator.vibrate) {
        navigator.vibrate(70);
      }

      navigate(`/mitra/hasil/${encodeURIComponent(clean)}`);
    },
    [navigate, soundEnabled],
  );

  // Real camera stream + continuous jsQR decoding loop
  useEffect(() => {
    let cancelled = false;
    let rafId = 0;
    const videoElement = videoRef.current;

    async function requestCameraStream(): Promise<MediaStream> {
      try {
        return await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        });
      } catch {
        return navigator.mediaDevices.getUserMedia({
          video: true,
          audio: false,
        });
      }
    }

    async function startCamera() {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        if (!cancelled) {
          setCameraError('Browser tidak mendukung akses kamera.');
          setCameraState('fallback');
        }
        return;
      }

      setCameraState('initializing');
      setCameraError(null);

      try {
        const stream = await requestCameraStream();
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => undefined);
        }
        setCameraState('active');

        const scanFrame = () => {
          if (cancelled || scanLockRef.current) return;
          const video = videoRef.current;
          const canvas = canvasRef.current;
          if (video && canvas && video.readyState >= video.HAVE_CURRENT_DATA) {
            const width = video.videoWidth || 320;
            const height = video.videoHeight || 240;
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d', { willReadFrequently: true });
            if (ctx) {
              ctx.drawImage(video, 0, 0, width, height);
              const imgData = ctx.getImageData(0, 0, width, height);
              const decoded = jsQR(imgData.data, imgData.width, imgData.height);
              if (decoded?.data) {
                handleDetectedCode(decoded.data);
                return;
              }
            }
          }
          rafId = window.requestAnimationFrame(scanFrame);
        };
        rafId = window.requestAnimationFrame(scanFrame);
      } catch (err) {
        if (!cancelled) {
          const message =
            err instanceof Error && err.name === 'NotAllowedError'
              ? 'Izin kamera ditolak. Izinkan akses kamera di ikon gembok/kamera browser.'
              : 'Kamera tidak tersedia atau sedang dipakai aplikasi lain.';
          setCameraError(message);
          setCameraState('fallback');
        }
      }
    }

    void startCamera();

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      if (videoElement) {
        videoElement.srcObject = null;
      }
    };
  }, [cameraAttempt, handleDetectedCode]);

  const handleToggleTorch = async () => {
    const next = !flashOn;
    setFlashOn(next);
    const track = streamRef.current?.getVideoTracks()[0];
    if (track) {
      try {
        await track.applyConstraints({
          advanced: [{ torch: next } as unknown as MediaTrackConstraintSet],
        });
      } catch {
        showToast({
          variant: 'info',
          title: 'Lampu senter tidak didukung di perangkat ini',
        });
      }
    }
  };

  return (
    <div className="flex flex-1 flex-col bg-slate-950 text-white">
      {/* Viewfinder Area */}
      <div className="relative flex flex-1 flex-col items-center justify-between overflow-hidden p-4 pt-safe">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className={
            cameraState === 'active'
              ? 'absolute inset-0 h-full w-full object-cover opacity-90'
              : 'pointer-events-none absolute inset-0 h-full w-full opacity-0'
          }
        />
        <canvas ref={canvasRef} className="hidden" />

        {/* Translucent Top Header */}
        <div className="relative z-10 flex w-full items-center justify-between gap-2 pt-2">
          <button
            type="button"
            onClick={() => navigate('/mitra')}
            className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-slate-900/75 text-white backdrop-blur-sm hover:bg-slate-800"
            aria-label="Kembali"
          >
            <ChevronLeft className="h-7 w-7" strokeWidth={2} />
          </button>

          <div className="rounded-pill bg-slate-900/80 px-4 py-2 text-center text-caption font-bold text-white backdrop-blur-sm">
            Arahkan kamera ke kode QR tiket pengunjung
          </div>

          <button
            type="button"
            onClick={() => setSoundEnabled((v) => !v)}
            className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-slate-900/75 text-white backdrop-blur-sm"
            aria-label={soundEnabled ? 'Matikan suara scan' : 'Nyalakan suara scan'}
          >
            {soundEnabled ? (
              <Volume2 className="h-5 w-5" strokeWidth={1.75} />
            ) : (
              <VolumeX className="h-5 w-5 text-slate-400" strokeWidth={1.75} />
            )}
          </button>
        </div>

        {/* Center Reticle with Glowing #38BDF8 Corners */}
        <div className="relative z-10 my-4 flex flex-col items-center">
          <div className="relative flex h-60 w-60 items-center justify-center rounded-[24px] border border-white/25 bg-slate-900/40 backdrop-blur-[1px]">
            <span className="absolute -top-1 -left-1 h-9 w-9 rounded-tl-[20px] border-t-4 border-l-4 border-[#38BDF8]" />
            <span className="absolute -top-1 -right-1 h-9 w-9 rounded-tr-[20px] border-t-4 border-r-4 border-[#38BDF8]" />
            <span className="absolute -bottom-1 -left-1 h-9 w-9 rounded-bl-[20px] border-b-4 border-l-4 border-[#38BDF8]" />
            <span className="absolute -bottom-1 -right-1 h-9 w-9 rounded-br-[20px] border-b-4 border-r-4 border-[#38BDF8]" />

            <div className="animate-pulse motion-reduce:animate-none h-0.5 w-48 rounded-full bg-[#38BDF8] shadow-[0_0_10px_#38BDF8]" />

            <div className="pointer-events-none absolute inset-x-0 bottom-3 text-center">
              <span className="inline-flex items-center gap-1 rounded-pill bg-slate-900/80 px-3 py-1 text-[11px] font-semibold text-[#BAE6FD]">
                <Camera className="h-3.5 w-3.5" strokeWidth={1.5} />
                {cameraState === 'active'
                  ? 'Kamera Aktif · Memindai QR'
                  : cameraState === 'initializing'
                    ? 'Menyalakan Kamera...'
                    : 'Mode Simulasi Pemindai'}
              </span>
            </div>
          </div>

          {cameraState === 'fallback' && (
            <div className="mt-3 flex flex-col items-center gap-2 text-center">
              {cameraError && (
                <p className="max-w-[280px] text-caption text-amber-200">{cameraError}</p>
              )}
              <button
                type="button"
                onClick={() => setCameraAttempt((n) => n + 1)}
                className="min-h-[40px] rounded-pill border border-[#38BDF8]/50 bg-slate-900/80 px-4 text-caption font-semibold text-[#BAE6FD] hover:bg-slate-800"
              >
                Coba Nyalakan Kamera Lagi
              </button>
            </div>
          )}

          {/* Demo / No-Camera Quick Example Pills */}
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {sampleValidToday && (
              <button
                type="button"
                onClick={() => handleDetectedCode(sampleValidToday.code)}
                className="min-h-[44px] rounded-pill bg-[#0284C7] px-3.5 text-caption font-bold text-white shadow-soft"
              >
                Pakai Tiket Contoh ({sampleValidToday.code})
              </button>
            )}
            {sampleUsed && (
              <button
                type="button"
                onClick={() => handleDetectedCode(sampleUsed.code)}
                className="min-h-[44px] rounded-pill bg-amber-500/25 px-3.5 text-caption font-semibold text-amber-200"
              >
                Contoh Sudah Dipakai ({sampleUsed.code})
              </button>
            )}
            {sampleWrongDate && (
              <button
                type="button"
                onClick={() => handleDetectedCode(sampleWrongDate.code)}
                className="min-h-[44px] rounded-pill bg-white/15 px-3.5 text-caption font-semibold text-white"
              >
                Beda Tanggal ({sampleWrongDate.code})
              </button>
            )}
            {sampleUnpaid && (
              <button
                type="button"
                onClick={() => handleDetectedCode(sampleUnpaid.code)}
                className="min-h-[44px] rounded-pill bg-red-500/25 px-3.5 text-caption font-semibold text-red-200"
              >
                Belum Lunas ({sampleUnpaid.code})
              </button>
            )}
          </div>
        </div>

        <div className="h-1" />
      </div>

      {/* Bottom White Card (radius 24 top) */}
      <div className="relative z-10 rounded-t-[24px] bg-surface px-4 pt-5 pb-6 text-ink shadow-sheet">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <QrCode className="h-5 w-5 text-ocean" strokeWidth={1.75} />
            <p className="text-subtitle font-extrabold text-ink">
              Kamera bermasalah? Ketik kode tiket
            </p>
          </div>
          <Button
            size="sm"
            variant={flashOn ? 'secondary' : 'outline'}
            onClick={() => void handleToggleTorch()}
            leftIcon={<Flashlight className="h-4 w-4" strokeWidth={1.75} />}
          >
            Senter
          </Button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!manualCode.trim()) {
              showToast({ variant: 'warning', title: 'Masukkan kode tiket terlebih dahulu' });
              return;
            }
            handleDetectedCode(manualCode);
          }}
          className="flex gap-2"
        >
          <div className="flex-1">
            <Input
              mitraSize
              placeholder="Contoh: WK-106"
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value.toUpperCase())}
            />
          </div>
          <Button type="submit" size="mitra" className="min-w-[88px]">
            Cek
          </Button>
        </form>
      </div>
    </div>
  );
}
