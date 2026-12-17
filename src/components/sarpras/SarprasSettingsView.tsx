import React, { useEffect, useState } from 'react';
import { Save, Upload, RotateCcw, CheckCircle2, Image as ImageIcon } from 'lucide-react';
import { SarprasSettings } from '../../types/sarpras';
import { INITIAL_SARPRAS_SETTINGS } from '../../data/sarprasInitialData';

interface SarprasSettingsViewProps {
  settings: SarprasSettings;
  onUpdateSettings: (settings: Partial<SarprasSettings>) => void;
  onResetSarprasData: () => void;
}

export const SarprasSettingsView: React.FC<SarprasSettingsViewProps> = ({
  settings,
  onUpdateSettings,
  onResetSarprasData,
}) => {
  const [form, setForm] = useState<SarprasSettings>({
    ...INITIAL_SARPRAS_SETTINGS,
    ...settings,
  });
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setForm({
      ...INITIAL_SARPRAS_SETTINGS,
      ...settings,
    });
  }, [settings]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSettings(form);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3000);
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setForm((prev) => ({ ...prev, logoUrl: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleResetData = () => {
    if (
      window.confirm(
        'Kembalikan seluruh data Sarpras (aset, ruangan, peminjaman, perawatan, dan pengaturan) ke contoh awal?'
      )
    ) {
      onResetSarprasData();
      setForm(INITIAL_SARPRAS_SETTINGS);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Pengaturan Instansi & Tahun Ajaran
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Konfigurasi nama instansi, logo resmi, kop laporan, penanggung jawab Sarpras, dan tahun ajaran aktif
        </p>
      </div>

      {savedNotice && (
        <div className="px-4 py-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>Pengaturan instansi berhasil disimpan dan langsung diterapkan ke kop laporan & label barcode.</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Settings Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4 text-xs"
        >
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Nama Instansi / Sekolah
            </label>
            <input
              type="text"
              required
              value={form.namaInstansi}
              onChange={(e) => setForm({ ...form, namaInstansi: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-semibold"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Sub-Judul Kop / Dinas / Yayasan
            </label>
            <input
              type="text"
              value={form.subJudulInstansi}
              onChange={(e) => setForm({ ...form, subJudulInstansi: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Alamat Lengkap Instansi
            </label>
            <textarea
              rows={2}
              value={form.alamatInstansi}
              onChange={(e) => setForm({ ...form, alamatInstansi: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Telepon
              </label>
              <input
                type="text"
                value={form.telepon}
                onChange={(e) => setForm({ ...form, telepon: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Email Instansi
              </label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Kota / Lokasi Tanda Tangan
              </label>
              <input
                type="text"
                value={form.kotaSurat}
                onChange={(e) => setForm({ ...form, kotaSurat: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Pengurus Barang Pembantu
              </label>
              <input
                type="text"
                value={form.namaKepalaSarpras}
                onChange={(e) => setForm({ ...form, namaKepalaSarpras: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                NIP / NIY
              </label>
              <input
                type="text"
                value={form.nipKepalaSarpras}
                onChange={(e) => setForm({ ...form, nipKepalaSarpras: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Kepala Labkesda
              </label>
              <input
                type="text"
                value={form.namaKepalaLabkesda || ''}
                onChange={(e) => setForm({ ...form, namaKepalaLabkesda: e.target.value })}
                placeholder="Nama Kepala Labkesda"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                NIP / NIY Kepala Labkesda
              </label>
              <input
                type="text"
                value={form.nipKepalaLabkesda || ''}
                onChange={(e) => setForm({ ...form, nipKepalaLabkesda: e.target.value })}
                placeholder="NIP Kepala Labkesda"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-mono"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleResetData}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 font-medium cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Data Contoh Sarpras
            </button>

            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold cursor-pointer"
            >
              <Save className="w-4 h-4" />
              Simpan Pengaturan
            </button>
          </div>
        </form>

        {/* Logo Card & Live Kop Preview */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">Logo Instansi</h3>
            <div className="w-28 h-28 mx-auto rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-3 overflow-hidden">
              {form.logoUrl ? (
                <img
                  src={form.logoUrl}
                  alt="Preview Logo"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain"
                />
              ) : (
                <ImageIcon className="w-8 h-8 text-slate-400" />
              )}
            </div>

            <div className="flex flex-col gap-2">
              <label className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                Unggah Logo Baru (PNG/JPG)
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleLogoUpload}
                  className="hidden"
                />
              </label>

              {form.logoUrl && (
                <button
                  type="button"
                  onClick={() => setForm({ ...form, logoUrl: '' })}
                  className="px-3 py-1.5 text-xs text-red-600 dark:text-red-400 hover:underline cursor-pointer"
                >
                  Hapus Logo
                </button>
              )}
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 text-xs space-y-2">
            <h4 className="font-bold text-slate-900 dark:text-slate-100">
              Pratinjau Identitas Kop Laporan
            </h4>
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-center space-y-0.5">
              <p className="text-[10px] text-slate-500 dark:text-slate-400">
                {form.subJudulInstansi}
              </p>
              <p className="font-bold text-slate-900 dark:text-slate-100">{form.namaInstansi}</p>
              <p className="text-[10px] text-slate-500 dark:text-slate-400">{form.alamatInstansi}</p>
              <p className="text-[10px] font-mono text-blue-600 dark:text-blue-400">
                TA {form.tahunAjaran}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
