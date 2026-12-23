# Arsitektur & Dokumentasi Kode

## Gambaran Umum

Aplikasi memakai arsitektur **client-server**:

```mermaid
flowchart LR
    Guest["Browser Pengunjung"] --> Public["Next.js — Halaman Publik"]
    Admin["Browser Admin"] --> Panel["Next.js — Panel Admin"]
    Public -->|"fetch JSON (lib/api.js)"| API["Laravel REST API (/api)"]
    Panel -->|"fetch JSON / FormData + Bearer token"| API
    API --> DB[("MySQL<br/>ukk_company_profile")]
    API --> Storage[("storage/app/public<br/>gambar upload")]
```

- **Frontend**: Next.js 16 App Router + Tailwind CSS. Halaman publik dirender server-side
  (dengan revalidasi cache) dan komponen interaktif memakai Client Component.
- **Backend**: Laravel REST API dengan autentikasi Laravel Sanctum, validasi FormRequest,
  Resource untuk bentuk JSON, dan penyimpanan file di disk `public`.
- **Database**: MySQL `ukk_company_profile` (lihat [`DATABASE.md`](DATABASE.md)).

## Struktur Folder

```text
ukk-1/
├── backend/                       # Laravel REST API
│   ├── app/
│   │   ├── Http/
│   │   │   ├── Controllers/Api/   # Auth, Page, Service, Portfolio, Contact, Setting
│   │   │   ├── Requests/          # Validasi input (Store/Update/Login/Contact)
│   │   │   └── Resources/         # Transformasi JSON (Page/Service/Portfolio/Contact)
│   │   ├── Models/                # Admin, Page, Service, Portfolio, PortfolioImage, Contact, SiteSetting
│   │   └── Models/Concerns/HasSlug.php
│   ├── database/
│   │   ├── migrations/            # Skema database
│   │   └── seeders/DatabaseSeeder.php
│   ├── routes/api.php             # Semua route REST API
│   └── tests/Feature/             # Test otomatis (PHPUnit)
├── frontend/                      # Next.js App Router
│   ├── app/
│   │   ├── (public)/              # Home, about, services, portfolio, contact, p/[slug]
│   │   ├── admin/login/           # Halaman login admin
│   │   └── admin/(dashboard)/     # Dashboard, pages, services, portfolios, messages, settings
│   ├── components/                # Navbar, Footer, ContactForm, Card, komponen admin
│   ├── lib/api.js                 # Klien REST API (fetch)
│   ├── lib/admin.js               # Sesi admin, hook daftar, format tanggal/error
│   └── middleware.js              # Proteksi route /admin/* via cookie admin_token
├── docs/                          # Dokumentasi (UI/UX, database, API, arsitektur, testing)
├── scripts/smoke-test.ps1         # Skrip smoke test end-to-end
└── README.md
```

## Alur Penting

### 1. Halaman publik mengambil data
`frontend/app/(public)/**/page.jsx` memanggil fungsi di `frontend/lib/api.js`
(`getServices`, `getPortfolio`, `getPage`, `getSettings`, dst.) → `apiFetch` melakukan
`fetch` ke REST API dengan cache `next: { revalidate: 60 }` → Laravel mengembalikan
`JsonResource` berbentuk `{ data: ... }` → frontend membuka bungkus `data` agar komponen
menerima objek/array langsung. Jika API tidak tersedia, fungsi publik memiliki fallback
(nilai `[]`/`null`/`{}`) agar halaman tetap tampil.

### 2. Pengiriman formulir kontak/pelaporan
`ContactForm` (Client Component) memvalidasi input di klien → `sendContactMessage` →
`POST /api/contact` → `ContactRequest` memvalidasi ulang (termasuk honeypot `website`) →
`ContactController@store` menyimpan ke tabel `contacts` dengan `is_read = false` →
response `201` → form menampilkan status sukses dan mereset isian.

### 3. Login & proteksi admin
1. `/admin/login` mengirim kredensial ke `POST /api/admin/login`.
2. `AuthController@login` memverifikasi via `Hash::check` lalu membuat token Sanctum.
3. Frontend menyimpan token di `localStorage` (`admin_token`) dan cookie `admin_token`
   (`lib/admin.js`), lalu diarahkan ke `/admin/dashboard`.
4. `middleware.js` memeriksa cookie untuk route `/admin/*`: tanpa cookie → redirect ke
   `/admin/login`; sudah login dan membuka `/admin/login` → redirect ke dashboard.
5. Layout dashboard menjaga ulang di sisi klien: bila `localStorage` kosong, sesi
   (termasuk cookie) dibersihkan agar tidak terjadi redirect loop.
6. Setiap request admin mengirim `Authorization: Bearer <token>`; backend melindungi route
   dengan middleware `auth:sanctum` (tanpa token → `401`).
7. Logout memanggil `POST /api/admin/logout` (mencabut token di server) lalu membersihkan
   sesi lokal dan kembali ke halaman login.

### 4. CRUD admin & upload file
Halaman admin (`pages`, `services`, `portfolios`) memakai komponen generik
`DataTable`, `Modal`, `SearchInput`, `Toast`, dan `ConfirmDialog`. Form mengirim
`FormData` melalui `saveAdminPage/service/portfolio` di `lib/api.js`; saat update
multipart ditambahkan `_method=PUT`. Backend menyimpan file ke `storage/app/public`
dan mengembalikan URL melalui Resource. Hapus data memakai dialog konfirmasi.

### 5. Inbox pesan kontak
`/admin/messages` memanggil `GET /api/admin/contact-messages` dengan parameter
`page`, `per_page`, dan `unread`. Membuka detail pesan memanggil
`PATCH .../{id}/read`; menghapus pesan memakai dialog konfirmasi lalu
`DELETE .../{id}`. Badge jumlah pesan belum dibaca diambil di layout dashboard.

### 6. Pengaturan situs
`/admin/settings` membaca `GET /api/settings` dan menyimpan lewat
`PUT /api/admin/settings`. Nilai dipakai di halaman publik (Footer, Contact, metadata)
dengan fallback default bila key belum diisi.

## Peta Dokumentasi Kode

| File / Bagian | Tanggung jawab |
|---|---|
| `backend/routes/api.php` | Definisi seluruh endpoint publik & admin |
| `backend/app/Http/Controllers/Api/AuthController.php` | Login, profil admin, logout token Sanctum |
| `backend/app/Http/Controllers/Api/PageController.php` | CRUD halaman statis + upload gambar |
| `backend/app/Http/Controllers/Api/ServiceController.php` | CRUD layanan + deskripsi & ikon |
| `backend/app/Http/Controllers/Api/PortfolioController.php` | CRUD portofolio + galeri gambar |
| `backend/app/Http/Controllers/Api/ContactController.php` | Simpan pesan publik, inbox admin, read/delete |
| `backend/app/Http/Controllers/Api/SettingController.php` | Baca & upsert pengaturan situs |
| `backend/app/Http/Requests/*` | Aturan validasi dan pesan error |
| `backend/app/Http/Resources/*` | Kontrak bentuk JSON response |
| `backend/app/Models/Concerns/HasSlug.php` | Pembuat slug unik otomatis |
| `frontend/lib/api.js` | Semua pemanggilan REST API (publik & admin) |
| `frontend/lib/admin.js` | Sesi admin (localStorage + cookie), hook daftar admin, helper error/tanggal |
| `frontend/middleware.js` | Guard route `/admin/*` di edge |
| `frontend/components/ContactForm.jsx` | Form kontak dengan validasi, error summary, status & aksesibilitas |
| `frontend/components/admin/*` | Komponen UI admin reusable (tabel, modal, form, toast, konfirmasi) |
| `frontend/app/(public)/**` | Halaman publik (Home, About, Services, Portfolio, Contact) |
| `frontend/app/admin/**` | Halaman login & panel admin |

Setiap controller, model, dan helper utama dilengkapi komentar PHPDoc/JSDoc yang
menjelaskan tujuan, parameter penting, dan alur kerjanya.

## Cara Menambah Fitur Baru (pola yang dipakai)

1. Buat migrasi + model (gunakan trait `HasSlug` bila butuh slug unik).
2. Buat FormRequest untuk validasi dan Resource untuk bentuk JSON.
3. Buat controller CRUD; daftarkan route publik dan route admin di `routes/api.php`.
4. Tambahkan fungsi pemanggil di `frontend/lib/api.js`.
5. Buat halaman admin (daftar + modal form) memakai komponen `components/admin`.
6. Tambahkan feature test PHPUnit untuk CRUD, validasi, dan proteksi tamu.
7. Perbarui `docs/DATABASE.md`, `docs/API.md`, dan `docs/TESTING.md`.
