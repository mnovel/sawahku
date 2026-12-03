# PocketBase untuk SawahKu

Image PocketBase 0.40.5 yang sudah membawa skema SawahKu: seluruh berkas di
`pb_migrations/` ada di dalam image pada `/pb_migrations`, sehingga migrasi
dijalankan otomatis setiap container start. Tidak ada yang perlu disalin ke
server.

- Basis: `ghcr.io/muchobien/pocketbase:0.40.5`
- Arsitektur image: `linux/amd64`, `linux/arm64`
- Port di dalam container: `8090`
- Healthcheck (dipakai compose): `GET /api/health`

## Yang perlu disiapkan

1. Docker dan Docker Compose.
2. Image frontend pendamping: `mnovel78/sawahku:latest`.

## Menjalankan

Simpan dua berkas berikut pada satu folder kerja.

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
    # UID/GID pbuser pada host tujuan; sesuaikan bila berbeda.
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
```

```bash
docker compose pull
docker compose up -d
```

Buat superuser pertama:

```bash
docker compose exec pocketbase /usr/local/bin/pocketbase superuser upsert admin@contoh.com katasandi
```

Dashboard PocketBase: <http://127.0.0.1:8090/_/>

## Catatan

- `pb_data` **wajib** dipersistensikan (bind mount atau volume); image tidak
  menyimpan data. Menghapus volume berarti menghapus seluruh data penyewa,
  lahan, dan transaksi.
- Jalankan container sebagai UID/GID yang memiliki `pb_data` agar berkas tidak
  berpindah kepemilikan saat migrasi menulis.
- Port `8090` sebaiknya tidak dibuka langsung ke internet; akses admin lewat
  jaringan internal atau tunnel.
- Skema dan aturan akses koleksi ada di repo: <https://github.com/mnovel/sawahku/tree/main/pb_migrations>
