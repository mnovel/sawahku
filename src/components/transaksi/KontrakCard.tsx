import { useEffect, useState } from "react";
import { pb } from "../../lib/pb";
import useSetting from "../../hooks/useSetting";

interface SertifikatType {
  id: string;
  tipe_hak: string;
  nib: string | number;
  luas: number;
}

interface Props {
  trx: any;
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

export default function KontrakCard({ trx }: Props) {
  const { setting } = useSetting();
  const [sertifikatList, setSertifikatList] = useState<SertifikatType[]>([]);

  useEffect(() => {
    const sawahId = trx?.expand?.sawah?.id;
    if (!sawahId) return;
    const dariExpand = trx?.expand?.["sertifikat(sawah)"];
    if (Array.isArray(dariExpand) && dariExpand.length > 0) {
      setSertifikatList(dariExpand);
      return;
    }
    pb.collection("sertifikat")
      .getFullList<SertifikatType>({ filter: `sawah="${sawahId}"` })
      .then(setSertifikatList)
      .catch((err) => console.error("Gagal memuat sertifikat kontrak:", err));
  }, [trx]);

  const pengelola = setting?.nama_pengelola || "Pengelola Lahan";
  const ttdPengelola = setting?.ttd_pengelola
    ? pb.files.getURL(setting as any, setting.ttd_pengelola)
    : "/ttd-pemilik.webp";
  const penyewaNama =
    trx?.expand?.penyewa?.nama || trx?.penyewa_nama || "Penyewa";
  const penyewaKontak = trx?.expand?.penyewa?.kontak || "-";
  const penyewaAlamat = trx?.expand?.penyewa?.alamat || "-";
  const sawah = trx?.expand?.sawah;
  const jumlahMusim = Math.max(1, Number(trx?.jumlah_musim) || 1);
  const total = trx?.harga_sewa || 0;
  const dibayar = trx?.nominal_dibayar || 0;
  const sisa = Math.max(0, total - dibayar);
  const nomorKontrak = `KTR-${String(trx?.id || "").slice(0, 8).toUpperCase()}`;
  const ttdUrl = trx?.ttd_penyewa
    ? pb.files.getURL(trx, trx.ttd_penyewa)
    : null;

  return (
    <div
      id="print-section"
      className="mx-auto box-border w-full max-w-[210mm] bg-white p-[12mm] text-[13px] leading-relaxed text-slate-800"
    >
      <div className="border-b-2 border-slate-900 pb-4 text-center">
        <p className="text-lg font-black uppercase tracking-wide text-slate-900">
          {setting?.nama_aplikasi || "SawahKu"}
        </p>
        <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
          Perjanjian Sewa Lahan Sawah
        </p>
        <p className="mt-1 text-[11px] text-slate-500">
          Nomor: {nomorKontrak}
        </p>
      </div>

      <p className="mt-6">
        Pada hari ini, <strong>{tanggalPanjang(trx?.tanggal_mulai)}</strong>,
        dibuat perjanjian sewa lahan sawah dengan ketentuan sebagai berikut.
      </p>

      <h2 className="mt-5 text-sm font-black uppercase tracking-wide text-slate-900">
        Pasal 1 — Para Pihak
      </h2>
      <ol className="mt-2 list-decimal space-y-2 pl-5">
        <li>
          <strong>{pengelola}</strong>, selaku pemilik/pengelola lahan
          {setting?.alamat ? `, beralamat di ${setting.alamat}` : ""}, dalam hal
          ini bertindak sebagai <strong>Pihak Pertama</strong>.
        </li>
        <li>
          <strong>{penyewaNama}</strong>, kontak {penyewaKontak}, alamat{" "}
          {penyewaAlamat}, dalam hal ini bertindak sebagai{" "}
          <strong>Pihak Kedua</strong>.
        </li>
      </ol>

      <h2 className="mt-5 text-sm font-black uppercase tracking-wide text-slate-900">
        Pasal 2 — Objek Sewa
      </h2>
      <p className="mt-2">
        Pihak Pertama menyewakan kepada Pihak Kedua sebidang lahan sawah{" "}
        <strong>{sawah?.nama || "Sawah"}</strong>
        {sawah?.lokasi ? ` yang berlokasi di ${sawah.lokasi}` : ""} dengan luas{" "}
        <strong>{Number(sawah?.luas_total || 0).toLocaleString("id-ID")} m²</strong>
        {sertifikatList.length > 0 ? (
          <>
            , dengan legalitas{" "}
            {sertifikatList
              .map((cert) => `${cert.tipe_hak} NIB ${cert.nib}`)
              .join(", ")}
          </>
        ) : null}
        .
      </p>

      <h2 className="mt-5 text-sm font-black uppercase tracking-wide text-slate-900">
        Pasal 3 — Jangka Waktu
      </h2>
      <p className="mt-2">
        Masa sewa berlaku mulai <strong>{tanggalPanjang(trx?.tanggal_mulai)}</strong>{" "}
        selama <strong>{jumlahMusim} musim tanam</strong>
        {trx?.tanggal_panen
          ? ` dan berakhir pada ${tanggalPanjang(trx.tanggal_panen)}`
          : " atau sampai masa panen berakhir sesuai kesepakatan"}
        .
      </p>

      <h2 className="mt-5 text-sm font-black uppercase tracking-wide text-slate-900">
        Pasal 4 — Harga Sewa dan Pembayaran
      </h2>
      <ol className="mt-2 list-decimal space-y-1.5 pl-5">
        <li>Nilai sewa disepakati sebesar <strong>{rupiah(total)}</strong>.</li>
        <li>
          Pembayaran yang telah diterima sebesar <strong>{rupiah(dibayar)}</strong>
          {sisa > 0 ? (
            <>
              {" "}
              dan sisa <strong>{rupiah(sisa)}</strong> dibayar paling lambat{" "}
              <strong>{tanggalPanjang(trx?.tanggal_jatuh_tempo)}</strong>.
            </>
          ) : (
            " dan dinyatakan lunas."
          )}
        </li>
        <li>
          Setiap pembayaran dicatat dan diterbitkan kuitansi digital melalui{" "}
          {setting?.nama_aplikasi || "SawahKu"}.
        </li>
      </ol>

      <h2 className="mt-5 text-sm font-black uppercase tracking-wide text-slate-900">
        Pasal 5 — Hak dan Kewajiban
      </h2>
      <ol className="mt-2 list-decimal space-y-1.5 pl-5">
        <li>
          Pihak Kedua berhak menggarap lahan untuk budidaya pertanian selama masa
          sewa dan wajib menjaga kondisi lahan serta batas petak.
        </li>
        <li>
          Pihak Kedua dilarang mengalihkan hak sewa kepada pihak lain tanpa
          persetujuan tertulis Pihak Pertama.
        </li>
        <li>
          Pihak Pertama menjamin lahan bebas dari sengketa dan dapat digunakan
          sesuai peruntukannya.
        </li>
        <li>
          Biaya operasional budidaya menjadi tanggungan Pihak Kedua, kecuali
          disepakati lain secara tertulis.
        </li>
      </ol>

      <h2 className="mt-5 text-sm font-black uppercase tracking-wide text-slate-900">
        Pasal 6 — Penutup
      </h2>
      <p className="mt-2">
        Perjanjian ini dibuat secara sadar tanpa paksaan. Hal-hal yang belum
        diatur akan diselesaikan secara musyawarah dan dituangkan dalam addendum
        tertulis.
      </p>

      <div className="mt-10 grid grid-cols-2 gap-8 text-center text-xs">
        <div>
          <p className="text-slate-600">Pihak Pertama</p>
          <div className="flex h-16 items-end justify-center">
            <img
              src={ttdPengelola}
              alt="Tanda tangan pihak pertama"
              className="max-h-16 object-contain"
            />
          </div>
          <div className="border-t border-slate-400 pt-1 font-bold text-slate-900">
            {pengelola}
          </div>
        </div>
        <div>
          <p className="text-slate-600">Pihak Kedua</p>
          <div className="flex h-16 items-end justify-center">
            {ttdUrl ? (
              <img
                src={ttdUrl}
                alt="Tanda tangan penyewa"
                className="max-h-16 object-contain"
              />
            ) : null}
          </div>
          <div className="border-t border-slate-400 pt-1 font-bold text-slate-900">
            {penyewaNama}
          </div>
        </div>
      </div>

      <p className="mt-6 text-center text-[10px] text-slate-400">
        Dokumen ini dihasilkan melalui {setting?.nama_aplikasi || "SawahKu"}.
      </p>
    </div>
  );
}
