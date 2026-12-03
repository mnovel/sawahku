import { useEffect, useState, useMemo } from "react";
import { pb } from "../lib/pb";
import { useNotify } from "../contexts/NotificationContext";
import SearchableSelect from "../components/ui/SearchableSelect";
import {
  FileText,
  Download,
  Banknote,
  TrendingUp,
  AlertCircle,
  CheckCircle2,
  Filter,
  RotateCcw,
  Sprout,
  Wallet,
  PieChart,
  Receipt,
  Plus,
  Trash2,
} from "lucide-react";

interface Sawah {
  id: string;
  nama: string;
}

interface Penyewa {
  id: string;
  nama: string;
}

interface TransaksiLaporan {
  id: string;
  sawah: string;
  penyewa: string;
  harga_sewa: number;
  nominal_dibayar: number;
  status_bayar: string;
  tanggal_mulai: string;
  created: string;
  expand?: {
    sawah?: { id: string; nama: string };
    penyewa?: { id: string; nama: string };
  };
}

interface RiwayatBayar {
  id: string;
  transaksi: string;
  nominal: number;
  tanggal: string;
  created: string;
  expand?: {
    transaksi?: {
      id: string;
      sawah?: string;
      penyewa?: string;
      expand?: {
        sawah?: { id: string; nama: string };
        penyewa?: { id: string; nama: string };
      };
    };
  };
}

interface BiayaOperasional {
  id: string;
  tanggal: string;
  kategori: string;
  nominal: number;
  keterangan?: string;
  sawah?: string;
  expand?: { sawah?: { id: string; nama: string } };
}

const KATEGORI_BIAYA = [
  { value: "bibit", label: "Bibit" },
  { value: "pupuk", label: "Pupuk" },
  { value: "pestisida", label: "Pestisida" },
  { value: "upah", label: "Upah Tenaga Kerja" },
  { value: "sewa_alat", label: "Sewa Alat" },
  { value: "lain", label: "Lain-lain" },
];

export default function Laporan() {
  const { toast } = useNotify();
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<
    "ringkasan" | "riwayat" | "kontrak" | "rekap" | "biaya"
  >("ringkasan");

  // Master Data untuk Filter
  const [sawahList, setSawahList] = useState<Sawah[]>([]);
  const [penyewaList, setPenyewaList] = useState<Penyewa[]>([]);

  // State Filter
  const [filterBulan, setFilterBulan] = useState<string>(""); // Format: "YYYY-MM"
  const [filterSawah, setFilterSawah] = useState<string>(""); // Sawah ID
  const [filterPenyewa, setFilterPenyewa] = useState<string>(""); // Penyewa ID

  const [transaksiList, setTransaksiList] = useState<TransaksiLaporan[]>([]);
  const [riwayatBayarList, setRiwayatBayarList] = useState<RiwayatBayar[]>([]);
  const [biayaList, setBiayaList] = useState<BiayaOperasional[]>([]);
  const [biayaTersedia, setBiayaTersedia] = useState(true);
  const [savingBiaya, setSavingBiaya] = useState(false);
  const [biayaForm, setBiayaForm] = useState({
    tanggal: new Date().toISOString().slice(0, 10),
    kategori: "bibit",
    nominal: "",
    keterangan: "",
    sawah: "",
  });

  useEffect(() => {
    async function fetchLaporanData() {
      try {
        setLoading(true);

        const [sawahRes, penyewaRes, trxRes, bayarRes] = await Promise.all([
          pb.collection("sawah").getFullList<Sawah>({ sort: "nama" }),
          pb.collection("penyewa").getFullList<Penyewa>({ sort: "nama" }),
          pb.collection("transaksi_sewa").getFullList<TransaksiLaporan>({
            expand: "sawah,penyewa",
            sort: "-created",
          }),
          pb.collection("riwayat_bayar").getFullList<RiwayatBayar>({
            expand: "transaksi.sawah,transaksi.penyewa",
            sort: "-tanggal",
          }),
        ]);

        setSawahList(sawahRes);
        setPenyewaList(penyewaRes);
        setTransaksiList(trxRes);
        setRiwayatBayarList(bayarRes);

        // Koleksi biaya operasional bisa belum ada pada instalasi lama.
        try {
          const biayaRes = await pb
            .collection("biaya_operasional")
            .getFullList<BiayaOperasional>({ expand: "sawah", sort: "-tanggal" });
          setBiayaList(biayaRes);
          setBiayaTersedia(true);
        } catch (err) {
          console.warn("Koleksi biaya_operasional belum tersedia:", err);
          setBiayaTersedia(false);
        }
      } catch (err) {
        console.error("Gagal memuat data laporan:", err);
        toast("Gagal memuat data laporan dari server.", "error");
      } finally {
        setLoading(false);
      }
    }

    fetchLaporanData();
  }, [toast]);

  const handleResetFilter = () => {
    setFilterBulan("");
    setFilterSawah("");
    setFilterPenyewa("");
    toast("Filter berhasil direset.", "info");
  };

  const filteredTransaksiList = useMemo(() => {
    return transaksiList.filter((t) => {
      const matchSawah = filterSawah ? t.sawah === filterSawah : true;
      const matchPenyewa = filterPenyewa ? t.penyewa === filterPenyewa : true;
      return matchSawah && matchPenyewa;
    });
  }, [transaksiList, filterSawah, filterPenyewa]);

  const filteredRiwayatList = useMemo(() => {
    return riwayatBayarList.filter((item) => {
      const tanggalItem = item.tanggal || item.created;
      const matchBulan = filterBulan
        ? tanggalItem.startsWith(filterBulan)
        : true;

      const trx = item.expand?.transaksi;
      const matchSawah = filterSawah ? trx?.sawah === filterSawah : true;
      const matchPenyewa = filterPenyewa
        ? trx?.penyewa === filterPenyewa
        : true;

      return matchBulan && matchSawah && matchPenyewa;
    });
  }, [riwayatBayarList, filterBulan, filterSawah, filterPenyewa]);

  const totalPotensiKontrak = filteredTransaksiList.reduce(
    (acc, curr) => acc + (curr.harga_sewa || 0),
    0,
  );
  const totalKasMasuk = filteredRiwayatList.reduce(
    (acc, curr) => acc + (curr.nominal || 0),
    0,
  );

  const totalTunggakan = filteredTransaksiList
    .filter((t) => t.status_bayar !== "lunas")
    .reduce(
      (acc, curr) => acc + (curr.harga_sewa - (curr.nominal_dibayar || 0)),
      0,
    );

  const transaksiLunasCount = filteredTransaksiList.filter(
    (t) => t.status_bayar === "lunas",
  ).length;
  const transaksiBelumLunasCount = filteredTransaksiList.filter(
    (t) => t.status_bayar !== "lunas",
  ).length;

  const filteredBiayaList = useMemo(() => {
    return biayaList.filter((b) => {
      const matchBulan = filterBulan
        ? (b.tanggal || "").startsWith(filterBulan)
        : true;
      const matchSawah = filterSawah ? b.sawah === filterSawah : true;
      return matchBulan && matchSawah;
    });
  }, [biayaList, filterBulan, filterSawah]);

  const totalBiaya = filteredBiayaList.reduce(
    (acc, curr) => acc + (curr.nominal || 0),
    0,
  );
  const labaBersih = totalKasMasuk - totalBiaya;

  // Rekap per petak: nilai kontrak, kas masuk, tunggakan, biaya, dan laba.
  const rekapSawah = useMemo(() => {
    type Row = {
      id: string;
      nama: string;
      kontrak: number;
      nilai: number;
      masuk: number;
      tunggakan: number;
      biaya: number;
    };
    const rows = new Map<string, Row>();
    const ensure = (id: string, nama: string) => {
      if (!rows.has(id)) {
        rows.set(id, {
          id,
          nama,
          kontrak: 0,
          nilai: 0,
          masuk: 0,
          tunggakan: 0,
          biaya: 0,
        });
      }
      return rows.get(id)!;
    };

    filteredTransaksiList.forEach((t) => {
      const row = ensure(
        t.sawah || "tanpa",
        t.expand?.sawah?.nama || "Tanpa Sawah",
      );
      row.kontrak += 1;
      row.nilai += t.harga_sewa || 0;
      row.tunggakan += Math.max(
        0,
        (t.harga_sewa || 0) - (t.nominal_dibayar || 0),
      );
    });

    filteredRiwayatList.forEach((item) => {
      const trx = item.expand?.transaksi;
      const row = ensure(
        trx?.sawah || "tanpa",
        trx?.expand?.sawah?.nama || "Tanpa Sawah",
      );
      row.masuk += item.nominal || 0;
    });

    filteredBiayaList.forEach((b) => {
      const row = ensure(
        b.sawah || "tanpa",
        b.expand?.sawah?.nama || "Tanpa Sawah",
      );
      row.biaya += b.nominal || 0;
    });

    return Array.from(rows.values()).sort((a, b) => b.nilai - a.nilai);
  }, [filteredTransaksiList, filteredRiwayatList, filteredBiayaList]);

  const handleTambahBiaya = async (e: React.FormEvent) => {
    e.preventDefault();
    const nominal = Number(String(biayaForm.nominal).replace(/\D/g, ""));
    if (!biayaForm.tanggal || !nominal) {
      toast("Lengkapi tanggal dan nominal biaya.", "warning");
      return;
    }
    setSavingBiaya(true);
    try {
      const payload: Record<string, unknown> = {
        tanggal: new Date(`${biayaForm.tanggal}T00:00:00`).toISOString(),
        kategori: biayaForm.kategori,
        nominal,
        keterangan: biayaForm.keterangan,
      };
      if (biayaForm.sawah) payload.sawah = biayaForm.sawah;

      const created = await pb
        .collection("biaya_operasional")
        .create<BiayaOperasional>(payload);
      const lengkap = await pb
        .collection("biaya_operasional")
        .getOne<BiayaOperasional>(created.id, { expand: "sawah" });
      setBiayaList((prev) => [lengkap, ...prev]);
      setBiayaForm((prev) => ({
        ...prev,
        nominal: "",
        keterangan: "",
      }));
      toast("Biaya operasional berhasil dicatat.", "success");
    } catch (err) {
      console.error("Gagal menyimpan biaya:", err);
      toast("Gagal menyimpan biaya operasional.", "error");
    } finally {
      setSavingBiaya(false);
    }
  };

  const handleHapusBiaya = async (id: string) => {
    if (!window.confirm("Hapus catatan biaya ini?")) return;
    try {
      await pb.collection("biaya_operasional").delete(id);
      setBiayaList((prev) => prev.filter((b) => b.id !== id));
      toast("Catatan biaya dihapus.", "success");
    } catch (err) {
      console.error("Gagal menghapus biaya:", err);
      toast("Gagal menghapus catatan biaya.", "error");
    }
  };

  const formatDate = (dateStr: string) => {
    if (!dateStr) return "-";
    return new Date(dateStr).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  const downloadCSV = (
    namaFile: string,
    header: string[],
    rows: (string | number)[][],
  ) => {
    const escape = (value: string | number) =>
      `"${String(value ?? "").replace(/"/g, '""')}"`;
    const csv = [header, ...rows]
      .map((row) => row.map(escape).join(","))
      .join("\r\n");
    // BOM membantu Excel membaca karakter Indonesia dengan benar.
    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `laporan_${namaFile}_${filterBulan || "semua"}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast("Laporan berhasil diunduh dalam format CSV.", "success");
  };

  const handleExportCSV = () => {
    if (activeTab === "riwayat") {
      if (filteredRiwayatList.length === 0) {
        toast("Tidak ada riwayat setoran untuk diexport.", "warning");
        return;
      }
      downloadCSV(
        "riwayat_setoran",
        ["ID", "Tanggal", "Penyewa", "Sawah", "Nominal"],
        filteredRiwayatList.map((item) => [
          item.id,
          item.tanggal || item.created,
          item.expand?.transaksi?.expand?.penyewa?.nama || "-",
          item.expand?.transaksi?.expand?.sawah?.nama || "-",
          item.nominal || 0,
        ]),
      );
      return;
    }

    if (activeTab === "kontrak") {
      if (filteredTransaksiList.length === 0) {
        toast("Tidak ada kontrak untuk diexport.", "warning");
        return;
      }
      downloadCSV(
        "status_kontrak",
        [
          "ID",
          "Penyewa",
          "Sawah",
          "Mulai Sewa",
          "Nilai Kontrak",
          "Dibayar",
          "Sisa",
          "Status",
        ],
        filteredTransaksiList.map((t) => [
          t.id,
          t.expand?.penyewa?.nama || "-",
          t.expand?.sawah?.nama || "-",
          t.tanggal_mulai,
          t.harga_sewa || 0,
          t.nominal_dibayar || 0,
          Math.max(0, (t.harga_sewa || 0) - (t.nominal_dibayar || 0)),
          t.status_bayar,
        ]),
      );
      return;
    }

    if (activeTab === "rekap") {
      if (rekapSawah.length === 0) {
        toast("Tidak ada data rekap untuk diexport.", "warning");
        return;
      }
      downloadCSV(
        "rekap_lahan",
        [
          "Sawah",
          "Jumlah Kontrak",
          "Nilai Kontrak",
          "Kas Masuk",
          "Tunggakan",
          "Biaya Operasional",
          "Laba Bersih",
        ],
        rekapSawah.map((row) => [
          row.nama,
          row.kontrak,
          row.nilai,
          row.masuk,
          row.tunggakan,
          row.biaya,
          row.masuk - row.biaya,
        ]),
      );
      return;
    }

    if (activeTab === "biaya") {
      if (filteredBiayaList.length === 0) {
        toast("Tidak ada biaya operasional untuk diexport.", "warning");
        return;
      }
      downloadCSV(
        "biaya_operasional",
        ["Tanggal", "Kategori", "Sawah", "Nominal", "Keterangan"],
        filteredBiayaList.map((b) => [
          b.tanggal,
          KATEGORI_BIAYA.find((k) => k.value === b.kategori)?.label ||
            b.kategori,
          b.expand?.sawah?.nama || "-",
          b.nominal || 0,
          b.keterangan || "-",
        ]),
      );
      return;
    }

    downloadCSV(
      "ringkasan_keuangan",
      ["Keterangan", "Nilai"],
      [
        ["Total Kas Masuk", totalKasMasuk],
        ["Potensi Kontrak Sewa", totalPotensiKontrak],
        ["Sisa / Piutang Menunggak", totalTunggakan],
        ["Biaya Operasional", totalBiaya],
        ["Laba Bersih (Kas - Biaya)", labaBersih],
      ],
    );
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* HEADER PAGE */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 flex items-center gap-2">
            <FileText className="text-emerald-600 shrink-0" size={26} /> Laporan
            & Keuangan
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Rekapitulasi arus kas setoran, status tagihan, biaya operasional,
            dan laba rugi tiap lahan.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleExportCSV}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2.5 rounded-xl text-xs font-bold transition-all shadow-sm cursor-pointer"
          >
            <Download size={16} /> Export CSV
          </button>
        </div>
      </div>

      {/* PANEL FILTER */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
            <Filter size={18} className="text-emerald-600" /> Filter Laporan
          </h3>
          {(filterBulan || filterSawah || filterPenyewa) && (
            <button
              onClick={handleResetFilter}
              className="text-xs text-red-600 hover:text-red-700 font-semibold flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw size={14} /> Reset Filter
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              Bulan & Tahun
            </label>
            <input
              type="month"
              value={filterBulan}
              onChange={(e) => setFilterBulan(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-medium text-slate-800 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              Petak Sawah
            </label>
            <select
              value={filterSawah}
              onChange={(e) => setFilterSawah(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-medium text-slate-800 focus:outline-none focus:border-emerald-500"
            >
              <option value="">Semua Sawah</option>
              {sawahList.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nama}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              Penyewa
            </label>
            <SearchableSelect
              size="sm"
              value={filterPenyewa}
              onChange={setFilterPenyewa}
              emptyLabel="Semua Penyewa"
              placeholder="Semua Penyewa"
              ariaLabel="Filter penyewa"
              inputClassName="bg-slate-50 border-slate-200"
              options={penyewaList.map((p) => ({ value: p.id, label: p.nama }))}
            />
          </div>
        </div>
      </div>

      {/* KARTU STATISTIK UTAMA */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="p-3.5 rounded-xl bg-emerald-500 text-white shrink-0">
            <Banknote size={24} />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Total Kas Masuk
            </p>
            <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-0.5 truncate">
              Rp {totalKasMasuk.toLocaleString("id-ID")}
            </h3>
            <p className="text-xs text-emerald-600 font-medium mt-0.5">
              Berdasarkan filter aktif
            </p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="p-3.5 rounded-xl bg-amber-500 text-white shrink-0">
            <TrendingUp size={24} />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Potensi Kontrak Sewa
            </p>
            <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-0.5 truncate">
              Rp {totalPotensiKontrak.toLocaleString("id-ID")}
            </h3>
            <p className="text-xs text-amber-600 font-medium mt-0.5">
              Nilai kontrak tersaring
            </p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="p-3.5 rounded-xl bg-red-500 text-white shrink-0">
            <AlertCircle size={24} />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Sisa / Piutang Menunggak
            </p>
            <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-0.5 truncate">
              Rp {totalTunggakan.toLocaleString("id-ID")}
            </h3>
            <p className="text-xs text-red-600 font-medium mt-0.5">
              {transaksiBelumLunasCount} kontrak belum lunas
            </p>
          </div>
        </div>
      </div>

      {/* TAB NAVIGASI LAPORAN */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="flex flex-wrap border-b border-slate-200 bg-slate-50/60 p-3 gap-2">
          <button
            onClick={() => setActiveTab("ringkasan")}
            className={`flex-1 sm:flex-none px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer text-center ${
              activeTab === "ringkasan"
                ? "bg-white text-emerald-700 shadow-xs border border-slate-200/80"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Ringkasan Keuangan
          </button>
          <button
            onClick={() => setActiveTab("riwayat")}
            className={`flex-1 sm:flex-none px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer text-center ${
              activeTab === "riwayat"
                ? "bg-white text-emerald-700 shadow-xs border border-slate-200/80"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Riwayat Setoran ({filteredRiwayatList.length})
          </button>
          <button
            onClick={() => setActiveTab("kontrak")}
            className={`flex-1 sm:flex-none px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer text-center ${
              activeTab === "kontrak"
                ? "bg-white text-emerald-700 shadow-xs border border-slate-200/80"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Status Kontrak ({filteredTransaksiList.length})
          </button>
          <button
            onClick={() => setActiveTab("rekap")}
            className={`flex-1 sm:flex-none px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer text-center ${
              activeTab === "rekap"
                ? "bg-white text-emerald-700 shadow-xs border border-slate-200/80"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Rekap per Lahan
          </button>
          <button
            onClick={() => setActiveTab("biaya")}
            className={`flex-1 sm:flex-none px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer text-center ${
              activeTab === "biaya"
                ? "bg-white text-emerald-700 shadow-xs border border-slate-200/80"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Biaya Operasional ({filteredBiayaList.length})
          </button>
        </div>

        <div className="p-4 sm:p-6">
          {loading ? (
            <div className="py-16 text-center text-slate-400 text-sm">
              Memuat data laporan...
            </div>
          ) : activeTab === "ringkasan" ? (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-slate-50 border border-slate-200 p-5 rounded-2xl space-y-3">
                  <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                    <CheckCircle2 size={18} className="text-emerald-600" />{" "}
                    Status Pembayaran Kontrak
                  </h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between items-center bg-white p-3 rounded-xl border border-slate-100">
                      <span className="text-slate-600">Kontrak Lunas</span>
                      <span className="font-bold text-emerald-600">
                        {transaksiLunasCount} Kontrak
                      </span>
                    </div>
                    <div className="flex justify-between items-center bg-white p-3 rounded-xl border border-slate-100">
                      <span className="text-slate-600">
                        Kontrak Belum Lunas / Menunggak
                      </span>
                      <span className="font-bold text-red-600">
                        {transaksiBelumLunasCount} Kontrak
                      </span>
                    </div>
                  </div>
                </div>

                <div className="bg-slate-50 border border-slate-200 p-5 rounded-2xl space-y-3">
                  <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                    <Filter size={18} className="text-blue-600" /> Informasi
                    Filter Aktif
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Ringkasan dan data di bawah ini telah disesuaikan secara
                    otomatis berdasarkan parameter filter bulan, sawah, dan
                    penyewa yang Anda pilih di atas.
                  </p>
                </div>
              </div>

              <div className="overflow-hidden rounded-2xl border border-slate-200">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-5 py-4">
                  <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                    <PieChart size={18} className="text-blue-600" /> Laba Rugi
                    Berdasarkan Kas
                  </h3>
                  <span className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-500">
                    {filterBulan || "Semua periode"}
                  </span>
                </div>
                <div className="divide-y divide-slate-100 text-sm">
                  <div className="flex items-center justify-between px-5 py-3">
                    <span className="text-slate-600">Kas masuk (setoran)</span>
                    <span className="font-bold text-emerald-600">
                      Rp {totalKasMasuk.toLocaleString("id-ID")}
                    </span>
                  </div>
                  <div className="flex items-center justify-between px-5 py-3">
                    <span className="text-slate-600">Biaya operasional</span>
                    <span className="font-bold text-red-600">
                      - Rp {totalBiaya.toLocaleString("id-ID")}
                    </span>
                  </div>
                  <div className="flex items-center justify-between bg-slate-50/70 px-5 py-3.5">
                    <span className="font-bold text-slate-800">
                      Laba bersih
                    </span>
                    <span
                      className={`text-base font-black ${
                        labaBersih < 0 ? "text-red-600" : "text-emerald-700"
                      }`}
                    >
                      Rp {labaBersih.toLocaleString("id-ID")}
                    </span>
                  </div>
                </div>
                {!biayaTersedia && (
                  <p className="border-t border-amber-100 bg-amber-50 px-5 py-3 text-[11px] text-amber-700">
                    Koleksi biaya operasional belum ada di server. Jalankan
                    migrasi PocketBase agar pencatatan biaya bisa digunakan.
                  </p>
                )}
              </div>
            </div>
          ) : activeTab === "riwayat" ? (
            <div>
              {/* TAMPILAN CARD KHUSUS HP */}
              <div className="grid grid-cols-1 gap-3 sm:hidden">
                {filteredRiwayatList.length === 0 ? (
                  <div className="text-center py-8 text-slate-400 text-xs">
                    Tidak ada riwayat setoran yang sesuai dengan filter.
                  </div>
                ) : (
                  filteredRiwayatList.map((item) => (
                    <div
                      key={item.id}
                      className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2 text-xs"
                    >
                      <div className="flex justify-between items-start">
                        <div>
                          <span className="font-bold text-slate-900 block text-sm">
                            {item.expand?.transaksi?.expand?.penyewa?.nama ||
                              "Penyewa Dihapus"}
                          </span>
                          <span className="text-slate-500 font-medium block mt-0.5">
                            {item.expand?.transaksi?.expand?.sawah?.nama ||
                              "Sawah Dihapus"}
                          </span>
                        </div>
                        <span className="text-[11px] text-slate-500 bg-white px-2 py-1 rounded-lg border border-slate-200">
                          {formatDate(item.tanggal || item.created)}
                        </span>
                      </div>
                      <div className="pt-2 border-t border-slate-200/60 flex justify-between items-center">
                        <span className="text-slate-500 font-semibold">
                          Nominal Setoran:
                        </span>
                        <span className="font-extrabold text-emerald-600 text-sm">
                          Rp {(item.nominal || 0).toLocaleString("id-ID")}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* TAMPILAN TABEL UNTUK DESKTOP */}
              <div className="hidden sm:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                    <tr>
                      <th className="px-4 py-3">Tanggal Setor</th>
                      <th className="px-4 py-3">Penyewa</th>
                      <th className="px-4 py-3">Sawah</th>
                      <th className="px-4 py-3 text-right">Nominal Masuk</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {filteredRiwayatList.length === 0 ? (
                      <tr>
                        <td
                          colSpan={4}
                          className="text-center py-8 text-slate-400 text-xs"
                        >
                          Tidak ada riwayat setoran yang sesuai dengan filter.
                        </td>
                      </tr>
                    ) : (
                      filteredRiwayatList.map((item) => (
                        <tr
                          key={item.id}
                          className="hover:bg-slate-50/80 transition-colors"
                        >
                          <td className="px-4 py-3.5 text-slate-600 text-xs font-medium">
                            {formatDate(item.tanggal || item.created)}
                          </td>
                          <td className="px-4 py-3.5 font-semibold text-slate-900">
                            {item.expand?.transaksi?.expand?.penyewa?.nama ||
                              "Penyewa Dihapus"}
                          </td>
                          <td className="px-4 py-3.5 text-slate-700">
                            {item.expand?.transaksi?.expand?.sawah?.nama ||
                              "Sawah Dihapus"}
                          </td>
                          <td className="px-4 py-3.5 text-right font-extrabold text-emerald-600">
                            Rp {(item.nominal || 0).toLocaleString("id-ID")}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          ) : activeTab === "kontrak" ? (
            <div>
              {/* TAMPILAN CARD KHUSUS HP */}
              <div className="grid grid-cols-1 gap-3 sm:hidden">
                {filteredTransaksiList.length === 0 ? (
                  <div className="text-center py-8 text-slate-400 text-xs">
                    Tidak ada data kontrak yang sesuai dengan filter.
                  </div>
                ) : (
                  filteredTransaksiList.map((t) => {
                    const isLunas = t.status_bayar === "lunas";
                    const sisa = t.harga_sewa - (t.nominal_dibayar || 0);

                    return (
                      <div
                        key={t.id}
                        className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3 text-xs"
                      >
                        <div className="flex justify-between items-start">
                          <div>
                            <span className="font-bold text-slate-900 block text-sm">
                              {t.expand?.penyewa?.nama || "Penyewa Dihapus"}
                            </span>
                            <span className="text-emerald-700 font-semibold block mt-0.5">
                              {t.expand?.sawah?.nama || "Sawah Dihapus"}
                            </span>
                          </div>
                          <span className="text-[11px] text-slate-500 bg-white px-2 py-1 rounded-lg border border-slate-200">
                            Mulai: {formatDate(t.tanggal_mulai)}
                          </span>
                        </div>

                        <div className="bg-white p-3 rounded-lg border border-slate-100 flex justify-between items-center">
                          <span className="text-slate-500">Nilai Kontrak:</span>
                          <span className="font-bold text-slate-800">
                            Rp {t.harga_sewa.toLocaleString("id-ID")}
                          </span>
                        </div>

                        <div className="flex justify-between items-center pt-1">
                          <span className="text-slate-500 font-semibold">
                            Status Bayar:
                          </span>
                          <span
                            className={`inline-flex px-2.5 py-1 rounded-full text-[11px] font-bold ${
                              isLunas
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-red-100 text-red-800"
                            }`}
                          >
                            {isLunas
                              ? "Lunas"
                              : `Kurang: Rp ${sisa.toLocaleString("id-ID")}`}
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* TAMPILAN TABEL UNTUK DESKTOP */}
              <div className="hidden sm:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                    <tr>
                      <th className="px-4 py-3">Penyewa & Sawah</th>
                      <th className="px-4 py-3">Mulai Sewa</th>
                      <th className="px-4 py-3">Harga Kontrak</th>
                      <th className="px-4 py-3">Status Bayar</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {filteredTransaksiList.length === 0 ? (
                      <tr>
                        <td
                          colSpan={4}
                          className="text-center py-8 text-slate-400 text-xs"
                        >
                          Tidak ada data kontrak yang sesuai dengan filter.
                        </td>
                      </tr>
                    ) : (
                      filteredTransaksiList.map((t) => {
                        const isLunas = t.status_bayar === "lunas";
                        const sisa = t.harga_sewa - (t.nominal_dibayar || 0);

                        return (
                          <tr
                            key={t.id}
                            className="hover:bg-slate-50/80 transition-colors"
                          >
                            <td className="px-4 py-3.5">
                              <div className="font-semibold text-slate-900">
                                {t.expand?.penyewa?.nama || "Penyewa Dihapus"}
                              </div>
                              <div className="text-xs text-slate-500 mt-0.5">
                                {t.expand?.sawah?.nama || "Sawah Dihapus"}
                              </div>
                            </td>
                            <td className="px-4 py-3.5 text-slate-600 text-xs">
                              {formatDate(t.tanggal_mulai)}
                            </td>
                            <td className="px-4 py-3.5 font-bold text-slate-800">
                              Rp {t.harga_sewa.toLocaleString("id-ID")}
                            </td>
                            <td className="px-4 py-3.5">
                              <span
                                className={`inline-flex px-3 py-1 rounded-full text-xs font-bold ${
                                  isLunas
                                    ? "bg-emerald-100 text-emerald-800"
                                    : "bg-red-100 text-red-800"
                                }`}
                              >
                                {isLunas
                                  ? "Lunas"
                                  : `Kurang: Rp ${sisa.toLocaleString("id-ID")}`}
                              </span>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          ) : activeTab === "rekap" ? (
            <div className="space-y-4">
              {rekapSawah.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-400">
                  Tidak ada data lahan yang sesuai filter.
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 gap-3 sm:hidden">
                    {rekapSawah.map((row) => (
                      <div
                        key={row.id}
                        className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
                            <Sprout size={14} className="text-emerald-600" />
                            {row.nama}
                          </span>
                          <span className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] text-slate-500">
                            {row.kontrak} kontrak
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Kas masuk</span>
                          <span className="font-bold text-emerald-600">
                            Rp {row.masuk.toLocaleString("id-ID")}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Tunggakan</span>
                          <span className="font-semibold text-red-600">
                            Rp {row.tunggakan.toLocaleString("id-ID")}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Biaya</span>
                          <span className="font-semibold text-amber-600">
                            Rp {row.biaya.toLocaleString("id-ID")}
                          </span>
                        </div>
                        <div className="flex justify-between border-t border-slate-200 pt-2">
                          <span className="font-semibold text-slate-700">
                            Laba bersih
                          </span>
                          <span
                            className={`font-extrabold ${
                              row.masuk - row.biaya < 0
                                ? "text-red-600"
                                : "text-emerald-700"
                            }`}
                          >
                            Rp {(row.masuk - row.biaya).toLocaleString("id-ID")}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="hidden overflow-x-auto sm:block">
                    <table className="w-full border-collapse text-left">
                      <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-400">
                        <tr>
                          <th className="px-4 py-3">Lahan</th>
                          <th className="px-4 py-3 text-center">Kontrak</th>
                          <th className="px-4 py-3 text-right">Nilai Kontrak</th>
                          <th className="px-4 py-3 text-right">Kas Masuk</th>
                          <th className="px-4 py-3 text-right">Tunggakan</th>
                          <th className="px-4 py-3 text-right">Biaya</th>
                          <th className="px-4 py-3 text-right">Laba</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-sm">
                        {rekapSawah.map((row) => (
                          <tr
                            key={row.id}
                            className="transition-colors hover:bg-slate-50/80"
                          >
                            <td className="px-4 py-3.5 font-semibold text-slate-900">
                              {row.nama}
                            </td>
                            <td className="px-4 py-3.5 text-center text-xs text-slate-600">
                              {row.kontrak}
                            </td>
                            <td className="px-4 py-3.5 text-right text-slate-700">
                              Rp {row.nilai.toLocaleString("id-ID")}
                            </td>
                            <td className="px-4 py-3.5 text-right font-bold text-emerald-600">
                              Rp {row.masuk.toLocaleString("id-ID")}
                            </td>
                            <td className="px-4 py-3.5 text-right text-red-600">
                              Rp {row.tunggakan.toLocaleString("id-ID")}
                            </td>
                            <td className="px-4 py-3.5 text-right text-amber-600">
                              Rp {row.biaya.toLocaleString("id-ID")}
                            </td>
                            <td
                              className={`px-4 py-3.5 text-right font-extrabold ${
                                row.masuk - row.biaya < 0
                                  ? "text-red-600"
                                  : "text-emerald-700"
                              }`}
                            >
                              Rp {(row.masuk - row.biaya).toLocaleString("id-ID")}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot className="border-t-2 border-slate-200 bg-slate-50/80 text-sm font-bold text-slate-800">
                        <tr>
                          <td className="px-4 py-3">Total</td>
                          <td className="px-4 py-3 text-center">
                            {rekapSawah.reduce((a, r) => a + r.kontrak, 0)}
                          </td>
                          <td className="px-4 py-3 text-right">
                            Rp{" "}
                            {rekapSawah
                              .reduce((a, r) => a + r.nilai, 0)
                              .toLocaleString("id-ID")}
                          </td>
                          <td className="px-4 py-3 text-right text-emerald-700">
                            Rp{" "}
                            {rekapSawah
                              .reduce((a, r) => a + r.masuk, 0)
                              .toLocaleString("id-ID")}
                          </td>
                          <td className="px-4 py-3 text-right text-red-600">
                            Rp{" "}
                            {rekapSawah
                              .reduce((a, r) => a + r.tunggakan, 0)
                              .toLocaleString("id-ID")}
                          </td>
                          <td className="px-4 py-3 text-right text-amber-700">
                            Rp{" "}
                            {rekapSawah
                              .reduce((a, r) => a + r.biaya, 0)
                              .toLocaleString("id-ID")}
                          </td>
                          <td className="px-4 py-3 text-right">
                            Rp{" "}
                            {rekapSawah
                              .reduce((a, r) => a + r.masuk - r.biaya, 0)
                              .toLocaleString("id-ID")}
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </>
              )}
            </div>
          ) : (
            <div className="space-y-5">
              {!biayaTersedia ? (
                <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-800">
                  <p className="flex items-center gap-2 font-bold">
                    <AlertCircle size={18} /> Koleksi biaya belum tersedia
                  </p>
                  <p className="mt-1 text-xs leading-relaxed">
                    Jalankan migrasi PocketBase terbaru (biaya_operasional)
                    agar biaya operasional bisa dicatat dan dihitung pada laba
                    rugi.
                  </p>
                </div>
              ) : (
                <form
                  onSubmit={handleTambahBiaya}
                  className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:p-5"
                >
                  <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                    <Receipt size={18} className="text-amber-600" /> Catat
                    Biaya Operasional
                  </h3>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                        Tanggal
                      </label>
                      <input
                        type="date"
                        required
                        value={biayaForm.tanggal}
                        onChange={(e) =>
                          setBiayaForm({
                            ...biayaForm,
                            tanggal: e.target.value,
                          })
                        }
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-emerald-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                        Kategori
                      </label>
                      <select
                        value={biayaForm.kategori}
                        onChange={(e) =>
                          setBiayaForm({
                            ...biayaForm,
                            kategori: e.target.value,
                          })
                        }
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-emerald-500 focus:outline-none"
                      >
                        {KATEGORI_BIAYA.map((k) => (
                          <option key={k.value} value={k.value}>
                            {k.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                        Lahan (Opsional)
                      </label>
                      <select
                        value={biayaForm.sawah}
                        onChange={(e) =>
                          setBiayaForm({
                            ...biayaForm,
                            sawah: e.target.value,
                          })
                        }
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-emerald-500 focus:outline-none"
                      >
                        <option value="">Umum / Semua Lahan</option>
                        {sawahList.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.nama}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                        Nominal
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        required
                        placeholder="Contoh: 250000"
                        value={biayaForm.nominal}
                        onChange={(e) =>
                          setBiayaForm({
                            ...biayaForm,
                            nominal: e.target.value,
                          })
                        }
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-emerald-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                        Keterangan
                      </label>
                      <input
                        type="text"
                        value={biayaForm.keterangan}
                        onChange={(e) =>
                          setBiayaForm({
                            ...biayaForm,
                            keterangan: e.target.value,
                          })
                        }
                        placeholder="Opsional"
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-emerald-500 focus:outline-none"
                      />
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-3">
                    <span className="text-xs text-slate-500">
                      Total biaya sesuai filter:{" "}
                      <strong className="text-amber-700">
                        Rp {totalBiaya.toLocaleString("id-ID")}
                      </strong>
                    </span>
                    <button
                      type="submit"
                      disabled={savingBiaya}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition-colors hover:bg-emerald-700 disabled:opacity-60"
                    >
                      <Plus size={14} />{" "}
                      {savingBiaya ? "Menyimpan..." : "Simpan Biaya"}
                    </button>
                  </div>
                </form>
              )}

              <div>
                <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900">
                  <Wallet size={18} className="text-slate-500" /> Daftar Biaya
                </h3>
                {filteredBiayaList.length === 0 ? (
                  <div className="py-8 text-center text-xs text-slate-400">
                    Belum ada biaya operasional yang sesuai filter.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left">
                      <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-400">
                        <tr>
                          <th className="px-4 py-3">Tanggal</th>
                          <th className="px-4 py-3">Kategori</th>
                          <th className="px-4 py-3">Lahan</th>
                          <th className="px-4 py-3">Keterangan</th>
                          <th className="px-4 py-3 text-right">Nominal</th>
                          <th className="px-4 py-3 text-right">Aksi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-sm">
                        {filteredBiayaList.map((b) => (
                          <tr
                            key={b.id}
                            className="transition-colors hover:bg-slate-50/80"
                          >
                            <td className="px-4 py-3 text-xs text-slate-600">
                              {formatDate(b.tanggal)}
                            </td>
                            <td className="px-4 py-3 text-slate-700">
                              {KATEGORI_BIAYA.find(
                                (k) => k.value === b.kategori,
                              )?.label || b.kategori}
                            </td>
                            <td className="px-4 py-3 text-xs text-slate-600">
                              {b.expand?.sawah?.nama || "Umum"}
                            </td>
                            <td className="px-4 py-3 text-xs text-slate-500">
                              {b.keterangan || "-"}
                            </td>
                            <td className="px-4 py-3 text-right font-bold text-amber-600">
                              Rp {(b.nominal || 0).toLocaleString("id-ID")}
                            </td>
                            <td className="px-4 py-3 text-right">
                              <button
                                onClick={() => handleHapusBiaya(b.id)}
                                className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600"
                                title="Hapus biaya"
                              >
                                <Trash2 size={15} />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
