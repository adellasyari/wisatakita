import type {
  AppNotification,
  CommunityPost,
  PlatformSettings,
  SubscriptionRecord,
  TriviaArticle,
} from '@/types';

export const SEED_COMMUNITY_POSTS: CommunityPost[] = [
  {
    id: 'post-1',
    type: 'ulasan_rute',
    postKind: 'kondisi_rute',
    authorId: 'usr-wisatawan-2',
    authorName: 'Dina Maharani',
    authorRoleLabel: 'Fotografi Alam',
    destinationId: 'dest-1',
    title: 'Catatan Rute Pagi ke Banyu Anjlok Tanpa Tersesat di Blank Spot',
    excerpt:
      'Simpan paket peta offline sebelum melewati pertigaan Dampit karena sinyal seluler mulai putus setelah kebun cengkeh.',
    body: 'Berangkat pukul 05.30 WIB dari Kota Malang membuat perjalanan terasa jauh lebih santai. Setelah melewati Dampit, jalur mulai menyempit dan berkelok. Sebelum turun ke area Purwodadi, sinyal hampir hilang total sehingga peta offline WisataKita sangat membantu melihat titik turunan curam. Sesampainya di loket Pokdarwis, cukup tunjukkan kode QR di aplikasi dan tidak ada pungutan tambahan sama sekali.',
    imageUrl:
      'https://images.unsplash.com/photo-1473116763249-2faaef81ccda?auto=format&fit=crop&w=900&q=80',
    roadStatus: 'Aman',
    likesCount: 24,
    likedByUserIds: [],
    savedByUserIds: ['usr-wisatawan-1'],
    comments: [
      {
        id: 'cmt-1',
        authorName: 'Mas Bagus Setiawan',
        body: 'Setuju Mbak, minggu ini bagian cor yang retak di KM 2 juga sudah mulai ditambal warga secara gotong royong.',
        createdAt: '2026-11-26T08:15:00+07:00',
      },
    ],
    createdAt: '2026-11-29T19:00:00+07:00',
  },
  {
    id: 'post-2',
    type: 'ulasan_rute',
    postKind: 'kondisi_rute',
    authorId: 'usr-wisatawan-1',
    authorName: 'Raka Pratama',
    authorRoleLabel: 'Petualang',
    destinationId: 'dest-3',
    title: 'Tangga Lembah Kapas Biru Sedikit Licin Setelah Hujan Subuh',
    excerpt:
      'Gunakan alas kaki berpola grip dalam; bambu pegangan baru sudah dipasang oleh Pokdarwis.',
    body: 'Pagi ini debit air di Kapas Biru cukup deras dan kabut turun tipis. Bagian 40 meter pertama anak tangga tanah agak basah dan licin, tetapi tim Pokdarwis Semeru Asri sudah memasang bambu pegangan baru di sisi kanan. Loket buka tepat 06.00 WIB dengan karcis QRIS mulus tanpa antre.',
    imageUrl:
      'https://images.unsplash.com/photo-1432405972618-c60b0225b8f9?auto=format&fit=crop&w=900&q=80',
    roadStatus: 'Licin',
    likesCount: 19,
    likedByUserIds: ['usr-wisatawan-1'],
    savedByUserIds: [],
    comments: [],
    createdAt: '2026-11-28T09:10:00+07:00',
  },
  {
    id: 'post-3',
    type: 'ulasan_rute',
    postKind: 'ulasan',
    authorId: 'usr-wisatawan-2',
    authorName: 'Dina Maharani',
    authorRoleLabel: 'Fotografi Alam',
    destinationId: 'dest-2',
    title: 'Pantai Watu Leter Cocok untuk Piknik Keluarga Tanpa Ombak Tinggi',
    excerpt:
      'Area mangrove rindang dan parkiran resmi dikelola tertib oleh warga.',
    body: 'Dibandingkan pantai selatan lain yang ombaknya besar, teluk Watu Leter jauh lebih tenang. Bawa tikar sendiri karena tempat duduk alami di bawah pohon ketapang sangat nyaman. Tarif parkir mobil Rp15.000 sesuai daftar di aplikasi.',
    imageUrl:
      'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=900&q=80',
    roadStatus: 'Aman',
    likesCount: 15,
    likedByUserIds: [],
    savedByUserIds: [],
    comments: [],
    createdAt: '2026-11-26T15:30:00+07:00',
  },
  {
    id: 'post-4',
    type: 'ulasan_rute',
    postKind: 'cerita',
    authorId: 'usr-mitra-1',
    authorName: 'Pokdarwis Karang Samudra',
    authorRoleLabel: 'Mitra Desa Wisata',
    destinationId: 'dest-11',
    title: 'Akses Kolam Karang Kedung Tumpang Ditutup Sementara Hari Ini',
    excerpt:
      'Gelombang pasang selatan mencapai 3 meter; wisatawan tetap dapat menikmati pemandangan dari tebing atas.',
    body: 'Demi keselamatan bersama, jalur turun ke kolam karang bawah ditutup sementara sampai kondisi pasang surut kembali normal. Pengunjung yang sudah memiliki tiket untuk hari ini berhak melakukan reschedule gratis 1x di halaman Tiket Saya.',
    roadStatus: 'Tutup',
    likesCount: 42,
    likedByUserIds: [],
    savedByUserIds: [],
    comments: [],
    createdAt: '2026-12-01T07:10:00+07:00',
  },
  {
    id: 'post-5',
    type: 'ulasan_rute',
    postKind: 'kondisi_rute',
    authorId: 'usr-wisatawan-1',
    authorName: 'Raka Pratama',
    authorRoleLabel: 'Petualang',
    destinationId: 'dest-6',
    title: 'Perbaikan Jembatan Kayu Menuju Karang Bolong Pacitan Selesai',
    excerpt:
      'Jalur pejalan kaki dari area parkir kini lebih lebar dan aman dilewati bersama anak-anak.',
    body: 'Sempat khawatir karena bulan lalu papan jembatan mulai lapuk, ternyata pekan ini sudah diganti papan baru yang kokoh oleh warga setempat. Waktu tempuh dari parkir ke titik pandang hanya 12 menit santai.',
    roadStatus: 'Aman',
    likesCount: 11,
    likedByUserIds: [],
    savedByUserIds: [],
    comments: [],
    createdAt: '2026-11-24T11:45:00+07:00',
  },
  {
    id: 'post-6',
    type: 'ulasan_rute',
    postKind: 'cerita',
    authorId: 'usr-wisatawan-2',
    authorName: 'Dina Maharani',
    authorRoleLabel: 'Fotografi Alam',
    destinationId: 'dest-12',
    title: 'Pagi Hangat Belajar Menyangrai Kopi Osing di Tungku Tanah Liat',
    excerpt:
      'Warga Kemiren menyambut tamu sejak pukul 08.00 dengan seduhan kopi sangrai kayu bakar.',
    body: 'Selain mengenal arsitektur rumah tikel balung, sesi paling berkesan adalah ikut membolak-balik biji kopi robusta di wajan tanah liat. Aromanya khas dan seluruh hasil penjualan langsung masuk ke keluarga pengelola sanggar desa.',
    imageUrl:
      'https://images.unsplash.com/photo-1518548419970-58e3b4079ab2?auto=format&fit=crop&w=900&q=80',
    roadStatus: 'Aman',
    likesCount: 28,
    likedByUserIds: [],
    savedByUserIds: [],
    comments: [],
    createdAt: '2026-11-22T14:20:00+07:00',
  },
];

export const SEED_TRIVIA_ARTICLES: TriviaArticle[] = [
  {
    id: 'art-1',
    title: 'Air Tawar Bertemu Laut Selatan: Sejarah Mata Air Tebing Banyu Anjlok',
    category: 'Sejarah & Ekologi Pesisir',
    destinationId: 'dest-1',
    author: 'Ditulis bersama Pokdarwis Tirta Lenggoksono',
    readMinutes: 3,
    heroImage:
      'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=900&q=80',
    excerpt:
      'Sebelum ramai dikunjungi wisatawan, mata air tawar di atas tebing Banyu Anjlok menjadi sumber air bersih nelayan Lenggoksono.',
    blocks: [
      {
        type: 'paragraph',
        content:
          'Sejak dekade 1970-an, warga Desa Purwodadi mengenal tebing barat Teluk Lenggoksono bukan sebagai destinasi foto, melainkan tempat mengisi jeriken air tawar setelah melaut seharian. Aliran sungai kecil dari bukit kapur selatan jatuh langsung setinggi 7 meter ke pasir laut.',
      },
      {
        type: 'quote',
        content:
          'Kami menjaga kolam alami di bawah air terjun tetap bebas sabun dan sampo agar ikan karang kecil tetap bertelur di cekungan batu.',
        caption: 'Pak Slamet Riyadi — Koordinator Pokdarwis Tirta Lenggoksono',
      },
      {
        type: 'paragraph',
        content:
          'Di atas bibir air terjun terdapat cekungan batu alami yang dialiri air sejuk pegunungan. Wisatawan disarankan datang sebelum pukul 10.00 WIB saat air laut masih surut untuk melihat batas pertemuan air tawar dan ombak selatan dengan jelas.',
      },
    ],
    uniqueFact:
      'Debit air terjun Banyu Anjlok tetap mengalir sepanjang tahun meski musim kemarau panjang berkat simpanan akuifer bukit karst Malang selatan.',
    createdAt: '2026-11-26T09:00:00+07:00',
  },
  {
    id: 'art-2',
    title: 'Mengapa Atap Rumah Adat Osing Kemiren Punya Empat Sisi Berbeda?',
    category: 'Arsitektur & Adat Osing',
    destinationId: 'dest-12',
    author: 'Ditulis bersama Pokdarwis Desa Adat Kemiren',
    readMinutes: 4,
    heroImage:
      'https://images.unsplash.com/photo-1518548419970-58e3b4079ab2?auto=format&fit=crop&w=900&q=80',
    excerpt:
      'Struktur tikel balung bukan sekadar estetika, melainkan penanda tahap kehidupan penghuni rumah di Desa Kemiren.',
    blocks: [
      {
        type: 'paragraph',
        content:
          'Saat berjalan menyusuri gang batu Desa Kemiren di Banyuwangi, perhatikan bentuk atap rumah kayu jati yang berjajar rapi. Warga Osing membagi bentuk atap menjadi tiga tingkatan sosial yang tidak ditulis di papan nama, tetapi dipahami seluruh desa.',
      },
      {
        type: 'quote',
        content:
          'Atap tikel balung dengan empat bidang miring menandakan keluarga yang telah mandiri, sedangkan cerocogan menandakan rumah pasangan muda.',
      },
      {
        type: 'paragraph',
        content:
          'Tanpa memakai paku besi pada sambungan utama, rumah tradisional Osing dirakit dengan sistem pasak kayu yang membuatnya lentur saat terjadi getaran gempa ringan di lereng Ijen.',
      },
    ],
    uniqueFact:
      'Hingga kini, tradisi mepe kasur (menjemur kasur serempak berwarna merah-hitam di depan rumah) masih rutin digelar warga Kemiren setiap menjelang bersih desa.',
    createdAt: '2026-11-24T13:40:00+07:00',
  },
  {
    id: 'art-3',
    title: 'Spot Foto Rahasia Cahaya Pagi & Gua Lumut Lembah Kapas Biru',
    category: 'Spot Foto Rahasia · Eksklusif',
    destinationId: 'dest-3',
    author: 'Ditulis bersama Pokdarwis Semeru Asri',
    readMinutes: 3,
    heroImage:
      'https://images.unsplash.com/photo-1432405972618-c60b0225b8f9?auto=format&fit=crop&w=900&q=80',
    excerpt:
      'Panduan sudut aman pukul 07.15 WIB saat berkas cahaya matahari membelah kabut lembah di dasar air terjun.',
    isPremiumOnly: true,
    blocks: [
      {
        type: 'paragraph',
        content:
          'Sebagian besar pengunjung langsung berdiri tepat di depan kolam utama dan kehabisan momen karena lensa basah terkena embun deras. Padahal terdapat batu datar aman 35 meter di sisi tenggara jembatan bambu yang bebas cipratan angin.',
      },
      {
        type: 'quote',
        content:
          'Titik koordinat -8.2194, 112.9178 memberi sudut 24mm ideal yang menangkap tebing batu merah kemerahan dan tirai kabut secara utuh.',
        caption: 'Dewi Lestari — Pemandu Fotografi Pronojiwo',
      },
      {
        type: 'paragraph',
        content:
          'Datanglah pada jendela waktu 07.05 hingga 07.40 WIB di hari kerja agar sinar matahari menembus celah kanopi hutan dari arah timur tepat di atas tirai air terjun.',
      },
    ],
    uniqueFact:
      'Nama Kapas Biru berasal dari warna air sungai lembah yang tampak kebiruan berbusa putih seperti kapas lembut ketika terkena pantulan langit pagi.',
    createdAt: '2026-11-28T10:15:00+07:00',
  },
  {
    id: 'art-4',
    title: 'Jejak Pahatan Tebing Kapur Bukit Jaddih Sejak Masa Kolonial',
    category: 'Geologi & Sejarah Lokal',
    destinationId: 'dest-7',
    author: 'Ditulis bersama Pokdarwis Jaddih Lestari',
    readMinutes: 3,
    heroImage:
      'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=900&q=80',
    excerpt:
      'Dinding kapur geometris di Bangkalan terbentuk dari teknik pemotongan batu tradisional warga Madura selama puluhan tahun.',
    blocks: [
      {
        type: 'paragraph',
        content:
          'Berbeda dari gua kapur alami, tebing tinggi bertingkat di Bukit Jaddih terbentuk dari bekas penambangan batu kapur putih yang dipotong rapi menggunakan gergaji batu sejak puluhan tahun lalu untuk bahan bangunan tradisional Jawa Timur.',
      },
      {
        type: 'paragraph',
        content:
          'Di bagian tengah cekungan terdalam muncul kolam biru alami yang kini ditata Pokdarwis setempat menjadi area wisata edukasi geologi yang tertib dan bebas pungli.',
      },
    ],
    uniqueFact:
      'Garis-garis simetris pada tebing setinggi 30 meter di Bukit Jaddih merupakan jejak pahatan tangan dan gergaji pengrajin batu lokal sebelum era alat berat.',
    createdAt: '2026-11-21T08:00:00+07:00',
  },
];

export const SEED_SUBSCRIPTIONS: Record<string, SubscriptionRecord> = {
  'usr-wisatawan-1': {
    userId: 'usr-wisatawan-1',
    status: 'gratis',
    planName: 'WisataKita Premium',
    pricePerMonth: 25000,
    invoices: [],
  },
  'usr-wisatawan-2': {
    userId: 'usr-wisatawan-2',
    status: 'aktif',
    planName: 'WisataKita Premium',
    pricePerMonth: 25000,
    startDate: '2026-11-20T09:00:00+07:00',
    endDate: '2026-12-20T23:59:59+07:00',
    invoices: [
      {
        id: 'inv-seed-1',
        date: '2026-11-20T09:00:00+07:00',
        amount: 25000,
        method: 'qris',
        status: 'lunas',
        periodLabel: '20 Nov – 20 Des 2026',
      },
    ],
  },
};

export const SEED_NOTIFICATIONS: AppNotification[] = [
  {
    id: 'notif-1',
    userId: 'usr-wisatawan-1',
    title: 'E-Ticket WK-105 Siap Offline',
    body: 'Pembayaran QRIS untuk Pantai Banyu Anjlok berhasil diverifikasi. Simpan paket peta sebelum berangkat.',
    category: 'pembayaran',
    read: false,
    linkTo: '/tiket/WK-105',
    createdAt: '2026-12-01T10:04:00+07:00',
  },
  {
    id: 'notif-2',
    userId: 'usr-wisatawan-1',
    title: 'Pantai Kedung Tumpang Tutup Sementara',
    body: 'Pokdarwis Karang Samudra menutup akses kolam karang hari ini karena gelombang tinggi.',
    category: 'status_destinasi',
    read: false,
    linkTo: '/destinasi/dest-11',
    createdAt: '2026-12-01T07:16:00+07:00',
  },
  {
    id: 'notif-5',
    userId: 'usr-wisatawan-1',
    title: 'Laporan Pungli #rep-2 Diteruskan ke Pokdarwis',
    body: 'Laporan Anda untuk Bukit Kapur Jaddih sedang ditindaklanjuti koordinator setempat.',
    category: 'laporan',
    read: false,
    linkTo: '/profil/ulasan',
    createdAt: '2026-11-29T11:15:00+07:00',
  },
  {
    id: 'notif-3',
    userId: 'usr-mitra-1',
    title: '1 Pesanan Baru Hari Ini',
    body: 'Dina Maharani memesan 4 tiket untuk Pantai Banyu Anjlok (Kode WK-104).',
    category: 'pembayaran',
    read: false,
    linkTo: '/mitra/pesanan',
    createdAt: '2026-11-27T07:03:00+07:00',
  },
  {
    id: 'notif-4',
    userId: 'usr-admin-1',
    title: 'Laporan Pungli Baru Masuk',
    body: 'Ada laporan pungutan liar nominal Rp10.000 di Bukit Kapur Jaddih perlu ditindaklanjuti.',
    category: 'laporan',
    read: false,
    linkTo: '/admin/moderasi',
    createdAt: '2026-11-26T14:10:00+07:00',
  },
];

export const SEED_PLATFORM_SETTINGS: PlatformSettings = {
  commissionRate: 0.1,
  payoutScheduleDay: 'Senin',
  qrisServiceFee: 0,
  enabledPaymentMethods: ['qris', 'ewallet', 'va_bank'],
  extortionThresholdCount: 3,
};
