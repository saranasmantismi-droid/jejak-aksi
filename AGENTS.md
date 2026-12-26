# AGENTS.md — Buku Aturan Wajib untuk AI

File ini adalah **panduan wajib** bagi setiap AI yang membantu mengelola aplikasi **SIM SARPRAS SMAN 3 Kota Sukabumi (JEJAK AKSI)**.

## Profil Pemilik Proyek
- Pemilik proyek adalah **guru (bukan programmer)**.
- Selalu gunakan **Bahasa Indonesia yang sederhana, jelas, dan langsung ke intinya**.
- Jika ada istilah teknis, jelaskan singkat dalam 1 kalimat biasa.
- Selalu beri tahu **cara menguji / langkah klik berikutnya** setelah mengubah kode.
- Jangan pernah menyuruh pemilik melakukan langkah rumit tanpa instruksi yang mudah diikuti.

## Aturan Emas Sebelum Mengubah Kode
1. **Jangan hapus fitur lama** yang sudah berjalan (Denah, Presensi GPS, Badal, Gudang, KPI, Kontrol Toilet, Buku Kerusakan, Cetak PDF Resmi).
2. **Satu tugas per perubahan**: ubah hanya bagian yang diminta, jangan merombak seluruh file.
3. **Jaga kecocokan Frontend ↔ Backend**: jika menambah/mengubah data atau perintah di `index.html`, cek dan perbarui juga `sim_sarpras_backend_v10_2.js` (dan sebaliknya).
4. **Cek dokumentasi dulu**: baca `docs/DATA_SCHEMA.md` dan `docs/API_CONTRACT.md` sebelum menebak nama field atau endpoint.

## Aturan Teknis Wajib (Anti-Bug)
1. **Zona Waktu Wajib WIB (`Asia/Jakarta`)**:
   - Gunakan helper waktu WIB (`getTodayISO()`, `getCurrentTimeHMS()`, `getWibParts()`, `normalizeISODate()`).
   - Jangan gunakan `new Date().toISOString().slice(0, 10)` untuk tanggal lokal sekolah karena itu waktu UTC (bisa mundur 1 hari di pagi hari).
2. **Keamanan Wajib**:
   - Semua teks dari pengguna/data yang dimasukkan ke `innerHTML` **wajib** dibungkus `escapeHtml()` (dan `escapeJsAttr()` untuk atribut JS).
   - Jangan menaruh password baru atau token rahasia secara hardcoded di frontend atau di URL.
   - Jangan menghapus validasi `validateToken_()` atau `LockService` di backend.
3. **Satu Sumber Kebenaran (Single Source of Truth)**:
   - Radius GPS dan koordinat sekolah mengikuti `schoolLocation` dari server (`DEFAULT_SCHOOL_LOCATION`: `500 m`).
   - Data pejabat, telepon kop surat, NIP, dan versi aplikasi disimpan di satu tempat (jangan berbeda antara cetak laporan Waka dan cetak mandiri petugas).
4. **Standar Status & Hapus Data**:
   - Presensi masuk dari backend memakai `status: 'Hadir'` dengan flag `isLate` (boolean) dan `lateMinutes` (angka). Untuk membaca data lama maupun baru, gunakan helper `isHadirAttendance()`, `isIzinAttendance()`, `isLateAttendance()`.
   - Penghapusan data log/kerusakan wajib memakai **soft delete** (`_deleted: true`, `deletedAt`, `_updatedAt`) agar tidak muncul lagi saat sinkronisasi.
5. **Dilarang Menambal DOM**:
   - Jangan membuat fungsi baru yang mencari tombol lewat teks (`textContent.includes(...)`) atau menyuntik HTML ke elemen acak. Ubah langsung fungsi render aslinya.
6. **Upload Foto**:
   - Foto lapangan wajib dikompres sebelum dikirim ke backend (target ≤ 20 KB WebP, max 640px) agar Google Drive dan Sheets tetap ringan.
   - Setiap field foto baru wajib didaftarkan di `PHOTO_URL_FIELDS` dan `uploadPhotosForRecord_()` pada backend.
7. **Penulisan Google Sheets Aman**:
   - Jangan panggil `sh.clearContents()` sebelum `setValues()`. Timpa dari baris 1 dulu, baru bersihkan baris sisa.

## Checklist Wajib Setiap Selesai Mengubah Kode
- [ ] Sudah dicek tidak ada typo nama fungsi / kurung kurawal kurang.
- [ ] Sudah dicek kompatibel dengan data lama yang sudah ada di Google Sheets.
- [ ] Sudah dijelaskan ringkas apa yang berubah + cara mencobanya di HP/laptop.
- [ ] Jika ada perubahan skema/endpoint, `docs/DATA_SCHEMA.md` dan `docs/API_CONTRACT.md` ikut diperbarui.
