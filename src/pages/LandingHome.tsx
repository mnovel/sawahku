import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { ROUTES } from "../routes";
import { pb } from "../lib/pb";
import useSetting from "../hooks/useSetting";
import usePageTitle from "../hooks/usePageTitle";
import PublicHeader from "../components/public/PublicHeader";
import PublicFooter from "../components/public/PublicFooter";
import SawahMapThumb from "../components/public/SawahMapThumb";
import {
  ArrowRight,
  ArrowUp,
  BadgeCheck,
  FileText,
  LandPlot,
  MapPin,
  PhoneCall,
  Ruler,
  Search,
  ShieldCheck,
  Sparkles,
  Wallet,
} from "lucide-react";

interface SertifikatType {
  id: string;
  tipe_hak: string;
  nib: number | string;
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

const KEUNGGULAN = [
  {
    icon: ShieldCheck,
    title: "Legalitas Jelas",
    text: "Setiap lahan dilengkapi rincian sertifikat, NIB, dan tautan pengecekan Bhumi BPN yang bisa Anda buka sendiri.",
  },
  {
    icon: Wallet,
    title: "Harga Transparan",
    text: "Harga sewa per musim ditampilkan terbuka dan mengikuti data lahan. Tanpa biaya tersembunyi.",
  },
  {
    icon: MapPin,
    title: "Lokasi Terpetakan",
    text: "Lihat posisi lahan lewat peta digital sebelum survei, jadi Anda tahu persis yang akan disewa.",
  },
  {
    icon: FileText,
    title: "Nota Digital",
    text: "Setiap pembayaran tercatat rapi dan penyewa menerima nota digital yang bisa dibuka lewat tautan.",
  },
];

const LANGKAH = [
  {
    icon: Search,
    title: "Pilih Lahan",
    text: "Bandingkan lahan berdasarkan lokasi, luas, legalitas, dan harga sewa per musim.",
  },
  {
    icon: PhoneCall,
    title: "Hubungi Pengelola",
    text: "Tanyakan ketersediaan, atur jadwal survei, dan sepakati jumlah musim yang ingin disewa.",
  },
  {
    icon: BadgeCheck,
    title: "Sewa & Terima Nota",
    text: "Pembayaran dicatat resmi, nota digital diterbitkan, dan lahan siap digarap pada musim berikutnya.",
  },
];

const FAQS = [
  {
    q: "Apa saja yang termasuk dalam harga sewa sawah?",
    a: "Harga sewa dihitung per musim tanam dan mencakup penggunaan lahan. Rincian biaya lain, jika ada, disampaikan terbuka oleh pengelola sebelum akad sewa.",
  },
  {
    q: "Berapa lama satu musim sewa?",
    a: "Satu musim tanam umumnya sekitar empat bulan mengikuti siklus padi. Jumlah musim bisa dipilih saat kontrak dibuat, misalnya tiga musim sekaligus.",
  },
  {
    q: "Bagaimana cara membayar dan apakah mendapat nota?",
    a: "Pembayaran dapat dilakukan tunai atau transfer, baik lunas maupun DP. Setiap setoran dicatat dan penyewa menerima nota digital berisi rincian pembayaran.",
  },
  {
    q: "Apakah lahan bisa dilihat atau disurvei dulu?",
    a: "Bisa. Hubungi pengelola melalui WhatsApp untuk mengatur jadwal survei lokasi sebelum memutuskan menyewa.",
  },
  {
    q: "Bagaimana jika lahan sedang disewa orang lain?",
    a: "Status setiap lahan ditampilkan pada daftar dan halaman detail. Lahan yang sedang disewa tetap bisa Anda pantau untuk musim berikutnya.",
  },
];

export default function LandingHome() {
  const { setting } = useSetting();

  const [list, setList] = useState<SawahType[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState<string>("semua");
  const [showScrollTop, setShowScrollTop] = useState(false);

  useEffect(() => {
    async function loadPublicSawah() {
      try {
        const data = await pb.collection("sawah").getFullList<SawahType>({
          sort: "-created",
          expand: "sertifikat(sawah)",
        });
        setList(data);
      } catch (err) {
        console.error("Gagal memuat data sawah:", err);
      } finally {
        setLoading(false);
      }
    }
    loadPublicSawah();
  }, []);

  useEffect(() => {
    const onScroll = () => setShowScrollTop(window.scrollY > 400);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const filteredList = list.filter((s) => {
    const query = searchQuery.toLowerCase();
    const certs = s.expand?.["sertifikat(sawah)"] || [];
    const matchCert = certs.some(
      (c) =>
        c.nib?.toString().includes(query) ||
        c.tipe_hak?.toLowerCase().includes(query),
    );
    const matchesSearch =
      s.nama?.toLowerCase().includes(query) ||
      s.lokasi?.toLowerCase().includes(query) ||
      s.deskripsi?.toLowerCase().includes(query) ||
      matchCert;

    if (filterStatus === "tersedia")
      return matchesSearch && s.status === "tersedia";
    if (filterStatus === "disewa")
      return matchesSearch && s.status !== "tersedia";
    return matchesSearch;
  });

  const totalLahan = list.length;
  const tersediaCount = list.filter((s) => s.status === "tersedia").length;
  const totalLuas = list.reduce((acc, curr) => acc + (curr.luas_total || 0), 0);

  const appName = setting?.nama_aplikasi || "SawahKu";
  const pageTitle = setting?.nama_aplikasi
    ? `${setting.nama_aplikasi} - ${setting.deskripsi_singkat || "Sewa & Pemasaran Sawah Pribadi"}`
    : "SawahKu - Sewa Sawah di Pasuruan";

  const pageDescription =
    setting?.deskripsi ||
    "Informasi dan pengelolaan sewa lahan sawah produktif milik pribadi di wilayah Pasuruan. Transparan, lengkap dengan rincian luas, legalitas sertifikat, dan peta lokasi.";

  const pageKeywords =
    setting?.keyword ||
    "sewa sawah pasuruan, sewa lahan pertanian, jual beli sawah pasuruan, investasi tanah pertanian, sawahku";

  // URL kanonik selalu memakai akhiran "/" agar konsisten dengan og:url di
  // index.html dan tidak dianggap dua URL berbeda oleh mesin pencari.
  const baseUrl = (
    setting?.domain || "https://sawahku.novelwardah.com"
  ).replace(/\/+$/, "");
  const pageUrl = `${baseUrl}/`;
  const pageOgImage = `${baseUrl}/images/hero-sawah.jpg`;

  const waLink = setting?.nomor_wa
    ? `https://wa.me/${setting.nomor_wa.replace(/\D/g, "")}?text=${encodeURIComponent(
        "Halo, saya ingin bertanya tentang sewa lahan sawah.",
      )}`
    : null;

  usePageTitle(pageTitle);

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 font-sans text-slate-800 selection:bg-emerald-500 selection:text-white">
      <Helmet>
        <meta name="description" content={pageDescription} />
        <meta name="keywords" content={pageKeywords} />
        <meta
          name="robots"
          content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1"
        />
        <meta name="author" content={appName} />
        <link rel="canonical" href={pageUrl} />

        {/* Open Graph/Twitter sengaja tidak ditulis ulang di sini: tag statis
            di index.html dipakai crawler media sosial (tanpa JavaScript) dan
            menambahkannya lagi akan membuat tag og:* ganda. */}

        <meta name="geo.region" content="ID-JI" />
        <meta name="geo.placename" content="Pasuruan" />
        <meta name="geo.position" content="-7.6583;112.9261" />
        <meta name="ICBM" content="-7.6583, 112.9261" />

        {/* Structured data: entitas situs, pengelola, dan FAQ agar mesin
            pencari memahami layanan sekaligus menjangkau hasil pencarian FAQ. */}
        <script type="application/ld+json">
          {JSON.stringify({
            "@context": "https://schema.org",
            "@graph": [
              {
                "@type": "WebSite",
                "@id": `${pageUrl}#website`,
                name: appName,
                url: pageUrl,
                description: pageDescription,
                inLanguage: "id-ID",
                image: pageOgImage,
              },
              {
                "@type": "LocalBusiness",
                "@id": `${pageUrl}#pengelola`,
                name: setting?.nama_pengelola || appName,
                url: pageUrl,
                description: pageDescription,
                image: pageOgImage,
                areaServed: {
                  "@type": "AdministrativeArea",
                  name: "Pasuruan, Jawa Timur",
                },
                ...(setting?.nomor_wa ? { telephone: setting.nomor_wa } : {}),
                ...(setting?.alamat
                  ? {
                      address: {
                        "@type": "PostalAddress",
                        streetAddress: setting.alamat,
                        addressLocality: "Pasuruan",
                        addressRegion: "Jawa Timur",
                        addressCountry: "ID",
                      },
                    }
                  : {}),
              },
              ...(list.length > 0
                ? [
                    {
                      "@type": "ItemList",
                      "@id": `${pageUrl}#daftar-lahan`,
                      name: "Daftar Lahan Sawah yang Disewakan",
                      numberOfItems: list.length,
                      itemListElement: list.map((s, index) => ({
                        "@type": "ListItem",
                        position: index + 1,
                        name: s.nama,
                        url: `${baseUrl}/sawah/${s.id}`,
                      })),
                    },
                  ]
                : []),
              {
                "@type": "FAQPage",
                "@id": `${pageUrl}#faq`,
                mainEntity: FAQS.map((item) => ({
                  "@type": "Question",
                  name: item.q,
                  acceptedAnswer: {
                    "@type": "Answer",
                    text: item.a,
                  },
                })),
              },
            ],
          })}
        </script>
      </Helmet>

      <PublicHeader setting={setting} />

      {/* HERO */}
      <section className="relative overflow-hidden bg-[#022c22] px-4 py-16 text-white sm:px-6 sm:py-20 md:py-24">
        <div className="pointer-events-none absolute inset-0">
          <img
            src="/images/hero-sawah.jpg"
            alt="Hamparan sawah hijau di Pasuruan saat matahari terbit"
            className="h-full w-full object-cover"
            loading="eager"
            fetchPriority="high"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#022c22]/90 via-[#022c22]/80 to-[#022c22]/95"></div>
        </div>

        <div className="relative z-10 mx-auto max-w-5xl space-y-6 text-center sm:space-y-8">
          <div className="inline-flex max-w-full items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-[9px] font-black uppercase tracking-[0.12em] text-emerald-400 backdrop-blur-md sm:gap-2 sm:rounded-2xl sm:px-4 sm:py-2 sm:text-[11px] sm:tracking-[0.2em]">
            <Sparkles className="h-3 w-3 shrink-0 animate-bounce sm:h-3.5 sm:w-3.5" />
            <span className="break-words">
              {setting?.deskripsi_singkat ||
                "Sewa & Pemasaran Sawah Pribadi"}
            </span>
          </div>

          <h1 className="bg-gradient-to-b from-white to-white/70 bg-clip-text text-3xl font-[900] leading-[1.15] tracking-tight text-transparent sm:text-4xl sm:leading-[1.1] md:text-5xl lg:text-7xl">
            Sewa Lahan & Aset Sawah <br className="hidden sm:block" />
            <span className="text-emerald-400">Produktif Milik Pribadi</span>
          </h1>

          <p className="mx-auto max-w-2xl px-1 text-sm font-medium leading-relaxed text-slate-300 sm:px-0 sm:text-base md:text-lg">
            {pageDescription}
          </p>

          <div className="mx-auto max-w-2xl pt-2 sm:pt-4">
            <label htmlFor="cari-lahan" className="sr-only">
              Cari lahan sawah
            </label>
            <div className="group relative">
              <div className="absolute -inset-1 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 opacity-25 blur transition duration-1000 group-hover:opacity-50 group-hover:duration-200 sm:rounded-[2rem]"></div>
              <div className="relative flex items-center rounded-xl border border-white/10 bg-slate-900/50 p-1.5 backdrop-blur-2xl sm:rounded-[1.5rem] sm:p-2">
                <Search className="absolute left-4 h-5 w-5 text-emerald-500 sm:left-6 sm:h-6 sm:w-6" />
                <input
                  id="cari-lahan"
                  type="search"
                  placeholder="Cari lokasi, nama lahan, atau nomor NIB..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-transparent py-3 pl-11 pr-4 text-sm font-medium text-white placeholder-slate-500 focus:outline-none sm:py-4 sm:pl-14 sm:pr-6 sm:text-base md:text-lg"
                />
              </div>
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-3 text-xs font-bold">
              <a
                href="#lahan"
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-white shadow-lg shadow-emerald-900/40 transition-colors hover:bg-emerald-400"
              >
                Lihat Lahan Tersedia <ArrowRight size={16} />
              </a>
              {waLink && (
                <a
                  href={waLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-5 py-3 text-white backdrop-blur-sm transition-colors hover:bg-white/10"
                >
                  <PhoneCall size={16} /> Tanya Pengelola
                </a>
              )}
            </div>
          </div>
        </div>

        <div className="relative z-10 mx-auto mt-12 grid max-w-4xl grid-cols-3 gap-2 sm:mt-16 sm:gap-4 md:mt-20 md:gap-6">
          {[
            {
              label: "Total Aset",
              value: totalLahan,
              suffix: "",
              color: "text-white",
            },
            {
              label: "Siap Disewa",
              value: tersediaCount,
              suffix: "",
              color: "text-emerald-400",
            },
            {
              label: "Total Luas",
              value: totalLuas.toLocaleString("id-ID"),
              suffix: " m²",
              color: "text-white",
            },
          ].map((stat, i) => (
            <div
              key={i}
              className="min-w-0 rounded-xl border border-white/10 bg-white/5 p-3 text-center backdrop-blur-md transition-colors hover:bg-white/10 sm:rounded-2xl sm:p-4 md:rounded-[2rem] md:p-6"
            >
              <p
                className={`break-words text-base font-black leading-tight sm:text-2xl md:text-4xl ${stat.color}`}
              >
                {stat.value}
                <span className="text-[10px] font-normal opacity-60 sm:text-sm">
                  {stat.suffix}
                </span>
              </p>
              <p className="mt-1 text-[8px] font-black uppercase leading-tight tracking-[0.08em] text-emerald-500/80 sm:mt-2 sm:text-[10px] sm:tracking-[0.15em]">
                {stat.label}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* KEUNGGULAN */}
      <section id="keunggulan" className="scroll-mt-24 bg-white px-4 py-14 sm:px-6 sm:py-16">
        <div className="mx-auto max-w-6xl">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-[10px] font-black uppercase tracking-[0.25em] text-emerald-600">
              Keunggulan
            </p>
            <h2 className="mt-2 text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
              Menyewa sawah tanpa keraguan
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-500">
              Semua informasi lahan disajikan terbuka: luas, legalitas, lokasi,
              sampai riwayat pembayaran.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {KEUNGGULAN.map((item) => (
              <div
                key={item.title}
                className="group rounded-3xl border border-slate-200/70 bg-white p-6 shadow-sm transition-all hover:-translate-y-1 hover:border-emerald-200 hover:shadow-xl hover:shadow-emerald-500/10"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 transition-colors group-hover:bg-emerald-600 group-hover:text-white">
                  <item.icon size={20} />
                </div>
                <h3 className="mt-4 text-base font-black text-slate-900">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
                  {item.text}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* DAFTAR LAHAN */}
      <main
        id="lahan"
        className="mx-auto w-full max-w-7xl flex-1 scroll-mt-24 px-4 py-14 sm:px-6"
      >
        <div className="mb-8 flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 md:flex-row md:items-center">
          <div>
            <h2 className="flex items-center gap-2 text-2xl font-black tracking-tight text-slate-900">
              <LandPlot className="text-emerald-600" /> Daftar Lahan Sawah
              Tersedia
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Pilih petak sawah untuk melihat rincian sertifikat, legalitas BPN,
              dan peta digital.
            </p>
          </div>

          <div className="flex items-center gap-1.5 rounded-2xl border border-slate-200 bg-slate-100 p-1.5 text-xs font-bold">
            <button
              onClick={() => setFilterStatus("semua")}
              className={`cursor-pointer rounded-xl px-4 py-2 transition-all ${
                filterStatus === "semua"
                  ? "bg-white text-emerald-600 shadow-sm"
                  : "text-slate-500 hover:text-slate-900"
              }`}
            >
              Semua ({totalLahan})
            </button>
            <button
              onClick={() => setFilterStatus("tersedia")}
              className={`cursor-pointer rounded-xl px-4 py-2 transition-all ${
                filterStatus === "tersedia"
                  ? "bg-emerald-600 text-white shadow-sm"
                  : "text-slate-500 hover:text-slate-900"
              }`}
            >
              Tersedia ({tersediaCount})
            </button>
            <button
              onClick={() => setFilterStatus("disewa")}
              className={`cursor-pointer rounded-xl px-4 py-2 transition-all ${
                filterStatus === "disewa"
                  ? "bg-amber-500 text-white shadow-sm"
                  : "text-slate-500 hover:text-slate-900"
              }`}
            >
              Disewa ({totalLahan - tersediaCount})
            </button>
          </div>
        </div>

        {!loading && (
          <p className="mb-5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Menampilkan {filteredList.length} dari {totalLahan} lahan
            {searchQuery ? ` untuk “${searchQuery}”` : ""}
          </p>
        )}

        {loading ? (
          <div className="flex flex-col items-center justify-center gap-3 p-20 text-center text-slate-400">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-emerald-500 border-t-transparent"></div>
            <p className="text-xs font-bold">Memuat data lahan sawah...</p>
          </div>
        ) : filteredList.length === 0 ? (
          <div className="space-y-3 rounded-3xl border border-slate-200 bg-white p-16 text-center shadow-xs">
            <p className="text-sm font-bold text-slate-600">
              Tidak ada data lahan yang sesuai dengan filter.
            </p>
            <p className="text-xs text-slate-400">
              Coba ubah kata kunci pencarian atau status filter Anda.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
            {filteredList.map((s) => {
              const certs = s.expand?.["sertifikat(sawah)"] || [];
              return (
                <Link
                  key={s.id}
                  to={ROUTES.SAWAH_DETAIL(s.id)}
                  className="group flex flex-col overflow-hidden rounded-[2rem] border border-slate-200/60 bg-white shadow-sm transition-all duration-500 hover:-translate-y-2 hover:shadow-2xl hover:shadow-emerald-500/10"
                >
                  <div className="relative h-44 overflow-hidden bg-slate-100">
                    {s.foto ? (
                      <img
                        src={pb.files.getURL(s as any, s.foto)}
                        alt={`Foto lahan ${s.nama}`}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                    ) : (
                      <SawahMapThumb sawah={s} />
                    )}
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-900/35 via-transparent to-transparent"></div>
                    <div className="absolute right-4 top-4">
                      <span
                        className={`rounded-xl border px-3 py-1.5 text-[10px] font-black uppercase tracking-wider shadow-sm backdrop-blur-md ${
                          s.status === "tersedia"
                            ? "border-emerald-400 bg-emerald-500/90 text-white"
                            : "border-amber-400 bg-amber-500/90 text-white"
                        }`}
                      >
                        {s.status === "tersedia" ? "Tersedia" : "Disewa"}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col p-6">
                    <div className="mb-4">
                      <h3 className="line-clamp-1 text-xl font-black text-slate-900 transition-colors group-hover:text-emerald-600">
                        {s.nama}
                      </h3>
                      {s.deskripsi ? (
                        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-500">
                          {s.deskripsi}
                        </p>
                      ) : (
                        <p className="mt-1.5 text-xs italic text-slate-400">
                          Tidak ada deskripsi lahan.
                        </p>
                      )}
                    </div>

                    <div className="mb-5 grid grid-cols-2 gap-3">
                      <div className="rounded-2xl border border-slate-100 bg-slate-50 p-3 transition-colors group-hover:border-emerald-100">
                        <p className="mb-1 text-[10px] font-bold uppercase tracking-tight text-slate-400">
                          Luas Lahan
                        </p>
                        <div className="flex items-center gap-1.5">
                          <Ruler size={14} className="text-emerald-600" />
                          <span className="text-sm font-black text-slate-800">
                            {s.luas_total.toLocaleString("id-ID")} m²
                          </span>
                        </div>
                      </div>
                      <div className="rounded-2xl border border-slate-100 bg-slate-50 p-3 transition-colors group-hover:border-emerald-100">
                        <p className="mb-1 text-[10px] font-bold uppercase tracking-tight text-slate-400">
                          Legalitas
                        </p>
                        <div className="flex items-center gap-1.5">
                          <ShieldCheck size={14} className="text-emerald-600" />
                          <span className="text-sm font-black text-slate-800">
                            {certs.length} Dokumen
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="mb-6 flex items-start gap-2 px-1 text-xs text-slate-600">
                      <MapPin size={16} className="mt-0.5 shrink-0 text-slate-400" />
                      <span className="line-clamp-2 font-medium">
                        {s.lokasi || "Lokasi belum diatur"}
                      </span>
                    </div>

                    <div className="mt-auto flex items-end justify-between gap-4 border-t border-slate-100 pt-5">
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          Harga Sewa
                        </p>
                        <div className="flex items-baseline gap-1">
                          <span className="text-lg font-black text-emerald-600">
                            Rp {s.harga_sewa.toLocaleString("id-ID")}
                          </span>
                          <span className="text-[10px] font-bold text-slate-400">
                            / Musim
                          </span>
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1.5 rounded-2xl bg-slate-900 p-3 text-white shadow-lg shadow-slate-900/10 transition-all group-hover:bg-emerald-600 group-hover:shadow-emerald-600/20">
                        <ArrowRight
                          size={20}
                          className="transition-transform group-hover:translate-x-1"
                        />
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </main>

      {/* CARA SEWA */}
      <section className="bg-white px-4 py-14 sm:px-6 sm:py-16">
        <div className="mx-auto max-w-6xl">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-[10px] font-black uppercase tracking-[0.25em] text-emerald-600">
              Cara Sewa
            </p>
            <h2 className="mt-2 text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
              Tiga langkah, lahan siap digarap
            </h2>
          </div>

          <ol className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-3">
            {LANGKAH.map((item, i) => (
              <li
                key={item.title}
                className="relative rounded-3xl border border-slate-200/70 bg-slate-50/60 p-6"
              >
                <span className="absolute right-5 top-5 text-4xl font-black text-slate-200">
                  {i + 1}
                </span>
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-md shadow-emerald-600/20">
                  <item.icon size={20} />
                </div>
                <h3 className="mt-4 text-base font-black text-slate-900">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
                  {item.text}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="scroll-mt-24 px-4 py-14 sm:px-6 sm:py-16">
        <div className="mx-auto max-w-4xl">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-[10px] font-black uppercase tracking-[0.25em] text-emerald-600">
              FAQ
            </p>
            <h2 className="mt-2 text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
              Pertanyaan yang sering diajukan
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-500">
              Belum menemukan jawabannya? Hubungi pengelola langsung lewat
              WhatsApp.
            </p>
          </div>

          <div className="mt-8 space-y-3">
            {FAQS.map((item) => (
              <details
                key={item.q}
                className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm open:border-emerald-200 open:shadow-md"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-bold text-slate-800">
                  {item.q}
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500 transition-transform group-open:rotate-45 group-open:bg-emerald-600 group-open:text-white">
                    +
                  </span>
                </summary>
                <p className="mt-3 text-xs leading-relaxed text-slate-500">
                  {item.a}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="px-4 pb-16 sm:px-6">
        <div className="mx-auto max-w-5xl overflow-hidden rounded-[2.5rem] bg-gradient-to-br from-emerald-600 to-teal-700 p-8 text-white shadow-xl shadow-emerald-600/20 sm:p-12">
          <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
            <div className="max-w-xl">
              <h2 className="text-2xl font-black leading-tight tracking-tight sm:text-3xl">
                Siap menyewa lahan untuk musim tanam berikutnya?
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-emerald-50/90">
                Tanyakan ketersediaan, jadwalkan survei, atau minta rincian
                harga langsung dari pengelola.
              </p>
            </div>
            {waLink && (
              <a
                href={waLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex shrink-0 items-center gap-2 rounded-2xl bg-white px-6 py-3.5 text-xs font-black text-emerald-700 shadow-lg transition-transform hover:-translate-y-0.5"
              >
                <PhoneCall size={16} /> Chat via WhatsApp
              </a>
            )}
          </div>
        </div>
      </section>

      {/* FLOATING SCROLL TO TOP */}
      <button
        onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        aria-label="Kembali ke atas"
        className={`fixed bottom-6 right-6 z-30 inline-flex h-12 w-12 cursor-pointer items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-lg shadow-emerald-600/30 transition-all duration-300 hover:bg-emerald-700 active:scale-95 ${
          showScrollTop
            ? "pointer-events-auto translate-y-0 opacity-100"
            : "pointer-events-none translate-y-4 opacity-0"
        }`}
      >
        <ArrowUp size={20} />
      </button>

      <PublicFooter setting={setting} />
    </div>
  );
}
