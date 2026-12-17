/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { InventoryProvider, useInventory } from './context/InventoryContext';
import { LoginView } from './components/auth/LoginView';
import { Navbar } from './components/layout/Navbar';
import { Sidebar } from './components/layout/Sidebar';
import { DashboardView } from './components/dashboard/DashboardView';
import { MasterItemsView } from './components/master/MasterItemsView';
import { MasterCategoriesView } from './components/master/MasterCategoriesView';
import { MasterUnitsView } from './components/master/MasterUnitsView';
import { MasterLocationsView } from './components/master/MasterLocationsView';
import { MasterSuppliersView } from './components/master/MasterSuppliersView';
import { MasterDepartmentsView } from './components/master/MasterDepartmentsView';
import { StockInView } from './components/transactions/StockInView';
import { StockOutView } from './components/transactions/StockOutView';
import { StockAdjustmentView } from './components/transactions/StockAdjustmentView';
import { RealtimeStockView } from './components/stock/RealtimeStockView';
import { StockCardView } from './components/stock/StockCardView';
import { StockOpnameView } from './components/stock/StockOpnameView';
import { ExpiredMonitoringView } from './components/stock/ExpiredMonitoringView';
import { ReportsView } from './components/reports/ReportsView';
import { UserManagementView } from './components/users/UserManagementView';
import { AuditTrailView } from './components/audit/AuditTrailView';
import { OrderRequestLetterView } from './components/orders/OrderRequestLetterView';
import { PurchaseOrderView } from './components/orders/PurchaseOrderView';
import { SarprasDashboard } from './components/sarpras/SarprasDashboard';
import { SarprasAssetsView } from './components/sarpras/SarprasAssetsView';
import { SarprasRoomsView } from './components/sarpras/SarprasRoomsView';
import { SarprasLoansView } from './components/sarpras/SarprasLoansView';
import { SarprasMaintenanceView } from './components/sarpras/SarprasMaintenanceView';
import { SarprasReportsView } from './components/sarpras/SarprasReportsView';
import { SarprasSettingsView } from './components/sarpras/SarprasSettingsView';

const SARPRAS_SECTION_TO_TAB: Record<string, string> = {
  dashboard: 'sarpras-dashboard',
  assets: 'sarpras-assets',
  rooms: 'sarpras-rooms',
  loans: 'sarpras-loans',
  maintenance: 'sarpras-maintenance',
  reports: 'sarpras-reports',
  settings: 'sarpras-settings',
};

const InventoryAppContent: React.FC = () => {
  const {
    currentUser,
    sarpras,
    addSarprasAsset,
    updateSarprasAsset,
    deleteSarprasAsset,
    importSarprasAssets,
    addSarprasRoom,
    updateSarprasRoom,
    deleteSarprasRoom,
    createSarprasLoan,
    returnSarprasLoan,
    deleteSarprasLoan,
    addSarprasMaintenance,
    updateSarprasMaintenance,
    deleteSarprasMaintenance,
    updateSarprasSettings,
    resetSarprasData,
  } = useInventory();

  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [selectedStockCardItemId, setSelectedStockCardItemId] = useState<string | undefined>(
    undefined
  );
  const [globalQuery, setGlobalQuery] = useState('');
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return (
        localStorage.getItem('sim_os_theme') === 'dark' ||
        localStorage.getItem('sarpras_os_theme') === 'dark'
      );
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('sim_os_theme', isDark ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [isDark]);

  if (!currentUser) {
    return <LoginView />;
  }

  const todayStr = new Date().toISOString().slice(0, 10);

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return <DashboardView onNavigate={(tabId) => setActiveTab(tabId)} />;
      case 'master-barang':
        return <MasterItemsView />;
      case 'master-kategori':
        return <MasterCategoriesView />;
      case 'master-satuan':
        return <MasterUnitsView />;
      case 'master-lokasi':
        return <MasterLocationsView />;
      case 'master-supplier':
        return <MasterSuppliersView />;
      case 'master-departemen':
        return <MasterDepartmentsView />;
      case 'sarpras-dashboard':
      case 'master-sarpras':
        return (
          <SarprasDashboard
            sarpras={sarpras}
            isDark={isDark}
            onNavigate={(sec) => setActiveTab(SARPRAS_SECTION_TO_TAB[sec] || 'sarpras-dashboard')}
            onCompleteMaintenance={(id) =>
              updateSarprasMaintenance(id, {
                status: 'Selesai',
                tanggalSelesai: todayStr,
              })
            }
          />
        );
      case 'sarpras-assets':
        return (
          <SarprasAssetsView
            assets={sarpras.assets}
            rooms={sarpras.rooms}
            settings={sarpras.settings}
            globalQuery={globalQuery}
            onAddAsset={addSarprasAsset}
            onUpdateAsset={updateSarprasAsset}
            onDeleteAsset={deleteSarprasAsset}
            onImportAssets={importSarprasAssets}
          />
        );
      case 'sarpras-rooms':
        return (
          <SarprasRoomsView
            rooms={sarpras.rooms}
            assets={sarpras.assets}
            globalQuery={globalQuery}
            onAddRoom={addSarprasRoom}
            onUpdateRoom={updateSarprasRoom}
            onDeleteRoom={deleteSarprasRoom}
          />
        );
      case 'sarpras-loans':
        return (
          <SarprasLoansView
            loans={sarpras.loans}
            assets={sarpras.assets}
            globalQuery={globalQuery}
            onCreateLoan={createSarprasLoan}
            onReturnLoan={returnSarprasLoan}
            onDeleteLoan={deleteSarprasLoan}
          />
        );
      case 'sarpras-maintenance':
        return (
          <SarprasMaintenanceView
            maintenances={sarpras.maintenances}
            assets={sarpras.assets}
            globalQuery={globalQuery}
            onAddMaintenance={addSarprasMaintenance}
            onUpdateMaintenance={updateSarprasMaintenance}
            onDeleteMaintenance={deleteSarprasMaintenance}
          />
        );
      case 'sarpras-reports':
        return (
          <SarprasReportsView
            sarpras={sarpras}
            onGoToSettings={() => setActiveTab('sarpras-settings')}
          />
        );
      case 'sarpras-settings':
        return (
          <SarprasSettingsView
            settings={sarpras.settings}
            onUpdateSettings={updateSarprasSettings}
            onResetSarprasData={resetSarprasData}
          />
        );
      case 'barang-masuk':
        return <StockInView />;
      case 'barang-keluar':
        return <StockOutView />;
      case 'penyesuaian-stok':
        return <StockAdjustmentView />;
      case 'surat-pengajuan':
        return <OrderRequestLetterView />;
      case 'surat-pesanan':
        return <PurchaseOrderView />;
      case 'stok':
        return (
          <RealtimeStockView
            onOpenStockCard={(itemId) => {
              setSelectedStockCardItemId(itemId);
              setActiveTab('kartu-stok');
            }}
          />
        );
      case 'kartu-stok':
        return <StockCardView initialItemId={selectedStockCardItemId} />;
      case 'stock-opname':
        return <StockOpnameView />;
      case 'monitoring-expired':
        return <ExpiredMonitoringView />;
      case 'laporan':
        return <ReportsView />;
      case 'users':
        return <UserManagementView />;
      case 'audit':
        return <AuditTrailView />;
      default:
        return <DashboardView onNavigate={(tabId) => setActiveTab(tabId)} />;
    }
  };

  return (
    <div
      style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
      className="min-h-screen bg-slate-100 dark:bg-slate-950 flex flex-col text-slate-800 dark:text-slate-100 antialiased transition-colors"
    >
      <Navbar
        onNavigate={(tabId) => setActiveTab(tabId)}
        globalQuery={globalQuery}
        onChangeGlobalQuery={setGlobalQuery}
        isDark={isDark}
        onToggleDark={() => setIsDark((prev) => !prev)}
        onToggleMobileSidebar={() => setIsMobileSidebarOpen((prev) => !prev)}
      />
      <div className="flex-1 flex overflow-hidden">
        <Sidebar
          activeTab={activeTab}
          onSelectTab={(tabId) => setActiveTab(tabId)}
          isMobileOpen={isMobileSidebarOpen}
          onCloseMobile={() => setIsMobileSidebarOpen(false)}
        />
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <div className="max-w-7xl mx-auto">{renderContent()}</div>
        </main>
      </div>
    </div>
  );
};

export default function App() {
  return (
    <InventoryProvider>
      <InventoryAppContent />
    </InventoryProvider>
  );
}
