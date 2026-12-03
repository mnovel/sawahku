import { CheckCircle2, ReceiptText } from "lucide-react";
import useSetting from "../../hooks/useSetting";
import { pb } from "../../lib/pb";

export interface PembayaranKuitansi {
  id?: string;
  tanggal: string;
  nominal: number;
  keterangan?: string;
}

interface Props {
  trx: any;
  pembayaran: PembayaranKuitansi;
  nomor: string;
}

function rupiah(value: number) {
  return `Rp ${Number(value || 0).toLocaleString("id-ID")}`;
}

function tanggalPanjang(value?: string) {
  if (!value) return "-";
  const date = new Date(value);
  if (isNaN(date.getTime())) return value;
  return date.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export default function KuitansiCard({ trx, pembayaran, nomor }: Props) {
  const { setting } = useSetting();
  const ttdUrl = setting?.ttd_pengelola
    ? pb.files.getURL(setting as any, setting.ttd_pengelola)
    : "/ttd-pemilik.webp";

  const total = trx?.harga_sewa || 0;
  const dibayar = trx?.nominal_dibayar || 0;
  const sisa = Math.max(0, total - dibayar);
  const sawahNama = trx?.expand?.sawah?.nama || "Sawah";
  const penyewaNama =
    trx?.expand?.penyewa?.nama || trx?.penyewa_nama || "Penyewa";

  return (
    <div
      id="print-section"
      className="mx-auto box-border w-full max-w-[210mm] bg-white p-[12mm] text-slate-800"
    >
      <div className="flex items-start justify-between gap-6 border-b-2 border-emerald-600 pb-4">
        <div>
          <p className="text-lg font-black tracking-tight text-slate-900">
            {setting?.nama_aplikasi || "SawahKu"}
          </p>
          <p className="text-xs font-semibold text-emerald-700">
            {setting?.nama_pengelola || "Pengelola Lahan Sawah"}
          </p>
          {setting?.alamat && (
            <p className="mt-1 max-w-xs text-[11px] leading-relaxed text-slate-500">
              {setting.alamat}
            </p>
          )}
          {setting?.nomor_wa && (
            <p className="text-[11px] text-slate-500">{setting.nomor_wa}</p>
          )}
        </div>
        <div className="text-right">
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-1.5 text-[11px] font-black uppercase tracking-wider text-emerald-700">
            <ReceiptText size={14} /> Kuitansi Pembayaran
          </span>
          <p className="mt-2 text-[11px] font-semibold text-slate-500">
            No. {nomor}
          </p>
          <p className="text-[11px] text-slate-500">
            Tanggal: {tanggalPanjang(pembayaran.tanggal)}
          </p>
        </div>
      </div>

      <div className="mt-6 space-y-3 text-sm">
        <div className="grid grid-cols-[130px_1fr] gap-2">
          <span className="text-slate-500">Telah diterima dari</span>
          <span className="font-bold text-slate-900">{penyewaNama}</span>
        </div>
        <div className="grid grid-cols-[130px_1fr] gap-2">
          <span className="text-slate-500">Uang sejumlah</span>
          <span className="font-bold text-slate-900">
            {rupiah(pembayaran.nominal)}
          </span>
        </div>
        <div className="grid grid-cols-[130px_1fr] gap-2">
          <span className="text-slate-500">Untuk pembayaran</span>
          <span className="font-semibold text-slate-800">
            Sewa {sawahNama}
            {pembayaran.keterangan ? ` — ${pembayaran.keterangan}` : ""}
          </span>
        </div>
      </div>

      <div className="mt-6 overflow-hidden rounded-xl border border-slate-200">
        <table className="w-full text-left text-xs">
          <tbody className="divide-y divide-slate-100">
            <tr>
              <td className="bg-slate-50 px-4 py-2.5 font-semibold text-slate-500">
                Nilai kontrak sewa
              </td>
              <td className="px-4 py-2.5 text-right font-bold text-slate-800">
                {rupiah(total)}
              </td>
            </tr>
            <tr>
              <td className="bg-slate-50 px-4 py-2.5 font-semibold text-slate-500">
                Total sudah dibayar
              </td>
              <td className="px-4 py-2.5 text-right font-bold text-emerald-700">
                {rupiah(dibayar)}
              </td>
            </tr>
            <tr>
              <td className="bg-slate-50 px-4 py-2.5 font-semibold text-slate-500">
                Sisa tagihan
              </td>
              <td
                className={`px-4 py-2.5 text-right font-black ${
                  sisa > 0 ? "text-red-600" : "text-emerald-700"
                }`}
              >
                {rupiah(sisa)}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {sisa <= 0 && (
        <p className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-2 text-[11px] font-bold text-emerald-700">
          <CheckCircle2 size={14} /> Pembayaran sewa sudah lunas.
        </p>
      )}

      <div className="mt-10 flex items-end justify-between gap-8">
        <p className="max-w-xs text-[10px] leading-relaxed text-slate-400">
          Kuitansi ini diterbitkan secara digital melalui{" "}
          {setting?.nama_aplikasi || "SawahKu"} dan sah tanpa tanda tangan
          basah.
        </p>
        <div className="text-center">
          <p className="text-xs text-slate-600">
            {tanggalPanjang(pembayaran.tanggal)}
          </p>
          <p className="mt-1 text-xs font-semibold text-slate-700">
            {setting?.nama_pengelola || "Pengelola"}
          </p>
          <img
            src={ttdUrl}
            alt="Tanda tangan pengelola"
            className="mx-auto mt-2 h-14 object-contain"
          />
          <div className="w-40 border-t border-slate-400 pt-1 text-[11px] font-bold text-slate-800">
            {setting?.nama_pengelola || "Pengelola"}
          </div>
        </div>
      </div>
    </div>
  );
}
