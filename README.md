# EduBucket Cloud Storage — Simulasi Cloud Bucket Storage Institusi Pendidikan

Aplikasi web fullstack untuk simulasi **Cloud Bucket Storage Institusi Pendidikan** (Tugas UAS Mata Kuliah Cloud Computing - Sistem Informasi S-1) dengan pemisahan hak akses multi-peran (**Admin** dan **Pengguna**).

---

## 1. Diagram Alur Arsitektur Sistem

```
+-------------------------------------------------------------------------+
|                       CLIENT BROWSER (FRONTEND)                         |
|  React + Vite + Tailwind CSS (#0F766E Emerald Theme)                    |
|                                                                         |
|  [1] Instansi ADMIN                  [2] Instansi PENGGUNA              |
|      - admin@kampus.ac.id                - user@kampus.ac.id            |
|      - Full Access (R/W/D)               - Read-Only & Download         |
|      - Buat/Hapus Bucket & Folder        - Navigasi & Cari Dokumen      |
|      - Unggah (Drag & Drop) & Hapus      - Pratinjau & Unduh Dokumen    |
+------------------------------------+------------------------------------+
                                     |
                                     | HTTPS / REST API + Bearer Token
                                     v
+-------------------------------------------------------------------------+
|                  WEB SERVER & REST API (NODE.JS + EXPRESS)              |
|  Entry: server.ts (Port 3000) -> backend/app.ts                         |
|                                                                         |
|  +---------------------------+     +---------------------------------+  |
|  |   AUTH & ROLE MIDDLEWARE  | --> |      MULTER UPLOAD FILTER       |  |
|  | (backend/middleware/auth) |     |  (backend/middleware/upload)    |  |
|  | - Verifikasi Token HMAC   |     |  - Ekstensi: .pdf,.docx,        |  |
|  | - Cek Role: Admin / User  |     |              .xlsx,.jpg,.jpeg   |  |
|  | - Blokir Mutasi Non-Admin |     |  - Maks. ukuran: 25 MB / file   |  |
|  +---------------------------+     +---------------------------------+  |
+------------------------------------+------------------------------------+
                                     |
                 +-------------------+-------------------+
                 |                                       |
                 v                                       v
+---------------------------------+   +-----------------------------------+
|      METADATA STORE (JSON)      |   |    PHYSICAL STORAGE (DISK)        |
|  database.json                  |   |  uploads/                         |
|  - users (hash scrypt + salt)   |   |  ├── bucket-akademik/             |
|  - buckets (5 bucket default)   |   |  │   ├── Data_Mahasiswa/          |
|  - folders (struktur hierarki)  |   |  │   └── ...                      |
|  - files (ukuran, tipe, path)   |   |  └── bucket-dosen/ ...            |
+---------------------------------+   +-----------------------------------+
```

---

## 2. Struktur Folder Proyek

```
.
├── api/
│   └── index.ts                  # Entry point serverless Vercel
├── backend/
│   ├── app.ts                    # Konfigurasi Express API, CORS, dan routing
│   ├── types.ts                  # Definisi tipe TypeScript backend
│   ├── middleware/
│   │   ├── auth.ts               # Autentikasi Bearer HMAC & otorisasi requireAdmin
│   │   └── upload.ts             # Konfigurasi Multer & validasi ekstensi/MIME
│   ├── routes/
│   │   ├── auth.ts               # Login, cek sesi (/me), dan logout
│   │   ├── buckets.ts            # Daftar, buat, dan hapus bucket
│   │   ├── folders.ts            # Buat dan hapus folder secara rekursif
│   │   └── files.ts              # Listing direktori, pencarian, unggah, pratinjau, unduh, hapus
│   └── storage/
│       └── db.ts                 # Manajer database.json & inisialisasi 5 bucket + folder wajib
├── config/
│   └── nginx.conf                # Konfigurasi Nginx reverse proxy untuk VPS/Compute Engine
├── src/                          # Kode Frontend (React + TypeScript + Tailwind CSS)
│   ├── api/client.ts             # HTTP client dengan header Authorization Bearer
│   ├── components/
│   │   ├── FileIcon.tsx          # Ikon dokumen per ekstensi (.pdf, .docx, .xlsx, .jpg)
│   │   ├── LoginScreen.tsx       # Halaman masuk multi-peran + kredensial demo
│   │   ├── Modals.tsx            # Dialog Buat Bucket, Folder, Konfirmasi Hapus, Pratinjau
│   │   ├── Sidebar.tsx           # Sidebar daftar bucket & indikator kapasitas terpakai
│   │   ├── TopBar.tsx            # Header bar dengan badge peran & tombol keluar
│   │   └── WorkspacePanel.tsx    # Breadcrumb, pencarian, drag-and-drop, tabel file
│   ├── App.tsx                   # State utama aplikasi
│   ├── index.css                 # Konfigurasi Tailwind CSS & tipografi
│   ├── main.tsx                  # Entry point React DOM
│   └── types.ts                  # Tipe data frontend
├── uploads/                      # Direktori fisik berkas unggahan per bucket & folder
├── database.json                 # Metadata JSON (dibuat otomatis saat server berjalan)
├── server.ts                     # Server utama Express + Vite dev middleware / dist static
├── vercel.json                   # Konfigurasi deploy Vercel
├── .env.example                  # Template variabel lingkungan
├── package.json                  # Dependensi dan skrip npm (dev, build, start)
└── README.md                     # Dokumentasi arsitektur, pengujian, dan deploy
```

---

## 3. Cara Menjalankan Secara Lokal

1. **Instalasi dependensi:**
   ```bash
   npm install
   ```
2. **Jalankan mode pengembangan (development):**
   ```bash
   npm run dev
   ```
   Akses melalui browser di `http://localhost:3000`.
3. **Jalankan mode produksi (production build):**
   ```bash
   npm run build
   npm start
   ```

Saat pertama kali dijalankan, sistem otomatis membuat `database.json` dan direktori `uploads/` berisi **5 bucket wajib**:
- `bucket-akademik` (`Data_Mahasiswa`, `Data_Nilai`, `Kartu_Rencana_Studi`, `Transkrip_Nilai`)
- `bucket-dosen` (`Data_Dosen`, `RPS`, `Materi_Pengajaran`)
- `bucket-materi` (`Modul_Kuliah`, `Slide_Presentasi`, `Tugas_Praktikum`)
- `bucket-administrasi` (`Surat_Keputusan`, `Jadwal_Kuliah`, `Kalender_Akademik`)
- `bucket-arsip` (`Arsip_Skripsi`, `Arsip_Yudisium`, `Laporan_Tahunan`)

---

## 4. Langkah Pengujian (Admin & Pengguna)

### A. Pengujian Peran Admin (`admin@kampus.ac.id` / `admin123`)
1. Masuk menggunakan kredensial **Admin** di halaman login.
2. Pastikan header kanan menampilkan `Role: Admin` dan sidebar kiri menampilkan 5 bucket default beserta total terpakai di bagian bawah.
3. **Buat Bucket (15%)**: Klik **Buat bucket**, masukkan nama `bucket-penelitian`, lalu simpan dan pastikan muncul di sidebar.
4. **Struktur Folder (20%)**: Pilih salah satu bucket, klik **Folder baru**, buat folder (misal `Semester_Ganjil`), lalu klik folder untuk memastikan breadcrumb berubah.
5. **Unggah File (15%)**: Gunakan tombol **Unggah file** atau area **Drag and Drop** untuk mengunggah file `.pdf`, `.docx`, `.xlsx`, atau `.jpg` ke tiap bucket (minimal 3 file per bucket). Uji juga mengunggah file `.txt` atau `.exe` untuk memverifikasi pesan error penolakan format.
6. **Pencarian Dokumen (20%)**: Ketik nama file di kolom **Cari nama...**, uji cakupan **Lokasi ini** dan **Semua bucket**, lalu klik lokasi path hasil pencarian untuk melompat ke folder file tersebut.
7. **Pratinjau, Unduh & Hapus**: Uji pratinjau file PDF/JPG, unduh file, dan hapus file/bucket percobaan.

### B. Pengujian Peran Pengguna (`user@kampus.ac.id` / `user123`)
1. Klik **Keluar / Ganti Akun** dan masuk menggunakan kredensial **Pengguna**.
2. Pastikan header kanan menampilkan `Role: Pengguna`.
3. Verifikasi bahwa tombol **Buat bucket**, **Hapus bucket**, **Folder baru**, **Unggah file**, area **Drag and Drop**, dan tombol **Hapus** tidak ditampilkan.
4. Uji navigasi antar-bucket dan subfolder, gunakan fitur **Cari nama...**, buka **Pratinjau**, dan klik **Unduh** untuk mengunduh dokumen akademik.

---

## 5. Panduan Deploy ke Cloud Server

### Opsi 1: VPS / Google Compute Engine / Alibaba ECS (Direkomendasikan untuk Storage Persisten)
1. Clone atau unggah proyek ke server (misal `/var/www/edubucket`).
2. Jalankan instalasi & build:
   ```bash
   npm install
   npm run build
   ```
3. Jalankan aplikasi secara persisten menggunakan PM2:
   ```bash
   npm install -g pm2
   NODE_ENV=production pm2 start "npm start" --name edubucket
   pm2 save
   ```
4. Salin berkas `config/nginx.conf` ke `/etc/nginx/sites-available/edubucket`, aktifkan symlink ke `sites-enabled`, lalu muat ulang Nginx (`sudo systemctl reload nginx`).

### Opsi 2: Render / Railway / Cloudways Node.js
1. Hubungkan repositori proyek ke layanan PaaS.
2. Atur **Build Command**: `npm install && npm run build`.
3. Atur **Start Command**: `NODE_ENV=production npm start`.
4. Tambahkan variabel lingkungan `NODE_ENV=production` dan `PORT=3000`.

### Opsi 3: Vercel
1. Pastikan CLI Vercel terpasang (`npm i -g vercel`) atau hubungkan repo di dashboard Vercel.
2. `vercel.json` telah dikonfigurasi untuk membangun frontend (`dist/`) dan mengarahkan `/api/*` ke `api/index.ts`.
3. Catatan: Pada platform *serverless* seperti Vercel, sistem berkas `/tmp` bersifat sementara (*ephemeral*). Untuk penyimpanan permanen jangka panjang, gunakan VPS/Compute Engine atau hubungkan ke layanan object storage eksternal.
