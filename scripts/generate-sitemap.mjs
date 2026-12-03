// Menulis dist/sitemap.xml berisi URL kanonik: beranda + setiap halaman detail
// lahan. Dijalankan otomatis lewat `postbuild`, dan sengaja tidak menggagalkan
// build bila API sedang tidak bisa dihubungi (sitemap statis tetap dipakai).
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const DOMAIN = (process.env.SITE_URL || "https://sawahku.novelwardah.com").replace(
  /\/+$/,
  "",
);
const API = (process.env.VITE_PB_URL || "http://192.168.100.205:8090").replace(
  /\/+$/,
  "",
);
const OUT = path.join(process.cwd(), "dist", "sitemap.xml");

function tanggalHariIni() {
  return new Date().toISOString().slice(0, 10);
}

async function ambilDaftarSawah() {
  const res = await fetch(
    `${API}/api/collections/sawah/records?perPage=200&fields=id,updated`,
    { headers: { Accept: "application/json" } },
  );
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  return Array.isArray(data.items) ? data.items : [];
}

function urlEntry({ loc, lastmod, changefreq, priority }) {
  return [
    "  <url>",
    `    <loc>${loc}</loc>`,
    lastmod ? `    <lastmod>${lastmod}</lastmod>` : "",
    changefreq ? `    <changefreq>${changefreq}</changefreq>` : "",
    priority ? `    <priority>${priority}</priority>` : "",
    "  </url>",
  ]
    .filter(Boolean)
    .join("\n");
}

try {
  const items = await ambilDaftarSawah();
  const lastmodTerbaru = items.reduce(
    (max, item) => {
      const tanggal = String(item.updated || "").slice(0, 10);
      return tanggal > max ? tanggal : max;
    },
    tanggalHariIni(),
  );

  const urls = [
    {
      loc: `${DOMAIN}/`,
      lastmod: lastmodTerbaru,
      changefreq: "weekly",
      priority: "1.0",
    },
    ...items.map((item) => ({
      loc: `${DOMAIN}/sawah/${item.id}`,
      lastmod: String(item.updated || "").slice(0, 10) || tanggalHariIni(),
      changefreq: "weekly",
      priority: "0.8",
    })),
  ];

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    urls.map(urlEntry).join("\n"),
    "</urlset>",
    "",
  ].join("\n");

  await mkdir(path.dirname(OUT), { recursive: true });
  await writeFile(OUT, xml, "utf8");
  console.log(`[sitemap] ${urls.length} URL ditulis ke dist/sitemap.xml`);
} catch (err) {
  console.warn(
    `[sitemap] dilewati (${err?.message || err}); dist/sitemap.xml memakai versi statis.`,
  );
}
