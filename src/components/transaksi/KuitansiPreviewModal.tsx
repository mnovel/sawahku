import { useRef, useState } from "react";
import { X, Printer, Download, Loader2 } from "lucide-react";
import KuitansiCard, { type PembayaranKuitansi } from "./KuitansiCard";
import { downloadElementAsPdf, printElement } from "../../lib/documents";

interface Props {
  trx: any;
  pembayaran: PembayaranKuitansi;
  nomor: string;
  onClose: () => void;
}

export default function KuitansiPreviewModal({
  trx,
  pembayaran,
  nomor,
  onClose,
}: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [downloading, setDownloading] = useState(false);

  async function handleDownload() {
    if (!ref.current) return;
    setDownloading(true);
    try {
      await downloadElementAsPdf(
        ref.current,
        `Kuitansi-${nomor.replace(/[^\w-]/g, "")}.pdf`,
      );
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-900/70 p-2 backdrop-blur-sm sm:p-4 print:static print:block print:bg-white print:p-0 print:backdrop-blur-none">
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-300 bg-slate-100 shadow-2xl print:block print:h-auto print:max-w-full print:rounded-none print:border-none print:bg-white print:shadow-none">
        <div className="flex flex-col gap-3 border-b border-slate-200 bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between print:hidden">
          <span className="text-sm font-bold text-slate-800">
            Pratinjau Kuitansi
          </span>
          <div className="flex items-center justify-end gap-2">
            <button
              onClick={handleDownload}
              disabled={downloading}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-60 print:hidden"
            >
              {downloading ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <Download size={14} />
              )}
              Unduh PDF
            </button>
            <button
              onClick={() => ref.current && printElement(ref.current)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 print:hidden"
            >
              <Printer size={14} /> Cetak
            </button>
            <button
              onClick={onClose}
              className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 print:hidden"
              aria-label="Tutup"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-auto bg-slate-200/70 p-4 sm:p-6 print:overflow-visible print:bg-white print:p-0">
          <div ref={ref} className="mx-auto min-h-[297mm] w-full max-w-[210mm] bg-white shadow-sm print:shadow-none">
            <KuitansiCard trx={trx} pembayaran={pembayaran} nomor={nomor} />
          </div>
        </div>
      </div>
    </div>
  );
}
