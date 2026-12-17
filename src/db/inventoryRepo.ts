import { eq } from 'drizzle-orm';
import { db, isDatabaseConfigured } from './index.ts';
import {
  inventoryItems,
  orderRequests,
  purchaseOrders,
  sarprasAssets,
  sarprasLoans,
  sarprasMaintenances,
  sarprasRooms,
  sarprasSettings,
  workspaceSnapshots,
} from './schema.ts';

interface InMemorySnapshot {
  id: number;
  userId: number;
  data: Record<string, unknown>;
  device: string | null;
  updatedAt: Date;
}

const memorySnapshots = new Map<number, InMemorySnapshot>();

export async function getWorkspaceSnapshot(userId: number) {
  if (!isDatabaseConfigured) {
    return memorySnapshots.get(userId) || null;
  }
  try {
    const rows = await db
      .select()
      .from(workspaceSnapshots)
      .where(eq(workspaceSnapshots.userId, userId))
      .limit(1);

    return rows[0] || null;
  } catch (error) {
    console.warn('Database query failed in getWorkspaceSnapshot — falling back to in-memory store:', error);
    return memorySnapshots.get(userId) || null;
  }
}

export async function saveWorkspaceSnapshot(
  userId: number,
  data: Record<string, unknown>,
  device?: string
) {
  if (!isDatabaseConfigured) {
    const snapshot: InMemorySnapshot = {
      id: userId,
      userId,
      data,
      device: device || null,
      updatedAt: new Date(),
    };
    memorySnapshots.set(userId, snapshot);
    return snapshot;
  }
  try {
    const now = new Date();
    const [saved] = await db
      .insert(workspaceSnapshots)
      .values({
        userId,
        data,
        device: device || null,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: workspaceSnapshots.userId,
        set: {
          data,
          device: device || null,
          updatedAt: now,
        },
      })
      .returning();

    // Sync relational tables within the same request cleanly
    const rawItems = Array.isArray(data.items) ? data.items : [];
    const rawOrders = Array.isArray(data.orderRequests) ? data.orderRequests : [];
    const rawPOs = Array.isArray(data.purchaseOrders) ? data.purchaseOrders : [];
    const sarprasObj =
      data.sarpras && typeof data.sarpras === 'object'
        ? (data.sarpras as Record<string, unknown>)
        : null;
    const rawSarprasRooms = sarprasObj && Array.isArray(sarprasObj.rooms) ? sarprasObj.rooms : [];
    const rawSarprasAssets = sarprasObj && Array.isArray(sarprasObj.assets) ? sarprasObj.assets : [];
    const rawSarprasLoans = sarprasObj && Array.isArray(sarprasObj.loans) ? sarprasObj.loans : [];
    const rawSarprasMaintenances =
      sarprasObj && Array.isArray(sarprasObj.maintenances) ? sarprasObj.maintenances : [];
    const rawSarprasSettings =
      sarprasObj && sarprasObj.settings && typeof sarprasObj.settings === 'object'
        ? (sarprasObj.settings as Record<string, unknown>)
        : null;

    await db.transaction(async (tx) => {
      await tx.delete(inventoryItems).where(eq(inventoryItems.userId, userId));
      if (rawItems.length > 0) {
        await tx.insert(inventoryItems).values(
          rawItems.map((item: any) => ({
            userId,
            externalId: String(item.id || ''),
            code: String(item.code || ''),
            name: String(item.name || ''),
            categoryId: item.categoryId ? String(item.categoryId) : null,
            unitId: item.unitId ? String(item.unitId) : null,
            locationId: item.locationId ? String(item.locationId) : null,
            currentStock: String(Number(item.currentStock) || 0),
            minimumStock: String(Number(item.minimumStock) || 0),
            price: String(Number(item.price) || 0),
            updatedAt: now,
          }))
        );
      }

      await tx.delete(orderRequests).where(eq(orderRequests.userId, userId));
      if (rawOrders.length > 0) {
        await tx.insert(orderRequests).values(
          rawOrders.map((req: any) => ({
            userId,
            externalId: String(req.id || ''),
            nomor: String(req.nomor || ''),
            perihal: String(req.perihal || ''),
            tanggal: String(req.tanggal || ''),
            namaPemohon: String(req.namaPemohon || ''),
            nipPemohon: String(req.nipPemohon || ''),
            status: String(req.status || 'Diajukan'),
            payload: req,
            updatedAt: now,
          }))
        );
      }

      await tx.delete(purchaseOrders).where(eq(purchaseOrders.userId, userId));
      if (rawPOs.length > 0) {
        await tx.insert(purchaseOrders).values(
          rawPOs.map((po: any) => ({
            userId,
            externalId: String(po.id || ''),
            nomorSurat: String(po.nomorSurat || ''),
            tanggal: String(po.tanggal || ''),
            namaSupplier: String(po.namaSupplier || po.supplierName || ''),
            status: String(po.status || 'Diterbitkan'),
            totalHarga: String(Number(po.totalHarga) || 0),
            payload: po,
            updatedAt: now,
          }))
        );
      }

      if (sarprasObj) {
        await tx.delete(sarprasRooms).where(eq(sarprasRooms.userId, userId));
        if (rawSarprasRooms.length > 0) {
          await tx.insert(sarprasRooms).values(
            rawSarprasRooms.map((r: any) => ({
              userId,
              externalId: String(r.id || ''),
              kodeRuangan: String(r.kodeRuangan || ''),
              namaRuangan: String(r.namaRuangan || ''),
              tipe: String(r.tipe || 'Ruang Sampling & Instalasi Teknis Laboratorium'),
              penanggungJawab: String(r.penanggungJawab || ''),
              kapasitas: Math.max(0, Math.round(Number(r.kapasitas) || 0)),
              kondisi: String(r.kondisi || 'Baik'),
              payload: r,
              updatedAt: now,
            }))
          );
        }

        await tx.delete(sarprasAssets).where(eq(sarprasAssets.userId, userId));
        if (rawSarprasAssets.length > 0) {
          await tx.insert(sarprasAssets).values(
            rawSarprasAssets.map((a: any) => ({
              userId,
              externalId: String(a.id || ''),
              kodeBarang: String(a.kodeBarang || ''),
              namaBarang: String(a.namaBarang || ''),
              kategori: String(a.kategori || ''),
              roomExternalId: String(a.roomId || ''),
              jumlah: Math.max(0, Math.round(Number(a.jumlah) || 0)),
              jumlahDipinjam: Math.max(0, Math.round(Number(a.jumlahDipinjam) || 0)),
              kondisi: String(a.kondisi || 'Baik'),
              tanggalPengadaan: String(a.tanggalPengadaan || ''),
              sumberDana: String(a.sumberDana || ''),
              nomorSeriTipe: a.nomorSeriTipe ? String(a.nomorSeriTipe) : null,
              payload: a,
              updatedAt: now,
            }))
          );
        }

        await tx.delete(sarprasLoans).where(eq(sarprasLoans.userId, userId));
        if (rawSarprasLoans.length > 0) {
          await tx.insert(sarprasLoans).values(
            rawSarprasLoans.map((l: any) => ({
              userId,
              externalId: String(l.id || ''),
              kodeTransaksi: String(l.kodeTransaksi || ''),
              namaPeminjam: String(l.namaPeminjam || ''),
              assetExternalId: String(l.assetId || ''),
              jumlah: Math.max(1, Math.round(Number(l.jumlah) || 1)),
              tanggalPinjam: String(l.tanggalPinjam || ''),
              rencanaKembali: String(l.rencanaKembali || ''),
              status: String(l.status || 'Dipinjam'),
              payload: l,
              updatedAt: now,
            }))
          );
        }

        await tx.delete(sarprasMaintenances).where(eq(sarprasMaintenances.userId, userId));
        if (rawSarprasMaintenances.length > 0) {
          await tx.insert(sarprasMaintenances).values(
            rawSarprasMaintenances.map((m: any) => ({
              userId,
              externalId: String(m.id || ''),
              kodePerawatan: String(m.kodePerawatan || ''),
              assetExternalId: String(m.assetId || ''),
              jenis: String(m.jenis || 'Perawatan Rutin'),
              tanggalJadwal: String(m.tanggalJadwal || ''),
              estimasiBiaya: String(Number(m.estimasiBiaya) || 0),
              status: String(m.status || 'Terjadwal'),
              payload: m,
              updatedAt: now,
            }))
          );
        }

        if (rawSarprasSettings) {
          await tx
            .insert(sarprasSettings)
            .values({
              userId,
              namaInstansi: String(rawSarprasSettings.namaInstansi || 'Instansi'),
              tahunAjaran: String(rawSarprasSettings.tahunAjaran || '2026 / 2027'),
              payload: rawSarprasSettings,
              updatedAt: now,
            })
            .onConflictDoUpdate({
              target: sarprasSettings.userId,
              set: {
                namaInstansi: String(rawSarprasSettings.namaInstansi || 'Instansi'),
                tahunAjaran: String(rawSarprasSettings.tahunAjaran || '2026 / 2027'),
                payload: rawSarprasSettings,
                updatedAt: now,
              },
            });
        }
      }
    });

    return saved;
  } catch (error) {
    console.warn('Database query failed in saveWorkspaceSnapshot — falling back to in-memory store:', error);
    const snapshot: InMemorySnapshot = {
      id: userId,
      userId,
      data,
      device: device || null,
      updatedAt: new Date(),
    };
    memorySnapshots.set(userId, snapshot);
    return snapshot;
  }
}
