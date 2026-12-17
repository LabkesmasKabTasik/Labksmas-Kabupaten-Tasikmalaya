export type SarprasAssetCondition = 'Baik' | 'Rusak Ringan' | 'Rusak Berat';

export type SarprasRoomType =
  | 'Ruang Sampling & Instalasi Teknis Laboratorium'
  | 'Ruang Utilitas & Penunjang'
  | 'Ruang Sterilisasi, Media & Logistik'
  | 'Area Administrasi & Penerimaan';

export type SarprasLoanStatus = 'Dipinjam' | 'Terlambat' | 'Dikembalikan';

export type SarprasMaintenanceType =
  | 'Perawatan Rutin'
  | 'Perbaikan Kerusakan'
  | 'Kalibrasi'
  | 'Inspeksi';

export type SarprasMaintenanceStatus = 'Terjadwal' | 'Dalam Proses' | 'Selesai';

export interface SarprasAsset {
  id: string;
  kodeBarang: string;
  namaBarang: string;
  kategori: string;
  roomId: string;
  jumlah: number; // Stok tersedia saat ini di ruangan
  jumlahDipinjam: number; // Unit sedang dipinjam aktif
  kondisi: SarprasAssetCondition;
  tanggalPengadaan: string; // YYYY-MM-DD
  sumberDana: string;
  nomorSeriTipe?: string;
  merkTipe?: string;
  hargaSatuan?: number;
  catatan?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SarprasRoom {
  id: string;
  kodeRuangan: string;
  namaRuangan: string;
  tipe: SarprasRoomType;
  penanggungJawab: string;
  nipPenanggungJawab?: string;
  kapasitas: number;
  lantaiGedung?: string;
  kondisi: 'Baik' | 'Perlu Perbaikan';
  keterangan?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SarprasLoan {
  id: string;
  kodeTransaksi: string;
  namaPeminjam: string;
  unitPeminjam: string;
  kontakPeminjam?: string;
  assetId: string;
  jumlah: number;
  tanggalPinjam: string; // YYYY-MM-DD
  rencanaKembali: string; // YYYY-MM-DD
  tanggalDikembalikan?: string;
  kondisiKembali?: SarprasAssetCondition;
  keperluan: string;
  status: SarprasLoanStatus;
  catatan?: string;
  petugas?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SarprasMaintenance {
  id: string;
  kodePerawatan: string;
  assetId: string;
  jenis: SarprasMaintenanceType;
  tanggalJadwal: string; // YYYY-MM-DD
  tanggalSelesai?: string;
  teknisiVendor: string;
  deskripsi: string;
  estimasiBiaya: number;
  biayaRealisasi?: number;
  jadwalBerikutnya?: string;
  status: SarprasMaintenanceStatus;
  pulihkanKondisiBaik?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SarprasActivity {
  id: string;
  timestamp: string;
  user: string;
  action: string;
  target: string;
  module: 'Aset' | 'Ruangan' | 'Peminjaman' | 'Perawatan' | 'Pengaturan';
}

export interface SarprasSettings {
  namaInstansi: string;
  subJudulInstansi: string;
  alamatInstansi: string;
  telepon: string;
  email: string;
  tahunAjaran: string;
  namaKepalaSarpras: string;
  nipKepalaSarpras: string;
  namaKepalaLabkesda?: string;
  nipKepalaLabkesda?: string;
  kotaSurat: string;
  logoUrl: string;
}

export interface SarprasWorkspaceState {
  assets: SarprasAsset[];
  rooms: SarprasRoom[];
  loans: SarprasLoan[];
  maintenances: SarprasMaintenance[];
  activities: SarprasActivity[];
  settings: SarprasSettings;
}
