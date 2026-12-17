import {
  SarprasActivity,
  SarprasAsset,
  SarprasLoan,
  SarprasMaintenance,
  SarprasRoom,
  SarprasRoomType,
  SarprasSettings,
  SarprasWorkspaceState,
} from '../types/sarpras';

export const SARPRAS_ROOM_TYPES: SarprasRoomType[] = [
  'Ruang Sampling & Instalasi Teknis Laboratorium',
  'Ruang Utilitas & Penunjang',
  'Ruang Sterilisasi, Media & Logistik',
  'Area Administrasi & Penerimaan',
];

export const normalizeSarprasRoomType = (tipe: unknown): SarprasRoomType => {
  const value = typeof tipe === 'string' ? tipe.trim() : '';
  if ((SARPRAS_ROOM_TYPES as string[]).includes(value)) {
    return value as SarprasRoomType;
  }
  switch (value) {
    case 'Lab':
      return 'Ruang Sampling & Instalasi Teknis Laboratorium';
    case 'Gudang':
      return 'Ruang Sterilisasi, Media & Logistik';
    case 'Kantor':
      return 'Area Administrasi & Penerimaan';
    case 'Kelas':
    case 'Perpustakaan':
    case 'Aula':
    case 'Lainnya':
      return 'Ruang Utilitas & Penunjang';
    default:
      return 'Ruang Sampling & Instalasi Teknis Laboratorium';
  }
};

export const SARPRAS_CATEGORIES = [
  'Elektronik & IT',
  'Mebelair & Furnitur',
  'Alat Laboratorium',
  'Utilitas & Gedung',
  'Kendaraan & Mesin',
];

const REMOVED_SARPRAS_CATEGORIES = new Set([
  'Sarana Pembelajaran',
  'Alat Olahraga & Seni',
]);

export const normalizeSarprasCategory = (category: unknown): string => {
  const value = typeof category === 'string' ? category.trim() : '';
  if (!value || REMOVED_SARPRAS_CATEGORIES.has(value)) {
    return SARPRAS_CATEGORIES[0];
  }
  return value;
};

export const SARPRAS_FUNDING_SOURCES = [
  'APBD / Pemerintah Daerah',
  'APBN / DAK',
  'Hibah / Bantuan',
];

export const normalizeSarprasFundingSource = (source: unknown): string => {
  const value = typeof source === 'string' ? source.trim() : '';
  if (SARPRAS_FUNDING_SOURCES.includes(value)) {
    return value;
  }
  return SARPRAS_FUNDING_SOURCES[0];
};

export const INITIAL_SARPRAS_SETTINGS: SarprasSettings = {
  namaInstansi: 'UPTD LABKESDA KABUPATEN TASIKMALAYA',
  subJudulInstansi: 'PEMERINTAH DAERAH KABUPATEN TASIKMALAYA · DINAS KESEHATAN',
  alamatInstansi: 'Jl. Pancasila No. 27, Kota Tasikmalaya, Jawa Barat 46111',
  telepon: '(0265) 332723',
  email: 'sarpras@instansi.go.id',
  tahunAjaran: '2026 / 2027',
  namaKepalaSarpras: 'Drs. Hendra Wijaya, M.Pd',
  nipKepalaSarpras: '19760412 200312 1 004',
  namaKepalaLabkesda: 'T. ALDYANSYAH, ST. MM',
  nipKepalaLabkesda: '19781125 200501 1 008',
  kotaSurat: 'Tasikmalaya',
  logoUrl: '/assets/aistudio/Tasikmalaya_Regency_Emblem_-_Colored_-_2048x2048_-_zonalogo.com_fedd3e15.png',
};

export const INITIAL_SARPRAS_ROOMS: SarprasRoom[] = [
  {
    id: 'room-1',
    kodeRuangan: 'R-LAB-01',
    namaRuangan: 'Laboratorium Komputer Terpadu',
    tipe: 'Ruang Sampling & Instalasi Teknis Laboratorium',
    penanggungJawab: 'Rizky Pratama, S.Kom',
    nipPenanggungJawab: '19900214 201903 1 006',
    kapasitas: 36,
    lantaiGedung: 'Gedung A · Lantai 2',
    kondisi: 'Baik',
    keterangan: 'Dilengkapi jaringan LAN Gigabit, proyektor interaktif, dan AC sentral.',
    createdAt: '2026-01-10T08:00:00.000Z',
    updatedAt: '2026-01-10T08:00:00.000Z',
  },
  {
    id: 'room-2',
    kodeRuangan: 'R-LAB-02',
    namaRuangan: 'Laboratorium Sains & Kimia Analitik',
    tipe: 'Ruang Sampling & Instalasi Teknis Laboratorium',
    penanggungJawab: 'Nurjanah, A.Md.AK',
    nipPenanggungJawab: '19881020 202421 2 022',
    kapasitas: 30,
    lantaiGedung: 'Gedung B · Lantai 1',
    kondisi: 'Baik',
    keterangan: 'Area praktikum mikroskopi, instrumen spektrofotometri, dan lemari asam.',
    createdAt: '2026-01-10T08:00:00.000Z',
    updatedAt: '2026-01-10T08:00:00.000Z',
  },
  {
    id: 'room-4',
    kodeRuangan: 'R-KTR-01',
    namaRuangan: 'Kantor Tata Usaha & Administrasi',
    tipe: 'Area Administrasi & Penerimaan',
    penanggungJawab: 'Budi Santoso, S.Sos',
    nipPenanggungJawab: '19820703 200902 1 003',
    kapasitas: 14,
    lantaiGedung: 'Gedung Utama · Lantai 1',
    kondisi: 'Baik',
    keterangan: 'Pusat layanan administrasi, arsip digital, dan pencetakan dokumen resmi.',
    createdAt: '2026-01-15T08:00:00.000Z',
    updatedAt: '2026-01-15T08:00:00.000Z',
  },
  {
    id: 'room-5',
    kodeRuangan: 'R-GDG-01',
    namaRuangan: 'Gudang Logistik & Cadangan Sarpras',
    tipe: 'Ruang Sterilisasi, Media & Logistik',
    penanggungJawab: 'Agus Setiawan',
    nipPenanggungJawab: '19871128 201504 1 002',
    kapasitas: 120,
    lantaiGedung: 'Gedung Belakang · Lantai 1',
    kondisi: 'Perlu Perbaikan',
    keterangan: 'Penyimpanan aset cadangan, perangkat audio portabel, dan peralatan lapangan.',
    createdAt: '2026-01-15T08:00:00.000Z',
    updatedAt: '2026-01-15T08:00:00.000Z',
  },
  {
    id: 'room-6',
    kodeRuangan: 'R-ADM-02',
    namaRuangan: 'Ruang Pendaftaran dan Penerimaan Sampel',
    tipe: 'Area Administrasi & Penerimaan',
    penanggungJawab: 'Petugas Penerimaan Sampel',
    kapasitas: 20,
    lantaiGedung: 'Gedung Utama · Lantai 1',
    kondisi: 'Baik',
    keterangan: 'Area pendaftaran pasien/pelanggan serta penerimaan dan verifikasi sampel laboratorium.',
    createdAt: '2026-01-15T08:00:00.000Z',
    updatedAt: '2026-01-15T08:00:00.000Z',
  },
];

export const INITIAL_SARPRAS_ASSETS: SarprasAsset[] = [
  {
    id: 'ast-1',
    kodeBarang: 'SRP-ELK-001',
    namaBarang: 'Komputer All-in-One Core i5',
    kategori: 'Elektronik & IT',
    roomId: 'room-1',
    jumlah: 28,
    jumlahDipinjam: 2,
    kondisi: 'Baik',
    tanggalPengadaan: '2025-08-14',
    sumberDana: 'APBD / Pemerintah Daerah',
    merkTipe: 'Lenovo ThinkCentre M70a',
    hargaSatuan: 11500000,
    catatan: 'Unit terhubung jaringan lokal dan SSD 512GB.',
    createdAt: '2025-08-14T09:00:00.000Z',
    updatedAt: '2026-11-01T09:00:00.000Z',
  },
  {
    id: 'ast-2',
    kodeBarang: 'SRP-ELK-002',
    namaBarang: 'Proyektor LCD Full HD 4000 Lumens',
    kategori: 'Elektronik & IT',
    roomId: 'room-4',
    jumlah: 5,
    jumlahDipinjam: 2,
    kondisi: 'Baik',
    tanggalPengadaan: '2025-10-03',
    sumberDana: 'APBD / Pemerintah Daerah',
    merkTipe: 'Epson EB-FH06',
    hargaSatuan: 8900000,
    catatan: 'Siap pakai untuk presentasi & sosialisasi.',
    createdAt: '2025-10-03T09:00:00.000Z',
    updatedAt: '2026-11-05T09:00:00.000Z',
  },
  {
    id: 'ast-3',
    kodeBarang: 'SRP-LAB-001',
    namaBarang: 'Mikroskop Binokuler LED Digital',
    kategori: 'Alat Laboratorium',
    roomId: 'room-2',
    jumlah: 12,
    jumlahDipinjam: 1,
    kondisi: 'Baik',
    tanggalPengadaan: '2025-04-20',
    sumberDana: 'APBN / DAK',
    merkTipe: 'Olympus CX23',
    hargaSatuan: 18500000,
    catatan: 'Kalibrasi optik rutin setiap 6 bulan.',
    createdAt: '2025-04-20T09:00:00.000Z',
    updatedAt: '2026-10-20T09:00:00.000Z',
  },
  {
    id: 'ast-4',
    kodeBarang: 'SRP-MBL-001',
    namaBarang: 'Set Meja & Kursi Ergonomis',
    kategori: 'Mebelair & Furnitur',
    roomId: 'room-5',
    jumlah: 40,
    jumlahDipinjam: 0,
    kondisi: 'Baik',
    tanggalPengadaan: '2024-07-11',
    sumberDana: 'APBD / Pemerintah Daerah',
    merkTipe: 'Chitose Caesar Set',
    hargaSatuan: 950000,
    catatan: 'Rangka besi powder-coating.',
    createdAt: '2024-07-11T09:00:00.000Z',
    updatedAt: '2026-09-12T09:00:00.000Z',
  },
  {
    id: 'ast-5',
    kodeBarang: 'SRP-UTL-001',
    namaBarang: 'AC Split Inverter 2 PK',
    kategori: 'Utilitas & Gedung',
    roomId: 'room-1',
    jumlah: 4,
    jumlahDipinjam: 0,
    kondisi: 'Rusak Ringan',
    tanggalPengadaan: '2023-11-18',
    sumberDana: 'APBD / Pemerintah Daerah',
    merkTipe: 'Daikin FTKC50',
    hargaSatuan: 9200000,
    catatan: '1 unit perlu cuci evaporator & isi ulang freon.',
    createdAt: '2023-11-18T09:00:00.000Z',
    updatedAt: '2026-12-02T09:00:00.000Z',
  },
  {
    id: 'ast-6',
    kodeBarang: 'SRP-ELK-003',
    namaBarang: 'Printer Laserjet Multifungsi Wi-Fi',
    kategori: 'Elektronik & IT',
    roomId: 'room-4',
    jumlah: 3,
    jumlahDipinjam: 0,
    kondisi: 'Baik',
    tanggalPengadaan: '2026-02-09',
    sumberDana: 'APBD / Pemerintah Daerah',
    merkTipe: 'HP LaserJet Pro MFP 4103fdw',
    hargaSatuan: 6750000,
    catatan: 'Digunakan untuk pencetakan dokumen TU.',
    createdAt: '2026-02-09T09:00:00.000Z',
    updatedAt: '2026-10-10T09:00:00.000Z',
  },
  {
    id: 'ast-7',
    kodeBarang: 'SRP-SNI-001',
    namaBarang: 'Sound System Portable Wireless 15"',
    kategori: 'Elektronik & IT',
    roomId: 'room-5',
    jumlah: 2,
    jumlahDipinjam: 1,
    kondisi: 'Rusak Ringan',
    tanggalPengadaan: '2024-03-19',
    sumberDana: 'Hibah / Bantuan',
    merkTipe: 'Baretone MAX15MB',
    hargaSatuan: 3400000,
    catatan: 'Baterai internal drop, sedang dijadwalkan penggantian sel.',
    createdAt: '2024-03-19T09:00:00.000Z',
    updatedAt: '2026-11-18T09:00:00.000Z',
  },
  {
    id: 'ast-8',
    kodeBarang: 'SRP-LAB-002',
    namaBarang: 'Centrifuge Klinis 8 Lubang',
    kategori: 'Alat Laboratorium',
    roomId: 'room-2',
    jumlah: 2,
    jumlahDipinjam: 0,
    kondisi: 'Rusak Berat',
    tanggalPengadaan: '2022-06-25',
    sumberDana: 'APBD / Pemerintah Daerah',
    merkTipe: 'Hettich EBA 200',
    hargaSatuan: 24000000,
    catatan: '1 unit motor rotor bergetar keras dan menunggu perbaikan teknisi vendor.',
    createdAt: '2022-06-25T09:00:00.000Z',
    updatedAt: '2026-12-05T09:00:00.000Z',
  },
];

export const INITIAL_SARPRAS_LOANS: SarprasLoan[] = [
  {
    id: 'ln-1',
    kodeTransaksi: 'PJM-202612-001',
    namaPeminjam: 'Ahmad Fauzan',
    unitPeminjam: 'Tim Multimedia & Publikasi',
    kontakPeminjam: '0812-2345-8890',
    assetId: 'ast-2',
    jumlah: 2,
    tanggalPinjam: '2026-12-14',
    rencanaKembali: '2026-12-19',
    keperluan: 'Rapat evaluasi akhir semester & sosialisasi program instansi',
    status: 'Dipinjam',
    petugas: 'Administrator',
    createdAt: '2026-12-14T08:30:00.000Z',
    updatedAt: '2026-12-14T08:30:00.000Z',
  },
  {
    id: 'ln-2',
    kodeTransaksi: 'PJM-202612-002',
    namaPeminjam: 'Dina Marlina, S.Si',
    unitPeminjam: 'Unit Uji Kualitas Air',
    kontakPeminjam: '0813-9901-4421',
    assetId: 'ast-3',
    jumlah: 1,
    tanggalPinjam: '2026-12-08',
    rencanaKembali: '2026-12-12',
    keperluan: 'Demonstrasi praktikum analisis sampel lapangan',
    status: 'Terlambat',
    petugas: 'Administrator',
    createdAt: '2026-12-08T09:15:00.000Z',
    updatedAt: '2026-12-08T09:15:00.000Z',
  },
  {
    id: 'ln-3',
    kodeTransaksi: 'PJM-202612-003',
    namaPeminjam: 'Fajar Nugraha',
    unitPeminjam: 'Panitia Kegiatan Lapangan',
    kontakPeminjam: '0852-1180-3344',
    assetId: 'ast-7',
    jumlah: 1,
    tanggalPinjam: '2026-12-15',
    rencanaKembali: '2026-12-20',
    keperluan: 'Kegiatan apel pagi dan pengarahan lapangan',
    status: 'Dipinjam',
    petugas: 'Administrator',
    createdAt: '2026-12-15T07:45:00.000Z',
    updatedAt: '2026-12-15T07:45:00.000Z',
  },
  {
    id: 'ln-4',
    kodeTransaksi: 'PJM-202611-014',
    namaPeminjam: 'Rina Kusuma',
    unitPeminjam: 'Pelatihan Operator Sistem',
    kontakPeminjam: '0819-4412-7765',
    assetId: 'ast-1',
    jumlah: 2,
    tanggalPinjam: '2026-12-10',
    rencanaKembali: '2026-12-18',
    keperluan: 'Simulasi ujian & input data terpusat sementara',
    status: 'Dipinjam',
    petugas: 'Administrator',
    createdAt: '2026-12-10T10:00:00.000Z',
    updatedAt: '2026-12-10T10:00:00.000Z',
  },
  {
    id: 'ln-5',
    kodeTransaksi: 'PJM-202611-009',
    namaPeminjam: 'Hendra Permana',
    unitPeminjam: 'Ruang Rapat Pimpinan',
    kontakPeminjam: '0811-2201-9910',
    assetId: 'ast-2',
    jumlah: 1,
    tanggalPinjam: '2026-11-18',
    rencanaKembali: '2026-11-20',
    tanggalDikembalikan: '2026-11-20',
    kondisiKembali: 'Baik',
    keperluan: 'Presentasi audit internal tahunan',
    status: 'Dikembalikan',
    petugas: 'Administrator',
    createdAt: '2026-11-18T08:00:00.000Z',
    updatedAt: '2026-11-20T16:00:00.000Z',
  },
];

export const INITIAL_SARPRAS_MAINTENANCES: SarprasMaintenance[] = [
  {
    id: 'mnt-1',
    kodePerawatan: 'MNT-202612-001',
    assetId: 'ast-5',
    jenis: 'Perbaikan Kerusakan',
    tanggalJadwal: '2026-12-18',
    teknisiVendor: 'CV. Sejuk Abadi Teknik',
    deskripsi: 'Pembersihan unit indoor/outdoor, pengecekan modul inverter, dan pengisian freon R32.',
    estimasiBiaya: 650000,
    jadwalBerikutnya: '2027-03-18',
    status: 'Terjadwal',
    pulihkanKondisiBaik: true,
    createdAt: '2026-12-05T10:00:00.000Z',
    updatedAt: '2026-12-05T10:00:00.000Z',
  },
  {
    id: 'mnt-2',
    kodePerawatan: 'MNT-202612-002',
    assetId: 'ast-8',
    jenis: 'Perbaikan Kerusakan',
    tanggalJadwal: '2026-12-14',
    teknisiVendor: 'PT. Medika Instrumen Servis',
    deskripsi: 'Penggantian bearing rotor dan kalibrasi kecepatan putaran (RPM) centrifuge klinis.',
    estimasiBiaya: 2400000,
    status: 'Dalam Proses',
    pulihkanKondisiBaik: true,
    createdAt: '2026-12-10T11:00:00.000Z',
    updatedAt: '2026-12-14T14:00:00.000Z',
  },
  {
    id: 'mnt-3',
    kodePerawatan: 'MNT-202612-003',
    assetId: 'ast-3',
    jenis: 'Kalibrasi',
    tanggalJadwal: '2026-12-22',
    teknisiVendor: 'Balai Kalibrasi Optik Nasional',
    deskripsi: 'Pembersihan lensa objektif, penyetelan fokus mikrometer, dan verifikasi pencahayaan LED.',
    estimasiBiaya: 900000,
    jadwalBerikutnya: '2027-06-22',
    status: 'Terjadwal',
    pulihkanKondisiBaik: false,
    createdAt: '2026-12-01T09:00:00.000Z',
    updatedAt: '2026-12-01T09:00:00.000Z',
  },
  {
    id: 'mnt-4',
    kodePerawatan: 'MNT-202611-008',
    assetId: 'ast-1',
    jenis: 'Perawatan Rutin',
    tanggalJadwal: '2026-11-24',
    tanggalSelesai: '2026-11-25',
    teknisiVendor: 'Tim IT Internal',
    deskripsi: 'Pembaruan sistem keamanan, pembersihan debu kipas pendingin, dan optimasi penyimpanan.',
    estimasiBiaya: 350000,
    biayaRealisasi: 300000,
    jadwalBerikutnya: '2027-02-24',
    status: 'Selesai',
    pulihkanKondisiBaik: false,
    createdAt: '2026-11-20T08:00:00.000Z',
    updatedAt: '2026-11-25T16:30:00.000Z',
  },
];

export const INITIAL_SARPRAS_ACTIVITIES: SarprasActivity[] = [
  {
    id: 'act-1',
    timestamp: '2026-12-15T07:45:00.000Z',
    user: 'Administrator',
    action: 'Mencatat peminjaman baru PJM-202612-003 (Sound System Portable Wireless 15")',
    target: 'Fajar Nugraha · Panitia Kegiatan Lapangan',
    module: 'Peminjaman',
  },
  {
    id: 'act-2',
    timestamp: '2026-12-14T14:00:00.000Z',
    user: 'Administrator',
    action: 'Memulai proses perbaikan Centrifuge Klinis 8 Lubang (MNT-202612-002)',
    target: 'PT. Medika Instrumen Servis',
    module: 'Perawatan',
  },
  {
    id: 'act-3',
    timestamp: '2026-12-14T08:30:00.000Z',
    user: 'Administrator',
    action: 'Mencatat peminjaman 2 unit Proyektor LCD Full HD (PJM-202612-001)',
    target: 'Ahmad Fauzan · Tim Multimedia',
    module: 'Peminjaman',
  },
  {
    id: 'act-4',
    timestamp: '2026-11-25T16:30:00.000Z',
    user: 'Tim IT Internal',
    action: 'Menyelesaikan perawatan rutin Komputer All-in-One Core i5',
    target: 'Laboratorium Komputer Terpadu',
    module: 'Perawatan',
  },
];

export const INITIAL_SARPRAS_STATE: SarprasWorkspaceState = {
  assets: INITIAL_SARPRAS_ASSETS,
  rooms: INITIAL_SARPRAS_ROOMS,
  loans: INITIAL_SARPRAS_LOANS,
  maintenances: INITIAL_SARPRAS_MAINTENANCES,
  activities: INITIAL_SARPRAS_ACTIVITIES,
  settings: INITIAL_SARPRAS_SETTINGS,
};

export const normalizeSarprasWorkspaceState = (
  raw: Partial<SarprasWorkspaceState> | null | undefined,
  fallback: SarprasWorkspaceState = INITIAL_SARPRAS_STATE
): SarprasWorkspaceState => {
  if (!raw || typeof raw !== 'object') {
    return fallback;
  }
  const sourceRooms = Array.isArray(raw.rooms) ? raw.rooms : fallback.rooms;
  const rooms = sourceRooms
    .filter((r) => !(r?.id === 'room-3' && r?.kodeRuangan === 'R-KLS-01'))
    .map((r) => ({
      ...r,
      tipe: normalizeSarprasRoomType(r?.tipe),
    }));

  const hasRoom3 = rooms.some((r) => r.id === 'room-3');
  const fallbackPrimaryRoomId =
    rooms.find((r) => r.id === 'room-4')?.id || rooms[0]?.id || '';
  const fallbackStorageRoomId =
    rooms.find((r) => r.id === 'room-5')?.id || fallbackPrimaryRoomId;

  const sourceAssets = Array.isArray(raw.assets) ? raw.assets : fallback.assets;
  const assets = (hasRoom3
    ? sourceAssets
    : sourceAssets.map((a) =>
        a.roomId === 'room-3'
          ? {
              ...a,
              roomId: a.id === 'ast-4' ? fallbackStorageRoomId : fallbackPrimaryRoomId,
            }
          : a
      )
  ).map((a) => ({
    ...a,
    kategori: normalizeSarprasCategory(a.kategori),
    sumberDana: normalizeSarprasFundingSource(a.sumberDana),
  }));

  return {
    assets,
    rooms,
    loans: Array.isArray(raw.loans) ? raw.loans : fallback.loans,
    maintenances: Array.isArray(raw.maintenances)
      ? raw.maintenances
      : fallback.maintenances,
    activities: Array.isArray(raw.activities) ? raw.activities : fallback.activities,
    settings: {
      ...INITIAL_SARPRAS_SETTINGS,
      ...(raw.settings || {}),
    },
  };
};

