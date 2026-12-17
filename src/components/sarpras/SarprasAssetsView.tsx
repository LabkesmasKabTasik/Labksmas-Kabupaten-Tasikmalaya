import React, { useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  Plus,
  Search,
  Download,
  Upload,
  Printer,
  Edit3,
  Trash2,
  X,
  Check,
  FileSpreadsheet,
  AlertCircle,
  RotateCcw,
} from 'lucide-react';
import { SarprasAsset, SarprasAssetCondition, SarprasRoom, SarprasSettings } from '../../types/sarpras';
import { SARPRAS_CATEGORIES, SARPRAS_FUNDING_SOURCES } from '../../data/sarprasInitialData';
import { formatRupiah } from '../../utils/helpers';
import { SarprasBarcodePrintModal } from './SarprasBarcodePrintModal';

interface SarprasAssetsViewProps {
  assets: SarprasAsset[];
  rooms: SarprasRoom[];
  settings: SarprasSettings;
  globalQuery: string;
  onAddAsset: (
    data: Omit<SarprasAsset, 'id' | 'jumlahDipinjam' | 'createdAt' | 'updatedAt'>
  ) => { success: boolean; message?: string };
  onUpdateAsset: (id: string, data: Partial<SarprasAsset>) => { success: boolean; message?: string };
  onDeleteAsset: (id: string) => { success: boolean; message?: string };
  onImportAssets: (
    rows: Array<Omit<SarprasAsset, 'id' | 'jumlahDipinjam' | 'createdAt' | 'updatedAt'>>
  ) => { success: boolean; importedCount: number; message: string };
}

export const SarprasAssetsView: React.FC<SarprasAssetsViewProps> = ({
  assets,
  rooms,
  settings,
  globalQuery,
  onAddAsset,
  onUpdateAsset,
  onDeleteAsset,
  onImportAssets,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [conditionFilter, setConditionFilter] = useState('ALL');
  const [roomFilter, setRoomFilter] = useState('ALL');

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [printAssets, setPrintAssets] = useState<SarprasAsset[]>([]);
  const [isPrintOpen, setIsPrintOpen] = useState(false);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAsset, setEditingAsset] = useState<SarprasAsset | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [formError, setFormError] = useState('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [formData, setFormData] = useState({
    kodeBarang: '',
    namaBarang: '',
    kategori: SARPRAS_CATEGORIES[0],
    roomId: rooms[0]?.id || '',
    jumlah: 1,
    kondisi: 'Baik' as SarprasAssetCondition,
    tanggalPengadaan: new Date().toISOString().slice(0, 10),
    sumberDana: SARPRAS_FUNDING_SOURCES[0],
    nomorSeriTipe: '',
    merkTipe: '',
    hargaSatuan: 0,
    catatan: '',
  });

  const effectiveQuery = (searchTerm || globalQuery).trim().toLowerCase();

  const getRoomName = (roomId: string) =>
    rooms.find((r) => r.id === roomId)?.namaRuangan || 'Belum Ditetapkan';

  const filteredAssets = useMemo(() => {
    return assets.filter((asset) => {
      const roomName = getRoomName(asset.roomId).toLowerCase();
      const matchesQuery =
        !effectiveQuery ||
        asset.kodeBarang.toLowerCase().includes(effectiveQuery) ||
        asset.namaBarang.toLowerCase().includes(effectiveQuery) ||
        asset.kategori.toLowerCase().includes(effectiveQuery) ||
        asset.sumberDana.toLowerCase().includes(effectiveQuery) ||
        roomName.includes(effectiveQuery) ||
        (asset.nomorSeriTipe || '').toLowerCase().includes(effectiveQuery) ||
        (asset.merkTipe || '').toLowerCase().includes(effectiveQuery);

      const matchesCategory = categoryFilter === 'ALL' || asset.kategori === categoryFilter;
      const matchesCondition = conditionFilter === 'ALL' || asset.kondisi === conditionFilter;
      const matchesRoom = roomFilter === 'ALL' || asset.roomId === roomFilter;
      return matchesQuery && matchesCategory && matchesCondition && matchesRoom;
    });
  }, [assets, rooms, effectiveQuery, categoryFilter, conditionFilter, roomFilter]);

  const categoriesList = useMemo(() => {
    const set = new Set<string>(SARPRAS_CATEGORIES);
    assets.forEach((a) => set.add(a.kategori));
    return Array.from(set);
  }, [assets]);

  const openAddModal = () => {
    setEditingAsset(null);
    setFormError('');
    setFormData({
      kodeBarang: `SRP-AST-${String(assets.length + 1).padStart(3, '0')}`,
      namaBarang: '',
      kategori: SARPRAS_CATEGORIES[0],
      roomId: rooms[0]?.id || '',
      jumlah: 1,
      kondisi: 'Baik',
      tanggalPengadaan: new Date().toISOString().slice(0, 10),
      sumberDana: SARPRAS_FUNDING_SOURCES[0],
      nomorSeriTipe: '',
      merkTipe: '',
      hargaSatuan: 0,
      catatan: '',
    });
    setIsModalOpen(true);
  };

  const openEditModal = (asset: SarprasAsset) => {
    setEditingAsset(asset);
    setFormError('');
    setFormData({
      kodeBarang: asset.kodeBarang,
      namaBarang: asset.namaBarang,
      kategori:
        asset.kategori === 'Sarana Pembelajaran' || asset.kategori === 'Alat Olahraga & Seni'
          ? SARPRAS_CATEGORIES[0]
          : asset.kategori,
      roomId: asset.roomId,
      jumlah: asset.jumlah,
      kondisi: asset.kondisi,
      tanggalPengadaan: asset.tanggalPengadaan,
      sumberDana: SARPRAS_FUNDING_SOURCES.includes(asset.sumberDana)
        ? asset.sumberDana
        : SARPRAS_FUNDING_SOURCES[0],
      nomorSeriTipe: asset.nomorSeriTipe || '',
      merkTipe: asset.merkTipe || '',
      hargaSatuan: asset.hargaSatuan || 0,
      catatan: asset.catatan || '',
    });
    setIsModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!formData.kodeBarang.trim() || !formData.namaBarang.trim()) {
      setFormError('Kode Barang dan Nama Barang wajib diisi.');
      return;
    }

    if (editingAsset) {
      const res = onUpdateAsset(editingAsset.id, formData);
      if (!res.success) {
        setFormError(res.message || 'Gagal memperbarui aset.');
        return;
      }
      setFeedback({ type: 'success', text: `Aset "${formData.namaBarang}" berhasil diperbarui.` });
    } else {
      const res = onAddAsset(formData);
      if (!res.success) {
        setFormError(res.message || 'Gagal menambahkan aset.');
        return;
      }
      setFeedback({ type: 'success', text: `Aset "${formData.namaBarang}" berhasil ditambahkan.` });
    }
    setIsModalOpen(false);
  };

  const handleDelete = (asset: SarprasAsset) => {
    if (!window.confirm(`Hapus aset "${asset.namaBarang}" (${asset.kodeBarang})?`)) return;
    const res = onDeleteAsset(asset.id);
    if (!res.success) {
      setFeedback({ type: 'error', text: res.message || 'Gagal menghapus aset.' });
      return;
    }
    setSelectedIds((prev) => prev.filter((id) => id !== asset.id));
    setFeedback({ type: 'success', text: `Aset ${asset.kodeBarang} telah dihapus.` });
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === filteredAssets.length && filteredAssets.length > 0) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredAssets.map((a) => a.id));
    }
  };

  const toggleSelectRow = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handlePrintSelected = (singleAsset?: SarprasAsset) => {
    const targets = singleAsset
      ? [singleAsset]
      : selectedIds.length > 0
      ? assets.filter((a) => selectedIds.includes(a.id))
      : filteredAssets;

    if (!targets.length) {
      setFeedback({ type: 'error', text: 'Pilih minimal satu aset untuk dicetak labelnya.' });
      return;
    }
    setPrintAssets(targets);
    setIsPrintOpen(true);
  };

  const buildExportRows = () =>
    filteredAssets.map((a) => ({
      'Kode Barang': a.kodeBarang,
      'Nama Barang': a.namaBarang,
      Kategori: a.kategori,
      'Ruangan / Lokasi': getRoomName(a.roomId),
      'Jumlah Tersedia': a.jumlah,
      'Sedang Dipinjam': a.jumlahDipinjam,
      Kondisi: a.kondisi,
      'Tanggal Pengadaan': a.tanggalPengadaan,
      'Sumber Dana': a.sumberDana,
      'Nomor Seri / Tipe': a.nomorSeriTipe || '-',
      'Merk / Tipe': a.merkTipe || '-',
      'Harga Satuan': a.hargaSatuan || 0,
      Catatan: a.catatan || '',
    }));

  const handleExportExcel = () => {
    const ws = XLSX.utils.json_to_sheet(buildExportRows());
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Data Aset Sarpras');
    XLSX.writeFile(wb, `Sarpras_Data_Aset_${new Date().toISOString().slice(0, 10)}.xlsx`);
    setFeedback({ type: 'success', text: 'Data aset berhasil diekspor ke Excel (.xlsx).' });
  };

  const handleExportCSV = () => {
    const ws = XLSX.utils.json_to_sheet(buildExportRows());
    const csv = XLSX.utils.sheet_to_csv(ws);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Sarpras_Data_Aset_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setFeedback({ type: 'success', text: 'Data aset berhasil diekspor ke CSV.' });
  };

  const handleDownloadTemplate = () => {
    const sample = [
      {
        kode_barang: 'SRP-ELK-099',
        nama_barang: 'Papan Tulis Interaktif 65 Inch',
        kategori: 'Elektronik & IT',
        ruangan: rooms[0]?.namaRuangan || 'Laboratorium Komputer Terpadu',
        jumlah: 2,
        kondisi: 'Baik',
        tanggal_pengadaan: new Date().toISOString().slice(0, 10),
        sumber_dana: SARPRAS_FUNDING_SOURCES[0],
        nomor_seri_tipe: 'SN-VB65-2026-001',
        merk_tipe: 'ViewSonic ViewBoard',
        harga_satuan: 22000000,
      },
    ];
    const ws = XLSX.utils.json_to_sheet(sample);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Template Import Aset');
    XLSX.writeFile(wb, 'Template_Import_Aset_Sarpras.xlsx');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(buf, { type: 'array' });
      const firstSheet = wb.Sheets[wb.SheetNames[0]];
      const rawRows = XLSX.utils.sheet_to_json<Record<string, any>>(firstSheet, { defval: '' });

      const mapped = rawRows
        .map((r) => {
          const code = String(
            r.kode_barang || r['Kode Barang'] || r.kodeBarang || r.Kode || ''
          ).trim();
          const name = String(
            r.nama_barang || r['Nama Barang'] || r.namaBarang || r.Nama || ''
          ).trim();
          if (!code || !name) return null;

          const roomLabel = String(
            r.ruangan || r['Ruangan / Lokasi'] || r['Ruangan/Lokasi'] || r.Lokasi || ''
          )
            .trim()
            .toLowerCase();
          const matchedRoom =
            rooms.find(
              (rm) =>
                rm.namaRuangan.toLowerCase() === roomLabel ||
                rm.kodeRuangan.toLowerCase() === roomLabel
            ) || rooms[0];

          const rawCond = String(r.kondisi || r.Kondisi || 'Baik').trim();
          const kondisi: SarprasAssetCondition =
            rawCond === 'Rusak Ringan' || rawCond === 'Rusak Berat' ? rawCond : 'Baik';

          return {
            kodeBarang: code,
            namaBarang: name,
            kategori: String(r.kategori || r.Kategori || SARPRAS_CATEGORIES[0]).trim(),
            roomId: matchedRoom?.id || '',
            jumlah: Math.max(1, Number(r.jumlah || r['Jumlah Tersedia'] || r.Jumlah || 1)),
            kondisi,
            tanggalPengadaan: String(
              r.tanggal_pengadaan || r['Tanggal Pengadaan'] || new Date().toISOString().slice(0, 10)
            ).slice(0, 10),
            sumberDana: String(
              r.sumber_dana || r['Sumber Dana'] || SARPRAS_FUNDING_SOURCES[0]
            ).trim(),
            nomorSeriTipe: String(
              r.nomor_seri_tipe || r['Nomor Seri / Tipe'] || r['Nomor Seri Tipe'] || ''
            ).trim(),
            merkTipe: String(r.merk_tipe || r['Merk / Tipe'] || '').trim(),
            hargaSatuan: Number(r.harga_satuan || r['Harga Satuan'] || 0) || 0,
            catatan: String(r.catatan || r.Catatan || '').trim(),
          };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null);

      const res = onImportAssets(mapped);
      setFeedback({ type: res.success ? 'success' : 'error', text: res.message });
    } catch {
      setFeedback({ type: 'error', text: 'Gagal membaca berkas CSV/Excel. Periksa format berkas.' });
    } finally {
      e.target.value = '';
    }
  };

  const renderConditionLabel = (kondisi: SarprasAssetCondition) => {
    if (kondisi === 'Baik') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 dark:bg-emerald-400" />
          Baik
        </span>
      );
    }
    if (kondisi === 'Rusak Ringan') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-400">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-600 dark:bg-amber-400" />
          Rusak Ringan
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700 dark:text-red-400">
        <span className="w-1.5 h-1.5 rounded-full bg-red-600 dark:bg-red-400" />
        Rusak Berat
      </span>
    );
  };

  return (
    <div className="space-y-5">
      {/* Header & Action Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Manajemen Data Aset
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {filteredAssets.length} dari {assets.length} aset ditampilkan · Ekspor, impor, dan cetak barcode label siap tempel
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={handleImportFile}
            className="hidden"
          />
          <button
            onClick={handleDownloadTemplate}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            Template
          </button>
          <button
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            Impor CSV/Excel
          </button>
          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            CSV
          </button>
          <button
            onClick={handleExportExcel}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Excel
          </button>
          <button
            onClick={() => handlePrintSelected()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            {selectedIds.length > 0 ? `Cetak Label (${selectedIds.length})` : 'Cetak Label'}
          </button>
          <button
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Tambah Aset
          </button>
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

      {/* Search & Filter Toolbar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
        <div className="md:col-span-4 relative">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Cari kode barang, nama, sumber dana..."
            className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
          />
        </div>
        <div className="md:col-span-3">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
          >
            <option value="ALL">Semua Kategori</option>
            {categoriesList.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
        <div className="md:col-span-2">
          <select
            value={conditionFilter}
            onChange={(e) => setConditionFilter(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
          >
            <option value="ALL">Semua Kondisi</option>
            <option value="Baik">Baik</option>
            <option value="Rusak Ringan">Rusak Ringan</option>
            <option value="Rusak Berat">Rusak Berat</option>
          </select>
        </div>
        <div className="md:col-span-2">
          <select
            value={roomFilter}
            onChange={(e) => setRoomFilter(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
          >
            <option value="ALL">Semua Ruangan</option>
            {rooms.map((rm) => (
              <option key={rm.id} value={rm.id}>
                {rm.namaRuangan}
              </option>
            ))}
          </select>
        </div>
        <div className="md:col-span-1 flex justify-end">
          <button
            type="button"
            onClick={() => {
              setSearchTerm('');
              setCategoryFilter('ALL');
              setConditionFilter('ALL');
              setRoomFilter('ALL');
            }}
            title="Reset filter"
            className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Data Grid Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700 dark:text-slate-300">
            <thead className="bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-600 dark:text-slate-400">
              <tr>
                <th className="px-3.5 py-3 w-9">
                  <input
                    type="checkbox"
                    checked={filteredAssets.length > 0 && selectedIds.length === filteredAssets.length}
                    onChange={toggleSelectAll}
                    aria-label="Pilih semua aset"
                    className="rounded border-slate-300 dark:border-slate-700"
                  />
                </th>
                <th className="px-3.5 py-3 whitespace-nowrap">Kode Barang</th>
                <th className="px-3.5 py-3">Nama Barang</th>
                <th className="px-3.5 py-3 whitespace-nowrap">No. Seri / Tipe</th>
                <th className="px-3.5 py-3">Kategori</th>
                <th className="px-3.5 py-3">Ruangan / Lokasi</th>
                <th className="px-3.5 py-3 text-right whitespace-nowrap">Jumlah</th>
                <th className="px-3.5 py-3 whitespace-nowrap">Kondisi</th>
                <th className="px-3.5 py-3 whitespace-nowrap">Tgl Pengadaan</th>
                <th className="px-3.5 py-3">Sumber Dana</th>
                <th className="px-3.5 py-3 text-center whitespace-nowrap">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredAssets.length === 0 ? (
                <tr>
                  <td colSpan={11} className="px-4 py-12 text-center text-xs text-slate-500 dark:text-slate-400">
                    Tidak ada aset yang cocok dengan filter pencarian.
                  </td>
                </tr>
              ) : (
                filteredAssets.map((asset) => (
                  <tr
                    key={asset.id}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="px-3.5 py-3">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(asset.id)}
                        onChange={() => toggleSelectRow(asset.id)}
                        aria-label={`Pilih ${asset.namaBarang}`}
                        className="rounded border-slate-300 dark:border-slate-700"
                      />
                    </td>
                    <td className="px-3.5 py-3 font-mono font-semibold text-blue-600 dark:text-blue-400 whitespace-nowrap tabular-nums">
                      {asset.kodeBarang}
                    </td>
                    <td className="px-3.5 py-3">
                      <p className="font-semibold text-slate-900 dark:text-slate-100">
                        {asset.namaBarang}
                      </p>
                      {(asset.merkTipe || asset.hargaSatuan) && (
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                          {asset.merkTipe || 'Standar'}
                          {asset.hargaSatuan ? ` · ${formatRupiah(asset.hargaSatuan)}` : ''}
                        </p>
                      )}
                    </td>
                    <td className="px-3.5 py-3 font-mono text-[11px] text-slate-700 dark:text-slate-300 whitespace-nowrap">
                      {asset.nomorSeriTipe || '-'}
                    </td>
                    <td className="px-3.5 py-3 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {asset.kategori}
                    </td>
                    <td className="px-3.5 py-3 text-slate-700 dark:text-slate-200">
                      {getRoomName(asset.roomId)}
                    </td>
                    <td className="px-3.5 py-3 text-right font-mono tabular-nums whitespace-nowrap">
                      <span className="font-bold text-slate-900 dark:text-slate-100">
                        {asset.jumlah}
                      </span>
                      {asset.jumlahDipinjam > 0 && (
                        <span className="block text-[10px] text-indigo-600 dark:text-indigo-400">
                          +{asset.jumlahDipinjam} dipinjam
                        </span>
                      )}
                    </td>
                    <td className="px-3.5 py-3 whitespace-nowrap">{renderConditionLabel(asset.kondisi)}</td>
                    <td className="px-3.5 py-3 font-mono tabular-nums text-slate-600 dark:text-slate-400 whitespace-nowrap">
                      {asset.tanggalPengadaan}
                    </td>
                    <td className="px-3.5 py-3 text-slate-600 dark:text-slate-300">
                      {asset.sumberDana}
                    </td>
                    <td className="px-3.5 py-3">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          onClick={() => handlePrintSelected(asset)}
                          title="Cetak Label Barcode"
                          className="p-1.5 rounded-md text-slate-500 hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/50 transition-colors cursor-pointer"
                        >
                          <Printer className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => openEditModal(asset)}
                          title="Edit Aset"
                          className="p-1.5 rounded-md text-slate-500 hover:text-amber-600 dark:text-slate-400 dark:hover:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/50 transition-colors cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDelete(asset)}
                          title="Hapus Aset"
                          className="p-1.5 rounded-md text-slate-500 hover:text-red-600 dark:text-slate-400 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Asset Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl w-full max-w-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {editingAsset ? 'Edit Data Aset Sarpras' : 'Tambah Aset Sarpras Baru'}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4 text-xs max-h-[80vh] overflow-y-auto">
              {formError && (
                <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Kode Barang
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.kodeBarang}
                    onChange={(e) => setFormData({ ...formData, kodeBarang: e.target.value })}
                    placeholder="SRP-ELK-004"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-mono uppercase"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Nama Barang
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.namaBarang}
                    onChange={(e) => setFormData({ ...formData, namaBarang: e.target.value })}
                    placeholder="Laptop Laboratorium"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Kategori
                  </label>
                  <select
                    value={formData.kategori}
                    onChange={(e) => setFormData({ ...formData, kategori: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  >
                    {categoriesList.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Ruangan / Lokasi
                  </label>
                  <select
                    value={formData.roomId}
                    onChange={(e) => setFormData({ ...formData, roomId: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  >
                    <option value="">-- Pilih Ruangan --</option>
                    {rooms.map((rm) => (
                      <option key={rm.id} value={rm.id}>
                        {rm.kodeRuangan} · {rm.namaRuangan}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Jumlah Tersedia
                  </label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={formData.jumlah}
                    onChange={(e) => setFormData({ ...formData, jumlah: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Kondisi
                  </label>
                  <select
                    value={formData.kondisi}
                    onChange={(e) =>
                      setFormData({ ...formData, kondisi: e.target.value as SarprasAssetCondition })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  >
                    <option value="Baik">Baik</option>
                    <option value="Rusak Ringan">Rusak Ringan</option>
                    <option value="Rusak Berat">Rusak Berat</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Tanggal Pengadaan
                  </label>
                  <input
                    type="date"
                    required
                    value={formData.tanggalPengadaan}
                    onChange={(e) => setFormData({ ...formData, tanggalPengadaan: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Nomor Seri / Tipe
                  </label>
                  <input
                    type="text"
                    value={formData.nomorSeriTipe}
                    onChange={(e) => setFormData({ ...formData, nomorSeriTipe: e.target.value })}
                    placeholder="Contoh: SN-2026-001 / Tipe Pro"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Merk / Tipe
                  </label>
                  <input
                    type="text"
                    value={formData.merkTipe}
                    onChange={(e) => setFormData({ ...formData, merkTipe: e.target.value })}
                    placeholder="Opsional"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Sumber Dana
                  </label>
                  <select
                    value={formData.sumberDana}
                    onChange={(e) => setFormData({ ...formData, sumberDana: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  >
                    {SARPRAS_FUNDING_SOURCES.map((src) => (
                      <option key={src} value={src}>
                        {src}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Harga Satuan (Rp)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={formData.hargaSatuan}
                    onChange={(e) =>
                      setFormData({ ...formData, hargaSatuan: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-mono tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Catatan / Spesifikasi
                </label>
                <textarea
                  rows={2}
                  value={formData.catatan}
                  onChange={(e) => setFormData({ ...formData, catatan: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>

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
                  Simpan Aset
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Printable Barcode Modal */}
      <SarprasBarcodePrintModal
        isOpen={isPrintOpen}
        onClose={() => setIsPrintOpen(false)}
        assets={printAssets}
        rooms={rooms}
        settings={settings}
      />
    </div>
  );
};
