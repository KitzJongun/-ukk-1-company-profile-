# Kaidah UI/UX yang Diterapkan

Dokumen ini menjelaskan bagaimana prinsip UI/UX diterapkan pada website company profile
Nusantara Digital, baik halaman publik maupun panel admin. Acuan visual ada di
[`DESIGN.md`](../DESIGN.md), deskripsi tampilan ada di [`UI_USER.md`](../UI_USER.md),
dan mockup awal ada di [Figma](https://www.figma.com/site/MBaCWPtJR6EsUKdQSC8Xqp/Untitled?node-id=0-6&t=3EpDayXJWuVeIcHr-1).

## 1. Arah desain & hierarki visual

- **Konsep**: "laporan tahunan perusahaan" — bersih, tenang, kredibel, tanpa dekorasi berlebihan.
- **Satu aksen warna**: biru navy (`#1e3a8a`) hanya untuk aksi utama, tautan, dan status aktif;
  netral slate untuk latar, border, dan teks. Warna status dibatasi: hijau = berhasil,
  merah = error/hapus, kuning = peringatan.
- **Tipografi**: satu keluarga font, `Source Sans 3`, dimuat melalui `next/font/google`
  (`frontend/app/layout.jsx`) sehingga tidak bergantung pada font sistem dan tidak
  menimbulkan layout shift. Hierarki dibentuk lewat ukuran dan ketebalan:
  display → headline → title → body → label.
- **Spacing & layout**: container `max-w-6xl` dengan padding responsif (`container-page`),
  ritme 4/8/16/24/32/48px, grid 1 kolom di mobile → 2 kolom di tablet → 3 kolom di desktop.
- **Konsistensi komponen**: tombol primer/outline didefinisikan sekali di
  `frontend/app/globals.css` (`.btn-primary`, `.btn-outline`, `.section-title`), kartu memakai
  pola border + radius + shadow yang sama, dan form admin memakai helper `components/admin/form.jsx`.

## 2. Umpan balik & status sistem (visibility of system status)

| Kebutuhan | Implementasi |
|---|---|
| Memuat data | Skeleton shimmer di `DataTable`, teks "Memuat pengaturan...", spinner pada tombol kirim |
| Berhasil | Alert hijau pada form kontak, `Toast` pada aksi admin, badge jumlah pesan belum dibaca |
| Gagal | Alert merah dengan `role="alert"`, pesan validasi per kolom, pesan error API yang sudah diterjemahkan |
| Kosong | Empty state yang menjelaskan kondisi ("Belum ada pesan masuk.") |
| Sedang diproses | Tombol `disabled` + label berubah ("Mengirim pesan...", "Menyimpan...", "Menghapus...") |
| Navigasi aktif | Warna brand pada menu publik dan menu sidebar admin |

## 3. Form pelaporan/kontak yang komunikatif

Form kontak di `/contact` (`frontend/components/ContactForm.jsx`) dirancang agar pengunjung
selalu tahu apa yang harus diisi dan apa yang terjadi setelah menekan tombol kirim:

1. **Pengelompokan logis**: bagian "Data diri" (Nama, Email, Telepon) dan "Kebutuhan Anda"
   (Subjek, Pesan).
2. **Penanda wajib/opsional**: tanda `*` berwarna merah untuk kolom wajib, dilengkapi teks
   tersembunyi `(wajib diisi)` untuk pembaca layar; kolom opsional diberi label `(opsional)`.
3. **Teks bantuan & contoh placeholder** di setiap kolom, misalnya format email
   `nama@perusahaan.com` dan contoh subjek "Konsultasi pembuatan website company profile".
4. **Validasi dua lapis**:
   - Klien: validasi saat kolom kehilangan fokus dan saat submit; fokus otomatis pindah ke
     kolom bermasalah pertama.
   - Server: `ContactRequest` mengembalikan pesan berbahasa Indonesia yang ramah
     (bukan pesan teknis Laravel), plus aturan panjang pesan maksimal 5.000 karakter.
5. **Ringkasan error**: kotak error di atas form menyebut jumlah kolom bermasalah dan
   daftar nama kolomnya, di samping pesan inline di bawah masing-masing kolom.
6. **Penghitung karakter** pada pesan (`0 / 5.000 karakter`) yang berubah warna saat mendekati batas.
7. **Status pengiriman**: tombol menampilkan spinner dan teks "Mengirim pesan...", lalu
   pesan sukses menjelaskan bahwa pesan masuk ke inbox dan kapan biasanya dibalas.
8. **Kepercayaan**: catatan privasi "Data yang Anda kirim hanya digunakan untuk membalas
   pesan ini." dan panel samping berisi langkah "Setelah Anda mengirim pesan".
9. **Aksesibilitas**: setiap input punya `<label htmlFor>`, `aria-invalid`,
   `aria-describedby` yang terhubung ke teks bantuan/error, dan status memakai
   `role="alert"`/`role="status"` + `aria-live`.
10. **Anti-bot tanpa mengganggu pengguna**: honeypot `website` tersembunyi, tidak bisa di-tab,
    dan ditolak di backend.

## 4. Pencegahan & pemulihan error

- Konfirmasi sebelum hapus data (`ConfirmDialog`) di seluruh halaman admin.
- Modal dapat ditutup dengan tombol Escape atau klik backdrop; fokus tombol jelas.
- Validasi input dilakukan di frontend dan backend; backend memakai FormRequest.
- Aksi berbahaya (hapus) memakai warna merah dan teks eksplisit, bukan hanya ikon.
- Setelah sesi kedaluwarsa (401), pengguna diarahkan kembali ke halaman login dengan sesi lokal dibersihkan.

## 5. Aksesibilitas (WCAG dasar)

- Struktur heading berurutan (`h1` → `h2` → `h3`) dan landmark `<main>`, `<header>`, `<footer>`, `<nav>`.
- Fokus keyboard terlihat melalui `:focus-visible` dan `focus-visible:ring` global.
- Kontras warna mengikuti pasangan slate-900/slate-700 di atas putih dan putih di atas navy.
- Semua gambar konten memiliki `alt`; ikon dekoratif ditandai `aria-hidden`.
- Tombol mobile memiliki area sentuh minimal ±44px dan menu drawer menutup saat rute berpindah.
- `aria-current`/`aria-expanded` dipakai pada navigasi dan tombol menu.

## 6. Responsivitas

- Halaman publik diuji pada lebar 390px: navigasi berubah menjadi drawer hamburger, grid
  kartu menjadi satu kolom, dan tidak ada overflow horizontal.
- Tabel admin di layar kecil menyembunyikan kolom sekunder (tanggal/status/gambar) dan
  membungkus tombol aksi ke baris baru sehingga tombol Lihat/Edit/Hapus tetap dapat dijangkau
  tanpa scroll horizontal.
- Form kontak: dua kolom di desktop (`sm:grid-cols-2` untuk Email/Telepon), satu kolom di mobile,
  tombol kirim melebar penuh di mobile.
- Gambar kartu memakai `next/image` dengan `sizes` dan rasio tetap agar tidak menggeser layout.

## 7. Ringkasan heuristik Nielsen pada aplikasi

| Heuristik | Contoh penerapan |
|---|---|
| Visibility of system status | Toast, skeleton, spinner tombol, badge unread |
| Match between system & real world | Seluruh label dan pesan dalam bahasa Indonesia; istilah "Pesan Kontak", "Portofolio" |
| User control & freedom | Tombol batal pada modal, tutup dengan Escape, tombol "Kembali ke portofolio/layanan" |
| Consistency & standards | Token warna Tailwind, komponen tombol/kartu/modal/tabel yang sama di semua halaman |
| Error prevention | Validasi dua lapis, konfirmasi hapus, honeypot tersembunyi |
| Recognition rather than recall | Menu aktif disorot, ikon disertai teks, placeholder memberi contoh |
| Flexibility & efficiency | Pencarian di setiap tabel admin, filter belum dibaca, paginasi inbox |
| Aesthetic & minimalist design | Palet terbatas, banyak ruang kosong, tanpa dekorasi berlebihan |
| Help users recognize & recover from errors | Pesan error spesifik per kolom, fokus ke kolom salah, ringkasan error |
| Help & documentation | Teks bantuan form, bagian "Setelah Anda mengirim pesan", dokumentasi di folder `docs/` |

## 8. Bukti pengujian UI

- Pemeriksaan browser headless pada viewport 390px untuk 8 halaman publik dan 5 halaman admin:
  lebar dokumen sama dengan lebar viewport (tanpa overflow horizontal), font `Source Sans 3` aktif,
  tombol hamburger muncul di halaman publik.
- `npm run build` berhasil untuk seluruh rute (publik, admin, sitemap, robots).
- Hasil pengujian lengkap dicatat di [`TESTING.md`](TESTING.md).
