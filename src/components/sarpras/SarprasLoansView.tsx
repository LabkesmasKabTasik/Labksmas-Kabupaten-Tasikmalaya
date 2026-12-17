import React, { useMemo, useState } from 'react';
import {
  Plus,
  Search,
  RotateCcw,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Trash2,
  X,
  Check,
  AlertCircle,
  ArrowLeftRight,
} from 'lucide-react';
import {
  SarprasAsset,
  SarprasAssetCondition,
  SarprasLoan,
  SarprasLoanStatus,
} from '../../types/sarpras';

interface SarprasLoansViewProps {
  loans: SarprasLoan[];
  assets: SarprasAsset[];
  globalQuery: string;
  onCreateLoan: (data: {
    namaPeminjam: string;
    unitPeminjam: string;
    kontakPeminjam?: string;
    assetId: string;
    jumlah: number;
    tanggalPinjam: string;
    rencanaKembali: string;
    keperluan: string;
    catatan?: string;
  }) => { success: boolean; message?: string };
  onReturnLoan: (
    loanId: string,
    payload: {
      tanggalDikembalikan: string;
      kondisiKembali: SarprasAssetCondition;
      catatan?: string;
    }
  ) => { success: boolean; message?: string };
  onDeleteLoan: (loanId: string) => { success: boolean; message?: string };
}

export const SarprasLoansView: React.FC<SarprasLoansViewProps> = ({
  loans,
  assets,
  globalQuery,
  onCreateLoan,
  onReturnLoan,
  onDeleteLoan,
}) => {
  const [statusFilter, setStatusFilter] = useState<'ALL' | SarprasLoanStatus>('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [isBorrowModalOpen, setIsBorrowModalOpen] = useState(false);
  const [borrowError, setBorrowError] = useState('');
  const todayStr = new Date().toISOString().slice(0, 10);
  const defaultDue = new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10);

  const availableAssets = assets.filter((a) => a.jumlah > 0);
  const [borrowForm, setBorrowForm] = useState({
    namaPeminjam: '',
    unitPeminjam: '',
    kontakPeminjam: '',
    assetId: availableAssets[0]?.id || '',
    jumlah: 1,
    tanggalPinjam: todayStr,
    rencanaKembali: defaultDue,
    keperluan: '',
    catatan: '',
  });

  // Return modal
  const [returningLoan, setReturningLoan] = useState<SarprasLoan | null>(null);
  const [returnForm, setReturnForm] = useState({
    tanggalDikembalikan: todayStr,
    kondisiKembali: 'Baik' as SarprasAssetCondition,
    catatan: '',
  });

  const getEffectiveStatus = (loan: SarprasLoan): SarprasLoanStatus => {
    if (loan.status === 'Dikembalikan') return 'Dikembalikan';
    if (loan.rencanaKembali < todayStr) return 'Terlambat';
    return 'Dipinjam';
  };

  const getAssetInfo = (assetId: string) => assets.find((a) => a.id === assetId);
  const effectiveQuery = (searchTerm || globalQuery).trim().toLowerCase();

  const filteredLoans = useMemo(() => {
    return loans.filter((loan) => {
      const effectiveStatus = getEffectiveStatus(loan);
      const asset = getAssetInfo(loan.assetId);
      const matchesStatus = statusFilter === 'ALL' || effectiveStatus === statusFilter;
      const matchesQuery =
        !effectiveQuery ||
        loan.kodeTransaksi.toLowerCase().includes(effectiveQuery) ||
        loan.namaPeminjam.toLowerCase().includes(effectiveQuery) ||
        loan.unitPeminjam.toLowerCase().includes(effectiveQuery) ||
        loan.keperluan.toLowerCase().includes(effectiveQuery) ||
        (asset?.namaBarang || '').toLowerCase().includes(effectiveQuery) ||
        (asset?.kodeBarang || '').toLowerCase().includes(effectiveQuery);
      return matchesStatus && matchesQuery;
    });
  }, [loans, assets, statusFilter, effectiveQuery]);

  const counts = useMemo(() => {
    let dipinjam = 0;
    let terlambat = 0;
    let dikembalikan = 0;
    loans.forEach((l) => {
      const st = getEffectiveStatus(l);
      if (st === 'Dipinjam') dipinjam++;
      else if (st === 'Terlambat') terlambat++;
      else dikembalikan++;
    });
    return { dipinjam, terlambat, dikembalikan };
  }, [loans]);

  const openBorrowModal = () => {
    setBorrowError('');
    setBorrowForm({
      namaPeminjam: '',
      unitPeminjam: '',
      kontakPeminjam: '',
      assetId: availableAssets[0]?.id || '',
      jumlah: 1,
      tanggalPinjam: todayStr,
      rencanaKembali: defaultDue,
      keperluan: '',
      catatan: '',
    });
    setIsBorrowModalOpen(true);
  };

  const handleBorrowSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setBorrowError('');
    if (!borrowForm.namaPeminjam.trim() || !borrowForm.unitPeminjam.trim() || !borrowForm.assetId) {
      setBorrowError('Nama Peminjam, Unit/Kelas, dan Barang wajib diisi.');
      return;
    }
    if (!borrowForm.keperluan.trim()) {
      setBorrowError('Keperluan peminjaman wajib diisi.');
      return;
    }

    const res = onCreateLoan(borrowForm);
    if (!res.success) {
      setBorrowError(res.message || 'Gagal mencatat peminjaman.');
      return;
    }
    setIsBorrowModalOpen(false);
    setFeedback({
      type: 'success',
      text: 'Peminjaman berhasil dicatat dan stok aset tersedia telah diperbarui otomatis.',
    });
  };

  const openReturnModal = (loan: SarprasLoan) => {
    setReturningLoan(loan);
    setReturnForm({
      tanggalDikembalikan: todayStr,
      kondisiKembali: 'Baik',
      catatan: '',
    });
  };

  const handleReturnSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!returningLoan) return;
    const res = onReturnLoan(returningLoan.id, returnForm);
    if (!res.success) {
      setFeedback({ type: 'error', text: res.message || 'Gagal memproses pengembalian.' });
      return;
    }
    setReturningLoan(null);
    setFeedback({
      type: 'success',
      text: 'Barang dikembalikan dan stok aset telah dipulihkan secara otomatis.',
    });
  };

  const selectedBorrowAsset = assets.find((a) => a.id === borrowForm.assetId);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Sirkulasi Peminjaman & Pengembalian
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Pencatatan peminjaman sarana prasarana dengan pembaruan stok otomatis dan pemantauan jatuh tempo
          </p>
        </div>

        <button
          onClick={openBorrowModal}
          disabled={availableAssets.length === 0}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Catat Peminjaman Baru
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

      {/* Segmented Filter & Search */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-950 rounded-lg">
          <button
            onClick={() => setStatusFilter('ALL')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              statusFilter === 'ALL'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            Semua ({loans.length})
          </button>
          <button
            onClick={() => setStatusFilter('Dipinjam')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              statusFilter === 'Dipinjam'
                ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            Dipinjam ({counts.dipinjam})
          </button>
          <button
            onClick={() => setStatusFilter('Terlambat')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              statusFilter === 'Terlambat'
                ? 'bg-white dark:bg-slate-800 text-red-600 dark:text-red-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            Terlambat ({counts.terlambat})
          </button>
          <button
            onClick={() => setStatusFilter('Dikembalikan')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              statusFilter === 'Dikembalikan'
                ? 'bg-white dark:bg-slate-800 text-emerald-600 dark:text-emerald-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            Dikembalikan ({counts.dikembalikan})
          </button>
        </div>

        <div className="relative w-full lg:w-80">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Cari peminjam, kode transaksi, barang..."
            className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
          />
        </div>
      </div>

      {/* Lending Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700 dark:text-slate-300">
            <thead className="bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-600 dark:text-slate-400">
              <tr>
                <th className="px-4 py-3 whitespace-nowrap">Kode Transaksi</th>
                <th className="px-4 py-3">Peminjam</th>
                <th className="px-4 py-3">Aset Dipinjam</th>
                <th className="px-4 py-3 text-right whitespace-nowrap">Jumlah</th>
                <th className="px-4 py-3 whitespace-nowrap">Tgl Pinjam / Kembali</th>
                <th className="px-4 py-3">Keperluan</th>
                <th className="px-4 py-3 whitespace-nowrap">Status</th>
                <th className="px-4 py-3 text-center whitespace-nowrap">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredLoans.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-xs text-slate-500 dark:text-slate-400">
                    Tidak ada catatan transaksi peminjaman pada filter ini.
                  </td>
                </tr>
              ) : (
                filteredLoans.map((loan) => {
                  const status = getEffectiveStatus(loan);
                  const asset = getAssetInfo(loan.assetId);
                  return (
                    <tr
                      key={loan.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="px-4 py-3 font-mono font-semibold text-blue-600 dark:text-blue-400 whitespace-nowrap tabular-nums">
                        {loan.kodeTransaksi}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900 dark:text-slate-100">
                          {loan.namaPeminjam}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {loan.unitPeminjam}
                          {loan.kontakPeminjam ? ` · ${loan.kontakPeminjam}` : ''}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900 dark:text-slate-100">
                          {asset?.namaBarang || 'Aset Dihapus'}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                          {asset?.kodeBarang || '-'}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-bold tabular-nums text-slate-900 dark:text-slate-100">
                        {loan.jumlah}
                      </td>
                      <td className="px-4 py-3 font-mono tabular-nums whitespace-nowrap">
                        <p className="text-slate-800 dark:text-slate-200">{loan.tanggalPinjam}</p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {loan.status === 'Dikembalikan'
                            ? `Kembali: ${loan.tanggalDikembalikan || '-'}`
                            : `Rencana: ${loan.rencanaKembali}`}
                        </p>
                      </td>
                      <td className="px-4 py-3 max-w-xs">
                        <p className="line-clamp-2 text-slate-600 dark:text-slate-300">
                          {loan.keperluan}
                        </p>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        {status === 'Dikembalikan' ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Dikembalikan
                          </span>
                        ) : status === 'Terlambat' ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-600 dark:text-red-400">
                            <AlertTriangle className="w-3.5 h-3.5" />
                            Terlambat
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400">
                            <Clock className="w-3.5 h-3.5" />
                            Dipinjam
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-center whitespace-nowrap">
                        {status !== 'Dikembalikan' ? (
                          <button
                            onClick={() => openReturnModal(loan)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold transition-colors cursor-pointer"
                          >
                            <RotateCcw className="w-3 h-3" />
                            Kembalikan
                          </button>
                        ) : (
                          <button
                            onClick={() => {
                              if (window.confirm(`Hapus arsip peminjaman ${loan.kodeTransaksi}?`)) {
                                onDeleteLoan(loan.id);
                              }
                            }}
                            title="Hapus Riwayat"
                            className="p-1.5 rounded-md text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Loan Modal */}
      {isBorrowModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl w-full max-w-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ArrowLeftRight className="w-4 h-4 text-blue-600" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Formulir Peminjaman Aset Sarpras
                </h3>
              </div>
              <button
                onClick={() => setIsBorrowModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleBorrowSubmit} className="p-6 space-y-4 text-xs">
              {borrowError && (
                <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{borrowError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Nama Peminjam
                  </label>
                  <input
                    type="text"
                    required
                    value={borrowForm.namaPeminjam}
                    onChange={(e) => setBorrowForm({ ...borrowForm, namaPeminjam: e.target.value })}
                    placeholder="Nama lengkap peminjam"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Unit / Kelas / Jabatan
                  </label>
                  <input
                    type="text"
                    required
                    value={borrowForm.unitPeminjam}
                    onChange={(e) => setBorrowForm({ ...borrowForm, unitPeminjam: e.target.value })}
                    placeholder="Misal: XII IPA 2 / Tim Lab"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Barang yang Dipinjam
                  </label>
                  <select
                    required
                    value={borrowForm.assetId}
                    onChange={(e) => setBorrowForm({ ...borrowForm, assetId: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  >
                    {availableAssets.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.kodeBarang} · {a.namaBarang} (Tersedia: {a.jumlah})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Jumlah
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={selectedBorrowAsset?.jumlah || 1}
                    required
                    value={borrowForm.jumlah}
                    onChange={(e) =>
                      setBorrowForm({ ...borrowForm, jumlah: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-mono tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Tanggal Pinjam
                  </label>
                  <input
                    type="date"
                    required
                    value={borrowForm.tanggalPinjam}
                    onChange={(e) =>
                      setBorrowForm({ ...borrowForm, tanggalPinjam: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Rencana Kembali
                  </label>
                  <input
                    type="date"
                    required
                    value={borrowForm.rencanaKembali}
                    onChange={(e) =>
                      setBorrowForm({ ...borrowForm, rencanaKembali: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    No. Kontak / WA
                  </label>
                  <input
                    type="text"
                    value={borrowForm.kontakPeminjam}
                    onChange={(e) =>
                      setBorrowForm({ ...borrowForm, kontakPeminjam: e.target.value })
                    }
                    placeholder="0812..."
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Keperluan Peminjaman
                </label>
                <textarea
                  rows={2}
                  required
                  value={borrowForm.keperluan}
                  onChange={(e) => setBorrowForm({ ...borrowForm, keperluan: e.target.value })}
                  placeholder="Jelaskan kegiatan atau tujuan peminjaman..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsBorrowModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  Simpan Peminjaman
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Return Loan Modal */}
      {returningLoan && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Konfirmasi Pengembalian Barang
              </h3>
              <button
                onClick={() => setReturningLoan(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleReturnSubmit} className="p-6 space-y-4 text-xs">
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                <p className="font-mono font-semibold text-blue-600 dark:text-blue-400">
                  {returningLoan.kodeTransaksi}
                </p>
                <p className="font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                  {getAssetInfo(returningLoan.assetId)?.namaBarang || 'Aset'} × {returningLoan.jumlah} unit
                </p>
                <p className="text-slate-500 dark:text-slate-400 mt-0.5">
                  Peminjam: {returningLoan.namaPeminjam} ({returningLoan.unitPeminjam})
                </p>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Tanggal Dikembalikan
                </label>
                <input
                  type="date"
                  required
                  value={returnForm.tanggalDikembalikan}
                  onChange={(e) =>
                    setReturnForm({ ...returnForm, tanggalDikembalikan: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Kondisi Barang Saat Dikembalikan
                </label>
                <select
                  value={returnForm.kondisiKembali}
                  onChange={(e) =>
                    setReturnForm({
                      ...returnForm,
                      kondisiKembali: e.target.value as SarprasAssetCondition,
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                >
                  <option value="Baik">Baik (Stok kembali normal)</option>
                  <option value="Rusak Ringan">Rusak Ringan (Tandai perlu perbaikan)</option>
                  <option value="Rusak Berat">Rusak Berat (Tandai rusak berat)</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Catatan Pemeriksaan
                </label>
                <textarea
                  rows={2}
                  value={returnForm.catatan}
                  onChange={(e) => setReturnForm({ ...returnForm, catatan: e.target.value })}
                  placeholder="Kelengkapan kabel, fisik, dll..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReturningLoan(null)}
                  className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  Konfirmasi Kembali
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
