# SawahKu

[![Build & Push Docker Images](https://github.com/mnovel/sawahku/actions/workflows/docker-publish.yml/badge.svg)](https://github.com/mnovel/sawahku/actions/workflows/docker-publish.yml)
[![Docker Pulls](https://img.shields.io/docker/pulls/mnovel78/sawahku)](https://hub.docker.com/r/mnovel78/sawahku)
[![Image Size](https://img.shields.io/docker/image-size/mnovel78/sawahku/latest)](https://hub.docker.com/r/mnovel78/sawahku/tags)

Aplikasi manajemen penyewaan lahan sawah: **React + Vite** untuk antarmuka dan
**PocketBase** sebagai backend. Keduanya dikirim sebagai image Docker, sehingga
server hanya perlu menarik image dan menyediakan data PocketBase.

| | |
| --- | --- |
| 🌾 Frontend | `mnovel78/sawahku:latest` (<https://hub.docker.com/r/mnovel78/sawahku>) |
| 🗄️ Backend | `mnovel78/sawahku-pocketbase:latest` — PocketBase 0.40.5 + `pb_migrations` di dalam image |
| 🧱 Arsitektur image | `linux/amd64`, `linux/arm64` |
| 📦 Stack | React 19, Vite 8, Tailwind CSS 4, PocketBase 0.40 |

## Daftar isi

- [Fitur](#fitur)
- [Struktur proyek](#struktur-proyek)
- [Menjalankan secara lokal](#menjalankan-secara-lokal)
- [PocketBase dan migrasi](#pocketbase-dan-migrasi)
- [Menjalankan dengan Docker](#menjalankan-dengan-docker)
- [Build & rilis image (CI/CD)](#build--rilis-image-cicd)
- [Deploy di server](#deploy-di-server)
- [SEO dan PWA](#seo-dan-pwa)
- [Variabel lingkungan](#variabel-lingkungan)

## Fitur

- Pencatatan penyewa, lahan sawah, musim tanam, dan transaksi.
- Nota/kuitansi dengan tanda tangan pemilik, pratinjau, dan cetak.
- Laporan per periode dan rekap pendapatan.
- Landing page publik dengan pengaturan identitas dari PocketBase.
- PWA: bisa dipasang di layar utama dan tetap terbuka saat offline (app shell).

## Struktur proyek

```
src/                   Komponen React, halaman, hook, tipe
public/                Aset statis, ikon PWA, robots.txt, sitemap.xml
pb_migrations/         Skema koleksi PocketBase (field + access rules)
scripts/               Skrip build (generate sitemap)
docker/                docker-compose.yml, .env.example, nginx/default.conf
Dockerfile             frontend: build Vite lalu disajikan nginx
Dockerfile.pocketbase  PocketBase 0.40.5 + pb_migrations
.github/workflows/     docker-publish.yml (build multi-arch + push Docker Hub)
```

Folder `docker/` dan kedua `Dockerfile` adalah bundel deploy: di server hanya
dibutuhkan `docker-compose.yml` dan `.env` pada satu direktori.

## Menjalankan secara lokal

Prasyarat: Node 22 dan PocketBase 0.40 (binary).

```bash
npm install
cp .env.example .env      # opsional: VITE_PB_URL untuk proxy /api saat dev
npm run dev               # http://localhost:5173
```

Build produksi dan lint:

```bash
npm run build             # tsc -b && vite build -> dist/ (+ sitemap)
npm run lint
```

Frontend memakai `window.location.origin` (lihat `src/lib/pb.ts`), jadi di
produksi origin yang sama harus meneruskan `/api` ke PocketBase. Saat dev, Vite
mem-proxy `/api` ke `VITE_PB_URL`.

## PocketBase dan migrasi

Skema koleksi ada di `pb_migrations/` (detail field dan access rules di
`pb_migrations/README.md`). Migrasi yang tertunda dijalankan otomatis setiap
container PocketBase start.

```bash
./pocketbase migrate up
./pocketbase superuser upsert admin@contoh.com passwordku
./pocketbase serve --http=0.0.0.0:8090
```

## Menjalankan dengan Docker

Sepenuhnya dari image, tanpa Node di mesin tujuan:

```bash
cd docker
cp .env.example .env      # APP_IMAGE dan PB_IMAGE boleh dibiarkan default
docker compose pull
docker compose up -d
```

- Antarmuka: <http://127.0.0.1:8081>
- PocketBase API/admin: <http://127.0.0.1:8090> (`/api/health` untuk health check)
- Data PocketBase: `./pb_data` di samping berkas compose (bisa diubah lewat
  `PB_DATA`).
- nginx di image frontend meneruskan `/api/` ke service `pocketbase:8090` dan
  menangani SPA fallback React Router.

## Build & rilis image (CI/CD)

`.github/workflows/docker-publish.yml` membangun **dua** image untuk
`linux/amd64` dan `linux/arm64` pada setiap push ke `main` (atau manual lewat
**Actions → Run workflow**), lalu mem-push keduanya ke Docker Hub dengan tag
`latest`, sha pendek, dan nama branch.

Repository secret yang diperlukan (**Settings → Secrets and variables → Actions**):

| Secret | Isi |
| --- | --- |
| `DOCKERHUB_USERNAME` | username Docker Hub |
| `DOCKERHUB_TOKEN` | Docker Hub personal access token (read/write) |

Build manual bila perlu:

```bash
docker build -t mnovel78/sawahku:lokal .
docker build -f Dockerfile.pocketbase -t mnovel78/sawahku-pocketbase:lokal .
```

## Deploy di server

Satu folder, misalnya `/opt/docker/sawah`:

```
/opt/docker/sawah/
├── docker-compose.yml
├── .env
└── pb_data/          # data PocketBase (dibuat otomatis bila belum ada)
```

Isi `.env` minimal:

```dotenv
APP_IMAGE=mnovel78/sawahku:latest
PB_IMAGE=mnovel78/sawahku-pocketbase:latest
```

Rilis berikutnya cukup menarik image terbaru:

```bash
cd /opt/docker/sawah
docker compose pull
docker compose up -d
```

Nama project compose adalah `sawahku`, sehingga container `sawahku-web` dan
`sawahku-pocketbase` memakai ulang volume/bind data yang sama. Port web `8081`
dan PocketBase `8090`; akses publik sebaiknya lewat reverse proxy atau tunnel
(Cloudflare Tunnel, Caddy, Nginx) dengan HTTPS.

## SEO dan PWA

- Tag per halaman diatur `react-helmet-async`: landing memakai title,
  description, keywords, canonical, geo, serta JSON-LD `WebSite` +
  `LocalBusiness` dari data Pengaturan; halaman admin/login/nota `noindex`.
- `index.html` menyimpan tag statis untuk crawler tanpa JavaScript (pratinjau
  tautan WhatsApp/Facebook) dan tautan manifest PWA.
- `public/robots.txt` melarang `/admin`, `/login`, `/nota/`; `public/sitemap.xml`
  memuat beranda. Perbarui domain/lastmod bila domain berubah.
- `public/sw.js`: navigasi network-first dengan fallback app shell lalu
  `offline.html`; request `/api/*` tidak pernah di-cache. Versi cache diambil
  dari query `?v=` saat registrasi sehingga tiap rilis memakai URL baru.
- `docker/nginx/default.conf` menetapkan MIME `application/manifest+json` dan
  `Cache-Control` untuk manifest serta service worker.

## Variabel lingkungan

| Variabel | Dipakai di | Keterangan |
| --- | --- | --- |
| `VITE_PB_URL` | build/dev frontend | URL PocketBase untuk proxy `/api` saat `npm run dev`. |
| `APP_IMAGE` | compose | **Wajib**. Image frontend, contoh `mnovel78/sawahku:latest`. |
| `PB_IMAGE` | compose | Image PocketBase, default `mnovel78/sawahku-pocketbase:latest`. |
| `PB_DATA` | compose | Lokasi data PocketBase, default `./pb_data`. |

Kode sumber boleh dibaca dan dipakai sebagai referensi. Teks, data, dan aset
visual aplikasi milik pemilik repo.
