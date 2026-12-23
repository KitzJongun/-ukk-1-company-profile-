# Dokumentasi REST API

Base URL pengembangan: `http://127.0.0.1:8000/api`

## Format Umum

- Request JSON memakai header `Content-Type: application/json` dan `Accept: application/json`.
- Upload file memakai `multipart/form-data`.
- Response sukses dibungkus `{ "data": ... }` (koleksi juga menyertakan `meta`/`links` bila dipaginasi).
- Error validasi: HTTP `422`

```json
{
  "message": "Mohon isi nama Anda agar kami tahu harus memanggil siapa. (and 2 more errors)",
  "errors": {
    "name": ["Mohon isi nama Anda agar kami tahu harus memanggil siapa."],
    "email": ["Format email belum tepat. Contoh: nama@perusahaan.com."],
    "message": ["Mohon tuliskan pesan Anda agar kami bisa membantu dengan tepat."]
  }
}
```

- Error autentikasi: HTTP `401` `{ "message": "Unauthenticated." }`.
- Error data tidak ditemukan: HTTP `404` `{ "message": "..." }`.

## Autentikasi Admin

Gunakan token dari login pada header:

```http
Authorization: Bearer <token>
Accept: application/json
```

Endpoint login dibatasi rate limit 10 request/menit per kombinasi email + IP (melebihi batas
mengembalikan HTTP `429` dengan pesan `Terlalu banyak percobaan login. Coba lagi dalam N detik.`);
endpoint kontak 10 request/menit.

Input login dinormalisasi: email di-trim dan tidak peka huruf besar/kecil, password di-trim
(spasi di awal/akhir tidak sengaja diabaikan). Password salah mengembalikan HTTP `401`
`{ "message": "Email atau password salah." }`.

### `POST /api/admin/login` (alias: `POST /api/login`)

Body:

```json
{ "email": "admin@example.com", "password": "password" }
```

Response `200`:

```json
{
  "message": "Login berhasil",
  "admin": { "id": 1, "name": "Administrator", "email": "admin@example.com" },
  "token": "1|xxxxxxxxxxxxxxxx"
}
```

### `GET /api/admin/me` (alias: `GET /api/me`)

Mengembalikan data admin yang sedang login (butuh Bearer token).

### `POST /api/admin/logout` (alias: `POST /api/logout`)

Mencabut token aktif. Response `{ "message": "Logout berhasil" }`.

## Endpoint Publik

| Method | Path | Keterangan |
|---|---|---|
| GET | `/api/settings` | Semua pengaturan situs (`site_name`, `tagline`, `address`, `email`, `phone`, `working_hours`) |
| GET | `/api/pages` | Daftar halaman statis |
| GET | `/api/pages/{slug}` | Detail halaman berdasarkan slug (atau ID numerik) |
| GET | `/api/services` | Daftar layanan (`short_description`, `description`, `icon`) |
| GET | `/api/services/{slug}` | Detail layanan berdasarkan slug |
| GET | `/api/portfolios` | Daftar portofolio terbaru beserta `images[]` dan `project_url` |
| GET | `/api/portfolios/{slug}` | Detail portofolio berdasarkan slug (termasuk `project_url`) |
| POST | `/api/contact` | Kirim pesan kontak/pelaporan |

### `POST /api/contact`

Body:

| Field | Wajib | Aturan |
|---|---|---|
| `name` | Ya | string, maks. 255 |
| `email` | Ya | format email, maks. 255 |
| `phone` | Tidak | string, maks. 50 |
| `subject` | Tidak | string, maks. 255 |
| `message` | Ya | string, maks. 5.000 karakter |
| `website` | Tidak | harus kosong (honeypot anti-bot) |

Response `201`:

```json
{
  "message": "Pesan berhasil dikirim",
  "data": {
    "id": 1,
    "name": "Budi",
    "email": "budi@example.com",
    "phone": "0812 3456 7890",
    "subject": "Konsultasi website",
    "message": "Saya ingin bertanya soal layanan.",
    "is_read": false,
    "created_at": "2026-12-23T10:00:00.000000Z"
  }
}
```

Contoh curl:

```bash
curl -X POST http://127.0.0.1:8000/api/contact \
  -H "Content-Type: application/json" -H "Accept: application/json" \
  -d '{"name":"Budi","email":"budi@example.com","message":"Halo, saya ingin konsultasi.","website":""}'
```

## Endpoint Admin (Wajib Bearer Token)

### CRUD Pages

| Method | Path | Keterangan |
|---|---|---|
| GET | `/api/admin/pages` | Daftar halaman |
| GET | `/api/admin/pages/{id}` | Detail halaman berdasarkan ID |
| POST | `/api/admin/pages` | Buat halaman |
| PUT | `/api/admin/pages/{id}` | Ubah halaman (`POST` + `_method=PUT` bila multipart) |
| DELETE | `/api/admin/pages/{id}` | Hapus halaman + gambarnya |

Field: `title` (wajib), `content` (wajib), `image` (opsional, file gambar maks. 5 MB),
`remove_image=1` saat update untuk menghapus gambar. `slug` dibuat otomatis.

### CRUD Services

| Method | Path | Keterangan |
|---|---|---|
| GET | `/api/admin/services` | Daftar layanan |
| GET | `/api/admin/services/{id}` | Detail layanan |
| POST | `/api/admin/services` | Buat layanan |
| PUT | `/api/admin/services/{id}` | Ubah layanan |
| DELETE | `/api/admin/services/{id}` | Hapus layanan + ikonnya |

Field: `title` (wajib), `short_description` (wajib, maks. 255), `description` (opsional, teks bebas),
`icon` (opsional, file gambar maks. 5 MB), `remove_icon=1` saat update.

### CRUD Portfolios

| Method | Path | Keterangan |
|---|---|---|
| GET | `/api/admin/portfolios` | Daftar portofolio + `images[]` |
| GET | `/api/admin/portfolios/{id}` | Detail portofolio + `images[]` |
| POST | `/api/admin/portfolios` | Buat portofolio + unggah `images[]` |
| PUT | `/api/admin/portfolios/{id}` | Ubah data, tambah gambar, hapus gambar terpilih |
| DELETE | `/api/admin/portfolios/{id}` | Hapus portofolio + seluruh gambar & file |

Field: `title` (wajib), `short_description` (wajib, maks. 255), `full_detail` (wajib),
`project_date` (wajib, format tanggal `YYYY-MM-DD`), `images[]` (opsional, array gambar maks. 5 MB per file),
`deleted_image_ids[]` (opsional saat update, ID gambar yang dihapus).

Field opsional `project_url` (string maks. 500) adalah tautan demo/proyek. Nilainya harus diawali
`http://`, `https://`, atau `/` (path internal, mis. `/portfolio-pgim/index.html`). Bila diisi,
frontend menampilkan tombol **Lihat proyek (View)** yang membuka tautan di tab baru pada halaman
detail `/portfolio/{slug}` dan penanda "Tersedia demo" pada kartu portofolio.

### Inbox Pesan Kontak

Alias path yang tersedia: `/api/admin/contacts` dan `/api/admin/contact-messages`.

| Method | Path | Keterangan |
|---|---|---|
| GET | `/api/admin/contacts?page=1&per_page=10&unread=1` | Daftar pesan terbaru; `per_page` dibatasi 1–100; `unread=1` memfilter belum dibaca |
| PATCH | `/api/admin/contacts/{id}/read` | Tandai pesan sudah dibaca |
| DELETE | `/api/admin/contacts/{id}` | Hapus pesan |

Response list berformat paginasi Laravel: `data`, `links`, `meta` (`total`, `current_page`, `last_page`, dst.).

### Pengaturan Situs

`PUT /api/admin/settings`

```json
{
  "settings": {
    "site_name": "Nusantara Digital",
    "tagline": "Mitra transformasi digital...",
    "address": "Jl. Merdeka No. 10, Jakarta",
    "email": "hello@nusantaradigital.id",
    "phone": "+62 812 3456 7890",
    "working_hours": "Senin–Jumat, 09.00–17.00 WIB"
  }
}
```

Setiap key akan dibuat baru atau diperbarui (upsert). Response berisi seluruh `data` pengaturan terbaru.

## Peta Route Lengkap

Sumber kebenaran route ada di `backend/routes/api.php`. Ringkasnya:

- Publik: `POST /login`, `POST /admin/login`, `GET /pages`, `GET /pages/{slug}`,
  `GET /portfolios`, `GET /portfolios/{slug}`, `GET /services`, `GET /services/{slug}`,
  `POST /contact`, `GET /settings`.
- Admin (`auth:sanctum`): `POST /logout`, `POST /admin/logout`, `GET /me`, `GET /admin/me`,
  CRUD `/admin/pages`, `/admin/services`, `/admin/portfolios`,
  inbox `/admin/contacts` + alias `/admin/contact-messages`, dan `PUT /admin/settings`.
