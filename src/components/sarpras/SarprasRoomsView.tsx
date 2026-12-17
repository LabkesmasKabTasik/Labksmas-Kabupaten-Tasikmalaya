import React, { useMemo, useState } from 'react';
import {
  DoorOpen,
  Plus,
  Edit3,
  Trash2,
  Users,
  Boxes,
  X,
  Check,
  AlertCircle,
  Search,
  ChevronRight,
} from 'lucide-react';
import { SarprasAsset, SarprasRoom, SarprasRoomType } from '../../types/sarpras';
import { SARPRAS_ROOM_TYPES } from '../../data/sarprasInitialData';

interface SarprasRoomsViewProps {
  rooms: SarprasRoom[];
  assets: SarprasAsset[];
  globalQuery: string;
  onAddRoom: (
    data: Omit<SarprasRoom, 'id' | 'createdAt' | 'updatedAt'>
  ) => { success: boolean; message?: string };
  onUpdateRoom: (id: string, data: Partial<SarprasRoom>) => { success: boolean; message?: string };
  onDeleteRoom: (id: string) => { success: boolean; message?: string };
}

export const SarprasRoomsView: React.FC<SarprasRoomsViewProps> = ({
  rooms,
  assets,
  globalQuery,
  onAddRoom,
  onUpdateRoom,
  onDeleteRoom,
}) => {
  const [typeFilter, setTypeFilter] = useState<'ALL' | SarprasRoomType>('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(rooms[0]?.id || null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState<SarprasRoom | null>(null);
  const [formError, setFormError] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [formData, setFormData] = useState({
    kodeRuangan: '',
    namaRuangan: '',
    tipe: SARPRAS_ROOM_TYPES[0] as SarprasRoomType,
    penanggungJawab: '',
    nipPenanggungJawab: '',
    kapasitas: 32,
    lantaiGedung: '',
    kondisi: 'Baik' as 'Baik' | 'Perlu Perbaikan',
    keterangan: '',
  });

  const effectiveQuery = (searchTerm || globalQuery).trim().toLowerCase();

  const filteredRooms = useMemo(() => {
    return rooms.filter((r) => {
      const matchesType = typeFilter === 'ALL' || r.tipe === typeFilter;
      const matchesQuery =
        !effectiveQuery ||
        r.kodeRuangan.toLowerCase().includes(effectiveQuery) ||
        r.namaRuangan.toLowerCase().includes(effectiveQuery) ||
        r.penanggungJawab.toLowerCase().includes(effectiveQuery) ||
        r.tipe.toLowerCase().includes(effectiveQuery);
      return matchesType && matchesQuery;
    });
  }, [rooms, typeFilter, effectiveQuery]);

  const activeRoom = rooms.find((r) => r.id === selectedRoomId) || filteredRooms[0] || null;
  const assetsInActiveRoom = activeRoom
    ? assets.filter((a) => a.roomId === activeRoom.id)
    : [];

  const openAddModal = () => {
    setEditingRoom(null);
    setFormError('');
    setFormData({
      kodeRuangan: `R-RNG-${String(rooms.length + 1).padStart(2, '0')}`,
      namaRuangan: '',
      tipe: SARPRAS_ROOM_TYPES[0],
      penanggungJawab: '',
      nipPenanggungJawab: '',
      kapasitas: 32,
      lantaiGedung: 'Gedung Utama · Lantai 1',
      kondisi: 'Baik',
      keterangan: '',
    });
    setIsModalOpen(true);
  };

  const openEditModal = (room: SarprasRoom) => {
    setEditingRoom(room);
    setFormError('');
    setFormData({
      kodeRuangan: room.kodeRuangan,
      namaRuangan: room.namaRuangan,
      tipe: room.tipe,
      penanggungJawab: room.penanggungJawab,
      nipPenanggungJawab: room.nipPenanggungJawab || '',
      kapasitas: room.kapasitas,
      lantaiGedung: room.lantaiGedung || '',
      kondisi: room.kondisi,
      keterangan: room.keterangan || '',
    });
    setIsModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!formData.kodeRuangan.trim() || !formData.namaRuangan.trim() || !formData.penanggungJawab.trim()) {
      setFormError('Kode Ruangan, Nama Ruangan, dan Penanggung Jawab wajib diisi.');
      return;
    }

    if (editingRoom) {
      const res = onUpdateRoom(editingRoom.id, formData);
      if (!res.success) {
        setFormError(res.message || 'Gagal memperbarui ruangan.');
        return;
      }
      setFeedback({ type: 'success', text: `Ruangan "${formData.namaRuangan}" diperbarui.` });
    } else {
      const res = onAddRoom(formData);
      if (!res.success) {
        setFormError(res.message || 'Gagal menambah ruangan.');
        return;
      }
      setFeedback({ type: 'success', text: `Ruangan "${formData.namaRuangan}" ditambahkan.` });
    }
    setIsModalOpen(false);
  };

  const handleDelete = (room: SarprasRoom) => {
    if (!window.confirm(`Hapus ruangan "${room.namaRuangan}"?`)) return;
    const res = onDeleteRoom(room.id);
    if (!res.success) {
      setFeedback({ type: 'error', text: res.message || 'Gagal menghapus ruangan.' });
      return;
    }
    if (selectedRoomId === room.id) {
      setSelectedRoomId(null);
    }
    setFeedback({ type: 'success', text: `Ruangan ${room.kodeRuangan} dihapus.` });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Manajemen Ruangan & Kapasitas
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Katalog ruang sampling & instalasi teknis laboratorium, utilitas & penunjang, sterilisasi, media & logistik, serta area administrasi & penerimaan
          </p>
        </div>

        <button
          onClick={openAddModal}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Tambah Ruangan
        </button>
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

      {/* Segmented Type Filter + Search */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-950 rounded-lg">
          <button
            onClick={() => setTypeFilter('ALL')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              typeFilter === 'ALL'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            Semua ({rooms.length})
          </button>
          {SARPRAS_ROOM_TYPES.map((t) => {
            const count = rooms.filter((r) => r.tipe === t).length;
            return (
              <button
                key={t}
                onClick={() => setTypeFilter(t)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  typeFilter === t
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {t} ({count})
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Cari ruang atau penanggung jawab..."
            className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
          />
        </div>
      </div>

      {/* Split View: Room List + Selected Room Asset Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Room Catalog */}
        <div className="lg:col-span-7 space-y-3">
          {filteredRooms.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center text-xs text-slate-500 dark:text-slate-400">
              Belum ada ruangan pada kategori ini.
            </div>
          ) : (
            filteredRooms.map((room) => {
              const roomAssets = assets.filter((a) => a.roomId === room.id);
              const totalUnits = roomAssets.reduce((s, a) => s + a.jumlah + a.jumlahDipinjam, 0);
              const isSelected = activeRoom?.id === room.id;
              return (
                <div
                  key={room.id}
                  onClick={() => setSelectedRoomId(room.id)}
                  className={`bg-white dark:bg-slate-900 border rounded-xl p-4 transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-blue-500 dark:border-blue-500 ring-2 ring-blue-500/15'
                      : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-mono font-semibold text-blue-600 dark:text-blue-400">
                          {room.kodeRuangan}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{room.tipe}</span>
                        {room.lantaiGedung && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{room.lantaiGedung}</span>
                          </>
                        )}
                      </div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-1">
                        {room.namaRuangan}
                      </h3>
                    </div>

                    <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => openEditModal(room)}
                        title="Edit Ruangan"
                        className="p-1.5 rounded-md text-slate-400 hover:text-amber-600 dark:hover:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/50 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete(room)}
                        title="Hapus Ruangan"
                        className="p-1.5 rounded-md text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div className="flex flex-wrap items-center gap-4 text-slate-600 dark:text-slate-400">
                      <span>
                        PJ: <strong className="text-slate-800 dark:text-slate-200">{room.penanggungJawab}</strong>
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                        <Users className="w-3.5 h-3.5" />
                        Kapasitas {room.kapasitas}
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                        <Boxes className="w-3.5 h-3.5" />
                        {roomAssets.length} jenis ({totalUnits} unit)
                      </span>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1 text-[11px] font-semibold ${
                        room.kondisi === 'Baik'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-amber-600 dark:text-amber-400'
                      }`}
                    >
                      {room.kondisi}
                      <ChevronRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Active Room Assets Panel */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sticky top-20">
          {!activeRoom ? (
            <div className="py-10 text-center text-xs text-slate-500 dark:text-slate-400">
              Pilih ruangan untuk melihat daftar aset di dalamnya.
            </div>
          ) : (
            <div className="space-y-4">
              <div className="pb-3 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-blue-600 dark:text-blue-400">
                    {activeRoom.kodeRuangan} · {activeRoom.tipe}
                  </span>
                  <span
                    className={`text-xs font-semibold ${
                      activeRoom.kondisi === 'Baik'
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-amber-600 dark:text-amber-400'
                    }`}
                  >
                    {activeRoom.kondisi}
                  </span>
                </div>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 mt-1">
                  {activeRoom.namaRuangan}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Penanggung Jawab: {activeRoom.penanggungJawab}
                  {activeRoom.nipPenanggungJawab ? ` (NIP ${activeRoom.nipPenanggungJawab})` : ''}
                </p>
                {activeRoom.keterangan && (
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-2">
                    {activeRoom.keterangan}
                  </p>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    Daftar Aset di Ruangan Ini ({assetsInActiveRoom.length})
                  </h4>
                  <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    {assetsInActiveRoom.reduce((s, a) => s + a.jumlah + a.jumlahDipinjam, 0)} unit
                  </span>
                </div>

                {assetsInActiveRoom.length === 0 ? (
                  <div className="py-8 text-center text-xs text-slate-500 dark:text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-lg">
                    Belum ada aset yang ditempatkan di ruangan ini.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-96 overflow-y-auto">
                    {assetsInActiveRoom.map((ast) => (
                      <div key={ast.id} className="py-2.5 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                            {ast.namaBarang}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                            {ast.kodeBarang} · {ast.kategori}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-xs font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                            {ast.jumlah} unit
                          </p>
                          <p
                            className={`text-[11px] font-medium ${
                              ast.kondisi === 'Baik'
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : ast.kondisi === 'Rusak Ringan'
                                ? 'text-amber-600 dark:text-amber-400'
                                : 'text-red-600 dark:text-red-400'
                            }`}
                          >
                            {ast.kondisi}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Add / Edit Room Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl w-full max-w-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <DoorOpen className="w-4 h-4 text-blue-600" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {editingRoom ? 'Edit Data Ruangan' : 'Tambah Ruangan Baru'}
                </h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4 text-xs">
              {formError && (
                <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Kode Ruangan
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.kodeRuangan}
                    onChange={(e) => setFormData({ ...formData, kodeRuangan: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-mono uppercase"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Jenis Ruangan
                  </label>
                  <select
                    value={formData.tipe}
                    onChange={(e) =>
                      setFormData({ ...formData, tipe: e.target.value as SarprasRoomType })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  >
                    {SARPRAS_ROOM_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Nama Ruangan
                </label>
                <input
                  type="text"
                  required
                  value={formData.namaRuangan}
                  onChange={(e) => setFormData({ ...formData, namaRuangan: e.target.value })}
                  placeholder="Misal: Ruang Sampling / Laboratorium Mikrobiologi"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Penanggung Jawab (PIC)
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.penanggungJawab}
                    onChange={(e) => setFormData({ ...formData, penanggungJawab: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Kapasitas (Orang)
                  </label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={formData.kapasitas}
                    onChange={(e) => setFormData({ ...formData, kapasitas: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-mono tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Lokasi Gedung / Lantai
                  </label>
                  <input
                    type="text"
                    value={formData.lantaiGedung}
                    onChange={(e) => setFormData({ ...formData, lantaiGedung: e.target.value })}
                    placeholder="Gedung A · Lantai 2"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Kondisi Fisik Ruangan
                  </label>
                  <select
                    value={formData.kondisi}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        kondisi: e.target.value as 'Baik' | 'Perlu Perbaikan',
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  >
                    <option value="Baik">Baik</option>
                    <option value="Perlu Perbaikan">Perlu Perbaikan</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Keterangan
                </label>
                <textarea
                  rows={2}
                  value={formData.keterangan}
                  onChange={(e) => setFormData({ ...formData, keterangan: e.target.value })}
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
                  Simpan Ruangan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
