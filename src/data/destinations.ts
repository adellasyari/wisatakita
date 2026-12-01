import type { Destination } from '@/types';

export const SEED_DESTINATIONS: Destination[] = [
  {
    id: 'dest-1',
    slug: 'pantai-banyu-anjlok',
    name: 'Pantai Banyu Anjlok',
    regency: 'Kab. Malang',
    district: 'Tirtoyudo',
    category: 'pantai_rintisan',
    description:
      'Teluk tenang berpasir kecokelatan dengan air terjun tawar yang jatuh langsung ke tebing karang di tepi pantai. Dikelola warga Desa Purwodadi secara swadaya.',
    accessSummary:
      'Sekitar 2 jam 15 menit dari Kota Malang via Dampit. 4 km terakhir berupa jalan cor sempit dan turunan curam; disarankan memakai motor atau ojek warga dari Pantai Lenggoksono.',
    coordinates: { lat: -8.3712, lng: 112.8384 },
    htm: {
      weekday: 15000,
      weekend: 20000,
      parkingMotor: 5000,
      parkingCar: 15000,
      updatedAt: '2026-11-27T06:30:00+07:00',
      updatedByName: 'Pak Slamet Riyadi',
    },
    operationalHours: { open: '06:00', close: '17:00' },
    isPartnerOpenOverride: true,
    dailyQuota: 180,
    pokdarwisId: 'pok-1',
    roadDifficulty: 'menantang',
    roadSegments: [
      {
        condition: 'aspal_baik',
        points: [
          [-8.342, 112.815],
          [-8.356, 112.825],
          [-8.363, 112.831],
        ],
      },
      {
        condition: 'makadam',
        points: [
          [-8.363, 112.831],
          [-8.368, 112.835],
          [-8.3712, 112.8384],
        ],
      },
    ],
    blankSpotPoints: [
      { lat: -8.367, lng: 112.834, label: 'Turunan Kebun Cengkeh (sinyal hilang)' },
    ],
    culturalTrivia: [
      {
        title: 'Air Tawar Bertemu Laut Selatan',
        body: 'Warga Purwodadi memanen air bersih dari mata air di atas tebing Banyu Anjlok sejak dekade 1970-an sebelum akses wisata dibuka.',
      },
      {
        title: 'Larangan Mengambil Karang Hidup',
        body: 'Area kolam alami di bawah air terjun menjadi tempat bertelur ikan karang lokal; pengunjung diminta tidak memakai tabir surya berbahan kimia keras saat berendam.',
      },
    ],
    images: [
      'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1473116763249-2faaef81ccda?auto=format&fit=crop&w=900&q=80',
    ],
    rating: 4.7,
    reviewCount: 42,
    bebasPungliPercentage: 96,
    extortionReportCount: 0,
    status: 'tayang',
    verifiedToday: true,
  },
  {
    id: 'dest-2',
    slug: 'pantai-watu-leter',
    name: 'Pantai Watu Leter',
    regency: 'Kab. Malang',
    district: 'Sumbermanjing Wetan',
    category: 'pantai_rintisan',
    description:
      'Garis pantai sunyi di balik hutan mangrove yang masih menjadi titik pendaratan penyu abu-abu pada musim tertentu. Ombaknya relatif lebih tenang dibanding pantai selatan lain.',
    accessSummary:
      'Sekitar 2 jam dari Kota Malang lewat Jalur Lintas Selatan. Setelah belok kiri di pintu Goa Cina, jalan makadam sepanjang 1,8 km cukup licin saat hujan.',
    coordinates: { lat: -8.4314, lng: 112.6682 },
    htm: {
      weekday: 15000,
      weekend: 15000,
      parkingMotor: 5000,
      parkingCar: 10000,
      updatedAt: '2026-11-27T07:00:00+07:00',
      updatedByName: 'Pak Slamet Riyadi',
    },
    operationalHours: { open: '06:00', close: '17:30' },
    isPartnerOpenOverride: true,
    dailyQuota: 200,
    pokdarwisId: 'pok-1',
    roadDifficulty: 'sedang',
    roadSegments: [
      {
        condition: 'aspal_baik',
        points: [
          [-8.419, 112.662],
          [-8.425, 112.665],
        ],
      },
      {
        condition: 'makadam',
        points: [
          [-8.425, 112.665],
          [-8.429, 112.667],
          [-8.4314, 112.6682],
        ],
      },
    ],
    blankSpotPoints: [{ lat: -8.428, lng: 112.666, label: 'Pos Hutan Lindung (sinyal lemah)' }],
    culturalTrivia: [
      {
        title: 'Konservasi Tukik Watu Leter',
        body: 'Setiap Mei hingga September, kelompok nelayan dan Pokdarwis melakukan patroli malam untuk memindahkan telur penyu ke bak penetasan aman.',
      },
    ],
    images: [
      'https://images.unsplash.com/photo-1519046904884-53103b34b206?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1505142468610-359e7d316be0?auto=format&fit=crop&w=900&q=80',
    ],
    rating: 4.5,
    reviewCount: 31,
    bebasPungliPercentage: 92,
    extortionReportCount: 1,
    status: 'tayang',
    verifiedToday: true,
  },
  {
    id: 'dest-3',
    slug: 'air-terjun-kapas-biru',
    name: 'Air Terjun Kapas Biru',
    regency: 'Kab. Lumajang',
    district: 'Pronojiwo',
    category: 'air_terjun',
    description:
      'Tirai air setinggi hampir 100 meter di dinding ngarai cokelat kemerahan yang diselimuti lumut hijau. Jalur trekking menyusuri tebing dan dua jembatan bambu warga.',
    accessSummary:
      'Sekitar 1 jam 50 menit dari Kota Malang lewat Turen–Pronojiwo. Jalan utama beraspal mulus; dari parkiran menuju dasar air terjun perlu jalan kaki 35 menit menuruni tangga tanah.',
    coordinates: { lat: -8.2275, lng: 112.9278 },
    htm: {
      weekday: 10000,
      weekend: 15000,
      parkingMotor: 5000,
      parkingCar: 10000,
      updatedAt: '2026-11-27T06:45:00+07:00',
      updatedByName: 'Hendra Wijaya',
    },
    operationalHours: { open: '05:30', close: '16:00' },
    isPartnerOpenOverride: true,
    dailyQuota: 250,
    pokdarwisId: 'pok-2',
    roadDifficulty: 'sedang',
    roadSegments: [
      {
        condition: 'aspal_baik',
        points: [
          [-8.215, 112.931],
          [-8.223, 112.929],
        ],
      },
      {
        condition: 'makadam',
        points: [
          [-8.223, 112.929],
          [-8.2275, 112.9278],
        ],
      },
    ],
    blankSpotPoints: [{ lat: -8.227, lng: 112.928, label: 'Dasar Ngarai Kapas Biru' }],
    culturalTrivia: [
      {
        title: 'Aliran Besuk Bang dari Lereng Semeru',
        body: 'Debit air sangat dipengaruhi curah hujan di puncak Semeru; bila warna air berubah keruh pekat, petugas Pokdarwis segera menutup akses dasar lembah.',
      },
    ],
    images: [
      'https://images.unsplash.com/photo-1432405972618-c60b0225b8f9?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1511497584788-876760111969?auto=format&fit=crop&w=900&q=80',
    ],
    rating: 4.8,
    reviewCount: 68,
    bebasPungliPercentage: 98,
    extortionReportCount: 0,
    status: 'tayang',
    verifiedToday: true,
  },
  {
    id: 'dest-4',
    slug: 'coban-sewu',
    name: 'Coban Sewu',
    regency: 'Kab. Lumajang',
    district: 'Pronojiwo',
    category: 'air_terjun',
    description:
      'Formasi puluhan aliran air terjun melingkar menyerupai tirai raksasa. Tersedia gardu pandang atas untuk akses mudah dan jalur turun lembah dengan pemandu resmi.',
    accessSummary:
      'Berjarak 15 menit dari Kapas Biru di jalur lintas Malang–Lumajang. Akses kendaraan hingga area parkir beraspal baik, namun jalur turun tebing basah wajib memakai sepatu ber-grip.',
    coordinates: { lat: -8.2305, lng: 112.9182 },
    htm: {
      weekday: 20000,
      weekend: 25000,
      parkingMotor: 5000,
      parkingCar: 15000,
      updatedAt: '2026-11-27T06:15:00+07:00',
      updatedByName: 'Hendra Wijaya',
    },
    operationalHours: { open: '05:30', close: '16:30' },
    isPartnerOpenOverride: true,
    dailyQuota: 400,
    pokdarwisId: 'pok-2',
    roadDifficulty: 'menantang',
    roadSegments: [
      {
        condition: 'aspal_baik',
        points: [
          [-8.219, 112.914],
          [-8.227, 112.917],
          [-8.2305, 112.9182],
        ],
      },
    ],
    blankSpotPoints: [{ lat: -8.2301, lng: 112.918, label: 'Tangga Tebing Glidik' }],
    culturalTrivia: [
      {
        title: 'Perbatasan Alam Dua Kabupaten',
        body: 'Sisi timur tebing masuk wilayah Lumajang dan dikenal sebagai Tumpak Sewu, sementara sisi barat berada di Malang dengan nama Coban Sewu.',
      },
    ],
    images: [
      'https://images.unsplash.com/photo-1469474968028-56623f02e42e?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=900&q=80',
    ],
    rating: 4.9,
    reviewCount: 114,
    bebasPungliPercentage: 95,
    extortionReportCount: 0,
    status: 'tayang',
    verifiedToday: true,
  },
  {
    id: 'dest-5',
    slug: 'teluk-hijau',
    name: 'Teluk Hijau Banyuwangi',
    regency: 'Kab. Banyuwangi',
    district: 'Pesanggaran',
    category: 'pantai_rintisan',
    description:
      'Teluk kecil berair kehijauan jernih dengan pasir putih lembut di kawasan penyangga Taman Nasional Meru Betiri.',
    accessSummary:
      'Sekitar 2 jam 30 menit dari Kota Banyuwangi. 8 km terakhir menuju Rajegwesi berupa makadam hutan; dari Pantai Rajegwesi bisa trekking 30 menit atau naik perahu nelayan.',
    coordinates: { lat: -8.5647, lng: 113.9247 },
    htm: {
      weekday: 15000,
      weekend: 20000,
      parkingMotor: 5000,
      parkingCar: 10000,
      updatedAt: '2026-11-27T07:10:00+07:00',
      updatedByName: 'Mbak Ratna Sari',
    },
    operationalHours: { open: '07:00', close: '16:30' },
    isPartnerOpenOverride: true,
    dailyQuota: 220,
    pokdarwisId: 'pok-3',
    roadDifficulty: 'menantang',
    roadSegments: [
      {
        condition: 'aspal_baik',
        points: [
          [-8.54, 113.941],
          [-8.555, 113.936],
        ],
      },
      {
        condition: 'makadam',
        points: [
          [-8.555, 113.936],
          [-8.561, 113.931],
          [-8.5647, 113.9247],
        ],
      },
    ],
    blankSpotPoints: [
      { lat: -8.561, lng: 113.93, label: 'Pos Hutan Rajegwesi (tidak ada sinyal)' },
    ],
    culturalTrivia: [
      {
        title: 'Warna Hijau dari Alga Dasar Teluk',
        body: 'Pantulan cahaya matahari pada dasar teluk berpasir putih dan koloni alga mikro menghasilkan gradasi toska alami tanpa endapan lumpur sungai.',
      },
    ],
    images: [
      'https://images.unsplash.com/photo-1506953823976-52e1fdc0149a?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1468413253725-0d5181091126?auto=format&fit=crop&w=900&q=80',
    ],
    rating: 4.8,
    reviewCount: 54,
    bebasPungliPercentage: 97,
    extortionReportCount: 0,
    status: 'tayang',
    verifiedToday: true,
  },
  {
    id: 'dest-6',
    slug: 'pantai-watu-karung',
    name: 'Pantai Watu Karung',
    regency: 'Kab. Pacitan',
    district: 'Pringkuku',
    category: 'pantai_rintisan',
    description:
      'Pantai karang tenang dengan pulau-pulau batu kapur kecil di tengah teluk dan ombak konsisten yang digemari peselancar mancanegara maupun pemburu senja.',
    accessSummary:
      'Sekitar 50 menit dari pusat Kota Pacitan. Jalan beraspal mulus sampai desa, tetapi 2 km terakhir berupa tanjakan berliku satu setengah lajur.',
    coordinates: { lat: -8.2325, lng: 110.9711 },
    htm: {
      weekday: 10000,
      weekend: 15000,
      parkingMotor: 5000,
      parkingCar: 10000,
      updatedAt: '2026-11-27T06:50:00+07:00',
      updatedByName: 'Agus Santoso',
    },
    operationalHours: { open: '06:00', close: '18:00' },
    isPartnerOpenOverride: true,
    dailyQuota: 300,
    pokdarwisId: 'pok-4',
    roadDifficulty: 'mudah',
    roadSegments: [
      {
        condition: 'aspal_baik',
        points: [
          [-8.215, 110.978],
          [-8.225, 110.974],
          [-8.2325, 110.9711],
        ],
      },
    ],
    blankSpotPoints: [],
    culturalTrivia: [
      {
        title: 'Batu Karang Menyerupai Wajah Pendekar',
        body: 'Gugusan karang di sisi timur pantai oleh warga setempat dipercaya sebagai penjaga teluk dari arus balik laut selatan.',
      },
    ],
    images: [
      'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1510414842594-a61c69b5ae57?auto=format&fit=crop&w=900&q=80',
    ],
    rating: 4.6,
    reviewCount: 47,
    bebasPungliPercentage: 94,
    extortionReportCount: 0,
    status: 'tayang',
    verifiedToday: true,
  },
  {
    id: 'dest-7',
    slug: 'bukit-jaddih',
    name: 'Bukit Kapur Jaddih',
    regency: 'Kab. Bangkalan',
    district: 'Socah',
    category: 'goa_karst',
    description:
      'Lanskap tebing kapur putih bekas tambang tradisional yang membentuk lorong batu, relief dinding, dan kolam biru tadah hujan di tengah perbukitan Madura.',
    accessSummary:
      'Sekitar 45 menit dari Jembatan Suramadu ke arah Bangkalan. Jalan beraspal sedang namun berdebu saat kemarau; di area tambang aktif tetap ikuti rambu pembatas.',
    coordinates: { lat: -7.0819, lng: 112.7614 },
    htm: {
      weekday: 10000,
      weekend: 15000,
      parkingMotor: 5000,
      parkingCar: 10000,
      updatedAt: '2026-11-25T08:00:00+07:00',
      updatedByName: 'Moh. Fauzan',
    },
    operationalHours: { open: '07:00', close: '17:00' },
    isPartnerOpenOverride: true,
    dailyQuota: 350,
    pokdarwisId: 'pok-5',
    roadDifficulty: 'mudah',
    roadSegments: [
      {
        condition: 'aspal_baik',
        points: [
          [-7.071, 112.752],
          [-7.077, 112.758],
        ],
      },
      {
        condition: 'makadam',
        points: [
          [-7.077, 112.758],
          [-7.0819, 112.7614],
        ],
      },
    ],
    blankSpotPoints: [],
    culturalTrivia: [
      {
        title: 'Warisan Pahat Batu Kapur Socah',
        body: 'Sebelum dikenal di media sosial, bukit ini selama puluhan tahun menjadi sumber batu putih untuk fondasi rumah adat di Madura barat.',
      },
    ],
    images: [
      'https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=900&q=80',
    ],
    rating: 4.1,
    reviewCount: 29,
    bebasPungliPercentage: 72,
    extortionReportCount: 4,
    status: 'tayang',
    verifiedToday: false,
  },
  {
    id: 'dest-8',
    slug: 'air-terjun-madakaripura',
    name: 'Air Terjun Madakaripura',
    regency: 'Kab. Probolinggo',
    district: 'Lumbang',
    category: 'air_terjun',
    description:
      'Air terjun setinggi 200 meter di dalam ceruk tebing melingkar kawasan Taman Nasional Bromo Tengger Semeru dengan tirai embun abadi di sepanjang lorong masuk.',
    accessSummary:
      'Sekitar 1 jam dari Kota Probolinggo menuju Lumbang. Mobil bisa sampai loket utama, lalu lanjut ojek resmi warga 10 menit dan jalan kaki 20 menit menyusuri sungai.',
    coordinates: { lat: -7.8481, lng: 113.0219 },
    htm: {
      weekday: 22000,
      weekend: 25000,
      parkingMotor: 5000,
      parkingCar: 10000,
      updatedAt: '2026-11-27T06:20:00+07:00',
      updatedByName: 'Hendra Wijaya',
    },
    operationalHours: { open: '07:00', close: '15:30' },
    isPartnerOpenOverride: true,
    dailyQuota: 300,
    pokdarwisId: 'pok-2',
    roadDifficulty: 'sedang',
    roadSegments: [
      {
        condition: 'aspal_baik',
        points: [
          [-7.835, 113.031],
          [-7.842, 113.026],
          [-7.8481, 113.0219],
        ],
      },
    ],
    blankSpotPoints: [{ lat: -7.847, lng: 113.022, label: 'Ceruk Utama Madakaripura' }],
    culturalTrivia: [
      {
        title: 'Petilasan Patih Gajah Mada',
        body: 'Dalam tradisi setempat dan kakawin Nagarakretagama, lembah ini dikaitkan dengan tanah perdikan tempat Maha Patih Gajah Mada menghabiskan masa tua.',
      },
    ],
    images: [
      'https://images.unsplash.com/photo-1546587348-d12660c30c50?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=900&q=80',
    ],
    rating: 4.7,
    reviewCount: 63,
    bebasPungliPercentage: 88,
    extortionReportCount: 1,
    status: 'tayang',
    verifiedToday: true,
  },
  {
    id: 'dest-9',
    slug: 'pantai-papuma',
    name: 'Pantai Papuma Jember',
    regency: 'Kab. Jember',
    district: 'Wuluhan',
    category: 'pantai_rintisan',
    description:
      'Tanjung berpasir putih dengan tujuh gugusan batu karang besar di lepas pantai dan bukit Siti Hinggil untuk melihat matahari terbit dan terbenam sekaligus.',
    accessSummary:
      'Sekitar 1 jam 15 menit dari alun-alun Jember ke arah selatan. Jalan beraspal lebar sampai area pantai, aman untuk mobil keluarga maupun bus medium.',
    coordinates: { lat: -8.4319, lng: 113.5536 },
    htm: {
      weekday: 18000,
      weekend: 25000,
      parkingMotor: 5000,
      parkingCar: 12000,
      updatedAt: '2026-11-27T07:30:00+07:00',
      updatedByName: 'Mbak Ratna Sari',
    },
    operationalHours: { open: '06:00', close: '18:00' },
    isPartnerOpenOverride: true,
    dailyQuota: 500,
    pokdarwisId: 'pok-3',
    roadDifficulty: 'mudah',
    roadSegments: [
      {
        condition: 'aspal_baik',
        points: [
          [-8.414, 113.548],
          [-8.424, 113.551],
          [-8.4319, 113.5536],
        ],
      },
    ],
    blankSpotPoints: [],
    culturalTrivia: [
      {
        title: 'Asal Nama Tanjung Papuma',
        body: 'Papuma merupakan akronim dari Pasir Putih Malikan, sebutan warga nelayan untuk teluk kecil di balik bukit kapur Wuluhan.',
      },
    ],
    images: [
      'https://images.unsplash.com/photo-1471922694854-ff1b63b20054?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=900&q=80',
    ],
    rating: 4.5,
    reviewCount: 39,
    bebasPungliPercentage: 91,
    extortionReportCount: 0,
    status: 'tayang',
    verifiedToday: true,
  },
  {
    id: 'dest-10',
    slug: 'gili-ketapang',
    name: 'Pulau Gili Ketapang',
    regency: 'Kab. Probolinggo',
    district: 'Sumberasih',
    category: 'pantai_rintisan',
    description:
      'Pulau kecil berpasir putih di Selat Madura dengan perairan dangkal jernih yang cocok untuk snorkeling pemula bersama pemandu perahu nelayan lokal.',
    accessSummary:
      'Penyeberangan 30 menit menggunakan perahu kayu dari Pelabuhan Tanjung Tembaga Kota Probolinggo. Keberangkatan ideal pukul 06.30–09.00 WIB saat angin tenang.',
    coordinates: { lat: -7.6761, lng: 113.2531 },
    htm: {
      weekday: 20000,
      weekend: 25000,
      parkingMotor: 5000,
      parkingCar: 10000,
      updatedAt: '2026-11-27T06:00:00+07:00',
      updatedByName: 'Hendra Wijaya',
    },
    operationalHours: { open: '06:00', close: '16:00' },
    isPartnerOpenOverride: true,
    dailyQuota: 260,
    pokdarwisId: 'pok-2',
    roadDifficulty: 'mudah',
    roadSegments: [
      {
        condition: 'aspal_baik',
        points: [
          [-7.734, 113.214],
          [-7.721, 113.222],
        ],
      },
    ],
    blankSpotPoints: [],
    culturalTrivia: [
      {
        title: 'Tradisi Petik Laut Nelayan Gili',
        body: 'Mayoritas penduduk pulau berasal dari suku Madura pendalungan yang masih rutin menggelar larung sesaji sebagai syukur hasil tangkapan ikan.',
      },
    ],
    images: [
      'https://images.unsplash.com/photo-1544551763-46a013bb70d5?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1506953823976-52e1fdc0149a?auto=format&fit=crop&w=900&q=80',
    ],
    rating: 4.4,
    reviewCount: 44,
    bebasPungliPercentage: 90,
    extortionReportCount: 0,
    status: 'tayang',
    verifiedToday: true,
  },
  {
    id: 'dest-11',
    slug: 'pantai-kedung-tumpang',
    name: 'Pantai Kedung Tumpang',
    regency: 'Kab. Tulungagung',
    district: 'Pucanglaban',
    category: 'pantai_rintisan',
    description:
      'Kolam-kolam karang alami di tepi tebing samudra yang terisi air laut biru kehijauan saat ombak surut. Wajib memperhatikan jadwal pasang air laut sebelum turun.',
    accessSummary:
      'Sekitar 1 jam 30 menit dari Kota Tulungagung. 3 km terakhir melewati perbukitan kapur sempit dan curam; hindari turun ke kolam saat gelombang tinggi.',
    coordinates: { lat: -8.2994, lng: 111.8606 },
    htm: {
      weekday: 10000,
      weekend: 10000,
      parkingMotor: 5000,
      parkingCar: 10000,
      updatedAt: '2026-11-27T07:15:00+07:00',
      updatedByName: 'Agus Santoso',
    },
    operationalHours: { open: '06:00', close: '17:00' },
    isPartnerOpenOverride: false,
    dailyQuota: 150,
    pokdarwisId: 'pok-4',
    roadDifficulty: 'menantang',
    roadSegments: [
      {
        condition: 'aspal_baik',
        points: [
          [-8.28, 111.853],
          [-8.289, 111.856],
        ],
      },
      {
        condition: 'makadam',
        points: [
          [-8.289, 111.856],
          [-8.2994, 111.8606],
        ],
      },
    ],
    blankSpotPoints: [{ lat: -8.297, lng: 111.859, label: 'Tebing Pucanglaban (sinyal minim)' }],
    culturalTrivia: [
      {
        title: 'Siklus Pasang Surut Selatan',
        body: 'Kolam alami hanya aman digunakan pada pukul 06.00–10.00 WIB di hari gelombang rendah; Pokdarwis menutup turunan saat tinggi ombak di atas 2,5 meter.',
      },
    ],
    images: [
      'https://images.unsplash.com/photo-1505142468610-359e7d316be0?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1519046904884-53103b34b206?auto=format&fit=crop&w=900&q=80',
    ],
    rating: 4.3,
    reviewCount: 25,
    bebasPungliPercentage: 95,
    extortionReportCount: 0,
    status: 'tayang',
    verifiedToday: true,
  },
  {
    id: 'dest-12',
    slug: 'desa-wisata-kemiren',
    name: 'Desa Wisata Adat Kemiren',
    regency: 'Kab. Banyuwangi',
    district: 'Glagah',
    category: 'desa_wisata',
    description:
      'Perkampungan suku Osing yang masih merawat rumah adat tikel balung, tradisi kopi sangrai tradisional, dan pertunjukan angklung paglak.',
    accessSummary:
      'Hanya 15 menit dari pusat Kota Banyuwangi menuju arah Ijen. Jalan desa datar beraspal baik dan ramah untuk wisatawan keluarga maupun lansia.',
    coordinates: { lat: -8.2119, lng: 114.3247 },
    htm: {
      weekday: 10000,
      weekend: 10000,
      parkingMotor: 3000,
      parkingCar: 5000,
      updatedAt: '2026-11-27T07:40:00+07:00',
      updatedByName: 'Mbak Ratna Sari',
    },
    operationalHours: { open: '08:00', close: '20:00' },
    isPartnerOpenOverride: true,
    dailyQuota: 300,
    pokdarwisId: 'pok-3',
    roadDifficulty: 'mudah',
    roadSegments: [
      {
        condition: 'aspal_baik',
        points: [
          [-8.215, 114.342],
          [-8.213, 114.333],
          [-8.2119, 114.3247],
        ],
      },
    ],
    blankSpotPoints: [],
    culturalTrivia: [
      {
        title: 'Filosofi Kopi Jaran Goyang',
        body: 'Warga Kemiren menyangrai biji robusta lokal di wajan tanah liat dengan kayu bakar kopi tua, lalu menyeduhnya tanpa gula sebagai suguhan wajib tamu.',
      },
    ],
    images: [
      'https://images.unsplash.com/photo-1518548419970-58e3b4079ab2?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1447933601403-0c6688de566e?auto=format&fit=crop&w=900&q=80',
    ],
    rating: 4.8,
    reviewCount: 51,
    bebasPungliPercentage: 100,
    extortionReportCount: 0,
    status: 'tayang',
    verifiedToday: true,
  },
  {
    id: 'dest-13',
    slug: 'air-terjun-tancak',
    name: 'Air Terjun Tancak Bondowoso',
    regency: 'Kab. Bondowoso',
    district: 'Wringin',
    category: 'air_terjun',
    description:
      'Air terjun tertinggi di Bondowoso di kaki Pegunungan Argopuro yang dikelilingi perkebunan kopi rakyat dan kebun stroberi warga.',
    accessSummary:
      'Sekitar 50 menit dari alun-alun Bondowoso. Kendaraan roda empat berhenti di pos desa, lalu berjalan kaki 1,5 km melewati jalan setapak berbatu yang teduh.',
    coordinates: { lat: -7.9597, lng: 113.7192 },
    htm: {
      weekday: 10000,
      weekend: 12000,
      parkingMotor: 5000,
      parkingCar: 10000,
      updatedAt: '2026-11-26T08:15:00+07:00',
      updatedByName: 'Hendra Wijaya',
    },
    operationalHours: { open: '07:00', close: '16:30' },
    isPartnerOpenOverride: true,
    dailyQuota: 180,
    pokdarwisId: 'pok-2',
    roadDifficulty: 'sedang',
    roadSegments: [
      {
        condition: 'aspal_baik',
        points: [
          [-7.945, 113.732],
          [-7.953, 113.725],
        ],
      },
      {
        condition: 'makadam',
        points: [
          [-7.953, 113.725],
          [-7.9597, 113.7192],
        ],
      },
    ],
    blankSpotPoints: [{ lat: -7.958, lng: 113.72, label: 'Kebun Kopi Lereng Argopuro' }],
    culturalTrivia: [
      {
        title: 'Air Pengairan Kopi Rakyat',
        body: 'Debit aliran Tancak mengalir ke saluran irigasi subak kopi warga Wringin yang sudah dibudidayakan turun-temurun sejak zaman kolonial.',
      },
    ],
    images: [
      'https://images.unsplash.com/photo-1511497584788-876760111969?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1432405972618-c60b0225b8f9?auto=format&fit=crop&w=900&q=80',
    ],
    rating: 4.6,
    reviewCount: 22,
    bebasPungliPercentage: 96,
    extortionReportCount: 0,
    status: 'tayang',
    verifiedToday: false,
  },
];
