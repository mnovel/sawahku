# SawahKu

Aplikasi manajemen penyewaan lahan sawah: antarmuka React + Vite yang disajikan
nginx, dengan PocketBase sebagai backend. Image di halaman ini adalah bagian
**frontend**; backend memakai image pendamping `mnovel78/sawahku-pocketbase`
(PocketBase 0.40.5 dengan folder `pb_migrations` sudah di dalam image).

- Arsitektur image: `linux/amd64`, `linux/arm64`
- Port di dalam container: `80` (nginx)
- Healthcheck: `GET /`
- nginx meneruskan `/api/` ke service `pocketbase:8090` dan menangani SPA
  fallback React Router

## Yang perlu disiapkan

1. Docker dan Docker Compose.
2. Dua image: `mnovel78/sawahku:latest` dan `mnovel78/sawahku-pocketbase:latest`.

## Menjalankan dengan Docker Compose

Buat satu folder kerja, lalu simpan `docker-compose.yml` dan `.env` berikut.

```dotenv
# .env
APP_IMAGE=mnovel78/sawahku:latest
PB_IMAGE=mnovel78/sawahku-pocketbase:latest
```

```yaml
# docker-compose.yml
name: sawahku

services:
  pocketbase:
    image: ${PB_IMAGE:-mnovel78/sawahku-pocketbase:latest}
    container_name: sawahku-pocketbase
    restart: unless-stopped
    pull_policy: always
    user: "999:987"
    command:
      - serve
      - --http=0.0.0.0:8090
      - --dir=/pb_data
      - --migrationsDir=/pb_migrations
    volumes:
      - ./pb_data:/pb_data
    ports:
      - "8090:8090"
    healthcheck:
      test: ["CMD-SHELL", "wget -qO- http://127.0.0.1:8090/api/health >/dev/null || exit 1"]
      interval: 30s
      timeout: 5s
      retries: 5
      start_period: 15s

  web:
    image: ${APP_IMAGE:?Isi APP_IMAGE di .env}
    container_name: sawahku-web
    restart: unless-stopped
    pull_policy: always
    depends_on:
      pocketbase:
        condition: service_healthy
    ports:
      - "8081:80"
    healthcheck:
      test: ["CMD-SHELL", "wget -qO- http://127.0.0.1/ >/dev/null || exit 1"]
      interval: 30s
      timeout: 5s
      retries: 5
      start_period: 10s
```

```bash
docker compose pull
docker compose up -d
```

- Antarmuka: <http://127.0.0.1:8081>
- PocketBase API/dashboard: <http://127.0.0.1:8090> (`/_/` untuk dashboard)
- Data PocketBase: `./pb_data` di samping berkas compose

Buat superuser pertama setelah container berjalan:

```bash
docker compose exec pocketbase /usr/local/bin/pocketbase superuser upsert admin@contoh.com katasandi
```

## Akses publik

Port `8081` (web) dan `8090` (PocketBase) sebaiknya tidak dibuka langsung ke
internet. Tempatkan reverse proxy atau tunnel (Cloudflare Tunnel, Caddy, Nginx)
di depan `http://127.0.0.1:8081` dengan HTTPS.

## Catatan

- Migrasi skema PocketBase ada di dalam image backend dan dijalankan otomatis
  saat container start.
- Data (`pb_data`) harus dipersistensikan lewat volume atau bind mount; image
  tidak menyimpan data.
- Healthcheck web memakai `GET /`; endpoint `/api/health` diteruskan ke
  PocketBase.
- Kode sumber: <https://github.com/mnovel/sawahku>
