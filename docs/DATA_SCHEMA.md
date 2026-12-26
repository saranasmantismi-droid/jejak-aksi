# DATA_SCHEMA.md — Kamus Data Aplikasi SIM SARPRAS

Dokumen ini menjelaskan **nama dan isi setiap data** yang disimpan aplikasi di browser & Google Sheets (`APP_STATE_KV`). Tujuannya supaya AI tidak pernah salah tebak nama kolom.

> **Aturan umum untuk data berbentuk daftar (`MERGE_ARRAY_KEYS`):**
> Semua item wajib punya `id` unik (string) dan `_updatedAt` (angka milidetik dari `Date.now()`).
> Jika item dihapus, jangan dibuang langsung — tandai dengan:
> `{ id: "...", _deleted: true, deletedAt: 1700000000000, _updatedAt: 1700000000000 }`

---

## 1. Data Daftar yang Digabung Otomatis (`MERGE_ARRAY_KEYS`)

### a. `attendanceLogs` (Presensi Harian, Izin, Banding, Pulang Cepat)
| Nama Field | Contoh | Arti Sederhana |
|---|---|---|
| `id` | `"att_2026-12-25_st_yayah"` | Kode unik absen |
| `date` | `"2026-12-25"` | Tanggal WIB (`YYYY-MM-DD`) |
| `staffId` | `"st_yayah"` | ID petugas |
| `staffName` | `"Ibu Yayah"` | Nama petugas (otomatis diisi server v10.2) |
| `status` | `"Hadir"` atau `"Izin"` | Status utama kanonik |
| `baseStatus` | `"HADIR"` / `"TERLAMBAT"` | Status dasar saat absen masuk |
| `statusLabel` | `"HADIR (IZIN PULANG CEPAT: SAKIT)"` | Teks status lengkap untuk dibaca manusia |
| `checkIn` / `checkOut` | `"06:24:10"` / `"15:02:45"` | Jam masuk & pulang WIB |
| `isLate` | `true` / `false` | Terlambat atau tidak |
| `lateMinutes` | `0` / `12` | Jumlah menit terlambat |
| `lateLabel` | `"Tepat Waktu"` / `"Terlambat 12 mnt"` | Label keterlambatan |
| `approvalStatus` | `"APPROVED"` / `"PENDING"` / `"REJECTED"` | Status persetujuan izin/banding umum |
| `reason` / `note` | `"Sakit"` / `"Demam"` | Alasan & catatan izin/banding |
| `attendanceCounted` | `true` | Apakah dihitung hadir |
| `checkInGps` / `checkOutGps` | `{ lat, lng, accuracy, distanceMeters }` | Data lokasi GPS saat tap |
| `earlyLeave` | *(lihat di bawah)* | Diisi jika petugas ajukan pulang cepat |

Isi objek `earlyLeave`:
```json
{
  "reasonCode": "SAKIT | IZIN_KELUARGA | DINAS_LUAR | LAINNYA",
  "reasonNote": "Alasan detail minimal 5 huruf",
  "proofPhoto": "https://lh3.googleusercontent.com/d/...",
  "requestedAt": "2026-12-25 10:15:00",
  "requestedTime": "10:15:00",
  "approvalStatus": "PENDING | DISETUJUI | DITOLAK",
  "reviewedBy": "Gun Gun Gumilar, S.Si",
  "reviewedAt": "2026-12-25 10:20:00",
  "actualCheckOutAt": "2026-12-25 10:25:00",
  "actualCheckOutTime": "10:25:00",
  "earlyMinutes": 275
}
```
> Penting: `earlyLeave.approvalStatus` terpisah dari `approvalStatus` utama.

### b. `cleaningLogs` (Laporan Kebersihan & Ceklis Toilet)
| Nama Field | Contoh | Arti Sederhana |
|---|---|---|
| `id` | `"cl_173509..."` | Kode unik laporan |
| `date` | `"2026-12-25"` | Tanggal WIB |
| `time` | `"07:15"` | Jam laporan |
| `dateTime` | `"2026-12-25 07:15"` | Gabungan tanggal & jam |
| `zoneId` / `zoneName` | `"z_6"` / `"WC 12 UNIT"` | ID & nama ruangan di denah |
| `frequency` | `"Harian"` / `"Mingguan"` / `"Bulanan"` / `"Tahunan"` | Jadwal |
| `staffId` / `staffName` | `"st_nanang"` / `"Bapak Nanang"` | Petugas pelapor |
| `isBadal` | `true` / `false` | Apakah tugas titipan badal |
| `note` | `"Sudah dipel"` | Catatan petugas |
| `beforePhoto` / `afterPhoto` | URL Google Drive (`https://...`) | Foto sebelum & sesudah |
| `completedTasks` / `totalTasks` | `["Sapu lantai", ...]` / `4` | Daftar detail pekerjaan yang dicentang selesai |
| `isToiletCheck` | `true` | Khusus laporan ruang WC/toilet |
| `toiletUnitId` / `toiletUnitName` | `"tu_z_6"` / `"WC 12 Unit (Putra)"` | Unit toilet |
| `toiletGender` | `"PUTRA"` / `"PUTRI"` / `"GURU"` / `"UMUM"` | Kategori toilet |
| `shift` | `"PAGI"` / `"SIANG"` | Sesi pembersihan |
| `toiletChecklist` | `{ lantai, kloset, air, sabun, sampah, bau, lampuKeran }` | Nilai tiap item: `"BERSIH"`, `"CUKUP"`, `"KOTOR"`, `"RUSAK"` |

### c. `issues` (Laporan Kendala & Buku Laporan Kerusakan)
| Nama Field | Contoh | Arti Sederhana |
|---|---|---|
| `id` | `"iss_173509..."` | Kode unik laporan kerusakan |
| `zoneId` / `zoneName` | `"z_6"` / `"WC 12 UNIT"` | Lokasi |
| `locationType` | `"Toilet Putra"` / `"Toilet Putri"` / `"Toilet Guru/Umum"` / `"Ruang Kelas"` / `"Sarpras Lainnya"` | Jenis lokasi |
| `itemName` | `"Keran bilik 2"` | Barang yang rusak |
| `urgency` | `"Ringan"` / `"Sedang"` / `"Berat"` | Tingkat urgensi |
| `reportedDate` | `"2026-12-25"` | Tanggal lapor WIB |
| `category` | `"Sanitasi & Air"`, dll. | Kategori kerusakan |
| `desc` | `"Keran bocor terus"` | Penjelasan kerusakan |
| `photo` | URL Google Drive | Foto kerusakan awal |
| `resolvedPhoto` | URL Google Drive *(v10.2 otomatis upload)* | Foto sesudah diperbaiki |
| `status` | `"Menunggu Tindak Lanjut"` / `"Sedang Diproses"` / `"Selesai Ditangani"` | Status penanganan |
| `resolved` | `true` / `false` | `true` hanya jika `"Selesai Ditangani"` |
| `resolvedDate` / `resolvedAt` | `"2026-12-26"` | Tanggal selesai |
| `handlerName` / `handlerNote` | `"Bapak Asep"` / `"Ganti keran baru"` | Teknisi & uraian perbaikan |

### d. Koleksi Lain
- `assetLogs`: riwayat keluar/pakai barang gudang (`id`, `time`, `zoneId`, `zoneName`, `assetId`, `assetCode`, `assetName`, `qty`, `unit`, `remainingStock`, `reportedBy`, `handledBy`, `note`).
- `supplyRequests`: permintaan alat kebersihan dari HP (`id`, `createdAt`, `staffId`, `staffName`, `items[]`, `note`, `status`: `'PENDING' | 'APPROVED' | 'REJECTED'`, `handledBy`).
- `badalLogs`: riwayat pembagian tugas pengganti (`id`, `date`, `absentStaffId`, `absentStaffName`, `substituteId`, `substituteName`, `reason`, `zoneCount`, `zoneNames`).
- `extraTasks`: catatan membantu di luar tugas utama / persiapan acara sekolah (`id`, `date`, `time`, `dateTime`, `staffId`, `staffName`, `category`, `location`, `title`, `durationMinutes`, `note`, `photo` (auto-upload Drive), `mainTasksDone`, `mainTasksTotal`, `status`, `_updatedAt`, `_deleted`).
- `announcements`: pengumuman resmi (`id`, `title`, `body`, `date`, `author`).

---

## 2. Data Pengaturan & Master (`MASTER_KEYS` di Backend v10.2)

Hanya peran `WAKA_SARANA` / `STAFF` yang boleh mengubah data ini:
- `schemaVersion`: versi skema data (`10`).
- `wakaProfile`: `{ name, avatar }`.
- `workSchedule`: `{ defaultStart: "06:30:00", defaultEnd: "15:00:00", toleranceMinutes: 15, staffShifts: {} }`.
- `schoolLocation`: `{ lat, lng, maxRadiusMeters: 500 }` — **satu sumber kebenaran lokasi & radius GPS** (khusus `WAKA_SARANA`, rentang `20–5000` meter).
- `sarpras`: daftar Staff/Koordinator (`{ id, name, avatar, password }`).
- `customUsers`: daftar Pimpinan/TU (`{ id, name, roleLabel, avatar, password }`).
- `staff`: daftar petugas kebersihan (`{ id, name, color, coordinatorId, employmentStatus: "NON_ASN" | "ASN", roleNote, avatar, password }`).
- `zones`: daftar area denah (`{ id, name, r1, c1, r2, c2, staffId, frequency, taskChecklist[], notes, lastCleaned, lastNote }`). Kanvas 2D diperluas ke `2400×1800 px` (`120×90` blok grid).
- `savedMapSnapshot`: cadangan tata letak denah terakhir saat klik **Simpan**.
- `assets`: stok barang gudang (`{ id, code, name, category, stock, minStock, unit }`).
- `fixedAssets`: aset tetap servis berkala (`{ id, name, zoneName, intervalDays, lastServiceDate, condition, serviceCount }`).
- `badalAssignments`: peta `zoneId -> { absentStaffId, substituteId, reason, date }`.
- `toiletUnits`: daftar unit toilet (`{ id, zoneId, name, gender, locationNote, defaultStaffId, active }`). *(Mulai v10.2 tersimpan langsung di root server!)*
- `toiletSchedules`: jadwal piket Senin–Sabtu (`{ [unitId]: { Senin: { pagi, siang }, ... } }`).
- `docSettings`: pengaturan dokumen resmi (khusus `WAKA_SARANA`): `{ govLine, deptLine, schoolName, addressLine, phone, website, cityLabel, schoolLogo, kepsekTitle, kepsekName, kepsekNip, kepsekSignature, pjTitle, pjName, pjNip, pjSignature, wakaTitle, wakaName, wakaNip, wakaSignature, footerNote, showLogoInHeader, showSignatureImages }`. Gambar otomatis di-upload ke Google Drive.
- `utilityMap`: data jalur & titik utilitas pada denah 3D (`{ jalur: [...], titik: [...], _updatedAt }`) untuk `listrik`, `air`, `internet`, `cctv_kabel`, dan `sound`.
  - Item `jalur`: `{ id, jenis, nama, aras, warna, tebal: "tipis"|"sedang"|"tebal", pts: [[x, y, aras], ...], catatan, cekTerakhir }`.
  - Item `titik`: `{ id, jenis, nama, x, y, aras, warna, catatan, cekTerakhir }`.
- `layout3D`: penyesuaian tata letak 3D hasil CRUD (`{ BLOK, LAIN, OBJEK, CCTV, K3, POI, ZONA_POS_3D, _updatedAt }`).
  - Mendukung rotasi/geser pada `ruang` (tuple ke-8 opsional `{ ox, oz, rot }`), `lain` (index ke-9 `rot`), `objek` (`pohon`, `sumur`, `toren_air`, `lapang_custom`, `lantai_area`, `label_teks`, `bendera`, `gazebo`, dll.), serta posisi kustom 3D untuk area baru dari 2D (`ZONA_POS_3D[zoneId]`).
- `showKpiOnPetugasMobile`: `true` / `false`.

> **Catatan keamanan:** `pins` dan field `password`/`pin` disimpan di server saja dan otomatis dihapus sebelum dikirim ke browser (`sanitizePublicState_`).
