import React, { useState } from 'react';
import { useInventory } from '../../context/InventoryContext';
import {
  LayoutDashboard,
  Package,
  Layers,
  MapPin,
  Truck,
  Building2,
  ArrowDownLeft,
  ArrowUpRight,
  Sliders,
  Archive,
  BookOpen,
  ClipboardCheck,
  Clock,
  FileSpreadsheet,
  Users,
  ShieldCheck,
  Boxes,
  PanelLeftClose,
  PanelLeftOpen,
  FileText,
  ShoppingCart,
  Landmark,
  DoorOpen,
  ArrowLeftRight,
  Wrench,
  Settings,
  X,
} from 'lucide-react';

interface SidebarProps {
  activeTab: string;
  onSelectTab: (tabId: string) => void;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
  isMobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  isCollapsed: controlledIsCollapsed,
  onToggleCollapse,
  isMobileOpen = false,
  onCloseMobile,
}) => {
  const { currentUser, items, sarpras } = useInventory();

  const [internalCollapsed, setInternalCollapsed] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('sim_sidebar_collapsed');
      return saved === 'true';
    } catch {
      return false;
    }
  });

  const isCollapsed =
    controlledIsCollapsed !== undefined ? controlledIsCollapsed : internalCollapsed;

  const toggleCollapse = () => {
    if (onToggleCollapse) {
      onToggleCollapse();
    } else {
      setInternalCollapsed((prev) => {
        const next = !prev;
        try {
          localStorage.setItem('sim_sidebar_collapsed', String(next));
        } catch {}
        return next;
      });
    }
  };

  const handleSelect = (tabId: string) => {
    onSelectTab(tabId);
    if (onCloseMobile) onCloseMobile();
  };

  const expiredCount = items.filter(
    (i) => i.currentStock > 0 && new Date(i.expiryDate || '').getTime() <= Date.now()
  ).length;
  const lowStockCount = items.filter((i) => i.currentStock <= i.minimumStock).length;
  const activeSarprasLoans = sarpras.loans.filter((l) => l.status !== 'Dikembalikan').length;
  const activeSarprasMaintenances = sarpras.maintenances.filter(
    (m) => m.status !== 'Selesai'
  ).length;

  const userRole = currentUser?.role || 'petugas';

  const navBtnClass = (tabId: string) =>
    `w-full flex items-center ${
      isCollapsed ? 'justify-center px-0 py-2' : 'justify-between px-3 py-2'
    } rounded-xl text-xs font-medium transition-all cursor-pointer ${
      activeTab === tabId
        ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-semibold'
        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-slate-100'
    }`;

  return (
    <>
      {isMobileOpen && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 z-40 bg-slate-950/50 md:hidden no-print"
        />
      )}

      <aside
        className={`${
          isMobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        } fixed md:static inset-y-0 left-0 z-50 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col justify-between shrink-0 select-none overflow-y-auto transition-all duration-300 ease-in-out no-print ${
          isCollapsed ? 'w-18 p-2.5' : 'w-64 lg:w-72 p-4'
        }`}
      >
        <div className="space-y-5">
          {/* Header & Collapse Toggle */}
          <div
            className={`flex items-center ${
              isCollapsed ? 'justify-center' : 'justify-between'
            } pb-3 border-b border-slate-100 dark:border-slate-800`}
          >
            {!isCollapsed && (
              <span className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                Navigasi Terpadu
              </span>
            )}
            <div className="flex items-center gap-1">
              <button
                onClick={toggleCollapse}
                title={isCollapsed ? 'Perluas Sidebar' : 'Perkecil Sidebar'}
                aria-label={isCollapsed ? 'Perluas Sidebar' : 'Perkecil Sidebar'}
                className="hidden md:inline-flex p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                {isCollapsed ? (
                  <PanelLeftOpen className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                ) : (
                  <PanelLeftClose className="w-4 h-4" />
                )}
              </button>
              {onCloseMobile && (
                <button
                  onClick={onCloseMobile}
                  className="md:hidden p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                  aria-label="Tutup navigasi"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Utama */}
          <div>
            {!isCollapsed && (
              <p className="px-3 text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2">
                Utama
              </p>
            )}
            <div className="space-y-1">
              <button
                onClick={() => handleSelect('dashboard')}
                title="Dashboard Ringkasan"
                className={`w-full flex items-center ${
                  isCollapsed ? 'justify-center px-0 py-2.5' : 'gap-3 px-3 py-2.5'
                } rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  activeTab === 'dashboard'
                    ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/30'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <LayoutDashboard className="w-4 h-4 shrink-0" />
                {!isCollapsed && <span>Dashboard Inventaris</span>}
              </button>

              <button
                onClick={() => handleSelect('sarpras-dashboard')}
                title="Dashboard Sarana & Prasarana"
                className={`w-full flex items-center ${
                  isCollapsed ? 'justify-center px-0 py-2.5' : 'gap-3 px-3 py-2.5'
                } rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  activeTab === 'sarpras-dashboard'
                    ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/30'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <Landmark className="w-4 h-4 shrink-0" />
                {!isCollapsed && <span>Dashboard Sarpras</span>}
              </button>
            </div>
          </div>

          {/* Master Data */}
          <div>
            {!isCollapsed && (
              <p className="px-3 text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2">
                Master Data
              </p>
            )}
            <div className="space-y-1">
              <button
                onClick={() => handleSelect('master-barang')}
                title={`Master Barang (${items.length} item)`}
                className={navBtnClass('master-barang')}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Package className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
                  {!isCollapsed && <span className="truncate">Master Barang</span>}
                </div>
                {!isCollapsed && (
                  <span className="text-[10px] font-mono tabular-nums font-semibold px-1.5 py-0.2 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                    {items.length}
                  </span>
                )}
              </button>

              <button
                onClick={() => handleSelect('sarpras-assets')}
                title={`Data Aset Sarpras (${sarpras.assets.length} aset)`}
                className={navBtnClass('sarpras-assets')}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Boxes className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                  {!isCollapsed && <span className="truncate">Data Aset Sarpras</span>}
                </div>
                {!isCollapsed && (
                  <span className="text-[10px] font-mono tabular-nums font-semibold px-1.5 py-0.2 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                    {sarpras.assets.length}
                  </span>
                )}
              </button>

              <button
                onClick={() => handleSelect('sarpras-rooms')}
                title={`Ruangan & Kapasitas (${sarpras.rooms.length} ruang)`}
                className={navBtnClass('sarpras-rooms')}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <DoorOpen className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
                  {!isCollapsed && <span className="truncate">Ruangan & Kapasitas</span>}
                </div>
                {!isCollapsed && (
                  <span className="text-[10px] font-mono tabular-nums font-semibold px-1.5 py-0.2 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                    {sarpras.rooms.length}
                  </span>
                )}
              </button>

              <button
                onClick={() => handleSelect('master-kategori')}
                title="Kategori Barang"
                className={navBtnClass('master-kategori')}
              >
                <div className="flex items-center gap-3">
                  <Layers className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
                  {!isCollapsed && <span>Kategori Barang</span>}
                </div>
              </button>

              <button
                onClick={() => handleSelect('master-satuan')}
                title="Satuan Ukur"
                className={navBtnClass('master-satuan')}
              >
                <div className="flex items-center gap-3">
                  <Boxes className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
                  {!isCollapsed && <span>Satuan Ukur</span>}
                </div>
              </button>

              <button
                onClick={() => handleSelect('master-lokasi')}
                title="Lokasi & Rak Gudang"
                className={navBtnClass('master-lokasi')}
              >
                <div className="flex items-center gap-3">
                  <MapPin className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
                  {!isCollapsed && <span>Lokasi & Rak Gudang</span>}
                </div>
              </button>

              <button
                onClick={() => handleSelect('master-supplier')}
                title="Data Supplier (Pemasok)"
                className={navBtnClass('master-supplier')}
              >
                <div className="flex items-center gap-3">
                  <Truck className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
                  {!isCollapsed && <span>Data Supplier (Pemasok)</span>}
                </div>
              </button>

              <button
                onClick={() => handleSelect('master-departemen')}
                title="Departemen & Pemohon"
                className={navBtnClass('master-departemen')}
              >
                <div className="flex items-center gap-3">
                  <Building2 className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
                  {!isCollapsed && <span>Departemen & Pemohon</span>}
                </div>
              </button>
            </div>
          </div>

          {/* Sirkulasi & Perawatan Sarpras */}
          <div>
            {!isCollapsed && (
              <p className="px-3 text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2">
                Sirkulasi & Perawatan
              </p>
            )}
            <div className="space-y-1">
              <button
                onClick={() => handleSelect('sarpras-loans')}
                title={`Peminjaman & Pengembalian (${activeSarprasLoans} aktif)`}
                className={navBtnClass('sarpras-loans')}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <ArrowLeftRight className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                  {!isCollapsed && <span className="truncate">Peminjaman & Kembali</span>}
                </div>
                {!isCollapsed && activeSarprasLoans > 0 && (
                  <span className="text-[10px] font-mono tabular-nums font-bold px-1.5 py-0.2 rounded-full bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300">
                    {activeSarprasLoans}
                  </span>
                )}
              </button>

              <button
                onClick={() => handleSelect('sarpras-maintenance')}
                title={`Perawatan & Perbaikan (${activeSarprasMaintenances} aktif)`}
                className={navBtnClass('sarpras-maintenance')}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Wrench className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                  {!isCollapsed && <span className="truncate">Perawatan & Biaya</span>}
                </div>
                {!isCollapsed && activeSarprasMaintenances > 0 && (
                  <span className="text-[10px] font-mono tabular-nums font-bold px-1.5 py-0.2 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300">
                    {activeSarprasMaintenances}
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* Transaksi Stok & Pengadaan */}
          <div>
            {!isCollapsed && (
              <p className="px-3 text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2">
                Transaksi Stok & Pengadaan
              </p>
            )}
            <div className="space-y-1">
              <button
                onClick={() => handleSelect('barang-masuk')}
                title="Barang Masuk (Inbound)"
                className={navBtnClass('barang-masuk')}
              >
                <div className="flex items-center gap-3">
                  <ArrowDownLeft className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  {!isCollapsed && <span>Barang Masuk (Inbound)</span>}
                </div>
              </button>

              <button
                onClick={() => handleSelect('barang-keluar')}
                title="Barang Keluar (Outbound)"
                className={navBtnClass('barang-keluar')}
              >
                <div className="flex items-center gap-3">
                  <ArrowUpRight className="w-4 h-4 text-orange-600 dark:text-orange-400 shrink-0" />
                  {!isCollapsed && <span>Barang Keluar (Outbound)</span>}
                </div>
              </button>

              <button
                onClick={() => handleSelect('penyesuaian-stok')}
                title="Penyesuaian Stok (Adj)"
                className={navBtnClass('penyesuaian-stok')}
              >
                <div className="flex items-center gap-3">
                  <Sliders className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                  {!isCollapsed && <span>Penyesuaian Stok (Adj)</span>}
                </div>
              </button>

              <button
                onClick={() => handleSelect('surat-pengajuan')}
                title="Surat Pengajuan Pesanan"
                className={navBtnClass('surat-pengajuan')}
              >
                <div className="flex items-center gap-3">
                  <FileText className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                  {!isCollapsed && <span>Surat Pengajuan Pesanan</span>}
                </div>
              </button>

              <button
                onClick={() => handleSelect('surat-pesanan')}
                title="Surat Pesanan (PO)"
                className={navBtnClass('surat-pesanan')}
              >
                <div className="flex items-center gap-3">
                  <ShoppingCart className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  {!isCollapsed && <span>Surat Pesanan (PO)</span>}
                </div>
              </button>
            </div>
          </div>

          {/* Kontrol & Monitoring */}
          <div>
            {!isCollapsed && (
              <p className="px-3 text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2">
                Kontrol & Monitoring
              </p>
            )}
            <div className="space-y-1">
              <button
                onClick={() => handleSelect('stok')}
                title={`Stok Real-Time ${lowStockCount > 0 ? `(${lowStockCount} batas minimum)` : ''}`}
                className={`${navBtnClass('stok')} relative`}
              >
                <div className="flex items-center gap-3">
                  <Archive className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
                  {!isCollapsed && <span>Stok Real-Time</span>}
                </div>
                {lowStockCount > 0 && (
                  <span
                    className={`${
                      isCollapsed
                        ? 'absolute top-1 right-1.5 w-2 h-2 rounded-full bg-amber-500'
                        : 'text-[10px] font-mono tabular-nums font-bold px-1.5 py-0.2 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300'
                    }`}
                  >
                    {!isCollapsed && lowStockCount}
                  </span>
                )}
              </button>

              <button
                onClick={() => handleSelect('kartu-stok')}
                title="Buku Kartu Stok"
                className={navBtnClass('kartu-stok')}
              >
                <div className="flex items-center gap-3">
                  <BookOpen className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
                  {!isCollapsed && <span>Buku Kartu Stok</span>}
                </div>
              </button>

              <button
                onClick={() => handleSelect('stock-opname')}
                title="Stock Opname Fisik"
                className={navBtnClass('stock-opname')}
              >
                <div className="flex items-center gap-3">
                  <ClipboardCheck className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
                  {!isCollapsed && <span>Stock Opname Fisik</span>}
                </div>
              </button>

              <button
                onClick={() => handleSelect('monitoring-expired')}
                title={`Monitoring Kadaluarsa ${expiredCount > 0 ? `(${expiredCount} kadaluarsa)` : ''}`}
                className={`${navBtnClass('monitoring-expired')} relative`}
              >
                <div className="flex items-center gap-3">
                  <Clock className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
                  {!isCollapsed && <span>Monitoring Kadaluarsa</span>}
                </div>
                {expiredCount > 0 && (
                  <span
                    className={`${
                      isCollapsed
                        ? 'absolute top-1 right-1.5 w-2 h-2 rounded-full bg-red-500'
                        : 'text-[10px] font-mono tabular-nums font-bold px-1.5 py-0.2 rounded-full bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-300'
                    }`}
                  >
                    {!isCollapsed && expiredCount}
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* Laporan */}
          <div>
            {!isCollapsed && (
              <p className="px-3 text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2">
                Laporan
              </p>
            )}
            <div className="space-y-1">
              <button
                onClick={() => handleSelect('laporan')}
                title="Laporan Stok & Ekspor (.xlsx)"
                className={navBtnClass('laporan')}
              >
                <div className="flex items-center gap-3">
                  <FileSpreadsheet className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  {!isCollapsed && <span>Laporan Stok (.xlsx)</span>}
                </div>
              </button>

              <button
                onClick={() => handleSelect('sarpras-reports')}
                title="Laporan Sarpras Siap Cetak (PDF)"
                className={navBtnClass('sarpras-reports')}
              >
                <div className="flex items-center gap-3">
                  <FileText className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                  {!isCollapsed && <span>Laporan Sarpras (PDF)</span>}
                </div>
              </button>
            </div>
          </div>

          {/* Administrasi & Pengaturan */}
          <div>
            {!isCollapsed && (
              <p className="px-3 text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2">
                Administrasi
              </p>
            )}
            <div className="space-y-1">
              {userRole === 'admin' && (
                <button
                  onClick={() => handleSelect('users')}
                  title="Manajemen Pengguna"
                  className={navBtnClass('users')}
                >
                  <div className="flex items-center gap-3">
                    <Users className="w-4 h-4 text-purple-600 dark:text-purple-400 shrink-0" />
                    {!isCollapsed && <span>Manajemen Pengguna</span>}
                  </div>
                </button>
              )}

              <button
                onClick={() => handleSelect('audit')}
                title="Audit Trail (Log Aktivitas)"
                className={navBtnClass('audit')}
              >
                <div className="flex items-center gap-3">
                  <ShieldCheck className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
                  {!isCollapsed && <span>Audit Trail (Log Aktivitas)</span>}
                </div>
              </button>

              <button
                onClick={() => handleSelect('sarpras-settings')}
                title="Pengaturan Instansi & Tahun Ajaran"
                className={navBtnClass('sarpras-settings')}
              >
                <div className="flex items-center gap-3">
                  <Settings className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
                  {!isCollapsed && <span>Pengaturan Instansi</span>}
                </div>
              </button>
            </div>
          </div>
        </div>

        {/* Footer Info */}
        <div className="pt-4 mt-4 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-400 dark:text-slate-500 text-center">
          {isCollapsed ? 'SIM' : `${sarpras.settings.namaInstansi}`}
        </div>
      </aside>
    </>
  );
};
