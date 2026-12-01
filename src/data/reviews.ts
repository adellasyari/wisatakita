import type { ExtortionReportRecord, Review, RoadReport } from '@/types';

export const SEED_REVIEWS: Review[] = [
  {
    id: 'rev-1',
    bookingId: 'bkg-2',
    destinationId: 'dest-3',
    userId: 'usr-wisatawan-1',
    userName: 'Raka Pratama',
    ratingService: 5,
    ratingAccess: 4,
    ratingCleanliness: 5,
    overallRating: 5,
    comment:
      'Petugas loket ramah dan langsung scan QR tanpa biaya tambahan. Tangga turun agak licin setelah gerimis pagi, pakai sandal gunung sangat membantu.',
    photos: [
      'https://images.unsplash.com/photo-1432405972618-c60b0225b8f9?auto=format&fit=crop&w=700&q=80',
    ],
    isFeeAccurate: true,
    visitDate: '2026-11-20',
    helpfulCount: 9,
    helpfulUserIds: ['usr-wisatawan-2'],
    mitraReply: {
      authorName: 'Pokdarwis Semeru Asri',
      body: 'Terima kasih Mas Raka atas ulasannya. Tim jalur sudah menambah pegangan bambu baru di anak tangga menuju lembah.',
      createdAt: '2026-11-21T09:00:00+07:00',
    },
    createdAt: '2026-11-20T15:10:00+07:00',
  },
  {
    id: 'rev-2',
    bookingId: 'bkg-hist-101',
    destinationId: 'dest-1',
    userId: 'usr-wisatawan-2',
    userName: 'Dina Maharani',
    guideId: 'guide-1',
    ratingService: 5,
    ratingAccess: 3,
    ratingCleanliness: 5,
    overallRating: 4.3,
    comment:
      'Air terjun di tepi pantai bersih sekali. Akses 4 km terakhir memang menantang untuk mobil rendah, sebaiknya titip kendaraan di Lenggoksono.',
    isFeeAccurate: true,
    visitDate: '2026-11-18',
    helpfulCount: 6,
    helpfulUserIds: ['usr-wisatawan-1'],
    createdAt: '2026-11-18T17:20:00+07:00',
  },
  {
    id: 'rev-3',
    bookingId: 'bkg-hist-102',
    destinationId: 'dest-7',
    userId: 'usr-wisatawan-2',
    userName: 'Dina Maharani',
    ratingService: 3,
    ratingAccess: 4,
    ratingCleanliness: 3,
    overallRating: 3.3,
    comment:
      'Pemandangan tebing kapurnya unik, tetapi di dekat pintu dalam ada oknum yang meminta uang parkir tambahan di luar karcis resmi.',
    isFeeAccurate: false,
    extortionReport: {
      amount: 10000,
      locationNote: 'Area parkir dekat kolam biru sisi barat',
      lokasiKejadian: 'parkir_liar',
      moderationStatus: 'baru',
    },
    visitDate: '2026-11-16',
    helpfulCount: 14,
    helpfulUserIds: ['usr-wisatawan-1'],
    createdAt: '2026-11-16T14:05:00+07:00',
  },
  {
    id: 'rev-4',
    bookingId: 'bkg-hist-103',
    destinationId: 'dest-2',
    userId: 'usr-wisatawan-1',
    userName: 'Raka Pratama',
    ratingService: 4,
    ratingAccess: 4,
    ratingCleanliness: 5,
    overallRating: 4.3,
    comment:
      'Suasana tenang, cocok buat yang tidak suka keramaian pantai besar. Warung warga buka sejak pukul 07.00 WIB dengan harga wajar.',
    isFeeAccurate: true,
    visitDate: '2026-11-10',
    helpfulCount: 4,
    helpfulUserIds: [],
    createdAt: '2026-11-10T16:40:00+07:00',
  },
];

export const SEED_EXTORTION_REPORTS: ExtortionReportRecord[] = [
  {
    id: 'rep-1',
    bookingId: 'bkg-hist-102',
    destinationId: 'dest-7',
    userId: 'usr-wisatawan-2',
    userName: 'Dina Maharani',
    nominalTambahan: 10000,
    lokasiKejadian: 'parkir_liar',
    deskripsi:
      'Diminta biaya parkir tambahan Rp10.000 di luar karcis resmi dekat area kolam biru sisi barat.',
    photos: [],
    status: 'ditinjau',
    catatanAdmin: 'Sedang dikonfirmasi ke koordinator keamanan kawasan Bukit Jaddih.',
    riwayatStatus: [
      {
        status: 'diterima',
        timestamp: '2026-11-16T14:05:00+07:00',
        note: 'Laporan diterima otomatis dari ulasan terverifikasi.',
      },
      {
        status: 'ditinjau',
        timestamp: '2026-11-17T09:20:00+07:00',
        note: 'Tim verifikasi memeriksa bukti lokasi parkir sisi barat.',
      },
    ],
    createdAt: '2026-11-16T14:05:00+07:00',
    updatedAt: '2026-11-17T09:20:00+07:00',
  },
  {
    id: 'rep-2',
    bookingId: 'bkg-3',
    destinationId: 'dest-7',
    userId: 'usr-wisatawan-1',
    userName: 'Raka Pratama',
    nominalTambahan: 5000,
    lokasiKejadian: 'akses_jalan',
    deskripsi:
      'Ada penjaga portal swadaya sebelum tikungan bukit kapur yang meminta pungutan tanpa karcis resmi.',
    photos: [],
    status: 'diteruskan_ke_pokdarwis',
    catatanAdmin:
      'Sudah diteruskan ke Pokdarwis setempat untuk penertiban titik akses selatan.',
    riwayatStatus: [
      {
        status: 'diterima',
        timestamp: '2026-11-12T10:30:00+07:00',
        note: 'Laporan diterima melalui form pengaduan.',
      },
      {
        status: 'ditinjau',
        timestamp: '2026-11-13T08:40:00+07:00',
        note: 'Diverifikasi sesuai lokasi tiket masuk.',
      },
      {
        status: 'diteruskan_ke_pokdarwis',
        timestamp: '2026-11-14T11:15:00+07:00',
        note: 'Koordinator Pokdarwis menjadwalkan penjagaan loket.',
      },
    ],
    createdAt: '2026-11-12T10:30:00+07:00',
    updatedAt: '2026-11-14T11:15:00+07:00',
  },
];

export const SEED_ROAD_REPORTS: RoadReport[] = [
  {
    id: 'rr-1',
    destinationId: 'dest-1',
    userId: 'usr-wisatawan-2',
    userName: 'Dina Maharani',
    condition: 'makadam_berbatu',
    note: '4 km sebelum pantai ada genangan di bahu jalan cor, motor matic tetap bisa lewat asal pelan.',
    hasSignal: false,
    createdAt: '2026-11-26T11:30:00+07:00',
  },
  {
    id: 'rr-2',
    destinationId: 'dest-3',
    userId: 'usr-wisatawan-1',
    userName: 'Raka Pratama',
    condition: 'aspal_baik',
    note: 'Jalur utama Pronojiwo aspal mulus, parkir luas, sinyal Telkomsel masih ada di loket atas.',
    hasSignal: true,
    createdAt: '2026-11-25T09:15:00+07:00',
  },
];
