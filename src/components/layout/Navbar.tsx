import React, { useMemo, useState } from 'react';
import { useInventory } from '../../context/InventoryContext';
import {
  Package,
  Bell,
  LogOut,
  ChevronDown,
  Cloud,
  AlertTriangle,
  Clock,
  X,
  ArrowLeftRight,
  Search,
  Sun,
  Moon,
  Menu,
  CalendarClock,
} from 'lucide-react';
import { getDaysUntilExpiry, getExpiryStatus, getStockStatus } from '../../utils/helpers';
import { CloudSyncModal } from '../common/CloudSyncModal';

interface NavbarProps {
  onNavigate: (tabId: string) => void;
  globalQuery: string;
  onChangeGlobalQuery: (query: string) => void;
  isDark: boolean;
  onToggleDark: () => void;
  onToggleMobileSidebar: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  onNavigate,
  globalQuery,
  onChangeGlobalQuery,
  isDark,
  onToggleDark,
  onToggleMobileSidebar,
}) => {
  const {
    currentUser,
    logout,
    items,
    sarpras,
    isGoogleConnected,
    googleUser,
    cloudSyncStatus,
    autoSyncEnabled,
    hasDriveSessionToken,
  } = useInventory();

  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const [showNotificationDropdown, setShowNotificationDropdown] = useState(false);
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);
  const [showCloudSyncModal, setShowCloudSyncModal] = useState(false);

  const todayStr = new Date().toISOString().slice(0, 10);

  // Inventory stock & expiry alerts
  const expiredItems = items.filter(
    (i) => i.currentStock > 0 && getExpiryStatus(i.expiryDate) === 'EXPIRED'
  );
  const warningExpiryItems = items.filter(
    (i) =>
      i.currentStock > 0 &&
      (getExpiryStatus(i.expiryDate) === 'PERINGATAN' ||
        getExpiryStatus(i.expiryDate) === 'SEGERA DIGUNAKAN')
  );
  const lowStockItems = items.filter(
    (i) => getStockStatus(i.currentStock, i.minimumStock) !== 'AMAN'
  );

  // Sarpras operational alerts
  const overdueLoans = sarpras.loans.filter(
    (l) => l.status !== 'Dikembalikan' && l.rencanaKembali < todayStr
  );
  const dueMaintenances = sarpras.maintenances.filter(
    (m) => m.status !== 'Selesai' && m.tanggalJadwal <= todayStr
  );
  const severeDamagedAssets = sarpras.assets.filter((a) => a.kondisi === 'Rusak Berat');

  const totalAlerts =
    expiredItems.length +
    warningExpiryItems.length +
    lowStockItems.length +
    overdueLoans.length +
    dueMaintenances.length +
    severeDamagedAssets.length;

  // Unified global quick search across Inventaris + Sarpras
  const quickSearchResults = useMemo(() => {
    const q = globalQuery.trim().toLowerCase();
    if (!q) return [];
    const results: Array<{
      id: string;
      label: string;
      meta: string;
      tabId: string;
    }> = [];

    items
      .filter(
        (i) =>
          i.code.toLowerCase().includes(q) ||
          i.name.toLowerCase().includes(q)
      )
      .slice(0, 3)
      .forEach((i) => {
        results.push({
          id: `inv-${i.id}`,
          label: `${i.code} — ${i.name}`,
          meta: `Stok Gudang · Sisa ${i.currentStock}`,
          tabId: 'stok',
        });
      });

    sarpras.assets
      .filter(
        (a) =>
          a.kodeBarang.toLowerCase().includes(q) ||
          a.namaBarang.toLowerCase().includes(q) ||
          a.kategori.toLowerCase().includes(q) ||
          (a.nomorSeriTipe || '').toLowerCase().includes(q)
      )
      .slice(0, 4)
      .forEach((a) => {
        results.push({
          id: `sr-ast-${a.id}`,
          label: `${a.kodeBarang} — ${a.namaBarang}`,
          meta: `Aset Sarpras · ${a.kategori} · ${a.kondisi}`,
          tabId: 'sarpras-assets',
        });
      });

    sarpras.rooms
      .filter(
        (r) =>
          r.kodeRuangan.toLowerCase().includes(q) ||
          r.namaRuangan.toLowerCase().includes(q) ||
          r.penanggungJawab.toLowerCase().includes(q)
      )
      .slice(0, 3)
      .forEach((r) => {
        results.push({
          id: `sr-rm-${r.id}`,
          label: `${r.kodeRuangan} — ${r.namaRuangan}`,
          meta: `Ruangan · ${r.tipe} · PJ ${r.penanggungJawab}`,
          tabId: 'sarpras-rooms',
        });
      });

    sarpras.loans
      .filter(
        (l) =>
          l.kodeTransaksi.toLowerCase().includes(q) ||
          l.namaPeminjam.toLowerCase().includes(q) ||
          l.unitPeminjam.toLowerCase().includes(q)
      )
      .slice(0, 3)
      .forEach((l) => {
        results.push({
          id: `sr-ln-${l.id}`,
          label: `${l.kodeTransaksi} — ${l.namaPeminjam}`,
          meta: `Peminjaman · ${l.status} · ${l.unitPeminjam}`,
          tabId: 'sarpras-loans',
        });
      });

    return results;
  }, [globalQuery, items, sarpras]);

  const roleLabelMap: Record<string, { label: string; bg: string }> = {
    admin: {
      label: 'Administrator',
      bg: 'bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800',
    },
    petugas: {
      label: 'Petugas Gudang & Sarpras',
      bg: 'bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800',
    },
    pimpinan: {
      label: 'Pimpinan / Ka. Instansi',
      bg: 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800',
    },
  };

  const currentRole = currentUser
    ? roleLabelMap[currentUser.role] || {
        label: currentUser.role,
        bg: 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700',
      }
    : null;

  return (
    <>
      <header className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 sticky top-0 z-30 shadow-xs select-none transition-colors no-print">
        <div className="px-4 lg:px-6 py-2.5 flex items-center justify-between gap-4">
          {/* Left: Mobile Sidebar Toggle + Unified Brand */}
          <div className="flex items-center gap-3 min-w-0 shrink-0">
            <button
              type="button"
              onClick={onToggleMobileSidebar}
              className="md:hidden p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              aria-label="Buka menu navigasi"
            >
              <Menu className="w-4 h-4" />
            </button>

            <div
              onClick={() => onNavigate('dashboard')}
              className="flex items-center gap-2.5 cursor-pointer group"
            >
              <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold shadow-xs group-hover:bg-blue-700 transition-colors overflow-hidden shrink-0">
                {sarpras.settings.logoUrl ? (
                  <img
                    src={sarpras.settings.logoUrl}
                    alt="Logo Instansi"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain bg-white p-0.5"
                  />
                ) : (
                  <Package className="w-5 h-5" />
                )}
              </div>
              <div className="min-w-0">
                <h1 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-100 tracking-tight whitespace-nowrap">
                  SIM-BHP &amp; BMD
                </h1>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 hidden lg:block truncate max-w-[260px]">
                  {sarpras.settings.namaInstansi} · TA {sarpras.settings.tahunAjaran}
                </p>
              </div>
            </div>
          </div>

          {/* Center: Unified Global Quick Search */}
          <div className="relative flex-1 max-w-md hidden sm:block">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              value={globalQuery}
              onFocus={() => setShowSearchDropdown(true)}
              onBlur={() => setTimeout(() => setShowSearchDropdown(false), 180)}
              onChange={(e) => {
                onChangeGlobalQuery(e.target.value);
                setShowSearchDropdown(true);
              }}
              placeholder="Cari barang gudang, aset sarpras, ruangan, peminjam..."
              className="w-full pl-9 pr-8 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            />
            {globalQuery && (
              <button
                type="button"
                onClick={() => onChangeGlobalQuery('')}
                className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                aria-label="Bersihkan pencarian"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}

            {showSearchDropdown && quickSearchResults.length > 0 && (
              <div className="absolute left-0 right-0 mt-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl z-50 divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
                {quickSearchResults.map((res) => (
                  <button
                    key={res.id}
                    type="button"
                    onMouseDown={() => {
                      onNavigate(res.tabId);
                      setShowSearchDropdown(false);
                    }}
                    className="w-full text-left px-3.5 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {res.label}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">{res.meta}</p>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right Header Actions */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Light / Dark Mode Switch */}
            <button
              type="button"
              onClick={onToggleDark}
              title={isDark ? 'Beralih ke Mode Terang' : 'Beralih ke Mode Gelap'}
              aria-label={isDark ? 'Mode Terang' : 'Mode Gelap'}
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
            >
              {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            </button>

            {/* Google Drive Multi-Device Cloud Sync Button */}
            <button
              id="navbar-cloud-sync-btn"
              onClick={() => {
                setShowCloudSyncModal(true);
                setShowUserDropdown(false);
                setShowNotificationDropdown(false);
              }}
              title={
                isGoogleConnected
                  ? !hasDriveSessionToken || cloudSyncStatus === 'error'
                    ? `Sesi Google Drive perlu diperbarui (${googleUser?.email || ''})`
                    : autoSyncEnabled
                    ? `Auto-Sync aktif ke Google Drive: ${googleUser?.email || ''}`
                    : `Tersambung Google Drive: ${googleUser?.email || ''}`
                  : 'Hubungkan Google Drive untuk sinkronisasi antar perangkat'
              }
              className={`flex items-center gap-2 px-2.5 sm:px-3 py-1.5 rounded-xl border text-xs font-medium transition-all cursor-pointer ${
                isGoogleConnected && (!hasDriveSessionToken || cloudSyncStatus === 'error')
                  ? 'bg-amber-50 dark:bg-amber-950/50 hover:bg-amber-100/80 dark:hover:bg-amber-900/50 border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-200'
                  : isGoogleConnected
                  ? 'bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100/80 dark:hover:bg-emerald-900/50 border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                  : 'bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
              }`}
            >
              <Cloud
                className={`w-4 h-4 ${
                  isGoogleConnected && (!hasDriveSessionToken || cloudSyncStatus === 'error')
                    ? 'text-amber-600 dark:text-amber-400'
                    : isGoogleConnected
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              />
              <span className="hidden xl:inline whitespace-nowrap">
                {cloudSyncStatus === 'syncing'
                  ? 'Menyimpan ke Drive...'
                  : isGoogleConnected && (!hasDriveSessionToken || cloudSyncStatus === 'error')
                  ? 'Perbarui Sesi Drive'
                  : isGoogleConnected
                  ? autoSyncEnabled
                    ? 'Auto-Sync Drive'
                    : 'Cloud Aktif'
                  : 'Cloud Sync'}
              </span>
            </button>

            {/* Unified Notification Bell */}
            <div className="relative">
              <button
                onClick={() => {
                  setShowNotificationDropdown(!showNotificationDropdown);
                  setShowUserDropdown(false);
                }}
                className={`p-2 rounded-xl border transition-all relative cursor-pointer ${
                  totalAlerts > 0
                    ? 'bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/40 border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300'
                    : 'bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
                title="Pemberitahuan Sistem (Stok, Kadaluarsa, Peminjaman & Perawatan Sarpras)"
              >
                <Bell className="w-4 h-4" />
                {totalAlerts > 0 && (
                  <span className="absolute -top-1 -right-1 px-1.5 py-0.2 bg-red-600 text-white text-[10px] font-bold font-mono tabular-nums rounded-full border-2 border-white dark:border-slate-900 shadow-xs">
                    {totalAlerts}
                  </span>
                )}
              </button>

              {showNotificationDropdown && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 p-4 z-50">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-2">
                      <Bell className="w-4 h-4 text-slate-700 dark:text-slate-200" />
                      <h4 className="text-xs font-bold text-slate-800 dark:text-slate-100">
                        Pemberitahuan Terpadu ({totalAlerts})
                      </h4>
                    </div>
                    <button
                      onClick={() => setShowNotificationDropdown(false)}
                      className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 mt-2">
                    {totalAlerts === 0 ? (
                      <div className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                        Seluruh stok gudang, pinjaman, dan perawatan Sarpras aman.
                      </div>
                    ) : (
                      <>
                        {overdueLoans.map((loan) => {
                          const ast = sarpras.assets.find((a) => a.id === loan.assetId);
                          return (
                            <div
                              key={loan.id}
                              onClick={() => {
                                onNavigate('sarpras-loans');
                                setShowNotificationDropdown(false);
                              }}
                              className="py-2.5 px-2 hover:bg-red-50/50 dark:hover:bg-red-950/30 rounded-lg cursor-pointer transition-colors"
                            >
                              <div className="flex items-start gap-2">
                                <span className="p-1 rounded bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-300 mt-0.5 shrink-0">
                                  <AlertTriangle className="w-3.5 h-3.5" />
                                </span>
                                <div className="text-xs">
                                  <p className="font-semibold text-slate-800 dark:text-slate-100">
                                    Pinjaman Terlambat · {loan.kodeTransaksi}
                                  </p>
                                  <p className="text-red-600 dark:text-red-400 text-[11px] font-medium">
                                    {ast?.namaBarang || 'Aset'} oleh {loan.namaPeminjam} (Batas {loan.rencanaKembali})
                                  </p>
                                </div>
                              </div>
                            </div>
                          );
                        })}

                        {dueMaintenances.map((m) => {
                          const ast = sarpras.assets.find((a) => a.id === m.assetId);
                          return (
                            <div
                              key={m.id}
                              onClick={() => {
                                onNavigate('sarpras-maintenance');
                                setShowNotificationDropdown(false);
                              }}
                              className="py-2.5 px-2 hover:bg-amber-50/50 dark:hover:bg-amber-950/30 rounded-lg cursor-pointer transition-colors"
                            >
                              <div className="flex items-start gap-2">
                                <span className="p-1 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 mt-0.5 shrink-0">
                                  <CalendarClock className="w-3.5 h-3.5" />
                                </span>
                                <div className="text-xs">
                                  <p className="font-semibold text-slate-800 dark:text-slate-100">
                                    Jadwal Perawatan · {m.kodePerawatan}
                                  </p>
                                  <p className="text-amber-700 dark:text-amber-400 text-[11px]">
                                    {ast?.namaBarang || 'Aset'} · {m.teknisiVendor} ({m.tanggalJadwal})
                                  </p>
                                </div>
                              </div>
                            </div>
                          );
                        })}

                        {severeDamagedAssets.map((ast) => (
                          <div
                            key={ast.id}
                            onClick={() => {
                              onNavigate('sarpras-assets');
                              setShowNotificationDropdown(false);
                            }}
                            className="py-2.5 px-2 hover:bg-red-50/50 dark:hover:bg-red-950/30 rounded-lg cursor-pointer transition-colors"
                          >
                            <div className="flex items-start gap-2">
                              <span className="p-1 rounded bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-300 mt-0.5 shrink-0">
                                <AlertTriangle className="w-3.5 h-3.5" />
                              </span>
                              <div className="text-xs">
                                <p className="font-semibold text-slate-800 dark:text-slate-100">
                                  Aset Rusak Berat · {ast.kodeBarang}
                                </p>
                                <p className="text-red-600 dark:text-red-400 text-[11px]">
                                  {ast.namaBarang} membutuhkan perbaikan
                                </p>
                              </div>
                            </div>
                          </div>
                        ))}

                        {expiredItems.map((item) => (
                          <div
                            key={item.id}
                            onClick={() => {
                              onNavigate('monitoring-expired');
                              setShowNotificationDropdown(false);
                            }}
                            className="py-2.5 px-2 hover:bg-red-50/50 dark:hover:bg-red-950/30 rounded-lg cursor-pointer transition-colors"
                          >
                            <div className="flex items-start gap-2">
                              <span className="p-1 rounded bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-300 mt-0.5 shrink-0">
                                <AlertTriangle className="w-3.5 h-3.5" />
                              </span>
                              <div className="text-xs">
                                <p className="font-semibold text-slate-800 dark:text-slate-100">{item.name}</p>
                                <p className="text-red-600 dark:text-red-400 text-[11px] font-medium">
                                  Sudah Expired ({item.expiryDate}) · Stok: {item.currentStock}
                                </p>
                              </div>
                            </div>
                          </div>
                        ))}

                        {warningExpiryItems.map((item) => {
                          const days = getDaysUntilExpiry(item.expiryDate);
                          return (
                            <div
                              key={item.id}
                              onClick={() => {
                                onNavigate('monitoring-expired');
                                setShowNotificationDropdown(false);
                              }}
                              className="py-2.5 px-2 hover:bg-amber-50/50 dark:hover:bg-amber-950/30 rounded-lg cursor-pointer transition-colors"
                            >
                              <div className="flex items-start gap-2">
                                <span className="p-1 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 mt-0.5 shrink-0">
                                  <Clock className="w-3.5 h-3.5" />
                                </span>
                                <div className="text-xs">
                                  <p className="font-semibold text-slate-800 dark:text-slate-100">{item.name}</p>
                                  <p className="text-amber-700 dark:text-amber-400 text-[11px]">
                                    Mendekati Expired ({days} hari lagi) · Sisa: {item.currentStock}
                                  </p>
                                </div>
                              </div>
                            </div>
                          );
                        })}

                        {lowStockItems.map((item) => (
                          <div
                            key={item.id}
                            onClick={() => {
                              onNavigate('stok');
                              setShowNotificationDropdown(false);
                            }}
                            className="py-2.5 px-2 hover:bg-orange-50/50 dark:hover:bg-orange-950/30 rounded-lg cursor-pointer transition-colors"
                          >
                            <div className="flex items-start gap-2">
                              <span className="p-1 rounded bg-orange-100 dark:bg-orange-950/60 text-orange-700 dark:text-orange-300 mt-0.5 shrink-0">
                                <AlertTriangle className="w-3.5 h-3.5" />
                              </span>
                              <div className="text-xs">
                                <p className="font-semibold text-slate-800 dark:text-slate-100">{item.name}</p>
                                <p className="text-orange-700 dark:text-orange-400 text-[11px]">
                                  Stok Minimum! Sisa: {item.currentStock} (Min: {item.minimumStock})
                                </p>
                              </div>
                            </div>
                          </div>
                        ))}
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* User Profile Dropdown */}
            {currentUser && (
              <div className="relative">
                <button
                  onClick={() => {
                    setShowUserDropdown(!showUserDropdown);
                    setShowNotificationDropdown(false);
                  }}
                  className="flex items-center gap-2 p-1.5 sm:px-3 sm:py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <div className="w-7 h-7 rounded-lg bg-slate-800 dark:bg-slate-700 text-white flex items-center justify-center text-xs font-bold shadow-xs">
                    {currentUser.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="hidden sm:block text-left">
                    <p className="text-xs font-bold text-slate-800 dark:text-slate-100 leading-tight">
                      {currentUser.name}
                    </p>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">
                      {currentRole?.label || currentUser.role}
                    </p>
                  </div>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden sm:block" />
                </button>

                {showUserDropdown && (
                  <div className="absolute right-0 mt-2 w-64 bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 p-2 z-50">
                    <div className="p-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 rounded-xl mb-1">
                      <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
                        {currentUser.name}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        @{currentUser.username}
                      </p>
                      <div className="mt-2 flex items-center gap-1.5">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold border ${currentRole?.bg}`}
                        >
                          {currentRole?.label}
                        </span>
                      </div>
                    </div>

                    <button
                      onClick={() => {
                        setShowCloudSyncModal(true);
                        setShowUserDropdown(false);
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors text-left cursor-pointer"
                    >
                      <Cloud className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                      <span>Sinkronisasi Google Drive</span>
                    </button>

                    {isGoogleConnected && (
                      <button
                        onClick={() => {
                          setShowCloudSyncModal(true);
                          setShowUserDropdown(false);
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-blue-700 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 transition-colors text-left cursor-pointer"
                      >
                        <ArrowLeftRight className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                        <span>Ganti Akun Google Drive</span>
                      </button>
                    )}

                    <button
                      onClick={() => {
                        setShowUserDropdown(false);
                        logout();
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors text-left mt-1 cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Keluar (Logout)</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      <CloudSyncModal
        isOpen={showCloudSyncModal}
        onClose={() => setShowCloudSyncModal(false)}
      />
    </>
  );
};
