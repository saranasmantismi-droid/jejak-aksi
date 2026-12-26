# API_CONTRACT.md — Daftar Perintah Website ↔ Google Sheets (v10.2)

Dokumen ini menjelaskan **semua perintah (`action`)** antara website (`index.html`) dan backend Google Apps Script (`sim_sarpras_backend_v10_2.js`).

> Semua balasan server berformat JSON dengan minimal: `{ "ok": true/false, "serverTimeMs": ... }`.

---

## 1. Perintah `GET` (Membaca Data)

### a. `pullAll` — Ambil semua data terbaru
- **URL:** `WEBAPP_URL?action=pullAll&token=...&includeTombstones=1`
- **Parameter:**
  - `includeTombstones=1` *(opsional)*: jika dipakai, data yang sudah dihapus (`_deleted: true`) ikut dikirim supaya HP/laptop lain ikut menghapusnya.
- **Balasan sukses:**
  ```json
  { "ok": true, "backendVersion": "10.2", "serverTimeMs": 1735..., "data": { ... } }
  ```
- **Catatan:** `data.schoolLocation` selalu dikirim; password & PIN selalu disaring (`sanitizePublicState_`).

### b. `ping` — Cek koneksi, jam server WIB & radius GPS
- **URL:** `WEBAPP_URL?action=ping&token=...`
- **Balasan sukses:**
  ```json
  { "ok": true, "backendVersion": "10.2", "serverTimeMs": 1735..., "schoolLocation": { "lat": ..., "lng": ..., "maxRadiusMeters": 500 } }
  ```

---

## 2. Perintah `POST` (Mengubah Data)

Kirim JSON di `body` dengan `action` dan `token`.

| `action` | Siapa yang Boleh | Data Dikirim (ringkas) | Hasil Utama |
|---|---|---|---|
| `login` | Semua | `role`, `targetId`, `pin` | `{ ok, role, userId, schoolLocation, backendVersion }` |
| `changePassword` | Pemilik akun | `role`, `targetId`, `oldPassword`, `newPassword` | Mengubah password/PIN di server |
| `submitAttendance` | `PETUGAS` | `staffId`, `mode` (`CHECK_IN` \| `CHECK_OUT` \| `EARLY_LEAVE`), `lat`, `lng`, `accuracy`, *(khusus early leave: `reasonCode`, `reasonNote`, `proofPhoto`)* | Validasi GPS & jam shift server, simpan & kembalikan `record` + `schoolLocation` |
| `reviewEarlyLeave` | `WAKA_SARANA` / `STAFF` | `actorRole`, `reviewerName`, `logId`, `decision` (`DISETUJUI` \| `DITOLAK` \| `FORCE_CHECKOUT`) | Simpan keputusan ACC/tolak/pulang darurat & kembalikan `record` |
| `deleteRecord` *(baru v10.2)* | `WAKA_SARANA` / `STAFF` | `actorRole`, `collection`, `id` | Menandai data sebagai **soft delete** (`_deleted: true`) agar tidak hidup lagi |
| `syncOutbox` | Semua (terutama HP) | `ops[]` berisi `{ opId, collection, record }` atau `{ opId, type: 'DELETE_RECORD', collection, id }` atau `{ opId, type: 'SET_KEY', key, value }` | Simpan perubahan kecil saja (cepat & hemat kuota) + upload foto ke Drive |
| `syncState` | `WAKA_SARANA` / `STAFF` / `PETUGAS` / `CUSTOM_USER` | `actorRole`, `actorId`, `state` | Gabung seluruh data + upload foto (`beforePhoto`, `afterPhoto`, `photo`, `resolvedPhoto`, avatar) ke Drive + backup harian |

---

## 3. Kode Error Penting dari Server

| Kode Error | Arti Sederhana |
|---|---|
| `UNAUTHORIZED` | Token API tidak cocok dengan Script Property `API_TOKEN` |
| `UNAUTHORIZED_ROLE` | Peran pengguna tidak punya izin untuk perintah ini |
| `SERVER_BUSY_RETRY` | Server sedang sibuk melayani user lain; coba ulang beberapa detik lagi |
| `GPS_REQUIRED` / `GPS_LOW_ACCURACY` / `OUT_OF_RADIUS` | GPS mati, sinyal lemah (> 150 m), atau di luar radius sekolah |
| `ALREADY_CHECKED_IN` / `ALREADY_CHECKED_OUT` | Sudah absen masuk/pulang hari ini |
| `TOO_EARLY_CHECKOUT` | Belum jam pulang dan belum ada ACC pulang cepat |
| `INVALID_CREDENTIALS` | PIN atau password salah |
