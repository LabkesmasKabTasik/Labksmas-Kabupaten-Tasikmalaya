import React, { useMemo, useState } from 'react';
import * as XLSX from 'xlsx';
import { Printer, Download, SlidersHorizontal } from 'lucide-react';
import { SarprasWorkspaceState } from '../../types/sarpras';
import { INITIAL_SARPRAS_SETTINGS } from '../../data/sarprasInitialData';
import { formatRupiah } from '../../utils/helpers';

interface SarprasReportsViewProps {
  sarpras: SarprasWorkspaceState;
  onGoToSettings: () => void;
}

type ReportKind = 'inventory' | 'condition' | 'loans';

export const SarprasReportsView: React.FC<SarprasReportsViewProps> = ({
  sarpras,
  onGoToSettings,
}) => {
  const { assets, rooms, loans, maintenances, settings } = sarpras;
  const [reportKind, setReportKind] = useState<ReportKind>('inventory');
  const [roomFilter, setRoomFilter] = useState('ALL');
  const [conditionFilter, setConditionFilter] = useState('ALL');

  const getRoomName = (roomId: string) =>
    rooms.find((r) => r.id === roomId)?.namaRuangan || '-';

  const getAssetInfo = (assetId: string) => assets.find((a) => a.id === assetId);

  const filteredAssets = useMemo(() => {
    return assets.filter((a) => {
      const matchRoom = roomFilter === 'ALL' || a.roomId === roomFilter;
      const matchCond = conditionFilter === 'ALL' || a.kondisi === conditionFilter;
      return matchRoom && matchCond;
    });
  }, [assets, roomFilter, conditionFilter]);

  const conditionAssets = useMemo(() => {
    if (conditionFilter !== 'ALL') return filteredAssets;
    return filteredAssets;
  }, [filteredAssets, conditionFilter]);

  const formattedDate = new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date());

  const handlePrint = () => {
    window.print();
  };

  const handleExportExcel = () => {
    let rows: Record<string, any>[] = [];
    let sheetName = 'Laporan';
    if (reportKind === 'inventory') {
      sheetName = 'Rekap Inventaris';
      rows = filteredAssets.map((a, idx) => ({
        No: idx + 1,
        'Kode Barang': a.kodeBarang,
        'Nama Barang': a.namaBarang,
        'Merk / Tipe': a.merkTipe || '-',
        'No. Seri / Tipe': a.nomorSeriTipe || '-',
        Kategori: a.kategori,
        'Ruangan / Lokasi': getRoomName(a.roomId),
        'Jumlah Tersedia': a.jumlah,
        'Sedang Dipinjam': a.jumlahDipinjam,
        'Total Unit': a.jumlah + a.jumlahDipinjam,
        Kondisi: a.kondisi,
        'Tgl Pengadaan': a.tanggalPengadaan,
        'Sumber Dana': a.sumberDana,
        'Harga Satuan (Rp)': a.hargaSatuan || 0,
        'Nilai Aset (Rp)': (a.hargaSatuan || 0) * (a.jumlah + a.jumlahDipinjam),
        Catatan: a.catatan || '',
      }));
    } else if (reportKind === 'condition') {
      sheetName = 'Laporan Kondisi';
      rows = conditionAssets.map((a, idx) => ({
        No: idx + 1,
        'Kode Barang': a.kodeBarang,
        'Nama Barang': a.namaBarang,
        'No. Seri / Tipe': a.nomorSeriTipe || '-',
        Kategori: a.kategori,
        'Ruangan / Lokasi': getRoomName(a.roomId),
        'Jumlah Tersedia': a.jumlah,
        'Sedang Dipinjam': a.jumlahDipinjam,
        'Total Unit': a.jumlah + a.jumlahDipinjam,
        Kondisi: a.kondisi,
        'Tgl Pengadaan': a.tanggalPengadaan,
        'Sumber Dana': a.sumberDana,
        Catatan: a.catatan || '-',
      }));
    } else {
      sheetName = 'Riwayat Peminjaman';
      rows = loans.map((l, idx) => ({
        No: idx + 1,
        'Kode Transaksi': l.kodeTransaksi,
        Peminjam: l.namaPeminjam,
        'Unit / Kelas': l.unitPeminjam,
        Barang: getAssetInfo(l.assetId)?.namaBarang || '-',
        Jumlah: l.jumlah,
        'Tanggal Pinjam': l.tanggalPinjam,
        'Rencana Kembali': l.rencanaKembali,
        'Tanggal Kembali': l.tanggalDikembalikan || '-',
        Status: l.status,
        Keperluan: l.keperluan,
      }));
    }

    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, sheetName);
    XLSX.writeFile(wb, `Laporan_Sarpras_${reportKind}_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  const totalNilaiAset = filteredAssets.reduce(
    (s, a) => s + (a.hargaSatuan || 0) * (a.jumlah + a.jumlahDipinjam),
    0
  );

  return (
    <div className="space-y-5">
      {/* Controls Bar (Hidden when printing) */}
      <div className="no-print space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Laporan Sarpras Siap Cetak
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Rekap inventaris, kondisi barang, dan riwayat peminjaman lengkap dengan kop instansi resmi
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              onClick={onGoToSettings}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Atur Kop Instansi
            </button>
            <button
              onClick={handleExportExcel}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Ekspor Excel
            </button>
            <button
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              Cetak / Simpan PDF
            </button>
          </div>
        </div>

        {/* Report Selector & Filter */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-950 rounded-lg">
            <button
              onClick={() => setReportKind('inventory')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                reportKind === 'inventory'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Rekap Inventaris Aset
            </button>
            <button
              onClick={() => setReportKind('condition')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                reportKind === 'condition'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Laporan Kondisi Barang
            </button>
            <button
              onClick={() => setReportKind('loans')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                reportKind === 'loans'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Riwayat Peminjaman & Perawatan
            </button>
          </div>

          {reportKind !== 'loans' && (
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={roomFilter}
                onChange={(e) => setRoomFilter(e.target.value)}
                className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              >
                <option value="ALL">Semua Ruangan</option>
                {rooms.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.namaRuangan}
                  </option>
                ))}
              </select>
              <select
                value={conditionFilter}
                onChange={(e) => setConditionFilter(e.target.value)}
                className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              >
                <option value="ALL">Semua Kondisi</option>
                <option value="Baik">Baik</option>
                <option value="Rusak Ringan">Rusak Ringan</option>
                <option value="Rusak Berat">Rusak Berat</option>
              </select>
            </div>
          )}
        </div>
      </div>

      {/* Printable Official Paper Sheet */}
      <div className="sarpras-report-sheet bg-white text-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-10 print:border-none print:p-0">
        {/* Official Institution Header (Kop Surat) */}
        <div className="flex items-center gap-4 pb-4 border-b-4 border-double border-slate-900">
          {settings.logoUrl && (
            <img
              src={settings.logoUrl}
              alt="Logo Instansi"
              referrerPolicy="no-referrer"
              className="w-16 h-16 object-contain shrink-0"
            />
          )}
          <div className="flex-1 text-center">
            <p className="text-xs font-semibold tracking-wide text-slate-700">
              {settings.subJudulInstansi}
            </p>
            <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight mt-0.5">
              {settings.namaInstansi}
            </h1>
            <p className="text-xs text-slate-700 mt-0.5">{settings.alamatInstansi}</p>
            <p className="text-[11px] text-slate-600">
              Telp: {settings.telepon} · Email: {settings.email}
            </p>
          </div>
          {settings.logoUrl && <div className="w-16 shrink-0 hidden sm:block" />}
        </div>

        {/* Report Title */}
        <div className="text-center my-6">
          <h2 className="text-base font-bold uppercase tracking-wide text-slate-900 underline underline-offset-4">
            {reportKind === 'inventory'
              ? 'Laporan Rekapitulasi Inventaris Sarana & Prasarana'
              : reportKind === 'condition'
              ? 'Laporan Pemeriksaan Kondisi Fisik Barang'
              : 'Laporan Riwayat Peminjaman & Perawatan Aset'}
          </h2>
        </div>

        {/* Report Body */}
        {reportKind === 'inventory' && (
          <div className="space-y-4">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse border border-slate-400 text-[11px]">
                <thead>
                  <tr className="bg-slate-100 text-slate-900">
                    <th className="border border-slate-400 px-2 py-2 text-center w-9">No</th>
                    <th className="border border-slate-400 px-2 py-2 whitespace-nowrap">Kode Barang</th>
                    <th className="border border-slate-400 px-2 py-2">Nama Barang</th>
                    <th className="border border-slate-400 px-2 py-2 whitespace-nowrap">No. Seri / Tipe</th>
                    <th className="border border-slate-400 px-2 py-2">Kategori</th>
                    <th className="border border-slate-400 px-2 py-2">Ruangan / Lokasi</th>
                    <th className="border border-slate-400 px-2 py-2 text-right whitespace-nowrap">Jumlah</th>
                    <th className="border border-slate-400 px-2 py-2 whitespace-nowrap">Kondisi</th>
                    <th className="border border-slate-400 px-2 py-2 whitespace-nowrap">Tgl Pengadaan</th>
                    <th className="border border-slate-400 px-2 py-2">Sumber Dana</th>
                    <th className="border border-slate-400 px-2 py-2 text-right whitespace-nowrap">Nilai Aset</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAssets.map((a, idx) => {
                    const totalUnit = a.jumlah + a.jumlahDipinjam;
                    const value = (a.hargaSatuan || 0) * totalUnit;
                    return (
                      <tr key={a.id}>
                        <td className="border border-slate-400 px-2 py-1.5 text-center font-mono tabular-nums">
                          {idx + 1}
                        </td>
                        <td className="border border-slate-400 px-2 py-1.5 font-mono whitespace-nowrap">
                          {a.kodeBarang}
                        </td>
                        <td className="border border-slate-400 px-2 py-1.5">
                          <span className="font-medium block">{a.namaBarang}</span>
                          {(a.merkTipe || a.hargaSatuan) && (
                            <span className="block text-[10px] text-slate-600">
                              {a.merkTipe || 'Standar'}
                              {a.hargaSatuan ? ` · ${formatRupiah(a.hargaSatuan)}` : ''}
                            </span>
                          )}
                        </td>
                        <td className="border border-slate-400 px-2 py-1.5 font-mono">
                          {a.nomorSeriTipe || '-'}
                        </td>
                        <td className="border border-slate-400 px-2 py-1.5">{a.kategori}</td>
                        <td className="border border-slate-400 px-2 py-1.5">{getRoomName(a.roomId)}</td>
                        <td className="border border-slate-400 px-2 py-1.5 text-right font-mono tabular-nums whitespace-nowrap">
                          <span className="font-semibold">{a.jumlah}</span>
                          {a.jumlahDipinjam > 0 && (
                            <span className="block text-[10px] text-slate-600">
                              +{a.jumlahDipinjam} dipinjam
                            </span>
                          )}
                        </td>
                        <td className="border border-slate-400 px-2 py-1.5 whitespace-nowrap">{a.kondisi}</td>
                        <td className="border border-slate-400 px-2 py-1.5 font-mono tabular-nums whitespace-nowrap">
                          {a.tanggalPengadaan}
                        </td>
                        <td className="border border-slate-400 px-2 py-1.5">{a.sumberDana}</td>
                        <td className="border border-slate-400 px-2 py-1.5 text-right font-mono tabular-nums whitespace-nowrap">
                          {formatRupiah(value)}
                        </td>
                      </tr>
                    );
                  })}
                  <tr className="bg-slate-50 font-bold">
                    <td colSpan={6} className="border border-slate-400 px-2 py-2 text-right">
                      TOTAL REKAPITULASI
                    </td>
                    <td className="border border-slate-400 px-2 py-2 text-right font-mono tabular-nums whitespace-nowrap">
                      <span>{filteredAssets.reduce((s, a) => s + a.jumlah + a.jumlahDipinjam, 0)} unit</span>
                      {filteredAssets.some((a) => a.jumlahDipinjam > 0) && (
                        <span className="block text-[10px] font-normal text-slate-600">
                          ({filteredAssets.reduce((s, a) => s + a.jumlah, 0)} ada ·{' '}
                          {filteredAssets.reduce((s, a) => s + a.jumlahDipinjam, 0)} dipinjam)
                        </span>
                      )}
                    </td>
                    <td colSpan={3} className="border border-slate-400 px-2 py-2" />
                    <td className="border border-slate-400 px-2 py-2 text-right font-mono tabular-nums whitespace-nowrap">
                      {formatRupiah(totalNilaiAset)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}

        {reportKind === 'condition' && (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-4 text-xs border border-slate-300 p-3 rounded">
              <div>
                Kondisi Baik:{' '}
                <strong className="font-mono tabular-nums">
                  {conditionAssets
                    .filter((a) => a.kondisi === 'Baik')
                    .reduce((s, a) => s + a.jumlah + a.jumlahDipinjam, 0)}{' '}
                  unit
                </strong>
              </div>
              <div>
                Rusak Ringan:{' '}
                <strong className="font-mono tabular-nums">
                  {conditionAssets
                    .filter((a) => a.kondisi === 'Rusak Ringan')
                    .reduce((s, a) => s + a.jumlah + a.jumlahDipinjam, 0)}{' '}
                  unit
                </strong>
              </div>
              <div>
                Rusak Berat:{' '}
                <strong className="font-mono tabular-nums">
                  {conditionAssets
                    .filter((a) => a.kondisi === 'Rusak Berat')
                    .reduce((s, a) => s + a.jumlah + a.jumlahDipinjam, 0)}{' '}
                  unit
                </strong>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse border border-slate-400 text-[11px]">
                <thead>
                  <tr className="bg-slate-100 text-slate-900">
                    <th className="border border-slate-400 px-2 py-2 text-center w-9">No</th>
                    <th className="border border-slate-400 px-2 py-2 whitespace-nowrap">Kode Barang</th>
                    <th className="border border-slate-400 px-2 py-2">Nama Barang</th>
                    <th className="border border-slate-400 px-2 py-2 whitespace-nowrap">No. Seri / Tipe</th>
                    <th className="border border-slate-400 px-2 py-2">Kategori</th>
                    <th className="border border-slate-400 px-2 py-2">Ruangan / Lokasi</th>
                    <th className="border border-slate-400 px-2 py-2 text-right whitespace-nowrap">Jumlah</th>
                    <th className="border border-slate-400 px-2 py-2 whitespace-nowrap">Kondisi</th>
                    <th className="border border-slate-400 px-2 py-2 whitespace-nowrap">Tgl Pengadaan</th>
                    <th className="border border-slate-400 px-2 py-2">Keterangan / Catatan</th>
                  </tr>
                </thead>
                <tbody>
                  {conditionAssets.map((a, idx) => (
                    <tr key={a.id}>
                      <td className="border border-slate-400 px-2 py-1.5 text-center font-mono tabular-nums">
                        {idx + 1}
                      </td>
                      <td className="border border-slate-400 px-2 py-1.5 font-mono whitespace-nowrap">
                        {a.kodeBarang}
                      </td>
                      <td className="border border-slate-400 px-2 py-1.5">
                        <span className="font-medium block">{a.namaBarang}</span>
                        {a.merkTipe && (
                          <span className="block text-[10px] text-slate-600">{a.merkTipe}</span>
                        )}
                      </td>
                      <td className="border border-slate-400 px-2 py-1.5 font-mono">
                        {a.nomorSeriTipe || '-'}
                      </td>
                      <td className="border border-slate-400 px-2 py-1.5">{a.kategori}</td>
                      <td className="border border-slate-400 px-2 py-1.5">{getRoomName(a.roomId)}</td>
                      <td className="border border-slate-400 px-2 py-1.5 text-right font-mono tabular-nums whitespace-nowrap">
                        <span className="font-semibold">{a.jumlah}</span>
                        {a.jumlahDipinjam > 0 && (
                          <span className="block text-[10px] text-slate-600">
                            +{a.jumlahDipinjam} dipinjam
                          </span>
                        )}
                      </td>
                      <td className="border border-slate-400 px-2 py-1.5 font-semibold whitespace-nowrap">
                        {a.kondisi}
                      </td>
                      <td className="border border-slate-400 px-2 py-1.5 font-mono tabular-nums whitespace-nowrap">
                        {a.tanggalPengadaan}
                      </td>
                      <td className="border border-slate-400 px-2 py-1.5">{a.catatan || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {reportKind === 'loans' && (
          <div className="space-y-6">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wide mb-2">
                A. Riwayat Peminjaman Sarana Prasarana
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse border border-slate-400 text-xs">
                  <thead>
                    <tr className="bg-slate-100 text-slate-900">
                      <th className="border border-slate-400 px-2 py-2 text-center w-9">No</th>
                      <th className="border border-slate-400 px-2 py-2">Kode</th>
                      <th className="border border-slate-400 px-2 py-2">Peminjam / Unit</th>
                      <th className="border border-slate-400 px-2 py-2">Barang</th>
                      <th className="border border-slate-400 px-2 py-2 text-right">Jml</th>
                      <th className="border border-slate-400 px-2 py-2">Tgl Pinjam</th>
                      <th className="border border-slate-400 px-2 py-2">Tgl Kembali</th>
                      <th className="border border-slate-400 px-2 py-2">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {loans.map((l, idx) => (
                      <tr key={l.id}>
                        <td className="border border-slate-400 px-2 py-1.5 text-center font-mono">{idx + 1}</td>
                        <td className="border border-slate-400 px-2 py-1.5 font-mono">{l.kodeTransaksi}</td>
                        <td className="border border-slate-400 px-2 py-1.5">
                          {l.namaPeminjam} ({l.unitPeminjam})
                        </td>
                        <td className="border border-slate-400 px-2 py-1.5">
                          {getAssetInfo(l.assetId)?.namaBarang || '-'}
                        </td>
                        <td className="border border-slate-400 px-2 py-1.5 text-right font-mono">{l.jumlah}</td>
                        <td className="border border-slate-400 px-2 py-1.5 font-mono">{l.tanggalPinjam}</td>
                        <td className="border border-slate-400 px-2 py-1.5 font-mono">
                          {l.tanggalDikembalikan || l.rencanaKembali}
                        </td>
                        <td className="border border-slate-400 px-2 py-1.5 font-semibold">{l.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wide mb-2">
                B. Ringkasan Perawatan & Biaya Pemeliharaan
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse border border-slate-400 text-xs">
                  <thead>
                    <tr className="bg-slate-100 text-slate-900">
                      <th className="border border-slate-400 px-2 py-2 text-center w-9">No</th>
                      <th className="border border-slate-400 px-2 py-2">Kode</th>
                      <th className="border border-slate-400 px-2 py-2">Aset</th>
                      <th className="border border-slate-400 px-2 py-2">Jenis</th>
                      <th className="border border-slate-400 px-2 py-2">Vendor / Teknisi</th>
                      <th className="border border-slate-400 px-2 py-2 text-right">Estimasi Biaya</th>
                      <th className="border border-slate-400 px-2 py-2">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {maintenances.map((m, idx) => (
                      <tr key={m.id}>
                        <td className="border border-slate-400 px-2 py-1.5 text-center font-mono">{idx + 1}</td>
                        <td className="border border-slate-400 px-2 py-1.5 font-mono">{m.kodePerawatan}</td>
                        <td className="border border-slate-400 px-2 py-1.5">
                          {getAssetInfo(m.assetId)?.namaBarang || '-'}
                        </td>
                        <td className="border border-slate-400 px-2 py-1.5">{m.jenis}</td>
                        <td className="border border-slate-400 px-2 py-1.5">{m.teknisiVendor}</td>
                        <td className="border border-slate-400 px-2 py-1.5 text-right font-mono">
                          {formatRupiah(m.estimasiBiaya)}
                        </td>
                        <td className="border border-slate-400 px-2 py-1.5">{m.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Official Signature Block: Pengurus Barang Pembantu (Left) & Kepala Labkesda (Right, under Place & Date) */}
        <div className="mt-10 grid grid-cols-2 gap-8 text-xs items-start">
          <div className="text-center">
            <p className="invisible select-none" aria-hidden="true">
              {settings.kotaSurat}, {formattedDate}
            </p>
            <p className="font-semibold mt-0.5">Pengurus Barang Pembantu,</p>
            <div className="h-20" />
            <p className="font-bold underline">{settings.namaKepalaSarpras}</p>
            <p className="font-mono text-[11px] text-slate-700 mt-0.5">
              NIP. {settings.nipKepalaSarpras}
            </p>
          </div>

          <div className="text-center">
            <p>
              {settings.kotaSurat}, {formattedDate}
            </p>
            <p className="font-semibold mt-0.5">Kepala Labkesda Kabupaten Tasikmalaya</p>
            <div className="h-20" />
            <p className="font-bold underline">
              {settings.namaKepalaLabkesda || INITIAL_SARPRAS_SETTINGS.namaKepalaLabkesda}
            </p>
            <p className="font-mono text-[11px] text-slate-700 mt-0.5">
              NIP. {settings.nipKepalaLabkesda || INITIAL_SARPRAS_SETTINGS.nipKepalaLabkesda}
            </p>
          </div>
        </div>

        <div className="mt-8 pt-2 border-t border-slate-200 text-[11px] text-slate-500">
          Dicetak pada {formattedDate}
        </div>
      </div>
    </div>
  );
};
