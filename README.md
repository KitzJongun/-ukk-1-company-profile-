# Nusantara Digital — Company Profile

Aplikasi company profile dengan **backend Laravel (REST API)** dan **frontend Next.js**.
Mencakup halaman publik dan panel admin untuk mengelola konten, pesan kontak, serta pengaturan situs.

## Ringkasan

| Bagian | Teknologi |
|---|---|
| Backend | Laravel, PHP >= 8.4, Sanctum |
| Frontend | Next.js 16 (App Router), Tailwind CSS |
| Database | MySQL (`ukk_company_profile`) |
| Fitur admin | CRUD Pages, Services, Portfolios, Inbox Kontak, Pengaturan Situs |

## Desain UI/UX (Figma)

Desain antarmuka dirancang terlebih dahulu menggunakan Figma:

**[https://www.figma.com/site/MBaCWPtJR6EsUKdQSC8Xqp/Untitled?node-id=0-6&t=3EpDayXJWuVeIcHr-1]**

## Struktur Proyek

```text
ukk-1/
├── backend/                # Laravel REST API (Sanctum, MySQL)
├── frontend/               # Next.js App Router + Tailwind CSS
│   └── public/portfolio-pgim/  # Salinan situs statis Portofolio PGIM (dibuka dari tombol View)
├── docs/                   # Dokumentasi arsitektur, API, database, UI/UX, pengujian
├── scripts/smoke-test.ps1  # Smoke test end-to-end
├── DESIGN.md               # Sistem desain (warna, tipografi, spacing, komponen)
├── UI_USER.md              # Deskripsi tampilan & perilaku UI
└── README.md
```

## Dokumentasi

| Dokumen | Isi |
|---|---|
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | Arsitektur client-server, alur login/CRUD/kontak, peta dokumentasi kode |
| [`docs/API.md`](docs/API.md) | Seluruh endpoint REST API beserta contoh request/response |
| [`docs/DATABASE.md`](docs/DATABASE.md) | ERD, struktur tabel, relasi, matriks CRUD, data seeder |
| [`docs/UI_UX.md`](docs/UI_UX.md) | Kaidah UI/UX, aksesibilitas, form kontak komunikatif, responsivitas |
| [`docs/TESTING.md`](docs/TESTING.md) | Cara menjalankan pengujian + bukti hasil testing |
| [`DESIGN.md`](DESIGN.md) | Design system: palet warna, tipografi, spacing, komponen |
| [`UI_USER.md`](UI_USER.md) | Penjelasan halaman publik, panel admin, dan perilaku form |

Kode backend (controller, model, request) dan helper frontend diberi komentar
PHPDoc/JSDoc agar alur program mudah dipahami.

## Prasyarat

- PHP >= 8.4 dengan ekstensi `pdo_mysql`
- Composer
- Node.js >= 20
- npm

## Kebutuhan Teknis & Spesifikasi Perangkat

### Perangkat Keras (minimum)

| Komponen | Spesifikasi |
|---|---|
| Prosesor | Dual-core 2 GHz |
| RAM | 4 GB (disarankan 8 GB) |
| Penyimpanan | 2 GB ruang kosong |
| Jaringan | Internet untuk instalasi dependency dan akses Figma |

### Perangkat Lunak

| Kebutuhan | Keterangan |
|---|---|
| Sistem operasi | Windows 10/11, macOS, atau Linux |
| Text editor / IDE | Visual Studio Code (atau sejenis) |
| Desain UI/UX | Figma untuk prototype/mockup antarmuka publik |
| PHP | >= 8.4 dengan ekstensi `pdo_mysql`, `mbstring`, `openssl`, `fileinfo` |
| Composer | 2.x |
| Database | MySQL 8 / MariaDB (XAMPP, Laragon, atau Herd) |
| Node.js & npm | Node.js >= 20 |
| Browser | Chrome / Edge / Firefox versi terbaru |

## Peran & Hak Akses (Privilege)

| Kemampuan | Guest (pengunjung) | Admin |
|---|:---:|:---:|
| Melihat halaman publik (Home, About, Services, Portfolio, Contact) | Ya | Ya |
| Mengirim formulir kontak | Ya | Ya |
| Login ke `/admin/login` | Tidak | Ya |
| CRUD Pages, Services, Portfolios | Tidak | Ya |
| Melihat, menandai dibaca, dan menghapus pesan kontak | Tidak | Ya |
| Mengubah informasi kontak situs (alamat, email, telepon, jam kerja) | Tidak | Ya |

Arsitektur aplikasi berbasis web **client-server**: frontend Next.js berkomunikasi dengan REST API Laravel menggunakan `fetch` (`frontend/lib/api.js`), dan data disimpan di MySQL. Panel admin dibangun menggunakan **Tailwind CSS**.

## Alur Pengerjaan

1. Kebutuhan teknis dan spesifikasi perangkat dicatat pada bagian di atas.
2. Peralatan dan bahan disiapkan sesuai daftar perangkat lunak.
3. Kelompok berisi 4–5 personil — isi tabel berikut:

| No | Nama | Peran |
|---|---|---|
| 1 | *(isi nama)* | Backend / API Laravel |
| 2 | *(isi nama)* | Frontend publik Next.js |
| 3 | *(isi nama)* | Frontend admin & integrasi API |
| 4 | *(isi nama)* | Database & desain UI/UX |
| 5 | *(isi nama)* | Dokumentasi & pengujian |

4. Install text editor (VS Code) dan software pendukung: PHP, Composer, MySQL, Node.js, npm, browser, serta akses Figma.
5. Interpretasi spesifikasi: aplikasi client-server berbasis web dengan pembagian privilege **administrator** dan **guest** (lihat tabel hak akses).
6. Desain User Interface: mockup/prototype Figma (tautan di atas), sistem desain di `DESIGN.md`, deskripsi UI di `UI_USER.md`, dengan fitur minimal sesuai daftar hak akses.

## Menjalankan Backend

```bash
cd backend
composer install
cp .env.example .env
php artisan key:generate
```

Atur koneksi database di `.env`, lalu:

```bash
php artisan migrate --seed
php artisan storage:link
php artisan serve
```

API tersedia di `http://127.0.0.1:8000/api`.

Akun admin default:

| Field | Value |
|---|---|
| Email | `admin@example.com` |
| Password | `password` |

## Menjalankan Frontend

```bash
cd frontend
npm install
cp .env.example .env.local
npm run dev
```

Frontend tersedia di `http://localhost:3000`.

## Fitur

### Publik
- Beranda
- Tentang (konten dari halaman `about` yang dikelola admin)
- Layanan (daftar + halaman detail dari deskripsi layanan)
- Portofolio (daftar + halaman detail dengan galeri gambar dan tombol **Lihat proyek (View)** ke situs demo, termasuk Portofolio PGIM di `/portfolio-pgim/index.html`)
- Kontak (informasi kontak dari pengaturan admin + formulir pelaporan/kontak komunikatif dengan validasi dua lapis, penanda wajib/opsional, teks bantuan, ringkasan error, fokus otomatis ke kolom bermasalah, penghitung karakter, dan status pengiriman)
- SEO metadata, sitemap, dan robots.txt
- Informasi kontak dinamis dari pengaturan situs

### Admin
- Login dengan Laravel Sanctum (toleran huruf besar/kecil dan spasi tak sengaja pada email/password, tombol tampilkan password, pesan batas percobaan dalam Bahasa Indonesia)
- Dashboard ringkasan
- CRUD halaman statis
- CRUD layanan dengan upload ikon
- CRUD portofolio dengan upload gambar dan link demo/proyek opsional (`project_url`)
- Inbox pesan kontak dengan paginasi
- Pengaturan situs

## Endpoint Utama

### Publik
- `GET /api/pages/{slug}`
- `GET /api/services`
- `GET /api/services/{slug}`
- `GET /api/portfolios`
- `GET /api/portfolios/{slug}`
- `GET /api/settings`
- `POST /api/contact`
- `POST /api/login`

### Admin (Bearer Token)
- `GET/POST/PUT/DELETE /api/admin/pages`
- `GET/POST/PUT/DELETE /api/admin/services`
- `GET/POST/PUT/DELETE /api/admin/portfolios`
- `GET /api/admin/contacts`
- `PATCH /api/admin/contacts/{id}/read`
- `DELETE /api/admin/contacts/{id}`
- `PUT /api/admin/settings`

## Pengujian

Backend (PHPUnit — 34 test, 143 assertion):

```bash
cd backend
./vendor/bin/phpunit
```

Frontend (build produksi):

```bash
cd frontend
npm run build
```

Smoke test end-to-end (saat backend & frontend berjalan — 20 pemeriksaan):

```powershell
powershell -ExecutionPolicy Bypass -File scripts/smoke-test.ps1
```

Rincian skenario dan bukti hasil pengujian ada di [`docs/TESTING.md`](docs/TESTING.md).

## Catatan

- Gambar yang diunggah disimpan di `backend/storage/app/public` dan disajikan melalui symlink `backend/public/storage`.
- Jika upload file gagal dengan “unable to create a temporary file” di Windows/Herd, set `upload_tmp_dir` pada `php.ini`, lalu restart server.
- Token admin disimpan di `localStorage` dan cookie `admin_token` agar middleware Next.js dapat menjaga route `/admin/*`.
- Frontend mengonsumsi pengaturan situs dari `/api/settings`; admin dapat mengubahnya melalui menu **Pengaturan**.
