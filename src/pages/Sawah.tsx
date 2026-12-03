import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ROUTES } from "../routes";
import { pb } from "../lib/pb";
import { useNotify } from "../contexts/NotificationContext";
import {
  Plus,
  Pencil,
  Trash2,
  X,
  Sprout,
  Search,
  ClipboardList,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  FileText,
  ArrowUpDown,
  MapPin,
  Ruler,
  Filter,
  Map,
  ShieldCheck,
  Banknote,
} from "lucide-react";

interface SertifikatType {
  id: string;
  sawah: string;
  tipe_hak: string;
  nib: string;
  luas: number;
  url_maps?: string;
  url_bhumi?: string;
}

interface SawahType {
  id: string;
  nama: string;
  luas_total: number;
  lokasi: string;
  harga_sewa: number;
  status: string;
  url_maps?: string;
  deskripsi?: string;
  foto?: string;
  expand?: {
    "sertifikat(sawah)"?: SertifikatType[];
  };
}

const formatRupiah = (value: string | number) => {
  const numberString = value.toString().replace(/[^,\d]/g, "");
  if (!numberString) return "";
  return numberString.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
};

export default function Sawah() {
  const { toast, confirm } = useNotify();
  const navigate = useNavigate();

  const [list, setList] = useState<SawahType[]>([]);
  const [loading, setLoading] = useState(true);

  const [form, setForm] = useState({
    nama: "",
    lokasi: "",
    harga_sewa: "",
    url_maps: "",
    deskripsi: "",
  });

  // Foto lahan: file baru, pratinjau, dan penanda hapus foto lama.
  const [fotoFile, setFotoFile] = useState<File | null>(null);
  const [fotoUrl, setFotoUrl] = useState("");
  const [fotoPreview, setFotoPreview] = useState("");
  const [hapusFoto, setHapusFoto] = useState(false);

  function resetFoto(record?: SawahType) {
    setFotoFile(null);
    setHapusFoto(false);
    setFotoPreview("");
    setFotoUrl(
      record?.foto ? pb.files.getURL(record as any, record.foto) : "",
    );
  }

  const [sertifikatList, setSertifikatList] = useState<
    {
      id?: string;
      tipe_hak: string;
      nib: string;
      luas: string;
      url_maps: string;
      url_bhumi: string;
    }[]
  >([
    { tipe_hak: "hak milik", nib: "", luas: "", url_maps: "", url_bhumi: "" },
  ]);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [mapPreview, setMapPreview] = useState<string | null>(null);
  const [editId, setEditId] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState("semua");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const calculatedTotalLuas = sertifikatList.reduce((sum, cert) => {
    const val = Number(cert.luas);
    return sum + (isNaN(val) ? 0 : val);
  }, 0);

  async function load() {
    setLoading(true);
    try {
      const sortQuery = sortOrder === "asc" ? "nama" : "-nama";
      const data = await pb.collection("sawah").getFullList<SawahType>({
        sort: sortQuery,
        expand: "sertifikat(sawah)",
      });
      setList(data);
    } catch (err) {
      console.error(err);
      toast("Gagal memuat data sawah.", "error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [sortOrder]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, filterStatus, sortOrder]);

  function handleAddSertifikatField() {
    setSertifikatList([
      ...sertifikatList,
      { tipe_hak: "hak milik", nib: "", luas: "", url_maps: "", url_bhumi: "" },
    ]);
  }

  const extractMapUrl = (str?: string) => {
    if (!str) return "";
    const match = str.match(/src="([^"]+)"/) || str.match(/src='([^']+)'/);
    return match ? match[1] : str;
  };

  function handleRemoveSertifikatField(index: number) {
    if (sertifikatList.length === 1) {
      toast("Minimal harus ada 1 data sertifikat.", "warning");
      return;
    }
    const updated = sertifikatList.filter((_, i) => i !== index);
    setSertifikatList(updated);
  }

  function handleSertifikatChange(index: number, field: string, value: string) {
    const updated = [...sertifikatList];
    updated[index] = { ...updated[index], [field]: value };
    setSertifikatList(updated);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleanHarga = form.harga_sewa
      ? form.harga_sewa.replace(/\./g, "")
      : "0";

    // Baris sertifikat dianggap terisi jika salah satu kolomnya diisi.
    const sertifikatTerisi = sertifikatList.filter(
      (cert) =>
        cert.nib.trim() ||
        cert.luas.trim() ||
        cert.url_maps.trim() ||
        cert.url_bhumi.trim(),
    );

    // Validasi dilakukan sebelum menulis apa pun, supaya sertifikat lama tidak
    // terlanjur terhapus ketika data baru ternyata tidak valid.
    if (!form.nama.trim()) {
      toast("Nama sawah wajib diisi.", "warning");
      return;
    }
    if (!Number.isFinite(Number(cleanHarga)) || Number(cleanHarga) < 0) {
      toast("Harga sewa harus berupa angka yang valid.", "warning");
      return;
    }
    if (sertifikatTerisi.some((cert) => !cert.nib.trim())) {
      toast("NIB wajib diisi pada setiap sertifikat.", "warning");
      return;
    }

    const certPayloads = sertifikatTerisi.map((cert) => ({
      id: cert.id,
      tipe_hak: cert.tipe_hak,
      nib: Number(cert.nib),
      luas: Number(cert.luas || 0),
      url_maps: cert.url_maps,
      url_bhumi: cert.url_bhumi,
    }));
    if (certPayloads.some((c) => Number.isNaN(c.nib) || Number.isNaN(c.luas))) {
      toast("NIB dan luas sertifikat harus berupa angka.", "warning");
      return;
    }

    const sawahPayload = {
      nama: form.nama.trim(),
      luas_total: calculatedTotalLuas,
      lokasi: form.lokasi,
      harga_sewa: Number(cleanHarga),
      url_maps: form.url_maps,
      deskripsi: form.deskripsi,
    };

    try {
      // Kirim sebagai multipart saat ada foto baru atau foto dihapus, agar
      // PocketBase bisa memproses field file `foto`.
      const buildSawahBody = (isCreate: boolean) => {
        const payload: Record<string, unknown> = isCreate
          ? { ...sawahPayload, status: "tersedia" }
          : { ...sawahPayload };
        if (!fotoFile && !hapusFoto) return payload;

        const fd = new FormData();
        Object.entries(payload).forEach(([key, value]) =>
          fd.append(key, String(value ?? "")),
        );
        if (fotoFile) fd.append("foto", fotoFile);
        else if (hapusFoto) fd.append("foto", "");
        return fd;
      };

      let sawahId = editId;

      if (editId) {
        await pb.collection("sawah").update(editId, buildSawahBody(false));
      } else {
        const newSawah = await pb
          .collection("sawah")
          .create(buildSawahBody(true));
        sawahId = newSawah.id;
      }

      // Sinkronkan sertifikat: perbarui yang sudah ada, buat yang baru, dan
      // hapus hanya yang benar-benar dihapus pengguna.
      const certLama = await pb.collection("sertifikat").getFullList({
        filter: `sawah="${sawahId}"`,
      });
      const idDipertahankan = new Set(
        certPayloads.map((cert) => cert.id).filter(Boolean),
      );
      for (const old of certLama) {
        if (!idDipertahankan.has(old.id)) {
          await pb.collection("sertifikat").delete(old.id);
        }
      }

      for (const cert of certPayloads) {
        const data = {
          sawah: sawahId,
          tipe_hak: cert.tipe_hak,
          nib: cert.nib,
          luas: cert.luas,
          url_maps: cert.url_maps,
          url_bhumi: cert.url_bhumi,
        };
        if (cert.id) {
          await pb.collection("sertifikat").update(cert.id, data);
        } else {
          await pb.collection("sertifikat").create(data);
        }
      }

      setIsModalOpen(false);
      setForm({
        nama: "",
        lokasi: "",
        harga_sewa: "",
        url_maps: "",
        deskripsi: "",
      });
      setSertifikatList([
        {
          tipe_hak: "hak milik",
          nib: "",
          luas: "",
          url_maps: "",
          url_bhumi: "",
        },
      ]);
      setEditId(null);
      resetFoto();
      toast(
        editId
          ? "Data sawah & sertifikat berhasil diperbarui!"
          : "Sawah baru berhasil ditambahkan!",
        "success",
      );
      load();
    } catch (err) {
      console.error(err);
      toast("Gagal menyimpan data ke database.", "error");
    }
  }

  function handleDelete(id: string) {
    confirm({
      title: "Hapus Sawah?",
      message:
        "Data sawah beserta seluruh sertifikat terkait akan dihapus permanen.",
      isDestructive: true,
      onConfirm: async () => {
        try {
          // Cegah penghapusan yang akan menghapus riwayat transaksi penyewa
          // (PocketBase menghapus record yang mereferensikan secara cascade).
          const trxTerkait = await pb
            .collection("transaksi_sewa")
            .getList(1, 1, { filter: `sawah="${id}"` });
          if (trxTerkait.totalItems > 0) {
            toast(
              "Sawah tidak bisa dihapus karena masih memiliki riwayat transaksi sewa.",
              "error",
            );
            return;
          }

          const certs = await pb
            .collection("sertifikat")
            .getFullList({ filter: `sawah="${id}"` });
          for (const c of certs) {
            await pb.collection("sertifikat").delete(c.id);
          }
          await pb.collection("sawah").delete(id);
          toast("Data sawah berhasil dihapus.", "info");
          load();
        } catch {
          toast("Gagal menghapus sawah karena terikat transaksi.", "error");
        }
      },
    });
  }

  const filteredList = list.filter((s) => {
    const query = searchQuery.toLowerCase();
    const certs = s.expand?.["sertifikat(sawah)"] || [];
    const matchCert = certs.some(
      (c) =>
        c.nib?.toString().includes(query) ||
        c.tipe_hak?.toLowerCase().includes(query),
    );

    const matchSearch =
      s.nama?.toLowerCase().includes(query) ||
      s.lokasi?.toLowerCase().includes(query) ||
      s.deskripsi?.toLowerCase().includes(query) ||
      matchCert;

    const matchStatus = filterStatus === "semua" || s.status === filterStatus;

    return matchSearch && matchStatus;
  });

  const totalPages = Math.max(
    1,
    Math.ceil(filteredList.length / itemsPerPage),
  );

  // Setelah data dihapus, halaman aktif bisa melewati jumlah halaman.
  useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(totalPages);
  }, [currentPage, totalPages]);

  const startIndex = (currentPage - 1) * itemsPerPage;
  const currentItems = filteredList.slice(
    startIndex,
    startIndex + itemsPerPage,
  );

  return (
    <div className="max-w-6xl mx-auto">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <Sprout className="text-emerald-500" /> Daftar Aset Sawah &
            Sertifikat
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            Kelola petak fisik sawah beserta daftar sertifikat legalitas ganda
            di dalamnya.
          </p>
        </div>
        <button
          onClick={() => {
            setForm({
              nama: "",
              lokasi: "",
              harga_sewa: "",
              url_maps: "",
              deskripsi: "",
            });
            setSertifikatList([
              {
                tipe_hak: "hak milik",
                nib: "",
                luas: "",
                url_maps: "",
                url_bhumi: "",
              },
            ]);
            setEditId(null);
            resetFoto();
            setIsModalOpen(true);
          }}
          className="w-full md:w-auto flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-xl font-medium transition-all shadow-sm cursor-pointer"
        >
          <Plus size={18} /> Tambah Sawah
        </button>
      </div>

      {/* BARIS PENCARIAN, FILTER & SORTING */}
      <div className="flex flex-col md:flex-row items-center gap-3 mb-6">
        {/* Kolom Pencarian Dibuat Lebih Fleksibel */}
        <div className="relative w-full md:flex-1">
          <Search className="absolute left-3 top-3 text-slate-400" size={20} />
          <input
            type="text"
            placeholder="Cari nama, lokasi, atau NIB sertifikat..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none shadow-sm text-sm"
          />
        </div>

        {/* Filter Status Sawah */}
        <div className="relative w-full md:w-48">
          <Filter className="absolute left-3 top-3 text-slate-400" size={20} />
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="w-full pl-10 pr-8 py-2.5 bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none shadow-sm appearance-none cursor-pointer text-slate-700 font-medium text-sm"
          >
            <option value="semua">Semua Status</option>
            <option value="tersedia">Tersedia</option>
            <option value="disewa">Disewa</option>
          </select>
          <div className="absolute right-3 top-3 pointer-events-none">
            <svg
              className="w-5 h-5 text-slate-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M19 9l-7 7-7-7"
              ></path>
            </svg>
          </div>
        </div>

        {/* Tombol Sorting Nama AtoZ / ZtoA */}
        <button
          onClick={() => setSortOrder(sortOrder === "asc" ? "desc" : "asc")}
          className="w-full md:w-auto flex items-center justify-center gap-2 bg-white border border-slate-300 hover:bg-slate-50 px-4 py-2.5 rounded-xl text-sm font-medium text-slate-700 shadow-sm transition-colors cursor-pointer shrink-0"
        >
          <ArrowUpDown size={16} className="text-slate-500" />
          Urutkan: {sortOrder === "asc" ? "A - Z" : "Z - A"}
        </button>
      </div>

      {loading ? (
        <div className="p-12 text-center text-slate-500 bg-white rounded-2xl border border-slate-200">
          Memuat data sawah...
        </div>
      ) : currentItems.length === 0 ? (
        <div className="p-12 text-center text-slate-400 bg-white rounded-2xl border border-slate-200">
          Belum ada data sawah yang cocok.
        </div>
      ) : (
        <>
          {/* TAMPILAN CARD UNTUK HP (MOBILE) */}
          <div className="grid grid-cols-1 gap-4 md:hidden">
            {currentItems.map((s) => {
              const certs = s.expand?.["sertifikat(sawah)"] || [];
              return (
                <div
                  key={s.id}
                  className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs space-y-3"
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="text-base font-bold text-slate-900 block">
                        {s.nama}
                      </span>
                      {s.deskripsi && (
                        <span className="text-xs text-slate-500 block mt-0.5">
                          {s.deskripsi}
                        </span>
                      )}
                    </div>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium border shrink-0 ${
                        s.status === "tersedia"
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : "bg-amber-50 text-amber-700 border-amber-200"
                      }`}
                    >
                      {s.status === "tersedia" ? "Tersedia" : "Disewa"}
                    </span>
                  </div>

                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Total Luas:</span>
                      <span className="font-bold text-slate-800">
                        {s.luas_total} m²
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Lokasi:</span>
                      <span className="font-medium text-slate-800 text-right max-w-[60%] truncate">
                        {s.lokasi || "-"}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Harga Sewa:</span>
                      <span className="font-bold text-emerald-600">
                        Rp {s.harga_sewa?.toLocaleString("id-ID")}
                      </span>
                    </div>
                  </div>

                  {/* Sertifikat Mobile */}
                  <div className="space-y-1.5">
                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                      Sertifikat ({certs.length}):
                    </span>
                    {certs.length === 0 ? (
                      <span className="text-xs text-amber-600 italic">
                        Belum ada sertifikat terdaftar
                      </span>
                    ) : (
                      certs.map((c, idx) => (
                        <div
                          key={c.id || idx}
                          className="flex flex-wrap items-center justify-between text-xs bg-slate-50 p-2 rounded-lg border border-slate-200 gap-1"
                        >
                          <div className="flex items-center gap-1.5">
                            <span className="uppercase font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded text-[10px] border border-emerald-200">
                              {c.tipe_hak}
                            </span>
                            <span className="font-semibold text-slate-700">
                              NIB: {c.nib} ({c.luas} m²)
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            {c.url_maps && (
                              <a
                                href={c.url_maps}
                                target="_blank"
                                rel="noreferrer"
                                className="text-blue-600 hover:underline inline-flex items-center gap-0.5 font-medium"
                              >
                                Maps <ExternalLink size={10} />
                              </a>
                            )}
                            {c.url_bhumi && (
                              <a
                                href={c.url_bhumi}
                                target="_blank"
                                rel="noreferrer"
                                className="text-amber-600 hover:underline inline-flex items-center gap-0.5 font-medium"
                              >
                                Bhumi <ExternalLink size={10} />
                              </a>
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Tombol Aksi Mobile */}
                  <div className="flex items-center justify-end gap-1 pt-2 border-t border-slate-100">
                    <button
                      onClick={() =>
                        navigate(ROUTES.ADMIN.TRANSAKSI({ q: s.nama }))
                      }
                      className="px-3 py-1.5 bg-amber-50 text-amber-700 rounded-lg text-xs font-medium border border-amber-200 cursor-pointer"
                    >
                      Transaksi
                    </button>
                    <button
                      onClick={async () => {
                        setForm({
                          nama: s.nama,
                          lokasi: s.lokasi,
                          harga_sewa: formatRupiah(s.harga_sewa),
                          url_maps: s.url_maps || "",
                          deskripsi: s.deskripsi || "",
                        });
                        if (certs.length > 0) {
                          setSertifikatList(
                            certs.map((c) => ({
                              id: c.id,
                              tipe_hak: c.tipe_hak,
                              nib: c.nib.toString(),
                              luas: c.luas.toString(),
                              url_maps: c.url_maps || "",
                              url_bhumi: c.url_bhumi || "",
                            })),
                          );
                        } else {
                          setSertifikatList([
                            {
                              tipe_hak: "hak milik",
                              nib: "",
                              luas: "",
                              url_maps: "",
                              url_bhumi: "",
                            },
                          ]);
                        }
                        setEditId(s.id);
                        resetFoto(s);
                        setIsModalOpen(true);
                      }}
                      className="px-3 py-1.5 bg-blue-50 text-blue-700 rounded-lg text-xs font-medium border border-blue-200 cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete(s.id)}
                      className="px-3 py-1.5 bg-red-50 text-red-600 rounded-lg text-xs font-medium border border-red-200 cursor-pointer"
                    >
                      Hapus
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* TAMPILAN TABEL UNTUK DESKTOP / LAYAR BESAR */}
          <div className="hidden md:block bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1000px] text-left border-collapse">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr>
                    <th className="px-6 py-4 text-[11px] font-black text-slate-500 uppercase tracking-widest w-[40%]">
                      Informasi Sawah
                    </th>
                    <th className="px-6 py-4 text-[11px] font-black text-slate-500 uppercase tracking-widest w-[20%]">
                      Luas & Lokasi
                    </th>
                    <th className="px-6 py-4 text-[11px] font-black text-slate-500 uppercase tracking-widest w-[20%]">
                      Harga & Status
                    </th>
                    <th className="px-6 py-4 text-[11px] font-black text-slate-500 uppercase tracking-widest text-right w-[20%]">
                      Aksi
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {currentItems.map((s) => {
                    const certs = s.expand?.["sertifikat(sawah)"] || [];
                    return (
                      <tr
                        key={s.id}
                        className="hover:bg-emerald-50/30 transition-colors group"
                      >
                        {/* KOLOM 1: INFORMASI SAWAH & SERTIFIKAT */}
                        <td className="px-6 py-5 align-top">
                          <div className="flex items-start gap-3">
                            <div className="w-10 h-10 rounded-xl bg-emerald-100 border border-emerald-200 flex items-center justify-center shrink-0 mt-0.5">
                              <Sprout className="text-emerald-600" size={20} />
                            </div>
                            <div>
                              <div className="font-bold text-slate-900 text-base leading-tight group-hover:text-emerald-700 transition-colors">
                                {s.nama}
                              </div>
                              {s.deskripsi ? (
                                <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                                  {s.deskripsi}
                                </p>
                              ) : (
                                <p className="text-xs text-slate-400 italic mt-1">
                                  Tidak ada deskripsi.
                                </p>
                              )}

                              {/* SERTIFIKAT (Lebih Informatif) */}
                              <div className="mt-3 space-y-1.5">
                                {certs.length === 0 ? (
                                  <div className="inline-flex items-center gap-1.5 text-[10px] font-bold text-amber-600 bg-amber-50 px-2 py-1 rounded-md border border-amber-200">
                                    <ShieldCheck size={12} /> Belum ada
                                    sertifikat
                                  </div>
                                ) : (
                                  certs.map((c, idx) => (
                                    <div
                                      key={c.id || idx}
                                      className="flex flex-wrap items-center gap-2 text-xs bg-white p-1.5 rounded-lg border border-slate-200 shadow-sm"
                                    >
                                      <span className="uppercase font-black text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded text-[9px] tracking-wider border border-emerald-200">
                                        {c.tipe_hak}
                                      </span>
                                      <span className="font-semibold text-slate-700">
                                        NIB: {c.nib}
                                      </span>
                                      <span className="text-slate-500 text-[11px] font-medium bg-slate-100 px-1.5 py-0.5 rounded">
                                        {c.luas} m²
                                      </span>

                                      {/* Link Maps & Bhumi diperlihatkan langsung */}
                                      <div className="flex items-center gap-1.5 ml-auto pl-2 border-l border-slate-200">
                                        {c.url_maps && (
                                          <a
                                            href={c.url_maps}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="text-blue-500 hover:text-blue-700 hover:bg-blue-50 p-1 rounded transition-colors"
                                            title="Lokasi Maps Sertifikat"
                                          >
                                            <Map size={14} />
                                          </a>
                                        )}
                                        {c.url_bhumi && (
                                          <a
                                            href={c.url_bhumi}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="text-amber-500 hover:text-amber-700 hover:bg-amber-50 p-1 rounded transition-colors"
                                            title="Cek Bhumi BPN"
                                          >
                                            <ExternalLink size={14} />
                                          </a>
                                        )}
                                      </div>
                                    </div>
                                  ))
                                )}
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* KOLOM 2: LUAS & LOKASI */}
                        <td className="px-6 py-5 align-top">
                          <div className="flex items-center gap-2 text-slate-800 font-black text-sm">
                            <div className="p-1.5 bg-slate-100 rounded-md">
                              <Ruler size={14} className="text-slate-600" />
                            </div>
                            {s.luas_total.toLocaleString("id-ID")} m²
                          </div>
                          <div className="flex items-start gap-1.5 text-xs text-slate-600 mt-2 font-medium">
                            <MapPin
                              size={16}
                              className="shrink-0 mt-0.5 text-emerald-500"
                            />
                            <span className="line-clamp-2">
                              {s.lokasi || "Lokasi belum diatur"}
                            </span>
                          </div>

                          {/* Tombol Pemicu Modal Peta */}
                          {s.url_maps && (
                            <button
                              onClick={() =>
                                setMapPreview(extractMapUrl(s.url_maps))
                              }
                              className="inline-flex items-center gap-1 text-[10px] font-bold text-blue-600 hover:text-blue-800 mt-2 bg-blue-50 hover:bg-blue-100 px-2 py-1 rounded-md transition-colors cursor-pointer"
                            >
                              <Map size={12} /> Lihat Peta
                            </button>
                          )}
                        </td>

                        {/* KOLOM 3: HARGA & STATUS */}
                        <td className="px-6 py-5 align-top">
                          <div className="flex items-center gap-1.5 text-emerald-600 font-black text-base">
                            <Banknote size={16} />
                            Rp {s.harga_sewa?.toLocaleString("id-ID")}
                          </div>
                          <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mt-0.5 ml-5">
                            / Musim
                          </div>

                          <div className="mt-3">
                            <span
                              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider border shadow-sm ${
                                s.status === "tersedia"
                                  ? "bg-emerald-500 text-white border-emerald-600"
                                  : "bg-amber-500 text-white border-amber-600"
                              }`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full bg-white animate-pulse`}
                              ></span>
                              {s.status === "tersedia" ? "Tersedia" : "Disewa"}
                            </span>
                          </div>
                        </td>

                        {/* KOLOM 4: AKSI (Gaya Transaksi/Penyewa) */}
                        <td className="px-6 py-5 align-middle text-right">
                          <div className="flex items-center justify-end gap-1 opacity-70 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                            {/* Kelompok 1: Aksi Utama */}
                            <button
                              onClick={() =>
                                navigate(ROUTES.ADMIN.TRANSAKSI({ q: s.nama }))
                              }
                              className="p-2 text-amber-600 bg-amber-50 hover:bg-amber-600 hover:text-white rounded-xl transition-all cursor-pointer shadow-xs"
                              title="Lihat Transaksi"
                            >
                              <ClipboardList size={16} />
                            </button>

                            {/* Garis Pemisah */}
                            <div className="w-[1px] h-5 bg-slate-300 mx-1 shrink-0"></div>

                            {/* Kelompok 2: Aksi Sekunder */}
                            <button
                              onClick={async () => {
                                setForm({
                                  nama: s.nama,
                                  lokasi: s.lokasi,
                                  harga_sewa: formatRupiah(s.harga_sewa),
                                  url_maps: s.url_maps || "",
                                  deskripsi: s.deskripsi || "",
                                });
                                if (certs.length > 0) {
                                  setSertifikatList(
                                    certs.map((c) => ({
                                      id: c.id,
                                      tipe_hak: c.tipe_hak,
                                      nib: c.nib.toString(),
                                      luas: c.luas.toString(),
                                      url_maps: c.url_maps || "",
                                      url_bhumi: c.url_bhumi || "",
                                    })),
                                  );
                                } else {
                                  setSertifikatList([
                                    {
                                      tipe_hak: "hak milik",
                                      nib: "",
                                      luas: "",
                                      url_maps: "",
                                      url_bhumi: "",
                                    },
                                  ]);
                                }
                                setEditId(s.id);
                                resetFoto(s);
                                setIsModalOpen(true);
                              }}
                              className="p-2 text-slate-400 hover:text-blue-600 hover:bg-slate-100 rounded-xl transition-all cursor-pointer"
                              title="Edit"
                            >
                              <Pencil size={16} />
                            </button>
                            <button
                              onClick={() => handleDelete(s.id)}
                              className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-all cursor-pointer"
                              title="Hapus"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* PAGINATION */}
      {!loading && filteredList.length > 0 && (
        <div className="px-6 py-4 mt-4 border border-slate-200 bg-white rounded-2xl flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-sm text-slate-500">
            Menampilkan{" "}
            <span className="font-semibold text-slate-700">
              {startIndex + 1}
            </span>{" "}
            -{" "}
            <span className="font-semibold text-slate-700">
              {Math.min(startIndex + itemsPerPage, filteredList.length)}
            </span>{" "}
            dari{" "}
            <span className="font-semibold text-slate-700">
              {filteredList.length}
            </span>{" "}
            data sawah
          </p>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
              className="p-2 rounded-lg border border-slate-300 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-50 transition-colors cursor-pointer"
            >
              <ChevronLeft size={18} />
            </button>
            {Array.from({ length: totalPages }).map((_, index) => (
              <button
                key={index + 1}
                onClick={() => setCurrentPage(index + 1)}
                className={`w-9 h-9 flex items-center justify-center text-sm font-medium rounded-lg border transition-colors cursor-pointer ${
                  currentPage === index + 1
                    ? "bg-emerald-600 text-white border-emerald-600"
                    : "bg-white text-slate-600 border-slate-300 hover:bg-slate-50"
                }`}
              >
                {index + 1}
              </button>
            ))}
            <button
              onClick={() =>
                setCurrentPage((prev) => Math.min(prev + 1, totalPages))
              }
              disabled={currentPage === totalPages}
              className="p-2 rounded-lg border border-slate-300 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-50 transition-colors cursor-pointer"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      )}

      {/* MODAL FORM TAMBAH / EDIT SAWAH & MULTI SERTIFIKAT */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto p-2 sm:items-center sm:p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200 max-h-[calc(100dvh-1rem)] sm:max-h-[90vh] flex flex-col">
            <div className="flex shrink-0 justify-between items-center gap-2 px-4 py-4 sm:px-6 border-b border-slate-100 bg-slate-50/50">
              <h3 className="text-base sm:text-lg font-bold text-slate-800">
                {editId
                  ? "Edit Sawah & Sertifikat"
                  : "Tambah Sawah & Sertifikat Baru"}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-md hover:bg-slate-200 cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            <form
              onSubmit={handleSubmit}
              className="flex min-h-0 flex-1 flex-col"
            >
              <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4 pb-6 sm:p-6">
              {/* BAGIAN DATA FISIK SAWAH */}
              <div className="space-y-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-700 flex items-center gap-1.5">
                  <Sprout size={16} /> Informasi Fisik Petak Sawah
                </h4>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Nama Sawah / Blok
                  </label>
                  <input
                    required
                    placeholder="Contoh: Blok Plinggisan"
                    value={form.nama}
                    onChange={(e) => setForm({ ...form, nama: e.target.value })}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-none text-sm"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Total Luas Fisik (m²)
                    </label>
                    <input
                      readOnly
                      type="number"
                      value={calculatedTotalLuas}
                      className="w-full px-4 py-2.5 bg-slate-200 border border-slate-300 rounded-xl text-sm font-bold text-slate-700 cursor-not-allowed"
                    />
                    <span className="text-[11px] text-slate-400 mt-1 block">
                      Otomatis terakumulasi dari total luas sertifikat
                    </span>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Harga Sewa / Musim (Rp)
                    </label>
                    <input
                      required
                      type="text"
                      placeholder="1.500.000"
                      value={form.harga_sewa}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          harga_sewa: formatRupiah(e.target.value),
                        })
                      }
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-none text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Lokasi / Keterangan
                    </label>
                    <input
                      placeholder="Desa Sukamaju, RT 02"
                      value={form.lokasi}
                      onChange={(e) =>
                        setForm({ ...form, lokasi: e.target.value })
                      }
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-none text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Iframe Google Maps (
                      <code className="text-xs text-emerald-600">url_maps</code>
                      )
                    </label>
                    <input
                      placeholder='<iframe src="https://..."></iframe>'
                      value={form.url_maps}
                      onChange={(e) =>
                        setForm({ ...form, url_maps: e.target.value })
                      }
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-none text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Deskripsi Sawah
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Deskripsi atau catatan khusus mengenai petak sawah ini..."
                    value={form.deskripsi}
                    onChange={(e) =>
                      setForm({ ...form, deskripsi: e.target.value })
                    }
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-none text-sm resize-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Foto Lahan (Opsional)
                </label>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files ? e.target.files[0] : null;
                      setFotoFile(file);
                      setHapusFoto(false);
                      setFotoPreview(file ? URL.createObjectURL(file) : "");
                    }}
                    className="w-full text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-sm file:font-semibold file:bg-emerald-50 file:text-emerald-700 hover:file:bg-emerald-100 transition-all cursor-pointer"
                  />
                  {(fotoPreview || (!hapusFoto && fotoUrl)) && (
                    <div className="flex w-full shrink-0 items-center gap-2 sm:w-auto">
                      <img
                        src={fotoPreview || fotoUrl}
                        alt="Pratinjau foto lahan"
                        className="h-16 w-24 rounded-xl border border-slate-200 object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setFotoFile(null);
                          setFotoPreview("");
                          setHapusFoto(true);
                        }}
                        className="text-xs font-semibold text-red-600 hover:underline cursor-pointer"
                      >
                        Hapus foto
                      </button>
                    </div>
                  )}
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  Foto tampil pada kartu beranda dan halaman detail lahan.
                  Maksimal 5 MB.
                </p>
              </div>

              <hr className="border-slate-200" />

              {/* BAGIAN MULTI SERTIFIKAT HUKUM */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-700 flex items-center gap-1.5">
                    <FileText size={16} /> Daftar Sertifikat Legalitas (Bisa
                    Lebih dari 1)
                  </h4>
                  <button
                    type="button"
                    onClick={handleAddSertifikatField}
                    className="text-xs font-bold text-emerald-600 hover:text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-200 cursor-pointer"
                  >
                    + Tambah Sertifikat
                  </button>
                </div>

                {sertifikatList.map((cert, index) => (
                  <div
                    key={index}
                    className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3 relative"
                  >
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-bold text-slate-600">
                        Sertifikat #{index + 1}
                      </span>
                      {sertifikatList.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveSertifikatField(index)}
                          className="text-red-500 hover:text-red-700 text-xs font-semibold cursor-pointer"
                        >
                          Hapus Baris
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">
                          Tipe Hak
                        </label>
                        <select
                          value={cert.tipe_hak}
                          onChange={(e) =>
                            handleSertifikatChange(
                              index,
                              "tipe_hak",
                              e.target.value,
                            )
                          }
                          className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-medium text-slate-700"
                        >
                          <option value="hak milik">Hak Milik</option>
                          <option value="hak guna usaha">Hak Guna Usaha</option>
                          <option value="hak guna bangunan">
                            Hak Guna Bangunan
                          </option>
                          <option value="hak pakai">Hak Pakai</option>
                          <option value="hak wakaf">Hak Wakaf</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">
                          NIB (Nomor Sertifikat)
                        </label>
                        <input
                          required
                          placeholder="Nomor NIB"
                          value={cert.nib}
                          onChange={(e) =>
                            handleSertifikatChange(index, "nib", e.target.value)
                          }
                          className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">
                          Luas (m²)
                        </label>
                        <input
                          required
                          type="number"
                          placeholder="Luas di sertifikat"
                          value={cert.luas}
                          onChange={(e) =>
                            handleSertifikatChange(
                              index,
                              "luas",
                              e.target.value,
                            )
                          }
                          className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">
                          Link Google Maps
                        </label>
                        <input
                          placeholder="https://maps.app.goo.gl/..."
                          value={cert.url_maps}
                          onChange={(e) =>
                            handleSertifikatChange(
                              index,
                              "url_maps",
                              e.target.value,
                            )
                          }
                          className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">
                          Link Bhumi ATR/BPN
                        </label>
                        <input
                          placeholder="https://bhumi.atrbpn.go.id/..."
                          value={cert.url_bhumi}
                          onChange={(e) =>
                            handleSertifikatChange(
                              index,
                              "url_bhumi",
                              e.target.value,
                            )
                          }
                          className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              </div>

              {/* Footer tetap terlihat di bawah area scroll. */}
              <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-slate-200 bg-white px-4 py-3 sm:flex-row sm:justify-end sm:gap-3 sm:px-6">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="w-full px-5 py-2.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 rounded-xl cursor-pointer sm:w-auto"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="w-full px-5 py-2.5 bg-emerald-600 text-sm font-medium text-white shadow-sm transition-all hover:bg-emerald-700 rounded-xl cursor-pointer sm:w-auto"
                >
                  Simpan Sawah & Sertifikat
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL PREVIEW PETA */}
      {mapPreview && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-2 sm:p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl overflow-hidden flex flex-col h-[80dvh] sm:h-[80vh] border border-slate-200">
            <div className="flex shrink-0 justify-between items-center px-4 py-4 sm:px-6 border-b border-slate-100 bg-slate-50/50">
              <h3 className="text-base sm:text-lg font-bold text-slate-800 flex items-center gap-2">
                <Map className="text-emerald-500" /> Peta Lokasi Sawah
              </h3>
              <button
                onClick={() => setMapPreview(null)}
                className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>
            <div className="flex-1 bg-slate-100 relative">
              <iframe
                src={mapPreview}
                width="100%"
                height="100%"
                style={{ border: 0 }}
                allowFullScreen
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                title="Peta Lokasi Sawah"
              ></iframe>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
