# Desain Database

Aplikasi menggunakan **MySQL** dengan nama database `ukk_company_profile`.
Skema dibuat dan dikelola melalui migrasi Laravel di `backend/database/migrations`.
Seluruh operasi tambah (create), lihat (read), ubah (update), dan hapus (delete) data
website berjalan melalui REST API yang terhubung ke tabel-tabel di bawah ini.

## Diagram Relasi (ERD)

```mermaid
erDiagram
    ADMINS {
        bigint id PK
        varchar name
        varchar email UK
        varchar password
        timestamp created_at
        timestamp updated_at
    }

    PAGES {
        bigint id PK
        varchar title
        varchar slug UK
        text content
        varchar image "nullable"
        timestamp created_at
        timestamp updated_at
    }

    SERVICES {
        bigint id PK
        varchar title
        varchar slug UK
        varchar short_description
        text description "nullable"
        varchar icon "nullable"
        timestamp created_at
        timestamp updated_at
    }

    PORTFOLIOS {
        bigint id PK
        varchar title
        varchar slug UK
        varchar short_description
        text full_detail
        date project_date
        varchar project_url "nullable"
        timestamp created_at
        timestamp updated_at
    }

    PORTFOLIO_IMAGES {
        bigint id PK
        bigint portfolio_id FK
        varchar image_path
        timestamp created_at
        timestamp updated_at
    }

    CONTACTS {
        bigint id PK
        varchar name
        varchar email
        varchar phone "nullable"
        varchar subject "nullable"
        text message
        boolean is_read "default false"
        timestamp created_at
    }

    SITE_SETTINGS {
        bigint id PK
        varchar key UK
        text value "nullable"
        timestamp created_at
        timestamp updated_at
    }

    PORTFOLIOS ||--o{ PORTFOLIO_IMAGES : "memiliki galeri"
```

Tabel sistem bawaan Laravel yang juga ada: `personal_access_tokens` (token Sanctum untuk
login admin), `users`, `cache`, `jobs`, dan `migrations`. Fitur aplikasi memakai `admins`
(login panel), sedangkan `users` tidak dipakai oleh fitur company profile.

## Keterangan Tabel

### `admins` — akun administrator
Dibuat oleh `2026_11_04_111510_create_admins_table.php`.

| Kolom | Tipe | Keterangan |
|---|---|---|
| `id` | BIGINT UNSIGNED PK | ID admin |
| `name` | VARCHAR(255) | Nama admin |
| `email` | VARCHAR(255) UNIQUE | Email login |
| `password` | VARCHAR(255) | Hash password (cast `hashed`) |
| `created_at`, `updated_at` | TIMESTAMP | Waktu pembuatan/perubahan |

### `pages` — halaman statis dinamis
Dibuat oleh `2026_11_04_111517_create_pages_table.php`. Dipakai untuk halaman seperti About.

| Kolom | Tipe | Keterangan |
|---|---|---|
| `id` | BIGINT UNSIGNED PK | ID halaman |
| `title` | VARCHAR(255) | Judul halaman |
| `slug` | VARCHAR(255) UNIQUE | Slug unik, dibuat otomatis dari judul (`HasSlug`) |
| `content` | TEXT | Isi halaman (paragraf dipisah baris baru) |
| `image` | VARCHAR(255) NULL | Path gambar di disk `public` (opsional) |
| `created_at`, `updated_at` | TIMESTAMP | Waktu pembuatan/perubahan |

### `services` — layanan
Dibuat oleh `2026_11_04_111534_create_services_table.php` dan diperbarui oleh
`2026_12_23_000000_add_description_to_services_table.php`.

| Kolom | Tipe | Keterangan |
|---|---|---|
| `id` | BIGINT UNSIGNED PK | ID layanan |
| `title` | VARCHAR(255) | Nama layanan |
| `slug` | VARCHAR(255) UNIQUE | Slug unik |
| `short_description` | VARCHAR(255) | Ringkasan untuk kartu layanan |
| `description` | TEXT NULL | Detail layanan untuk halaman `/services/{slug}` (opsional) |
| `icon` | VARCHAR(255) NULL | Path ikon di disk `public` (opsional) |
| `created_at`, `updated_at` | TIMESTAMP | Waktu pembuatan/perubahan |

### `portfolios` — proyek portofolio
Dibuat oleh `2026_11_04_111524_create_portfolios_table.php`, lalu ditambah kolom `project_url`
oleh `2026_12_23_000001_add_project_url_to_portfolios_table.php`.

| Kolom | Tipe | Keterangan |
|---|---|---|
| `id` | BIGINT UNSIGNED PK | ID portofolio |
| `title` | VARCHAR(255) | Judul proyek |
| `slug` | VARCHAR(255) UNIQUE | Slug unik |
| `short_description` | VARCHAR(255) | Ringkasan untuk kartu |
| `full_detail` | TEXT | Detail proyek |
| `project_date` | DATE | Tanggal proyek (cast `date`) |
| `project_url` | VARCHAR(500) NULL | Tautan demo/proyek opsional (`http(s)://...` atau path internal `/...`), dipakai tombol Lihat proyek (View) |
| `created_at`, `updated_at` | TIMESTAMP | Waktu pembuatan/perubahan |

### `portfolio_images` — galeri gambar portofolio
Dibuat oleh `2026_11_04_111528_create_portfolio_images_table.php`.

| Kolom | Tipe | Keterangan |
|---|---|---|
| `id` | BIGINT UNSIGNED PK | ID gambar |
| `portfolio_id` | BIGINT UNSIGNED FK → `portfolios.id` | Relasi pemilik; `ON DELETE CASCADE` |
| `image_path` | VARCHAR(255) | Path file di `storage/app/public/portfolios` |
| `created_at`, `updated_at` | TIMESTAMP | Waktu pembuatan/perubahan |

### `contacts` — pesan formulir kontak/pelaporan
Dibuat oleh `2026_11_04_111539_create_contacts_table.php`, lalu ditambah kolom oleh
`2026_11_14_000000_add_is_read_to_contacts_table.php` dan
`2026_11_22_133052_add_phone_and_subject_to_contacts_table.php`.

| Kolom | Tipe | Keterangan |
|---|---|---|
| `id` | BIGINT UNSIGNED PK | ID pesan |
| `name` | VARCHAR(255) | Nama pengirim (wajib) |
| `email` | VARCHAR(255) | Email pengirim (wajib) |
| `phone` | VARCHAR(255) NULL | Telepon (opsional) |
| `subject` | VARCHAR(255) NULL | Subjek (opsional) |
| `message` | TEXT | Isi pesan (wajib, maksimal 5.000 karakter) |
| `is_read` | BOOLEAN DEFAULT FALSE | Status baca di inbox admin |
| `created_at` | TIMESTAMP | Waktu pesan diterima (tabel ini tidak memiliki `updated_at`) |

### `site_settings` — pengaturan situs
Dibuat oleh `2026_11_22_133114_create_site_settings_table.php`. Model `SiteSetting`.

| Kolom | Tipe | Keterangan |
|---|---|---|
| `id` | BIGINT UNSIGNED PK | ID baris |
| `key` | VARCHAR(255) UNIQUE | Nama pengaturan, mis. `site_name`, `tagline`, `address`, `email`, `phone`, `working_hours` |
| `value` | TEXT NULL | Nilai pengaturan |
| `created_at`, `updated_at` | TIMESTAMP | Waktu pembuatan/perubahan |

## Matriks CRUD per Fitur

| Data | Tabel | Tambah | Lihat | Ubah | Hapus | Halaman Admin |
|---|---|---|---|---|---|---|
| Halaman statis | `pages` | `POST /api/admin/pages` | `GET /api/admin/pages`, `GET /api/pages/{slug}` | `PUT /api/admin/pages/{id}` | `DELETE /api/admin/pages/{id}` | `/admin/pages` |
| Layanan | `services` | `POST /api/admin/services` | `GET /api/admin/services`, `GET /api/services/{slug}` | `PUT /api/admin/services/{id}` | `DELETE /api/admin/services/{id}` | `/admin/services` |
| Portofolio | `portfolios` + `portfolio_images` | `POST /api/admin/portfolios` | `GET /api/admin/portfolios`, `GET /api/portfolios/{slug}` | `PUT /api/admin/portfolios/{id}` | `DELETE /api/admin/portfolios/{id}` | `/admin/portfolios` |
| Pesan kontak | `contacts` | `POST /api/contact` (publik) | `GET /api/admin/contacts` / `contact-messages` | `PATCH .../{id}/read` (status baca) | `DELETE .../{id}` | `/admin/messages` |
| Pengaturan situs | `site_settings` | Upsert via `PUT /api/admin/settings` | `GET /api/settings` | `PUT /api/admin/settings` | — | `/admin/settings` |
| Akun admin | `admins` | Seeder / database | `GET /api/admin/me` | — | — | — |

Catatan: frontend admin mengirim create/update melalui `FormData`; untuk update multipart
dipakai `POST` + `_method=PUT` agar PHP tetap mem-parsing file. Detail endpoint ada di
[`API.md`](API.md).

## Aturan Integritas & Penyimpanan

- **Slug unik otomatis**: trait `App\Models\Concerns\HasSlug` membuat slug dari judul;
  jika sudah dipakai, ditambahkan `-2`, `-3`, dst. Saat update, ID sendiri diabaikan.
- **Relasi portofolio**: menghapus portofolio menghapus baris `portfolio_images`
  (`cascadeOnDelete`) dan controller juga menghapus file fisiknya di storage.
- **Upload file**: gambar halaman → `storage/app/public/pages`, ikon layanan →
  `storage/app/public/services`, gambar portofolio → `storage/app/public/portfolios`.
  File diakses publik lewat symlink `backend/public/storage` (`php artisan storage:link`).
- **Pesan kontak**: honeypot `website` ditolak di validasi; pesan baru selalu `is_read = false`.
- **Pengaturan situs**: disimpan sebagai key-value agar penambahan pengaturan baru tidak
  memerlukan migrasi kolom baru.

## Data Awal (Seeder)

`backend/database/seeders/DatabaseSeeder.php` mengisi:

- Akun admin: `admin@example.com` / `password` (email selalu disimpan lowercase).
- Halaman `about` (Tentang Kami) — slug lama `about-us` ikut dimigrasikan bila ada.
- Tiga layanan: Pembuatan Website, Aplikasi Web, Desain UI/UX (masing-masing dengan `description`).
- Dua portofolio: Website Company Profile Klien A, serta **Portofolio PGIM** (slug
  `portofolio-pgim`, `project_url` = `/portfolio-pgim/index.html`) dengan gambar sampul dari
  `database/seeders/assets/portfolio-pgim-cover.jpg` yang disalin ke `storage/app/public/portfolios`
  dan dicatat di `portfolio_images` (hanya bila belum punya gambar, sehingga aman dijalankan ulang).
- Pengaturan situs: `site_name`, `tagline`, `address`, `email`, `phone`, `working_hours`.

## Menjalankan & Memeriksa Database

```bash
cd backend
# sesuaikan DB_DATABASE=ukk_company_profile di .env (MySQL)
php artisan migrate --seed
php artisan migrate:status
php artisan storage:link
```

Untuk mengulang dari awal di lingkungan pengembangan:

```bash
php artisan migrate:fresh --seed
```

> `migrate:fresh` menghapus seluruh tabel. Jangan jalankan di database produksi.

Verifikasi skema juga dilakukan otomatis oleh test fitur (`RefreshDatabase`) di
`backend/tests/Feature` — lihat [`TESTING.md`](TESTING.md).
