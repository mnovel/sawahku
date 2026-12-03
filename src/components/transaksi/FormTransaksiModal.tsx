import { X, CreditCard, PenTool, Search } from "lucide-react"; // Tambah ikon PenTool
import SearchableSelect from "../ui/SearchableSelect";

interface Sawah {
  id: string;
  nama: string;
  harga_sewa: number;
  status?: string;
}
interface Penyewa {
  id: string;
  nama: string;
  status?: string;
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  editId: string | null;
  form: any;
  setForm: (form: any) => void;
  availableSawah: Sawah[];
  availablePenyewa: Penyewa[];
  onSubmit: (e: React.FormEvent) => void;
  formatRupiah: (val: string | number) => string;
  getTodayString: () => string;
  onOpenTtd: () => void;
  ttdPenyewa: string;
}

export default function FormTransaksiModal({
  isOpen,
  onClose,
  editId,
  form,
  setForm,
  availableSawah,
  availablePenyewa,
  onSubmit,
  formatRupiah,
  getTodayString,
  onOpenTtd, // <-- Tambahan
  ttdPenyewa, // <-- Tambahan
}: Props) {
  if (!isOpen) return null;

  const jumlahMusim = Math.max(1, Math.floor(Number(form.jumlah_musim) || 1));
  const hargaPerMusim =
    availableSawah.find((s) => s.id === form.sawah)?.harga_sewa || 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90dvh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <div className="flex justify-between items-center px-6 py-4 border-b border-slate-100 bg-slate-50/50 shrink-0">
          <h3 className="text-lg font-bold text-slate-800">
            {editId ? "Edit Transaksi" : "Buat Transaksi Baru"}
          </h3>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 transition-colors p-1 rounded-md hover:bg-slate-200 cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        <form
          onSubmit={onSubmit}
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="flex-1 space-y-4 overflow-y-auto overscroll-contain p-6">
          {/* ... (Bagian form Sawah, Penyewa, Tanggal, Harga, Pembayaran tetap sama) ... */}

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Pilih Sawah
            </label>
            <select
              required
              value={form.sawah}
              onChange={(e) => {
                const selected = availableSawah.find(
                  (s) => s.id === e.target.value,
                );
                const defaultHarga = selected
                  ? formatRupiah(selected.harga_sewa * jumlahMusim)
                  : "";
                setForm({
                  ...form,
                  sawah: e.target.value,
                  harga_sewa: defaultHarga,
                  nominal_dibayar:
                    form.status_bayar === "lunas"
                      ? defaultHarga
                      : form.nominal_dibayar,
                });
              }}
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none text-sm"
            >
              <option value="">-- Pilih Sawah --</option>
              {availableSawah.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nama}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Pilih Penyewa
            </label>
            <SearchableSelect
              icon={<Search size={18} />}
              value={form.penyewa}
              onChange={(v) => setForm({ ...form, penyewa: v })}
              placeholder="Cari atau pilih penyewa..."
              ariaLabel="Cari atau pilih penyewa"
              inputClassName="bg-slate-50"
              options={availablePenyewa.map((p) => ({
                value: p.id,
                label: p.nama,
                hint: p.status === "nonaktif" ? "(Non-Aktif)" : undefined,
              }))}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Tanggal Mulai
              </label>
              <input
                required
                type="date"
                value={form.tanggal_mulai}
                onChange={(e) =>
                  setForm({ ...form, tanggal_mulai: e.target.value })
                }
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Jatuh Tempo Tagihan
              </label>
              <input
                type="date"
                min={form.tanggal_mulai || getTodayString()}
                value={form.tanggal_jatuh_tempo}
                onChange={(e) =>
                  setForm({ ...form, tanggal_jatuh_tempo: e.target.value })
                }
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Jumlah Musim
              </label>
              <input
                required
                type="number"
                min={1}
                step={1}
                value={form.jumlah_musim}
                inputMode="numeric"
                onChange={(e) => {
                  // Biarkan kosong saat diedit agar angka lama bisa dihapus
                  // lebih dulu; nilai minimum dipulihkan saat blur.
                  const raw = e.target.value.replace(/[^\d]/g, "");
                  const musim = Number(raw);
                  const totalBaru =
                    raw !== "" && musim >= 1 && hargaPerMusim > 0
                      ? formatRupiah(hargaPerMusim * musim)
                      : form.harga_sewa;
                  setForm({
                    ...form,
                    jumlah_musim: raw,
                    harga_sewa: totalBaru,
                    nominal_dibayar:
                      form.status_bayar === "lunas"
                        ? totalBaru
                        : form.nominal_dibayar,
                  });
                }}
                onBlur={() => {
                  const musim = Math.max(
                    1,
                    Math.floor(Number(form.jumlah_musim) || 1),
                  );
                  if (String(musim) === form.jumlah_musim) return;
                  const totalBaru =
                    hargaPerMusim > 0
                      ? formatRupiah(hargaPerMusim * musim)
                      : form.harga_sewa;
                  setForm({
                    ...form,
                    jumlah_musim: String(musim),
                    harga_sewa: totalBaru,
                    nominal_dibayar:
                      form.status_bayar === "lunas"
                        ? totalBaru
                        : form.nominal_dibayar,
                  });
                }}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none text-sm"
              />
              <p className="text-[11px] text-slate-500 mt-1">
                {hargaPerMusim > 0
                  ? `Harga per musim: Rp ${hargaPerMusim.toLocaleString("id-ID")}`
                  : "Pilih sawah untuk melihat harga per musim."}
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Harga Sewa (Total)
              </label>
              <input
                required
                readOnly
                type="text"
                inputMode="numeric"
                value={form.harga_sewa}
                aria-readonly="true"
                className="w-full px-4 py-2.5 bg-slate-100 border border-slate-300 rounded-xl outline-none text-sm font-medium text-slate-600 cursor-not-allowed"
              />
              <p className="text-[11px] text-slate-500 mt-1">
                Otomatis dari harga sawah × jumlah musim. Ubah harga di halaman
                Sawah.
              </p>
            </div>
          </div>

          {!editId ? (
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5 flex items-center gap-2">
                  <CreditCard size={16} className="text-emerald-500" /> Status
                  Pembayaran Awal
                </label>
                <select
                  value={form.status_bayar}
                  onChange={(e) => {
                    const status = e.target.value;
                    let nominal = form.nominal_dibayar;
                    if (status === "lunas") nominal = form.harga_sewa;
                    if (status === "belum_bayar") nominal = "";
                    setForm({
                      ...form,
                      status_bayar: status,
                      nominal_dibayar: nominal,
                    });
                  }}
                  className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none font-medium text-sm"
                >
                  <option value="belum_bayar">Belum Bayar (Rp 0)</option>
                  <option value="dp">DP / Sebagian</option>
                  <option value="lunas">Lunas (Penuh)</option>
                </select>
              </div>

              {form.status_bayar !== "belum_bayar" && (
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Nominal Uang Masuk (Rp)
                  </label>
                  <input
                    required
                    type="text"
                    inputMode="numeric"
                    value={form.nominal_dibayar}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        nominal_dibayar: formatRupiah(e.target.value),
                      })
                    }
                    className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none text-sm"
                    disabled={form.status_bayar === "lunas"}
                  />
                </div>
              )}
            </div>
          ) : (
            <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg text-xs sm:text-sm text-blue-700 text-center">
              Untuk menambah atau mengedit riwayat cicilan/pembayaran, gunakan
              fitur <strong>Kelola Pembayaran</strong> (ikon Dompet) di tabel.
            </div>
          )}

          {/* ======================================================== */}
          {/* UI TAMBAHAN UNTUK TANDA TANGAN (TTD) */}
          {/* ======================================================== */}
          <div className="pt-2">
            <label className="block text-sm font-medium text-slate-700 mb-1.5 flex items-center gap-2">
              <PenTool size={16} className="text-emerald-500" /> Tanda Tangan
              Penyewa
            </label>
            {ttdPenyewa ? (
              <div className="border border-slate-200 rounded-xl p-4 flex flex-col items-center bg-slate-50">
                <img
                  src={ttdPenyewa}
                  alt="TTD"
                  className="h-16 object-contain mb-2"
                />
                <button
                  type="button"
                  onClick={onOpenTtd}
                  className="text-xs text-blue-600 font-bold hover:underline cursor-pointer"
                >
                  Gambar Ulang TTD
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onOpenTtd}
                className="w-full py-3 border-2 border-dashed border-slate-300 rounded-xl text-slate-500 font-medium text-sm hover:bg-slate-50 hover:border-emerald-500 hover:text-emerald-600 transition-colors cursor-pointer"
              >
                + Gambar Tanda Tangan Penyewa
              </button>
            )}
          </div>

          </div>

          {/* Footer tetap di luar area gulir agar tombol selalu terlihat. */}
          <div className="shrink-0 px-6 py-3 bg-white border-t border-slate-200 flex flex-col-reverse sm:flex-row justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer text-sm font-medium"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 bg-emerald-600 text-white font-bold rounded-xl hover:bg-emerald-700 cursor-pointer text-sm shadow-sm"
            >
              {editId ? "Simpan Perubahan" : "Mulai Sewa"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
