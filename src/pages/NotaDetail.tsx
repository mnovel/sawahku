import { useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { pb } from "../lib/pb";
import { Printer, AlertCircle, Download, Loader2 } from "lucide-react";
import NotaCard from "../components/transaksi/NotaCard";
import { downloadElementAsPdf, printElement } from "../lib/documents";
import useSetting from "../hooks/useSetting";
import usePageTitle from "../hooks/usePageTitle";

export default function NotaDetail() {
  const { id } = useParams<{ id: string }>();
  const { setting } = useSetting();
  const [trx, setTrx] = useState<any>(null);
  const [payList, setPayList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const notaRef = useRef<HTMLDivElement>(null);
  const [downloading, setDownloading] = useState(false);

  async function handleDownload() {
    if (!notaRef.current || !trx) return;
    setDownloading(true);
    try {
      await downloadElementAsPdf(
        notaRef.current,
        `Nota-${String(trx.id).slice(0, 8).toUpperCase()}.pdf`,
      );
    } finally {
      setDownloading(false);
    }
  }

  useEffect(() => {
    async function loadNota() {
      if (!id) return;
      try {
        setLoading(true);
        const data = await pb
          .collection("transaksi_sewa")
          .getOne(id, { expand: "sawah,penyewa" });
        setTrx(data);

        try {
          const rb = await pb.collection("riwayat_bayar").getFullList({
            filter: `transaksi="${id}"`,
            sort: "tanggal",
          });
          setPayList(rb);
        } catch (err) {
          console.error("Gagal memuat riwayat pembayaran nota:", err);
        }
      } catch {
        setError(true);
      } finally {
        setLoading(false);
      }
    }
    loadNota();
  }, [id]);

  const appName = setting?.nama_aplikasi || "Sawahku";
  const sawahNama = trx?.expand?.sawah?.nama || "";
  const penyewaNama = trx?.expand?.penyewa?.nama || "";
  const pageTitle =
    sawahNama && penyewaNama
      ? `Nota Sewa - ${sawahNama} (${penyewaNama}) - ${appName}`
      : `Nota Digital Resmi - ${appName}`;

  usePageTitle(
    !loading && (error || !trx)
      ? `Nota Tidak Ditemukan - ${appName}`
      : pageTitle,
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center text-slate-500 font-medium">
        Memuat Nota Digital...
      </div>
    );
  }

  if (error || !trx) {
    return (
      <div className="min-h-screen bg-slate-100 flex flex-col items-center justify-center p-4 text-center">
        <Helmet>
          <meta name="robots" content="noindex, nofollow" />
        </Helmet>
        <div className="bg-white p-8 rounded-2xl shadow-sm max-w-sm">
          <AlertCircle size={48} className="text-red-500 mx-auto mb-3" />
          <h2 className="text-lg font-bold text-slate-800">
            Nota Tidak Ditemukan
          </h2>
          <p className="text-slate-500 text-xs mt-1">
            Link nota tidak valid atau transaksi sewa telah dihapus.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 py-8 px-4 flex flex-col items-center">
      {/* PENGATURAN META / HELMET */}
      <Helmet>
        <meta
          name="description"
          content={`Nota digital resmi transaksi sewa lahan sawah untuk ${penyewaNama}.`}
        />
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>

      {/* BARIS TOMBOL (NO PRINT) */}
      <div className="no-print w-full max-w-lg mb-4 flex justify-between items-center bg-white p-4 rounded-xl shadow-xs">
        <span className="text-xs font-bold text-emerald-700 uppercase">
          Nota Digital Resmi
        </span>
        <div className="flex items-center gap-2">
          <button
            onClick={handleDownload}
            disabled={downloading}
            className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-900 text-white px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer shadow-sm transition-colors disabled:opacity-60"
          >
            {downloading ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <Download size={14} />
            )}
            PDF
          </button>
          <button
            onClick={() => notaRef.current && printElement(notaRef.current)}
            className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer shadow-sm transition-colors"
          >
            <Printer size={14} /> Cetak Nota
          </button>
        </div>
      </div>

      {/* MEMANGGIL NOTACARD TERPUSAT */}
      <div ref={notaRef} className="w-full min-h-[297mm] flex justify-center bg-white">
        <NotaCard trx={trx} payList={payList} />
      </div>
    </div>
  );
}
