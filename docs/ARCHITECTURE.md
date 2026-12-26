# ARCHITECTURE.md — Peta Arsitektur & Panduan Keamanan SIM SARPRAS

Dokumen ini menjelaskan **susunan sistem secara sederhana** agar aplikasi mudah dirawat oleh pemilik (guru) bersama AI di masa depan, sekaligus mencatat standar keamanan yang wajib dijaga.

---

## 1. Peta File di Folder Proyek

| File | Peran Utama | Wajib Diunggah ke Hosting? |
|---|---|---|
| `index.html` | Aplikasi utama (Login, Denah 2D, HP Petugas, Absensi GPS, Gudang, Toilet, Buku Kerusakan, Bantu Acara, Rekap KPI, Cetak PDF Resmi) | **Ya** |
| `denah3d.html` | Peta kampus 3D interaktif (Three.js) — terhubung dua arah ke `index.html` lewat `iframe` + `postMessage` | **Ya** *(wajib satu folder dengan `index.html`)* |
| `sim_sarpras_backend_v10_2.js` | Kode server **Google Apps Script** (`Code.gs`) — mengatur login, GPS, upload foto Drive, simpan Sheets, dan backup harian | **Salin ke Apps Script** |
| `AGENTS.md` | Buku aturan wajib untuk AI (WIB, keamanan, soft delete, bahasa sederhana) | Tidak (lokal) |
| `PANDUAN_GURU.md` | Panduan praktis harian untuk pemilik sekolah | Tidak (lokal) |
| `docs/DATA_SCHEMA.md` | Kamus nama kolom & struktur data JSON | Tidak (lokal) |
| `docs/API_CONTRACT.md` | Daftar perintah komunikasi Website ↔ Google Sheets | Tidak (lokal) |
| `docs/ARCHITECTURE.md` | Dokumen ini (peta arsitektur & keamanan) | Tidak (lokal) |
| `index_backup_2026-12-25.html` | Cadangan versi lama sebelum perbaikan | Tidak *(jangan diedit)* |
| `FRONTEND_PATCH_P1.md` | Catatan riwayat tambalan Prioritas 1 (sudah diterapkan ke `index.html`) | Tidak *(arsip)* |

---

## 2. Alur Kerja Sistem

```mermaid
flowchart LR
  HP["HP Petugas / Laptop Waka"] --> IDX["index.html (UI Utama & Denah 2D)"]
  IDX <-->|"postMessage (cek ev.source)"| D3["denah3d.html (Peta 3D & Jalur Kabel)"]
  IDX -->|"HTTPS + API_TOKEN"| GAS["Code.gs (Apps Script v10.2)"]
  GAS --> GS["Google Sheets (APP_STATE_KV + DAILY_BACKUPS)"]
  GAS --> GD["Google Drive (SIM_SARPRAS_SMAN3_MEDIA)"]
```

- **Satu Sumber Kebenaran (Single Source of Truth):**
  - Koordinat & radius GPS sekolah: `schoolLocation` dari server (`DEFAULT_SCHOOL_LOCATION`: 500 m, dapat diubah Waka di menu **Jam & GPS**).
  - Kop surat, telepon, logo, NIP, & TTD: `docSettings` dari server (dapat diubah Waka di menu **Dokumen Resmi**).
  - Jalur pipa/kabel 3D: `utilityMap` (`listrik`, `air`, `internet`, `cctv_kabel`, `sound`).
  - Tata letak ruang/objek 3D: `layout3D` (termasuk `ZONA_POS_3D` untuk area baru dari 2D).
- **Zona Waktu:** Seluruh tanggal & jam lokal memakai **WIB (`Asia/Jakarta`)**.
- **Hapus Data Aman (Soft Delete):** Data yang dihapus ditandai `_deleted: true` agar tidak muncul kembali saat sinkronisasi antar HP/laptop.

---

## 3. Kalau Mau Mengubah Fitur, Buka File Mana?

| Kebutuhan Perubahan | File yang Dibuka |
|---|---|
| Ubah tampilan, modal, presensi GPS, checklist ruang, bantu acara, rekap, atau cetak PDF | `index.html` |
| Ubah model 3D, objek baru (sumur, pohon, teks), jalur pipa/kabel, atau pencocokan nama ruang 3D | `denah3d.html` (`ALIAS_NAMA_SARPRAS`) |
| Tambah koleksi data baru atau validasi server / upload foto ke Google Drive | `sim_sarpras_backend_v10_2.js` (`MERGE_ARRAY_KEYS` / `MASTER_KEYS`) |
| Perbarui nama field agar AI tidak salah tebak | `docs/DATA_SCHEMA.md` & `docs/API_CONTRACT.md` |

---

## 4. Ringkasan Audit Keamanan & Perbaikan Terbaru (26 Des 2026)

### Celah & Bug yang Sudah Ditemukan dan Diperbaiki
1. **Duplicate Lightbox & Fungsi Kembar (`index.html`)** — Ditemukan dua elemen `id="photo-lightbox-modal"` dan dua fungsi `openPhotoLightbox()`/`closePhotoLightbox()`. Akibatnya versi lama menimpa versi baru dan menghalangi retry otomatis URL foto Google Drive. **Sudah disatukan menjadi satu modal & satu fungsi dengan fallback otomatis Drive.**
2. **Role Guard pada `syncOutbox` (`sim_sarpras_backend_v10_2.js`)** — Sebelumnya perintah `DELETE_RECORD` dan `SET_KEY` pada `syncOutbox` belum memvalidasi peran (`actorRole`). **Sudah dikunci khusus `WAKA_SARANA`/`STAFF` (dan `docSettings`/`schoolLocation` khusus `WAKA_SARANA`).**
3. **Bug Login `CUSTOM_USER` & Password Kosong (`sim_sarpras_backend_v10_2.js`)** — Sebelumnya `CUSTOM_USER` bisa cocok hanya berdasarkan PIN tanpa memilih akun yang tepat, dan perbandingan string kosong berisiko lolos. **Sudah diperketat wajib cocok `targetId` dan menolak input kosong.**
4. **Validasi PIN `WAKA_SARANA` / `STAFF` (`sim_sarpras_backend_v10_2.js`)** — Mencegah nilai kosong atau kurang dari 4 karakter menimpa PIN yang tersimpan saat `syncState`.
5. **Validasi Pengirim `postMessage` (`index.html` & `denah3d.html`)** — Kedua sisi sekarang memeriksa `ev.source` agar pesan dari tab/ekstensi luar tidak bisa mengubah tata letak atau jalur utilitas.
6. **Sanitasi `innerHTML` (XSS)** — Seluruh dropdown/opsi yang masih menyisipkan teks mentah (`id`, `name`, `gender`, galeri, foto toilet, buku kerusakan) sudah dibungkus `escapeHtml()` + `resolvePhotoUrl()`.

### Catatan Kejujuran Teknis & Langkah Keamanan Mandiri untuk Pemilik
Karena aplikasi ini berjalan di atas **HTML statis + Google Apps Script** (tanpa server backend khusus), ada **3 langkah penting** yang sebaiknya dilakukan pemilik di Google Apps Script & aplikasi:
1. **Aktifkan `API_TOKEN` di Script Properties Google Apps Script**
   - Buka editor Apps Script → **Project Settings (ikon roda gigi)** → **Script Properties** → tambah `API_TOKEN` dengan nilai rahasia yang sama dengan yang diisi di menu Cloud pada aplikasi (jangan gunakan token lemah/tebakan).
2. **Segera ganti PIN bawaan (`1234`, `2345`) dan password awal petugas** lewat menu aplikasi setelah deploy, supaya akun Waka & Staff tidak memakai PIN default yang mudah ditebak.
3. **Catat keterbatasan saat ini untuk pengembangan jangka panjang:**
   - Saat ini peran (`actorRole`) dikirim oleh browser pada `syncState`/`deleteRecord`/`reviewEarlyLeave`. Untuk lingkungan sekolah internal dengan `API_TOKEN` rahasia ini cukup praktis, namun **rekomendasi peningkatan tahap berikutnya** adalah menerbitkan **session token acak dari server** saat `login` agar browser tidak bisa memalsukan peran tanpa login ulang.
   - `DEFAULT_API_TOKEN` masih ada di `index.html` agar sinkronisasi lama tidak langsung terputus. Jika nanti Anda sudah mengganti `API_TOKEN` di Script Properties dan memasukkannya lewat pengaturan Cloud, token bawaan di `index.html` boleh dikosongkan.
   - File `index.html` saat ini berukuran besar (~12.500 baris). Untuk jangka sangat panjang, bisa dipecah bertahap menjadi folder `js/` (`state.js`, `map2d.js`, `attendance.js`, `toilet.js`, `recap.js`, `print.js`) — **lakukan hanya saat tidak sedang musim ujian/laporan aktif**, dan selalu simpan salinan cadangan sebelum memecah file.
