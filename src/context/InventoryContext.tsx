import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import {
  User,
  UserRole,
  Item,
  Category,
  UnitMeasure,
  StorageLocation,
  Supplier,
  Department,
  StockInTransaction,
  StockOutTransaction,
  StockAdjustment,
  StockOpname,
  AuditLog,
  StockCardEntry,
  OrderRequestLetter,
  PurchaseOrderLetter,
} from '../types/inventory';
import {
  SarprasActivity,
  SarprasAsset,
  SarprasAssetCondition,
  SarprasLoan,
  SarprasMaintenance,
  SarprasRoom,
  SarprasSettings,
  SarprasWorkspaceState,
} from '../types/sarpras';
import {
  INITIAL_USERS,
  INITIAL_CATEGORIES,
  INITIAL_UNITS,
  INITIAL_LOCATIONS,
  INITIAL_SUPPLIERS,
  INITIAL_DEPARTMENTS,
  INITIAL_ITEMS,
  INITIAL_STOCK_IN,
  INITIAL_STOCK_OUT,
  INITIAL_ADJUSTMENTS,
  INITIAL_STOCK_OPNAMES,
  INITIAL_AUDIT_LOGS,
  INITIAL_ORDER_REQUESTS,
  INITIAL_PURCHASE_ORDERS,
} from '../data/initialData';
import {
  INITIAL_SARPRAS_STATE,
  normalizeSarprasWorkspaceState,
} from '../data/sarprasInitialData';
import { onAuthStateChanged } from 'firebase/auth';
import {
  auth,
  googleSignIn,
  switchGoogleAccount,
  logoutFromGoogle,
  findCloudSyncFile,
  downloadCloudSyncFile,
  saveCloudSyncFile,
  getAccessToken,
  hasValidAccessToken,
  initAuth,
  getDeviceName,
  isAuthPopupCancelledError,
  formatGoogleAuthErrorMessage,
  InventorySyncPayload,
} from '../services/googleDriveService';

interface InventoryContextType {
  currentUser: User | null;
  setCurrentUser: (user: User | null) => void;
  login: (username: string, password?: string) => { success: boolean; message?: string };
  logout: () => void;
  registerInitialAdmin: (data: {
    name: string;
    username: string;
    password: string;
    email?: string;
    phone?: string;
    department?: string;
  }) => { success: boolean; message?: string };
  registerUser: (data: {
    name: string;
    username: string;
    password: string;
    role: UserRole;
    email?: string;
    phone?: string;
    department?: string;
  }) => { success: boolean; message?: string };
  users: User[];
  items: Item[];
  categories: Category[];
  units: UnitMeasure[];
  locations: StorageLocation[];
  suppliers: Supplier[];
  departments: Department[];
  stockIns: StockInTransaction[];
  stockOuts: StockOutTransaction[];
  adjustments: StockAdjustment[];
  stockOpnames: StockOpname[];
  auditLogs: AuditLog[];
  orderRequests: OrderRequestLetter[];
  addOrderRequest: (data: Omit<OrderRequestLetter, 'id' | 'createdAt' | 'updatedAt'>) => { success: boolean; id: string; message?: string };
  updateOrderRequest: (id: string, data: Partial<OrderRequestLetter>) => { success: boolean; message?: string };
  deleteOrderRequest: (id: string) => { success: boolean; message?: string };
  purchaseOrders: PurchaseOrderLetter[];
  addPurchaseOrder: (data: Omit<PurchaseOrderLetter, 'id' | 'createdAt' | 'updatedAt'>) => { success: boolean; id: string; message?: string };
  updatePurchaseOrder: (id: string, data: Partial<PurchaseOrderLetter>) => { success: boolean; message?: string };
  deletePurchaseOrder: (id: string) => { success: boolean; message?: string };

  // Google Drive Cloud Sync & Multi-Device
  isGoogleConnected: boolean;
  googleUser: { email: string; displayName: string; photoURL?: string } | null;
  cloudSyncStatus: 'synced' | 'syncing' | 'error' | 'idle';
  lastCloudSyncTime: string | null;
  lastSyncedDevice: string | null;
  autoSyncEnabled: boolean;
  hasDriveSessionToken: boolean;
  driveFileId: string | null;
  setAutoSyncEnabled: (enabled: boolean) => void;
  loginWithGoogleDrive: () => Promise<{ success: boolean; message: string; isNewDriveData?: boolean; cancelled?: boolean }>;
  switchGoogleDriveAccount: () => Promise<{ success: boolean; message: string; isNewDriveData?: boolean; cancelled?: boolean }>;
  syncToGoogleDrive: (forceOverwrite?: boolean) => Promise<{ success: boolean; message: string; cancelled?: boolean }>;
  syncFromGoogleDrive: (forceOverwrite?: boolean) => Promise<{ success: boolean; message: string; cancelled?: boolean }>;
  disconnectGoogleDrive: () => Promise<void>;
  // Master Actions
  addItem: (item: Omit<Item, 'id' | 'createdAt' | 'updatedAt'>) => { success: boolean; message?: string };
  updateItem: (id: string, item: Partial<Item>) => { success: boolean; message?: string };
  deleteItem: (id: string) => { success: boolean; message?: string };

  addCategory: (cat: Omit<Category, 'id'>) => void;
  updateCategory: (id: string, cat: Partial<Category>) => void;
  deleteCategory: (id: string) => { success: boolean; message?: string };

  addUnit: (unit: Omit<UnitMeasure, 'id'>) => void;
  updateUnit: (id: string, unit: Partial<UnitMeasure>) => void;
  deleteUnit: (id: string) => { success: boolean; message?: string };

  addLocation: (loc: Omit<StorageLocation, 'id'>) => void;
  updateLocation: (id: string, loc: Partial<StorageLocation>) => void;
  deleteLocation: (id: string) => { success: boolean; message?: string };

  addSupplier: (sup: Omit<Supplier, 'id'>) => void;
  updateSupplier: (id: string, sup: Partial<Supplier>) => void;
  deleteSupplier: (id: string) => { success: boolean; message?: string };

  addDepartment: (dep: Omit<Department, 'id'>) => void;
  updateDepartment: (id: string, dep: Partial<Department>) => void;
  deleteDepartment: (id: string) => { success: boolean; message?: string };

  addUser: (user: Omit<User, 'id' | 'createdAt'>) => void;
  updateUser: (id: string, user: Partial<User>) => void;
  deleteUser: (id: string) => { success: boolean; message?: string };

  // Transaction Actions
  addStockIn: (data: {
    date: string;
    supplierId: string;
    documentNumber: string;
    deliveryNote: string;
    description: string;
    details: Array<{
      itemId: string;
      quantity: number;
      price: number;
      batchNumber: string;
      productionDate?: string;
      expiryDate?: string;
      locationId: string;
      condition: 'Baik' | 'Rusak' | 'Segel Terbuka';
      notes?: string;
    }>;
  }) => { success: boolean; message?: string; transactionNumber?: string };

  addStockOut: (data: {
    date: string;
    departmentId: string;
    departmentName: string;
    requesterName: string;
    requestNumber: string;
    description: string;
    details: Array<{
      itemId: string;
      quantity: number;
      batchNumber?: string;
      locationId: string;
      notes?: string;
    }>;
  }) => { success: boolean; message?: string; transactionNumber?: string };

  addAdjustment: (data: {
    date: string;
    itemId: string;
    quantityAfter: number;
    reason: StockAdjustment['reason'];
    description: string;
  }) => { success: boolean; message?: string };

  addStockOpname: (data: {
    date: string;
    locationId: string;
    description: string;
    details: Array<{
      itemId: string;
      systemQuantity: number;
      physicalQuantity: number;
      reason: string;
      notes?: string;
    }>;
    applyAdjustmentNow?: boolean;
  }) => { success: boolean; message?: string };

  approveStockOpname: (id: string) => { success: boolean; message?: string };

  // Stock Card
  getItemStockCard: (itemId: string, startDate?: string, endDate?: string) => StockCardEntry[];

  // System
  logAudit: (activity: string, module: string, oldData?: string, newData?: string) => void;
  resetToDefaultData: () => void;
  exportDatabaseJSON: () => void;
  importDatabaseJSON: (jsonString: string) => { success: boolean; message?: string };

  // Sarpras OS (Sarana & Prasarana Terpusat)
  sarpras: SarprasWorkspaceState;
  addSarprasAsset: (
    data: Omit<SarprasAsset, 'id' | 'jumlahDipinjam' | 'createdAt' | 'updatedAt'>
  ) => { success: boolean; message?: string; asset?: SarprasAsset };
  updateSarprasAsset: (
    id: string,
    data: Partial<SarprasAsset>
  ) => { success: boolean; message?: string };
  deleteSarprasAsset: (id: string) => { success: boolean; message?: string };
  importSarprasAssets: (
    rows: Array<Omit<SarprasAsset, 'id' | 'jumlahDipinjam' | 'createdAt' | 'updatedAt'>>
  ) => { success: boolean; importedCount: number; message: string };
  addSarprasRoom: (
    data: Omit<SarprasRoom, 'id' | 'createdAt' | 'updatedAt'>
  ) => { success: boolean; message?: string; room?: SarprasRoom };
  updateSarprasRoom: (
    id: string,
    data: Partial<SarprasRoom>
  ) => { success: boolean; message?: string };
  deleteSarprasRoom: (id: string) => { success: boolean; message?: string };
  createSarprasLoan: (data: {
    namaPeminjam: string;
    unitPeminjam: string;
    kontakPeminjam?: string;
    assetId: string;
    jumlah: number;
    tanggalPinjam: string;
    rencanaKembali: string;
    keperluan: string;
    catatan?: string;
  }) => { success: boolean; message?: string; loan?: SarprasLoan };
  returnSarprasLoan: (
    loanId: string,
    payload: {
      tanggalDikembalikan: string;
      kondisiKembali: SarprasAssetCondition;
      catatan?: string;
    }
  ) => { success: boolean; message?: string };
  deleteSarprasLoan: (loanId: string) => { success: boolean; message?: string };
  addSarprasMaintenance: (
    data: Omit<SarprasMaintenance, 'id' | 'kodePerawatan' | 'createdAt' | 'updatedAt'>
  ) => { success: boolean; message?: string; maintenance?: SarprasMaintenance };
  updateSarprasMaintenance: (
    id: string,
    data: Partial<SarprasMaintenance>
  ) => { success: boolean; message?: string };
  deleteSarprasMaintenance: (id: string) => { success: boolean; message?: string };
  updateSarprasSettings: (settings: Partial<SarprasSettings>) => void;
  resetSarprasData: () => void;
}

const STORAGE_KEY_PREFIX = 'sim_inv_v4_';

function safeParseStorage<T>(key: string, fallback: T): T {
  try {
    const saved = localStorage.getItem(STORAGE_KEY_PREFIX + key);
    if (!saved) return fallback;
    return JSON.parse(saved) as T;
  } catch {
    return fallback;
  }
}

const InventoryContext = createContext<InventoryContextType | undefined>(undefined);

export const InventoryProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [users, setUsers] = useState<User[]>(() => safeParseStorage('users', INITIAL_USERS));

  const [currentUser, setCurrentUser] = useState<User | null>(() =>
    safeParseStorage<User | null>('current_user', null)
  );

  const [categories, setCategories] = useState<Category[]>(() =>
    safeParseStorage('categories', INITIAL_CATEGORIES)
  );

  const [units, setUnits] = useState<UnitMeasure[]>(() =>
    safeParseStorage('units', INITIAL_UNITS)
  );

  const [locations, setLocations] = useState<StorageLocation[]>(() =>
    safeParseStorage('locations', INITIAL_LOCATIONS)
  );

  const [suppliers, setSuppliers] = useState<Supplier[]>(() =>
    safeParseStorage('suppliers', INITIAL_SUPPLIERS)
  );

  const [departments, setDepartments] = useState<Department[]>(() =>
    safeParseStorage('departments', INITIAL_DEPARTMENTS)
  );

  const [items, setItems] = useState<Item[]>(() => safeParseStorage('items', INITIAL_ITEMS));

  const [stockIns, setStockIns] = useState<StockInTransaction[]>(() =>
    safeParseStorage('stock_in', INITIAL_STOCK_IN)
  );

  const [stockOuts, setStockOuts] = useState<StockOutTransaction[]>(() =>
    safeParseStorage('stock_out', INITIAL_STOCK_OUT)
  );

  const [adjustments, setAdjustments] = useState<StockAdjustment[]>(() =>
    safeParseStorage('adjustments', INITIAL_ADJUSTMENTS)
  );

  const [stockOpnames, setStockOpnames] = useState<StockOpname[]>(() =>
    safeParseStorage('stock_opnames', INITIAL_STOCK_OPNAMES)
  );

  const [auditLogs, setAuditLogs] = useState<AuditLog[]>(() =>
    safeParseStorage('audit_logs', INITIAL_AUDIT_LOGS)
  );

  const [orderRequests, setOrderRequests] = useState<OrderRequestLetter[]>(() =>
    safeParseStorage('order_requests', INITIAL_ORDER_REQUESTS)
  );

  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrderLetter[]>(() =>
    safeParseStorage('purchase_orders', INITIAL_PURCHASE_ORDERS)
  );

  const [sarpras, setSarpras] = useState<SarprasWorkspaceState>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_PREFIX + 'sarpras_state');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') {
          const normalized = normalizeSarprasWorkspaceState(parsed, INITIAL_SARPRAS_STATE);
          const room6MigratedKey = STORAGE_KEY_PREFIX + 'sarpras_migrated_room_6';
          if (localStorage.getItem(room6MigratedKey) !== 'true') {
            localStorage.setItem(room6MigratedKey, 'true');
            const sampleRoom = INITIAL_SARPRAS_STATE.rooms.find((r) => r.id === 'room-6');
            const alreadyHasSampleRoom = normalized.rooms.some(
              (r) =>
                r.id === 'room-6' ||
                r.namaRuangan.toLowerCase().includes('pendaftaran dan penerimaan sampel')
            );
            if (sampleRoom && !alreadyHasSampleRoom) {
              return {
                ...normalized,
                rooms: [...normalized.rooms, sampleRoom],
              };
            }
          }
          return normalized;
        }
      }
    } catch {
      // Fallback to initial Sarpras state
    }
    localStorage.setItem(STORAGE_KEY_PREFIX + 'sarpras_migrated_room_6', 'true');
    return INITIAL_SARPRAS_STATE;
  });

  // Google Drive Cloud Sync State
  const [isGoogleConnected, setIsGoogleConnected] = useState<boolean>(() => {
    return localStorage.getItem(STORAGE_KEY_PREFIX + 'gdrive_connected') === 'true';
  });
  const [googleUser, setGoogleUser] = useState<{ email: string; displayName: string; photoURL?: string } | null>(() =>
    safeParseStorage<{ email: string; displayName: string; photoURL?: string } | null>('gdrive_user', null)
  );
  const [cloudSyncStatus, setCloudSyncStatus] = useState<'synced' | 'syncing' | 'error' | 'idle'>('idle');
  const [lastCloudSyncTime, setLastCloudSyncTime] = useState<string | null>(() => {
    return localStorage.getItem(STORAGE_KEY_PREFIX + 'gdrive_last_sync') || null;
  });
  const [lastSyncedDevice, setLastSyncedDevice] = useState<string | null>(() => {
    return localStorage.getItem(STORAGE_KEY_PREFIX + 'gdrive_last_device') || null;
  });
  const [autoSyncEnabled, setAutoSyncEnabledState] = useState<boolean>(() => {
    const saved = localStorage.getItem(STORAGE_KEY_PREFIX + 'gdrive_auto_sync');
    return saved !== null ? saved === 'true' : true;
  });
  const [hasDriveSessionToken, setHasDriveSessionToken] = useState<boolean>(() =>
    hasValidAccessToken()
  );
  const [driveFileId, setDriveFileId] = useState<string | null>(() => {
    return localStorage.getItem(STORAGE_KEY_PREFIX + 'gdrive_file_id') || null;
  });

  const setAutoSyncEnabled = (enabled: boolean) => {
    setAutoSyncEnabledState(enabled);
    localStorage.setItem(STORAGE_KEY_PREFIX + 'gdrive_auto_sync', String(enabled));
  };

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_PREFIX + 'gdrive_connected', String(isGoogleConnected));
  }, [isGoogleConnected]);
  useEffect(() => {
    if (googleUser) {
      localStorage.setItem(STORAGE_KEY_PREFIX + 'gdrive_user', JSON.stringify(googleUser));
    } else {
      localStorage.removeItem(STORAGE_KEY_PREFIX + 'gdrive_user');
    }
  }, [googleUser]);
  useEffect(() => {
    if (lastCloudSyncTime) {
      localStorage.setItem(STORAGE_KEY_PREFIX + 'gdrive_last_sync', lastCloudSyncTime);
    }
  }, [lastCloudSyncTime]);
  useEffect(() => {
    if (lastSyncedDevice) {
      localStorage.setItem(STORAGE_KEY_PREFIX + 'gdrive_last_device', lastSyncedDevice);
    }
  }, [lastSyncedDevice]);
  useEffect(() => {
    if (driveFileId) {
      localStorage.setItem(STORAGE_KEY_PREFIX + 'gdrive_file_id', driveFileId);
    } else {
      localStorage.removeItem(STORAGE_KEY_PREFIX + 'gdrive_file_id');
    }
  }, [driveFileId]);

  // In-memory Firebase ID token for authenticated Cloud SQL API requests (never persisted in localStorage)
  const firebaseIdTokenRef = useRef<string | null>(null);
  const isSqlSyncingFromServerRef = useRef(false);
  const sqlAutoSaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Auth listener for Google Session + silent Cloud SQL state hydration
  useEffect(() => {
    const unsubscribe = initAuth(
      (fbUser) => {
        setIsGoogleConnected(true);
        setHasDriveSessionToken(true);
        setGoogleUser({
          email: fbUser.email || '',
          displayName: fbUser.displayName || fbUser.email || '',
          photoURL: fbUser.photoURL || undefined,
        });
      },
      () => {
        setHasDriveSessionToken(hasValidAccessToken());
      }
    );

    const unsubscribeFirebase = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        firebaseIdTokenRef.current = null;
        return;
      }
      try {
        const idToken = await fbUser.getIdToken();
        firebaseIdTokenRef.current = idToken;

        const res = await fetch('/api/inventory/state', {
          headers: {
            Authorization: `Bearer ${idToken}`,
          },
        });
        if (!res.ok) return;
        const json = await res.json();
        const snap = json?.snapshot;
        if (snap && typeof snap === 'object') {
          isSqlSyncingFromServerRef.current = true;
          if (Array.isArray(snap.users) && snap.users.length > 0) setUsers(snap.users);
          if (Array.isArray(snap.categories)) setCategories(snap.categories);
          if (Array.isArray(snap.units)) setUnits(snap.units);
          if (Array.isArray(snap.locations)) setLocations(snap.locations);
          if (Array.isArray(snap.suppliers)) setSuppliers(snap.suppliers);
          if (Array.isArray(snap.departments)) setDepartments(snap.departments);
          if (Array.isArray(snap.items)) setItems(snap.items);
          if (Array.isArray(snap.stockIns)) setStockIns(snap.stockIns);
          if (Array.isArray(snap.stockOuts)) setStockOuts(snap.stockOuts);
          if (Array.isArray(snap.adjustments)) setAdjustments(snap.adjustments);
          if (Array.isArray(snap.stockOpnames)) setStockOpnames(snap.stockOpnames);
          if (Array.isArray(snap.auditLogs)) setAuditLogs(snap.auditLogs);
          if (Array.isArray(snap.orderRequests)) setOrderRequests(snap.orderRequests);
          if (Array.isArray(snap.purchaseOrders)) setPurchaseOrders(snap.purchaseOrders);
          if (snap.sarpras && typeof snap.sarpras === 'object') {
            setSarpras((prev) => normalizeSarprasWorkspaceState(snap.sarpras, prev));
          }
          setTimeout(() => {
            isSqlSyncingFromServerRef.current = false;
          }, 500);
        }
      } catch {
        // Silent background sync fallback to local state
      }
    });

    return () => {
      if (unsubscribe) unsubscribe();
      unsubscribeFirebase();
    };
  }, []);

  // Sync to local storage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_PREFIX + 'users', JSON.stringify(users));
  }, [users]);
  useEffect(() => {
    if (currentUser) {
      localStorage.setItem(STORAGE_KEY_PREFIX + 'current_user', JSON.stringify(currentUser));
    } else {
      localStorage.removeItem(STORAGE_KEY_PREFIX + 'current_user');
    }
  }, [currentUser]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_PREFIX + 'categories', JSON.stringify(categories));
  }, [categories]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_PREFIX + 'units', JSON.stringify(units));
  }, [units]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_PREFIX + 'locations', JSON.stringify(locations));
  }, [locations]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_PREFIX + 'suppliers', JSON.stringify(suppliers));
  }, [suppliers]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_PREFIX + 'departments', JSON.stringify(departments));
  }, [departments]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_PREFIX + 'items', JSON.stringify(items));
  }, [items]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_PREFIX + 'stock_in', JSON.stringify(stockIns));
  }, [stockIns]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_PREFIX + 'stock_out', JSON.stringify(stockOuts));
  }, [stockOuts]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_PREFIX + 'adjustments', JSON.stringify(adjustments));
  }, [adjustments]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_PREFIX + 'stock_opnames', JSON.stringify(stockOpnames));
  }, [stockOpnames]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_PREFIX + 'audit_logs', JSON.stringify(auditLogs));
  }, [auditLogs]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_PREFIX + 'order_requests', JSON.stringify(orderRequests));
  }, [orderRequests]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_PREFIX + 'purchase_orders', JSON.stringify(purchaseOrders));
  }, [purchaseOrders]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_PREFIX + 'sarpras_state', JSON.stringify(sarpras));
  }, [sarpras]);

  const logAudit = (activity: string, module: string, oldData?: string, newData?: string) => {
    const newLog: AuditLog = {
      id: 'log-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6),
      userId: currentUser?.id || 'usr-system',
      userName: currentUser?.name || 'Sistem',
      role: currentUser?.role || 'admin',
      activity,
      module,
      oldData,
      newData,
      ipAddress: '192.168.1.' + Math.floor(Math.random() * 80 + 10),
      createdAt: new Date().toISOString(),
    };
    setAuditLogs((prev) => [newLog, ...prev]);
  };

  // Master Items
  const addItem = (newItemData: Omit<Item, 'id' | 'createdAt' | 'updatedAt'>) => {
    // Validate uniqueness of item code
    if (items.some((i) => i.code.trim().toUpperCase() === newItemData.code.trim().toUpperCase())) {
      return { success: false, message: `Kode barang "${newItemData.code}" sudah terdaftar!` };
    }

    const now = new Date().toISOString();
    const newItem: Item = {
      ...newItemData,
      id: 'itm-' + Date.now(),
      status: newItemData.currentStock <= 0 ? 'Habis' : newItemData.status || 'Aktif',
      createdAt: now,
      updatedAt: now,
    };

    setItems((prev) => [newItem, ...prev]);
    logAudit(
      `Menambahkan master barang baru: ${newItem.code} - ${newItem.name}`,
      'Master Barang',
      undefined,
      `Stok: ${newItem.currentStock}, Min: ${newItem.minimumStock}, Harga: ${newItem.price}`
    );
    return { success: true };
  };

  const updateItem = (id: string, updatedFields: Partial<Item>) => {
    const existing = items.find((i) => i.id === id);
    if (!existing) return { success: false, message: 'Barang tidak ditemukan' };

    if (
      updatedFields.code &&
      updatedFields.code.trim().toUpperCase() !== existing.code.trim().toUpperCase() &&
      items.some((i) => i.id !== id && i.code.trim().toUpperCase() === updatedFields.code!.trim().toUpperCase())
    ) {
      return { success: false, message: `Kode barang "${updatedFields.code}" sudah digunakan barang lain!` };
    }

    const updatedItem: Item = {
      ...existing,
      ...updatedFields,
      updatedAt: new Date().toISOString(),
    };

    // Recalculate status if current stock changed
    if (typeof updatedItem.currentStock === 'number') {
      if (updatedItem.currentStock <= 0) {
        updatedItem.status = 'Habis';
      } else if (updatedItem.status === 'Habis' && updatedItem.currentStock > 0) {
        updatedItem.status = 'Aktif';
      }
    }

    setItems((prev) => prev.map((item) => (item.id === id ? updatedItem : item)));
    logAudit(
      `Mengubah data master barang: ${existing.code}`,
      'Master Barang',
      `Nama: ${existing.name}, Stok: ${existing.currentStock}`,
      `Nama: ${updatedItem.name}, Stok: ${updatedItem.currentStock}`
    );
    return { success: true };
  };

  const deleteItem = (id: string) => {
    const item = items.find((i) => i.id === id);
    if (!item) return { success: false, message: 'Barang tidak ditemukan' };

    // Check if referenced in transactions
    const inStockIn = stockIns.some((tr) => tr.details.some((d) => d.itemId === id));
    const inStockOut = stockOuts.some((tr) => tr.details.some((d) => d.itemId === id));
    if (inStockIn || inStockOut) {
      return {
        success: false,
        message: 'Barang ini tidak dapat dihapus karena sudah memiliki riwayat transaksi masuk/keluar. Anda dapat mengubah statusnya menjadi Tidak Aktif.',
      };
    }

    setItems((prev) => prev.filter((i) => i.id !== id));
    logAudit(`Menghapus master barang: ${item.code} (${item.name})`, 'Master Barang', `ID: ${item.id}`, undefined);
    return { success: true };
  };

  // Categories
  const addCategory = (catData: Omit<Category, 'id'>) => {
    const newCat: Category = { ...catData, id: 'cat-' + Date.now() };
    setCategories((prev) => [...prev, newCat]);
    logAudit(`Menambahkan kategori: ${newCat.name}`, 'Kategori', undefined, `Kode: ${newCat.code}`);
  };

  const updateCategory = (id: string, catData: Partial<Category>) => {
    setCategories((prev) => prev.map((c) => (c.id === id ? { ...c, ...catData } : c)));
    logAudit(`Mengubah kategori ID: ${id}`, 'Kategori');
  };

  const deleteCategory = (id: string) => {
    if (items.some((i) => i.categoryId === id)) {
      return { success: false, message: 'Kategori sedang digunakan oleh data barang dan tidak dapat dihapus.' };
    }
    const cat = categories.find((c) => c.id === id);
    setCategories((prev) => prev.filter((c) => c.id !== id));
    logAudit(`Menghapus kategori: ${cat?.name || id}`, 'Kategori');
    return { success: true };
  };

  // Units
  const addUnit = (unitData: Omit<UnitMeasure, 'id'>) => {
    const newUnit: UnitMeasure = { ...unitData, id: 'unt-' + Date.now() };
    setUnits((prev) => [...prev, newUnit]);
    logAudit(`Menambahkan satuan: ${newUnit.name} (${newUnit.symbol})`, 'Satuan');
  };

  const updateUnit = (id: string, unitData: Partial<UnitMeasure>) => {
    setUnits((prev) => prev.map((u) => (u.id === id ? { ...u, ...unitData } : u)));
    logAudit(`Mengubah satuan ID: ${id}`, 'Satuan');
  };

  const deleteUnit = (id: string) => {
    if (items.some((i) => i.unitId === id)) {
      return { success: false, message: 'Satuan sedang digunakan oleh barang dan tidak dapat dihapus.' };
    }
    const u = units.find((x) => x.id === id);
    setUnits((prev) => prev.filter((x) => x.id !== id));
    logAudit(`Menghapus satuan: ${u?.name || id}`, 'Satuan');
    return { success: true };
  };

  // Locations
  const addLocation = (locData: Omit<StorageLocation, 'id'>) => {
    const newLoc: StorageLocation = { ...locData, id: 'loc-' + Date.now() };
    setLocations((prev) => [...prev, newLoc]);
    logAudit(`Menambahkan lokasi: ${newLoc.name}`, 'Lokasi');
  };

  const updateLocation = (id: string, locData: Partial<StorageLocation>) => {
    setLocations((prev) => prev.map((l) => (l.id === id ? { ...l, ...locData } : l)));
    logAudit(`Mengubah lokasi ID: ${id}`, 'Lokasi');
  };

  const deleteLocation = (id: string) => {
    if (items.some((i) => i.locationId === id)) {
      return { success: false, message: 'Lokasi sedang digunakan oleh barang dan tidak dapat dihapus.' };
    }
    const loc = locations.find((l) => l.id === id);
    setLocations((prev) => prev.filter((l) => l.id !== id));
    logAudit(`Menghapus lokasi: ${loc?.name || id}`, 'Lokasi');
    return { success: true };
  };

  // Suppliers
  const addSupplier = (supData: Omit<Supplier, 'id'>) => {
    const newSup: Supplier = { ...supData, id: 'sup-' + Date.now() };
    setSuppliers((prev) => [...prev, newSup]);
    logAudit(`Menambahkan supplier: ${newSup.name}`, 'Supplier');
  };

  const updateSupplier = (id: string, supData: Partial<Supplier>) => {
    setSuppliers((prev) => prev.map((s) => (s.id === id ? { ...s, ...supData } : s)));
    logAudit(`Mengubah supplier ID: ${id}`, 'Supplier');
  };

  const deleteSupplier = (id: string) => {
    if (items.some((i) => i.supplierId === id)) {
      return { success: false, message: 'Supplier terhubung dengan master barang dan tidak dapat dihapus.' };
    }
    const s = suppliers.find((x) => x.id === id);
    setSuppliers((prev) => prev.filter((x) => x.id !== id));
    logAudit(`Menghapus supplier: ${s?.name || id}`, 'Supplier');
    return { success: true };
  };

  // Departments
  const addDepartment = (depData: Omit<Department, 'id'>) => {
    const newDep: Department = { ...depData, id: 'dep-' + Date.now() };
    setDepartments((prev) => [...prev, newDep]);
    logAudit(`Menambahkan unit pemakai: ${newDep.name}`, 'Unit Pemakai');
  };

  const updateDepartment = (id: string, depData: Partial<Department>) => {
    setDepartments((prev) => prev.map((d) => (d.id === id ? { ...d, ...depData } : d)));
    logAudit(`Mengubah unit pemakai ID: ${id}`, 'Unit Pemakai');
  };

  const deleteDepartment = (id: string) => {
    const d = departments.find((x) => x.id === id);
    setDepartments((prev) => prev.filter((x) => x.id !== id));
    logAudit(`Menghapus unit pemakai: ${d?.name || id}`, 'Unit Pemakai');
    return { success: true };
  };

  // Users & Auth
  const login = (usernameInput: string, passwordInput?: string) => {
    const trimmed = usernameInput.trim().toLowerCase();
    const pwd = (passwordInput || '').trim();

    if (!trimmed) {
      return { success: false, message: 'ID / Username wajib diisi!' };
    }

    const found = users.find(
      (u) => u.username.toLowerCase() === trimmed || u.id.toLowerCase() === trimmed
    );

    if (!found) {
      return { success: false, message: 'ID Username tidak ditemukan dalam sistem.' };
    }

    if (found.status === 'inactive') {
      return { success: false, message: 'Akun pengguna ini dinonaktifkan. Hubungi Administrator.' };
    }

    if (found.password && found.password !== pwd) {
      return { success: false, message: 'Password salah. Periksa huruf besar/kecil Anda.' };
    }

    setCurrentUser(found);
    logAudit(`Pengguna "${found.name}" berhasil login`, 'Autentikasi', undefined, `Role: ${found.role}`);
    return { success: true };
  };

  const logout = () => {
    if (currentUser) {
      logAudit(`Pengguna "${currentUser.name}" keluar (logout)`, 'Autentikasi');
    }
    setCurrentUser(null);
  };

  const registerInitialAdmin = (data: {
    name: string;
    username: string;
    password: string;
    email?: string;
    phone?: string;
    department?: string;
  }) => {
    const trimmedUser = data.username.trim().toLowerCase();
    if (!trimmedUser || !data.name.trim() || !data.password) {
      return { success: false, message: 'Nama Lengkap, Username, dan Password wajib diisi!' };
    }

    if (users.some((u) => u.username.toLowerCase() === trimmedUser)) {
      return { success: false, message: 'Username sudah digunakan oleh akun lain.' };
    }

    const newAdmin: User = {
      id: 'usr-' + Date.now(),
      name: data.name.trim(),
      username: trimmedUser,
      password: data.password,
      role: 'admin',
      status: 'active',
      email: data.email?.trim() || `${trimmedUser}@inventaris.id`,
      phone: data.phone?.trim() || '',
      department: data.department?.trim() || 'Gudang & Lab Pusat',
      createdAt: new Date().toISOString(),
    };

    const updatedUsers = [...users, newAdmin];
    setUsers(updatedUsers);
    setCurrentUser(newAdmin);
    logAudit(`Inisialisasi Administrator Utama: ${newAdmin.name} (@${newAdmin.username})`, 'Autentikasi');
    return { success: true };
  };

  const registerUser = (data: {
    name: string;
    username: string;
    password: string;
    role: UserRole;
    email?: string;
    phone?: string;
    department?: string;
  }) => {
    const trimmedUser = data.username.trim().toLowerCase();
    if (!trimmedUser || !data.name.trim() || !data.password) {
      return { success: false, message: 'Nama Lengkap, ID Username, dan Password wajib diisi!' };
    }

    if (users.some((u) => u.username.toLowerCase() === trimmedUser)) {
      return { success: false, message: `Username "${trimmedUser}" sudah terdaftar! Silakan pilih ID Username lain.` };
    }

    const newUser: User = {
      id: 'usr-' + Date.now(),
      name: data.name.trim(),
      username: trimmedUser,
      password: data.password,
      role: data.role || 'petugas',
      status: 'active',
      email: data.email?.trim() || `${trimmedUser}@inventaris.local`,
      phone: data.phone?.trim() || '',
      department: data.department?.trim() || 'Logistik & Gudang',
      createdAt: new Date().toISOString(),
    };

    setUsers((prev) => [...prev, newUser]);
    logAudit(`Pendaftaran akun pengguna baru: ${newUser.name} (@${newUser.username}) [${newUser.role}]`, 'Autentikasi');
    return { success: true };
  };

  const addUser = (userData: Omit<User, 'id' | 'createdAt'>) => {
    const newUser: User = {
      ...userData,
      id: 'usr-' + Date.now(),
      password: userData.password?.trim() || '123456',
      createdAt: new Date().toISOString(),
    };
    setUsers((prev) => [...prev, newUser]);
    logAudit(`Menambahkan pengguna baru: ${newUser.username} (${newUser.role})`, 'User Management');
  };

  const updateUser = (id: string, userData: Partial<User>) => {
    setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, ...userData } : u)));
    if (currentUser && currentUser.id === id) {
      setCurrentUser((prev) => (prev ? { ...prev, ...userData } : null));
    }
    logAudit(`Mengubah pengguna ID: ${id}`, 'User Management');
  };

  const deleteUser = (id: string) => {
    if (currentUser && currentUser.id === id) {
      return { success: false, message: 'Anda tidak dapat menghapus akun yang sedang aktif digunakan.' };
    }
    const u = users.find((x) => x.id === id);
    setUsers((prev) => prev.filter((x) => x.id !== id));
    logAudit(`Menghapus pengguna: ${u?.username || id}`, 'User Management');
    return { success: true };
  };

  // Transaction: Stock In
  const addStockIn = (data: {
    date: string;
    supplierId: string;
    documentNumber: string;
    deliveryNote: string;
    description: string;
    details: Array<{
      itemId: string;
      quantity: number;
      price: number;
      batchNumber: string;
      productionDate?: string;
      expiryDate?: string;
      locationId: string;
      condition: 'Baik' | 'Rusak' | 'Segel Terbuka';
      notes?: string;
    }>;
  }) => {
    if (data.details.length === 0) {
      return { success: false, message: 'Daftar rincian barang masuk tidak boleh kosong.' };
    }

    const prefix = 'BM-' + data.date.replace(/-/g, '').substring(0, 6);
    const countToday = stockIns.filter((s) => s.transactionNumber.startsWith(prefix)).length + 1;
    const transactionNumber = `${prefix}-${String(countToday).padStart(3, '0')}`;

    const newStockIn: StockInTransaction = {
      id: 'tr-in-' + Date.now(),
      transactionNumber,
      date: data.date,
      supplierId: data.supplierId,
      documentNumber: data.documentNumber,
      deliveryNote: data.deliveryNote,
      userId: currentUser?.id || 'usr-system',
      userName: currentUser?.name || 'Sistem',
      description: data.description,
      createdAt: new Date().toISOString(),
      details: data.details.map((d, index) => ({
        ...d,
        id: `det-in-${Date.now()}-${index}`,
      })),
    };

    // Update Items Stock & Lab specifics
    setItems((prevItems) => {
      const updated = [...prevItems];
      data.details.forEach((d) => {
        const itemIdx = updated.findIndex((i) => i.id === d.itemId);
        if (itemIdx >= 0) {
          const item = updated[itemIdx];
          const newQty = item.currentStock + Number(d.quantity);
          updated[itemIdx] = {
            ...item,
            currentStock: newQty,
            status: newQty > 0 && item.status === 'Habis' ? 'Aktif' : item.status,
            price: d.price > 0 ? d.price : item.price,
            batchNumber: d.batchNumber || item.batchNumber,
            expiryDate: d.expiryDate || item.expiryDate,
            productionDate: d.productionDate || item.productionDate,
            locationId: d.locationId || item.locationId,
            updatedAt: new Date().toISOString(),
          };
        }
      });
      return updated;
    });

    setStockIns((prev) => [newStockIn, ...prev]);

    const supplierName = suppliers.find((s) => s.id === data.supplierId)?.name || 'Supplier';
    logAudit(
      `Barang Masuk ${transactionNumber}`,
      'Barang Masuk',
      undefined,
      `Pemasok: ${supplierName}, Jumlah item: ${data.details.length}, No Dokumen: ${data.documentNumber}`
    );

    return { success: true, transactionNumber };
  };

  // Transaction: Stock Out (With strict non-negative stock validation)
  const addStockOut = (data: {
    date: string;
    departmentId: string;
    departmentName: string;
    requesterName: string;
    requestNumber: string;
    description: string;
    details: Array<{
      itemId: string;
      quantity: number;
      batchNumber?: string;
      locationId: string;
      notes?: string;
    }>;
  }) => {
    if (data.details.length === 0) {
      return { success: false, message: 'Rincian barang keluar tidak boleh kosong.' };
    }

    // STRICT VALIDATION (PRD Section 12 & 22.4):
    // Sistem tidak boleh mengizinkan barang keluar apabila jumlah yang diminta lebih besar daripada stok yang tersedia.
    for (const d of data.details) {
      const item = items.find((i) => i.id === d.itemId);
      if (!item) {
        return { success: false, message: 'Barang tidak valid dalam daftar.' };
      }
      if (Number(d.quantity) <= 0) {
        return { success: false, message: `Jumlah pengeluaran untuk ${item.name} harus lebih besar dari 0.` };
      }
      if (d.quantity > item.currentStock) {
        return {
          success: false,
          message: `Stok tidak mencukupi untuk "${item.name}". Stok tersedia: ${item.currentStock}. Permintaan: ${d.quantity}.`,
        };
      }
    }

    const prefix = 'BK-' + data.date.replace(/-/g, '').substring(0, 6);
    const countToday = stockOuts.filter((s) => s.transactionNumber.startsWith(prefix)).length + 1;
    const transactionNumber = `${prefix}-${String(countToday).padStart(3, '0')}`;

    const newStockOut: StockOutTransaction = {
      id: 'tr-out-' + Date.now(),
      transactionNumber,
      date: data.date,
      departmentId: data.departmentId,
      departmentName: data.departmentName,
      requesterName: data.requesterName,
      requestNumber: data.requestNumber,
      userId: currentUser?.id || 'usr-system',
      userName: currentUser?.name || 'Sistem',
      description: data.description,
      createdAt: new Date().toISOString(),
      details: data.details.map((d, index) => ({
        ...d,
        id: `det-out-${Date.now()}-${index}`,
      })),
    };

    // Update Items Stock
    setItems((prevItems) => {
      const updated = [...prevItems];
      data.details.forEach((d) => {
        const itemIdx = updated.findIndex((i) => i.id === d.itemId);
        if (itemIdx >= 0) {
          const item = updated[itemIdx];
          const newQty = Math.max(0, item.currentStock - Number(d.quantity));
          updated[itemIdx] = {
            ...item,
            currentStock: newQty,
            status: newQty === 0 ? 'Habis' : item.status,
            updatedAt: new Date().toISOString(),
          };
        }
      });
      return updated;
    });

    setStockOuts((prev) => [newStockOut, ...prev]);

    logAudit(
      `Barang Keluar ${transactionNumber}`,
      'Barang Keluar',
      undefined,
      `Unit: ${data.departmentName}, Pemohon: ${data.requesterName}, Total item: ${data.details.length}`
    );

    return { success: true, transactionNumber };
  };

  // Stock Adjustment (Admin only)
  const addAdjustment = (data: {
    date: string;
    itemId: string;
    quantityAfter: number;
    reason: StockAdjustment['reason'];
    description: string;
  }) => {
    const item = items.find((i) => i.id === data.itemId);
    if (!item) return { success: false, message: 'Barang tidak ditemukan' };

    if (data.quantityAfter < 0) {
      return { success: false, message: 'Stok hasil penyesuaian tidak boleh bernilai negatif.' };
    }

    const prefix = 'ADJ-' + data.date.replace(/-/g, '').substring(0, 6);
    const countToday = adjustments.filter((a) => a.adjustmentNumber.startsWith(prefix)).length + 1;
    const adjustmentNumber = `${prefix}-${String(countToday).padStart(3, '0')}`;

    const diff = Number(data.quantityAfter) - item.currentStock;

    const newAdj: StockAdjustment = {
      id: 'adj-' + Date.now(),
      adjustmentNumber,
      date: data.date,
      itemId: data.itemId,
      quantityBefore: item.currentStock,
      quantityAfter: Number(data.quantityAfter),
      difference: diff,
      reason: data.reason,
      userId: currentUser?.id || 'usr-system',
      userName: currentUser?.name || 'Sistem',
      description: data.description,
      createdAt: new Date().toISOString(),
    };

    setItems((prev) =>
      prev.map((i) =>
        i.id === data.itemId
          ? {
              ...i,
              currentStock: Number(data.quantityAfter),
              status: Number(data.quantityAfter) <= 0 ? 'Habis' : i.status === 'Habis' ? 'Aktif' : i.status,
              updatedAt: new Date().toISOString(),
            }
          : i
      )
    );

    setAdjustments((prev) => [newAdj, ...prev]);

    logAudit(
      `Penyesuaian Stok ${adjustmentNumber}`,
      'Penyesuaian Stok',
      `Barang: ${item.code}, Stok Lama: ${item.currentStock}`,
      `Stok Baru: ${data.quantityAfter}, Selisih: ${diff}, Alasan: ${data.reason}`
    );

    return { success: true };
  };

  // Stock Opname
  const addStockOpname = (data: {
    date: string;
    locationId: string;
    description: string;
    details: Array<{
      itemId: string;
      systemQuantity: number;
      physicalQuantity: number;
      reason: string;
      notes?: string;
    }>;
    applyAdjustmentNow?: boolean;
  }) => {
    const prefix = 'SO-' + data.date.replace(/-/g, '').substring(0, 6);
    const countToday = stockOpnames.filter((s) => s.opnameNumber.startsWith(prefix)).length + 1;
    const opnameNumber = `${prefix}-${String(countToday).padStart(3, '0')}`;

    const newSO: StockOpname = {
      id: 'so-' + Date.now(),
      opnameNumber,
      date: data.date,
      locationId: data.locationId,
      userId: currentUser?.id || 'usr-system',
      userName: currentUser?.name || 'Sistem',
      description: data.description,
      status: data.applyAdjustmentNow ? 'approved' : 'draft',
      createdAt: new Date().toISOString(),
      details: data.details.map((d, index) => ({
        ...d,
        difference: Number(d.physicalQuantity) - Number(d.systemQuantity),
        id: `sod-${Date.now()}-${index}`,
      })),
    };

    setStockOpnames((prev) => [newSO, ...prev]);

    // If apply adjustment now was requested
    if (data.applyAdjustmentNow) {
      data.details.forEach((d) => {
        const diff = Number(d.physicalQuantity) - Number(d.systemQuantity);
        if (diff !== 0) {
          addAdjustment({
            date: data.date,
            itemId: d.itemId,
            quantityAfter: Number(d.physicalQuantity),
            reason: (d.reason as StockAdjustment['reason']) || 'Kesalahan pencatatan',
            description: `Penyesuaian otomatis dari Stock Opname ${opnameNumber}: ${d.notes || ''}`,
          });
        }
      });
    }

    logAudit(
      `Stock Opname ${opnameNumber} (${data.applyAdjustmentNow ? 'Disetujui' : 'Draft'})`,
      'Stock Opname',
      undefined,
      `Total item diperiksa: ${data.details.length}`
    );

    return { success: true };
  };

  const approveStockOpname = (id: string) => {
    const so = stockOpnames.find((s) => s.id === id);
    if (!so) return { success: false, message: 'Stock opname tidak ditemukan.' };
    if (so.status === 'approved') return { success: false, message: 'Stock opname sudah disetujui sebelumnya.' };

    // Apply adjustments for items with difference
    so.details.forEach((d) => {
      const diff = Number(d.physicalQuantity) - Number(d.systemQuantity);
      if (diff !== 0) {
        addAdjustment({
          date: so.date,
          itemId: d.itemId,
          quantityAfter: Number(d.physicalQuantity),
          reason: (d.reason as StockAdjustment['reason']) || 'Kesalahan pencatatan',
          description: `Penyesuaian dari persetujuan Stock Opname ${so.opnameNumber}: ${d.notes || ''}`,
        });
      }
    });

    setStockOpnames((prev) => prev.map((s) => (s.id === id ? { ...s, status: 'approved' } : s)));
    logAudit(`Menyetujui Stock Opname ${so.opnameNumber}`, 'Stock Opname', 'Status: draft', 'Status: approved');

    return { success: true };
  };

  // Stock Card (Dynamic chronological ledger)
  const getItemStockCard = (itemId: string, startDate?: string, endDate?: string): StockCardEntry[] => {
    const targetItem = items.find((i) => i.id === itemId);
    if (!targetItem) return [];

    const rawMovements: Array<{
      date: string;
      transactionNumber: string;
      type: StockCardEntry['type'];
      inQty: number;
      outQty: number;
      adjustmentQty: number;
      officer: string;
      notes: string;
      batchNumber?: string;
      createdAt: string;
    }> = [];

    // 1. Stock In
    stockIns.forEach((tr) => {
      tr.details.forEach((d) => {
        if (d.itemId === itemId) {
          rawMovements.push({
            date: tr.date,
            transactionNumber: tr.transactionNumber,
            type: 'Barang Masuk',
            inQty: Number(d.quantity),
            outQty: 0,
            adjustmentQty: 0,
            officer: tr.userName,
            notes: `Dari: ${suppliers.find((s) => s.id === tr.supplierId)?.name || 'Supplier'} (SJ: ${tr.deliveryNote})`,
            batchNumber: d.batchNumber,
            createdAt: tr.createdAt,
          });
        }
      });
    });

    // 2. Stock Out
    stockOuts.forEach((tr) => {
      tr.details.forEach((d) => {
        if (d.itemId === itemId) {
          rawMovements.push({
            date: tr.date,
            transactionNumber: tr.transactionNumber,
            type: 'Barang Keluar',
            inQty: 0,
            outQty: Number(d.quantity),
            adjustmentQty: 0,
            officer: tr.userName,
            notes: `Ke: ${tr.departmentName} (Pemohon: ${tr.requesterName})`,
            batchNumber: d.batchNumber,
            createdAt: tr.createdAt,
          });
        }
      });
    });

    // 3. Adjustments
    adjustments.forEach((adj) => {
      if (adj.itemId === itemId) {
        rawMovements.push({
          date: adj.date,
          transactionNumber: adj.adjustmentNumber,
          type: 'Penyesuaian',
          inQty: adj.difference > 0 ? adj.difference : 0,
          outQty: adj.difference < 0 ? Math.abs(adj.difference) : 0,
          adjustmentQty: adj.difference,
          officer: adj.userName,
          notes: `Alasan: ${adj.reason}. ${adj.description}`,
          batchNumber: undefined,
          createdAt: adj.createdAt,
        });
      }
    });

    // Sort chronologically (oldest to newest)
    rawMovements.sort((a, b) => {
      const dateCmp = a.date.localeCompare(b.date);
      if (dateCmp !== 0) return dateCmp;
      return a.createdAt.localeCompare(b.createdAt);
    });

    // Calculate initial baseline balance so current balance matches targetItem.currentStock
    const totalIn = rawMovements.reduce((sum, m) => sum + m.inQty, 0);
    const totalOut = rawMovements.reduce((sum, m) => sum + m.outQty, 0);
    const netFromTransactions = totalIn - totalOut;

    let initialBalance = targetItem.currentStock - netFromTransactions;
    if (initialBalance < 0) initialBalance = 0;

    let runningBalance = initialBalance;

    const fullCardEntries: StockCardEntry[] = [
      {
        id: 'sc-init',
        date: targetItem.createdAt.split('T')[0] || '2026-01-01',
        transactionNumber: 'SALDO-AWAL',
        type: 'Saldo Awal',
        inQty: 0,
        outQty: 0,
        adjustmentQty: 0,
        balance: initialBalance,
        officer: 'System',
        notes: 'Saldo Awal Registrasi Barang',
      },
    ];

    rawMovements.forEach((m, idx) => {
      runningBalance = runningBalance + m.inQty - m.outQty;
      fullCardEntries.push({
        id: `sc-mov-${idx}`,
        date: m.date,
        transactionNumber: m.transactionNumber,
        type: m.type,
        inQty: m.inQty,
        outQty: m.outQty,
        adjustmentQty: m.adjustmentQty,
        balance: runningBalance,
        officer: m.officer,
        notes: m.notes,
        batchNumber: m.batchNumber,
      });
    });

    // Filter by dates if provided
    let filtered = fullCardEntries;
    if (startDate) {
      filtered = filtered.filter((e) => e.date >= startDate);
    }
    if (endDate) {
      filtered = filtered.filter((e) => e.date <= endDate);
    }

    return filtered;
  };

  // Reset database to initial sample data
  const resetToDefaultData = () => {
    setUsers(INITIAL_USERS);
    setCurrentUser(null);
    setCategories(INITIAL_CATEGORIES);
    setUnits(INITIAL_UNITS);
    setLocations(INITIAL_LOCATIONS);
    setSuppliers(INITIAL_SUPPLIERS);
    setDepartments(INITIAL_DEPARTMENTS);
    setItems(INITIAL_ITEMS);
    setStockIns(INITIAL_STOCK_IN);
    setStockOuts(INITIAL_STOCK_OUT);
    setAdjustments(INITIAL_ADJUSTMENTS);
    setStockOpnames(INITIAL_STOCK_OPNAMES);
    setAuditLogs(INITIAL_AUDIT_LOGS);
    setOrderRequests(INITIAL_ORDER_REQUESTS);
    setPurchaseOrders(INITIAL_PURCHASE_ORDERS);
    setSarpras(INITIAL_SARPRAS_STATE);

    Object.keys(localStorage)
      .filter((k) => k.startsWith(STORAGE_KEY_PREFIX))
      .forEach((k) => localStorage.removeItem(k));

    logAudit('Melakukan reset database ke data awal bersih', 'Pengaturan');
  };

  // Export database JSON
  const exportDatabaseJSON = () => {
    const backup = {
      exportDate: new Date().toISOString(),
      version: '1.0',
      users,
      categories,
      units,
      locations,
      suppliers,
      departments,
      items,
      stockIns,
      stockOuts,
      adjustments,
      stockOpnames,
      auditLogs,
      orderRequests,
      purchaseOrders,
      sarpras,
    };
    const jsonStr = JSON.stringify(backup, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `backup_inventaris_${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    URL.revokeObjectURL(url);
    logAudit('Mengunduh file cadangan database (JSON)', 'Pengaturan');
  };

  // Import database JSON
  const importDatabaseJSON = (jsonString: string) => {
    try {
      const data = JSON.parse(jsonString);
      if (!data.items || !data.categories) {
        return { success: false, message: 'Format file JSON cadangan tidak valid.' };
      }
      if (data.users) setUsers(data.users);
      if (data.categories) setCategories(data.categories);
      if (data.units) setUnits(data.units);
      if (data.locations) setLocations(data.locations);
      if (data.suppliers) setSuppliers(data.suppliers);
      if (data.departments) setDepartments(data.departments);
      if (data.items) setItems(data.items);
      if (data.stockIns) setStockIns(data.stockIns);
      if (data.stockOuts) setStockOuts(data.stockOuts);
      if (data.adjustments) setAdjustments(data.adjustments);
      if (data.stockOpnames) setStockOpnames(data.stockOpnames);
      if (data.auditLogs) setAuditLogs(data.auditLogs);
      if (data.orderRequests) setOrderRequests(data.orderRequests);
      if (data.purchaseOrders) setPurchaseOrders(data.purchaseOrders);
      if (data.sarpras) {
        setSarpras(normalizeSarprasWorkspaceState(data.sarpras, INITIAL_SARPRAS_STATE));
      }

      logAudit('Memulihkan database dari file cadangan JSON', 'Pengaturan');
      return { success: true };
    } catch {
      return { success: false, message: 'Gagal membaca berkas JSON. Format tidak valid.' };
    }
  };

  // Order Request Letter CRUD
  const addOrderRequest = (
    data: Omit<OrderRequestLetter, 'id' | 'createdAt' | 'updatedAt'>
  ): { success: boolean; id: string; message?: string } => {
    const newId = 'req-' + Date.now();
    const now = new Date().toISOString();
    const newLetter: OrderRequestLetter = {
      ...data,
      id: newId,
      createdAt: now,
      updatedAt: now,
    };
    setOrderRequests((prev) => [newLetter, ...prev]);
    logAudit(
      `Membuat Surat Pengajuan Pesanan No. ${newLetter.nomor} (${newLetter.perihal}) untuk ${newLetter.items.length} bahan`,
      'Surat Pengajuan'
    );
    return {
      success: true,
      id: newId,
      message: `Surat Pengajuan Pesanan No. ${newLetter.nomor} berhasil disimpan!`,
    };
  };

  const updateOrderRequest = (
    id: string,
    data: Partial<OrderRequestLetter>
  ): { success: boolean; message?: string } => {
    const now = new Date().toISOString();
    setOrderRequests((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...data, updatedAt: now } : item))
    );
    logAudit(`Memperbarui Surat Pengajuan Pesanan ID ${id}`, 'Surat Pengajuan');
    return { success: true, message: 'Surat Pengajuan Pesanan berhasil diperbarui.' };
  };

  const deleteOrderRequest = (id: string): { success: boolean; message?: string } => {
    setOrderRequests((prev) => prev.filter((item) => item.id !== id));
    logAudit(`Menghapus Surat Pengajuan Pesanan ID ${id}`, 'Surat Pengajuan');
    return { success: true, message: 'Surat Pengajuan Pesanan berhasil dihapus.' };
  };

  // Purchase Order Letter CRUD
  const addPurchaseOrder = (
    data: Omit<PurchaseOrderLetter, 'id' | 'createdAt' | 'updatedAt'>
  ): { success: boolean; id: string; message?: string } => {
    const newId = 'po-' + Date.now();
    const now = new Date().toISOString();
    const newPO: PurchaseOrderLetter = {
      ...data,
      id: newId,
      createdAt: now,
      updatedAt: now,
    };
    setPurchaseOrders((prev) => [newPO, ...prev]);
    logAudit(
      `Membuat Surat Pesanan No. ${newPO.nomorSurat} kepada ${newPO.namaSupplier || newPO.supplierName || 'Pemasok'} (${newPO.items.length} barang)`,
      'Surat Pesanan'
    );
    return {
      success: true,
      id: newId,
      message: `Surat Pesanan No. ${newPO.nomorSurat} berhasil disimpan!`,
    };
  };

  const updatePurchaseOrder = (
    id: string,
    data: Partial<PurchaseOrderLetter>
  ): { success: boolean; message?: string } => {
    const now = new Date().toISOString();
    setPurchaseOrders((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...data, updatedAt: now } : item))
    );
    logAudit(`Memperbarui Surat Pesanan ID ${id}`, 'Surat Pesanan');
    return { success: true, message: 'Surat Pesanan berhasil diperbarui.' };
  };

  const deletePurchaseOrder = (id: string): { success: boolean; message?: string } => {
    setPurchaseOrders((prev) => prev.filter((item) => item.id !== id));
    logAudit(`Menghapus Surat Pesanan ID ${id}`, 'Surat Pesanan');
    return { success: true, message: 'Surat Pesanan berhasil dihapus.' };
  };

  // Google Drive Multi-Device Sync methods
  const isFirstMount = useRef(true);
  const autoSyncTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isAutoSyncingRef = useRef(false);
  const pendingAutoSyncRef = useRef(false);
  const isSyncingFromCloudRef = useRef(false);

  const markCloudHydrationPause = () => {
    isSyncingFromCloudRef.current = true;
    setTimeout(() => {
      isSyncingFromCloudRef.current = false;
    }, 1500);
  };

  const latestSyncStateRef = useRef({
    users,
    categories,
    units,
    locations,
    suppliers,
    departments,
    items,
    stockIns,
    stockOuts,
    adjustments,
    stockOpnames,
    auditLogs,
    orderRequests,
    purchaseOrders,
    sarpras,
    currentUser,
    googleUser,
    driveFileId,
  });

  latestSyncStateRef.current = {
    users,
    categories,
    units,
    locations,
    suppliers,
    departments,
    items,
    stockIns,
    stockOuts,
    adjustments,
    stockOpnames,
    auditLogs,
    orderRequests,
    purchaseOrders,
    sarpras,
    currentUser,
    googleUser,
    driveFileId,
  };

  const buildLatestSyncPayload = (updatedByOverride?: string, emailOverride?: string): InventorySyncPayload => {
    const s = latestSyncStateRef.current;
    return {
      appName: 'SIM_INVENTORY',
      appVersion: '1.0',
      schemaVersion: 1,
      lastUpdated: new Date().toISOString(),
      updatedBy: updatedByOverride || s.currentUser?.name || s.googleUser?.displayName || 'Pengguna',
      userEmail: emailOverride || s.googleUser?.email || '',
      device: getDeviceName(),
      data: {
        users: s.users,
        categories: s.categories,
        units: s.units,
        locations: s.locations,
        suppliers: s.suppliers,
        departments: s.departments,
        items: s.items,
        stockIns: s.stockIns,
        stockOuts: s.stockOuts,
        adjustments: s.adjustments,
        stockOpnames: s.stockOpnames,
        auditLogs: s.auditLogs,
        orderRequests: s.orderRequests,
        purchaseOrders: s.purchaseOrders,
        sarpras: s.sarpras,
      },
    };
  };

  const performAutoSyncToGoogleDrive = async () => {
    if (!isGoogleConnected || !autoSyncEnabled) return;
    if (isAutoSyncingRef.current) {
      pendingAutoSyncRef.current = true;
      return;
    }

    const token = await getAccessToken();
    if (!token) {
      setHasDriveSessionToken(false);
      setCloudSyncStatus('error');
      return;
    }

    isAutoSyncingRef.current = true;
    try {
      setCloudSyncStatus('syncing');
      const payload = buildLatestSyncPayload();
      const res = await saveCloudSyncFile(payload, token, latestSyncStateRef.current.driveFileId);
      setDriveFileId(res.fileId);
      setLastCloudSyncTime(res.modifiedTime);
      setLastSyncedDevice(getDeviceName());
      setHasDriveSessionToken(true);
      setCloudSyncStatus('synced');
    } catch (err: any) {
      if (err?.code === 'drive/unauthorized') {
        setHasDriveSessionToken(false);
      }
      setCloudSyncStatus('error');
      console.warn('Auto-sync to Google Drive deferred:', err);
    } finally {
      isAutoSyncingRef.current = false;
      if (pendingAutoSyncRef.current) {
        pendingAutoSyncRef.current = false;
        void performAutoSyncToGoogleDrive();
      }
    }
  };

  useEffect(() => {
    if (isFirstMount.current) {
      isFirstMount.current = false;
      return;
    }
    if (isSyncingFromCloudRef.current || isSqlSyncingFromServerRef.current) return;
    if (!isGoogleConnected || !autoSyncEnabled) return;

    if (autoSyncTimer.current) {
      clearTimeout(autoSyncTimer.current);
    }

    autoSyncTimer.current = setTimeout(() => {
      autoSyncTimer.current = null;
      void performAutoSyncToGoogleDrive();
    }, 1200);

    return () => {
      if (autoSyncTimer.current) {
        clearTimeout(autoSyncTimer.current);
        autoSyncTimer.current = null;
      }
    };
  }, [
    items,
    stockIns,
    stockOuts,
    adjustments,
    stockOpnames,
    categories,
    units,
    locations,
    suppliers,
    departments,
    users,
    orderRequests,
    purchaseOrders,
    sarpras,
    isGoogleConnected,
    autoSyncEnabled,
  ]);

  // Silent background Cloud SQL persistence for authenticated users
  useEffect(() => {
    if (isSqlSyncingFromServerRef.current) return;
    if (!auth.currentUser && !firebaseIdTokenRef.current) return;

    if (sqlAutoSaveTimer.current) {
      clearTimeout(sqlAutoSaveTimer.current);
    }

    sqlAutoSaveTimer.current = setTimeout(async () => {
      try {
        const fbUser = auth.currentUser;
        const token = fbUser ? await fbUser.getIdToken() : firebaseIdTokenRef.current;
        if (!token) return;
        firebaseIdTokenRef.current = token;

        await fetch('/api/inventory/state', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            device: getDeviceName(),
            data: {
              users,
              categories,
              units,
              locations,
              suppliers,
              departments,
              items,
              stockIns,
              stockOuts,
              adjustments,
              stockOpnames,
              auditLogs,
              orderRequests,
              purchaseOrders,
              sarpras,
            },
          }),
        });
      } catch {
        // Silent background error isolation
      }
    }, 2000);

    return () => {
      if (sqlAutoSaveTimer.current) clearTimeout(sqlAutoSaveTimer.current);
    };
  }, [
    items,
    stockIns,
    stockOuts,
    adjustments,
    stockOpnames,
    categories,
    units,
    locations,
    suppliers,
    departments,
    users,
    orderRequests,
    purchaseOrders,
    sarpras,
  ]);

  const loginWithGoogleDrive = async (): Promise<{
    success: boolean;
    message: string;
    isNewDriveData?: boolean;
    cancelled?: boolean;
  }> => {
    try {
      setCloudSyncStatus('syncing');
      const { user, accessToken } = await googleSignIn();
      const gUser = {
        email: user.email || '',
        displayName: user.displayName || user.email || 'Pengguna Google',
        photoURL: user.photoURL || undefined,
      };

      // Search for cloud sync file on user's Google Drive
      const cloudFile = await findCloudSyncFile(accessToken);
      if (cloudFile) {
        // File exists on Drive! Download and restore snapshot across devices
        const payload = await downloadCloudSyncFile(cloudFile.id, accessToken);
        markCloudHydrationPause();
        setIsGoogleConnected(true);
        setHasDriveSessionToken(true);
        setGoogleUser(gUser);
        setDriveFileId(cloudFile.id);
        const modTime = cloudFile.modifiedTime || new Date().toISOString();
        setLastCloudSyncTime(modTime);
        setLastSyncedDevice(payload.device || 'Perangkat Lain');

        if (payload.data) {
          if (payload.data.users) setUsers(payload.data.users);
          if (payload.data.categories) setCategories(payload.data.categories);
          if (payload.data.units) setUnits(payload.data.units);
          if (payload.data.locations) setLocations(payload.data.locations);
          if (payload.data.suppliers) setSuppliers(payload.data.suppliers);
          if (payload.data.departments) setDepartments(payload.data.departments);
          if (payload.data.items) setItems(payload.data.items);
          if (payload.data.stockIns) setStockIns(payload.data.stockIns);
          if (payload.data.stockOuts) setStockOuts(payload.data.stockOuts);
          if (payload.data.adjustments) setAdjustments(payload.data.adjustments);
          if (payload.data.stockOpnames) setStockOpnames(payload.data.stockOpnames);
          if (payload.data.auditLogs) setAuditLogs(payload.data.auditLogs);
          if (payload.data.orderRequests) setOrderRequests(payload.data.orderRequests);
          if (payload.data.purchaseOrders) setPurchaseOrders(payload.data.purchaseOrders);
          if (payload.data.sarpras) {
            setSarpras(normalizeSarprasWorkspaceState(payload.data.sarpras, INITIAL_SARPRAS_STATE));
          }
        }

        // Match or create session user
        const targetList = payload.data?.users || users;
        let targetUser = targetList.find(
          (u: User) => u.email && u.email.toLowerCase() === (user.email || '').toLowerCase()
        );
        if (!targetUser) {
          targetUser = targetList.find((u: User) => u.role === 'admin') || targetList[0];
        }
        if (!targetUser) {
          targetUser = {
            id: 'usr-google-' + user.uid.substring(0, 8),
            name: user.displayName || user.email?.split('@')[0] || 'Admin Google',
            username: (user.email?.split('@')[0] || 'admin').toLowerCase().replace(/[^a-z0-9_]/g, '_'),
            role: 'admin',
            status: 'active',
            email: user.email || '',
            avatar: user.photoURL || undefined,
            department: 'Kantor Pusat / Cloud Sync',
            createdAt: new Date().toISOString(),
          };
          setUsers((prev) => [...prev, targetUser!]);
        }

        setCurrentUser(targetUser);
        setCloudSyncStatus('synced');
        logAudit(
          `Masuk multi-perangkat via Google Drive (${gUser.email}) dan menyinkronkan ${payload.data?.items?.length || 0} barang`,
          'Autentikasi'
        );

        return {
          success: true,
          message: `Berhasil login! Data inventaris (${payload.data?.items?.length || 0} barang) berhasil disinkronkan dari Google Drive ke perangkat ini.`,
          isNewDriveData: false,
        };
      } else {
        // File does not exist on Drive yet. Upload current local inventory as cloud master.
        const payload: InventorySyncPayload = {
          appName: 'SIM_INVENTORY',
          appVersion: '1.0',
          schemaVersion: 1,
          lastUpdated: new Date().toISOString(),
          updatedBy: gUser.displayName,
          userEmail: gUser.email,
          device: getDeviceName(),
          data: {
            users,
            categories,
            units,
            locations,
            suppliers,
            departments,
            items,
            stockIns,
            stockOuts,
            adjustments,
            stockOpnames,
            auditLogs,
            orderRequests,
            purchaseOrders,
            sarpras,
          },
        };
        const saved = await saveCloudSyncFile(payload, accessToken, null);
        setIsGoogleConnected(true);
        setHasDriveSessionToken(true);
        setGoogleUser(gUser);
        setDriveFileId(saved.fileId);
        setLastCloudSyncTime(saved.modifiedTime);
        setLastSyncedDevice(getDeviceName());

        let targetUser = users.find(
          (u) => u.email && u.email.toLowerCase() === (user.email || '').toLowerCase()
        ) || users.find((u) => u.role === 'admin') || users[0];

        if (!targetUser) {
          targetUser = {
            id: 'usr-google-' + user.uid.substring(0, 8),
            name: user.displayName || user.email?.split('@')[0] || 'Admin Google',
            username: (user.email?.split('@')[0] || 'admin').toLowerCase().replace(/[^a-z0-9_]/g, '_'),
            role: 'admin',
            status: 'active',
            email: user.email || '',
            avatar: user.photoURL || undefined,
            department: 'Kantor Pusat / Cloud Sync',
            createdAt: new Date().toISOString(),
          };
          setUsers([targetUser]);
        }

        setCurrentUser(targetUser);
        setCloudSyncStatus('synced');
        logAudit(
          `Inisialisasi file database cloud di Google Drive (${gUser.email}) untuk sinkronisasi multi-perangkat`,
          'Autentikasi'
        );

        return {
          success: true,
          message: 'Berhasil login! Database inventaris baru telah dibuat di Google Drive Anda. Anda sekarang dapat masuk di perangkat lain (laptop, HP, tablet) menggunakan akun ini untuk menyinkronkan data secara otomatis.',
          isNewDriveData: true,
        };
      }
    } catch (err: any) {
      if (isAuthPopupCancelledError(err)) {
        setCloudSyncStatus(isGoogleConnected ? 'synced' : 'idle');
        return {
          success: false,
          cancelled: true,
          message: formatGoogleAuthErrorMessage(err),
        };
      }
      console.error('Login with Google Drive failed:', err);
      setCloudSyncStatus('error');
      return {
        success: false,
        message: formatGoogleAuthErrorMessage(err),
      };
    }
  };

  const switchGoogleDriveAccount = async (): Promise<{
    success: boolean;
    message: string;
    isNewDriveData?: boolean;
    cancelled?: boolean;
  }> => {
    try {
      setCloudSyncStatus('syncing');
      const { user, accessToken } = await switchGoogleAccount();
      const gUser = {
        email: user.email || '',
        displayName: user.displayName || user.email || 'Pengguna Google',
        photoURL: user.photoURL || undefined,
      };

      // Search for cloud sync file on the new user's Google Drive
      const cloudFile = await findCloudSyncFile(accessToken);
      if (cloudFile) {
        // File exists on the new Drive! Sync from new Drive
        const payload = await downloadCloudSyncFile(cloudFile.id, accessToken);
        markCloudHydrationPause();
        setIsGoogleConnected(true);
        setHasDriveSessionToken(true);
        setGoogleUser(gUser);
        localStorage.setItem(STORAGE_KEY_PREFIX + 'gdrive_connected', 'true');
        localStorage.setItem(STORAGE_KEY_PREFIX + 'gdrive_user', JSON.stringify(gUser));
        setDriveFileId(cloudFile.id);
        const modTime = cloudFile.modifiedTime || new Date().toISOString();
        setLastCloudSyncTime(modTime);
        setLastSyncedDevice(payload.device || 'Perangkat Lain');
        localStorage.setItem(STORAGE_KEY_PREFIX + 'gdrive_file_id', cloudFile.id);
        localStorage.setItem(STORAGE_KEY_PREFIX + 'gdrive_last_sync', modTime);
        localStorage.setItem(STORAGE_KEY_PREFIX + 'gdrive_last_device', payload.device || 'Perangkat Lain');

        if (payload.data) {
          if (payload.data.users) setUsers(payload.data.users);
          if (payload.data.categories) setCategories(payload.data.categories);
          if (payload.data.units) setUnits(payload.data.units);
          if (payload.data.locations) setLocations(payload.data.locations);
          if (payload.data.suppliers) setSuppliers(payload.data.suppliers);
          if (payload.data.departments) setDepartments(payload.data.departments);
          if (payload.data.items) setItems(payload.data.items);
          if (payload.data.stockIns) setStockIns(payload.data.stockIns);
          if (payload.data.stockOuts) setStockOuts(payload.data.stockOuts);
          if (payload.data.adjustments) setAdjustments(payload.data.adjustments);
          if (payload.data.stockOpnames) setStockOpnames(payload.data.stockOpnames);
          if (payload.data.auditLogs) setAuditLogs(payload.data.auditLogs);
          if (payload.data.orderRequests) setOrderRequests(payload.data.orderRequests);
          if (payload.data.purchaseOrders) setPurchaseOrders(payload.data.purchaseOrders);
          if (payload.data.sarpras) {
            setSarpras(normalizeSarprasWorkspaceState(payload.data.sarpras, INITIAL_SARPRAS_STATE));
          }
        }

        // Match or create session user for this Google account
        const targetList = payload.data?.users || users;
        let targetUser = targetList.find(
          (u: User) => u.email && u.email.toLowerCase() === (user.email || '').toLowerCase()
        );
        if (!targetUser) {
          targetUser = targetList.find((u: User) => u.role === 'admin') || targetList[0];
        }
        if (targetUser) {
          setCurrentUser(targetUser);
        }

        setCloudSyncStatus('synced');
        logAudit(
          `Beralih ke akun Google Drive baru (${gUser.email}) dan menyinkronkan ${payload.data?.items?.length || 0} barang`,
          'Cloud Sync'
        );

        return {
          success: true,
          message: `Berhasil beralih ke akun Google Drive: ${gUser.email}! Data inventaris dari akun baru berhasil disinkronkan (${payload.data?.items?.length || 0} barang).`,
          isNewDriveData: false,
        };
      } else {
        // New account does not have a backup file yet. Upload current snapshot to initialize
        const payload: InventorySyncPayload = {
          appName: 'SIM_INVENTORY',
          appVersion: '1.0',
          schemaVersion: 1,
          lastUpdated: new Date().toISOString(),
          updatedBy: gUser.displayName,
          userEmail: gUser.email,
          device: getDeviceName(),
          data: {
            users,
            categories,
            units,
            locations,
            suppliers,
            departments,
            items,
            stockIns,
            stockOuts,
            adjustments,
            stockOpnames,
            auditLogs,
            orderRequests,
            purchaseOrders,
            sarpras,
          },
        };

        const res = await saveCloudSyncFile(payload, accessToken, null);
        setIsGoogleConnected(true);
        setHasDriveSessionToken(true);
        setGoogleUser(gUser);
        localStorage.setItem(STORAGE_KEY_PREFIX + 'gdrive_connected', 'true');
        localStorage.setItem(STORAGE_KEY_PREFIX + 'gdrive_user', JSON.stringify(gUser));
        setDriveFileId(res.fileId);
        setLastCloudSyncTime(res.modifiedTime);
        setLastSyncedDevice(getDeviceName());
        localStorage.setItem(STORAGE_KEY_PREFIX + 'gdrive_file_id', res.fileId);
        localStorage.setItem(STORAGE_KEY_PREFIX + 'gdrive_last_sync', res.modifiedTime);
        localStorage.setItem(STORAGE_KEY_PREFIX + 'gdrive_last_device', getDeviceName());

        setCloudSyncStatus('synced');
        logAudit(
          `Beralih ke akun Google Drive baru (${gUser.email}) dan membuat cadangan awan baru`,
          'Cloud Sync'
        );

        return {
          success: true,
          message: `Berhasil beralih ke akun Google Drive: ${gUser.email}! Cadangan inventaris awal telah berhasil diunggah ke Google Drive akun baru.`,
          isNewDriveData: true,
        };
      }
    } catch (err: any) {
      if (isAuthPopupCancelledError(err)) {
        setCloudSyncStatus(isGoogleConnected ? 'synced' : 'idle');
        return {
          success: false,
          cancelled: true,
          message: formatGoogleAuthErrorMessage(err),
        };
      }
      console.error('Switch Google Drive account failed:', err);
      setCloudSyncStatus('error');
      return {
        success: false,
        message: formatGoogleAuthErrorMessage(err),
      };
    }
  };

  const syncToGoogleDrive = async (forceOverwrite = false): Promise<{ success: boolean; message: string; cancelled?: boolean }> => {
    try {
      if (autoSyncTimer.current) {
        clearTimeout(autoSyncTimer.current);
        autoSyncTimer.current = null;
      }
      setCloudSyncStatus('syncing');
      let token = await getAccessToken();
      if (!token) {
        const creds = await googleSignIn();
        token = creds.accessToken;
      }
      setHasDriveSessionToken(true);

      const payload = buildLatestSyncPayload();

      const result = await saveCloudSyncFile(payload, token, driveFileId);
      setDriveFileId(result.fileId);
      setLastCloudSyncTime(result.modifiedTime);
      setLastSyncedDevice(getDeviceName());
      setCloudSyncStatus('synced');
      logAudit('Menyimpan cadangan & sinkronisasi data ke Google Drive', 'Cloud Sync');
      return { success: true, message: 'Data inventaris berhasil diunggah ke Google Drive!' };
    } catch (err: any) {
      if (err?.code === 'drive/unauthorized') {
        setHasDriveSessionToken(false);
      }
      if (isAuthPopupCancelledError(err)) {
        setCloudSyncStatus(isGoogleConnected ? 'synced' : 'idle');
        return { success: false, cancelled: true, message: formatGoogleAuthErrorMessage(err) };
      }
      setCloudSyncStatus('error');
      return { success: false, message: formatGoogleAuthErrorMessage(err) };
    }
  };

  const syncFromGoogleDrive = async (forceOverwrite = false): Promise<{ success: boolean; message: string; cancelled?: boolean }> => {
    try {
      setCloudSyncStatus('syncing');
      let token = await getAccessToken();
      if (!token) {
        const creds = await googleSignIn();
        token = creds.accessToken;
      }

      let fileId = driveFileId;
      if (!fileId) {
        const found = await findCloudSyncFile(token);
        if (!found) {
          throw new Error('Tidak ditemukan berkas sinkronisasi SIM Inventaris di Google Drive Anda.');
        }
        fileId = found.id;
        setDriveFileId(fileId);
      }

      const payload = await downloadCloudSyncFile(fileId, token);
      if (!payload.data) {
        throw new Error('Format berkas di Google Drive tidak valid.');
      }

      markCloudHydrationPause();
      setHasDriveSessionToken(true);
      if (payload.data.users) setUsers(payload.data.users);
      if (payload.data.categories) setCategories(payload.data.categories);
      if (payload.data.units) setUnits(payload.data.units);
      if (payload.data.locations) setLocations(payload.data.locations);
      if (payload.data.suppliers) setSuppliers(payload.data.suppliers);
      if (payload.data.departments) setDepartments(payload.data.departments);
      if (payload.data.items) setItems(payload.data.items);
      if (payload.data.stockIns) setStockIns(payload.data.stockIns);
      if (payload.data.stockOuts) setStockOuts(payload.data.stockOuts);
      if (payload.data.adjustments) setAdjustments(payload.data.adjustments);
      if (payload.data.stockOpnames) setStockOpnames(payload.data.stockOpnames);
      if (payload.data.auditLogs) setAuditLogs(payload.data.auditLogs);
      if (payload.data.orderRequests) setOrderRequests(payload.data.orderRequests);
      if (payload.data.purchaseOrders) setPurchaseOrders(payload.data.purchaseOrders);
      if (payload.data.sarpras) {
        setSarpras(normalizeSarprasWorkspaceState(payload.data.sarpras, INITIAL_SARPRAS_STATE));
      }

      setLastCloudSyncTime(payload.lastUpdated || new Date().toISOString());
      setLastSyncedDevice(payload.device || 'Perangkat Lain');
      setCloudSyncStatus('synced');
      logAudit(
        `Memuat pembaruan data dari Google Drive (Terakhir disimpan oleh ${payload.updatedBy} di ${payload.device})`,
        'Cloud Sync'
      );
      return {
        success: true,
        message: `Data berhasil disinkronkan dari Google Drive! Diperbarui oleh ${payload.updatedBy} (${payload.device}).`,
      };
    } catch (err: any) {
      if (err?.code === 'drive/unauthorized') {
        setHasDriveSessionToken(false);
      }
      if (isAuthPopupCancelledError(err)) {
        setCloudSyncStatus(isGoogleConnected ? 'synced' : 'idle');
        return { success: false, cancelled: true, message: formatGoogleAuthErrorMessage(err) };
      }
      setCloudSyncStatus('error');
      return { success: false, message: formatGoogleAuthErrorMessage(err) };
    }
  };

  const disconnectGoogleDrive = async () => {
    if (autoSyncTimer.current) {
      clearTimeout(autoSyncTimer.current);
      autoSyncTimer.current = null;
    }
    await logoutFromGoogle();
    setIsGoogleConnected(false);
    setHasDriveSessionToken(false);
    setGoogleUser(null);
    setDriveFileId(null);
    setCloudSyncStatus('idle');
    localStorage.removeItem(STORAGE_KEY_PREFIX + 'gdrive_connected');
    localStorage.removeItem(STORAGE_KEY_PREFIX + 'gdrive_user');
    localStorage.removeItem(STORAGE_KEY_PREFIX + 'gdrive_file_id');
    localStorage.removeItem(STORAGE_KEY_PREFIX + 'gdrive_last_sync');
    localStorage.removeItem(STORAGE_KEY_PREFIX + 'gdrive_last_device');
    logAudit('Memutuskan koneksi akun Google Drive', 'Cloud Sync');
  };

  // =========================================================================
  // SARPRAS OS (Sarana & Prasarana Operating System) CRUD & Workflow Actions
  // =========================================================================
  const pushSarprasActivity = (
    prevActivities: SarprasActivity[],
    action: string,
    target: string,
    module: SarprasActivity['module']
  ): SarprasActivity[] => {
    const newAct: SarprasActivity = {
      id: 'act-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
      timestamp: new Date().toISOString(),
      user: currentUser?.name || 'Administrator',
      action,
      target,
      module,
    };
    return [newAct, ...prevActivities].slice(0, 60);
  };

  const addSarprasAsset = (
    data: Omit<SarprasAsset, 'id' | 'jumlahDipinjam' | 'createdAt' | 'updatedAt'>
  ) => {
    const codeClean = data.kodeBarang.trim().toUpperCase();
    if (!codeClean || !data.namaBarang.trim()) {
      return { success: false, message: 'Kode Barang dan Nama Barang wajib diisi.' };
    }
    if (sarpras.assets.some((a) => a.kodeBarang.trim().toUpperCase() === codeClean)) {
      return { success: false, message: `Kode Barang "${codeClean}" sudah terdaftar di Sarpras.` };
    }
    const now = new Date().toISOString();
    const newAsset: SarprasAsset = {
      ...data,
      kodeBarang: codeClean,
      jumlah: Math.max(0, Number(data.jumlah) || 0),
      jumlahDipinjam: 0,
      id: 'ast-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5),
      createdAt: now,
      updatedAt: now,
    };
    setSarpras((prev) => ({
      ...prev,
      assets: [newAsset, ...prev.assets],
      activities: pushSarprasActivity(
        prev.activities,
        `Menambahkan aset baru ${newAsset.kodeBarang} (${newAsset.namaBarang})`,
        `${newAsset.jumlah} unit · ${newAsset.kategori}`,
        'Aset'
      ),
    }));
    logAudit(`Menambahkan aset Sarpras ${newAsset.kodeBarang} - ${newAsset.namaBarang}`, 'Sarpras Aset');
    return { success: true, asset: newAsset };
  };

  const updateSarprasAsset = (id: string, data: Partial<SarprasAsset>) => {
    const existing = sarpras.assets.find((a) => a.id === id);
    if (!existing) return { success: false, message: 'Aset tidak ditemukan.' };
    if (data.kodeBarang) {
      const codeClean = data.kodeBarang.trim().toUpperCase();
      if (
        codeClean !== existing.kodeBarang.trim().toUpperCase() &&
        sarpras.assets.some((a) => a.id !== id && a.kodeBarang.trim().toUpperCase() === codeClean)
      ) {
        return { success: false, message: `Kode Barang "${codeClean}" sudah digunakan aset lain.` };
      }
    }
    const now = new Date().toISOString();
    setSarpras((prev) => ({
      ...prev,
      assets: prev.assets.map((a) =>
        a.id === id
          ? {
              ...a,
              ...data,
              kodeBarang: data.kodeBarang ? data.kodeBarang.trim().toUpperCase() : a.kodeBarang,
              jumlah: data.jumlah !== undefined ? Math.max(0, Number(data.jumlah)) : a.jumlah,
              updatedAt: now,
            }
          : a
      ),
      activities: pushSarprasActivity(
        prev.activities,
        `Memperbarui data aset ${existing.kodeBarang} (${data.namaBarang || existing.namaBarang})`,
        `Kondisi: ${data.kondisi || existing.kondisi}`,
        'Aset'
      ),
    }));
    logAudit(`Memperbarui aset Sarpras ${existing.kodeBarang}`, 'Sarpras Aset');
    return { success: true };
  };

  const deleteSarprasAsset = (id: string) => {
    const existing = sarpras.assets.find((a) => a.id === id);
    if (!existing) return { success: false, message: 'Aset tidak ditemukan.' };
    const hasActiveLoans = sarpras.loans.some(
      (l) => l.assetId === id && l.status !== 'Dikembalikan'
    );
    if (hasActiveLoans || existing.jumlahDipinjam > 0) {
      return {
        success: false,
        message: 'Aset ini masih memiliki transaksi peminjaman aktif yang belum dikembalikan.',
      };
    }
    setSarpras((prev) => ({
      ...prev,
      assets: prev.assets.filter((a) => a.id !== id),
      activities: pushSarprasActivity(
        prev.activities,
        `Menghapus aset ${existing.kodeBarang} (${existing.namaBarang})`,
        existing.kategori,
        'Aset'
      ),
    }));
    logAudit(`Menghapus aset Sarpras ${existing.kodeBarang}`, 'Sarpras Aset');
    return { success: true };
  };

  const importSarprasAssets = (
    rows: Array<Omit<SarprasAsset, 'id' | 'jumlahDipinjam' | 'createdAt' | 'updatedAt'>>
  ) => {
    if (!rows.length) {
      return { success: false, importedCount: 0, message: 'Tidak ada baris data valid untuk diimpor.' };
    }
    const now = new Date().toISOString();
    const existingCodes = new Set(sarpras.assets.map((a) => a.kodeBarang.trim().toUpperCase()));
    const validNewAssets: SarprasAsset[] = [];

    rows.forEach((row, index) => {
      const code = String(row.kodeBarang || '').trim().toUpperCase();
      const name = String(row.namaBarang || '').trim();
      if (!code || !name || existingCodes.has(code)) return;
      existingCodes.add(code);
      validNewAssets.push({
        ...row,
        kodeBarang: code,
        namaBarang: name,
        jumlah: Math.max(1, Number(row.jumlah) || 1),
        jumlahDipinjam: 0,
        id: `ast-imp-${Date.now()}-${index}`,
        createdAt: now,
        updatedAt: now,
      });
    });

    if (validNewAssets.length === 0) {
      return {
        success: false,
        importedCount: 0,
        message: 'Semua kode barang pada file sudah terdaftar atau format kolom tidak sesuai.',
      };
    }

    setSarpras((prev) => ({
      ...prev,
      assets: [...validNewAssets, ...prev.assets],
      activities: pushSarprasActivity(
        prev.activities,
        `Mengimpor ${validNewAssets.length} data aset massal via CSV/Excel`,
        'Manajemen Aset',
        'Aset'
      ),
    }));
    logAudit(`Impor ${validNewAssets.length} aset Sarpras dari CSV/Excel`, 'Sarpras Aset');
    return {
      success: true,
      importedCount: validNewAssets.length,
      message: `Berhasil mengimpor ${validNewAssets.length} aset baru ke katalog Sarpras.`,
    };
  };

  const addSarprasRoom = (data: Omit<SarprasRoom, 'id' | 'createdAt' | 'updatedAt'>) => {
    const codeClean = data.kodeRuangan.trim().toUpperCase();
    if (!codeClean || !data.namaRuangan.trim()) {
      return { success: false, message: 'Kode Ruangan dan Nama Ruangan wajib diisi.' };
    }
    if (sarpras.rooms.some((r) => r.kodeRuangan.trim().toUpperCase() === codeClean)) {
      return { success: false, message: `Kode Ruangan "${codeClean}" sudah terdaftar.` };
    }
    const now = new Date().toISOString();
    const newRoom: SarprasRoom = {
      ...data,
      kodeRuangan: codeClean,
      kapasitas: Math.max(0, Number(data.kapasitas) || 0),
      id: 'room-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5),
      createdAt: now,
      updatedAt: now,
    };
    setSarpras((prev) => ({
      ...prev,
      rooms: [...prev.rooms, newRoom],
      activities: pushSarprasActivity(
        prev.activities,
        `Menambahkan ruangan baru ${newRoom.kodeRuangan} (${newRoom.namaRuangan})`,
        `PJ: ${newRoom.penanggungJawab} · Kapasitas ${newRoom.kapasitas}`,
        'Ruangan'
      ),
    }));
    logAudit(`Menambahkan ruangan Sarpras ${newRoom.kodeRuangan} - ${newRoom.namaRuangan}`, 'Sarpras Ruangan');
    return { success: true, room: newRoom };
  };

  const updateSarprasRoom = (id: string, data: Partial<SarprasRoom>) => {
    const existing = sarpras.rooms.find((r) => r.id === id);
    if (!existing) return { success: false, message: 'Ruangan tidak ditemukan.' };
    const now = new Date().toISOString();
    setSarpras((prev) => ({
      ...prev,
      rooms: prev.rooms.map((r) =>
        r.id === id
          ? {
              ...r,
              ...data,
              kodeRuangan: data.kodeRuangan ? data.kodeRuangan.trim().toUpperCase() : r.kodeRuangan,
              kapasitas: data.kapasitas !== undefined ? Math.max(0, Number(data.kapasitas)) : r.kapasitas,
              updatedAt: now,
            }
          : r
      ),
      activities: pushSarprasActivity(
        prev.activities,
        `Memperbarui informasi ruangan ${data.namaRuangan || existing.namaRuangan}`,
        `Tipe: ${data.tipe || existing.tipe}`,
        'Ruangan'
      ),
    }));
    logAudit(`Memperbarui ruangan Sarpras ${existing.kodeRuangan}`, 'Sarpras Ruangan');
    return { success: true };
  };

  const deleteSarprasRoom = (id: string) => {
    const existing = sarpras.rooms.find((r) => r.id === id);
    if (!existing) return { success: false, message: 'Ruangan tidak ditemukan.' };
    if (sarpras.assets.some((a) => a.roomId === id)) {
      return {
        success: false,
        message: 'Ruangan tidak dapat dihapus karena masih menampung aset. Pindahkan aset terlebih dahulu.',
      };
    }
    setSarpras((prev) => ({
      ...prev,
      rooms: prev.rooms.filter((r) => r.id !== id),
      activities: pushSarprasActivity(
        prev.activities,
        `Menghapus ruangan ${existing.kodeRuangan} (${existing.namaRuangan})`,
        existing.tipe,
        'Ruangan'
      ),
    }));
    logAudit(`Menghapus ruangan Sarpras ${existing.kodeRuangan}`, 'Sarpras Ruangan');
    return { success: true };
  };

  const createSarprasLoan = (data: {
    namaPeminjam: string;
    unitPeminjam: string;
    kontakPeminjam?: string;
    assetId: string;
    jumlah: number;
    tanggalPinjam: string;
    rencanaKembali: string;
    keperluan: string;
    catatan?: string;
  }) => {
    const asset = sarpras.assets.find((a) => a.id === data.assetId);
    if (!asset) return { success: false, message: 'Aset yang dipilih tidak ditemukan.' };
    const qty = Math.max(1, Math.round(Number(data.jumlah) || 0));
    if (qty <= 0) return { success: false, message: 'Jumlah pinjam minimal 1 unit.' };
    if (qty > asset.jumlah) {
      return {
        success: false,
        message: `Stok tersedia untuk "${asset.namaBarang}" hanya ${asset.jumlah} unit.`,
      };
    }
    const now = new Date().toISOString();
    const prefix = 'PJM-' + (data.tanggalPinjam || now.slice(0, 10)).replace(/-/g, '').slice(0, 6);
    const seq = sarpras.loans.filter((l) => l.kodeTransaksi.startsWith(prefix)).length + 1;
    const kodeTransaksi = `${prefix}-${String(seq).padStart(3, '0')}`;
    const todayStr = new Date().toISOString().slice(0, 10);
    const initialStatus = data.rencanaKembali < todayStr ? 'Terlambat' : 'Dipinjam';

    const newLoan: SarprasLoan = {
      id: 'ln-' + Date.now(),
      kodeTransaksi,
      namaPeminjam: data.namaPeminjam.trim(),
      unitPeminjam: data.unitPeminjam.trim(),
      kontakPeminjam: data.kontakPeminjam?.trim(),
      assetId: data.assetId,
      jumlah: qty,
      tanggalPinjam: data.tanggalPinjam,
      rencanaKembali: data.rencanaKembali,
      keperluan: data.keperluan.trim(),
      catatan: data.catatan?.trim(),
      status: initialStatus,
      petugas: currentUser?.name || 'Administrator',
      createdAt: now,
      updatedAt: now,
    };

    setSarpras((prev) => ({
      ...prev,
      loans: [newLoan, ...prev.loans],
      assets: prev.assets.map((a) =>
        a.id === data.assetId
          ? {
              ...a,
              jumlah: Math.max(0, a.jumlah - qty),
              jumlahDipinjam: (a.jumlahDipinjam || 0) + qty,
              updatedAt: now,
            }
          : a
      ),
      activities: pushSarprasActivity(
        prev.activities,
        `Mencatat peminjaman ${kodeTransaksi} (${asset.namaBarang} × ${qty})`,
        `${newLoan.namaPeminjam} · ${newLoan.unitPeminjam}`,
        'Peminjaman'
      ),
    }));
    logAudit(`Peminjaman Sarpras ${kodeTransaksi}: ${asset.namaBarang} (${qty}) oleh ${newLoan.namaPeminjam}`, 'Sarpras Peminjaman');
    return { success: true, loan: newLoan };
  };

  const returnSarprasLoan = (
    loanId: string,
    payload: {
      tanggalDikembalikan: string;
      kondisiKembali: SarprasAssetCondition;
      catatan?: string;
    }
  ) => {
    const loan = sarpras.loans.find((l) => l.id === loanId);
    if (!loan) return { success: false, message: 'Data peminjaman tidak ditemukan.' };
    if (loan.status === 'Dikembalikan') {
      return { success: false, message: 'Peminjaman ini sudah dikembalikan sebelumnya.' };
    }
    const asset = sarpras.assets.find((a) => a.id === loan.assetId);
    const now = new Date().toISOString();

    setSarpras((prev) => ({
      ...prev,
      loans: prev.loans.map((l) =>
        l.id === loanId
          ? {
              ...l,
              status: 'Dikembalikan',
              tanggalDikembalikan: payload.tanggalDikembalikan,
              kondisiKembali: payload.kondisiKembali,
              catatan: payload.catatan ? `${l.catatan ? l.catatan + ' | ' : ''}${payload.catatan}` : l.catatan,
              updatedAt: now,
            }
          : l
      ),
      assets: prev.assets.map((a) =>
        a.id === loan.assetId
          ? {
              ...a,
              jumlah: a.jumlah + loan.jumlah,
              jumlahDipinjam: Math.max(0, (a.jumlahDipinjam || 0) - loan.jumlah),
              kondisi: payload.kondisiKembali !== 'Baik' ? payload.kondisiKembali : a.kondisi,
              updatedAt: now,
            }
          : a
      ),
      activities: pushSarprasActivity(
        prev.activities,
        `Menerima pengembalian ${loan.kodeTransaksi} (${asset?.namaBarang || 'Aset'} × ${loan.jumlah})`,
        `Kondisi kembali: ${payload.kondisiKembali}`,
        'Peminjaman'
      ),
    }));
    logAudit(`Pengembalian Sarpras ${loan.kodeTransaksi} kondisi ${payload.kondisiKembali}`, 'Sarpras Peminjaman');
    return { success: true };
  };

  const deleteSarprasLoan = (loanId: string) => {
    const loan = sarpras.loans.find((l) => l.id === loanId);
    if (!loan) return { success: false, message: 'Transaksi tidak ditemukan.' };
    if (loan.status !== 'Dikembalikan') {
      return {
        success: false,
        message: 'Hanya riwayat transaksi yang sudah dikembalikan yang dapat dihapus.',
      };
    }
    setSarpras((prev) => ({
      ...prev,
      loans: prev.loans.filter((l) => l.id !== loanId),
    }));
    return { success: true };
  };

  const addSarprasMaintenance = (
    data: Omit<SarprasMaintenance, 'id' | 'kodePerawatan' | 'createdAt' | 'updatedAt'>
  ) => {
    const asset = sarpras.assets.find((a) => a.id === data.assetId);
    if (!asset) return { success: false, message: 'Aset tidak ditemukan.' };
    const now = new Date().toISOString();
    const prefix = 'MNT-' + (data.tanggalJadwal || now.slice(0, 10)).replace(/-/g, '').slice(0, 6);
    const seq = sarpras.maintenances.filter((m) => m.kodePerawatan.startsWith(prefix)).length + 1;
    const kodePerawatan = `${prefix}-${String(seq).padStart(3, '0')}`;

    const newMnt: SarprasMaintenance = {
      ...data,
      id: 'mnt-' + Date.now(),
      kodePerawatan,
      estimasiBiaya: Math.max(0, Number(data.estimasiBiaya) || 0),
      biayaRealisasi:
        data.biayaRealisasi !== undefined ? Math.max(0, Number(data.biayaRealisasi)) : undefined,
      createdAt: now,
      updatedAt: now,
    };

    setSarpras((prev) => ({
      ...prev,
      maintenances: [newMnt, ...prev.maintenances],
      assets:
        newMnt.status === 'Selesai' && newMnt.pulihkanKondisiBaik
          ? prev.assets.map((a) =>
              a.id === newMnt.assetId ? { ...a, kondisi: 'Baik', updatedAt: now } : a
            )
          : prev.assets,
      activities: pushSarprasActivity(
        prev.activities,
        `Mencatat ${newMnt.jenis.toLowerCase()} ${kodePerawatan} untuk ${asset.namaBarang}`,
        `${newMnt.teknisiVendor} · Status: ${newMnt.status}`,
        'Perawatan'
      ),
    }));
    logAudit(`Perawatan Sarpras ${kodePerawatan}: ${asset.namaBarang}`, 'Sarpras Perawatan');
    return { success: true, maintenance: newMnt };
  };

  const updateSarprasMaintenance = (id: string, data: Partial<SarprasMaintenance>) => {
    const existing = sarpras.maintenances.find((m) => m.id === id);
    if (!existing) return { success: false, message: 'Catatan perawatan tidak ditemukan.' };
    const asset = sarpras.assets.find((a) => a.id === (data.assetId || existing.assetId));
    const now = new Date().toISOString();
    const nextStatus = data.status || existing.status;
    const shouldRestoreGood =
      nextStatus === 'Selesai' && (data.pulihkanKondisiBaik ?? existing.pulihkanKondisiBaik);

    setSarpras((prev) => ({
      ...prev,
      maintenances: prev.maintenances.map((m) =>
        m.id === id
          ? {
              ...m,
              ...data,
              tanggalSelesai:
                nextStatus === 'Selesai' && !data.tanggalSelesai && !m.tanggalSelesai
                  ? now.slice(0, 10)
                  : data.tanggalSelesai ?? m.tanggalSelesai,
              updatedAt: now,
            }
          : m
      ),
      assets: shouldRestoreGood
        ? prev.assets.map((a) =>
            a.id === (data.assetId || existing.assetId)
              ? { ...a, kondisi: 'Baik', updatedAt: now }
              : a
          )
        : prev.assets,
      activities: pushSarprasActivity(
        prev.activities,
        `Memperbarui status perawatan ${existing.kodePerawatan} (${asset?.namaBarang || 'Aset'})`,
        `Status: ${nextStatus}`,
        'Perawatan'
      ),
    }));
    logAudit(`Update perawatan Sarpras ${existing.kodePerawatan} -> ${nextStatus}`, 'Sarpras Perawatan');
    return { success: true };
  };

  const deleteSarprasMaintenance = (id: string) => {
    const existing = sarpras.maintenances.find((m) => m.id === id);
    if (!existing) return { success: false, message: 'Catatan perawatan tidak ditemukan.' };
    setSarpras((prev) => ({
      ...prev,
      maintenances: prev.maintenances.filter((m) => m.id !== id),
      activities: pushSarprasActivity(
        prev.activities,
        `Menghapus catatan perawatan ${existing.kodePerawatan}`,
        existing.jenis,
        'Perawatan'
      ),
    }));
    return { success: true };
  };

  const updateSarprasSettings = (settings: Partial<SarprasSettings>) => {
    setSarpras((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        ...settings,
      },
      activities: pushSarprasActivity(
        prev.activities,
        'Memperbarui pengaturan identitas instansi & kop laporan Sarpras',
        settings.namaInstansi || prev.settings.namaInstansi,
        'Pengaturan'
      ),
    }));
    logAudit('Memperbarui pengaturan instansi Sarpras', 'Sarpras Pengaturan');
  };

  const resetSarprasData = () => {
    setSarpras(INITIAL_SARPRAS_STATE);
    logAudit('Mengembalikan data Sarpras OS ke setelan awal', 'Sarpras Pengaturan');
  };

  return (
    <InventoryContext.Provider
      value={{
        currentUser,
        setCurrentUser,
        login,
        logout,
        registerInitialAdmin,
        registerUser,
        users,
        items,
        categories,
        units,
        locations,
        suppliers,
        departments,
        stockIns,
        stockOuts,
        adjustments,
        stockOpnames,
        auditLogs,
        orderRequests,
        addOrderRequest,
        updateOrderRequest,
        deleteOrderRequest,
        purchaseOrders,
        addPurchaseOrder,
        updatePurchaseOrder,
        deletePurchaseOrder,
        addItem,
        updateItem,
        deleteItem,
        addCategory,
        updateCategory,
        deleteCategory,
        addUnit,
        updateUnit,
        deleteUnit,
        addLocation,
        updateLocation,
        deleteLocation,
        addSupplier,
        updateSupplier,
        deleteSupplier,
        addDepartment,
        updateDepartment,
        deleteDepartment,
        addUser,
        updateUser,
        deleteUser,
        addStockIn,
        addStockOut,
        addAdjustment,
        addStockOpname,
        approveStockOpname,
        getItemStockCard,
        logAudit,
        resetToDefaultData,
        exportDatabaseJSON,
        importDatabaseJSON,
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
        isGoogleConnected,
        googleUser,
        cloudSyncStatus,
        lastCloudSyncTime,
        lastSyncedDevice,
        autoSyncEnabled,
        hasDriveSessionToken,
        driveFileId,
        setAutoSyncEnabled,
        loginWithGoogleDrive,
        switchGoogleDriveAccount,
        syncToGoogleDrive,
        syncFromGoogleDrive,
        disconnectGoogleDrive,
      }}
    >
      {children}
    </InventoryContext.Provider>
  );
};

export const useInventory = () => {
  const context = useContext(InventoryContext);
  if (!context) {
    throw new Error('useInventory must be used within an InventoryProvider');
  }
  return context;
};
