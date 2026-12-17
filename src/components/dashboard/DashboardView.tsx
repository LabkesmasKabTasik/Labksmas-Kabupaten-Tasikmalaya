import React from 'react';
import { useInventory } from '../../context/InventoryContext';
import {
  Package,
  Layers,
  ArrowDownLeft,
  ArrowUpRight,
  AlertTriangle,
  XCircle,
  CalendarClock,
  Clock,
  TrendingUp,
  Boxes,
  PlusCircle,
  MinusCircle,
  FileSpreadsheet,
  FileText,
  ShoppingCart,
  Building2,
  DoorOpen,
  ArrowLeftRight,
  Wrench,
  ArrowRight,
} from 'lucide-react';
import { formatRupiah, getExpiryStatus, getStockStatus } from '../../utils/helpers';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';

interface DashboardViewProps {
  onNavigate: (tabId: string) => void;
}

const CATEGORY_COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4', '#64748b', '#f97316'];

export const DashboardView: React.FC<DashboardViewProps> = ({ onNavigate }) => {
  const { items, stockIns, stockOuts, categories, currentUser, sarpras } = useInventory();

  // 1. Stat cards calculation (Stok Habis Pakai & Reagen)
  const totalJenisBarang = items.length;
  const totalStokFisik = items.reduce((sum, i) => sum + i.currentStock, 0);

  // Current month transactions (September 2026)
  const currentMonthPrefix = '2026-09';
  const barangMasukBulanIni = stockIns
    .filter((s) => s.date.startsWith(currentMonthPrefix))
    .reduce((sum, s) => sum + s.details.reduce((dSum, d) => dSum + d.quantity, 0), 0);

  const barangKeluarBulanIni = stockOuts
    .filter((s) => s.date.startsWith(currentMonthPrefix))
    .reduce((sum, s) => sum + s.details.reduce((dSum, d) => dSum + d.quantity, 0), 0);

  const barangStokMinimum = items.filter((i) => {
    const s = getStockStatus(i.currentStock, i.minimumStock);
    return s === 'MINIMUM';
  }).length;

  const barangHabis = items.filter((i) => i.currentStock <= 0).length;

  const barangMendekatiExpired = items.filter((i) => {
    if (i.currentStock <= 0) return false;
    const s = getExpiryStatus(i.expiryDate);
    return s === 'PERINGATAN' || s === 'SEGERA DIGUNAKAN';
  }).length;

  const barangExpired = items.filter((i) => {
    if (i.currentStock <= 0) return false;
    const s = getExpiryStatus(i.expiryDate);
    return s === 'EXPIRED';
  }).length;

  const totalNilaiPersediaan = items.reduce((sum, i) => sum + i.currentStock * i.price, 0);

  // Sarpras summary metrics
  const todayStr = new Date().toISOString().slice(0, 10);
  const sarprasTotalUnit = sarpras.assets.reduce(
    (sum, a) => sum + (Number(a.jumlah) || 0) + (Number(a.jumlahDipinjam) || 0),
    0
  );
  const sarprasSedangDipinjam = sarpras.assets.reduce(
    (sum, a) => sum + (Number(a.jumlahDipinjam) || 0),
    0
  );
  const sarprasPinjamTerlambat = sarpras.loans.filter(
    (l) => l.status !== 'Dikembalikan' && l.rencanaKembali < todayStr
  ).length;
  const sarprasPerawatanAktif = sarpras.maintenances.filter((m) => m.status !== 'Selesai').length;
  const sarprasAsetRusak = sarpras.assets
    .filter((a) => a.kondisi === 'Rusak Ringan' || a.kondisi === 'Rusak Berat')
    .reduce((sum, a) => sum + (Number(a.jumlah) || 0) + (Number(a.jumlahDipinjam) || 0), 0);

  // 2. Chart: Trend per Month (Last 5 months)
  const months = ['2026-05', '2026-06', '2026-07', '2026-08', '2026-09'];
  const monthlyData = months.map((m) => {
    const monthLabel = new Intl.DateTimeFormat('id-ID', { month: 'short' }).format(new Date(`${m}-01`));
    const inQty = stockIns
      .filter((s) => s.date.startsWith(m))
      .reduce((sum, s) => sum + s.details.reduce((dSum, d) => dSum + d.quantity, 0), 0);
    const outQty = stockOuts
      .filter((s) => s.date.startsWith(m))
      .reduce((sum, s) => sum + s.details.reduce((dSum, d) => dSum + d.quantity, 0), 0);

    return {
      month: monthLabel,
      Masuk: inQty,
      Keluar: outQty,
    };
  });

  // 3. Chart: Distribusi Kategori
  const categoryDistribution = categories
    .map((cat) => {
      const count = items.filter((i) => i.categoryId === cat.id).length;
      return {
        name: cat.name,
        value: count,
      };
    })
    .filter((c) => c.value > 0);

  // 4. Top barang paling banyak digunakan (based on stock out)
  const itemUsageMap: { [itemId: string]: number } = {};
  stockOuts.forEach((tr) => {
    tr.details.forEach((d) => {
      itemUsageMap[d.itemId] = (itemUsageMap[d.itemId] || 0) + Number(d.quantity);
    });
  });

  const topItems = Object.entries(itemUsageMap)
    .map(([itemId, totalQty]) => {
      const item = items.find((i) => i.id === itemId);
      return {
        name: item ? item.name : 'Unknown',
        code: item ? item.code : '-',
        totalQty,
      };
    })
    .sort((a, b) => b.totalQty - a.totalQty)
    .slice(0, 5);

  // 5. Inventory value by category
  const inventoryValueByCategory = categories
    .map((cat) => {
      const value = items
        .filter((i) => i.categoryId === cat.id)
        .reduce((sum, i) => sum + i.currentStock * i.price, 0);
      return {
        kategori: cat.name.length > 12 ? cat.name.substring(0, 10) + '...' : cat.name,
        fullName: cat.name,
        nilai: value,
      };
    })
    .filter((c) => c.nilai > 0);

  return (
    <div className="space-y-6">
      {/* Header & Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
        <div>
          <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100 tracking-tight">
            Dashboard Ringkasan Inventaris & Sarpras
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Pantau pergerakan stok bahan, nilai persediaan, aset sarana prasarana, serta jadwal perawatan secara terpusat.
          </p>
        </div>

        {/* Action buttons (respect role: pimpinan cannot do transactions) */}
        {currentUser.role !== 'pimpinan' && (
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => onNavigate('surat-pesanan')}
              className="inline-flex items-center gap-2 px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl shadow-xs transition-colors cursor-pointer"
            >
              <ShoppingCart className="w-4 h-4" />
              Surat Pesanan (PO)
            </button>
            <button
              onClick={() => onNavigate('surat-pengajuan')}
              className="inline-flex items-center gap-2 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl shadow-xs transition-colors cursor-pointer"
            >
              <FileText className="w-4 h-4" />
              Surat Pengajuan Pesanan
            </button>
            <button
              onClick={() => onNavigate('barang-masuk')}
              className="inline-flex items-center gap-2 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl shadow-xs transition-colors cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              Input Barang Masuk
            </button>
            <button
              onClick={() => onNavigate('barang-keluar')}
              className="inline-flex items-center gap-2 px-3.5 py-2 bg-slate-800 hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600 text-white text-xs font-semibold rounded-xl shadow-xs transition-colors cursor-pointer"
            >
              <MinusCircle className="w-4 h-4" />
              Input Barang Keluar
            </button>
          </div>
        )}
      </div>

      {/* 8 PRD Stat Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* 1. Total jenis barang */}
        <div
          onClick={() => onNavigate('master-barang')}
          className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 hover:border-blue-300 dark:hover:border-blue-700 transition-all cursor-pointer shadow-xs"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Jenis Barang</span>
            <div className="p-2 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
              <Package className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-slate-800 dark:text-slate-100 mt-2 font-mono tabular-nums">
            {totalJenisBarang}
          </p>
          <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">Item aktif terdaftar</p>
        </div>

        {/* 2. Total stok fisik */}
        <div
          onClick={() => onNavigate('stok')}
          className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700 transition-all cursor-pointer shadow-xs"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Stok Fisik</span>
            <div className="p-2 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
              <Layers className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-slate-800 dark:text-slate-100 mt-2 font-mono tabular-nums">
            {totalStokFisik}
          </p>
          <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">Kuantitas di seluruh gudang</p>
        </div>

        {/* 3. Masuk Bulan Berjalan */}
        <div
          onClick={() => onNavigate('barang-masuk')}
          className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 hover:border-emerald-300 dark:hover:border-emerald-700 transition-all cursor-pointer shadow-xs"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Barang Masuk (Bln Ini)</span>
            <div className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
              <ArrowDownLeft className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-2 font-mono tabular-nums">
            +{barangMasukBulanIni}
          </p>
          <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">Transaksi September 2026</p>
        </div>

        {/* 4. Keluar Bulan Berjalan */}
        <div
          onClick={() => onNavigate('barang-keluar')}
          className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 hover:border-orange-300 dark:hover:border-orange-700 transition-all cursor-pointer shadow-xs"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Barang Keluar (Bln Ini)</span>
            <div className="p-2 rounded-lg bg-orange-50 dark:bg-orange-950/60 text-orange-600 dark:text-orange-400">
              <ArrowUpRight className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-orange-600 dark:text-orange-400 mt-2 font-mono tabular-nums">
            -{barangKeluarBulanIni}
          </p>
          <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">Digunakan unit & laboratorium</p>
        </div>

        {/* 5. Stok Minimum */}
        <div
          onClick={() => onNavigate('stok')}
          className={`p-4 rounded-xl border transition-all cursor-pointer shadow-xs ${
            barangStokMinimum > 0
              ? 'bg-amber-50/60 dark:bg-amber-950/30 border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200'
              : 'bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-amber-700 dark:text-amber-400">Stok Minimum</span>
            <div className="p-2 rounded-lg bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-amber-700 dark:text-amber-300 mt-2 font-mono tabular-nums">
            {barangStokMinimum}
          </p>
          <p className="text-[11px] text-amber-600/80 dark:text-amber-400/80 mt-1">Perlu pemesanan ulang (Re-order)</p>
        </div>

        {/* 6. Stok Habis */}
        <div
          onClick={() => onNavigate('stok')}
          className={`p-4 rounded-xl border transition-all cursor-pointer shadow-xs ${
            barangHabis > 0
              ? 'bg-rose-50/60 dark:bg-rose-950/30 border-rose-300 dark:border-rose-800 text-rose-900 dark:text-rose-200'
              : 'bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-rose-700 dark:text-rose-400">Stok Habis (0)</span>
            <div className="p-2 rounded-lg bg-rose-100 dark:bg-rose-900/50 text-rose-700 dark:text-rose-300">
              <XCircle className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-rose-700 dark:text-rose-300 mt-2 font-mono tabular-nums">
            {barangHabis}
          </p>
          <p className="text-[11px] text-rose-600/80 dark:text-rose-400/80 mt-1">Stok kosong tidak dapat dikeluarkan</p>
        </div>

        {/* 7. Mendekati Expired (<90 hari) */}
        <div
          onClick={() => onNavigate('monitoring-expired')}
          className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 hover:border-yellow-300 dark:hover:border-yellow-700 transition-all cursor-pointer shadow-xs"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Mendekati Expired</span>
            <div className="p-2 rounded-lg bg-yellow-50 dark:bg-yellow-950/50 text-yellow-600 dark:text-yellow-400">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-yellow-600 dark:text-yellow-400 mt-2 font-mono tabular-nums">
            {barangMendekatiExpired}
          </p>
          <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">Prioritas FEFO / uji segera</p>
        </div>

        {/* 8. Sudah Expired */}
        <div
          onClick={() => onNavigate('monitoring-expired')}
          className={`p-4 rounded-xl border transition-all cursor-pointer shadow-xs ${
            barangExpired > 0
              ? 'bg-red-50/60 dark:bg-red-950/30 border-red-300 dark:border-red-800 text-red-900 dark:text-red-200'
              : 'bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-red-700 dark:text-red-400">Barang Telah Expired</span>
            <div className="p-2 rounded-lg bg-red-100 dark:bg-red-900/50 text-red-700 dark:text-red-300">
              <CalendarClock className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-red-700 dark:text-red-300 mt-2 font-mono tabular-nums">
            {barangExpired}
          </p>
          <p className="text-[11px] text-red-600/80 dark:text-red-400/80 mt-1">Wajib karantina / pemusnahan</p>
        </div>
      </div>

      {/* Ringkasan Sarana & Prasarana (Terpadu) */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Ringkasan Sarana & Prasarana (Terpadu)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {sarpras.settings.namaInstansi} · Tahun Ajaran {sarpras.settings.tahunAjaran}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => onNavigate('sarpras-assets')}
              className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Data Aset
            </button>
            <button
              onClick={() => onNavigate('sarpras-loans')}
              className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Peminjaman
            </button>
            <button
              onClick={() => onNavigate('sarpras-reports')}
              className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Cetak Laporan
            </button>
            <button
              onClick={() => onNavigate('sarpras-dashboard')}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition-colors cursor-pointer"
            >
              Buka Dashboard Sarpras
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-4">
          <button
            type="button"
            onClick={() => onNavigate('sarpras-assets')}
            className="text-left p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800 hover:border-blue-300 dark:hover:border-blue-700 transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span className="font-medium">Total Unit Aset</span>
              <Boxes className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            </div>
            <p className="mt-1.5 text-xl font-bold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
              {sarprasTotalUnit}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              {sarpras.assets.length} jenis · {sarprasAsetRusak} unit perlu perbaikan
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('sarpras-rooms')}
            className="text-left p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700 transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span className="font-medium">Ruangan Terdaftar</span>
              <DoorOpen className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            </div>
            <p className="mt-1.5 text-xl font-bold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
              {sarpras.rooms.length}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Katalog ruang & penanggung jawab
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('sarpras-loans')}
            className="text-left p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800 hover:border-amber-300 dark:hover:border-amber-700 transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span className="font-medium">Sedang Dipinjam</span>
              <ArrowLeftRight className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            </div>
            <p className="mt-1.5 text-xl font-bold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
              {sarprasSedangDipinjam}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              {sarprasPinjamTerlambat > 0
                ? `${sarprasPinjamTerlambat} transaksi melewati tenggat`
                : 'Semua sirkulasi terkendali'}
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('sarpras-maintenance')}
            className="text-left p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800 hover:border-amber-300 dark:hover:border-amber-700 transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span className="font-medium">Perawatan Terjadwal</span>
              <Wrench className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            </div>
            <p className="mt-1.5 text-xl font-bold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
              {sarprasPerawatanAktif}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Agenda pemeliharaan & perbaikan aktif
            </p>
          </button>
        </div>
      </div>

      {/* Nilai Persediaan Banner */}
      <div className="bg-gradient-to-r from-slate-900 to-slate-800 dark:from-slate-900 dark:to-slate-900 dark:border dark:border-slate-800 text-white p-5 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-white/10 backdrop-blur-xs rounded-xl text-emerald-400">
            <TrendingUp className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs uppercase font-semibold tracking-wider text-slate-300">
              Estimasi Nilai Total Persediaan Fisik Gudang
            </span>
            <p className="text-2xl lg:text-3xl font-bold text-white tracking-tight font-mono tabular-nums">
              {formatRupiah(totalNilaiPersediaan)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => onNavigate('laporan')}
            className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-white transition-colors flex items-center gap-2 cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Buka Laporan Nilai Persediaan
          </button>
        </div>
      </div>

      {/* Charts Row 1: Trend Masuk/Keluar & Nilai Persediaan per Kategori */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Trend Transaksi */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                Grafik Barang Masuk vs Barang Keluar
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Perbandingan volume mutasi 5 bulan terakhir
              </p>
            </div>
            <span className="text-xs bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 px-2.5 py-1 rounded-md font-medium">
              Bulanan
            </span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#cbd5e1" strokeOpacity={0.35} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={{ stroke: '#cbd5e1' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={{ stroke: '#cbd5e1' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1e293b',
                    borderRadius: '8px',
                    color: '#fff',
                    fontSize: '12px',
                    border: 'none',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                <Bar dataKey="Masuk" fill="#10b981" radius={[4, 4, 0, 0]} name="Barang Masuk" />
                <Bar dataKey="Keluar" fill="#3b82f6" radius={[4, 4, 0, 0]} name="Barang Keluar" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Nilai Persediaan per Kategori */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                Grafik Nilai Persediaan Berdasarkan Kategori
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Total nilai stok (Rp) pada setiap rumpun barang
              </p>
            </div>
            <span className="text-xs bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 px-2.5 py-1 rounded-md font-medium">
              Rupiah
            </span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={inventoryValueByCategory} layout="vertical" margin={{ top: 10, right: 20, left: 20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#cbd5e1" strokeOpacity={0.35} />
                <XAxis
                  type="number"
                  tick={{ fontSize: 10, fill: '#64748b' }}
                  tickFormatter={(v) => `Rp ${(v / 1000000).toFixed(1)}M`}
                />
                <YAxis type="category" dataKey="kategori" tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip
                  formatter={(value: any) => [formatRupiah(Number(value)), 'Nilai Stok']}
                  contentStyle={{
                    backgroundColor: '#1e293b',
                    borderRadius: '8px',
                    color: '#fff',
                    fontSize: '12px',
                    border: 'none',
                  }}
                />
                <Bar dataKey="nilai" fill="#6366f1" radius={[0, 4, 4, 0]} name="Nilai Persediaan" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Charts Row 2: Top Barang Digunakan & Distribusi Kategori */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top 5 Barang yang Paling Banyak Digunakan */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                Top Barang Paling Sering Digunakan
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Item dengan akumulasi pengeluaran tertinggi
              </p>
            </div>
            <span className="text-xs bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 px-2.5 py-1 rounded-md font-medium">
              Pengeluaran
            </span>
          </div>

          <div className="space-y-3.5">
            {topItems.length === 0 ? (
              <div className="py-8 text-center text-slate-400 dark:text-slate-500 text-xs">
                Belum ada transaksi barang keluar / pemakaian barang.
              </div>
            ) : (
              topItems.map((item, index) => {
                const maxVal = topItems[0]?.totalQty || 1;
                const percent = Math.min(100, Math.round((item.totalQty / maxVal) * 100));
                return (
                  <div key={item.code} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-slate-100 dark:bg-slate-800 font-bold text-[10px] text-slate-600 dark:text-slate-300 flex items-center justify-center">
                          {index + 1}
                        </span>
                        <span className="font-semibold text-slate-800 dark:text-slate-100">{item.name}</span>
                        <span className="text-slate-400 dark:text-slate-500 font-mono text-[10px]">({item.code})</span>
                      </div>
                      <span className="font-bold text-slate-700 dark:text-slate-200 font-mono tabular-nums">
                        {item.totalQty} unit keluar
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2 overflow-hidden">
                      <div
                        className="bg-blue-600 h-2 rounded-full transition-all duration-500"
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Distribusi Kategori Pie Chart */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <div>
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                Distribusi Barang Berdasarkan Kategori
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Proporsi jenis barang terdaftar</p>
            </div>
            <Boxes className="w-4 h-4 text-slate-400 dark:text-slate-500" />
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryDistribution}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={80}
                  paddingAngle={3}
                  dataKey="value"
                  label={({ name, percent }) => `${name} (${((percent || 0) * 100).toFixed(0)}%)`}
                >
                  {categoryDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={CATEGORY_COLORS[index % CATEGORY_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(val: any) => [`${val} Item`, 'Jumlah']}
                  contentStyle={{
                    backgroundColor: '#1e293b',
                    borderRadius: '8px',
                    color: '#fff',
                    fontSize: '12px',
                    border: 'none',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

