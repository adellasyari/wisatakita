import { formatDateId, formatRupiah } from '@/lib/format';
import { ShieldCheck, WifiOff } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { Badge } from './Badge';

export interface QRCardProps {
  code: string;
  destinationName: string;
  visitDate: string;
  visitorCount: number;
  visitorName: string;
  totalPaid: number;
  offlineReady?: boolean;
  usedAt?: string;
}

export function QRCard({
  code,
  destinationName,
  visitDate,
  visitorCount,
  visitorName,
  totalPaid,
  offlineReady = true,
  usedAt,
}: QRCardProps) {
  return (
    <div className="overflow-hidden rounded-card border border-line/80 bg-surface shadow-card">
      {/* Header strip */}
      <div className="flex items-start justify-between gap-2 px-5 pt-5 pb-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-ocean">
            E-Ticket Resmi Pokdarwis
          </p>
          <h3 className="mt-1 text-subtitle font-bold text-ink">{destinationName}</h3>
        </div>
        {offlineReady && (
          <Badge variant="ice" icon={<WifiOff className="h-3 w-3" strokeWidth={1.5} />}>
            Offline
          </Badge>
        )}
      </div>

      {/* QR centerpiece */}
      <div className="mx-5 flex flex-col items-center rounded-card bg-canvas py-5 px-4">
        <div className="rounded-button border border-line/70 bg-surface p-3 shadow-soft">
          <QRCodeSVG
            value={JSON.stringify({ code, destinationName, visitDate, visitorCount })}
            size={156}
            fgColor="#0F172A"
            bgColor="#FFFFFF"
            level="M"
          />
        </div>
        <p className="mt-3 font-mono text-title font-bold tracking-[0.12em] text-ink">{code}</p>
        <p className="mt-0.5 text-caption text-muted">
          Tunjukkan QR ini ke petugas loket di pintu masuk
        </p>
      </div>

      {/* Perforated ticket divider */}
      <div className="relative my-4 flex items-center">
        <span className="-ml-2.5 h-5 w-5 rounded-full border-r border-line/80 bg-canvas" />
        <div className="mx-2 flex-1 border-t border-dashed border-line" />
        <span className="-mr-2.5 h-5 w-5 rounded-full border-l border-line/80 bg-canvas" />
      </div>

      {/* Ticket metadata */}
      <div className="grid grid-cols-2 gap-x-4 gap-y-3 px-5 pb-4 text-label">
        <div>
          <p className="text-caption text-muted">Tanggal</p>
          <p className="font-semibold text-ink">{formatDateId(visitDate, 'EEE, d MMM yyyy')}</p>
        </div>
        <div>
          <p className="text-caption text-muted">Pengunjung</p>
          <p className="font-semibold text-ink">{visitorCount} orang</p>
        </div>
        <div>
          <p className="text-caption text-muted">Pemesan</p>
          <p className="truncate font-semibold text-ink">{visitorName}</p>
        </div>
        <div>
          <p className="text-caption text-muted">Total Bayar</p>
          <p className="font-semibold tabular-nums text-ink">{formatRupiah(totalPaid)}</p>
        </div>
      </div>

      {/* Verification footer */}
      <div className="flex items-center gap-2.5 bg-status-successBg px-5 py-3 text-caption font-semibold text-status-successText">
        <ShieldCheck className="h-4 w-4 shrink-0" strokeWidth={1.5} />
        <span>
          {usedAt
            ? `Sudah divalidasi masuk pada ${formatDateId(usedAt, 'd MMM yyyy, HH:mm')} WIB`
            : 'Tarif resmi terjamin — tidak ada pungutan tambahan di loket.'}
        </span>
      </div>
    </div>
  );
}
