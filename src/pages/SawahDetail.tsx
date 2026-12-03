import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BadgeCheck,
  CalendarDays,
  CheckCircle2,
  ExternalLink,
  LandPlot,
  MapPin,
  PhoneCall,
  Ruler,
  ShieldCheck,
  Sprout,
} from "lucide-react";
import { ROUTES } from "../routes";
import { pb } from "../lib/pb";
import { getEmbedMapUrl, getMapsSearchUrl } from "../lib/maps";
import useSetting from "../hooks/useSetting";
import usePageTitle from "../hooks/usePageTitle";
import PublicHeader from "../components/public/PublicHeader";
import PublicFooter from "../components/public/PublicFooter";

interface SertifikatType {
  id: string;
  tipe_hak: string;
  nib: string | number;
  luas: number;
  url_maps?: string;
  url_bhumi?: string;
}

interface SawahDetailType {
  id: string;
  nama: string;
  luas_total: number;
  lokasi?: string;
  harga_sewa: number;
  status: string;
  url_maps?: string;
  deskripsi?: string;
  foto?: string;
  expand?: {
    "sertifikat(sawah)"?: SertifikatType[];
  };
}

interface LahanLainType {
  id: string;
  nama: string;
  lokasi?: string;
  harga_sewa: number;
  status: string;
  luas_total: number;
}

interface TransaksiAktifType {
  id: string;
  tanggal_mulai: string;
}

function formatTanggalIndo(dateString?: string) {
  if (!dateString) return "-";
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return dateString;
  return date.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export default function SawahDetail() {
  const { id } = useParams<{ id: string }>();
  const { setting } = useSetting();

  const [sawah, setSawah] = useState<SawahDetailType | null>(null);
  const [lainnya, setLainnya] = useState<LahanLainType[]>([]);
  const [transaksiAktif, setTransaksiAktif] =
    useState<TransaksiAktifType | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [id]);

  useEffect(() => {
    let aktif = true;

    async function load() {
      if (!id) {
        setNotFound(true);
        setLoading(false);
        return;
      }

      setLoading(true);
      setNotFound(false);
      try {
        const data = await pb
          .collection("sawah")
          .getOne<SawahDetailType>(id, { expand: "sertifikat(sawah)" });
        if (!aktif) return;
        setSawah(data);

        const [trxList, semuaSawah] = await Promise.all([
          pb.collection("transaksi_sewa").getList<TransaksiAktifType>(1, 1, {
            filter: `sawah="${data.id}" && status="aktif"`,
          }),
          pb.collection("sawah").getFullList<LahanLainType>({
            sort: "-created",
          }),
        ]);
        if (!aktif) return;
        setTransaksiAktif(trxList.items[0] || null);
        setLainnya(semuaSawah.filter((s) => s.id !== data.id).slice(0, 3));
      } catch (err) {
        console.error("Gagal memuat detail sawah:", err);
        if (aktif) setNotFound(true);
      } finally {
        if (aktif) setLoading(false);
      }
    }

    load();
    return () => {
      aktif = false;
    };
  }, [id]);

  const appName = setting?.nama_aplikasi || "SawahKu";
  const domain = (
    setting?.domain || "https://sawahku.novelwardah.com"
  ).replace(/\/+$/, "");
  const pageUrl = `${domain}/sawah/${id || ""}`;
  const sertifikat = sawah?.expand?.["sertifikat(sawah)"] || [];
  const tersedia = sawah?.status === "tersedia";

  const lokasi = sawah?.lokasi?.trim();
  const pageTitle = sawah
    ? `${sawah.nama} — Sewa Lahan Sawah${lokasi ? ` di ${lokasi}` : ""} | ${appName}`
    : `Detail Lahan Sawah | ${appName}`;

  // Deskripsi lahan yang terlalu pendek (mis. "1 Patok") tidak layak dipakai
  // sebagai meta description, jadi pakai ringkasan otomatis yang informatif.
  const deskripsiLahan = sawah?.deskripsi?.trim() || "";
  const deskripsiOtomatis = sawah
    ? `Sewa ${sawah.nama} seluas ${sawah.luas_total.toLocaleString(
        "id-ID",
      )} m² di ${lokasi || "Pasuruan"} mulai Rp ${sawah.harga_sewa.toLocaleString(
        "id-ID",
      )} per musim. Dilengkapi ${sertifikat.length} dokumen legalitas dan peta lokasi.`
    : `Detail lahan sawah yang disewakan melalui ${appName}.`;
  const pageDescription = (
    sawah && deskripsiLahan.length >= 70 ? deskripsiLahan : deskripsiOtomatis
  )
    .slice(0, 158)
    .trim();

  usePageTitle(pageTitle);

  const waLink =
    setting?.nomor_wa && sawah
      ? `https://wa.me/${setting.nomor_wa.replace(/\D/g, "")}?text=${encodeURIComponent(
          `Halo, saya tertarik menyewa lahan *${sawah.nama}* (${sawah.luas_total} m²) di ${sawah.lokasi || "Pasuruan"}. Bisa minta informasi ketersediaan dan cara sewanya?`,
        )}`
      : null;

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 font-sans text-slate-800 selection:bg-emerald-500 selection:text-white">
      <Helmet>
        <meta name="description" content={pageDescription} />
        <meta
          name="robots"
          content={
            notFound
              ? "noindex, follow"
              : "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1"
          }
        />
        <link rel="canonical" href={pageUrl} />
        <meta name="geo.region" content="ID-JI" />
        <meta name="geo.placename" content="Pasuruan" />

        {sawah && !notFound && (
          <script type="application/ld+json">
            {JSON.stringify({
              "@context": "https://schema.org",
              "@graph": [
                {
                  "@type": "BreadcrumbList",
                  "@id": `${pageUrl}#breadcrumb`,
                  itemListElement: [
                    {
                      "@type": "ListItem",
                      position: 1,
                      name: "Beranda",
                      item: `${domain}/`,
                    },
                    {
                      "@type": "ListItem",
                      position: 2,
                      name: "Lahan Sawah",
                      item: `${domain}/#lahan`,
                    },
                    {
                      "@type": "ListItem",
                      position: 3,
                      name: sawah.nama,
                      item: pageUrl,
                    },
                  ],
                },
                {
                  "@type": "WebPage",
                  "@id": `${pageUrl}#webpage`,
                  url: pageUrl,
                  name: pageTitle,
                  description: pageDescription,
                  inLanguage: "id-ID",
                  primaryImageOfPage: sawah.foto
                    ? pb.files.getURL(sawah as any, sawah.foto)
                    : `${domain}/images/hero-sawah.jpg`,
                  breadcrumb: { "@id": `${pageUrl}#breadcrumb` },
                },
                {
                  "@type": "Service",
                  "@id": `${pageUrl}#layanan`,
                  name: `Sewa ${sawah.nama} — Lahan Sawah ${sawah.lokasi || "Pasuruan"}`,
                  serviceType: "Sewa Lahan Sawah",
                  description: pageDescription,
                  url: pageUrl,
                  image: sawah.foto
                    ? pb.files.getURL(sawah as any, sawah.foto)
                    : `${domain}/images/hero-sawah.jpg`,
                  areaServed: {
                    "@type": "AdministrativeArea",
                    name: "Pasuruan, Jawa Timur",
                  },
                  provider: {
                    "@type": "LocalBusiness",
                    "@id": `${domain}/#pengelola`,
                    name: setting?.nama_pengelola || appName,
                    url: `${domain}/`,
                    ...(setting?.nomor_wa
                      ? { telephone: setting.nomor_wa }
                      : {}),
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
                  offers: {
                    "@type": "Offer",
                    price: sawah.harga_sewa,
                    priceCurrency: "IDR",
                    url: pageUrl,
                    availability: tersedia
                      ? "https://schema.org/InStock"
                      : "https://schema.org/SoldOut",
                  },
                },
              ],
            })}
          </script>
        )}
      </Helmet>

      <PublicHeader setting={setting} />

      <main className="flex-1">
        {loading ? (
          <div className="mx-auto max-w-5xl px-4 py-24 text-center sm:px-6">
            <div className="mx-auto flex max-w-sm flex-col items-center gap-3 text-slate-400">
              <div className="h-9 w-9 animate-spin rounded-full border-4 border-emerald-500 border-t-transparent"></div>
              <p className="text-xs font-bold">Memuat detail lahan sawah...</p>
            </div>
          </div>
        ) : notFound || !sawah ? (
          <div className="mx-auto max-w-xl px-4 py-24 text-center sm:px-6">
            <div className="rounded-3xl border border-slate-200 bg-white p-10 shadow-sm">
              <LandPlot size={44} className="mx-auto mb-4 text-slate-300" />
              <h1 className="text-xl font-black text-slate-900">
                Lahan tidak ditemukan
              </h1>
              <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-slate-500">
                Data lahan yang Anda cari sudah tidak tersedia atau tautannya
                salah. Silakan kembali ke daftar lahan untuk melihat pilihan
                lain.
              </p>
              <Link
                to={ROUTES.HOME}
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-xs font-bold text-white shadow-lg shadow-emerald-600/20 transition-colors hover:bg-emerald-700"
              >
                <ArrowLeft size={16} /> Kembali ke Daftar Lahan
              </Link>
            </div>
          </div>
        ) : (
          <>
            {/* HERO DETAIL */}
            <section className="relative overflow-hidden bg-[#022c22] px-4 py-10 text-white sm:px-6 sm:py-14">
              <div className="pointer-events-none absolute inset-0 opacity-30">
                <img
                  src={
                    sawah.foto
                      ? pb.files.getURL(sawah as any, sawah.foto)
                      : "/images/hero-sawah.jpg"
                  }
                  alt={sawah.foto ? `Foto lahan ${sawah.nama}` : ""}
                  aria-hidden={sawah.foto ? undefined : "true"}
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-[#022c22] via-[#022c22]/90 to-[#022c22]/40"></div>
              </div>

              <div className="relative z-10 mx-auto max-w-7xl">
                <nav aria-label="Breadcrumb" className="mb-6 text-[11px] font-semibold text-emerald-100/70">
                  <ol className="flex flex-wrap items-center gap-2">
                    <li>
                      <Link to={ROUTES.HOME} className="transition-colors hover:text-white">
                        Beranda
                      </Link>
                    </li>
                    <li aria-hidden="true">/</li>
                    <li>
                      <Link to={`${ROUTES.HOME}#lahan`} className="transition-colors hover:text-white">
                        Lahan Sawah
                      </Link>
                    </li>
                    <li aria-hidden="true">/</li>
                    <li className="text-white" aria-current="page">
                      {sawah.nama}
                    </li>
                  </ol>
                </nav>

                <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
                  <div className="max-w-2xl space-y-4">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[10px] font-black uppercase tracking-wider ${
                        tersedia
                          ? "border-emerald-400/40 bg-emerald-500/20 text-emerald-300"
                          : "border-amber-400/40 bg-amber-500/20 text-amber-300"
                      }`}
                    >
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-current"></span>
                      {tersedia ? "Tersedia" : "Sedang Disewa"}
                    </span>

                    <h1 className="text-3xl font-black leading-tight tracking-tight sm:text-4xl md:text-5xl">
                      {sawah.nama}
                    </h1>

                    <p className="flex items-start gap-2 text-sm font-medium text-emerald-100/80 sm:text-base">
                      <MapPin size={18} className="mt-0.5 shrink-0 text-emerald-400" />
                      {sawah.lokasi || "Pasuruan, Jawa Timur"}
                    </p>

                    <div className="flex flex-wrap gap-2 pt-1 text-[11px] font-bold">
                      <span className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2 backdrop-blur-sm">
                        <Ruler size={14} className="text-emerald-400" />
                        {sawah.luas_total.toLocaleString("id-ID")} m²
                      </span>
                      <span className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2 backdrop-blur-sm">
                        <ShieldCheck size={14} className="text-emerald-400" />
                        {sertifikat.length} Dokumen Legalitas
                      </span>
                      <span className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2 backdrop-blur-sm">
                        <CalendarDays size={14} className="text-emerald-400" />
                        Sewa per Musim Tanam
                      </span>
                    </div>
                  </div>

                  <div className="w-full max-w-sm rounded-3xl border border-white/10 bg-white/5 p-6 backdrop-blur-md">
                    <p className="text-[10px] font-black uppercase tracking-[0.2em] text-emerald-100/60">
                      Harga Sewa
                    </p>
                    <p className="mt-1 flex items-baseline gap-1.5">
                      <span className="text-sm font-bold text-emerald-200">Rp</span>
                      <span className="text-4xl font-black tracking-tight">
                        {sawah.harga_sewa.toLocaleString("id-ID")}
                      </span>
                      <span className="text-xs font-semibold text-emerald-100/60">
                        / musim
                      </span>
                    </p>
                    {waLink && (
                      <a
                        href={waLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-5 py-3.5 text-xs font-black text-white shadow-lg shadow-emerald-900/40 transition-colors hover:bg-emerald-400"
                      >
                        <PhoneCall size={16} /> Tanya & Ajukan Sewa
                      </a>
                    )}
                    {!tersedia && transaksiAktif?.tanggal_mulai && (
                      <p className="mt-3 text-center text-[11px] font-semibold text-amber-200/80">
                        Masa sewa aktif sejak{" "}
                        {formatTanggalIndo(transaksiAktif.tanggal_mulai)}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </section>

            {/* KONTEN */}
            <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
              <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
                <div className="space-y-8 lg:col-span-2">
                  <article className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
                    <h2 className="flex items-center gap-2 text-sm font-black uppercase tracking-widest text-slate-900">
                      <span className="h-4 w-1.5 rounded-full bg-emerald-500"></span>
                      Tentang Lahan Ini
                    </h2>
                    <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-slate-600">
                      {sawah.deskripsi ||
                        `${sawah.nama} adalah lahan sawah produktif seluas ${sawah.luas_total.toLocaleString(
                          "id-ID",
                        )} m² di ${sawah.lokasi || "Pasuruan, Jawa Timur"}. Lahan ini dikelola langsung oleh pemilik dan disewakan per musim tanam dengan harga transparan.`}
                    </p>

                    <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
                      <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                        <dt className="text-[10px] font-bold uppercase tracking-tight text-slate-400">
                          Luas Total
                        </dt>
                        <dd className="mt-1 text-sm font-black text-slate-800">
                          {sawah.luas_total.toLocaleString("id-ID")} m²
                        </dd>
                      </div>
                      <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                        <dt className="text-[10px] font-bold uppercase tracking-tight text-slate-400">
                          Status
                        </dt>
                        <dd className="mt-1 text-sm font-black text-slate-800">
                          {tersedia ? "Tersedia" : "Disewa"}
                        </dd>
                      </div>
                      <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                        <dt className="text-[10px] font-bold uppercase tracking-tight text-slate-400">
                          Legalitas
                        </dt>
                        <dd className="mt-1 text-sm font-black text-slate-800">
                          {sertifikat.length} Dokumen
                        </dd>
                      </div>
                    </dl>
                  </article>

                  <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <h2 className="flex items-center gap-2 text-sm font-black uppercase tracking-widest text-slate-900">
                        <span className="h-4 w-1.5 rounded-full bg-blue-500"></span>
                        Legalitas Sertifikat
                      </h2>
                      <span className="rounded-full bg-slate-900 px-3 py-1 text-[10px] font-black text-white">
                        {sertifikat.length} dokumen terverifikasi
                      </span>
                    </div>

                    <div className="mt-5 grid gap-4">
                      {sertifikat.length === 0 ? (
                        <p className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center text-xs font-bold text-slate-400">
                          Belum ada data sertifikat digital untuk lahan ini.
                        </p>
                      ) : (
                        sertifikat.map((cert, idx) => (
                          <div
                            key={cert.id || idx}
                            className="rounded-2xl border border-slate-200 p-5 transition-colors hover:border-emerald-400/60"
                          >
                            <div className="mb-4 flex flex-wrap items-center gap-2">
                              <span className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-[10px] font-black text-white shadow-sm">
                                <BadgeCheck size={14} /> {cert.tipe_hak}
                              </span>
                              <span className="rounded-xl border border-slate-200 bg-slate-100 px-3 py-1.5 text-[10px] font-black text-slate-700">
                                NIB: {cert.nib}
                              </span>
                              <span className="ml-auto rounded-xl border border-blue-100 bg-blue-50 px-3 py-1.5 text-[10px] font-black text-blue-700">
                                {cert.luas} m²
                              </span>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                              <a
                                href={cert.url_maps || "#"}
                                target={cert.url_maps ? "_blank" : undefined}
                                rel="noopener noreferrer"
                                aria-disabled={!cert.url_maps}
                                className={`flex items-center justify-center gap-2 rounded-2xl py-2.5 text-[10px] font-black transition-all ${
                                  cert.url_maps
                                    ? "bg-slate-900 text-white shadow-md hover:bg-emerald-600"
                                    : "cursor-not-allowed bg-slate-100 text-slate-400"
                                }`}
                              >
                                <MapPin size={14} /> Lokasi Maps
                              </a>
                              <a
                                href={cert.url_bhumi || "#"}
                                target={cert.url_bhumi ? "_blank" : undefined}
                                rel="noopener noreferrer"
                                aria-disabled={!cert.url_bhumi}
                                className={`flex items-center justify-center gap-2 rounded-2xl py-2.5 text-[10px] font-black transition-all ${
                                  cert.url_bhumi
                                    ? "border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                                    : "cursor-not-allowed bg-slate-100 text-slate-400"
                                }`}
                              >
                                <Award size={14} /> Cek Bhumi BPN
                              </a>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </section>

                  <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
                    <div className="flex flex-wrap items-center justify-between gap-3 p-6 pb-4 sm:px-8">
                      <h2 className="flex items-center gap-2 text-sm font-black uppercase tracking-widest text-slate-900">
                        <span className="h-4 w-1.5 rounded-full bg-rose-500"></span>
                        Peta Lokasi
                      </h2>
                      <a
                        href={getMapsSearchUrl(sawah)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700 transition-colors hover:bg-emerald-100"
                      >
                        Buka di Google Maps <ExternalLink size={12} />
                      </a>
                    </div>
                    <div className="h-72 w-full bg-slate-100 sm:h-96">
                      <iframe
                        title={`Peta Lokasi ${sawah.nama}`}
                        src={getEmbedMapUrl(sawah)}
                        width="100%"
                        height="100%"
                        style={{ border: 0 }}
                        allowFullScreen={false}
                        loading="lazy"
                        referrerPolicy="no-referrer-when-downgrade"
                      ></iframe>
                    </div>
                  </section>
                </div>

                {/* SIDEBAR */}
                <aside className="space-y-6 lg:sticky lg:top-24 lg:self-start">
                  <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                    <p className="text-[10px] font-black uppercase tracking-[0.15em] text-slate-400">
                      Dikelola oleh
                    </p>
                    <p className="mt-1 text-lg font-black text-slate-900">
                      {setting?.nama_pengelola || appName}
                    </p>
                    {setting?.alamat && (
                      <p className="mt-3 flex items-start gap-2 text-xs leading-relaxed text-slate-500">
                        <MapPin size={14} className="mt-0.5 shrink-0 text-emerald-500" />
                        {setting.alamat}
                      </p>
                    )}
                    {waLink && (
                      <a
                        href={waLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-5 py-3.5 text-xs font-black text-white shadow-lg shadow-emerald-600/20 transition-colors hover:bg-emerald-700"
                      >
                        <PhoneCall size={16} /> Hubungi via WhatsApp
                      </a>
                    )}
                    <p className="mt-3 text-center text-[10px] font-semibold text-slate-400">
                      Respon cepat pada jam kerja 08.00–17.00 WIB
                    </p>
                  </div>

                  <div className="rounded-3xl border border-emerald-100 bg-emerald-50 p-6">
                    <h2 className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-emerald-800">
                      <CheckCircle2 size={16} /> Kenapa Menyewa di Sini?
                    </h2>
                    <ul className="mt-3 space-y-2 text-xs font-medium leading-relaxed text-emerald-900/80">
                      <li className="flex gap-2">
                        <Sprout size={14} className="mt-0.5 shrink-0" />
                        Lahan produktif yang dikelola langsung oleh pemilik.
                      </li>
                      <li className="flex gap-2">
                        <ShieldCheck size={14} className="mt-0.5 shrink-0" />
                        Legalitas sertifikat dan NIB bisa dicek terbuka.
                      </li>
                      <li className="flex gap-2">
                        <CheckCircle2 size={14} className="mt-0.5 shrink-0" />
                        Harga sewa per musim tanpa biaya tersembunyi.
                      </li>
                    </ul>
                  </div>

                  {lainnya.length > 0 && (
                    <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                      <h2 className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-slate-900">
                        <LandPlot size={16} className="text-emerald-600" /> Lahan
                        Lainnya
                      </h2>
                      <ul className="mt-4 space-y-3">
                        {lainnya.map((s) => (
                          <li key={s.id}>
                            <Link
                              to={ROUTES.SAWAH_DETAIL(s.id)}
                              className="group block rounded-2xl border border-slate-100 bg-slate-50 p-4 transition-colors hover:border-emerald-200 hover:bg-emerald-50/50"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <p className="truncate text-sm font-black text-slate-800 group-hover:text-emerald-700">
                                    {s.nama}
                                  </p>
                                  <p className="mt-0.5 truncate text-[11px] text-slate-500">
                                    {s.lokasi || "Pasuruan"}
                                  </p>
                                  <p className="mt-1 text-[11px] font-bold text-emerald-700">
                                    Rp {s.harga_sewa.toLocaleString("id-ID")} / musim
                                  </p>
                                </div>
                                <ArrowRight
                                  size={16}
                                  className="mt-1 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-emerald-600"
                                />
                              </div>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </section>
                  )}
                </aside>
              </div>

              <div className="mt-10">
                <Link
                  to={`${ROUTES.HOME}#lahan`}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-xs font-bold text-slate-600 transition-colors hover:border-emerald-300 hover:text-emerald-700"
                >
                  <ArrowLeft size={16} /> Lihat Semua Lahan
                </Link>
              </div>
            </section>
          </>
        )}
      </main>

      <PublicFooter setting={setting} />
    </div>
  );
}
