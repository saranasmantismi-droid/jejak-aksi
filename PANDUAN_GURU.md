# Panduan Praktis untuk Guru (Pengelola Aplikasi)

Anda **tidak perlu jadi programmer** untuk merawat aplikasi ini. Cukup ikuti kebiasaan sederhana di bawah ini.

---

## 1. Kenali Isi Folder Ini
| Nama File | Fungsi Sederhana |
|---|---|
| `index.html` | Tampilan website & aplikasi HP petugas |
| `denah3d.html` | Tampilan Denah Sekolah 3D *(wajib ditaruh satu folder dengan `index.html`)* |
| `sim_sarpras_backend_v10_2.js` | "Otak" penghubung ke Google Sheets & Google Drive (isi `Code.gs`) |
| `AGENTS.md` | Buku aturan wajib yang dibaca AI supaya tidak merusak aplikasi |
| `docs/DATA_SCHEMA.md` | Kamus nama data supaya AI tidak salah tebak |
| `docs/API_CONTRACT.md` | Daftar perintah antara website & Google Sheets |
| `FRONTEND_PATCH_P1.md` | Daftar perubahan kecil untuk `index.html` versi v4 |

---

## 2. Kebiasaan Wajib Sebelum Minta Bantuan AI (30 Detik)
1. **Unduh Backup JSON** dari aplikasi (klik tombol **☁️ Auto-Sync → Unduh Backup JSON**).
2. **Simpan salinan file** sebelum diubah, beri nama dengan tanggal, contoh:
   - `index_cadangan_2026-12-25.html`
3. Jadi kalau hasil AI kurang cocok, Anda tinggal kembali ke file cadangan dalam 5 detik!

---

## 3. Cara Memasang Backend Baru ke Google Apps Script (4 Langkah)
1. Buka Google Sheets aplikasi Anda → klik menu **Extensions (Ekstensi)** → **Apps Script**.
2. Hapus isi lama di `Code.gs`, lalu **salin & tempel semua isi** file `sim_sarpras_backend_v10_2.js`, lalu tekan **Ctrl+S** (Simpan).
3. Klik tombol biru **Deploy** (kanan atas) → **Manage deployments**.
4. Klik ikon **pensil (Edit)** → pada bagian *Version* pilih **New version** → klik **Deploy**.

> **Catatan:** Jangan klik *New deployment* kalau tidak ingin URL `/exec`-nya berubah. Selalu pakai **Manage deployments → Edit → New version**.

---

## 4. Template Prompt Siap Copy-Paste untuk AI

### a. Saat Ingin Menambah / Mengubah 1 Fitur
```text
Baca dulu AGENTS.md, docs/DATA_SCHEMA.md, dan docs/API_CONTRACT.md.
Saya guru (bukan programmer), jelaskan dengan bahasa sederhana.
Tolong lakukan 1 perubahan ini saja tanpa merusak fitur lain:
[tulis permintaan Anda di sini]
Setelah selesai, beri tahu cara mengujinya langkah demi langkah.
```

### b. Saat Ada Error / Bug di Aplikasi
```text
Baca AGENTS.md dulu. Ada masalah seperti ini:
- Yang saya lakukan: [contoh: klik tombol Cetak Laporan]
- Yang terjadi: [contoh: tidak muncul / error warna merah]
- Yang seharusnya terjadi: [contoh: muncul PDF A4]
Tolong cari penyebabnya dan perbaiki bagian yang rusak saja.
```

### c. Saat Mau Cek Aman Sebelum Dipakai Semua Petugas
```text
Tolong periksa perubahan terakhir berdasarkan checklist di AGENTS.md.
Pastikan: tidak merusak data lama Google Sheets, waktu tetap WIB, dan aman dipakai petugas.
```

---

## 5. Urutan Langkah yang Disarankan Sekarang
1. Salin `index.html` versi v4 terbaru Anda ke folder `c:\Users\rizaq\Downloads\DENAH\`.
2. Pasang `sim_sarpras_backend_v10_2.js` ke Apps Script (pakai 4 langkah di atas).
3. Minta saya menerapkan patch Prioritas 1 ke `index.html` Anda.
4. *(Nanti kalau sudah tenang)* lanjut rapikan keamanan password/session & pecah file jadi lebih kecil supaya makin mudah dirawat.
