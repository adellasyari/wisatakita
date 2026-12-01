import { format, parseISO } from 'date-fns';
import { id as idLocale } from 'date-fns/locale';
import type { BookingStatus, DestinationCategory, RoadCondition, RoadDifficulty } from '@/types';

export function formatRupiah(amount: number): string {
  const rounded = Math.round(amount);
  const formatted = new Intl.NumberFormat('id-ID').format(rounded);
  return `Rp${formatted}`;
}

export function formatDateId(dateInput: string | Date, pattern = 'EEEE, d MMM yyyy'): string {
  const date = typeof dateInput === 'string' ? parseISO(dateInput) : dateInput;
  if (Number.isNaN(date.getTime())) return String(dateInput);
  return format(date, pattern, { locale: idLocale });
}

export function formatTimeWib(dateInput: string | Date): string {
  const date = typeof dateInput === 'string' ? parseISO(dateInput) : dateInput;
  if (Number.isNaN(date.getTime())) return '';
  return `${format(date, 'HH:mm', { locale: idLocale })} WIB`;
}

export function formatCategoryLabel(category: DestinationCategory): string {
  const labels: Record<DestinationCategory, string> = {
    air_terjun: 'Air Terjun',
    pantai_rintisan: 'Pantai Rintisan',
    desa_wisata: 'Desa Wisata',
    pegunungan: 'Pegunungan',
    goa_karst: 'Goa & Karst',
  };
  return labels[category];
}

export function formatDifficultyLabel(difficulty: RoadDifficulty): string {
  const labels: Record<RoadDifficulty, string> = {
    mudah: 'Akses Mudah',
    sedang: 'Medan Sedang',
    menantang: 'Medan Menantang',
  };
  return labels[difficulty];
}

export function formatRoadConditionLabel(condition: RoadCondition): string {
  const labels: Record<RoadCondition, string> = {
    aspal_baik: 'Aspal Baik',
    makadam_berbatu: 'Makadam Berbatu',
    tanah_licin: 'Tanah Licin',
    curam_sempit: 'Curam & Sempit',
  };
  return labels[condition];
}

export function formatBookingStatusLabel(status: BookingStatus): string {
  const labels: Record<BookingStatus, string> = {
    menunggu_pembayaran: 'Menunggu Pembayaran',
    lunas: 'Lunas',
    digunakan: 'Sudah Digunakan',
    kedaluwarsa: 'Kedaluwarsa',
    dibatalkan: 'Dibatalkan',
  };
  return labels[status];
}

export function isDestinationCurrentlyOpen(
  openTime: string,
  closeTime: string,
  isPartnerOpenOverride: boolean,
  now: Date = new Date(),
): boolean {
  if (!isPartnerOpenOverride) return false;
  const [openH = 0, openM = 0] = openTime.split(':').map(Number);
  const [closeH = 23, closeM = 59] = closeTime.split(':').map(Number);
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const openMinutes = openH * 60 + openM;
  const closeMinutes = closeH * 60 + closeM;
  return currentMinutes >= openMinutes && currentMinutes <= closeMinutes;
}
