import { relations } from 'drizzle-orm';
import {
  integer,
  jsonb,
  numeric,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

// Authenticated Firebase users table
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(), // Firebase Auth UID
  email: text('email').notNull(),
  displayName: text('display_name'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// Master items stored relationally per user workspace
export const inventoryItems = pgTable('inventory_items', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  externalId: text('external_id').notNull(),
  code: text('code').notNull(),
  name: text('name').notNull(),
  categoryId: text('category_id'),
  unitId: text('unit_id'),
  locationId: text('location_id'),
  currentStock: numeric('current_stock').notNull().default('0'),
  minimumStock: numeric('minimum_stock').notNull().default('0'),
  price: numeric('price').notNull().default('0'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// Purchase Orders (Surat Pesanan) stored relationally
export const purchaseOrders = pgTable('purchase_orders', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  externalId: text('external_id').notNull(),
  nomorSurat: text('nomor_surat').notNull(),
  tanggal: text('tanggal').notNull(),
  namaSupplier: text('nama_supplier').notNull(),
  status: text('status').notNull().default('Diterbitkan'),
  totalHarga: numeric('total_harga').notNull().default('0'),
  payload: jsonb('payload').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// Order Request Letters (Surat Pengajuan Pesanan) stored relationally
export const orderRequests = pgTable('order_requests', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  externalId: text('external_id').notNull(),
  nomor: text('nomor').notNull(),
  perihal: text('perihal').notNull(),
  tanggal: text('tanggal').notNull(),
  namaPemohon: text('nama_pemohon').notNull(),
  nipPemohon: text('nip_pemohon').notNull(),
  status: text('status').notNull().default('Diajukan'),
  payload: jsonb('payload').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// Full synchronized workspace state per user for seamless multi-device persistence
export const workspaceSnapshots = pgTable('workspace_snapshots', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  data: jsonb('data').notNull(),
  device: text('device'),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// Sarpras OS: Rooms catalog
export const sarprasRooms = pgTable('sarpras_rooms', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  externalId: text('external_id').notNull(),
  kodeRuangan: text('kode_ruangan').notNull(),
  namaRuangan: text('nama_ruangan').notNull(),
  tipe: text('tipe').notNull(),
  penanggungJawab: text('penanggung_jawab').notNull(),
  kapasitas: integer('kapasitas').notNull().default(0),
  kondisi: text('kondisi').notNull().default('Baik'),
  payload: jsonb('payload').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// Sarpras OS: Assets master
export const sarprasAssets = pgTable('sarpras_assets', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  externalId: text('external_id').notNull(),
  kodeBarang: text('kode_barang').notNull(),
  namaBarang: text('nama_barang').notNull(),
  kategori: text('kategori').notNull(),
  roomExternalId: text('room_external_id').notNull(),
  jumlah: integer('jumlah').notNull().default(0),
  jumlahDipinjam: integer('jumlah_dipinjam').notNull().default(0),
  kondisi: text('kondisi').notNull().default('Baik'),
  tanggalPengadaan: text('tanggal_pengadaan').notNull(),
  sumberDana: text('sumber_dana').notNull(),
  nomorSeriTipe: text('nomor_seri_tipe'),
  payload: jsonb('payload').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// Sarpras OS: Lending & return transactions
export const sarprasLoans = pgTable('sarpras_loans', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  externalId: text('external_id').notNull(),
  kodeTransaksi: text('kode_transaksi').notNull(),
  namaPeminjam: text('nama_peminjam').notNull(),
  assetExternalId: text('asset_external_id').notNull(),
  jumlah: integer('jumlah').notNull().default(1),
  tanggalPinjam: text('tanggal_pinjam').notNull(),
  rencanaKembali: text('rencana_kembali').notNull(),
  status: text('status').notNull().default('Dipinjam'),
  payload: jsonb('payload').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// Sarpras OS: Maintenance & repair logs
export const sarprasMaintenances = pgTable('sarpras_maintenances', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  externalId: text('external_id').notNull(),
  kodePerawatan: text('kode_perawatan').notNull(),
  assetExternalId: text('asset_external_id').notNull(),
  jenis: text('jenis').notNull(),
  tanggalJadwal: text('tanggal_jadwal').notNull(),
  estimasiBiaya: numeric('estimasi_biaya').notNull().default('0'),
  status: text('status').notNull().default('Terjadwal'),
  payload: jsonb('payload').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// Sarpras OS: Institution settings per user workspace
export const sarprasSettings = pgTable('sarpras_settings', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  namaInstansi: text('nama_instansi').notNull(),
  tahunAjaran: text('tahun_ajaran').notNull(),
  payload: jsonb('payload').notNull(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// Drizzle Relations
export const usersRelations = relations(users, ({ many, one }) => ({
  inventoryItems: many(inventoryItems),
  purchaseOrders: many(purchaseOrders),
  orderRequests: many(orderRequests),
  sarprasRooms: many(sarprasRooms),
  sarprasAssets: many(sarprasAssets),
  sarprasLoans: many(sarprasLoans),
  sarprasMaintenances: many(sarprasMaintenances),
  sarprasSettings: one(sarprasSettings, {
    fields: [users.id],
    references: [sarprasSettings.userId],
  }),
  workspaceSnapshot: one(workspaceSnapshots, {
    fields: [users.id],
    references: [workspaceSnapshots.userId],
  }),
}));

export const inventoryItemsRelations = relations(inventoryItems, ({ one }) => ({
  owner: one(users, {
    fields: [inventoryItems.userId],
    references: [users.id],
  }),
}));

export const purchaseOrdersRelations = relations(purchaseOrders, ({ one }) => ({
  owner: one(users, {
    fields: [purchaseOrders.userId],
    references: [users.id],
  }),
}));

export const orderRequestsRelations = relations(orderRequests, ({ one }) => ({
  owner: one(users, {
    fields: [orderRequests.userId],
    references: [users.id],
  }),
}));

export const workspaceSnapshotsRelations = relations(workspaceSnapshots, ({ one }) => ({
  owner: one(users, {
    fields: [workspaceSnapshots.userId],
    references: [users.id],
  }),
}));

export const sarprasRoomsRelations = relations(sarprasRooms, ({ one }) => ({
  owner: one(users, {
    fields: [sarprasRooms.userId],
    references: [users.id],
  }),
}));

export const sarprasAssetsRelations = relations(sarprasAssets, ({ one }) => ({
  owner: one(users, {
    fields: [sarprasAssets.userId],
    references: [users.id],
  }),
}));

export const sarprasLoansRelations = relations(sarprasLoans, ({ one }) => ({
  owner: one(users, {
    fields: [sarprasLoans.userId],
    references: [users.id],
  }),
}));

export const sarprasMaintenancesRelations = relations(sarprasMaintenances, ({ one }) => ({
  owner: one(users, {
    fields: [sarprasMaintenances.userId],
    references: [users.id],
  }),
}));

export const sarprasSettingsRelations = relations(sarprasSettings, ({ one }) => ({
  owner: one(users, {
    fields: [sarprasSettings.userId],
    references: [users.id],
  }),
}));
