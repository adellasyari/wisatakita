import { cn } from '@/lib/cn';
import type { Booking, Destination, Guide } from '@/types';
import { addMonths, format, getDay, getDaysInMonth, startOfMonth, subMonths } from 'date-fns';
import { id as idLocale } from 'date-fns/locale';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useMemo, useState } from 'react';

export interface BookingCalendarProps {
  destination: Destination;
  bookings: Booking[];
  selectedDate: string;
  onSelectDate: (dateKey: string) => void;
  visitorCount: number;
  selectedGuide?: Guide | null;
  excludeBookingId?: string;
}

const WEEKDAY_HEADERS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

function toDateKey(year: number, monthIndex: number, day: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function BookingCalendar({
  destination,
  bookings,
  selectedDate,
  onSelectDate,
  visitorCount,
  selectedGuide,
  excludeBookingId,
}: BookingCalendarProps) {
  const initialDate = useMemo(() => {
    if (selectedDate) {
      const parsed = new Date(`${selectedDate}T08:00:00+07:00`);
      if (!Number.isNaN(parsed.getTime())) return startOfMonth(parsed);
    }
    return startOfMonth(new Date());
  }, [selectedDate]);

  const [viewMonth, setViewMonth] = useState<Date>(initialDate);

  const todayKey = useMemo(() => format(new Date(), 'yyyy-MM-dd'), []);

  const quotaUsedByDate = useMemo(() => {
    const map = new Map<string, number>();
    const nowMs = Date.now();
    for (const b of bookings) {
      if (excludeBookingId && b.id === excludeBookingId) continue;
      if (b.destinationId !== destination.id) continue;
      const isPendingActive =
        b.status === 'menunggu_pembayaran' && new Date(b.expiresAt).getTime() > nowMs;
      if (b.status === 'lunas' || b.status === 'digunakan' || isPendingActive) {
        map.set(b.visitDate, (map.get(b.visitDate) ?? 0) + b.visitorCount);
      }
    }
    return map;
  }, [bookings, destination.id, excludeBookingId]);

  const guideBookedDates = useMemo(() => {
    if (!selectedGuide) return new Set<string>();
    const set = new Set<string>(selectedGuide.unavailableDates);
    const nowMs = Date.now();
    for (const b of bookings) {
      if (excludeBookingId && b.id === excludeBookingId) continue;
      if (b.guideId !== selectedGuide.id) continue;
      const isPendingActive =
        b.status === 'menunggu_pembayaran' && new Date(b.expiresAt).getTime() > nowMs;
      if (b.status === 'lunas' || isPendingActive) {
        set.add(b.visitDate);
      }
    }
    return set;
  }, [bookings, excludeBookingId, selectedGuide]);

  const year = viewMonth.getFullYear();
  const monthIndex = viewMonth.getMonth();
  const firstWeekday = getDay(viewMonth);
  const totalDays = getDaysInMonth(viewMonth);

  const selectedRemaining = useMemo(() => {
    if (!selectedDate) return destination.dailyQuota;
    const used = quotaUsedByDate.get(selectedDate) ?? 0;
    return Math.max(0, destination.dailyQuota - used);
  }, [destination.dailyQuota, quotaUsedByDate, selectedDate]);

  return (
    <div className="rounded-card border border-line bg-surface p-4 shadow-soft">
      {/* Month navigation */}
      <div className="mb-3 flex items-center justify-between">
        <button
          type="button"
          aria-label="Bulan sebelumnya"
          onClick={() => setViewMonth((prev) => subMonths(prev, 1))}
          className="inline-flex h-9 w-9 items-center justify-center rounded-button border border-line bg-surface text-ink transition-colors hover:bg-canvas"
        >
          <ChevronLeft className="h-4 w-4" strokeWidth={1.5} />
        </button>

        <p className="text-label font-bold capitalize text-ink">
          {format(viewMonth, 'MMMM yyyy', { locale: idLocale })}
        </p>

        <button
          type="button"
          aria-label="Bulan berikutnya"
          onClick={() => setViewMonth((prev) => addMonths(prev, 1))}
          className="inline-flex h-9 w-9 items-center justify-center rounded-button border border-line bg-surface text-ink transition-colors hover:bg-canvas"
        >
          <ChevronRight className="h-4 w-4" strokeWidth={1.5} />
        </button>
      </div>

      {/* Weekday header */}
      <div className="mb-1.5 grid grid-cols-7 gap-1 text-center">
        {WEEKDAY_HEADERS.map((label) => (
          <span key={label} className="text-[11px] font-semibold text-muted">
            {label}
          </span>
        ))}
      </div>

      {/* Calendar grid */}
      <div className="grid grid-cols-7 gap-1">
        {Array.from({ length: firstWeekday }).map((_, idx) => (
          <div key={`empty-${idx}`} className="h-10" />
        ))}

        {Array.from({ length: totalDays }).map((_, idx) => {
          const dayNum = idx + 1;
          const dateKey = toDateKey(year, monthIndex, dayNum);
          const isPast = dateKey < todayKey;
          const used = quotaUsedByDate.get(dateKey) ?? 0;
          const remaining = Math.max(0, destination.dailyQuota - used);
          const quotaFull = remaining < visitorCount;
          const guideUnavailable = guideBookedDates.has(dateKey);
          const closedByPartner = !destination.isPartnerOpenOverride;
          const disabled = isPast || quotaFull || guideUnavailable || closedByPartner;
          const isSelected = selectedDate === dateKey;

          return (
            <button
              key={dateKey}
              type="button"
              disabled={disabled}
              onClick={() => onSelectDate(dateKey)}
              className={cn(
                'flex h-10 flex-col items-center justify-center rounded-button text-caption font-semibold transition-all',
                isSelected
                  ? 'bg-ocean text-surface shadow-soft'
                  : disabled
                    ? 'cursor-not-allowed bg-slate-100/80 text-slate-300 line-through'
                    : 'bg-canvas text-ink hover:bg-iceblue hover:text-ocean',
              )}
              aria-label={`Tanggal ${dayNum}, ${disabled ? 'tidak tersedia' : `sisa kuota ${remaining}`}`}
            >
              <span className="tabular-nums">{dayNum}</span>
              {!isPast && !isSelected && quotaFull && (
                <span className="text-[9px] font-bold leading-none text-status-warningText no-underline">
                  Penuh
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Quota / status helper footer */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line/70 pt-2.5 text-caption">
        {!destination.isPartnerOpenOverride ? (
          <span className="font-semibold text-status-warningText">
            Destinasi sedang tutup sementara oleh Pokdarwis.
          </span>
        ) : selectedDate ? (
          <>
            <span className="text-muted">
              Sisa kuota tgl {format(new Date(`${selectedDate}T08:00:00+07:00`), 'd MMM', { locale: idLocale })}:
            </span>
            <span className="font-bold tabular-nums text-ocean">
              {selectedRemaining} / {destination.dailyQuota} pengunjung
            </span>
          </>
        ) : (
          <span className="text-muted">Pilih tanggal kunjungan yang tersedia.</span>
        )}
      </div>
    </div>
  );
}

