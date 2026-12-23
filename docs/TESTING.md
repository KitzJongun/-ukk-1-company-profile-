# Pengujian & Hasilnya

Dokumen ini mencatat cara menjalankan pengujian dan bukti hasil pengujian
aplikasi company profile **Nusantara Digital** (Requirement 8 — running & testing hasil program).

## 1. Pengujian Otomatis Backend (PHPUnit)

```bash
cd backend
./vendor/bin/phpunit
```

Untuk melihat nama tiap skenario:

```bash
./vendor/bin/phpunit --testdox
```

**Hasil terakhir:** `34 tests, 143 assertions` - **semua lulus** (PHP 8.5.12, PHPUnit 12.5.43).
Test memakai `RefreshDatabase` pada database test sehingga tidak mengubah data MySQL pengembangan.

| File Test | Cakupan | Jumlah Test |
|---|---|---|
| `tests/Feature/AuthTest.php` | Login benar/salah, toleransi huruf besar & spasi, pesan rate limit 429, validasi login, proteksi route admin tanpa token | 6 |
| `tests/Feature/ContactTest.php` | Kirim pesan, pesan validasi komunikatif, field opsional, batas panjang pesan, honeypot anti-bot, inbox terpaginasi, tandai dibaca, hapus | 7 |
| `tests/Feature/PageCrudTest.php` | Tambah (slug otomatis), ubah, hapus, validasi wajib | 4 |
| `tests/Feature/ServiceCrudTest.php` | Tambah layanan dengan detail, detail opsional & bisa dikosongkan saat update, layanan publik menyertakan detail | 3 |
| `tests/Feature/PortfolioCrudTest.php` | Lihat daftar/detail publik & admin, tambah dengan galeri gambar, ubah + hapus gambar, hapus portofolio + file, simpan/ubah `project_url`, tolak link tidak aman, validasi, tamu ditolak (401) | 8 |
| `tests/Feature/SettingTest.php` | Ambil pengaturan publik, perbarui informasi kontak admin, tamu ditolak, validasi array | 4 |
| `tests/Feature/ExampleTest.php` | Route web dasar merespons sukses | 1 |
| `tests/Unit/ExampleTest.php` | Contoh unit test | 1 |
| **Total** | | **34** |

Contoh perintah menjalankan satu file:

```bash
./vendor/bin/phpunit tests/Feature/PortfolioCrudTest.php --testdox
```

## 2. Build & Pemeriksaan Frontend

```bash
cd frontend
npm run build
```

**Hasil:** build produksi Next.js berhasil tanpa error untuk seluruh rute publik
(`/`, `/about`, `/services`, `/services/[slug]`, `/portfolio`, `/portfolio/[slug]`,
`/contact`, `/p/[slug]`, `sitemap.xml`, `robots.txt`) dan rute admin
(`/admin/login`, `/admin/dashboard`, `/admin/pages`, `/admin/services`,
`/admin/portfolios`, `/admin/messages`, `/admin/settings`).

> Catatan: Next.js 16 menampilkan peringatan bahwa konvensi `middleware` deprecated
> dan diganti `proxy`, serta peringatan tipe modul `postcss.config.js`. Keduanya
> peringatan, bukan error, dan tidak menghentikan build.

## 3. Smoke Test End-to-End

Skrip `scripts/smoke-test.ps1` menguji aplikasi yang sedang berjalan
(backend `http://127.0.0.1:8000` dan frontend `http://localhost:3000`):

```powershell
# Pastikan backend & frontend sudah dijalankan terlebih dahulu
powershell -ExecutionPolicy Bypass -File scripts/smoke-test.ps1
```

Yang diperiksa:

1. **API publik**: `GET /api/settings`, `/api/services`, `/api/services/{slug}`,
   `/api/portfolios`, `/api/pages/about`.
2. **Halaman publik**: `/`, `/about`, `/services`, `/portfolio`, `/contact`
   (status 200 dan teks khas halaman muncul).
3. **Guard admin**: `/admin/dashboard` tanpa token diarahkan (302/307) ke `/admin/login`.
4. **Login & endpoint admin**: login memperoleh token, `GET /api/admin/me`,
   daftar pages/services/portfolios/contacts, filter `unread=1`, logout.
5. **Round-trip form kontak**: kirim pesan lewat `POST /api/contact` → cari di inbox
   admin → tandai dibaca → hapus (data uji dibersihkan kembali).

**Hasil terakhir:** **20 lulus, 0 gagal**.

## 4. Pengujian Manual / Browser

Pemeriksaan dilakukan dengan Chrome headless (CDP) pada aplikasi yang berjalan.

### a. Form pelaporan/kontak (`/contact`)

| Skenario | Hasil |
|---|---|
| Tampilan desktop 1280px | Tepat dua kolom (panel info gelap + form); tanpa overflow horizontal |
| Tampilan mobile 390px | Satu kolom; lebar dokumen = 390px (tanpa overflow); 5 field form tampil |
| Font | `Source Sans 3` termuat via `next/font/google` |
| Submit kosong | Muncul ringkasan error (`role="alert"`) menyebut 3 kolom bermasalah (Nama, Email, Pesan), error inline di tiap kolom, `aria-invalid="true"`, fokus otomatis pindah ke field `name` |
| Submit valid | Muncul status sukses (`role="status"`) "Terima kasih! Pesan Anda sudah kami terima…", form dikosongkan, 0 error tersisa, data masuk inbox admin lalu dibersihkan |

### b. Halaman publik & admin (sebelumnya, viewport 390px)

- 8 halaman publik diuji: tidak ada overflow horizontal, tombol menu (hamburger) tampil.
- 5 halaman admin diuji: tabel responsif tanpa scroll horizontal; kolom sekunder
  disembunyikan dan tombol aksi membungkus rapi.

### c. Alur manual admin

- Login dengan `admin@example.com` / `password` → masuk dashboard; email dengan huruf besar
  atau spasi di awal/akhir tetap berhasil, tombol "Tampilkan" password berfungsi, dan percobaan
  berlebih menampilkan pesan batas percobaan berbahasa Indonesia.
- CRUD Pages, Services (termasuk deskripsi layanan dan ikon), Portfolios (termasuk galeri gambar
  dan field link demo/proyek `project_url`).
- Inbox Pesan Kontak: pesan baru dari form kontak tampil, dapat ditandai dibaca dan dihapus.
- Pengaturan situs: perubahan nilai tersimpan dan tampil di halaman publik.
- Logout menghapus sesi dan mengembalikan ke halaman login.

### d. Portofolio PGIM & tombol View

| Skenario | Hasil |
|---|---|
| Situs statis `portfolio-pgim` | Tersaji dari `frontend/public/portfolio-pgim/` di `/portfolio-pgim/index.html` (desktop 1440px & mobile 390px tanpa overflow, 0 error console); redirect `/portfolio-pgim` → `/portfolio-pgim/index.html` |
| Halaman `/portfolio` | Kartu "Portofolio PGIM" tampil dengan gambar sampul dan penanda "Tersedia demo"; tautan ke `/portfolio/portofolio-pgim` |
| Detail `/portfolio/portofolio-pgim` | Tombol **Lihat proyek (View) ↗** tampil di desktop 1280px & mobile 390px (target 48px), membuka `/portfolio-pgim/index.html` di tab baru |
| Klik tombol View | Berpindah ke situs Portofolio PGIM (judul "Rifa Bangkit Permana · Full Stack Developer") tanpa error runtime |
| Gambar sampul | `/storage/portfolios/...` berstatus 200 (symlink `public/storage` aktif) |

## 5. Pemeriksaan Database

```bash
cd backend
php artisan migrate:status
```

Seluruh migrasi berstatus **Ran**, termasuk migrasi
`2026_12_23_000000_add_description_to_services_table` dan
`2026_12_23_000001_add_project_url_to_portfolios_table`. Skema selengkapnya di
[`DATABASE.md`](DATABASE.md).

## 6. Ringkasan Kesesuaian Kebutuhan

| Kebutuhan | Bukti |
|---|---|
| Form pelaporan komunikatif | `ContactForm.jsx` + `ContactRequest.php`; test `ContactTest`; pengujian browser bagian 4a |
| Kaidah UI/UX | [`UI_UX.md`](UI_UX.md), `DESIGN.md`, `UI_USER.md`, hasil responsif bagian 4 |
| Database tambah/edit/hapus/lihat data | [`DATABASE.md`](DATABASE.md); test CRUD Page/Service/Portfolio; smoke test admin |
| Running & testing | PHPUnit 34 lulus, `npm run build` sukses, smoke test 20 lulus, pengujian browser |
| Dokumentasi kode | [`ARCHITECTURE.md`](ARCHITECTURE.md), [`API.md`](API.md), [`DATABASE.md`](DATABASE.md), [`UI_UX.md`](UI_UX.md), PHPDoc/JSDoc pada kode |
