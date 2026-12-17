import React, { useMemo, useState } from 'react';
import {
  Plus,
  Wrench,
  Search,
  Edit3,
  Trash2,
  X,
  Check,
  CheckCircle2,
  Clock,
  AlertCircle,
} from 'lucide-react';
import {
  SarprasAsset,
  SarprasMaintenance,
  SarprasMaintenanceStatus,
  SarprasMaintenanceType,
} from '../../types/sarpras';
import { formatRupiah } from '../../utils/helpers';

interface SarprasMaintenanceViewProps {
  maintenances: SarprasMaintenance[];
  assets: SarprasAsset[];
  globalQuery: string;
  onAddMaintenance: (
    data: Omit<SarprasMaintenance, 'id' | 'kodePerawatan' | 'createdAt' | 'updatedAt'>
  ) => { success: boolean; message?: string };
  onUpdateMaintenance: (
    id: string,
    data: Partial<SarprasMaintenance>
  ) => { success: boolean; message?: string };
  onDeleteMaintenance: (id: string) => { success: boolean; message?: string };
}

const MAINTENANCE_TYPES: SarprasMaintenanceType[] = [
  'Perawatan Rutin',
  'Perbaikan Kerusakan',
  'Kalibrasi',
  'Inspeksi',
];

export const SarprasMaintenanceView: React.FC<SarprasMaintenanceViewProps> = ({
  maintenances,
  assets,
  globalQuery,
  onAddMaintenance,
  onUpdateMaintenance,
  onDeleteMaintenance,
}) => {
  const [statusFilter, setStatusFilter] = useState<'ALL' | SarprasMaintenanceStatus>('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<SarprasMaintenance | null>(null);
  const [formError, setFormError] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const todayStr = new Date().toISOString().slice(0, 10);

  const [formData, setFormData] = useState({
    assetId: assets[0]?.id || '',
    jenis: 'Perawatan Rutin' as SarprasMaintenanceType,
    tanggalJadwal: todayStr,
    tanggalSelesai: '',
    teknisiVendor: '',
    deskripsi: '',
    estimasiBiaya: 0,
    biayaRealisasi: 0,
    jadwalBerikutnya: '',
    status: 'Terjadwal' as SarprasMaintenanceStatus,
    pulihkanKondisiBaik: true,
  });

  const getAsset = (id: string) => assets.find((a) => a.id === id);
  const effectiveQuery = (searchTerm || globalQuery).trim().toLowerCase();

  const filtered = useMemo(() => {
    return maintenances.filter((m) => {
      const asset = getAsset(m.assetId);
      const matchesStatus = statusFilter === 'ALL' || m.status === statusFilter;
      const matchesQuery =
        !effectiveQuery ||
        m.kodePerawatan.toLowerCase().includes(effectiveQuery) ||
        m.teknisiVendor.toLowerCase().includes(effectiveQuery) ||
        m.deskripsi.toLowerCase().includes(effectiveQuery) ||
        (asset?.namaBarang || '').toLowerCase().includes(effectiveQuery) ||
        (asset?.kodeBarang || '').toLowerCase().includes(effectiveQuery);
      return matchesStatus && matchesQuery;
    });
  }, [maintenances, assets, statusFilter, effectiveQuery]);

  const totals = useMemo(() => {
    const totalEstimasi = maintenances.reduce((s, m) => s + (Number(m.estimasiBiaya) || 0), 0);
    const totalRealisasi = maintenances.reduce((s, m) => s + (Number(m.biayaRealisasi) || 0), 0);
    const aktif = maintenances.filter((m) => m.status !== 'Selesai').length;
    const selesai = maintenances.filter((m) => m.status === 'Selesai').length;
    return { totalEstimasi, totalRealisasi, aktif, selesai };
  }, [maintenances]);

  const openAddModal = () => {
    setEditingItem(null);
    setFormError('');
    setFormData({
      assetId: assets[0]?.id || '',
      jenis: 'Perawatan Rutin',
      tanggalJadwal: todayStr,
      tanggalSelesai: '',
      teknisiVendor: '',
      deskripsi: '',
      estimasiBiaya: 0,
      biayaRealisasi: 0,
      jadwalBerikutnya: '',
      status: 'Terjadwal',
      pulihkanKondisiBaik: true,
    });
    setIsModalOpen(true);
  };

  const openEditModal = (item: SarprasMaintenance) => {
    setEditingItem(item);
    setFormError('');
    setFormData({
      assetId: item.assetId,
      jenis: item.jenis,
      tanggalJadwal: item.tanggalJadwal,
      tanggalSelesai: item.tanggalSelesai || '',
      teknisiVendor: item.teknisiVendor,
      deskripsi: item.deskripsi,
      estimasiBiaya: item.estimasiBiaya,
      biayaRealisasi: item.biayaRealisasi || 0,
      jadwalBerikutnya: item.jadwalBerikutnya || '',
      status: item.status,
      pulihkanKondisiBaik: Boolean(item.pulihkanKondisiBaik),
    });
    setIsModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!formData.assetId || !formData.teknisiVendor.trim() || !formData.deskripsi.trim()) {
      setFormError('Aset, Teknisi/Vendor, dan Deskripsi pekerjaan wajib diisi.');
      return;
    }

    const payload = {
      ...formData,
      tanggalSelesai: formData.tanggalSelesai || undefined,
      jadwalBerikutnya: formData.jadwalBerikutnya || undefined,
      biayaRealisasi: formData.status === 'Selesai' ? Number(formData.biayaRealisasi) || 0 : undefined,
    };

    if (editingItem) {
      const res = onUpdateMaintenance(editingItem.id, payload);
      if (!res.success) {
        setFormError(res.message || 'Gagal memperbarui catatan.');
        return;
      }
      setFeedback({ type: 'success', text: `Catatan perawatan ${editingItem.kodePerawatan} diperbarui.` });
    } else {
      const res = onAddMaintenance(payload);
      if (!res.success) {
        setFormError(res.message || 'Gagal menambahkan catatan.');
        return;
      }
      setFeedback({ type: 'success', text: 'Catatan perawatan/perbaikan berhasil ditambahkan.' });
    }
    setIsModalOpen(false);
  };

  const handleMarkDone = (item: SarprasMaintenance) => {
    onUpdateMaintenance(item.id, {
      status: 'Selesai',
      tanggalSelesai: todayStr,
      biayaRealisasi: item.biayaRealisasi ?? item.estimasiBiaya,
    });
    setFeedback({
      type: 'success',
      text: `Perawatan ${item.kodePerawatan} ditandai selesai${
        item.pulihkanKondisiBaik ? ' dan kondisi aset dipulihkan menjadi Baik.' : '.'
      }`,
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Perawatan, Perbaikan & Estimasi Biaya
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Rekam jejak pemeliharaan berkala, jadwal servis, vendor teknisi, serta estimasi dan realisasi anggaran
          </p>
        </div>

        <button
          onClick={openAddModal}
          disabled={assets.length === 0}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Catat Perawatan / Servis
        </button>
      </div>

      {/* Cost & Status Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Jadwal / Proses Aktif</p>
          <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-amber-600 dark:text-amber-400">
            {totals.aktif}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Perawatan Selesai</p>
          <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
            {totals.selesai}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Total Estimasi Biaya</p>
          <p className="mt-1 text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {formatRupiah(totals.totalEstimasi)}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Total Biaya Realisasi</p>
          <p className="mt-1 text-xl font-bold font-mono tabular-nums text-blue-600 dark:text-blue-400">
            {formatRupiah(totals.totalRealisasi)}
          </p>
        </div>
      </div>

      {feedback && (
        <div
          className={`px-4 py-2.5 rounded-lg border text-xs flex items-center justify-between gap-3 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
              : 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-800 text-red-800 dark:text-red-200'
          }`}
        >
          <span>{feedback.text}</span>
          <button onClick={() => setFeedback(null)} className="cursor-pointer opacity-70 hover:opacity-100">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Filter & Search */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-950 rounded-lg">
          {(['ALL', 'Terjadwal', 'Dalam Proses', 'Selesai'] as const).map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                statusFilter === st
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {st === 'ALL' ? `Semua (${maintenances.length})` : st}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Cari aset, vendor, kode perawatan..."
            className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
          />
        </div>
      </div>

      {/* Maintenance Log Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700 dark:text-slate-300">
            <thead className="bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-600 dark:text-slate-400">
              <tr>
                <th className="px-4 py-3 whitespace-nowrap">Kode</th>
                <th className="px-4 py-3">Aset & Jenis</th>
                <th className="px-4 py-3">Teknisi / Vendor & Deskripsi</th>
                <th className="px-4 py-3 whitespace-nowrap">Jadwal</th>
                <th className="px-4 py-3 text-right whitespace-nowrap">Estimasi / Realisasi</th>
                <th className="px-4 py-3 whitespace-nowrap">Status</th>
                <th className="px-4 py-3 text-center whitespace-nowrap">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-xs text-slate-500 dark:text-slate-400">
                    Belum ada catatan perawatan yang cocok dengan filter ini.
                  </td>
                </tr>
              ) : (
                filtered.map((item) => {
                  const asset = getAsset(item.assetId);
                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="px-4 py-3 font-mono font-semibold text-blue-600 dark:text-blue-400 whitespace-nowrap tabular-nums">
                        {item.kodePerawatan}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900 dark:text-slate-100">
                          {asset?.namaBarang || 'Aset Dihapus'}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {item.jenis} · {asset?.kodeBarang || '-'}
                        </p>
                      </td>
                      <td className="px-4 py-3 max-w-sm">
                        <p className="font-medium text-slate-800 dark:text-slate-200">
                          {item.teknisiVendor}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">
                          {item.deskripsi}
                        </p>
                      </td>
                      <td className="px-4 py-3 font-mono tabular-nums whitespace-nowrap">
                        <p>{item.tanggalJadwal}</p>
                        {item.jadwalBerikutnya && (
                          <p className="text-[10px] text-slate-500 dark:text-slate-400">
                            Berikutnya: {item.jadwalBerikutnya}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums whitespace-nowrap">
                        <p className="font-semibold text-slate-900 dark:text-slate-100">
                          {formatRupiah(item.estimasiBiaya)}
                        </p>
                        {item.biayaRealisasi !== undefined && (
                          <p className="text-[10px] text-emerald-600 dark:text-emerald-400">
                            Realisasi: {formatRupiah(item.biayaRealisasi)}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        {item.status === 'Selesai' ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Selesai
                          </span>
                        ) : item.status === 'Dalam Proses' ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400">
                            <Wrench className="w-3.5 h-3.5" />
                            Dalam Proses
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-600 dark:text-amber-400">
                            <Clock className="w-3.5 h-3.5" />
                            Terjadwal
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-1">
                          {item.status !== 'Selesai' && (
                            <button
                              onClick={() => handleMarkDone(item)}
                              title="Tandai Selesai"
                              className="p-1.5 rounded-md text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            onClick={() => openEditModal(item)}
                            title="Edit Catatan"
                            className="p-1.5 rounded-md text-slate-400 hover:text-amber-600 dark:hover:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/50 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => {
                              if (window.confirm(`Hapus catatan ${item.kodePerawatan}?`)) {
                                onDeleteMaintenance(item.id);
                              }
                            }}
                            title="Hapus Catatan"
                            className="p-1.5 rounded-md text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Maintenance Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl w-full max-w-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {editingItem ? 'Edit Catatan Perawatan' : 'Catat Jadwal / Riwayat Perawatan'}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4 text-xs max-h-[82vh] overflow-y-auto">
              {formError && (
                <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Aset Terkait
                  </label>
                  <select
                    required
                    value={formData.assetId}
                    onChange={(e) => setFormData({ ...formData, assetId: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  >
                    {assets.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.kodeBarang} · {a.namaBarang} ({a.kondisi})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Jenis Tindakan
                  </label>
                  <select
                    value={formData.jenis}
                    onChange={(e) =>
                      setFormData({ ...formData, jenis: e.target.value as SarprasMaintenanceType })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  >
                    {MAINTENANCE_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Teknisi / Vendor Pelaksana
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.teknisiVendor}
                    onChange={(e) => setFormData({ ...formData, teknisiVendor: e.target.value })}
                    placeholder="Tim IT / CV. Mitra Teknik"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Status Pengerjaan
                  </label>
                  <select
                    value={formData.status}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        status: e.target.value as SarprasMaintenanceStatus,
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  >
                    <option value="Terjadwal">Terjadwal</option>
                    <option value="Dalam Proses">Dalam Proses</option>
                    <option value="Selesai">Selesai</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Tanggal Jadwal
                  </label>
                  <input
                    type="date"
                    required
                    value={formData.tanggalJadwal}
                    onChange={(e) => setFormData({ ...formData, tanggalJadwal: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Estimasi Biaya (Rp)
                  </label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={formData.estimasiBiaya}
                    onChange={(e) =>
                      setFormData({ ...formData, estimasiBiaya: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Jadwal Rutin Berikutnya
                  </label>
                  <input
                    type="date"
                    value={formData.jadwalBerikutnya}
                    onChange={(e) =>
                      setFormData({ ...formData, jadwalBerikutnya: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-mono"
                  />
                </div>
              </div>

              {formData.status === 'Selesai' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Tanggal Selesai
                    </label>
                    <input
                      type="date"
                      value={formData.tanggalSelesai || todayStr}
                      onChange={(e) => setFormData({ ...formData, tanggalSelesai: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Biaya Realisasi (Rp)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={formData.biayaRealisasi}
                      onChange={(e) =>
                        setFormData({ ...formData, biayaRealisasi: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-mono tabular-nums"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Deskripsi Pekerjaan / Keluhan
                </label>
                <textarea
                  rows={3}
                  required
                  value={formData.deskripsi}
                  onChange={(e) => setFormData({ ...formData, deskripsi: e.target.value })}
                  placeholder="Rincian tindakan perbaikan atau servis yang dibutuhkan..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>

              <label className="flex items-center gap-2 text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.pulihkanKondisiBaik}
                  onChange={(e) =>
                    setFormData({ ...formData, pulihkanKondisiBaik: e.target.checked })
                  }
                  className="rounded border-slate-300 dark:border-slate-700"
                />
                <span>Otomatis pulihkan kondisi aset menjadi &quot;Baik&quot; saat status Selesai</span>
              </label>

              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  Simpan Catatan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
