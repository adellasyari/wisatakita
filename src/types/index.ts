export type UserRole = 'wisatawan' | 'mitra' | 'admin';

export type DestinationCategory =
  'air_terjun' | 'pantai_rintisan' | 'desa_wisata' | 'pegunungan' | 'goa_karst';

export type RoadCondition = 'aspal_baik' | 'makadam_berbatu' | 'tanah_licin' | 'curam_sempit';

export type RoadDifficulty = 'mudah' | 'sedang' | 'menantang';

export type BookingStatus =
  'menunggu_pembayaran' | 'lunas' | 'digunakan' | 'kedaluwarsa' | 'dibatalkan';

export type PaymentMethod = 'qris' | 'ewallet' | 'va_bank';

export type VerificationStatus = 'pending' | 'disetujui' | 'ditolak';

export interface UserPreferences {
  travelStyle: 'santai' | 'petualang' | 'keluarga' | 'fotografi';
  categories: DestinationCategory[];
  favoriteTags?: string[];
  needs: Array<'akses_mobil' | 'ramah_anak' | 'sinyal_stabil' | 'bebas_pungli'>;
  travelNeeds?: Array<'kondisi_jalan_sinyal' | 'peta_offline' | 'butuh_pemandu'>;
  completed: boolean;
}

export interface User {
  id: string;
  name: string;
  email: string;
  emailVerified?: boolean;
  phone: string;
  city?: string;
  role: UserRole;
  avatarUrl?: string;
  isPremium: boolean;
  premiumUntil?: string;
  guideLanguagePrefs?: string[];
  pokdarwisId?: string;
  verificationStatus?: VerificationStatus;
  preferences?: UserPreferences;
  notificationPrefs: {
    booking: boolean;
    destinationStatus: boolean;
    weatherAndRoute?: boolean;
    community: boolean;
    promo: boolean;
  };
  createdAt: string;
}

export interface Pokdarwis {
  id: string;
  name: string;
  village: string;
  regency: string;
  coordinatorName: string;
  phone: string;
  whatsappUrl: string;
  bankName: string;
  bankAccountNumber: string;
  bankAccountHolder: string;
  verificationStatus: VerificationStatus;
  rejectedReason?: string;
  active: boolean;
  createdAt: string;
}

export interface RoadSegment {
  condition: 'aspal_baik' | 'makadam';
  points: Array<[number, number]>;
}

export interface BlankSpotPoint {
  lat: number;
  lng: number;
  label: string;
}

export interface Destination {
  id: string;
  slug: string;
  name: string;
  regency: string;
  district: string;
  category: DestinationCategory;
  description: string;
  accessSummary: string;
  coordinates: {
    lat: number;
    lng: number;
  };
  htm: {
    weekday: number;
    weekend: number;
    parkingMotor: number;
    parkingCar: number;
    updatedAt: string;
    updatedByName: string;
  };
  operationalHours: {
    open: string;
    close: string;
  };
  isPartnerOpenOverride: boolean;
  closureReason?: string;
  estimatedReopen?: string;
  dailyQuota: number;
  quotaByDate?: Record<string, number>;
  facilities?: string[];
  partnerRoadNote?: string;
  partnerSignalNote?: string;
  pokdarwisId: string;
  roadDifficulty: RoadDifficulty;
  roadSegments: RoadSegment[];
  blankSpotPoints: BlankSpotPoint[];
  culturalTrivia: Array<{
    title: string;
    body: string;
  }>;
  images: string[];
  rating: number;
  reviewCount: number;
  bebasPungliPercentage: number;
  extortionReportCount: number;
  status: 'tayang' | 'draf';
  verifiedToday: boolean;
}

export interface Guide {
  id: string;
  name: string;
  gender: 'L' | 'P';
  regency: string;
  languages: string[];
  maxGroupSize: number;
  pricePerDay: number;
  specialty?: string;
  activeSince?: string;
  bio: string;
  experienceYears: number;
  phone: string;
  destinationIds: string[];
  avatarUrl: string;
  galleryUrls: string[];
  rating: number;
  reviewCount: number;
  isPriorityPartner: boolean;
  verificationStatus: VerificationStatus;
  rejectedReason?: string;
  unavailableDates: string[];
}

export type ParkingOption = 'tanpa_parkir' | 'motor' | 'mobil';

export interface BookingStatusLog {
  status: BookingStatus;
  timestamp: string;
  note?: string;
}

export interface Booking {
  id: string;
  code: string;
  userId: string;
  visitorName: string;
  visitorPhone?: string;
  notes?: string;
  destinationId: string;
  pokdarwisId: string;
  visitDate: string;
  visitorCount: number;
  parkingOption?: ParkingOption;
  parkingFee?: number;
  guideId?: string;
  ticketSubtotal: number;
  guideFee: number;
  platformFee: number;
  serviceFee: number;
  qrisPlatformCost?: number;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  status: BookingStatus;
  expiresAt: string;
  paidAt?: string;
  usedAt?: string;
  cancelledAt?: string;
  refundAmount?: number;
  cancelReason?: string;
  rescheduleCount?: number;
  qrSignature?: string;
  statusHistory?: BookingStatusLog[];
  offlineReady: boolean;
  createdAt: string;
}

export type ExtortionLocation = 'loket_masuk' | 'parkir_liar' | 'akses_jalan' | 'lainnya';

export type ExtortionReportStatus =
  | 'diterima'
  | 'ditinjau'
  | 'diteruskan_ke_pokdarwis'
  | 'selesai'
  | 'ditolak';

export interface ExtortionReportStatusLog {
  status: ExtortionReportStatus;
  timestamp: string;
  note?: string;
}

export interface ExtortionReportRecord {
  id: string;
  bookingId?: string;
  destinationId: string;
  userId: string;
  userName: string;
  nominalTambahan: number;
  lokasiKejadian: ExtortionLocation;
  deskripsi: string;
  photos: string[];
  status: ExtortionReportStatus;
  catatanAdmin?: string;
  riwayatStatus: ExtortionReportStatusLog[];
  createdAt: string;
  updatedAt: string;
}

export interface ReviewReply {
  authorName: string;
  body: string;
  createdAt: string;
}

export interface ExtortionReportDetail {
  amount: number;
  locationNote: string;
  lokasiKejadian?: ExtortionLocation;
  photoUrl?: string;
  photos?: string[];
  moderationStatus: 'baru' | 'ditindaklanjuti' | 'diteruskan_pokdarwis' | 'selesai';
  adminNote?: string;
}

export interface Review {
  id: string;
  bookingId: string;
  destinationId: string;
  userId: string;
  userName: string;
  guideId?: string;
  ratingService: number;
  ratingAccess: number;
  ratingCleanliness: number;
  overallRating: number;
  comment: string;
  photos?: string[];
  isFeeAccurate: boolean;
  extortionReport?: ExtortionReportDetail;
  visitDate?: string;
  helpfulCount?: number;
  helpfulUserIds?: string[];
  mitraReply?: ReviewReply;
  updatedAt?: string;
  createdAt: string;
}

export interface RoadReport {
  id: string;
  destinationId: string;
  userId: string;
  userName: string;
  condition: RoadCondition;
  note: string;
  hasSignal: boolean;
  createdAt: string;
}

export interface CommunityComment {
  id: string;
  authorName: string;
  body: string;
  createdAt: string;
}

export type RoadStatusTag = 'Aman' | 'Licin' | 'Rusak' | 'Tutup';

export interface CommunityPost {
  id: string;
  type: 'ulasan_rute' | 'trivia_budaya';
  postKind?: 'kondisi_rute' | 'ulasan' | 'cerita';
  authorId: string;
  authorName: string;
  authorRoleLabel: string;
  destinationId?: string;
  title: string;
  excerpt: string;
  body: string;
  imageUrl?: string;
  roadStatus?: RoadStatusTag;
  likesCount: number;
  likedByUserIds: string[];
  savedByUserIds: string[];
  reportedByUserIds?: string[];
  comments: CommunityComment[];
  createdAt: string;
}

export interface TriviaArticleBlock {
  type: 'paragraph' | 'quote' | 'image';
  content: string;
  caption?: string;
}

export interface TriviaArticle {
  id: string;
  title: string;
  category: string;
  destinationId: string;
  author: string;
  readMinutes: number;
  heroImage: string;
  excerpt: string;
  isPremiumOnly?: boolean;
  blocks: TriviaArticleBlock[];
  uniqueFact: string;
  createdAt: string;
}

export type SubscriptionStatus = 'gratis' | 'aktif' | 'dibatalkan_berlaku_sampai';

export interface SubscriptionInvoice {
  id: string;
  date: string;
  amount: number;
  method: PaymentMethod;
  status: 'lunas' | 'dibatalkan';
  periodLabel: string;
}

export interface SubscriptionRecord {
  userId: string;
  status: SubscriptionStatus;
  planName: string;
  pricePerMonth: number;
  startDate?: string;
  endDate?: string;
  invoices: SubscriptionInvoice[];
}

export interface Payout {
  id: string;
  pokdarwisId: string;
  pokdarwisName: string;
  periodLabel: string;
  scheduledMonday: string;
  bookingCount: number;
  grossAmount: number;
  commissionAmount: number;
  netAmount: number;
  status: 'menunggu' | 'disetujui' | 'ditolak';
  adminNote?: string;
  processedAt?: string;
}

export interface AppNotification {
  id: string;
  userId: string;
  title: string;
  body: string;
  category: 'pembayaran' | 'status_destinasi' | 'laporan' | 'pencairan' | 'sistem' | 'cuaca';
  read: boolean;
  linkTo?: string;
  createdAt: string;
}

export interface PlatformSettings {
  commissionRate: number;
  payoutScheduleDay: string;
  qrisServiceFee: number;
  enabledPaymentMethods: PaymentMethod[];
  extortionThresholdCount: number;
}

export type MitraFontScale = 'normal' | 'besar' | 'sangat_besar';

export interface DestinationChangeLog {
  id: string;
  destinationId: string;
  pokdarwisId: string;
  actorName: string;
  changeType: 'status' | 'harga' | 'jam_buka' | 'info' | 'kuota';
  fromValue: string;
  toValue: string;
  reason?: string;
  timestamp: string;
}

export type PartnerTicketValidateOutcome =
  | 'valid'
  | 'sudah_digunakan'
  | 'tanggal_salah'
  | 'destinasi_salah'
  | 'belum_lunas'
  | 'dibatalkan'
  | 'tidak_ditemukan';

export interface PartnerTicketValidateResult {
  valid: boolean;
  outcome: PartnerTicketValidateOutcome;
  alreadyUsed?: boolean;
  message: string;
  booking?: Booking;
}
