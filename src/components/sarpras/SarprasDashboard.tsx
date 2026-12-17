import React from 'react';
import {
  Boxes,
  CheckCircle2,
  Wrench,
  ArrowLeftRight,
  DoorOpen,
  CalendarClock,
  ArrowRight,
  Activity,
  AlertTriangle,
  Check,
} from 'lucide-react';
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
import { SarprasWorkspaceState } from '../../types/sarpras';
import { formatRupiah } from '../../utils/helpers';

export type SarprasSection =
  | 'dashboard'
  | 'assets'
  | 'rooms'
  | 'loans'
  | 'maintenance'
  | 'reports'
  | 'settings';

interface SarprasDashboardProps {
  sarpras: SarprasWorkspaceState;
  isDark: boolean;
  onNavigate: (section: SarprasSection) => void;
  onCompleteMaintenance: (id: string) => void;
}

const CONDITION_COLORS = ['#16A34A', '#D97706', '#DC2626'];

export const SarprasDashboard: React.FC<SarprasDashboardProps> = ({
  sarpras,
  isDark,
  onNavigate,
  onCompleteMaintenance,
}) => {
  const { assets, rooms, loans, maintenances, activities } = sarpras;
  const todayStr = new Date().toISOString().slice(0, 10);

  // Metric aggregations
  const totalUnitTersedia = assets.reduce((sum, a) => sum + (Number(a.jumlah) || 0), 0);
  const totalUnitDipinjam = assets.reduce((sum, a) => sum + (Number(a.jumlahDipinjam) || 0), 0);
  const totalKeseluruhanUnit = totalUnitTersedia + totalUnitDipinjam;

  const asetKondisiBaik = assets
    .filter((a) => a.kondisi === 'Baik')
    .reduce((sum, a) => sum + (Number(a.jumlah) || 0) + (Number(a.jumlahDipinjam) || 0), 0);

  const asetPerluPerbaikan = assets
    .filter((a) => a.kondisi === 'Rusak Ringan' || a.kondisi === 'Rusak Berat')
    .reduce((sum, a) => sum + (Number(a.jumlah) || 0) + (Number(a.jumlahDipinjam) || 0), 0);

  const asetRusakJenis = assets.filter(
    (a) => a.kondisi === 'Rusak Ringan' || a.kondisi === 'Rusak Berat'
  ).length;

  const transaksiAktifPinjam = loans.filter((l) => l.status !== 'Dikembalikan');
  const transaksiTerlambat = transaksiAktifPinjam.filter((l) => l.rencanaKembali < todayStr);
  const totalKapasitasRuang = rooms.reduce((sum, r) => sum + (Number(r.kapasitas) || 0), 0);

  // Condition breakdown chart data
  const conditionChartData = [
    {
      name: 'Baik',
      jumlah: assets
        .filter((a) => a.kondisi === 'Baik')
        .reduce((sum, a) => sum + a.jumlah + a.jumlahDipinjam, 0),
    },
    {
      name: 'Rusak Ringan',
      jumlah: assets
        .filter((a) => a.kondisi === 'Rusak Ringan')
        .reduce((sum, a) => sum + a.jumlah + a.jumlahDipinjam, 0),
    },
    {
      name: 'Rusak Berat',
      jumlah: assets
        .filter((a) => a.kondisi === 'Rusak Berat')
        .reduce((sum, a) => sum + a.jumlah + a.jumlahDipinjam, 0),
    },
  ];

  // Monthly lending recap (last 6 months leading up to current date)
  const monthlyLoanSeries = React.useMemo(() => {
    const now = new Date();
    const list: Array<{ monthKey: string; label: string; dipinjam: number; dikembalikan: number }> = [];
    for (let offset = 5; offset >= 0; offset--) {
      const d = new Date(now.getFullYear(), now.getMonth() - offset, 1);
      const monthKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = new Intl.DateTimeFormat('id-ID', { month: 'short', year: '2-digit' }).format(d);
      const borrowedUnits = loans
        .filter((l) => l.tanggalPinjam.startsWith(monthKey))
        .reduce((sum, l) => sum + l.jumlah, 0);
      const returnedUnits = loans
        .filter((l) => l.status === 'Dikembalikan' && (l.tanggalDikembalikan || l.rencanaKembali).startsWith(monthKey))
        .reduce((sum, l) => sum + l.jumlah, 0);
      list.push({ monthKey, label, dipinjam: borrowedUnits, dikembalikan: returnedUnits });
    }
    return list;
  }, [loans]);

  // Scheduled & active maintenance reminders sorted by date
  const upcomingMaintenances = maintenances
    .filter((m) => m.status !== 'Selesai')
    .sort((a, b) => a.tanggalJadwal.localeCompare(b.tanggalJadwal));

  const getAssetName = (assetId: string) =>
    assets.find((a) => a.id === assetId)?.namaBarang || 'Aset Tidak Ditemukan';

  const tooltipStyle = {
    backgroundColor: isDark ? '#0f172a' : '#ffffff',
    border: `1px solid ${isDark ? '#1e293b' : '#e2e8f0'}`,
    borderRadius: '8px',
    color: isDark ? '#f1f5f9' : '#0f172a',
    fontSize: '12px',
  };

  return (
    <div className="space-y-6">
      {/* Page Title & Primary Quick Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Ringkasan Sarana & Prasarana
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {sarpras.settings.namaInstansi} · Tahun Ajaran {sarpras.settings.tahunAjaran}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => onNavigate('loans')}
            className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Catat Peminjaman
          </button>
          <button
            onClick={() => onNavigate('assets')}
            className="px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Kelola Data Aset
          </button>
        </div>
      </div>

      {/* 5 Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('assets')}
          className="text-left bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 hover:border-slate-300 dark:hover:border-slate-700 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">Total Aset</span>
            <Boxes className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
            {totalKeseluruhanUnit}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {assets.length} jenis barang terdaftar
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('assets')}
          className="text-left bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 hover:border-slate-300 dark:hover:border-slate-700 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">Aset Kondisi Baik</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-emerald-600 dark:text-emerald-400 font-mono tabular-nums">
            {asetKondisiBaik}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {totalKeseluruhanUnit > 0
              ? `${Math.round((asetKondisiBaik / totalKeseluruhanUnit) * 100)}%`
              : '0%'}{' '}
            layak operasional
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('maintenance')}
          className="text-left bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 hover:border-slate-300 dark:hover:border-slate-700 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">Perlu Perbaikan</span>
            <Wrench className="w-4 h-4 text-amber-600 dark:text-amber-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-amber-600 dark:text-amber-400 font-mono tabular-nums">
            {asetPerluPerbaikan}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {asetRusakJenis} jenis rusak ringan / berat
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('loans')}
          className="text-left bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 hover:border-slate-300 dark:hover:border-slate-700 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">Sedang Dipinjam</span>
            <ArrowLeftRight className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
            {totalUnitDipinjam}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {transaksiAktifPinjam.length} transaksi aktif
            {transaksiTerlambat.length > 0 ? ` · ${transaksiTerlambat.length} terlambat` : ''}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('rooms')}
          className="text-left bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 hover:border-slate-300 dark:hover:border-slate-700 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">Total Ruangan</span>
            <DoorOpen className="w-4 h-4 text-slate-600 dark:text-slate-300" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
            {rooms.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            Kapasitas {totalKapasitasRuang} orang
          </p>
        </button>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Monthly Lending Chart */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Rekap Peminjaman Bulanan
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Perbandingan unit dipinjam dan dikembalikan dalam 6 bulan terakhir
              </p>
            </div>
            <button
              onClick={() => onNavigate('loans')}
              className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Lihat Sirkulasi
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyLoanSeries} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#1e293b' : '#e2e8f0'} vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: isDark ? '#94a3b8' : '#64748b', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: isDark ? '#94a3b8' : '#64748b', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="dipinjam" name="Unit Dipinjam" fill="#2563eb" radius={[4, 4, 0, 0]} />
                <Bar dataKey="dikembalikan" name="Unit Dikembalikan" fill="#16a34a" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Asset Condition Chart */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Grafik Kondisi Aset
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Distribusi unit berdasarkan kelayakan fisik saat ini
              </p>
            </div>
            <button
              onClick={() => onNavigate('reports')}
              className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Laporan
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={conditionChartData}
                  dataKey="jumlah"
                  nameKey="name"
                  cx="50%"
                  cy="45%"
                  innerRadius={54}
                  outerRadius={82}
                  paddingAngle={3}
                >
                  {conditionChartData.map((entry, idx) => (
                    <Cell key={entry.name} fill={CONDITION_COLORS[idx % CONDITION_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom Panels: Recent Activities & Maintenance Schedule Reminders */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Maintenance Reminders */}
        <div className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between gap-4 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <CalendarClock className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Pengingat Jadwal Perawatan Rutin
              </h3>
            </div>
            <button
              onClick={() => onNavigate('maintenance')}
              className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Kelola Perawatan
            </button>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800 mt-1">
            {upcomingMaintenances.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                Seluruh jadwal perawatan telah diselesaikan.
              </div>
            ) : (
              upcomingMaintenances.slice(0, 5).map((m) => {
                const isOverdue = m.tanggalJadwal < todayStr;
                return (
                  <div key={m.id} className="py-3 flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-slate-100">
                        <span className="truncate">{getAssetName(m.assetId)}</span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                        {m.jenis} · {m.teknisiVendor} · Estimasi {formatRupiah(m.estimasiBiaya)}
                      </p>
                      <div className="mt-1 flex items-center gap-2 text-[11px] font-mono tabular-nums">
                        <span
                          className={
                            isOverdue
                              ? 'text-red-600 dark:text-red-400 font-semibold inline-flex items-center gap-1'
                              : 'text-slate-600 dark:text-slate-400'
                          }
                        >
                          {isOverdue && <AlertTriangle className="w-3 h-3" />}
                          Jadwal: {m.tanggalJadwal}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="text-slate-500 dark:text-slate-400">{m.status}</span>
                      </div>
                    </div>
                    <button
                      onClick={() => onCompleteMaintenance(m.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Selesai
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Recent Activities */}
        <div className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between gap-4 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Aktivitas Terbaru
              </h3>
            </div>
            <span className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
              {activities.length} catatan
            </span>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800 mt-1">
            {activities.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                Belum ada aktivitas tercatat di Sarpras OS.
              </div>
            ) : (
              activities.slice(0, 6).map((act) => (
                <div key={act.id} className="py-3 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-slate-900 dark:text-slate-100">
                      {act.action}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      {act.module} · {act.target} · oleh {act.user}
                    </p>
                  </div>
                  <span className="text-[11px] text-slate-400 dark:text-slate-500 font-mono tabular-nums whitespace-nowrap shrink-0">
                    {new Date(act.timestamp).toLocaleDateString('id-ID', {
                      day: '2-digit',
                      month: 'short',
                    })}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
