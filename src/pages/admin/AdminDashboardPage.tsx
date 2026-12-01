import { Badge, Card } from '@/components/ui';
import { formatBookingStatusLabel, formatDateId, formatRupiah } from '@/lib/format';
import { useAppStore } from '@/store/useAppStore';
import { useAuthStore } from '@/store/useAuthStore';
import { AlertTriangle, Store, Ticket, TrendingUp } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis } from 'recharts';

const TWELVE_MONTH_GMV = [
  { month: 'Des', total: 8.4 },
  { month: 'Jan', total: 9.8 },
  { month: 'Feb', total: 11.2 },
  { month: 'Mar', total: 10.6 },
  { month: 'Apr', total: 13.5 },
  { month: 'Mei', total: 15.1 },
  { month: 'Jun', total: 14.2 },
  { month: 'Jul', total: 18.6 },
  { month: 'Agu', total: 21.4 },
  { month: 'Sep', total: 19.1 },
  { month: 'Okt', total: 24.8 },
  { month: 'Nov', total: 29.5 },
];

export function AdminDashboardPage() {
  const user = useAuthStore((s) => s.currentUser);
  const bookings = useAppStore((s) => s.bookings);
  const pokdarwis = useAppStore((s) => s.pokdarwis);
  const reviews = useAppStore((s) => s.reviews);
  const destinations = useAppStore((s) => s.destinations);
  const settings = useAppStore((s) => s.settings);

  const paidBookings = bookings.filter((b) => b.status === 'lunas' || b.status === 'digunakan');
  const gmv = paidBookings.reduce((acc, b) => acc + b.totalAmount, 0);
  const netCommission = Math.round(gmv * settings.commissionRate);
  const activePartners = pokdarwis.filter((p) => p.active).length;
  const openExtortion = reviews.filter((r) => !r.isFeeAccurate);

  return (
    <div className="space-y-5 px-4 pb-8 pt-safe">
      <header className="flex items-start justify-between pt-3">
        <div>
          <p className="text-caption font-bold uppercase tracking-[0.06em] text-ocean">
            Konsol Admin
          </p>
          <h1 className="text-display font-bold text-ink">Dashboard</h1>
          <p className="text-label text-muted">Masuk sebagai {user?.name}</p>
        </div>
        <Badge variant="ice">Komisi {Math.round(settings.commissionRate * 100)}%</Badge>
      </header>

      {/* Primary GMV + Net Revenue */}
      <Card variant="editorial" padding="lg" className="space-y-1">
        <div className="flex items-center justify-between">
          <span className="text-label font-medium text-muted">GMV Terverifikasi</span>
          <span className="inline-flex items-center gap-1 rounded-pill bg-status-successBg px-2 py-0.5 text-[11px] font-semibold text-status-successText">
            <TrendingUp className="h-3 w-3" strokeWidth={1.5} />
            +18,4%
          </span>
        </div>
        <p className="text-display font-bold tabular-nums text-ink">{formatRupiah(gmv)}</p>
        <p className="text-caption text-muted">
          Pendapatan bersih komisi platform:{' '}
          <strong className="text-ocean">{formatRupiah(netCommission)}</strong>
        </p>
      </Card>

      {/* Secondary KPIs */}
      <div className="grid grid-cols-3 gap-2.5">
        <Card padding="sm" className="space-y-1">
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted">
            <Ticket className="h-3.5 w-3.5 text-ocean" strokeWidth={1.5} />
            Booking
          </span>
          <p className="text-title font-bold tabular-nums text-ink">{bookings.length}</p>
        </Card>

        <Card padding="sm" className="space-y-1">
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted">
            <Store className="h-3.5 w-3.5 text-ocean" strokeWidth={1.5} />
            Mitra Aktif
          </span>
          <p className="text-title font-bold tabular-nums text-ink">{activePartners}</p>
        </Card>

        <Card padding="sm" className="space-y-1">
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted">
            <AlertTriangle className="h-3.5 w-3.5 text-status-dangerText" strokeWidth={1.5} />
            Pungli
          </span>
          <p className="text-title font-bold tabular-nums text-status-dangerText">
            {openExtortion.length}
          </p>
        </Card>
      </div>

      {/* 12-Month Recharts Chart */}
      <Card padding="md" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-label font-bold text-ink">GMV 12 Bulan Terakhir (Juta Rp)</h2>
          <span className="text-caption text-muted">Des–Nov</span>
        </div>
        <div className="h-[172px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={TWELVE_MONTH_GMV}>
              <XAxis
                dataKey="month"
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#64748B', fontSize: 10 }}
              />
              <Tooltip
                cursor={{ fill: '#EFF6FF' }}
                formatter={(value: number) => [`Rp${value} jt`, 'GMV']}
              />
              <Bar dataKey="total" fill="#0284C7" radius={[6, 6, 3, 3]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {/* Recent Bookings */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-subtitle font-bold text-ink">Booking Terbaru</h2>
          <Link to="/admin/moderasi" className="text-caption font-semibold text-ocean">
            Lihat Semua
          </Link>
        </div>

        <Card padding="none" className="divide-y divide-line overflow-hidden">
          {bookings.slice(0, 4).map((b) => {
            const dest = destinations.find((d) => d.id === b.destinationId);
            return (
              <div key={b.id} className="flex items-center justify-between gap-2 px-4 py-3">
                <div className="min-w-0">
                  <p className="truncate text-label font-bold text-ink">
                    {b.code} · {b.visitorName}
                  </p>
                  <p className="truncate text-caption text-muted">
                    {dest?.name} · {formatDateId(b.visitDate, 'd MMM')}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-label font-bold tabular-nums text-ink">
                    {formatRupiah(b.totalAmount)}
                  </p>
                  <p className="text-[11px] text-ocean">{formatBookingStatusLabel(b.status)}</p>
                </div>
              </div>
            );
          })}
        </Card>
      </section>

      {/* Extortion Alert Quick Link */}
      {openExtortion.length > 0 && (
        <Link to="/admin/moderasi" className="block">
          <Card className="border border-status-dangerBorder/40 bg-status-dangerBg p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 text-status-dangerText">
                <AlertTriangle className="h-5 w-5 shrink-0" strokeWidth={1.75} />
                <div>
                  <p className="text-label font-bold">
                    {openExtortion.length} Laporan Pungli Perlu Ditindaklanjuti
                  </p>
                  <p className="text-caption opacity-90">
                    Ketuk untuk moderasi & teruskan ke Pokdarwis
                  </p>
                </div>
              </div>
            </div>
          </Card>
        </Link>
      )}
    </div>
  );
}
