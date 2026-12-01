import type { Destination, Guide, ParkingOption, PaymentMethod } from '@/types';

export interface BookingPricingInput {
  destination: Pick<Destination, 'htm'>;
  visitDate: string;
  visitorCount: number;
  parkingOption: ParkingOption;
  guide?: Pick<Guide, 'pricePerDay'> | null;
  paymentMethod: PaymentMethod;
}

export interface BookingPricingBreakdown {
  unitTicketPrice: number;
  isWeekend: boolean;
  ticketSubtotal: number;
  parkingFee: number;
  guideFee: number;
  /** Biaya layanan yang dibebankan ke wisatawan (Rp0 untuk QRIS, biaya admin realistis untuk e-wallet/VA) */
  serviceFee: number;
  /** Biaya MDR QRIS 0,7% ditanggung platform (internal) */
  qrisPlatformCost: number;
  /** Komisi internal 10% dari pemandu (dicatat internal, tidak ditampilkan ke wisatawan) */
  guideInternalCommission: number;
  totalAmount: number;
}

export function getServiceFeeForMethod(method: PaymentMethod): number {
  switch (method) {
    case 'qris':
      return 0;
    case 'ewallet':
      return 2500;
    case 'va_bank':
      return 4000;
  }
}

export function isWeekendVisitDate(visitDate: string): boolean {
  const parsed = new Date(`${visitDate}T08:00:00+07:00`);
  if (Number.isNaN(parsed.getTime())) return false;
  const day = parsed.getDay();
  return day === 0 || day === 6;
}

export function calculateBookingPricing(input: BookingPricingInput): BookingPricingBreakdown {
  const weekend = isWeekendVisitDate(input.visitDate);
  const unitTicketPrice = Math.round(
    weekend ? input.destination.htm.weekend : input.destination.htm.weekday,
  );
  const count = Math.max(1, Math.round(input.visitorCount));
  const ticketSubtotal = Math.round(unitTicketPrice * count);

  const parkingFee =
    input.parkingOption === 'motor'
      ? Math.round(input.destination.htm.parkingMotor)
      : input.parkingOption === 'mobil'
        ? Math.round(input.destination.htm.parkingCar)
        : 0;

  const guideFee = input.guide ? Math.round(input.guide.pricePerDay) : 0;
  const serviceFee = getServiceFeeForMethod(input.paymentMethod);

  const subtotalBeforeService = ticketSubtotal + parkingFee + guideFee;
  const qrisPlatformCost =
    input.paymentMethod === 'qris' ? Math.round(subtotalBeforeService * 0.007) : 0;
  const guideInternalCommission = Math.round(guideFee * 0.1);
  const totalAmount = Math.round(subtotalBeforeService + serviceFee);

  return {
    unitTicketPrice,
    isWeekend: weekend,
    ticketSubtotal,
    parkingFee,
    guideFee,
    serviceFee,
    qrisPlatformCost,
    guideInternalCommission,
    totalAmount,
  };
}

