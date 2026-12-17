import React from 'react';
import { Printer, X, QrCode } from 'lucide-react';
import { SarprasAsset, SarprasRoom, SarprasSettings } from '../../types/sarpras';

interface SarprasBarcodePrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  assets: SarprasAsset[];
  rooms: SarprasRoom[];
  settings: SarprasSettings;
}

// Deterministic Code-39 inspired vector bar pattern generator for clean scannable asset labels
const CODE39_PATTERNS: Record<string, string> = {
  '0': 'nnnwwnwnn',
  '1': 'wnnwnnnnw',
  '2': 'nnwwnnnnw',
  '3': 'wnwwnnnnn',
  '4': 'nnnwwnnnw',
  '5': 'wnnwwnnnn',
  '6': 'nnwwwnnnn',
  '7': 'nnnwnnwnw',
  '8': 'wnnwnnwnn',
  '9': 'nnwwnnwnn',
  A: 'wnnnnwnnw',
  B: 'nnwnnwnnw',
  C: 'wnwnnwnnn',
  D: 'nnnnwwnnw',
  E: 'wnnnwwnnn',
  F: 'nnwnwwnnn',
  G: 'nnnnnwwnw',
  H: 'wnnnnwwnn',
  I: 'nnwnnwwnn',
  J: 'nnnnwwwnn',
  K: 'wnnnnnnww',
  L: 'nnwnnnnww',
  M: 'wnwnnnnwn',
  N: 'nnnnwnnww',
  O: 'wnnnwnnwn',
  P: 'nnwnwnnwn',
  Q: 'nnnnnnwww',
  R: 'wnnnnnwwn',
  S: 'nnwnnnwwn',
  T: 'nnnnwnwwn',
  U: 'wwnnnnnnw',
  V: 'nwwnnnnnw',
  W: 'wwwnnnnnn',
  X: 'nwnnwnnnw',
  Y: 'wwnnwnnnn',
  Z: 'nwwnwnnnn',
  '-': 'nwnnnnwnw',
  '.': 'wwnnnnwnn',
  ' ': 'nwwnnnwnn',
  '*': 'nwnnwnwnn',
};

const buildBarcodeBars = (code: string): Array<{ x: number; width: number }> => {
  const normalized = `*${code.toUpperCase().replace(/[^0-9A-Z.\- ]/g, '-')}*`;
  const bars: Array<{ x: number; width: number }> = [];
  let cursor = 0;

  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized[i];
    const pattern = CODE39_PATTERNS[ch] || CODE39_PATTERNS['-'];
    for (let j = 0; j < pattern.length; j++) {
      const w = pattern[j] === 'w' ? 3 : 1.3;
      const isBar = j % 2 === 0;
      if (isBar) {
        bars.push({ x: cursor, width: w });
      }
      cursor += w;
    }
    cursor += 1.6;
  }

  return bars;
};

const BarcodeSvg: React.FC<{ code: string }> = ({ code }) => {
  const bars = buildBarcodeBars(code);
  const lastBar = bars[bars.length - 1];
  const totalWidth = lastBar ? lastBar.x + lastBar.width + 2 : 140;

  return (
    <svg
      viewBox={`0 0 ${totalWidth} 38`}
      className="w-full h-10"
      preserveAspectRatio="none"
      aria-label={`Barcode ${code}`}
    >
      <rect x={0} y={0} width={totalWidth} height={38} fill="#ffffff" />
      {bars.map((b, idx) => (
        <rect key={idx} x={b.x} y={2} width={b.width} height={34} fill="#0f172a" />
      ))}
    </svg>
  );
};

export const SarprasBarcodePrintModal: React.FC<SarprasBarcodePrintModalProps> = ({
  isOpen,
  onClose,
  assets,
  rooms,
  settings,
}) => {
  if (!isOpen) return null;

  const getRoomName = (roomId: string) =>
    rooms.find((r) => r.id === roomId)?.namaRuangan || 'Belum Ditetapkan';

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4 print-modal-container">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden print-modal-box">
        {/* Modal Header (Hidden on print) */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 flex items-center justify-center">
              <QrCode className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Cetak Label Barcode Aset Sarpras
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {assets.length} label siap cetak pada kertas A4 · Tahun Ajaran {settings.tahunAjaran}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handlePrint}
              className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              Cetak / Simpan PDF
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-lg text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              aria-label="Tutup jendela cetak label"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Label Grid */}
        <div className="p-6 overflow-y-auto bg-slate-50 dark:bg-slate-950/50 print:bg-white print:p-0">
          <div className="mb-4 pb-3 border-b border-slate-200 dark:border-slate-800 print:border-slate-400 flex items-center justify-between text-xs text-slate-600 dark:text-slate-400 print:text-slate-900">
            <span className="font-semibold text-slate-900 dark:text-slate-100 print:text-black">
              {settings.namaInstansi}
            </span>
            <span className="font-mono tabular-nums">
              Lembar Label Inventaris Sarpras · {assets.length} Unit Label
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 print:grid-cols-3 print:gap-3">
            {assets.map((asset) => (
              <div
                key={asset.id}
                className="sarpras-barcode-card bg-white border border-slate-300 rounded-lg p-3.5 text-slate-900 flex flex-col justify-between gap-2.5"
              >
                <div className="flex items-start justify-between gap-2 border-b border-slate-200 pb-2">
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold tracking-wide text-slate-500 truncate">
                      {settings.namaInstansi}
                    </p>
                    <p className="text-xs font-bold text-slate-900 truncate mt-0.5">
                      {asset.namaBarang}
                    </p>
                  </div>
                  {settings.logoUrl && (
                    <img
                      src={settings.logoUrl}
                      alt="Logo"
                      referrerPolicy="no-referrer"
                      className="w-7 h-7 object-contain shrink-0"
                    />
                  )}
                </div>

                <div className="bg-white py-1">
                  <BarcodeSvg code={asset.kodeBarang} />
                  <p className="text-center font-mono text-[11px] font-bold tracking-widest text-slate-900 mt-1 tabular-nums">
                    {asset.kodeBarang}
                  </p>
                </div>

                <div className="border-t border-slate-200 pt-2 flex items-center justify-between text-[10px] text-slate-600 gap-2">
                  <span className="truncate font-medium">{getRoomName(asset.roomId)}</span>
                  <span className="font-mono tabular-nums shrink-0">{asset.tanggalPengadaan}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
