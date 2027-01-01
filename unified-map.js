/**
 * SIM SARPRAS SMAN 3 KOTA SUKABUMI — UNIFIED 2D/3D MAP ENGINE (Three.js r170)
 * Single Source of Truth: satu kanvas WebGL, satu sistem koordinat (x, z, w, d, h),
 * mendukung Mode 2D (OrthographicCamera top-down) dan Mode 3D (PerspectiveCamera).
 *
 * File ini wajib di-upload ke GitHub Pages di folder yang sama dengan index.html.
 */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { TransformControls } from 'three/addons/controls/TransformControls.js';

// =============================================================================
// 1. KONFIGURASI SEKOLAH & DATA BAWAAN (EXACT SMAN 3 SUKABUMI)
// =============================================================================
export const KONFIG_SEKOLAH = {
  nama: 'SMA Negeri 3 Sukabumi',
  singkatan: 'SMAN 3 Sukabumi',
  lebarDenahPx: 1830,
  tinggiDenahPx: 1316,
  skala: 0.055,
  tinggiLantai: 3.1,
  tinggiAtap: 1.8,
  lebarKoridor: 1.5,
  warnaDindingDefault: '#f8fafc',
  warnaDindingBawah: '#1f2428',
  warnaAtapDefault: '#b34f2c',
  warnaLangit: '#c8e4fa',
  warnaRumput: '#84b657',
  warnaHalaman: '#dfe2dc',
  titikKumpulList: [
    { id: 'tk-upacara', nama: 'TITIK KUMPUL 1', keterangan: 'Lapangan Upacara', x: 808, y: 474, radius: 68 },
    { id: 'tk-rumput', nama: 'TITIK KUMPUL 2', keterangan: 'Lapang Rumput', x: 1287, y: 372, radius: 52 },
    { id: 'tk-parkir', nama: 'TITIK KUMPUL 3', keterangan: 'Parkir Mobil', x: 643, y: 830, radius: 62 }
  ]
};

export const WORLD_W = KONFIG_SEKOLAH.lebarDenahPx * KONFIG_SEKOLAH.skala; // ~100.65
export const WORLD_D = KONFIG_SEKOLAH.tinggiDenahPx * KONFIG_SEKOLAH.skala; // ~72.38

const ke3DX = (px) => (px - KONFIG_SEKOLAH.lebarDenahPx / 2) * KONFIG_SEKOLAH.skala;
const ke3DZ = (py) => (py - KONFIG_SEKOLAH.tinggiDenahPx / 2) * KONFIG_SEKOLAH.skala;
const kePxX = (x3) => x3 / KONFIG_SEKOLAH.skala + KONFIG_SEKOLAH.lebarDenahPx / 2;
const kePxY = (z3) => z3 / KONFIG_SEKOLAH.skala + KONFIG_SEKOLAH.tinggiDenahPx / 2;
const dScale = (px) => px * KONFIG_SEKOLAH.skala;

export const WARNA_KATEGORI = {
  kelas10: { label: 'Kelas 10', warna: '#3b82f6' },
  kelas11: { label: 'Kelas 11', warna: '#10b981' },
  kelas12: { label: 'Kelas 12', warna: '#8b5cf6' },
  admin: { label: 'Administrasi / Guru', warna: '#f59e0b' },
  lab: { label: 'Lab / STEM / Komputer', warna: '#06b6d4' },
  perpus: { label: 'Perpustakaan', warna: '#0ea5e9' },
  wc: { label: 'Toilet / WC', warna: '#94a3b8' },
  gudang: { label: 'Gudang / Utilitas', warna: '#a8a29e' },
  tangga: { label: 'Tangga', warna: '#64748b' },
  ekskul: { label: 'Seni / Ekskul / OSIS', warna: '#ec4899' },
  uks: { label: 'UKS / BK / Layanan', warna: '#14b8a6' },
  kantin: { label: 'Kantin / Koperasi', warna: '#f97316' },
  ibadah: { label: 'Masjid / Ibadah', warna: '#16a34a' },
  khusus: { label: 'Ruang Khusus / Rapat', warna: '#6366f1' },
  hijau: { label: 'Green House / Ekologi', warna: '#65a30d' }
};

export const JENIS_UTILITAS = {
  listrik: { label: 'Kabel Listrik', pendek: 'Listrik', ikon: '⚡', warna: '#facc15', swatches: ['#facc15', '#f59e0b', '#eab308', '#ca8a04', '#dc2626'], contohAlat: 'Panel MCB / Box Listrik' },
  air: { label: 'Pipa Air', pendek: 'Air', ikon: '💧', warna: '#0ea5e9', swatches: ['#0ea5e9', '#0284c7', '#06b6d4', '#2563eb', '#14b8a6'], contohAlat: 'Tandon / Kran / Pompa' },
  internet: { label: 'Kabel Internet', pendek: 'Internet', ikon: '📡', warna: '#a855f7', swatches: ['#a855f7', '#7c3aed', '#06b6d4', '#6366f1', '#ec4899'], contohAlat: 'Switch / Router / AP' },
  cctv_kabel: { label: 'Kabel CCTV', pendek: 'CCTV', ikon: '📹', warna: '#16a34a', swatches: ['#16a34a', '#15803d', '#22c55e', '#10b981', '#0f766e'], contohAlat: 'DVR / NVR / Box CCTV' },
  sound: { label: 'Kabel Sound', pendek: 'Sound', ikon: '🔊', warna: '#f97316', swatches: ['#f97316', '#ea580c', '#fb923c', '#e11d48', '#84cc16'], contohAlat: 'Mixer / Amplifier / Speaker' }
};
const URUTAN_JENIS_UTILITAS = ['listrik', 'air', 'internet', 'cctv_kabel', 'sound'];
const TEBAL_JALUR_MAP = { tipis: 0.14, sedang: 0.24, tebal: 0.38 };

const WALI_KELAS_DEFAULT = {
  '10 A': 'Ade Mulyadi, S.Pd., M.Pd.', '10 B': 'Elsa Rizki Setiawan, Hj. S.Pd.',
  '10 C': 'Ujang Badrudin, S.Pd', '10 D': 'Edgar Ismar Pratama, S.Pd.',
  '10 E': 'Arvin Pratama Apendi, S.Pd', '10 F': 'Inggit Ciptaning Putri, S.Pd.',
  '10 G': 'Molin Setiawati, S.Si.', '10 H': 'Yuyun Yuniasih, S.Pd.,M.M',
  '10 I': 'Roby Firmansyah, S.IP', '10 J': 'Andri Wijaya, S.Pd.',
  '10 K': 'Wildan Pranawa Ruhiyat, S.Pd.', '10 L': 'Husna Dita Rahmah, S.Pd.',
  '11-A': 'N. Yuyun Yuhanah, Hj. S.Pd., M.Pd.', '11-B': 'Tri Sulistiani Yuliza, S.Pd',
  '11-C': 'Widia Siti Prayudi, S.Pd.', '11-D': 'Sri Kusmianti, Dra.',
  '11-E': 'Junaedi, S.Pd.', '11-F': 'Cucu Munawar, H. S.Pd.I',
  '11-G': 'Olih Solihudin, S.S.', '11-H': 'Resya Maulana, S.Pd.',
  '11-I': 'Ahmad Royani, S.Pd.', '11-J': 'Santi Maria, S.Pd.',
  '11-K': 'Leni Komariah, S.Si', '11-L': 'Rika Latina Laras, S.Pd.',
  '12-A': 'Rini Restu Handayani, S.Pd., M.Pd.', '12-B': 'Ami Hasmi Utamisari, S.Pd., M.Pd.',
  '12-C': 'Rozadira Haqi, S.Pd., M.Pd.', '12-D': 'Siti Imaniarti Rohimah, S.Pd.',
  '12-E': 'Umi Renggowati, S.Pd., M.Pd.', '12-F': 'Dwi Retno Anjar Pertiwi, S.Pd., M.M.',
  '12-G': 'Suci Riyanti, S.Pd.', '12-H': 'Dede Nopianti, S.Pd., M.Pd.',
  '12 I': 'Yani Mulyani, S.Pd.', '12 J': 'Fadli Kusumardi Saputra, S.Pd.',
  '12-K': 'M. Ryan Hafiez Nugraha, S.Pd.', '12-L': 'Enung Kusnayah, Hj. S.Ag., M.Pd.'
};

const BLOK_AWAL = [
  { id: 'gedung-j', nama: 'Gedung J', arah: 'x', y: 113, tebal: 55, koridor: 1, tanda: '#2563eb', warnaAtap: '#b34f2c', aras: [[ ['10 L', 382, 460, 'kelas10', '', 'Baik', ''], ['10 K', 460, 544, 'kelas10', '', 'Baik', ''], ['10 J', 544, 650, 'kelas10', '', 'Baik', ''] ]] },
  { id: 'gedung-i', nama: 'Gedung I', arah: 'x', y: 113, tebal: 55, koridor: 1, tanda: '#2563eb', warnaAtap: '#b34f2c', aras: [[ ['10 I', 650, 716, 'kelas10', '', 'Baik', ''], ['R. Padus', 716, 786, 'ekskul', '', 'Baik', 'Ruang Paduan Suara'] ]] },
  { id: 'gedung-k', nama: 'Gedung K', arah: 'x', y: 113, tebal: 55, koridor: 1, tanda: '#db2777', warnaAtap: '#b34f2c', aras: [[ ['R. Kesenian', 143, 298, 'ekskul', '', 'Baik', ''], ['WC 5 Unit', 298, 351, 'wc', '', 'Baik', '5 unit WC siswa'] ]] },
  { id: 'gedung-l', nama: 'Gedung L', arah: 'z', y: 76, tebal: 80, koridor: 1, tanda: '#65a30d', warnaAtap: '#9c4526', aras: [[ ['Green House', 64, 103, 'hijau', '', 'Baik', 'Area tanaman edukasi'], ['Bank Sampah', 103, 141, 'hijau', '', 'Baik', ''], ['TPS', 141, 192, 'gudang', '', 'Baik', 'Tempat penampungan sementara'], ['Komposer', 192, 227, 'hijau', '', 'Baik', 'Pengolahan kompos sekolah'] ]] },
  { id: 'gedung-h', nama: 'Gedung H', arah: 'x', y: 201, tebal: 52, koridor: 1, tanda: '#0891b2', warnaAtap: '#b34f2c', aras: [[ ['Ruang Inovasi', 486, 570, 'khusus', '', 'Baik', ''], ['10 H', 570, 691, 'kelas10', '', 'Baik', ''], ['Lab. Kimia', 691, 801, 'lab', '', 'Baik', ''], ['WC (H1)', 801, 853, 'wc', '', 'Baik', ''], ['Lab. Biologi', 853, 975, 'lab', '', 'Baik', ''], ['WC (H2)', 975, 1006, 'wc', '', 'Baik', ''], ['BK', 1006, 1073, 'uks', '', 'Baik', 'Bimbingan Konseling'], ['Lab. Fisika', 1073, 1223, 'lab', '', 'Baik', ''] ]] },
  { id: 'gedung-g', nama: 'Gedung G', arah: 'x', y: 200, tebal: 54, koridor: 1, tanda: '#059669', warnaAtap: '#ab4b2a', aras: [
    [ ['WC 12 Unit', 1286, 1319, 'wc', '', 'Baik', 'Area WC 12 unit (total 3 lantai)'], ['Tangga G1', 1319, 1350, 'tangga', '', 'Baik', 'Tangga kiri kelas 11-E, 11-C, 11-A'], ['11-E', 1350, 1431, 'kelas11', '', 'Baik', ''], ['11-F', 1431, 1524, 'kelas11', '', 'Baik', ''] ],
    [ ['WC Lt.2 (G)', 1286, 1319, 'wc', '', 'Baik', ''], ['Tangga G2', 1319, 1350, 'tangga', '', 'Baik', 'Tangga kiri kelas 11-E, 11-C, 11-A'], ['11-C', 1350, 1431, 'kelas11', '', 'Baik', ''], ['11-D', 1431, 1524, 'kelas11', '', 'Baik', ''] ],
    [ ['WC Lt.3 (G)', 1286, 1319, 'wc', '', 'Baik', ''], ['Tangga G3', 1319, 1350, 'tangga', '', 'Baik', 'Tangga kiri kelas 11-E, 11-C, 11-A'], ['11-A', 1350, 1431, 'kelas11', '', 'Baik', ''], ['11-B', 1431, 1524, 'kelas11', '', 'Baik', ''] ]
  ] },
  { id: 'gedung-g-timur', nama: 'Sayap G (Ekskul)', arah: 'x', y: 196, tebal: 66, koridor: 1, tanda: '#db2777', warnaAtap: '#b34f2c', aras: [[ ['R. KOAS', 1524, 1590, 'ekskul', '', 'Baik', 'Sesuai label denah Excel "R. KOAS"'], ['R. Paskibra', 1590, 1649, 'ekskul', '', 'Baik', ''], ['R. Pramuka', 1649, 1708, 'ekskul', '', 'Baik', ''] ]] },
  { id: 'gedung-f', nama: 'Gedung F', arah: 'z', y: 1789, tebal: 79, koridor: -1, tanda: '#2563eb', warnaAtap: '#b34f2c', aras: [[ ['WC 4 Unit (F)', 158, 209, 'wc', '', 'Baik', '4 unit WC siswa'], ['10 A', 227, 312, 'kelas10', '', 'Baik', ''], ['10 B', 312, 397, 'kelas10', '', 'Baik', ''], ['10 C', 397, 482, 'kelas10', '', 'Baik', ''], ['10 D', 482, 567, 'kelas10', '', 'Baik', ''] ]] },
  { id: 'gedung-f-sudut', nama: 'Gedung F (10 E)', arah: 'x', y: 524, tebal: 85, koridor: -1, tanda: '#2563eb', warnaAtap: '#b34f2c', aras: [[ ['10 E', 1618, 1708, 'kelas10', '', 'Baik', 'Sayap sudut barat daya Gedung F'] ]] },
  { id: 'gedung-e', nama: 'Gedung E', arah: 'z', y: 1554, tebal: 86, koridor: -1, tanda: '#059669', warnaAtap: '#b34f2c', aras: [
    [ ['10 G', 318, 370, 'kelas10', '', 'Baik', ''], ['Tangga E1', 370, 402, 'tangga', '', 'Baik', 'Tangga sebelah kiri antara 11-G dan 11-H'], ['10 F', 402, 454, 'kelas10', '', 'Baik', ''] ],
    [ ['11-G', 318, 370, 'kelas11', '', 'Baik', ''], ['Tangga E2', 370, 402, 'tangga', '', 'Baik', 'Tangga sebelah kiri antara 11-G dan 11-H'], ['11-H', 402, 454, 'kelas11', '', 'Baik', ''] ]
  ] },
  { id: 'gedung-c', nama: 'Gedung C', arah: 'x', y: 287, tebal: 54, koridor: 1, tanda: '#7c3aed', warnaAtap: '#a84727', aras: [
    [ ['12-H', 486, 594, 'kelas12', '', 'Baik', ''], ['12-G', 594, 691, 'kelas12', '', 'Baik', ''], ['12-F', 691, 801, 'kelas12', '', 'Baik', ''], ['12-E', 801, 900, 'kelas12', '', 'Baik', ''], ['Tangga C1', 900, 944, 'tangga', '', 'Baik', 'Tangga antara 12-E (Lt.1) dan 12-D (Lt.2)'], ['WC 8 Unit', 944, 1006, 'wc', '', 'Baik', '8 unit WC siswa'] ],
    [ ['12-A', 486, 594, 'kelas12', '', 'Baik', ''], ['12-B', 594, 691, 'kelas12', '', 'Baik', ''], ['12-C', 691, 801, 'kelas12', '', 'Baik', ''], ['12-D', 801, 900, 'kelas12', '', 'Baik', ''], ['Tangga C2', 900, 944, 'tangga', '', 'Baik', 'Tangga antara 12-E (Lt.1) dan 12-D (Lt.2)'], ['WC Lt.2 (C)', 944, 1006, 'wc', '', 'Baik', ''] ]
  ] },
  { id: 'gedung-d', nama: 'Gedung D', arah: 'x', y: 474, tebal: 54, koridor: -1, tanda: '#7c3aed', warnaAtap: '#a84727', aras: [
    [ ['Tangga D1', 1134, 1166, 'tangga', '', 'Baik', 'Tangga sebelah kiri 12-K dan 11-K'], ['12-K', 1166, 1241, 'kelas12', '', 'Baik', ''], ['12-L', 1241, 1319, 'kelas12', '', 'Baik', ''], ['11-L', 1319, 1405, 'kelas11', '', 'Baik', ''], ['Gudang (D1)', 1405, 1431, 'gudang', '', 'Baik', ''], ['WC 7 Unit', 1431, 1492, 'wc', '', 'Baik', '7 unit WC siswa'] ],
    [ ['Tangga D2', 1134, 1166, 'tangga', '', 'Baik', 'Tangga sebelah kiri 12-K dan 11-K'], ['11-K', 1166, 1241, 'kelas11', '', 'Baik', ''], ['11-J', 1241, 1319, 'kelas11', '', 'Baik', ''], ['11-I', 1319, 1405, 'kelas11', '', 'Baik', ''], ['Gudang (D2)', 1405, 1431, 'gudang', '', 'Baik', ''], ['WC Lt.2 (D)', 1431, 1492, 'wc', '', 'Baik', ''] ]
  ] },
  { id: 'gedung-a', nama: 'Gedung A', arah: 'x', y: 635, tebal: 64, koridor: 1, tanda: '#d97706', warnaAtap: '#a64526', aras: [
    [ ['WC 2 Unit (A)', 434, 460, 'wc', '', 'Baik', 'WC sisi barat Gedung A'], ['Tangga A1', 460, 492, 'tangga', '', 'Baik', 'Tangga kiri antara R. Guru Perempuan & R. Waksek'], ['R. Guru Perempuan', 492, 628, 'admin', '', 'Baik', ''], ['Lobi', 628, 678, 'admin', '', 'Baik', 'Lobi utama sekolah'], ['R. TU', 678, 778, 'admin', '', 'Baik', 'Tata Usaha'], ['WC 2 (GTK)', 778, 840, 'wc', '', 'Baik', 'WC GTK'] ],
    [ ['Tangga A2', 460, 492, 'tangga', '', 'Baik', 'Tangga kiri antara R. Guru Perempuan & R. Waksek'], ['R. Waksek', 492, 678, 'admin', '', 'Baik', 'Ruang Wakil Kepala Sekolah'], ['R. Kasek', 678, 784, 'admin', '', 'Baik', 'Ruang Kepala Sekolah'], ['WC 5 (A2)', 784, 840, 'wc', '', 'Baik', 'WC lantai 2'] ]
  ] },
  { id: 'gedung-b', nama: 'Gedung B', arah: 'x', y: 635, tebal: 64, koridor: 1, tanda: '#d97706', warnaAtap: '#a64526', aras: [
    [ ['R. Kesiswaan', 853, 975, 'admin', '', 'Baik', ''], ['R. Guru Laki-laki', 975, 1106, 'admin', '', 'Baik', ''], ['Tangga B1', 1106, 1138, 'tangga', '', 'Baik', 'Tangga kanan R. Guru Laki-laki & 12 I'], ['WC 2 Unit (B)', 1138, 1166, 'wc', '', 'Baik', 'WC sisi timur Gedung B'] ],
    [ ['12 J', 853, 975, 'kelas12', '', 'Baik', ''], ['12 I', 975, 1106, 'kelas12', '', 'Baik', ''], ['Tangga B2', 1106, 1138, 'tangga', '', 'Baik', 'Tangga kanan R. Guru Laki-laki & 12 I'] ]
  ] },
  { id: 'gedung-o', nama: 'Gedung O (Perpustakaan)', arah: 'z', y: 247, tebal: 78, koridor: 1, tanda: '#0284c7', warnaAtap: '#b34f2c', aras: [
    [ ['Tangga O1', 550, 588, 'tangga', '', 'Baik', 'Tangga utara antara Lt.1 & Lt.2 Perpustakaan'], ['Perpustakaan (Lt. 1)', 588, 755, 'perpus', '', 'Baik', 'Ruang baca utama'] ],
    [ ['Tangga O2', 550, 588, 'tangga', '', 'Baik', 'Tangga utara antara Lt.1 & Lt.2 Perpustakaan'], ['Perpustakaan (Lt. 2)', 588, 755, 'perpus', '', 'Baik', 'Ruang koleksi & referensi'] ]
  ] },
  { id: 'gedung-p', nama: 'Gedung P', arah: 'z', y: 76, tebal: 81, koridor: 1, tanda: '#0d9488', warnaAtap: '#b34f2c', aras: [[ ['R. IKA SMANTIE', 516, 618, 'khusus', '', 'Baik', 'Sekretariat Alumni'], ['WC 2 (P)', 618, 652, 'wc', '', 'Baik', '2 unit WC'], ['UKS', 652, 721, 'uks', '', 'Baik', 'Unit Kesehatan Sekolah'], ['Lab. Kom 4', 721, 772, 'lab', '', 'Baik', 'Laboratorium Komputer 4'] ]] },
  { id: 'gedung-q', nama: 'Gedung Q (Lab. Komp)', arah: 'x', y: 848, tebal: 68, koridor: -1, tanda: '#0891b2', warnaAtap: '#b34f2c', aras: [[ ['Lab. Komp 3', 117, 195, 'lab', '', 'Baik', ''], ['Lab. Komp 2', 195, 273, 'lab', '', 'Baik', ''], ['Lab. Komp 1', 273, 325, 'lab', '', 'Baik', ''], ['R. Pertemuan', 325, 408, 'khusus', '', 'Baik', ''] ]] },
  { id: 'gedung-r', nama: 'Gedung R (Koperasi)', arah: 'x', y: 938, tebal: 42, koridor: -1, tanda: '#ea580c', warnaAtap: '#a64526', aras: [[ ['WC (R1)', 273, 299, 'wc', '', 'Baik', ''], ['Koperasi', 299, 360, 'kantin', '', 'Baik', 'Koperasi Sekolah'], ['WC (R2)', 360, 386, 'wc', '', 'Baik', ''] ]] },
  { id: 'gedung-x', nama: 'Gedung X (Kantin)', arah: 'x', y: 967, tebal: 58, koridor: -1, tanda: '#ea580c', warnaAtap: '#a64526', aras: [[ ['Kantin', 900, 1223, 'kantin', '', 'Baik', 'Area Kantin Sekolah (P=35m, L=5m)'] ]] }
];

const LAIN_AWAL = [
  ['Taman Belakang', 36, 0, 1708, 34, 0.2, '#73ad4c', '#73ad4c', 'taman'],
  ['Taman Literasi', 221, 261, 460, 363, 0.25, '#89bf62', '#89bf62', 'taman'],
  ['Lapang Rumput', 1114, 312, 1460, 431, 0.22, '#78b352', '#78b352', 'taman'],
  ['Lapangan Upacara', 544, 397, 1073, 550, 0.25, '#f3c9b2', '#e7b89e', 'lapangan'],
  ['Teater Terbuka', 486, 397, 544, 550, 0.9, '#d6cec4', '#c9bfb3', 'panggung'],
  ['Taman Obat UKS', 143, 584, 169, 721, 0.22, '#7cb64e', '#7cb64e', 'taman'],
  ['Taman Tengah (1)', 299, 550, 382, 652, 0.22, '#7fb952', '#7fb952', 'taman'],
  ['Taman Tengah (2)', 299, 669, 382, 755, 0.22, '#7fb952', '#7fb952', 'taman'],
  ['Area Masjid Ibnu Sina', 20, 1010, 345, 1300, 0.16, '#8fc26d', '#8fc26d', 'taman'],
  ['Area Kolam & Hijau', 1630, 585, 1825, 775, 0.16, '#88be65', '#88be65', 'taman'],
  ['Kolam', 1668, 635, 1795, 738, 0.35, '#4b6a7a', '#0ea5e9', 'kolam'],
  ['Lapang Parkir Mobil', 434, 721, 853, 938, 0.18, '#c8ccd0', '#c8ccd0', 'parkir'],
  ['Parkir Motor Siswa', 117, 917, 273, 996, 0.18, '#bcc2c7', '#bcc2c7', 'parkir'],
  ['Parkir Motor Guru', 624, 938, 900, 996, 0.18, '#bcc2c7', '#bcc2c7', 'parkir'],
  ['Jalan Masuk Utama', 434, 996, 512, 1316, 0.14, '#7a7f84', '#6d7277', 'jalan'],
  ['GOR (Gedung M)', 36, 227, 195, 448, 6.2, '#f8fafc', '#b34f2c', 'aula'],
  ['Back Stage', 143, 192, 195, 227, 3.0, '#f8fafc', '#b34f2c', 'bangunan'],
  ['WC 2 Unit (M)', 36, 448, 88, 482, 2.8, '#f8fafc', '#b34f2c', 'bangunan'],
  ['R. OSIS & MPK', 88, 448, 169, 482, 3.0, '#f8fafc', '#b34f2c', 'bangunan'],
  ['Green House (2)', 221, 192, 299, 227, 2.6, '#d9f99d', '#4d7c0f', 'greenhouse'],
  ['Aula (Gedung N)', 273, 380, 434, 516, 5.8, '#f8fafc', '#b34f2c', 'aula'],
  ['Gudang (Gedung S)', 0, 876, 88, 996, 3.2, '#f8fafc', '#a64526', 'bangunan'],
  ['Eks Kantin (Gedung T)', 117, 917, 273, 948, 2.9, '#f8fafc', '#a64526', 'kanopi'],
  ['Pos Satpam', 512, 938, 570, 996, 2.9, '#f8fafc', '#b34f2c', 'pos'],
  ['WC Depan', 570, 959, 624, 996, 2.6, '#f8fafc', '#a64526', 'bangunan'],
  ['Rumah Dinas (Gedung U)', 62, 1058, 169, 1121, 3.4, '#f8fafc', '#b34f2c', 'bangunan'],
  ['Masjid Ibnu Sina (V)', 62, 1147, 273, 1284, 5.2, '#f8fafc', '#15803d', 'masjid'],
  ['Masjid Al-Muhtar (W)', 1267, 669, 1460, 793, 5.2, '#f8fafc', '#15803d', 'masjid'],
  ['WC 4 Unit Timur', 1557, 635, 1590, 772, 2.8, '#f8fafc', '#a64526', 'bangunan'],
  ['Gerbang Utama', 434, 985, 512, 998, 3.6, '#0d513d', '#0d513d', 'gerbang'],
  ['Gerbang Barat', 36, 834, 117, 876, 3.2, '#0d513d', '#0d513d', 'gerbang']
];

const OBJEK_AWAL = [
  { id: 'gz-1', jenis: 'gazebo', x: 310, y: 235, rotasi: 0, skala: 1, warna: '#e06d2c', catatan: 'Gazebo Taman Literasi Barat' },
  { id: 'gz-2', jenis: 'gazebo', x: 392, y: 235, rotasi: 0, skala: 1, warna: '#e06d2c', catatan: 'Gazebo Taman Literasi Timur' },
  { id: 'gz-3', jenis: 'gazebo', x: 750, y: 248, rotasi: 0, skala: 0.9, warna: '#e06d2c', catatan: 'Gazebo utara Gedung C' },
  { id: 'gz-4', jenis: 'gazebo', x: 1122, y: 310, rotasi: 0, skala: 1, warna: '#e06d2c', catatan: 'Gazebo barat laut Lapang Rumput' },
  { id: 'gz-5', jenis: 'gazebo', x: 1218, y: 310, rotasi: 0, skala: 1, warna: '#e06d2c', catatan: 'Gazebo utara Lapang Rumput' },
  { id: 'gz-6', jenis: 'gazebo', x: 1365, y: 332, rotasi: 0, skala: 1, warna: '#e06d2c', catatan: 'Gazebo timur Lapang Rumput' },
  { id: 'gz-7', jenis: 'gazebo', x: 1435, y: 332, rotasi: 0, skala: 1, warna: '#e06d2c', catatan: 'Gazebo dekat Gedung E' },
  { id: 'gz-8', jenis: 'gazebo', x: 1568, y: 506, rotasi: 0, skala: 1, warna: '#e06d2c', catatan: 'Gazebo selatan Gedung E' },
  { id: 'gz-9', jenis: 'gazebo', x: 928, y: 748, rotasi: 0, skala: 1, warna: '#e06d2c', catatan: 'Gazebo selatan Gedung B (1)' },
  { id: 'gz-10', jenis: 'gazebo', x: 1012, y: 748, rotasi: 0, skala: 1, warna: '#e06d2c', catatan: 'Gazebo selatan Gedung B (2)' },
  { id: 'gz-11', jenis: 'gazebo', x: 1102, y: 748, rotasi: 0, skala: 1, warna: '#e06d2c', catatan: 'Gazebo selatan Gedung B (3)' },
  { id: 'bendera-1', jenis: 'bendera', x: 562, y: 474, rotasi: 0, skala: 1, warna: '#e5e7eb', catatan: 'Tiang Bendera Lapangan Upacara' },
  { id: 'ph-1', jenis: 'pohon', x: 120, y: 18, rotasi: 0, skala: 1.1, warna: '#3a7d34', catatan: 'Taman Belakang' },
  { id: 'ph-2', jenis: 'pohon', x: 420, y: 18, rotasi: 0, skala: 1.0, warna: '#2f6e2d', catatan: '' },
  { id: 'ph-3', jenis: 'pohon', x: 760, y: 18, rotasi: 0, skala: 1.15, warna: '#3a7d34', catatan: '' },
  { id: 'ph-4', jenis: 'pohon', x: 1140, y: 18, rotasi: 0, skala: 1.1, warna: '#2f6e2d', catatan: '' },
  { id: 'ph-5', jenis: 'pohon', x: 1500, y: 18, rotasi: 0, skala: 1.05, warna: '#3a7d34', catatan: '' },
  { id: 'ph-6', jenis: 'pohon', x: 340, y: 312, rotasi: 0, skala: 0.9, warna: '#43893b', catatan: 'Taman Literasi' },
  { id: 'ph-7', jenis: 'pohon', x: 340, y: 600, rotasi: 0, skala: 0.85, warna: '#3a7d34', catatan: 'Taman Tengah' },
  { id: 'ph-8', jenis: 'pohon', x: 340, y: 712, rotasi: 0, skala: 0.85, warna: '#2f6e2d', catatan: 'Taman Tengah' },
  { id: 'ph-9', jenis: 'pohon', x: 1275, y: 372, rotasi: 0, skala: 0.95, warna: '#3a7d34', catatan: 'Lapang Rumput' },
  { id: 'ph-10', jenis: 'pohon', x: 1710, y: 605, rotasi: 0, skala: 0.9, warna: '#43893b', catatan: 'Sisi Kolam' },
  { id: 'ph-11', jenis: 'pohon', x: 315, y: 1180, rotasi: 0, skala: 1.1, warna: '#2f6e2d', catatan: 'Halaman Masjid Ibnu Sina' },
  { id: 'ph-12', jenis: 'pohon', x: 1360, y: 900, rotasi: 0, skala: 1.15, warna: '#3a7d34', catatan: 'Halaman Tenggara' },
  { id: 'ph-13', jenis: 'pohon', x: 1620, y: 900, rotasi: 0, skala: 1.1, warna: '#2f6e2d', catatan: '' },
  { id: 'mb-1', jenis: 'mobil', x: 520, y: 785, rotasi: 0, skala: 1, warna: '#e2e8f0', catatan: 'Parkir Mobil' },
  { id: 'mb-2', jenis: 'mobil', x: 595, y: 785, rotasi: 0, skala: 1, warna: '#1e3a8a', catatan: 'Parkir Mobil' },
  { id: 'mb-3', jenis: 'mobil', x: 670, y: 785, rotasi: 0, skala: 1, warna: '#b91c1c', catatan: 'Parkir Mobil' },
  { id: 'mt-1', jenis: 'motor', x: 690, y: 966, rotasi: 0, skala: 1, warna: '#334155', catatan: 'Parkir Motor Guru' },
  { id: 'mt-2', jenis: 'motor', x: 740, y: 966, rotasi: 0, skala: 1, warna: '#0f766e', catatan: 'Parkir Motor Guru' },
  { id: 'mt-3', jenis: 'motor', x: 160, y: 966, rotasi: 0, skala: 1, warna: '#1d4ed8', catatan: 'Parkir Motor Siswa' },
  { id: 'lp-1', jenis: 'tiang_lampu', x: 560, y: 562, rotasi: 0, skala: 1, warna: '#334155', catatan: 'Lampu jalur utama' },
  { id: 'lp-2', jenis: 'tiang_lampu', x: 850, y: 562, rotasi: 0, skala: 1, warna: '#334155', catatan: '' },
  { id: 'lp-3', jenis: 'tiang_lampu', x: 560, y: 922, rotasi: 0, skala: 1, warna: '#334155', catatan: 'Dekat Gerbang Utama' },
  { id: 'bg-1', jenis: 'bangku', x: 340, y: 348, rotasi: 0, skala: 1, warna: '#92400e', catatan: 'Bangku Taman Literasi' },
  { id: 'ts-1', jenis: 'tempat_sampah', x: 635, y: 566, rotasi: 0, skala: 1, warna: '#15803d', catatan: 'Tempat sampah terpilah' }
];

const POI_AWAL = [
  { id: 'poi-gerbang', nama: 'Gerbang Utama', kategori: 'Akses', x: 473, y: 992, aras: 1, catatan: 'Akses utama masuk & keluar kendaraan' },
  { id: 'poi-uks', nama: 'UKS', kategori: 'Layanan', x: 76, y: 686, aras: 1, catatan: 'Unit Kesehatan Sekolah (Gedung P)' },
  { id: 'poi-guru', nama: 'Ruang Guru & TU', kategori: 'Admin', x: 650, y: 655, aras: 1, catatan: 'Pusat administrasi & Lobi Gedung A' },
  { id: 'poi-koperasi', nama: 'Koperasi Sekolah', kategori: 'Fasilitas', x: 330, y: 938, aras: 1, catatan: 'Gedung R' },
  { id: 'poi-parkir', nama: 'Parkir Mobil', kategori: 'Parkir', x: 643, y: 830, aras: 1, catatan: 'Area parkir tamu & GTK' },
  { id: 'poi-masjid1', nama: 'Masjid Al-Muhtar', kategori: 'Ibadah', x: 1364, y: 730, aras: 1, catatan: 'Masjid utama area timur (Gedung W)' },
  { id: 'poi-masjid2', nama: 'Masjid Ibnu Sina', kategori: 'Ibadah', x: 168, y: 1215, aras: 1, catatan: 'Masjid area selatan (Gedung V)' },
  { id: 'poi-kumpul1', nama: 'Titik Kumpul 1 (Lap. Upacara)', kategori: 'Evakuasi', x: 808, y: 474, aras: 1, catatan: 'Titik kumpul utama tengah sekolah' },
  { id: 'poi-kumpul2', nama: 'Titik Kumpul 2 (Lap. Rumput)', kategori: 'Evakuasi', x: 1287, y: 372, aras: 1, catatan: 'Titik kumpul area timur' },
  { id: 'poi-kumpul3', nama: 'Titik Kumpul 3 (Parkir Mobil)', kategori: 'Evakuasi', x: 643, y: 830, aras: 1, catatan: 'Titik kumpul area depan/selatan' }
];

const UTILITAS_JALUR_AWAL = [
  { id: 'el-1', jenis: 'listrik', nama: 'Listrik Utama A-B-C-G', aras: 1, warna: '#facc15', tebal: 'sedang', pts: [[540, 965, 1], [540, 680, 1], [720, 680, 1], [720, 560, 1], [960, 560, 1], [960, 290, 1], [1340, 290, 1]], catatan: 'Jalur utama listrik ke Gedung A, B, C, dan G.', cekTerakhir: '2026-12-01' },
  { id: 'el-2', jenis: 'listrik', nama: 'Cabang Listrik O-Q', aras: 1, warna: '#f59e0b', tebal: 'sedang', pts: [[540, 680, 1], [290, 680, 1], [290, 845, 1], [160, 845, 1]], catatan: 'Cabang listrik ke Gedung O dan Gedung Q.', cekTerakhir: '2026-12-01' },
  { id: 'air-1', jenis: 'air', nama: 'Pipa Air Utama Utara', aras: 1, warna: '#0ea5e9', tebal: 'sedang', pts: [[1720, 685, 1], [1565, 685, 1], [1460, 490, 1], [930, 320, 1], [820, 210, 1], [325, 115, 1]], catatan: 'Pipa utama air bersih ke WC Gedung D, C, H, dan K.', cekTerakhir: '2026-11-25' },
  { id: 'air-2', jenis: 'air', nama: 'Distribusi Air Masjid-A-B', aras: 1, warna: '#0284c7', tebal: 'sedang', pts: [[1565, 685, 1], [1128, 650, 1], [800, 650, 1], [448, 650, 1]], catatan: 'Distribusi air ke Masjid Al-Muhtar, WC Gedung B, dan Gedung A.', cekTerakhir: '2026-11-25' },
  { id: 'net-1', jenis: 'internet', nama: 'FO TU ke Lab Komputer', aras: 1, warna: '#a855f7', tebal: 'tipis', pts: [[720, 650, 1], [560, 650, 1], [560, 560, 1], [280, 560, 1], [280, 848, 1]], catatan: 'Kabel Fiber Optik dari Ruang TU ke Lab. Komputer 1-3.', cekTerakhir: '2026-12-10' },
  { id: 'net-2', jenis: 'internet', nama: 'Backbone FO C-H-G', aras: 1, warna: '#06b6d4', tebal: 'tipis', pts: [[720, 650, 1], [880, 560, 1], [880, 290, 1], [880, 200, 1], [1360, 200, 1]], catatan: 'Backbone FO ke Gedung C, Lab. Gedung H, dan Gedung G.', cekTerakhir: '2026-12-10' }
];

const UTILITAS_TITIK_AWAL = [
  { id: 'ut-mcb1', jenis: 'listrik', nama: 'Panel MCB Utama', x: 542, y: 952, aras: 1, catatan: 'Panel induk dekat Pos Satpam', cekTerakhir: '2026-12-01' },
  { id: 'ut-mcb2', jenis: 'listrik', nama: 'Sub Panel Gedung A', x: 720, y: 668, aras: 1, catatan: 'Distribusi administrasi', cekTerakhir: '2026-12-01' },
  { id: 'ut-tnd1', jenis: 'air', nama: 'Tandon & Pompa Utama', x: 1642, y: 685, aras: 1, catatan: 'Area pompa dekat Kolam', cekTerakhir: '2026-11-25' },
  { id: 'ut-krn1', jenis: 'air', nama: 'Kran Utama WC D', x: 1460, y: 495, aras: 1, catatan: 'Katup stop area timur', cekTerakhir: '2026-11-25' },
  { id: 'ut-rck1', jenis: 'internet', nama: 'Server / Rack Utama', x: 720, y: 642, aras: 1, catatan: 'Rack FO di Ruang TU', cekTerakhir: '2026-12-10' },
  { id: 'ut-ap1', jenis: 'internet', nama: 'Access Point Gedung C', x: 880, y: 295, aras: 2, catatan: 'Wi-Fi lantai 2 Gedung C', cekTerakhir: '2026-12-10' },
  { id: 'ut-ap2', jenis: 'internet', nama: 'Switch Lab Komp', x: 245, y: 848, aras: 1, catatan: 'Gedung Q', cekTerakhir: '2026-12-10' }
];

const CCTV_AWAL = [
  { id: 'cctv-1', nama: 'CCTV Gerbang Utama', x: 515, y: 970, aras: 1, arahDeg: 205, jangkauan: 9, sudutFOV: 65, status: 'Aktif', catatan: 'Pantau masuk-keluar gerbang utama', cekTerakhir: '2026-12-15' },
  { id: 'cctv-2', nama: 'CCTV Parkir Mobil', x: 640, y: 690, aras: 1, arahDeg: 90, jangkauan: 12, sudutFOV: 70, status: 'Aktif', catatan: 'Pantau halaman parkir mobil & lobi', cekTerakhir: '2026-12-15' },
  { id: 'cctv-3', nama: 'CCTV Lapangan Upacara', x: 808, y: 318, aras: 2, arahDeg: 90, jangkauan: 14, sudutFOV: 75, status: 'Aktif', catatan: 'Dipasang di koridor Gedung C Lt.2', cekTerakhir: '2026-12-10' },
  { id: 'cctv-4', nama: 'CCTV Gerbang Barat', x: 118, y: 830, aras: 1, arahDeg: 180, jangkauan: 8, sudutFOV: 60, status: 'Perlu Cek', catatan: 'Kadang buram saat hujan deras', cekTerakhir: '2026-11-20' },
  { id: 'cctv-5', nama: 'CCTV Masjid Al-Muhtar', x: 1265, y: 660, aras: 1, arahDeg: 330, jangkauan: 10, sudutFOV: 65, status: 'Aktif', catatan: 'Pantau halaman masjid & Gedung D', cekTerakhir: '2026-12-12' }
];

const K3_AWAL = [
  { id: 'k3-apar1', jenis: 'apar', nama: 'APAR Lobi Gedung A', x: 650, y: 668, aras: 1, status: 'Aktif', catatan: 'APAR Powder 3 kg — tekanan normal', cekTerakhir: '2026-12-05' },
  { id: 'k3-apar2', jenis: 'apar', nama: 'APAR Lab. Kimia', x: 746, y: 230, aras: 1, status: 'Aktif', catatan: 'APAR CO2 5 kg dekat pintu Lab. Kimia', cekTerakhir: '2026-12-05' },
  { id: 'k3-apar3', jenis: 'apar', nama: 'APAR Lab. Komputer Q', x: 235, y: 812, aras: 1, status: 'Perlu Cek', catatan: 'Jadwal cek ulang bulan depan', cekTerakhir: '2026-11-01' },
  { id: 'k3-hyd1', jenis: 'hydrant', nama: 'Hydrant Halaman Depan', x: 855, y: 560, aras: 1, status: 'Aktif', catatan: 'Sisi tenggara Lapangan Upacara', cekTerakhir: '2026-12-01' },
  { id: 'k3-p3k1', jenis: 'p3k', nama: 'Kotak P3K UKS', x: 112, y: 686, aras: 1, status: 'Aktif', catatan: 'Stok obat & perban lengkap', cekTerakhir: '2026-12-18' },
  { id: 'k3-gen1', jenis: 'genset', nama: 'Ruang Genset Cadangan', x: 10, y: 936, aras: 1, status: 'Aktif', catatan: 'Dekat Gudang Gedung S', cekTerakhir: '2026-12-02' },
  { id: 'k3-bh1', jenis: 'titik_bahaya', nama: 'Bahaya: Tepi Kolam', x: 1730, y: 632, aras: 1, status: 'Waspada', catatan: 'Permukaan tepi kolam licin saat hujan', cekTerakhir: '2026-12-08' },
  { id: 'k3-bh2', jenis: 'titik_bahaya', nama: 'Bahaya: Tegangan Listrik', x: 542, y: 970, aras: 1, status: 'Waspada', catatan: 'Panel MCB utama bertegangan tinggi', cekTerakhir: '2026-12-08' }
];

const LALUAN_AWAL = [
  { blok: 'gedung-j', tujuan: 'Titik Kumpul 1 (Lapangan Upacara)', aras: [1], pts: [[510, 148, 1], [510, 250, 1], [472, 250, 1], [472, 474, 1], [808, 474, 1]] },
  { blok: 'gedung-i', tujuan: 'Titik Kumpul 1 (Lapangan Upacara)', aras: [1], pts: [[715, 148, 1], [715, 168, 1], [472, 168, 1], [472, 474, 1], [808, 474, 1]] },
  { blok: 'gedung-k', tujuan: 'Titik Kumpul 1 (Lapangan Upacara)', aras: [1], pts: [[240, 148, 1], [462, 148, 1], [462, 474, 1], [808, 474, 1]] },
  { blok: 'gedung-l', tujuan: 'Titik Kumpul 1 (Lapangan Upacara)', aras: [1], pts: [[120, 148, 1], [462, 148, 1], [462, 474, 1], [808, 474, 1]] },
  { blok: 'gedung-h', tujuan: 'Titik Kumpul 1 (Lapangan Upacara)', aras: [1], pts: [[840, 232, 1], [1030, 232, 1], [1030, 385, 1], [808, 474, 1]] },
  { blok: 'gedung-c', tujuan: 'Titik Kumpul 1 (Lapangan Upacara)', aras: [1, 2], pts: [[720, 322, 2], [922, 322, 2], [922, 322, 1], [922, 415, 1], [808, 474, 1]] },
  { blok: 'gedung-b', tujuan: 'Titik Kumpul 1 (Lapangan Upacara)', aras: [1, 2], pts: [[1020, 675, 2], [1122, 675, 2], [1122, 675, 1], [950, 565, 1], [808, 474, 1]] },
  { blok: 'gedung-g', tujuan: 'Titik Kumpul 2 (Lapang Rumput)', aras: [1, 2, 3], pts: [[1430, 236, 3], [1334, 236, 3], [1334, 236, 2], [1334, 236, 1], [1287, 372, 1]] },
  { blok: 'gedung-g-timur', tujuan: 'Titik Kumpul 2 (Lapang Rumput)', aras: [1], pts: [[1610, 236, 1], [1460, 312, 1], [1287, 372, 1]] },
  { blok: 'gedung-f', tujuan: 'Titik Kumpul 2 (Lapang Rumput)', aras: [1], pts: [[1735, 390, 1], [1500, 390, 1], [1287, 372, 1]] },
  { blok: 'gedung-f-sudut', tujuan: 'Titik Kumpul 2 (Lapang Rumput)', aras: [1], pts: [[1662, 470, 1], [1470, 420, 1], [1287, 372, 1]] },
  { blok: 'gedung-e', tujuan: 'Titik Kumpul 2 (Lapang Rumput)', aras: [1, 2], pts: [[1500, 386, 2], [1500, 386, 1], [1287, 372, 1]] },
  { blok: 'gedung-d', tujuan: 'Titik Kumpul 2 (Lapang Rumput)', aras: [1, 2], pts: [[1300, 440, 2], [1150, 440, 2], [1150, 440, 1], [1287, 372, 1]] },
  { blok: 'gedung-a', tujuan: 'Titik Kumpul 3 (Parkir Mobil)', aras: [1, 2], pts: [[640, 675, 2], [476, 675, 2], [476, 675, 1], [476, 800, 1], [643, 830, 1]] },
  { blok: 'gedung-o', tujuan: 'Titik Kumpul 3 (Parkir Mobil)', aras: [1, 2], pts: [[295, 650, 2], [295, 570, 2], [295, 570, 1], [420, 740, 1], [643, 830, 1]] },
  { blok: 'gedung-p', tujuan: 'Titik Kumpul 3 (Parkir Mobil)', aras: [1], pts: [[126, 650, 1], [400, 750, 1], [643, 830, 1]] },
  { blok: 'gedung-q', tujuan: 'Titik Kumpul 3 (Parkir Mobil)', aras: [1], pts: [[260, 810, 1], [450, 810, 1], [643, 830, 1]] },
  { blok: 'gedung-r', tujuan: 'Titik Kumpul 3 (Parkir Mobil)', aras: [1], pts: [[330, 910, 1], [470, 870, 1], [643, 830, 1]] },
  { blok: 'gedung-x', tujuan: 'Titik Kumpul 3 (Parkir Mobil)', aras: [1], pts: [[1020, 920, 1], [860, 860, 1], [643, 830, 1]] }
];

const ALIAS_NAMA_SARPRAS = {
  mesjidibnusina: 'Masjid Ibnu Sina (V)', masjidibnusina: 'Masjid Ibnu Sina (V)',
  masjidalmuhtar: 'Masjid Al-Muhtar (W)', masjidalmuchtar: 'Masjid Al-Muhtar (W)',
  tamanterbukahijau: 'Lapang Rumput', lapangbasket: 'Lapang Rumput', lapangfutsal: 'Lapang Rumput',
  aula: 'Aula (Gedung N)', gor: 'GOR (Gedung M)', gudang: 'Gudang (Gedung S)',
  ekskantin: 'Eks Kantin (Gedung T)', rikasmanti: 'R. IKA SMANTIE', rikasmantie: 'R. IKA SMANTIE',
  perpustakaan: 'Perpustakaan (Lt. 1)', l2: 'Perpustakaan (Lt. 2)', labkom4: 'Lab. Kom 4',
  '10a': '10 A', '10b': '10 B', '10c': '10 C', '10d': '10 D', '10e': '10 E', '10f': '10 F',
  '10g': '10 G', '10h': '10 H', '10i': '10 I', '10j': '10 J', '10k': '10 K', '10l': '10 L',
  '12i': '12 I', '12j': '12 J', rkasek: 'R. Kasek', rwaksek: 'R. Waksek', rtu: 'R. TU',
  rkesiswaan: 'R. Kesiswaan', rguruperempuan: 'R. Guru Perempuan', rgurulakilaki: 'R. Guru Laki-laki',
  rpertemuan: 'R. Pertemuan', rkesenian: 'R. Kesenian', rpadus: 'R. Padus',
  labkimia: 'Lab. Kimia', labbiologi: 'Lab. Biologi', labfisika: 'Lab. Fisika',
  labkomp1: 'Lab. Komp 1', labkomp2: 'Lab. Komp 2', labkomp3: 'Lab. Komp 3',
  wc5: 'WC 5 (A2)', wc5unit: 'WC 5 Unit', wc4unit: 'WC 4 Unit (F)',
  wc7unit: 'WC 7 Unit', wc8unit: 'WC 8 Unit', wc12unit: 'WC 12 Unit'
};

const FLAT_AREA_TYPES = new Set(['taman', 'lapangan', 'parkir', 'jalan', 'kolam']);
const FLAT_AREA_KEYWORDS = /taman|lapang|parkir|halaman|koridor|lorong|jalan|kolam|saluran|parit|gerbang|area|teras|selasar|teater/i;

const clone = (o) => JSON.parse(JSON.stringify(o));
const normName = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
const round2 = (n) => Math.round(Number(n || 0) * 100) / 100;

function getTodayWibISO() {
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  } catch {
    return new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 10);
  }
}

function cariWaliKelas(namaRuang) {
  if (WALI_KELAS_DEFAULT[namaRuang]) return WALI_KELAS_DEFAULT[namaRuang];
  const target = String(namaRuang || '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^XII/, '12').replace(/^XI/, '11').replace(/^X/, '10');
  if (!target) return '';
  for (const [k, v] of Object.entries(WALI_KELAS_DEFAULT)) {
    if (k.toUpperCase().replace(/[^A-Z0-9]/g, '') === target) return v;
  }
  return '';
}

// =============================================================================
// 2. SKEMA DATA TUNGGAL & MIGRASI OTOMATIS SATU KALI (r1,c1,r2,c2 -> x,z,w,d,h)
// =============================================================================
export function buildDefaultObjects() {
  const objects = [];

  // 1) Ruangan Gedung dari BLOK_AWAL
  BLOK_AWAL.forEach((blok) => {
    const arah = blok.arah || 'x';
    const tebalW = (blok.tebal || 56) * KONFIG_SEKOLAH.skala;
    blok.aras.forEach((lantaiArr, lIdx) => {
      const lantai = lIdx + 1;
      lantaiArr.forEach((r, rIdx) => {
        const [nama, x0, x1, subKat = 'khusus', warnaOverride = '', kondisi = 'Baik', catatan = ''] = r;
        const len = Math.max(0.6, (x1 - x0) * KONFIG_SEKOLAH.skala - 0.08);
        const cx = arah === 'x' ? ke3DX((x0 + x1) / 2) : ke3DX(blok.y);
        const cz = arah === 'x' ? ke3DZ(blok.y) : ke3DZ((x0 + x1) / 2);
        const katInfo = WARNA_KATEGORI[subKat] || WARNA_KATEGORI.khusus;
        objects.push({
          id: `${blok.id}-L${lantai}-R${rIdx}`,
          nama,
          kategori: 'bangunan',
          subKategori: subKat,
          bentuk: 'bangunan_3d',
          x: round2(cx),
          z: round2(cz),
          w: round2(arah === 'x' ? len : tebalW),
          d: round2(arah === 'x' ? tebalW : len),
          h: round2(KONFIG_SEKOLAH.tinggiLantai - 0.18),
          lantai,
          warna: warnaOverride || katInfo.warna,
          warnaDinding: blok.warnaDinding || KONFIG_SEKOLAH.warnaDindingDefault,
          warnaAtap: blok.warnaAtap || KONFIG_SEKOLAH.warnaAtapDefault,
          blokId: blok.id,
          blokNama: blok.nama,
          arah,
          petugas: '-',
          status: 'Belum',
          rotasi: 0,
          kondisi,
          catatan,
          wali: cariWaliKelas(nama),
          _source: 'blok'
        });
      });
    });
  });

  // 2) Bangunan & Area Lahan dari LAIN_AWAL
  LAIN_AWAL.forEach((item, idx) => {
    const [nama, x0, y0, x1, y1, tinggi, wDinding, wAtap, jenis] = item;
    const isFlat = FLAT_AREA_TYPES.has(jenis);
    const w = Math.max(0.5, (x1 - x0) * KONFIG_SEKOLAH.skala);
    const d = Math.max(0.5, (y1 - y0) * KONFIG_SEKOLAH.skala);
    objects.push({
      id: `lain-${idx}`,
      nama,
      kategori: isFlat ? 'fasilitas' : 'bangunan',
      jenisLain: jenis,
      bentuk: isFlat ? 'area_2d' : 'bangunan_3d',
      x: round2(ke3DX((x0 + x1) / 2)),
      z: round2(ke3DZ((y0 + y1) / 2)),
      w: round2(w),
      d: round2(d),
      h: round2(isFlat ? Math.max(0.14, tinggi) : Math.max(2.2, tinggi)),
      lantai: 1,
      warna: wDinding,
      warnaDinding: wDinding,
      warnaAtap: wAtap,
      petugas: '-',
      status: 'Belum',
      rotasi: 0,
      kondisi: 'Baik',
      catatan: '',
      _source: 'lain'
    });
  });

  return objects;
}

export function legacyGridToWorld(r1, c1, r2, c2) {
  const nc1 = Number(c1 ?? 0);
  const nr1 = Number(r1 ?? 0);
  const nc2 = Number(c2 ?? nc1 + 4);
  const nr2 = Number(r2 ?? nr1 + 2);
  // Peta grid lama: 72x66 untuk area sekolah inti, diperluas ke 120x90 untuk area baru
  const maxC = Math.max(nc2, 72);
  const maxR = Math.max(nr2, 66);
  const normSpanC = Math.max(72, Math.min(120, maxC));
  const normSpanR = Math.max(66, Math.min(90, maxR));
  const pxX = ((nc1 + nc2 + 1) / 2 / normSpanC) * KONFIG_SEKOLAH.lebarDenahPx;
  const pxY = ((nr1 + nr2 + 1) / 2 / normSpanR) * KONFIG_SEKOLAH.tinggiDenahPx;
  const w = Math.max(3.2, Math.min(26, ((nc2 - nc1 + 1) / 72) * WORLD_W));
  const d = Math.max(2.4, Math.min(22, ((nr2 - nr1 + 1) / 66) * WORLD_D));
  return {
    x: round2(Math.max(-WORLD_W / 2 - 12, Math.min(WORLD_W / 2 + 12, ke3DX(pxX)))),
    z: round2(Math.max(-WORLD_D / 2 - 10, Math.min(WORLD_D / 2 + 10, ke3DZ(pxY)))),
    w: round2(w),
    d: round2(d)
  };
}

function matchLegacyZoneToObjectName(zone) {
  const raw = String(zone?.name || zone?.nama || '').trim();
  const up = raw.toUpperCase();
  const r1 = Number(zone?.r1);
  const c1 = Number(zone?.c1);
  if (up === 'WC' && r1 === 54 && c1 === 25) return 'WC 2 (GTK)';
  if (up === 'WC' && r1 === 11) return 'WC (H1)';
  if (up === 'WC' && c1 === 12) return 'WC (R1)';
  if (up === 'WC' && c1 === 14) return 'WC (R2)';
  if (up === 'WC 2' && r1 === 38) return 'WC 2 Unit (B)';
  if (up === 'WC 2' && r1 === 36) return 'WC 2 (P)';
  if (up === 'WC 2 UNIT' && r1 === 27) return 'WC 2 Unit (A)';
  if (up === 'WC 2 UNIT' && r1 === 35 && c1 === 50) return 'WC (H2)';
  if (up === 'WC 2 UNIT' && r1 === 35 && c1 === 20) return 'WC Depan';
  const k = normName(raw);
  return ALIAS_NAMA_SARPRAS[k] || raw;
}

/**
 * Migrasi otomatis SATU KALI dari data lama (r1, c1, r2, c2) ke koordinat tunggal (x, z, w, d, h).
 * Mengembalikan objek unifiedMap yang siap disimpan di appState.unifiedMap.
 */
export function migrateLegacyZonesToUnified(zones = [], existingUnified = null, existingLayout3D = null, existingUtilityMap = null) {
  const base = (existingUnified && typeof existingUnified === 'object') ? clone(existingUnified) : {};
  const hasSavedObjects = Array.isArray(base.objects) && base.objects.length > 0;
  const alreadyMigrated = Boolean(hasSavedObjects && (base.migratedV2 !== false));

  if (alreadyMigrated) {
    // Pastikan semua field kanonis tetap valid tanpa pernah menimpa objek tersimpan ke BLOK_AWAL
    base.migratedV2 = true;
    base.schemaVersion = Number(base.schemaVersion || 2);
    base.decor = Array.isArray(base.decor) ? base.decor : clone(OBJEK_AWAL);
    base.grounds = Array.isArray(base.grounds) ? base.grounds : [];
    base.poi = Array.isArray(base.poi) ? base.poi : clone(POI_AWAL);
    base.cctv = Array.isArray(base.cctv) ? base.cctv : clone(CCTV_AWAL);
    base.k3 = Array.isArray(base.k3) ? base.k3 : clone(K3_AWAL);
    base.laluan = Array.isArray(base.laluan) ? base.laluan : clone(LALUAN_AWAL);
    base.bloks = (Array.isArray(base.bloks) && base.bloks.length > 0) ? base.bloks : clone(BLOK_AWAL);
    if (!base.utilityMap) {
      base.utilityMap = (existingUtilityMap && typeof existingUtilityMap === 'object')
        ? { jalur: existingUtilityMap.jalur || clone(UTILITAS_JALUR_AWAL), titik: existingUtilityMap.titik || clone(UTILITAS_TITIK_AWAL) }
        : { jalur: clone(UTILITAS_JALUR_AWAL), titik: clone(UTILITAS_TITIK_AWAL) };
    }
    return { unifiedMap: base, migratedCount: 0, didMigrate: false };
  }

  const objects = buildDefaultObjects();
  const objByNorm = new Map();
  objects.forEach((o) => {
    const k = normName(o.nama);
    if (!objByNorm.has(k)) objByNorm.set(k, o);
  });

  // Terapkan posisi lama dari layout3D bila ada
  const oldZonaPos = (existingLayout3D && existingLayout3D.ZONA_POS_3D) || {};
  const decor = (existingLayout3D && Array.isArray(existingLayout3D.OBJEK) && existingLayout3D.OBJEK.length)
    ? clone(existingLayout3D.OBJEK) : clone(OBJEK_AWAL);
  const cctv = (existingLayout3D && Array.isArray(existingLayout3D.CCTV) && existingLayout3D.CCTV.length)
    ? clone(existingLayout3D.CCTV) : clone(CCTV_AWAL);
  const k3 = (existingLayout3D && Array.isArray(existingLayout3D.K3) && existingLayout3D.K3.length)
    ? clone(existingLayout3D.K3) : clone(K3_AWAL);
  const poi = (existingLayout3D && Array.isArray(existingLayout3D.POI) && existingLayout3D.POI.length)
    ? clone(existingLayout3D.POI) : clone(POI_AWAL);
  const utilityMap = (existingUtilityMap && Array.isArray(existingUtilityMap.jalur) && existingUtilityMap.jalur.length)
    ? { jalur: clone(existingUtilityMap.jalur), titik: clone(existingUtilityMap.titik || UTILITAS_TITIK_AWAL) }
    : { jalur: clone(UTILITAS_JALUR_AWAL), titik: clone(UTILITAS_TITIK_AWAL) };

  let migratedCount = 0;
  let extraSlotIdx = 0;
  (Array.isArray(zones) ? zones : []).forEach((z) => {
    if (!z || !z.id) return;
    // Skip bila sudah punya koordinat tunggal v2 lengkap
    const hasV2 = Number.isFinite(Number(z.x)) && Number.isFinite(Number(z.z)) && Number(z.w) > 0 && Number(z.d) > 0;
    const targetName = matchLegacyZoneToObjectName(z);
    const matched = objByNorm.get(normName(targetName)) || objByNorm.get(normName(z.name));

    if (matched) {
      if (!hasV2) {
        z.x = matched.x;
        z.z = matched.z;
        z.w = matched.w;
        z.d = matched.d;
        z.h = matched.h;
        z.lantai = matched.lantai || 1;
        z.bentuk = matched.bentuk;
        z.kategori = z.kategori || (matched.bentuk === 'area_2d' ? 'kebersihan' : 'bangunan');
        z._migratedV2 = true;
        migratedCount++;
      }
      if (!matched.zoneId) matched.zoneId = z.id;
    } else if (!hasV2) {
      // Zona kustom lama (r1, c1, r2, c2) -> konversi otomatis ke koordinat tunggal (x, z, w, d)
      const savedPos = oldZonaPos[z.id];
      let coords;
      if (savedPos && Number.isFinite(Number(savedPos.x)) && Number.isFinite(Number(savedPos.y))) {
        const g = legacyGridToWorld(z.r1, z.c1, z.r2, z.c2);
        coords = { x: round2(ke3DX(Number(savedPos.x))), z: round2(ke3DZ(Number(savedPos.y))), w: g.w, d: g.d };
      } else if (Number.isFinite(Number(z.c1)) && Number.isFinite(Number(z.r1))) {
        coords = legacyGridToWorld(z.r1, z.c1, z.r2, z.c2);
      } else {
        coords = {
          x: round2(WORLD_W / 2 + 6 + (extraSlotIdx % 3) * 8),
          z: round2(-WORLD_D / 2 + 6 + Math.floor(extraSlotIdx / 3) * 7),
          w: 6,
          d: 4.5
        };
        extraSlotIdx++;
      }
      const isFlat = FLAT_AREA_KEYWORDS.test(String(z.name || ''));
      const bentuk = z.bentuk || (isFlat ? 'area_2d' : 'bangunan_3d');
      z.x = coords.x;
      z.z = coords.z;
      z.w = coords.w;
      z.d = coords.d;
      z.h = bentuk === 'area_2d' ? 0.25 : 2.8;
      z.lantai = Number(z.lantai || 1);
      z.bentuk = bentuk;
      z.kategori = z.kategori || 'kebersihan';
      z.rotasi = Number(savedPos?.rot || z.rotasi || 0);
      z._migratedV2 = true;
      migratedCount++;

      // Tambahkan juga ke daftar objects jika bukan duplikat ID
      if (!objects.some((o) => o.zoneId === z.id || o.id === z.id)) {
        objects.push({
          id: z.id,
          zoneId: z.id,
          nama: z.name,
          kategori: z.kategori,
          bentuk: z.bentuk,
          x: z.x,
          z: z.z,
          w: z.w,
          d: z.d,
          h: z.h,
          lantai: z.lantai,
          warna: z.warna || (isFlat ? '#10b981' : '#3b82f6'),
          petugas: '-',
          status: 'Belum',
          rotasi: z.rotasi || 0,
          kondisi: 'Baik',
          catatan: z.notes || '',
          _source: 'custom_zone'
        });
      }
    }
  });

  const unifiedMap = {
    schemaVersion: 2,
    migratedV2: true,
    migratedAt: new Date().toISOString(),
    _updatedAt: Date.now(),
    objects,
    bloks: clone(BLOK_AWAL),
    decor,
    poi,
    cctv,
    k3,
    laluan: clone(LALUAN_AWAL),
    utilityMap
  };

  return { unifiedMap, migratedCount, didMigrate: true };
}

// =============================================================================
// 3. HELPER TEKSTUR & SPRITE (RINGAN & TAJAM)
// =============================================================================
const texCache = new Map();

function getCachedTex(key, builder) {
  if (texCache.has(key)) return texCache.get(key);
  const t = builder();
  if (texCache.size > 260) {
    const oldest = texCache.keys().next().value;
    texCache.get(oldest)?.dispose?.();
    texCache.delete(oldest);
  }
  texCache.set(key, t);
  return t;
}

function buatTeksturDinding(nama, warnaPita, warnaDinding = '#f8fafc', kondisi = 'Baik') {
  const key = `w|${nama}|${warnaPita}|${warnaDinding}|${kondisi}`;
  return getCachedTex(key, () => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = warnaDinding;
    ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = KONFIG_SEKOLAH.warnaDindingBawah;
    ctx.fillRect(0, 86, 256, 42);
    ctx.fillStyle = '#525860';
    ctx.fillRect(0, 84, 256, 3);
    ctx.fillStyle = warnaPita || '#3b82f6';
    ctx.fillRect(0, 0, 256, 22);
    ctx.fillStyle = 'rgba(130,175,205,0.35)';
    ctx.strokeStyle = 'rgba(30,38,44,0.55)';
    ctx.lineWidth = 2;
    ctx.fillRect(14, 62, 50, 32);
    ctx.strokeRect(14, 62, 50, 32);
    ctx.fillRect(192, 62, 50, 32);
    ctx.strokeRect(192, 62, 50, 32);
    ctx.fillStyle = '#141c20';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const sz = nama.length > 14 ? 20 : nama.length > 9 ? 24 : 28;
    ctx.font = `800 ${sz}px Inter, Arial, sans-serif`;
    ctx.fillText(nama, 128, 43, 240);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  });
}

function buatTeksturDindingPolos(warnaAtas = '#f8fafc') {
  return getCachedTex(`wp|${warnaAtas}`, () => {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d');
    ctx.fillStyle = warnaAtas;
    ctx.fillRect(0, 0, 64, 43);
    ctx.fillStyle = KONFIG_SEKOLAH.warnaDindingBawah;
    ctx.fillRect(0, 43, 64, 21);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  });
}

function buatTeksturGenteng(warna = '#b34f2c') {
  return getCachedTex(`gt|${warna}`, () => {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = warna;
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = 'rgba(65,22,10,0.32)';
    ctx.lineWidth = 2;
    for (let y = 0; y < 128; y += 16) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(128, y);
      ctx.stroke();
      const off = (y / 16) % 2 === 0 ? 0 : 8;
      for (let x = off; x < 128; x += 16) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + 16);
        ctx.stroke();
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 3);
    return tex;
  });
}

function buatSpriteLabel(teks, warnaLatar = '#0f172a', warnaTeks = '#ffffff', skala = 0.8, subTeks = '') {
  const safeText = String(teks || '').trim();
  const safeSub = String(subTeks || '').trim();
  const c = document.createElement('canvas');
  const ctx = c.getContext('2d');
  ctx.font = '800 24px Inter, Arial, sans-serif';
  const w1 = ctx.measureText(safeText).width;
  ctx.font = '700 16px Inter, Arial, sans-serif';
  const w2 = safeSub ? ctx.measureText(safeSub).width : 0;
  c.width = Math.max(96, Math.min(512, Math.ceil(Math.max(w1, w2)) + 34));
  c.height = safeSub ? 64 : 44;

  ctx.fillStyle = warnaLatar;
  ctx.globalAlpha = 0.94;
  ctx.beginPath();
  ctx.roundRect(3, 3, c.width - 6, c.height - 6, 14);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = warnaTeks;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 22px Inter, Arial, sans-serif';
  ctx.fillText(safeText, c.width / 2, safeSub ? 23 : c.height / 2 + 1, c.width - 20);
  if (safeSub) {
    ctx.font = '700 15px Inter, Arial, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.fillText(safeSub, c.width / 2, 46, c.width - 20);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  mat.userData.disposeMap = true;
  const sp = new THREE.Sprite(mat);
  const worldH = (safeSub ? 1.95 : 1.4) * skala;
  sp.scale.set((c.width / c.height) * worldH, worldH, 1);
  sp.renderOrder = 32;
  return sp;
}

function buatSpriteIkon(simbol, warna = '#0f766e', skala = 0.85, border = '#ffffff') {
  const c = document.createElement('canvas');
  c.width = 96;
  c.height = 96;
  const ctx = c.getContext('2d');
  ctx.fillStyle = warna;
  ctx.beginPath();
  ctx.arc(48, 48, 40, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = border;
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 40px "Segoe UI Emoji", "Apple Color Emoji", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(simbol, 48, 50);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  mat.userData.disposeMap = true;
  const sp = new THREE.Sprite(mat);
  const s = 2.4 * skala;
  sp.scale.set(s, s, 1);
  sp.renderOrder = 30;
  return sp;
}

function clearGroup(g) {
  while (g.children.length > 0) {
    const ch = g.children[0];
    ch.traverse?.((node) => {
      if (node.geometry && !node.userData?.sharedGeo) node.geometry.dispose?.();
      if (node.material) {
        const mats = Array.isArray(node.material) ? node.material : [node.material];
        mats.forEach((m) => {
          if (m.userData?.disposeMap && m.map) m.map.dispose?.();
          m.dispose?.();
        });
      }
    });
    g.remove(ch);
  }
}

export const DEFAULT_PETUGAS_MAP_PERMISSIONS = {
  kebersihan: true, // terkunci selalu aktif
  air: true,        // Pipa Air
  sound: true,      // Kabel Sound
  k3: true,         // APAR / K3 / Titik Bahaya
  evakuasi: false,  // Jalur Evakuasi
  poi: false,       // Pin Lokasi (POI)
  listrik: false,   // Listrik & Panel MCB (incl. animasi aliran)
  internet: false,  // Internet / FO
  cctv: false,      // Lokasi & Kabel CCTV
  fovCctv: false,   // Area Pandang (FOV) CCTV (otomatis nonaktif jika cctv=false)
  updatedBy: '',
  updatedAt: ''
};

export function normalizePetugasPermissions(raw) {
  const src = (raw && typeof raw === 'object') ? raw : {};
  const cctvOn = Boolean(src.cctv);
  return {
    kebersihan: true,
    air: src.air !== undefined ? Boolean(src.air) : true,
    sound: src.sound !== undefined ? Boolean(src.sound) : true,
    k3: src.k3 !== undefined ? Boolean(src.k3) : true,
    evakuasi: Boolean(src.evakuasi),
    poi: Boolean(src.poi),
    listrik: Boolean(src.listrik),
    internet: Boolean(src.internet),
    cctv: cctvOn,
    fovCctv: cctvOn ? Boolean(src.fovCctv) : false,
    updatedBy: String(src.updatedBy || ''),
    updatedAt: String(src.updatedAt || '')
  };
}

/**
 * Sanitasi data peta sebelum masuk ke scene/raycast pada mode PETUGAS (fail-closed!).
 * Menghapus total data layer nonaktif & catatanInternal agar tidak bocor.
 */
export function sanitizeMapDataForRole(rawData, roleMode, perms) {
  if (!rawData || typeof rawData !== 'object') return rawData;
  if (roleMode === 'MANAGER') return rawData;
  const stripNotes = (item) => {
    if (!item || typeof item !== 'object') return item;
    const copy = clone(item);
    delete copy.catatanInternal;
    return copy;
  };
  // Mode PUBLIC: KHUSUS denah pembagian tugas petugas — nol utilitas sensitif, nol CCTV/K3/POI/evakuasi
  if (roleMode === 'PUBLIC') {
    return {
      ...rawData,
      objects: Array.isArray(rawData.objects) ? rawData.objects.map(stripNotes) : [],
      decor: Array.isArray(rawData.decor) ? rawData.decor.map(stripNotes) : [],
      utilityMap: { jalur: [], titik: [] },
      k3: [],
      cctv: [],
      poi: [],
      laluan: []
    };
  }
  const p = normalizePetugasPermissions(perms);
  const utilAllowed = new Set();
  if (p.air) utilAllowed.add('air');
  if (p.sound) utilAllowed.add('sound');
  if (p.listrik) utilAllowed.add('listrik');
  if (p.internet) utilAllowed.add('internet');
  if (p.cctv) utilAllowed.add('cctv_kabel');

  const rawUm = rawData.utilityMap || { jalur: [], titik: [] };
  return {
    ...rawData,
    objects: Array.isArray(rawData.objects) ? rawData.objects.map(stripNotes) : [],
    decor: Array.isArray(rawData.decor) ? rawData.decor.map(stripNotes) : [],
    utilityMap: {
      jalur: (Array.isArray(rawUm.jalur) ? rawUm.jalur : []).filter((u) => u && utilAllowed.has(u.jenis)).map(stripNotes),
      titik: (Array.isArray(rawUm.titik) ? rawUm.titik : []).filter((t) => t && utilAllowed.has(t.jenis)).map(stripNotes)
    },
    k3: p.k3 ? (Array.isArray(rawData.k3) ? rawData.k3.map(stripNotes) : []) : [],
    cctv: p.cctv ? (Array.isArray(rawData.cctv) ? rawData.cctv.map(stripNotes) : []) : [],
    poi: p.poi ? (Array.isArray(rawData.poi) ? rawData.poi.map(stripNotes) : []) : [],
    laluan: p.evakuasi ? (Array.isArray(rawData.laluan) ? clone(rawData.laluan) : []) : []
  };
}

// =============================================================================
// 4. KELAS ENGINE UTAMA (SINGLE CANVAS, DUAL CAMERA 2D/3D)
// =============================================================================
export class UnifiedMapEngine {
  constructor() {
    this.initialized = false;
    this.hostEl = null;
    this.canvas = null;
    this.tooltipEl = null;
    this.drawBadgeEl = null;
    this.renderer = null;
    this.scene = null;
    this.perspCam = null;
    this.orthoCam = null;
    this.activeCam = null;
    this.orbit2D = null;
    this.orbit3D = null;
    this.transform = null;
    this.resizeObserver = null;
    this.rafId = 0;
    this.hidden = false;
    this.lastFrameTime = 0;

    // Mode & State (fail-closed: default PETUGAS sampai parent konfirmasi Admin)
    this.viewMode = '2D'; // '2D' | '3D'
    this.toolMode = 'select'; // 'select' | 'translate' | 'scale' | 'rotate' | 'draw_area' | 'draw_building' | 'draw_utility'
    this.colorMode = 'STAFF'; // 'STAFF' | 'STATUS'
    this.roleMode = 'PETUGAS'; // FAIL-CLOSED default!
    this.petugasPermissions = normalizePetugasPermissions(null);
    this.petugasScope = 'MINE'; // 'MINE' | 'ALL'
    this.petugasStatusFilter = 'ALL'; // 'ALL' | 'Belum' | 'Proses' | 'Sudah' | 'Badal' | 'Kendala'
    this.activeFloor = 0; // 0 = semua
    this.snapToGrid = true;
    this.gridStep = 1.0;
    this.xray = false;
    this.evacuation = false;
    this.exploded = false;
    this.themeMode = 'light'; // 'light' | 'dark' | 'ghibli'
    this.visualTheme = 'STANDARD'; // 'STANDARD' | 'DARK' | 'GHIBLI'
    this.toonGradientMap = null;
    this.ghibliOutlines = [];
    this.sunHour = 10; // 6..22 (WIB)
    this.hemiLight = null;
    this.sunLight = null;
    this.rimLight = null;
    this.grassMat = null;
    this.yardMat = null;
    this.pagarMat = null;
    this.capMat = null;
    this.fenceEdgeMat = null;
    this.lastCompassDeg = null;
    this.orthoTransition = null;
    this.badalRings = [];
    this.nightGlowMats = [];
    this.kiosk = {
      active: false,
      mode: 'auto',      // 'auto' | 'orbit' | 'tour' | 'still'
      phase: 'orbit',    // 'orbit' | 'dive_in' | 'tour' | 'pull_back'
      paused: false,
      speed: 1,
      manualPauseUntil: 0,
      orbitYaw: -0.22,
      orbitElev: 0.68,
      orbitDist: 102,
      orbitStartAt: 0,
      spotlightIdx: 0,
      spotlightTimer: 0,
      tourStops: [],
      tourCurve: null,
      tourProgress: 0,
      tourStopIdx: 0,
      tourDwell: 0,
      tourStopTs: [],
      tourDuration: 36,
      transT: 0,
      transFromPos: null,
      transFromTgt: null,
      transFromFov: 40,
      lastEmitAt: 0,
      lastSpotlightId: ''
    };

    this.layers = {
      bangunan3d: true,
      area2d: true,
      labels: true,
      grid: true,
      decor: true,
      listrik: false,
      air: false,
      internet: false,
      cctv_kabel: false,
      sound: false,
      cctv: false,
      fovCctv: false,
      k3: false,
      poi: false
    };

    // Data referensi
    this.rawData = null; // data asli dari parent (untuk Manager)
    this.data = null;    // data tersanitasi sesuai peran & izin (untuk scene/raycast)
    this.zoneLookup = new Map(); // zoneId -> enriched zone info from SIM SARPRAS
    this.callbacks = {};

    // Selection & interaction
    this.selectedId = '';
    this.selectedMeta = null;
    this.pickables = [];
    this.meshById = new Map();
    this.decorMeshById = new Map();
    this.overlayByObjId = new Map();
    this.labelSprites = [];
    this.evacArrows = [];
    this.elecDots = [];
    this.camTransition = null;
    this.isDrawingBox = false;
    this.drawStart = null;
    this.drawPreviewMesh = null;
    this.pointerDownClient = { x: 0, y: 0 };
    this.utilityDraw = null; // { jenis, nama, warna, tebal, aras, pts: [] }
    this.sikuOtomatis = true;
    this.isTouchDevice = window.matchMedia ? window.matchMedia('(pointer: coarse)').matches : false;
    this.isLowSpec = document.documentElement.classList.contains('low-spec-device');
    this.isLowTierGpu = false;
    this.gpuRendererName = '';
    this.needsRender = true;
    this.renderCount = 0;
    this.contextLost = false;
    this.contextLostEl = null;
    this.lastRenderAt = 0;
    this.lastInteractAt = 0;
    this.raycaster = new THREE.Raycaster();
    this.groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this.boundResize = () => this.resize();
    this.boundKeyDown = (e) => this.handleKeyDown(e);

    // Scene groups
    this.gGround = new THREE.Group();
    this.gGrid = null;
    this.gBuildings = new THREE.Group();
    this.gRoofs = new THREE.Group();
    this.gAreas2D = new THREE.Group();
    this.gOverlays = new THREE.Group();
    this.gLabels = new THREE.Group();
    this.gDecor = new THREE.Group();
    this.gUtils = {
      listrik: new THREE.Group(),
      air: new THREE.Group(),
      internet: new THREE.Group(),
      cctv_kabel: new THREE.Group(),
      sound: new THREE.Group()
    };
    this.gUtilPreview = new THREE.Group();
    this.gCctv = new THREE.Group();
    this.gK3 = new THREE.Group();
    this.gPoi = new THREE.Group();
    this.gEvac = new THREE.Group();
    this.gExplodeGuides = new THREE.Group();
    this.gBadalPulses = new THREE.Group();
    this.gSelection = new THREE.Group();
    this.gDrawPreview = new THREE.Group();
    this.xrayMats = [];
    this.orthoHalfH = 44;
  }

  init(hostEl, options = {}) {
    if (!hostEl) return this;
    this.callbacks = { ...this.callbacks, ...(options.callbacks || {}) };

    if (!this.initialized) {
      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(KONFIG_SEKOLAH.warnaLangit);
      this.scene.fog = new THREE.Fog('#d9eefc', 220, 460);

      this.canvas = document.createElement('canvas');
      this.canvas.id = 'unified-three-canvas';
      this.canvas.style.cssText = 'display:block;width:100%;height:100%;touch-action:none;outline:none;user-select:none;-webkit-user-select:none;';

      this.isLowSpec = document.documentElement.classList.contains('low-spec-device');
      this.renderer = new THREE.WebGLRenderer({
        canvas: this.canvas,
        antialias: !this.isLowSpec,
        alpha: false,
        preserveDrawingBuffer: false,
        powerPreference: this.isLowSpec ? 'low-power' : 'high-performance'
      });

      // Deteksi GPU low-tier (PowerVR / Mali-4 / Mali-T / Adreno 3-5 / IMG / SwiftShader)
      try {
        const gl = this.renderer.getContext();
        if (gl) {
          const dbg = gl.getExtension('WEBGL_debug_renderer_info');
          const rName = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
          this.gpuRendererName = String(rName || '');
          this.isLowTierGpu = /PowerVR|Mali-4|Mali-T|Adreno\s*\(TM\)\s*[345]|SwiftShader|IMG/i.test(this.gpuRendererName);
          let manualLowSpec = null;
          try { manualLowSpec = localStorage.getItem('sim_sarpras_low_spec'); } catch {}
          if (this.isLowTierGpu && manualLowSpec !== '0' && !this.isLowSpec) {
            this.isLowSpec = true;
            document.documentElement.classList.add('low-spec-device');
          }
        }
      } catch {}

      this.renderer.setPixelRatio(this.getTargetPixelRatio());
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;
      this.renderer.toneMapping = this.isLowSpec ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.06;
      this.renderer.shadowMap.enabled = !this.isLowSpec;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

      // Proteksi WebGL Context Loss (penting untuk tablet RAM kecil / GPU PowerVR)
      this.canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
        this.contextLost = true;
        this.showContextLostBanner(true);
      }, false);
      this.canvas.addEventListener('webglcontextrestored', () => {
        this.contextLost = false;
        this.showContextLostBanner(false);
        this.rebuildAll();
        this.requestRender();
      }, false);

      // Dual Cameras
      this.perspCam = new THREE.PerspectiveCamera(40, 1.4, 0.5, 580);
      this.perspCam.position.set(-14, 72, 78);

      this.orthoCam = new THREE.OrthographicCamera(-60, 60, 44, -44, 0.5, 400);
      this.orthoCam.position.set(0, 140, 0.001); // tiny Z epsilon keeps north-up exact
      this.orthoCam.up.set(0, 0, -1);
      this.orthoCam.lookAt(0, 0, 0);

      this.activeCam = this.viewMode === '2D' ? this.orthoCam : this.perspCam;

      // Lighting
      this.hemiLight = new THREE.HemisphereLight('#f4faff', '#638f47', 1.25);
      this.scene.add(this.hemiLight);
      const sun = new THREE.DirectionalLight('#fff6e5', 1.28);
      sun.position.set(48, 86, 56);
      sun.castShadow = true;
      sun.shadow.mapSize.set(this.isTouchDevice ? 1024 : 2048, this.isTouchDevice ? 1024 : 2048);
      sun.shadow.camera.near = 10;
      sun.shadow.camera.far = 230;
      const sb = 78;
      sun.shadow.camera.left = -sb;
      sun.shadow.camera.right = sb;
      sun.shadow.camera.top = sb;
      sun.shadow.camera.bottom = -sb;
      sun.shadow.bias = -0.0006;
      this.sunLight = sun;
      this.scene.add(sun);

      this.rimLight = new THREE.DirectionalLight('#c4e0ff', 0.42);
      this.rimLight.position.set(-55, 36, -50);
      this.scene.add(this.rimLight);

      // Add groups
      this.scene.add(
        this.gGround, this.gExplodeGuides, this.gBadalPulses, this.gBuildings, this.gRoofs, this.gAreas2D, this.gOverlays,
        this.gDecor,
        this.gUtils.listrik, this.gUtils.air, this.gUtils.internet, this.gUtils.cctv_kabel, this.gUtils.sound,
        this.gUtilPreview, this.gCctv, this.gK3, this.gPoi, this.gEvac,
        this.gSelection, this.gDrawPreview, this.gLabels
      );

      // Dual OrbitControls (satu khusus 2D Orthographic, satu khusus 3D Perspective)
      // Wajib terpisah karena OrbitControls menghitung _quat dari camera.up di constructor!
      this.orbit2D = new OrbitControls(this.orthoCam, this.canvas);
      this.orbit2D.enableDamping = true;
      this.orbit2D.dampingFactor = this.isLowSpec ? 0.22 : 0.09;
      this.orbit2D.screenSpacePanning = true;
      this.orbit2D.enableRotate = false;
      this.orbit2D.enablePan = true;
      this.orbit2D.enableZoom = true;
      this.orbit2D.minPolarAngle = 0;
      this.orbit2D.maxPolarAngle = Math.PI;
      this.orbit2D.panSpeed = 1.0;
      this.orbit2D.minZoom = 0.35;
      this.orbit2D.maxZoom = 6;
      this.orbit2D.touches = { ONE: THREE.TOUCH.PAN, TWO: THREE.TOUCH.DOLLY_PAN };
      this.orbit2D.mouseButtons = { LEFT: THREE.MOUSE.PAN, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN };

      this.orbit3D = new OrbitControls(this.perspCam, this.canvas);
      this.orbit3D.enableDamping = true;
      this.orbit3D.dampingFactor = this.isLowSpec ? 0.22 : 0.09;
      this.orbit3D.screenSpacePanning = true;
      this.orbit3D.enableRotate = true;
      this.orbit3D.enablePan = true;
      this.orbit3D.enableZoom = true;
      this.orbit3D.maxPolarAngle = Math.PI / 2.04;
      this.orbit3D.minDistance = 8;
      this.orbit3D.maxDistance = 300;
      this.orbit3D.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
      this.orbit3D.mouseButtons = { LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN };

      this.applyCameraControlRules();
      const markInteract = () => { this.requestRender(); };
      this.orbit2D.addEventListener('change', markInteract);
      this.orbit3D.addEventListener('change', markInteract);
      this.orbit2D.addEventListener('start', markInteract);
      this.orbit3D.addEventListener('start', markInteract);

      // TransformControls (locked Y!)
      this.transform = new TransformControls(this.activeCam, this.canvas);
      this.transform.showY = false;
      this.transform.setSize(this.isTouchDevice ? 1.25 : 0.9);
      this.transform.addEventListener('dragging-changed', (ev) => {
        if (this.orbit) this.orbit.enabled = !ev.value;
        if (!ev.value && this.selectedMeta) {
          this.commitTransformToData();
        }
      });
      this.transform.addEventListener('objectChange', () => {
        this.updateLiveDragBadge();
        this.requestRender();
      });
      this.scene.add(this.transform.getHelper());

      // Hover tooltip & live draw badge
      this.tooltipEl = document.createElement('div');
      const tipBlur = this.isLowSpec ? 'background:rgba(15,23,42,0.96);' : 'background:rgba(15,23,42,0.88);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);';
      this.tooltipEl.style.cssText = `position:fixed;z-index:120;pointer-events:none;display:none;${tipBlur}color:#f8fafc;padding:8px 12px;border-radius:12px;font-size:11.5px;line-height:1.4;max-width:250px;box-shadow:0 12px 30px rgba(0,0,0,0.32),inset 0 1px 0 rgba(255,255,255,0.22);border:1px solid rgba(255,255,255,0.16);`;
      document.body.appendChild(this.tooltipEl);

      this.drawBadgeEl = document.createElement('div');
      this.drawBadgeEl.style.cssText = 'position:fixed;z-index:85;pointer-events:none;display:none;background:#0f172a;color:#fde047;padding:5px 10px;border-radius:8px;font-size:11px;font-weight:800;font-family:monospace;box-shadow:0 6px 18px rgba(0,0,0,0.25);';
      document.body.appendChild(this.drawBadgeEl);

      // Events
      this.canvas.addEventListener('pointerdown', (e) => {
        if (this.kiosk.active && !this.kiosk.paused) {
          this.kiosk.manualPauseUntil = performance.now() + 8000;
          this.emitKioskState(true);
        }
        this.onPointerDown(e);
      });
      this.canvas.addEventListener('wheel', () => {
        if (this.kiosk.active && !this.kiosk.paused) {
          this.kiosk.manualPauseUntil = performance.now() + 8000;
          this.emitKioskState(true);
        }
      }, { passive: true });
      this.canvas.addEventListener('pointermove', (e) => this.onPointerMove(e));
      this.canvas.addEventListener('pointerup', (e) => this.onPointerUp(e));
      this.canvas.addEventListener('pointercancel', () => this.onPointerCancel());
      this.canvas.addEventListener('pointerleave', () => { if (this.tooltipEl) this.tooltipEl.style.display = 'none'; });

      window.addEventListener('resize', this.boundResize);
      window.addEventListener('orientationchange', () => setTimeout(this.boundResize, 120));
      document.addEventListener('keydown', this.boundKeyDown);
      document.addEventListener('visibilitychange', () => {
        this.hidden = document.hidden;
        if (!this.hidden) this.startLoop();
      });

      this.buildGroundAndFence();
      this.initialized = true;
      this.startLoop();
    }

    this.mountInto(hostEl, options.viewMode);
    if (options.data) this.setData(options.data, options.zones || []);
    return this;
  }

  mountInto(hostEl, viewMode) {
    if (!hostEl || !this.canvas) return;
    if (this.hostEl !== hostEl) {
      if (this.resizeObserver) this.resizeObserver.disconnect();
      this.hostEl = hostEl;
      hostEl.innerHTML = '';
      hostEl.appendChild(this.canvas);
      if (typeof ResizeObserver !== 'undefined') {
        this.resizeObserver = new ResizeObserver(() => this.resize());
        this.resizeObserver.observe(hostEl);
      }
    }
    this.isTouchDevice = window.matchMedia ? window.matchMedia('(pointer: coarse)').matches : false;
    if (this.transform) this.transform.setSize(this.isTouchDevice ? 1.25 : 0.9);
    if (viewMode && (viewMode === '2D' || viewMode === '3D') && viewMode !== this.viewMode) {
      this.setViewMode(viewMode, true);
    } else {
      this.resize();
      this.fitView(true);
    }
  }

  get orbit() {
    return this.viewMode === '2D' ? this.orbit2D : this.orbit3D;
  }

  applyCameraControlRules() {
    if (!this.orbit2D || !this.orbit3D) return;
    const is2D = this.viewMode === '2D';
    this.orbit2D.enabled = is2D;
    this.orbit3D.enabled = !is2D;
    if (this.transform) {
      this.transform.camera = this.activeCam;
    }
    this.orbit.update();
  }

  getTargetPixelRatio() {
    if (!this.isLowSpec) return Math.min(window.devicePixelRatio || 1, 2);
    const w = this.hostEl?.clientWidth || window.innerWidth || 0;
    if (this.isLowTierGpu && w > 720) return 0.85;
    return Math.min(window.devicePixelRatio || 1, 1);
  }

  requestRender() {
    this.needsRender = true;
    this.lastInteractAt = performance.now();
  }

  setLowSpec(flag) {
    this.isLowSpec = Boolean(flag);
    if (this.renderer) {
      this.renderer.setPixelRatio(this.getTargetPixelRatio());
      this.renderer.shadowMap.enabled = !this.isLowSpec;
      this.renderer.toneMapping = this.isLowSpec ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping;
    }
    if (this.orbit2D) this.orbit2D.dampingFactor = this.isLowSpec ? 0.22 : 0.09;
    if (this.orbit3D) this.orbit3D.dampingFactor = this.isLowSpec ? 0.22 : 0.09;
    if (this.isLowSpec && this.badalRings.length) {
      this.badalRings.forEach((b) => {
        b.mesh.scale.set(1, 1, 1);
        b.mat.opacity = 0.62;
      });
    }
    this.resize();
    this.requestRender();
  }

  showContextLostBanner(show) {
    if (!this.hostEl) return;
    if (show) {
      if (!this.contextLostEl) {
        const el = document.createElement('div');
        el.style.cssText = 'position:absolute;inset:0;z-index:50;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:18px;text-align:center;background:rgba(15,23,42,0.88);color:#f8fafc;font-size:12px;font-weight:700;';
        el.innerHTML = '<div>Grafis 3D sedang dipulihkan…</div><div style="font-size:10.5px;font-weight:500;opacity:0.85;max-width:260px;">Memori perangkat penuh sesaat. Tunggu sebentar atau muat ulang jika belum tampil.</div><button type="button" onclick="location.reload()" style="margin-top:4px;padding:7px 14px;border-radius:10px;border:0;background:#10b981;color:#fff;font-size:11px;font-weight:700;cursor:pointer;">Muat Ulang</button>';
        this.contextLostEl = el;
      }
      if (this.contextLostEl.parentNode !== this.hostEl) this.hostEl.appendChild(this.contextLostEl);
      this.contextLostEl.style.display = 'flex';
    } else if (this.contextLostEl) {
      this.contextLostEl.style.display = 'none';
    }
  }

  resize() {
    if (!this.hostEl || !this.renderer) return;
    const w = Math.max(120, this.hostEl.clientWidth || window.innerWidth || 360);
    const h = Math.max(120, this.hostEl.clientHeight || 360);
    const aspect = w / h;

    this.renderer.setPixelRatio(this.getTargetPixelRatio());
    this.renderer.setSize(w, h, false);

    this.perspCam.aspect = aspect;
    this.perspCam.updateProjectionMatrix();

    const halfH = this.orthoHalfH;
    this.orthoCam.left = -halfH * aspect;
    this.orthoCam.right = halfH * aspect;
    this.orthoCam.top = halfH;
    this.orthoCam.bottom = -halfH;
    this.orthoCam.updateProjectionMatrix();

    this.updateLabelDensity();
    this.requestRender();
  }

  computeCanonicalBounds() {
    let minX = -WORLD_W / 2;
    let maxX = WORLD_W / 2;
    let minZ = -WORLD_D / 2;
    let maxZ = WORLD_D / 2;
    const objects = Array.isArray(this.data?.objects) ? this.data.objects : [];
    for (let i = 0; i < objects.length; i++) {
      const o = objects[i];
      if (!o || o._deleted) continue;
      const x = Number(o.x);
      const z = Number(o.z);
      const w = Math.max(0.5, Number(o.w) || 3);
      const d = Math.max(0.5, Number(o.d) || 3);
      if (!Number.isFinite(x) || !Number.isFinite(z)) continue;
      minX = Math.min(minX, x - w / 2);
      maxX = Math.max(maxX, x + w / 2);
      minZ = Math.min(minZ, z - d / 2);
      maxZ = Math.max(maxZ, z + d / 2);
    }
    return {
      minX, maxX, minZ, maxZ,
      cx: (minX + maxX) / 2,
      cz: (minZ + maxZ) / 2,
      spanW: Math.max(WORLD_W, maxX - minX),
      spanD: Math.max(WORLD_D, maxZ - minZ)
    };
  }

  fitView(instant = false) {
    const w = Math.max(120, this.hostEl?.clientWidth || 800);
    const h = Math.max(120, this.hostEl?.clientHeight || 500);
    const aspect = Math.max(0.38, w / h);
    const bounds = this.computeCanonicalBounds();
    const padX = bounds.spanW * 1.1;
    const padZ = bounds.spanD * 1.18;

    if (this.viewMode === '2D') {
      const neededHalfH = Math.max(padZ / 2, (padX / 2) / aspect);
      this.orthoHalfH = neededHalfH;
      this.orthoCam.left = -neededHalfH * aspect;
      this.orthoCam.right = neededHalfH * aspect;
      this.orthoCam.top = neededHalfH;
      this.orthoCam.bottom = -neededHalfH;
      this.orthoCam.zoom = 1;
      this.orthoCam.up.set(0, 0, -1);
      this.orthoCam.position.set(bounds.cx, 140, bounds.cz + 0.001);
      this.orthoCam.lookAt(bounds.cx, 0, bounds.cz);
      this.orthoCam.updateProjectionMatrix();
      this.orbit2D.target.set(bounds.cx, 0, bounds.cz);
      this.orbit2D.update();
      this.requestRender();
      return;
    }

    const vFov = THREE.MathUtils.degToRad(this.perspCam.fov);
    const hFov = 2 * Math.atan(Math.tan(vFov / 2) * aspect);
    const dist = Math.max((padX / 2) / Math.tan(hFov / 2), (padZ / 2) / Math.tan(vFov / 2)) * 1.06;
    const elev = THREE.MathUtils.degToRad(aspect < 0.85 ? 52 : 42);
    const yaw = THREE.MathUtils.degToRad(-12);
    const target = new THREE.Vector3(bounds.cx, 0, bounds.cz + 2);
    const pos = new THREE.Vector3(
      bounds.cx + Math.sin(yaw) * Math.cos(elev) * dist,
      Math.sin(elev) * dist,
      bounds.cz + Math.cos(yaw) * Math.cos(elev) * dist + 2
    );
    this.perspCam.up.set(0, 1, 0);
    if (instant) {
      this.camTransition = null;
      this.perspCam.position.copy(pos);
      this.orbit3D.target.copy(target);
      this.perspCam.lookAt(target);
      this.orbit3D.update();
    } else {
      this.camTransition = { startPos: this.perspCam.position.clone(), endPos: pos, startTgt: this.orbit3D.target.clone(), endTgt: target, t: 0 };
    }
    this.requestRender();
  }

  setViewMode(mode, instant = false) {
    const next = mode === '3D' ? '3D' : '2D';
    if (!this.scene || !this.orthoCam || !this.perspCam) { this.viewMode = next; return; }
    if (this.viewMode === next && !instant) return;
    const prevTarget = this.orbit ? this.orbit.target.clone() : new THREE.Vector3();
    this.viewMode = next;
    this.activeCam = next === '2D' ? this.orthoCam : this.perspCam;

    if (next === '2D') {
      this.scene.fog = null;
      this.applyAtmosphereVisuals();
      this.gGrid.visible = this.layers.grid;
      this.fitView(true);
      this.orthoCam.position.set(prevTarget.x, 140, prevTarget.z + 0.001);
      this.orbit2D.target.set(prevTarget.x, 0, prevTarget.z);
      this.orthoCam.lookAt(prevTarget.x, 0, prevTarget.z);
    } else {
      this.applyAtmosphereVisuals();
      this.gGrid.visible = this.layers.grid;
      if (this.toolMode === 'draw_area' || this.toolMode === 'draw_building') {
        this.setToolMode('select');
      }
      this.perspCam.up.set(0, 1, 0);
      if (instant) {
        this.fitView(true);
      } else {
        const startPos = new THREE.Vector3(prevTarget.x, 108, prevTarget.z + 24);
        this.perspCam.position.copy(startPos);
        this.orbit3D.target.copy(prevTarget);
        this.perspCam.lookAt(prevTarget);
        this.fitView(false);
      }
    }

    this.applyCameraControlRules();
    this.rebuildOverlaysAndLabels();
    this.attachTransformForSelection();
    this.resize();
    this.callbacks.onViewModeChange?.(this.viewMode);
  }

  setToolMode(mode) {
    const allowed = new Set(['select', 'translate', 'scale', 'rotate', 'draw_area', 'draw_building', 'draw_utility']);
    let next = allowed.has(mode) ? mode : 'select';
    // Guard read-only penuh untuk PETUGAS & PUBLIC
    if (this.roleMode !== 'MANAGER' && next !== 'select') next = 'select';
    this.toolMode = next;

    // Smart Auto-Switch ke Mode 2D saat mulai menggambar
    if ((this.toolMode === 'draw_area' || this.toolMode === 'draw_building') && this.viewMode !== '2D') {
      this.setViewMode('2D', true);
    }

    if (this.toolMode === 'draw_area' || this.toolMode === 'draw_building' || this.toolMode === 'draw_utility') {
      this.canvas.style.cursor = 'crosshair';
      this.transform?.detach();
      if (this.orbit) this.orbit.enablePan = true;
    } else {
      this.canvas.style.cursor = 'grab';
      this.clearDrawBoxPreview();
      this.attachTransformForSelection();
    }
    this.callbacks.onToolModeChange?.(this.toolMode);
  }

  setColorMode(mode) {
    if (this.roleMode === 'PUBLIC') {
      this.colorMode = 'STAFF';
    } else {
      this.colorMode = mode === 'STATUS' ? 'STATUS' : 'STAFF';
    }
    this.rebuildAll();
  }

  isLayerAllowedForRole(key) {
    if (this.roleMode === 'MANAGER') return true;
    if (key === 'kebersihan' || key === 'bangunan3d' || key === 'area2d' || key === 'labels' || key === 'grid' || key === 'decor') return true;
    if (this.roleMode === 'PUBLIC') return false;
    const p = this.petugasPermissions;
    if (key === 'air') return Boolean(p.air);
    if (key === 'sound') return Boolean(p.sound);
    if (key === 'k3') return Boolean(p.k3);
    if (key === 'evakuasi') return Boolean(p.evakuasi);
    if (key === 'poi') return Boolean(p.poi);
    if (key === 'listrik') return Boolean(p.listrik);
    if (key === 'internet') return Boolean(p.internet);
    if (key === 'cctv' || key === 'cctv_kabel') return Boolean(p.cctv);
    if (key === 'fovCctv') return Boolean(p.cctv && p.fovCctv);
    return false;
  }

  enforcePermissionOnLayers() {
    if (this.roleMode === 'MANAGER') return;
    ['listrik', 'air', 'internet', 'cctv_kabel', 'sound', 'cctv', 'fovCctv', 'k3', 'poi'].forEach((k) => {
      if (!this.isLayerAllowedForRole(k)) this.layers[k] = false;
    });
    if (!this.isLayerAllowedForRole('evakuasi')) this.evacuation = false;

    // Jika objek yang sedang terbuka di panel detail milik layer yang baru saja dinonaktifkan Admin -> tutup & beri tahu
    if (this.selectedMeta) {
      const t = this.selectedMeta.tipe;
      const ref = this.selectedMeta.ref;
      let revokedLayer = '';
      if ((t === 'utility_line' || t === 'utility_pt') && ref && !this.isLayerAllowedForRole(ref.jenis)) {
        revokedLayer = JENIS_UTILITAS[ref.jenis]?.label || ref.jenis;
      } else if (t === 'k3' && !this.isLayerAllowedForRole('k3')) {
        revokedLayer = 'APAR / K3';
      } else if (t === 'cctv' && !this.isLayerAllowedForRole('cctv')) {
        revokedLayer = 'CCTV';
      } else if (t === 'poi' && !this.isLayerAllowedForRole('poi')) {
        revokedLayer = 'Pin Lokasi (POI)';
      }
      if (revokedLayer) {
        this.selectedId = '';
        this.selectedMeta = null;
        this.transform?.detach();
        this.updateSelectionHighlight();
        this.callbacks.onPermissionRevoked?.(revokedLayer);
      }
    }
  }

  setPetugasPermissions(perms) {
    this.petugasPermissions = normalizePetugasPermissions(perms);
    this.enforcePermissionOnLayers();
    if (this.rawData) {
      this.data = sanitizeMapDataForRole(this.rawData, this.roleMode, this.petugasPermissions);
    }
    this.rebuildAll();
  }

  setPetugasFilters(scope, statusFilter) {
    if (scope === 'MINE' || scope === 'ALL') this.petugasScope = scope;
    if (statusFilter) this.petugasStatusFilter = statusFilter;
    this.rebuildOverlaysAndLabels();
    this.updateSelectionHighlight();
  }

  setRoleMode(role) {
    const next = role === 'MANAGER' ? 'MANAGER' : (role === 'PUBLIC' ? 'PUBLIC' : 'PETUGAS');
    const changed = this.roleMode !== next;
    this.roleMode = next;
    if (next !== 'MANAGER') {
      this.setToolMode('select');
      this.enforcePermissionOnLayers();
    }
    if (next === 'PUBLIC') {
      this.colorMode = 'STAFF';
    } else if (changed) {
      this.exploded = false;
      this.resetAtmosphere();
    }
    if (changed || !this.data) {
      if (this.rawData) {
        this.data = sanitizeMapDataForRole(this.rawData, this.roleMode, this.petugasPermissions);
      }
      this.rebuildAll();
    } else {
      this.requestRender();
    }
  }

  setLayer(key, visible) {
    if (this.roleMode !== 'MANAGER' && visible && !this.isLayerAllowedForRole(key)) {
      return; // fail-closed
    }
    if (key in this.layers) {
      this.layers[key] = Boolean(visible);
    }
    if (key === 'cctv' && !this.layers.cctv) this.layers.fovCctv = false;
    if (key === 'grid' && this.gGrid) this.gGrid.visible = this.layers.grid;
    if (key === 'bangunan3d') { this.gBuildings.visible = this.layers.bangunan3d; this.gRoofs.visible = this.layers.bangunan3d; }
    if (key === 'area2d') { this.gAreas2D.visible = this.layers.area2d; this.gOverlays.visible = this.layers.area2d; }
    if (key === 'labels') { this.gLabels.visible = this.layers.labels; this.updateLabelDensity(); }
    if (key === 'decor') this.gDecor.visible = this.layers.decor;
    if (key === 'cctv' || key === 'fovCctv') this.buildCctv();
    if (key === 'k3') this.buildK3();
    if (key === 'poi') this.buildPoi();
    if (URUTAN_JENIS_UTILITAS.includes(key)) this.buildUtilities();
    this.requestRender();
  }

  setSnap(enabled, step = 1.0) {
    this.snapToGrid = Boolean(enabled);
    this.gridStep = Math.max(0.25, Number(step) || 1.0);
    if (this.transform) {
      this.transform.setTranslationSnap(this.snapToGrid ? this.gridStep : null);
      this.transform.setRotationSnap(this.snapToGrid ? THREE.MathUtils.degToRad(15) : null);
    }
  }

  setFloor(floor) {
    this.activeFloor = Number(floor || 0);
    this.rebuildAll();
    this.callbacks.onFloorChange?.(this.activeFloor);
  }

  setXray(on) {
    this.xray = Boolean(on);
    this.xrayMats.forEach(({ mat, baseOpacity, baseTransparent }) => {
      mat.transparent = this.xray ? true : baseTransparent;
      mat.opacity = this.xray ? Math.min(baseOpacity, 0.28) : baseOpacity;
      mat.needsUpdate = true;
    });
    if (this.visualTheme === 'GHIBLI') this.syncMaterialsForVisualTheme();
    this.requestRender();
  }

  getFloorGap() {
    return this.exploded ? 5.6 : 0;
  }

  getFloorYBase(lantai) {
    const fl = Math.max(1, Number(lantai || 1));
    return 0.08 + (fl - 1) * (KONFIG_SEKOLAH.tinggiLantai + this.getFloorGap());
  }

  setExploded(on) {
    this.exploded = Boolean(on);
    this.rebuildAll();
    this.callbacks.onExplodeChange?.(this.exploded);
  }

  getToonGradientMap() {
    if (this.toonGradientMap) return this.toonGradientMap;
    const tones = new Uint8Array([115, 168, 215, 255]);
    const tex = new THREE.DataTexture(tones, 4, 1, THREE.RedFormat);
    tex.minFilter = THREE.NearestFilter;
    tex.magFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.needsUpdate = true;
    this.toonGradientMap = tex;
    return tex;
  }

  /**
   * PURE THEME SWAPPER ('STANDARD' | 'DARK' | 'GHIBLI'):
   * Hanya mengubah material (MeshStandardMaterial <-> MeshToonMaterial), langit, pencahayaan,
   * fog, warna dasar permukaan, dan garis outline tipis.
   * DILARANG mengubah position, scale, rotation, atau menambah/menghapus mesh gedung/lapangan/zona!
   */
  applyVisualTheme(themeName = 'STANDARD', hour = this.sunHour) {
    const raw = String(themeName || 'STANDARD').toUpperCase();
    const normalized = raw === 'DARK' ? 'DARK' : (raw === 'GHIBLI' ? 'GHIBLI' : 'STANDARD');
    this.visualTheme = normalized;
    this.themeMode = normalized === 'DARK' ? 'dark' : (normalized === 'GHIBLI' ? 'ghibli' : 'light');
    this.sunHour = Math.max(6, Math.min(22, Number(hour) || 10));
    this.syncMaterialsForVisualTheme();
    this.applyAtmosphereVisuals();
    this.requestRender();
  }

  syncMaterialsForVisualTheme() {
    if (!this.scene) return;
    const isGhibli = this.visualTheme === 'GHIBLI';
    const gradMap = isGhibli ? this.getToonGradientMap() : null;
    const toToon = (mat) => {
      if (!mat || mat.isMeshToonMaterial) return mat;
      const tm = new THREE.MeshToonMaterial({
        color: mat.color ? mat.color.clone() : new THREE.Color('#ffffff'),
        map: mat.map || null,
        gradientMap: gradMap,
        transparent: Boolean(mat.transparent),
        opacity: mat.opacity !== undefined ? mat.opacity : 1,
        side: mat.side !== undefined ? mat.side : THREE.FrontSide
      });
      return tm;
    };

    const swapGroup = (grp) => {
      if (!grp) return;
      grp.traverse((ch) => {
        if (!ch.isMesh || !ch.material) return;
        if (!ch.userData._stdMat) ch.userData._stdMat = ch.material;
        if (isGhibli) {
          if (!ch.userData._toonMat) {
            ch.userData._toonMat = Array.isArray(ch.userData._stdMat)
              ? ch.userData._stdMat.map(toToon)
              : toToon(ch.userData._stdMat);
          } else {
            // Pastikan opacity X-Ray / warna tetap sinkron dengan material standar
            const srcArr = Array.isArray(ch.userData._stdMat) ? ch.userData._stdMat : [ch.userData._stdMat];
            const dstArr = Array.isArray(ch.userData._toonMat) ? ch.userData._toonMat : [ch.userData._toonMat];
            for (let i = 0; i < Math.min(srcArr.length, dstArr.length); i++) {
              if (srcArr[i] && dstArr[i]) {
                dstArr[i].opacity = srcArr[i].opacity;
                dstArr[i].transparent = srcArr[i].transparent;
                if (srcArr[i].color && dstArr[i].color) dstArr[i].color.copy(srcArr[i].color);
              }
            }
          }
          ch.material = ch.userData._toonMat;
        } else {
          ch.material = ch.userData._stdMat;
        }
      });
    };

    swapGroup(this.gBuildings);
    swapGroup(this.gRoofs);
    swapGroup(this.gAreas2D);

    (this.ghibliOutlines || []).forEach((ln) => {
      if (ln) ln.visible = isGhibli;
    });
  }

  setAtmosphere(themeMode = 'light', hour = 10) {
    const raw = String(themeMode || 'light').toLowerCase();
    const mapped = raw === 'dark' ? 'DARK' : (raw === 'ghibli' ? 'GHIBLI' : 'STANDARD');
    this.applyVisualTheme(mapped, hour);
  }

  resetAtmosphere() {
    this.applyVisualTheme('STANDARD', 10);
  }

  applyAtmosphereVisuals() {
    if (!this.scene || !this.sunLight || !this.hemiLight || !this.rimLight) return;
    const isDark = this.visualTheme === 'DARK';
    const isGhibli = this.visualTheme === 'GHIBLI';
    const h = this.sunHour;

    // Posisi matahari dinamis (06:00 Timur -> 12:00 Zenit -> 18:00 Barat -> 19-22 Bulan rendah)
    const dayT = Math.max(0, Math.min(1, (h - 6) / 12));
    const sunAngle = (dayT - 0.5) * Math.PI * 0.92;
    const sx = Math.sin(sunAngle) * 86;
    const sy = Math.max(22, Math.cos(sunAngle) * 88);
    const sz = 42 + Math.sin(dayT * Math.PI) * 18;
    this.sunLight.position.set(sx, sy, sz);

    if (isDark) {
      const bg = '#0B1120';
      this.scene.background = new THREE.Color(bg);
      this.scene.fog = this.viewMode === '3D' ? new THREE.Fog('#0B1120', 190, 420) : null;
      this.hemiLight.color.set('#94a3b8');
      this.hemiLight.groundColor.set('#1e293b');
      this.hemiLight.intensity = 1.05;
      this.sunLight.color.set('#dbeafe');
      this.sunLight.intensity = 0.85;
      this.rimLight.color.set('#38bdf8');
      this.rimLight.intensity = 0.42;
      if (this.grassMat) this.grassMat.color.set('#0f172a');
      if (this.yardMat) this.yardMat.color.set('#1e293b');
      if (this.pagarMat) this.pagarMat.color.set('#475569');
      if (this.capMat) this.capMat.color.set('#0f766e');
      if (this.fenceEdgeMat) { this.fenceEdgeMat.color.set('#64748b'); this.fenceEdgeMat.opacity = 0.5; }
      if (this.gGrid && this.gGrid.material) {
        const mats = Array.isArray(this.gGrid.material) ? this.gGrid.material : [this.gGrid.material];
        mats.forEach(m => { m.opacity = 0.16; m.needsUpdate = true; });
      }
      if (this.renderer) this.renderer.toneMappingExposure = 1.0;
      this.nightGlowMats.forEach(m => {
        if (m.emissive) {
          m.emissive.set('#1e3a5f');
          m.emissiveIntensity = 0.24;
        }
      });
    } else if (isGhibli) {
      // Tema GHIBLI (Pure Skin): warna cat air hangat lembut tanpa mengubah 1px pun geometri
      this.scene.background = new THREE.Color(this.viewMode === '2D' ? '#eff5e8' : '#bfe3f7');
      this.scene.fog = this.viewMode === '3D' ? new THREE.Fog('#d9effa', 210, 450) : null;
      this.hemiLight.color.set('#fff9e6');
      this.hemiLight.groundColor.set('#7aa95c');
      this.hemiLight.intensity = 1.32;
      this.sunLight.color.set('#fff1c7');
      this.sunLight.intensity = 1.24;
      this.rimLight.color.set('#fde68a');
      this.rimLight.intensity = 0.36;
      if (this.grassMat) this.grassMat.color.set('#78ab54');
      if (this.yardMat) this.yardMat.color.set('#ebe3d0');
      if (this.pagarMat) this.pagarMat.color.set('#e8e1d1');
      if (this.capMat) this.capMat.color.set('#3f7d58');
      if (this.fenceEdgeMat) { this.fenceEdgeMat.color.set('#3f7d58'); this.fenceEdgeMat.opacity = 0.42; }
      if (this.gGrid && this.gGrid.material) {
        const mats = Array.isArray(this.gGrid.material) ? this.gGrid.material : [this.gGrid.material];
        mats.forEach(m => { m.opacity = 0.16; m.needsUpdate = true; });
      }
      if (this.renderer) this.renderer.toneMappingExposure = 1.08;
      this.nightGlowMats.forEach(m => {
        if (m.emissive) {
          m.emissive.set('#000000');
          m.emissiveIntensity = 0;
        }
      });
    } else {
      // Siang dinamis: pagi keemasan, siang netral, sore hangat
      const isWarm = h <= 8.5 || h >= 16.0;
      const isDusk = h >= 17.5;
      const bg2D = isDusk ? '#e2e8f0' : (isWarm ? '#f4f1ea' : '#eef4f0');
      const bg3D = isDusk ? '#cbd5e1' : (isWarm ? '#e7e5e4' : KONFIG_SEKOLAH.warnaLangit);
      const fog3D = isDusk ? '#cbd5e1' : (isWarm ? '#ece7df' : '#d9eefc');
      this.scene.background = new THREE.Color(this.viewMode === '2D' ? bg2D : bg3D);
      this.scene.fog = this.viewMode === '3D' ? new THREE.Fog(fog3D, 210, 460) : null;
      this.hemiLight.color.set(isWarm ? '#fff7ed' : '#f4faff');
      this.hemiLight.groundColor.set(isDusk ? '#64748b' : '#638f47');
      this.hemiLight.intensity = isDusk ? 1.05 : 1.25;
      this.sunLight.color.set(isDusk ? '#fdba74' : (isWarm ? '#fde68a' : '#fff6e5'));
      this.sunLight.intensity = isDusk ? 0.95 : 1.28;
      this.rimLight.color.set('#c4e0ff');
      this.rimLight.intensity = 0.42;
      if (this.grassMat) this.grassMat.color.set(isDusk ? '#6f8f5c' : KONFIG_SEKOLAH.warnaRumput);
      if (this.yardMat) this.yardMat.color.set(isDusk ? '#cbd5e1' : KONFIG_SEKOLAH.warnaHalaman);
      if (this.pagarMat) this.pagarMat.color.set('#d7ddd8');
      if (this.capMat) this.capMat.color.set('#0d513d');
      if (this.fenceEdgeMat) { this.fenceEdgeMat.color.set('#0d513d'); this.fenceEdgeMat.opacity = 0.35; }
      if (this.gGrid && this.gGrid.material) {
        const mats = Array.isArray(this.gGrid.material) ? this.gGrid.material : [this.gGrid.material];
        mats.forEach(m => { m.opacity = 0.24; m.needsUpdate = true; });
      }
      if (this.renderer) this.renderer.toneMappingExposure = 1.06;
      this.nightGlowMats.forEach(m => {
        if (m.emissive) {
          m.emissive.set('#000000');
          m.emissiveIntensity = 0;
        }
      });
    }
  }

  /** Snapshot geometris untuk verifikasi paritas 1:1 antara Admin, Publik, Low-Spec, & Tema */
  getGeometrySnapshot() {
    const objects = Array.isArray(this.data?.objects) ? this.data.objects.filter(o => o && !o._deleted) : [];
    const items = objects.map(o => {
      const mesh = this.meshById.get(o.id);
      const zi = this.getZoneInfoForObj(o);
      return {
        id: o.id,
        zoneId: o.zoneId || '',
        bentuk: o.bentuk,
        lantai: Number(o.lantai || 1),
        x: round2(mesh ? mesh.position.x : Number(o.x || 0)),
        z: round2(mesh ? mesh.position.z : Number(o.z || 0)),
        w: round2(Number(o.w || 0)),
        d: round2(Number(o.d || 0)),
        h: round2(Number(o.h || 0)),
        rotasi: round2(Number(o.rotasi || 0)),
        color: zi ? this.getOverlayColor(o, zi) : (o.warna || '')
      };
    });
    return {
      count: items.length,
      buildingCount: items.filter(i => i.bentuk !== 'area_2d').length,
      area2dCount: items.filter(i => i.bentuk === 'area_2d').length,
      decorCount: (this.data?.decor || []).filter(d => d && !d._deleted).length,
      bounds: this.computeCanonicalBounds(),
      visualTheme: this.visualTheme,
      items
    };
  }

  // ===========================================================================
  // TUR PERSPEKTIF 3D ANTAR-GEDUNG (CatmullRomCurve3) & MODE TV / KIOSK
  // ===========================================================================
  isPointInsideAnyBuilding(x, z, boxes, margin = 1.4) {
    for (let i = 0; i < boxes.length; i++) {
      const b = boxes[i];
      if (x >= b.minX - margin && x <= b.maxX + margin && z >= b.minZ - margin && z <= b.maxZ + margin) {
        return b;
      }
    }
    return null;
  }

  buildTourPlan() {
    const objects = (this.data?.objects || []).filter(o => o && !o._deleted);
    const bBoxes = objects
      .filter(o => o.bentuk === 'bangunan_3d' && Number(o.lantai || 1) === 1)
      .map(o => {
        const hw = Math.max(0.5, (Number(o.w) || 3) / 2);
        const hd = Math.max(0.5, (Number(o.d) || 3) / 2);
        return { id: o.id, minX: (Number(o.x) || 0) - hw, maxX: (Number(o.x) || 0) + hw, minZ: (Number(o.z) || 0) - hd, maxZ: (Number(o.z) || 0) + hd };
      });

    // Prioritaskan area Badal, fasilitas utama & bangunan besar — 100% dinamis tanpa hardcode
    const scored = [];
    const usedPos = [];
    objects.forEach((o) => {
      const zi = this.getZoneInfoForObj(o);
      const area = (Number(o.w) || 2) * (Number(o.d) || 2);
      const nm = String(o.nama || '').toLowerCase();
      let score = area * 0.4;
      if (zi?.isBadal) score += 260;
      if (o.jenisLain === 'masjid' || o.jenisLain === 'aula' || /masjid|aula|gor|perpus|upacara|kantin|green house|taman literasi|parkir/.test(nm)) score += 90;
      if (o.bentuk === 'bangunan_3d') score += 22;
      if (Number(o.lantai || 1) > 1) score -= 45;
      if (score < 12) return;
      scored.push({ obj: o, zi, score });
    });
    scored.sort((a, b) => b.score - a.score);

    const picks = [];
    for (const item of scored) {
      const ox = Number(item.obj.x) || 0;
      const oz = Number(item.obj.z) || 0;
      const tooClose = usedPos.some(([px, pz]) => Math.hypot(ox - px, oz - pz) < 9.5);
      if (tooClose && !item.zi?.isBadal) continue;
      usedPos.push([ox, oz]);
      picks.push(item);
      if (picks.length >= 10) break;
    }

    if (!picks.length && objects.length) {
      objects.slice(0, 6).forEach(o => picks.push({ obj: o, zi: this.getZoneInfoForObj(o), score: 1 }));
    }

    // Urutkan stop dengan nearest-neighbor dari tengah-selatan agar lintasan mulus
    const ordered = [];
    let curX = 0;
    let curZ = 18;
    const pool = picks.slice();
    while (pool.length) {
      let bestI = 0;
      let bestD = Infinity;
      for (let i = 0; i < pool.length; i++) {
        const d = Math.hypot((Number(pool[i].obj.x) || 0) - curX, (Number(pool[i].obj.z) || 0) - curZ);
        if (d < bestD) { bestD = d; bestI = i; }
      }
      const next = pool.splice(bestI, 1)[0];
      ordered.push(next);
      curX = Number(next.obj.x) || 0;
      curZ = Number(next.obj.z) || 0;
    }

    // Cari titik kamera koridor aman (di luar AABB bangunan, low-drone ~3.8-4.8m)
    const stops = ordered.map(({ obj, zi }) => {
      const tx = Number(obj.x) || 0;
      const tz = Number(obj.z) || 0;
      const hw = Math.max(1.5, (Number(obj.w) || 3) / 2);
      const hd = Math.max(1.5, (Number(obj.d) || 3) / 2);
      const dist = Math.max(7.2, Math.min(13.5, Math.max(hw, hd) + 6.0));
      const candidates = [];
      for (let k = 0; k < 12; k++) {
        const ang = (k / 12) * Math.PI * 2 + Math.PI * 0.25;
        candidates.push([tx + Math.cos(ang) * dist, tz + Math.sin(ang) * dist]);
      }
      let camX = tx;
      let camZ = tz + dist;
      let bestScore = -1e9;
      for (const [cx, cz] of candidates) {
        if (Math.abs(cx) > WORLD_W * 0.62 || Math.abs(cz) > WORLD_D * 0.64) continue;
        const hit = this.isPointInsideAnyBuilding(cx, cz, bBoxes, 1.5);
        let sc = hit ? -1000 : 100;
        // Prefer titik yang dekat ke koridor/halaman tengah
        sc -= Math.hypot(cx * 0.25, cz * 0.25);
        if (sc > bestScore) { bestScore = sc; camX = cx; camZ = cz; }
      }
      return {
        id: obj.id,
        zoneId: obj.zoneId || obj.id,
        nama: obj.nama || 'Area',
        kategori: obj.kategori || (obj.bentuk === 'area_2d' ? 'Area' : 'Bangunan'),
        lantai: Number(obj.lantai || 1),
        petugas: zi?.petugas || '-',
        coordinatorName: zi?.coordinatorName || '',
        isBadal: Boolean(zi?.isBadal),
        originalPetugas: zi?.originalPetugas || '',
        color: zi?.color || obj.warna || '#10b981',
        camPos: new THREE.Vector3(camX, obj.bentuk === 'area_2d' ? 5.2 : 4.2, camZ),
        target: new THREE.Vector3(tx, obj.bentuk === 'area_2d' ? 0.5 : Math.min(2.6, (Number(obj.h) || 2.8) * 0.55), tz)
      };
    });

    // Sisipkan titik hindar jika segmen antar stop memotong bangunan
    const waypoints = [];
    const stopTs = [];
    stops.forEach((st, idx) => {
      if (idx > 0) {
        const prev = stops[idx - 1].camPos;
        const next = st.camPos;
        const midX = (prev.x + next.x) / 2;
        const midZ = (prev.z + next.z) / 2;
        const hit = this.isPointInsideAnyBuilding(midX, midZ, bBoxes, 1.3);
        if (hit) {
          const leftDist = Math.abs(midX - (hit.minX - 2.6));
          const rightDist = Math.abs((hit.maxX + 2.6) - midX);
          const upDist = Math.abs(midZ - (hit.minZ - 2.6));
          const downDist = Math.abs((hit.maxZ + 2.6) - midZ);
          const minD = Math.min(leftDist, rightDist, upDist, downDist);
          let wx = midX; let wz = midZ;
          if (minD === leftDist) wx = hit.minX - 2.6;
          else if (minD === rightDist) wx = hit.maxX + 2.6;
          else if (minD === upDist) wz = hit.minZ - 2.6;
          else wz = hit.maxZ + 2.6;
          waypoints.push(new THREE.Vector3(wx, 4.9, wz));
        }
      }
      waypoints.push(st.camPos.clone());
    });

    if (waypoints.length === 1) {
      const p = waypoints[0];
      waypoints.push(new THREE.Vector3(p.x + 8, p.y + 1, p.z + 6));
    }

    const curve = new THREE.CatmullRomCurve3(waypoints, false, 'centripetal', 0.45);
    // Estimasi t per stop
    stops.forEach((st) => {
      let bestT = 0; let bestDist = Infinity;
      const samples = 60;
      for (let i = 0; i <= samples; i++) {
        const t = i / samples;
        const pt = curve.getPoint(t);
        const d = pt.distanceToSquared(st.camPos);
        if (d < bestDist) { bestDist = d; bestT = t; }
      }
      stopTs.push(bestT);
    });

    this.kiosk.tourStops = stops;
    this.kiosk.tourCurve = curve;
    this.kiosk.tourStopTs = stopTs;
    this.kiosk.tourDuration = Math.max(24, stops.length * 6.5);
    return stops;
  }

  startKiosk(mode = 'auto') {
    if (this.viewMode !== '3D') this.setViewMode('3D', true);
    this.exploded = false;
    this.rebuildAll();
    this.buildTourPlan();
    this.camTransition = null;
    this.orthoTransition = null;

    const k = this.kiosk;
    k.active = true;
    k.mode = ['auto', 'orbit', 'tour', 'still'].includes(mode) ? mode : 'auto';
    k.paused = false;
    k.manualPauseUntil = 0;
    k.orbitYaw = -0.22;
    k.orbitElev = 0.66;
    k.orbitDist = Math.max(82, Math.min(118, WORLD_W * 1.04));
    k.spotlightIdx = 0;
    k.spotlightTimer = 0;
    k.tourProgress = 0;
    k.tourStopIdx = 0;
    k.tourDwell = 0;

    if (k.mode === 'tour') {
      k.phase = 'dive_in';
      k.transT = 0;
      k.transFromPos = this.perspCam.position.clone();
      k.transFromTgt = this.orbit3D.target.clone();
      k.transFromFov = this.perspCam.fov;
    } else if (k.mode === 'still') {
      k.phase = 'orbit';
      this.fitView(true);
    } else {
      k.phase = 'orbit';
      k.orbitStartAt = performance.now();
    }
    this.emitKioskState(true);
  }

  startStandaloneTour() {
    this.startKiosk('tour');
  }

  stopKiosk() {
    if (!this.kiosk.active) return;
    this.kiosk.active = false;
    this.kiosk.manualPauseUntil = 0;
    this.perspCam.fov = 40;
    this.perspCam.updateProjectionMatrix();
    this.callbacks.onKioskSpotlight?.('ALL');
    this.emitKioskState(true);
  }

  setKioskMode(mode) {
    const k = this.kiosk;
    if (!k.active) { this.startKiosk(mode); return; }
    k.mode = ['auto', 'orbit', 'tour', 'still'].includes(mode) ? mode : 'auto';
    k.paused = false;
    k.manualPauseUntil = 0;
    if (k.mode === 'tour' && k.phase === 'orbit') {
      this.beginDiveIn();
    } else if (k.mode === 'orbit' && k.phase === 'tour') {
      this.beginPullBack();
    } else if (k.mode === 'auto' && k.phase === 'orbit') {
      k.orbitStartAt = performance.now();
    }
    this.emitKioskState(true);
  }

  setKioskPaused(paused) {
    this.kiosk.paused = Boolean(paused);
    if (!this.kiosk.paused) this.kiosk.manualPauseUntil = 0;
    this.emitKioskState(true);
  }

  setKioskSpeed(speed) {
    this.kiosk.speed = Math.max(0.5, Math.min(2.0, Number(speed) || 1));
    this.emitKioskState(true);
  }

  beginDiveIn() {
    const k = this.kiosk;
    if (!k.tourCurve) this.buildTourPlan();
    k.phase = 'dive_in';
    k.transT = 0;
    k.tourProgress = 0;
    k.tourStopIdx = 0;
    k.tourDwell = 0;
    k.transFromPos = this.perspCam.position.clone();
    k.transFromTgt = this.orbit3D.target.clone();
    k.transFromFov = this.perspCam.fov;
    this.callbacks.onKioskSpotlight?.('ALL');
    this.emitKioskState(true);
  }

  beginPullBack() {
    const k = this.kiosk;
    k.phase = 'pull_back';
    k.transT = 0;
    k.transFromPos = this.perspCam.position.clone();
    k.transFromTgt = this.orbit3D.target.clone();
    k.transFromFov = this.perspCam.fov;
    this.emitKioskState(true);
  }

  stepKioskStop(delta = 1) {
    const k = this.kiosk;
    if (!k.tourStops.length) this.buildTourPlan();
    if (!k.active) this.startKiosk('tour');
    if (k.phase === 'orbit' || k.mode === 'orbit') {
      k.spotlightIdx = (k.spotlightIdx + delta + 100) % 100;
      k.spotlightTimer = 0;
      this.callbacks.onKioskSpotlight?.(`STEP:${delta}`);
      this.emitKioskState(true);
      return;
    }
    const len = k.tourStops.length;
    if (!len) return;
    k.tourStopIdx = (k.tourStopIdx + delta + len) % len;
    k.tourProgress = k.tourStopTs[k.tourStopIdx] || 0;
    k.tourDwell = 0;
    k.phase = 'tour';
    k.manualPauseUntil = 0;
    this.emitKioskState(true);
  }

  focusTourToObject(objId) {
    if (!objId) return;
    if (!this.kiosk.active) this.startKiosk('tour');
    else this.setKioskMode('tour');
    if (!this.kiosk.tourStops.length) this.buildTourPlan();
    const idx = this.kiosk.tourStops.findIndex(s => String(s.id) === String(objId) || String(s.zoneId) === String(objId));
    if (idx >= 0) {
      this.kiosk.tourStopIdx = idx;
      this.kiosk.tourProgress = this.kiosk.tourStopTs[idx] || 0;
      this.kiosk.phase = 'tour';
      this.kiosk.tourDwell = 0;
      this.emitKioskState(true);
    } else {
      const obj = (this.data?.objects || []).find(o => o && (String(o.id) === String(objId) || String(o.zoneId) === String(objId)));
      if (obj) this.focusObject(obj);
    }
  }

  getKioskRadarSnapshot() {
    const k = this.kiosk;
    const pos = this.perspCam?.position || new THREE.Vector3();
    const tgt = this.orbit3D?.target || new THREE.Vector3();
    const buildings = (this.data?.objects || [])
      .filter(o => o && !o._deleted && Number(o.lantai || 1) === 1)
      .map(o => ({ x: Number(o.x) || 0, z: Number(o.z) || 0, w: Number(o.w) || 2, d: Number(o.d) || 2, flat: o.bentuk === 'area_2d' }));
    return {
      worldW: WORLD_W,
      worldD: WORLD_D,
      camX: pos.x,
      camZ: pos.z,
      tgtX: tgt.x,
      tgtZ: tgt.z,
      phase: k.phase,
      active: k.active,
      buildings,
      stops: k.tourStops.map(s => ({ x: s.target.x, z: s.target.z })),
      currentStopIdx: k.tourStopIdx
    };
  }

  emitKioskState(force = false) {
    if (!this.callbacks.onKioskStateChange) return;
    const now = performance.now();
    if (!force && now - this.kiosk.lastEmitAt < 120) return;
    this.kiosk.lastEmitAt = now;
    const k = this.kiosk;
    const stop = k.tourStops[k.tourStopIdx] || null;
    this.callbacks.onKioskStateChange({
      active: k.active,
      mode: k.mode,
      phase: k.phase,
      paused: k.paused || now < k.manualPauseUntil,
      manualPaused: k.paused,
      speed: k.speed,
      stopIndex: k.tourStopIdx,
      stopCount: k.tourStops.length,
      stop,
      tourProgress: k.tourProgress,
      spotlightProgress: Math.min(1, k.spotlightTimer / 6.0),
      radar: this.getKioskRadarSnapshot()
    });
  }

  updateKioskCamera(dt, now) {
    const k = this.kiosk;
    if (!k.active || this.viewMode !== '3D') return;
    const userTempPause = now < k.manualPauseUntil;
    const frozen = k.paused || userTempPause || k.mode === 'still';

    if (frozen) {
      this.emitKioskState(false);
      return;
    }

    const effDt = dt * k.speed;

    if (k.phase === 'orbit') {
      // 1 putaran penuh ~32 detik (2π / 32 rad/s), smooth tanpa konflik orbit3D
      k.orbitYaw += effDt * ((Math.PI * 2) / 32);
      const tgt = new THREE.Vector3(0, 1.2, 1.5);
      const x = Math.sin(k.orbitYaw) * Math.cos(k.orbitElev) * k.orbitDist;
      const y = Math.sin(k.orbitElev) * k.orbitDist;
      const z = Math.cos(k.orbitYaw) * Math.cos(k.orbitElev) * k.orbitDist + 1.5;
      this.perspCam.position.set(x, y, z);
      this.orbit3D.target.copy(tgt);
      this.perspCam.lookAt(tgt);
      if (Math.abs(this.perspCam.fov - 40) > 0.1) {
        this.perspCam.fov += (40 - this.perspCam.fov) * Math.min(1, dt * 4);
        this.perspCam.updateProjectionMatrix();
      }

      // Spotlight petugas tiap 6 detik
      k.spotlightTimer += effDt;
      if (k.spotlightTimer >= 6.0) {
        k.spotlightTimer = 0;
        k.spotlightIdx++;
        this.callbacks.onKioskSpotlight?.('NEXT');
      }

      // Di mode auto, setelah 1 putaran (~32s) -> Dive-In ke Tur Antar-Gedung
      if (k.mode === 'auto' && (now - k.orbitStartAt) / 1000 >= 32 / k.speed) {
        this.beginDiveIn();
        return;
      }
      this.emitKioskState(false);
      return;
    }

    if (k.phase === 'dive_in') {
      if (!k.tourCurve || !k.tourStops.length) this.buildTourPlan();
      k.transT = Math.min(1, k.transT + dt * 0.42 * k.speed);
      const ease = 1 - Math.pow(1 - k.transT, 3);
      const endPos = k.tourCurve.getPointAt(0);
      const endTgt = k.tourStops[0]?.target || new THREE.Vector3();
      this.perspCam.position.lerpVectors(k.transFromPos, endPos, ease);
      this.orbit3D.target.lerpVectors(k.transFromTgt, endTgt, ease);
      this.perspCam.fov = k.transFromFov + (55 - k.transFromFov) * ease;
      this.perspCam.updateProjectionMatrix();
      this.perspCam.lookAt(this.orbit3D.target);
      if (k.transT >= 1) {
        k.phase = 'tour';
        k.tourProgress = 0;
        k.tourStopIdx = 0;
        k.tourDwell = 0;
      }
      this.emitKioskState(false);
      return;
    }

    if (k.phase === 'tour') {
      if (!k.tourCurve || !k.tourStops.length) { this.beginPullBack(); return; }
      const nextStopT = k.tourStopTs[k.tourStopIdx] ?? 1;
      const distToStopT = Math.abs(k.tourProgress - nextStopT);
      let slowFactor = 1.0;
      if (distToStopT < 0.045) {
        // Ease-in/out dwell lembut di setiap perhentian (~3.2 detik)
        if (k.tourDwell < 3.2) {
          k.tourDwell += effDt;
          slowFactor = 0.08;
        } else {
          k.tourDwell = 0;
          if (k.tourStopIdx < k.tourStops.length - 1) k.tourStopIdx++;
        }
      }
      const step = (effDt / k.tourDuration) * slowFactor;
      k.tourProgress = Math.min(1, k.tourProgress + step);

      const pos = k.tourCurve.getPointAt(k.tourProgress);
      const stop = k.tourStops[k.tourStopIdx];
      // Look-ahead halus ke fasad stop aktif (tanpa head-bobbing)
      const lookAheadPt = k.tourCurve.getPointAt(Math.min(1, k.tourProgress + 0.04));
      const desiredTgt = stop ? stop.target.clone().lerp(lookAheadPt, 0.22) : lookAheadPt;

      this.perspCam.position.lerp(pos, Math.min(1, dt * 6));
      this.orbit3D.target.lerp(desiredTgt, Math.min(1, dt * 3.2));
      if (Math.abs(this.perspCam.fov - 55) > 0.1) {
        this.perspCam.fov += (55 - this.perspCam.fov) * Math.min(1, dt * 3);
        this.perspCam.updateProjectionMatrix();
      }
      this.perspCam.lookAt(this.orbit3D.target);

      if (k.tourProgress >= 0.998) {
        if (k.mode === 'tour') {
          // Ulangi tur dari awal
          k.tourProgress = 0;
          k.tourStopIdx = 0;
          k.tourDwell = 0;
        } else {
          this.beginPullBack();
        }
      }
      this.emitKioskState(false);
      return;
    }

    if (k.phase === 'pull_back') {
      k.transT = Math.min(1, k.transT + dt * 0.42 * k.speed);
      const ease = 1 - Math.pow(1 - k.transT, 3);
      const endTgt = new THREE.Vector3(0, 1.2, 1.5);
      const endPos = new THREE.Vector3(
        Math.sin(k.orbitYaw) * Math.cos(k.orbitElev) * k.orbitDist,
        Math.sin(k.orbitElev) * k.orbitDist,
        Math.cos(k.orbitYaw) * Math.cos(k.orbitElev) * k.orbitDist + 1.5
      );
      this.perspCam.position.lerpVectors(k.transFromPos, endPos, ease);
      this.orbit3D.target.lerpVectors(k.transFromTgt, endTgt, ease);
      this.perspCam.fov = k.transFromFov + (40 - k.transFromFov) * ease;
      this.perspCam.updateProjectionMatrix();
      this.perspCam.lookAt(this.orbit3D.target);
      if (k.transT >= 1) {
        k.phase = 'orbit';
        k.orbitStartAt = performance.now();
        k.spotlightTimer = 0;
      }
      this.emitKioskState(false);
    }
  }

  resetCompass() {
    if (this.viewMode === '2D') {
      this.fitView(false);
      return;
    }
    const tgt = this.orbit3D.target.clone();
    const off = this.perspCam.position.clone().sub(tgt);
    const dist = Math.max(24, off.length());
    const elev = Math.max(0.35, Math.min(1.25, Math.asin(Math.max(-1, Math.min(1, off.y / dist)))));
    const pos = new THREE.Vector3(tgt.x, tgt.y + Math.sin(elev) * dist, tgt.z + Math.cos(elev) * dist);
    this.camTransition = {
      startPos: this.perspCam.position.clone(),
      endPos: pos,
      startTgt: tgt.clone(),
      endTgt: tgt.clone(),
      t: 0
    };
  }

  setEvacuation(on) {
    if (this.roleMode !== 'MANAGER' && on && !this.isLayerAllowedForRole('evakuasi')) {
      this.evacuation = false;
    } else {
      this.evacuation = Boolean(on);
    }
    this.buildEvacuation();
  }

  setData(unifiedMap, zoneInfos = []) {
    this.rawData = unifiedMap;
    this.enforcePermissionOnLayers();
    this.data = sanitizeMapDataForRole(unifiedMap, this.roleMode, this.petugasPermissions);
    this.zoneLookup = new Map();
    (Array.isArray(zoneInfos) ? zoneInfos : []).forEach((zi) => {
      if (zi && zi.zoneId) this.zoneLookup.set(String(zi.zoneId), zi);
      if (zi && zi.nama) this.zoneLookup.set(`name:${normName(zi.nama)}`, zi);
    });
    this.rebuildAll();
  }

  updateZonesInfo(zoneInfos = [], opts = {}) {
    this.zoneLookup = new Map();
    (Array.isArray(zoneInfos) ? zoneInfos : []).forEach((zi) => {
      if (zi && zi.zoneId) this.zoneLookup.set(String(zi.zoneId), zi);
      if (zi && zi.nama) this.zoneLookup.set(`name:${normName(zi.nama)}`, zi);
    });
    if (opts && opts.lightweight && this.meshById.size > 0) {
      this.refreshFilterHighlightOnly();
      return;
    }
    this.rebuildOverlaysAndLabels();
    this.updateSelectionHighlight();
    this.requestRender();
  }

  /**
   * Pembaruan spotlight/filter ringan tanpa memanggil rebuildAll() ataupun rebuildOverlaysAndLabels().
   * Mengubah opacity mesh, overlay cap, badal ring, dan visibilitas label yang sudah ada secara in-place
   * sehingga 0 CanvasTexture baru dibuat & 0 kebocoran memori GPU di tablet low-spec.
   */
  refreshFilterHighlightOnly(zoneInfos) {
    if (Array.isArray(zoneInfos)) {
      this.zoneLookup = new Map();
      zoneInfos.forEach((zi) => {
        if (zi && zi.zoneId) this.zoneLookup.set(String(zi.zoneId), zi);
        if (zi && zi.nama) this.zoneLookup.set(`name:${normName(zi.nama)}`, zi);
      });
    }
    if (!this.data || !Array.isArray(this.data.objects)) return;
    const isGhibli = this.visualTheme === 'GHIBLI';
    const isXray = Boolean(this.xray);
    const is2D = this.viewMode === '2D';
    const visByObjId = new Map();

    this.data.objects.forEach((obj) => {
      if (!obj || obj._deleted) return;
      const zi = this.getZoneInfoForObj(obj);
      const isVisibleFilter = this.roleMode === 'PETUGAS'
        ? this.isZoneMatchingPetugasFilter(zi)
        : (!zi || zi.visible !== false);
      visByObjId.set(obj.id, isVisibleFilter);

      const node = this.meshById.get(obj.id);
      if (node) {
        if (obj.bentuk === 'area_2d') {
          const targetOp = isVisibleFilter ? (zi ? 0.68 : 0.92) : 0.14;
          const std = node.userData?._stdMat || node.material;
          const mats = [std, node.userData?._toonMat].filter(Boolean);
          mats.forEach((m) => {
            m.transparent = true;
            m.opacity = targetOp;
            m.needsUpdate = true;
          });
          node.children?.forEach((ch) => {
            if (ch.isLineSegments && ch.material) {
              ch.material.opacity = isVisibleFilter ? 0.92 : 0.25;
              ch.material.needsUpdate = true;
            }
          });
        } else {
          node.traverse((ch) => {
            if (!ch.isMesh || !ch.material) return;
            const std = ch.userData?._stdMat || ch.material;
            const stdArr = Array.isArray(std) ? std : [std];
            const toonArr = ch.userData?._toonMat
              ? (Array.isArray(ch.userData._toonMat) ? ch.userData._toonMat : [ch.userData._toonMat])
              : [];
            for (let i = 0; i < stdArr.length; i++) {
              const m = stdArr[i];
              if (!m) continue;
              if (m.userData._origOpacity === undefined) {
                m.userData._origOpacity = m.opacity;
                m.userData._origTransparent = Boolean(m.transparent);
              }
              const baseOp = m.userData._origOpacity;
              const baseTr = m.userData._origTransparent;
              let nextOp = isVisibleFilter ? baseOp : 0.24;
              let nextTr = !isVisibleFilter || baseTr;
              if (isXray) {
                nextOp = Math.min(nextOp, 0.28);
                nextTr = true;
              }
              m.opacity = nextOp;
              m.transparent = nextTr;
              m.needsUpdate = true;
              if (isGhibli && toonArr[i]) {
                toonArr[i].opacity = nextOp;
                toonArr[i].transparent = nextTr;
                toonArr[i].needsUpdate = true;
              }
            }
          });
        }
      }

      // Perbarui cap overlay bangunan 3D secara in-place
      const ov = this.overlayByObjId.get(obj.id);
      if (ov && ov.cap && ov.cap.material) {
        if (zi) {
          ov.cap.material.color.set(this.getOverlayColor(obj, zi));
        }
        ov.cap.material.opacity = isVisibleFilter ? (is2D ? 0.88 : 0.72) : 0.16;
        ov.cap.material.needsUpdate = true;
        if (ov.border && ov.border.material) {
          ov.border.material.color.set(zi && zi.isBadal && isVisibleFilter ? '#7c3aed' : '#ffffff');
          ov.border.material.opacity = isVisibleFilter ? 0.92 : 0.18;
          ov.border.material.needsUpdate = true;
        }
      }
    });

    // Perbarui ring Badal secara in-place
    if (this.badalRings.length) {
      this.badalRings.forEach((b) => {
        if (b && b.mesh && b.objId !== undefined) {
          b.mesh.visible = visByObjId.get(b.objId) !== false;
        }
      });
    }

    // Perbarui visibilitas label yang sudah ada secara in-place (0 CanvasTexture baru)
    if (this.labelSprites.length) {
      this.labelSprites.forEach((sp) => {
        const oid = sp.userData?.objId;
        if (oid !== undefined && visByObjId.has(oid)) {
          sp.userData.filterVisible = visByObjId.get(oid);
        }
      });
      this.updateLabelDensity();
    }

    this.updateSelectionHighlight();
    this.requestRender();
  }

  applySpotlightFilter(zoneInfos) {
    return this.refreshFilterHighlightOnly(zoneInfos);
  }

  getZoneInfoForObj(obj) {
    if (!obj) return null;
    if (obj.zoneId && this.zoneLookup.has(String(obj.zoneId))) return this.zoneLookup.get(String(obj.zoneId));
    if (this.zoneLookup.has(String(obj.id))) return this.zoneLookup.get(String(obj.id));
    const byName = this.zoneLookup.get(`name:${normName(obj.nama)}`);
    return byName || null;
  }

    // Helper sinkronisasi tautan zoneId setelah pullFromGoogleSheets
  linkZonesToObjects(zones = []) {
    if (!this.data || !Array.isArray(this.data.objects) || !Array.isArray(zones)) return;
    const objByNorm = new Map();
    this.data.objects.forEach((o) => {
      if (!o || o._deleted) return;
      const k = normName(o.nama);
      if (!objByNorm.has(k)) objByNorm.set(k, o);
    });
    zones.forEach((z) => {
      if (!z || !z.id) return;
      const existing = this.data.objects.find((o) => o && String(o.zoneId) === String(z.id));
      if (existing) return;
      const targetName = matchLegacyZoneToObjectName(z);
      const matched = objByNorm.get(normName(targetName)) || objByNorm.get(normName(z.name));
      if (matched && !matched.zoneId) {
        matched.zoneId = z.id;
      }
    });
  }

  // Helper warna overlay (seragam Belum=#f43f5e, Proses=#f59e0b, Sudah=#10b981, Badal=badge violet/amber, Kendala=!)
  isZoneMatchingPetugasFilter(zi) {
    if (this.roleMode !== 'PETUGAS') return true;
    if (!zi) return this.petugasScope === 'ALL' && this.petugasStatusFilter === 'ALL';
    if (this.petugasScope === 'MINE' && !zi.isMine) return false;
    const f = this.petugasStatusFilter || 'ALL';
    if (f === 'ALL') return true;
    if (f === 'Belum') return zi.status === 'Belum';
    if (f === 'Proses') return zi.status === 'Proses';
    if (f === 'Sudah') return zi.status === 'Sudah';
    if (f === 'Badal') return Boolean(zi.isBadal);
    if (f === 'Kendala') return Number(zi.kendala || 0) > 0;
    return true;
  }

  getOverlayColor(obj, zi) {
    if (this.roleMode === 'PUBLIC') {
      if (!zi) return obj.warna || '#94a3b8';
      return zi.color || obj.warna || '#94a3b8';
    }
    const isPetugas = this.roleMode === 'PETUGAS';
    if (isPetugas) {
      if (!zi) return '#cbd5e1';
      if (this.petugasScope === 'MINE' && !zi.isMine) return '#cbd5e1';
      if (!this.isZoneMatchingPetugasFilter(zi)) return '#cbd5e1';
      if (zi.status === 'Sudah') return '#10b981';
      if (zi.status === 'Proses') return '#f59e0b';
      return '#f43f5e';
    }
    if (this.colorMode === 'STATUS') {
      if (!zi) return obj.warna || '#94a3b8';
      if (zi.status === 'Sudah') return '#10b981';
      if (zi.status === 'Proses') return '#f59e0b';
      return '#f43f5e';
    }
    return zi?.color || obj.warna || '#94a3b8';
  }

  // =============================================================================
  // 5. BUILDER SCENE THREE.JS
  // =============================================================================
  buildGroundAndFence() {
    clearGroup(this.gGround);
    this.grassMat = new THREE.MeshStandardMaterial({ color: KONFIG_SEKOLAH.warnaRumput, roughness: 0.96 });
    const grass = new THREE.Mesh(
      new THREE.PlaneGeometry(420, 340),
      this.grassMat
    );
    grass.rotation.x = -Math.PI / 2;
    grass.position.y = -0.14;
    grass.receiveShadow = true;
    this.gGround.add(grass);

    this.yardMat = new THREE.MeshStandardMaterial({ color: KONFIG_SEKOLAH.warnaHalaman, roughness: 0.92 });
    const yard = new THREE.Mesh(
      new THREE.BoxGeometry(WORLD_W + 4, 0.22, WORLD_D + 4),
      this.yardMat
    );
    yard.position.set(0, -0.05, 0);
    yard.receiveShadow = true;
    this.gGround.add(yard);

    this.fenceEdgeMat = new THREE.LineBasicMaterial({ color: '#0d513d', transparent: true, opacity: 0.35 });
    const edge = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(WORLD_W + 4.3, 0.24, WORLD_D + 4.3)),
      this.fenceEdgeMat
    );
    edge.position.set(0, 0.02, 0);
    this.gGround.add(edge);

    this.gGrid = new THREE.GridHelper(220, 110, '#0f766e', '#64748b');
    this.gGrid.position.y = 0.09;
    this.gGrid.material.opacity = 0.24;
    this.gGrid.material.transparent = true;
    this.gGrid.visible = this.layers.grid;
    this.gGround.add(this.gGrid);

    const kompas = buatSpriteLabel('U ↑ UTARA', '#0f172a', '#fde047', 0.72);
    kompas.position.set(0, 2.2, -WORLD_D / 2 - 5.5);
    this.gGround.add(kompas);

    // Pagar
    const pagarMat = new THREE.MeshStandardMaterial({ color: '#d7ddd8', roughness: 0.8 });
    const capMat = new THREE.MeshStandardMaterial({ color: '#0d513d', roughness: 0.65 });
    this.pagarMat = pagarMat;
    this.capMat = capMat;
    const addFence = (x0, y0, x1, y1) => {
      const pw = Math.max(0.35, Math.abs(x1 - x0) * KONFIG_SEKOLAH.skala);
      const pd = Math.max(0.35, Math.abs(y1 - y0) * KONFIG_SEKOLAH.skala);
      const m = new THREE.Mesh(new THREE.BoxGeometry(pw, 1.35, pd), pagarMat);
      m.position.set(ke3DX((x0 + x1) / 2), 0.68, ke3DZ((y0 + y1) / 2));
      const t = new THREE.Mesh(new THREE.BoxGeometry(pw + 0.08, 0.16, pd + 0.08), capMat);
      t.position.set(m.position.x, 1.4, m.position.z);
      this.gGround.add(m, t);
    };
    addFence(0, -8, 1830, 0);
    addFence(1826, 0, 1834, 1005);
    addFence(0, 0, 8, 830);
    addFence(0, 880, 8, 1300);
    addFence(0, 998, 430, 1006);
    addFence(516, 998, 1830, 1006);
    addFence(0, 1296, 355, 1304);

    // Titik kumpul
    KONFIG_SEKOLAH.titikKumpulList.forEach((tk) => {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(dScale(tk.radius) * 0.72, dScale(tk.radius), 36),
        new THREE.MeshBasicMaterial({ color: '#16a34a', side: THREE.DoubleSide, transparent: true, opacity: 0.75 })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(ke3DX(tk.x), 0.34, ke3DZ(tk.y));
      const disk = new THREE.Mesh(
        new THREE.CircleGeometry(dScale(tk.radius) * 0.72, 36),
        new THREE.MeshBasicMaterial({ color: '#22c55e', transparent: true, opacity: 0.18, side: THREE.DoubleSide })
      );
      disk.rotation.x = -Math.PI / 2;
      disk.position.set(ke3DX(tk.x), 0.32, ke3DZ(tk.y));
      this.gGround.add(ring, disk);
    });
  }

  buildGableRoof(w, d, roofH, color, arah = 'x') {
    const shape = new THREE.Shape();
    const mat = new THREE.MeshStandardMaterial({ map: buatTeksturGenteng(color || KONFIG_SEKOLAH.warnaAtapDefault), roughness: 0.78 });
    this.xrayMats.push({ mat, baseOpacity: 1, baseTransparent: false });
    let geo;
    if (arah === 'x') {
      shape.moveTo(-d / 2, 0);
      shape.lineTo(d / 2, 0);
      shape.lineTo(0, roofH);
      shape.closePath();
      geo = new THREE.ExtrudeGeometry(shape, { depth: w, bevelEnabled: false });
      geo.translate(0, 0, -w / 2);
      geo.rotateY(Math.PI / 2);
    } else {
      shape.moveTo(-w / 2, 0);
      shape.lineTo(w / 2, 0);
      shape.lineTo(0, roofH);
      shape.closePath();
      geo = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false });
      geo.translate(0, 0, -d / 2);
    }
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    return mesh;
  }

  rebuildAll() {
    if (!this.data || !this.scene || !this.gBuildings) return;
    this.transform?.detach();
    clearGroup(this.gBuildings);
    clearGroup(this.gRoofs);
    clearGroup(this.gAreas2D);
    clearGroup(this.gDecor);
    clearGroup(this.gExplodeGuides);
    this.pickables = [];
    this.meshById.clear();
    this.xrayMats = [];
    this.nightGlowMats = [];
    this.ghibliOutlines = [];

    const tL = KONFIG_SEKOLAH.tinggiLantai;
    const gap = this.getFloorGap();
    const objects = Array.isArray(this.data.objects) ? this.data.objects : [];

    // 1) Render setiap objek berdasarkan SKEMA TUNGGAL (bangunan_3d vs area_2d)
    objects.forEach((obj) => {
      if (!obj || obj._deleted) return;
      const lantai = Number(obj.lantai || 1);
      if (this.activeFloor !== 0 && lantai > this.activeFloor) return;

      const w = Math.max(0.5, Number(obj.w) || 3);
      const d = Math.max(0.5, Number(obj.d) || 3);
      const isFlat = obj.bentuk === 'area_2d';
      const h = isFlat ? Math.max(0.14, Math.min(0.8, Number(obj.h) || 0.22)) : Math.max(1.0, Number(obj.h) || 2.9);
      const yBase = this.getFloorYBase(lantai);
      const zi = this.getZoneInfoForObj(obj);
      const isVisibleFilter = !zi || zi.visible !== false;

      if (isFlat) {
        // HAMPARAN DATAR 2D (semi-transparan + garis tepi tegas)
        const baseColor = obj.jenisLain === 'kolam'
          ? '#0ea5e9'
          : (zi ? this.getOverlayColor(obj, zi) : (obj.warna || '#10b981'));
        const mat = new THREE.MeshStandardMaterial({
          color: baseColor,
          roughness: obj.jenisLain === 'kolam' ? 0.2 : 0.88,
          transparent: true,
          opacity: isVisibleFilter ? (zi ? 0.68 : 0.92) : 0.14
        });
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
        mesh.position.set(Number(obj.x) || 0, yBase + h / 2, Number(obj.z) || 0);
        mesh.rotation.y = THREE.MathUtils.degToRad(Number(obj.rotasi || 0));
        mesh.receiveShadow = true;
        mesh.userData = { objId: obj.id, objType: 'object' };

        const outline = new THREE.LineSegments(
          new THREE.EdgesGeometry(new THREE.BoxGeometry(w + 0.06, h + 0.04, d + 0.06)),
          new THREE.LineBasicMaterial({ color: zi ? '#ffffff' : '#0f172a', transparent: true, opacity: isVisibleFilter ? 0.92 : 0.25 })
        );
        mesh.add(outline);

        this.gAreas2D.add(mesh);
        this.meshById.set(obj.id, mesh);
        this.pickables.push({ mesh, meta: { tipe: 'object', id: obj.id, ref: obj, zoneInfo: zi, mesh } });
      } else {
        // BANGUNAN 3D (dinding, warna pita, atap pelana / kubah masjid)
        const grp = new THREE.Group();
        grp.position.set(Number(obj.x) || 0, yBase, Number(obj.z) || 0);
        grp.rotation.y = THREE.MathUtils.degToRad(Number(obj.rotasi || 0));
        grp.userData = { objId: obj.id, objType: 'object' };

        const arah = obj.arah || (w >= d ? 'x' : 'z');
        const wallColor = obj.warnaDinding || '#f8fafc';
        const accentColor = obj.warna || '#3b82f6';
        const roofColor = obj.warnaAtap || KONFIG_SEKOLAH.warnaAtapDefault;

        if (obj.jenisLain === 'masjid') {
          const matD = new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.8 });
          const matA = new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.55 });
          this.xrayMats.push({ mat: matD, baseOpacity: 1, baseTransparent: false }, { mat: matA, baseOpacity: 1, baseTransparent: false });
          const body = new THREE.Mesh(new THREE.BoxGeometry(w, h * 0.72, d), matD);
          body.position.y = h * 0.36;
          body.castShadow = true;
          body.receiveShadow = true;
          const roofBase = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.45, d + 0.5), matA);
          roofBase.position.y = h * 0.72 + 0.22;
          const dome = new THREE.Mesh(new THREE.SphereGeometry(Math.min(w, d) * 0.32, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), matA);
          dome.position.y = h * 0.72 + 0.42;
          const spire = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.1, 8), new THREE.MeshStandardMaterial({ color: '#eab308', metalness: 0.6 }));
          spire.position.y = h * 0.72 + Math.min(w, d) * 0.32 + 0.85;
          grp.add(body, roofBase, dome, spire);
        } else if (obj.jenisLain === 'gerbang') {
          const matG = new THREE.MeshStandardMaterial({ color: wallColor || '#0d513d', roughness: 0.65 });
          const t1 = new THREE.Mesh(new THREE.BoxGeometry(0.65, h, 0.65), matG);
          t1.position.set(-w / 2 + 0.3, h / 2, 0);
          const t2 = t1.clone();
          t2.position.x = w / 2 - 0.3;
          const beam = new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, 0.68, 0.8), matG);
          beam.position.set(0, h + 0.2, 0);
          grp.add(t1, t2, beam);
        } else if (obj.jenisLain === 'greenhouse') {
          const matGh = new THREE.MeshStandardMaterial({ color: wallColor || '#d9f99d', transparent: true, opacity: 0.68, roughness: 0.28 });
          const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), matGh);
          body.position.y = h / 2;
          grp.add(body);
        } else {
          const matSide = new THREE.MeshStandardMaterial({ map: buatTeksturDindingPolos(wallColor), roughness: 0.85 });
          const matFront = new THREE.MeshStandardMaterial({ map: buatTeksturDinding(obj.nama, accentColor, wallColor, obj.kondisi || 'Baik'), roughness: 0.8 });
          const matTop = new THREE.MeshStandardMaterial({ color: zi ? this.getOverlayColor(obj, zi) : accentColor, roughness: 0.72 });
          const matBot = new THREE.MeshStandardMaterial({ color: '#c8ccc7', roughness: 0.9 });
          [matSide, matFront, matTop].forEach((m) => this.xrayMats.push({ mat: m, baseOpacity: 1, baseTransparent: false }));
          this.nightGlowMats.push(matFront);
          if (this.themeMode === 'dark') {
            matFront.emissive.set('#1e3a5f');
            matFront.emissiveIntensity = 0.24;
          }
          const mats = arah === 'x'
            ? [matSide, matSide, matTop, matBot, matFront, matFront]
            : [matFront, matFront, matTop, matBot, matSide, matSide];
          const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats);
          body.position.y = h / 2;
          body.castShadow = true;
          body.receiveShadow = true;
          grp.add(body);

          // Garis outline tipis khusus skin Ghibli (tidak mengubah geometri, hanya visibilitas)
          const gOutline = new THREE.LineSegments(
            new THREE.EdgesGeometry(new THREE.BoxGeometry(w + 0.03, h + 0.03, d + 0.03)),
            new THREE.LineBasicMaterial({ color: '#334155', transparent: true, opacity: 0.3 })
          );
          gOutline.position.y = h / 2;
          gOutline.visible = this.visualTheme === 'GHIBLI';
          grp.add(gOutline);
          this.ghibliOutlines.push(gOutline);

          // Atap untuk bangunan mandiri (non-ruang blok bertingkat)
          if (obj._source !== 'blok') {
            const roof = this.buildGableRoof(w + 0.5, d + 0.5, obj.jenisLain === 'aula' ? 2.0 : 1.0, roofColor, arah);
            roof.position.y = h;
            grp.add(roof);
          }
        }

        if (!isVisibleFilter) {
          const dimOpacity = 0.24;
          grp.traverse((ch) => {
            if (ch.isMesh && ch.material) {
              const ms = Array.isArray(ch.material) ? ch.material : [ch.material];
              ms.forEach((m) => {
                if (m.userData._origOpacity === undefined) {
                  m.userData._origOpacity = m.opacity;
                  m.userData._origTransparent = Boolean(m.transparent);
                }
                m.transparent = true;
                m.opacity = dimOpacity;
              });
            }
          });
        }

        this.gBuildings.add(grp);
        this.meshById.set(obj.id, grp);
        grp.traverse((ch) => {
          if (ch.isMesh) this.pickables.push({ mesh: ch, meta: { tipe: 'object', id: obj.id, ref: obj, zoneInfo: zi, mesh: grp } });
        });
      }
    });

    // 2) Atap pelana gabungan per Blok Gedung (sumber kanonis dari data.bloks, fallback BLOK_AWAL)
    if (this.activeFloor === 0) {
      const blokList = (Array.isArray(this.data.bloks) && this.data.bloks.length > 0) ? this.data.bloks : BLOK_AWAL;
      blokList.forEach((blok) => {
        const rooms = objects.filter((o) => o && !o._deleted && o.blokId === blok.id && o.bentuk === 'bangunan_3d');
        if (!rooms.length) return;
        const maxL = Math.max(...rooms.map((r) => Number(r.lantai || 1)));
        const xs = rooms.flatMap((r) => [r.x - r.w / 2, r.x + r.w / 2]);
        const zs = rooms.flatMap((r) => [r.z - r.d / 2, r.z + r.d / 2]);
        const minX = Math.min(...xs);
        const maxX = Math.max(...xs);
        const minZ = Math.min(...zs);
        const maxZ = Math.max(...zs);
        const rw = maxX - minX + 0.9;
        const rd = maxZ - minZ + 0.9;
        const roof = this.buildGableRoof(rw, rd, KONFIG_SEKOLAH.tinggiAtap, blok.warnaAtap, blok.arah || 'x');
        const roofBaseY = (maxL - 1) * (tL + gap) + tL + 0.08 + (gap > 0 ? gap * 0.45 : 0);
        roof.position.set((minX + maxX) / 2, roofBaseY, (minZ + maxZ) / 2);
        this.gRoofs.add(roof);

        // Garis pandu putus-putus vertikal saat Exploded Floor View aktif
        if (this.exploded && maxL >= 2) {
          const guideMat = new THREE.LineDashedMaterial({
            color: this.themeMode === 'dark' ? '#94a3b8' : '#475569',
            dashSize: 0.55,
            gapSize: 0.45,
            transparent: true,
            opacity: 0.65
          });
          const corners = [
            [minX, minZ], [maxX, minZ], [maxX, maxZ], [minX, maxZ]
          ];
          corners.forEach(([cx, cz]) => {
            const gGeo = new THREE.BufferGeometry().setFromPoints([
              new THREE.Vector3(cx, 0.2, cz),
              new THREE.Vector3(cx, roofBaseY, cz)
            ]);
            const ln = new THREE.Line(gGeo, guideMat);
            ln.computeLineDistances();
            this.gExplodeGuides.add(ln);
          });
        }
      });
    }

    this.gBuildings.visible = this.layers.bangunan3d;
    this.gRoofs.visible = this.layers.bangunan3d;
    this.gAreas2D.visible = this.layers.area2d;

    this.buildDecor();
    this.rebuildOverlaysAndLabels();
    this.buildUtilities();
    this.buildCctv();
    this.buildK3();
    this.buildPoi();
    this.buildEvacuation();
    this.updateSelectionHighlight();
    if (this.xray) this.setXray(true);
    this.syncMaterialsForVisualTheme();
    this.applyAtmosphereVisuals();
    this.attachTransformForSelection();
    this.requestRender();
  }

  rebuildOverlaysAndLabels() {
    clearGroup(this.gOverlays);
    clearGroup(this.gLabels);
    clearGroup(this.gBadalPulses);
    this.badalRings = [];
    this.labelSprites = [];
    this.overlayByObjId = new Map();
    if (!this.data) return;

    const tL = KONFIG_SEKOLAH.tinggiLantai;
    const is2D = this.viewMode === '2D';
    const objects = Array.isArray(this.data.objects) ? this.data.objects : [];

    objects.forEach((obj) => {
      if (!obj || obj._deleted) return;
      const lantai = Number(obj.lantai || 1);
      if (this.activeFloor !== 0 && lantai > this.activeFloor) return;
      const zi = this.getZoneInfoForObj(obj);
      const isVisible = this.roleMode === 'PETUGAS'
        ? this.isZoneMatchingPetugasFilter(zi)
        : (!zi || zi.visible !== false);
      const isFlat = obj.bentuk === 'area_2d';
      const w = Math.max(0.5, Number(obj.w) || 3);
      const d = Math.max(0.5, Number(obj.d) || 3);
      const h = isFlat ? Math.max(0.14, Math.min(0.8, Number(obj.h) || 0.22)) : Math.max(1.0, Number(obj.h) || 2.9);
      const yBase = this.getFloorYBase(lantai);
      const yTop = isFlat ? yBase + h : yBase + h + (obj._source !== 'blok' ? 0.9 : 0);

      // Pulse Ring Badal lembut di dasar bangunan / area saat mode PUBLIC
      if (this.roleMode === 'PUBLIC' && zi && zi.isBadal) {
        const innerR = Math.max(0.8, Math.min(w, d) * 0.42);
        const outerR = innerR + 0.42;
        const rMat = new THREE.MeshBasicMaterial({
          color: '#a78bfa',
          side: THREE.DoubleSide,
          transparent: true,
          opacity: this.isLowSpec ? 0.62 : 0.72,
          depthWrite: false
        });
        const ring = new THREE.Mesh(new THREE.RingGeometry(innerR, outerR, this.isLowSpec ? 20 : 36), rMat);
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(Number(obj.x) || 0, yBase + (isFlat ? 0.28 : 0.14), Number(obj.z) || 0);
        ring.renderOrder = 21;
        ring.visible = isVisible;
        this.gBadalPulses.add(ring);
        this.badalRings.push({ mesh: ring, mat: rMat, phase: (Number(obj.x) || 0) * 0.25, objId: obj.id });
      }

      // Overlay warna plotting petugas / status di atas bangunan 3D (termasuk di Mode 2D)
      if (zi && !isFlat) {
        const col = this.getOverlayColor(obj, zi);
        const capH = is2D ? 0.24 : 0.36;
        const overlayY = is2D ? (yTop + 2.4) : (yTop + 0.35);
        const cap = new THREE.Mesh(
          new THREE.BoxGeometry(Math.max(0.45, w - 0.06), capH, Math.max(0.45, d - 0.06)),
          new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: isVisible ? (is2D ? 0.88 : 0.72) : 0.16, depthTest: false })
        );
        cap.position.set(obj.x, overlayY, obj.z);
        cap.rotation.y = THREE.MathUtils.degToRad(Number(obj.rotasi || 0));
        cap.renderOrder = 22;
        this.gOverlays.add(cap);

        const border = new THREE.LineSegments(
          new THREE.EdgesGeometry(new THREE.BoxGeometry(w, capH + 0.02, d)),
          new THREE.LineBasicMaterial({ color: zi.isBadal && isVisible ? '#7c3aed' : '#ffffff', transparent: true, opacity: isVisible ? 0.92 : 0.18, depthTest: false })
        );
        cap.add(border);
        this.overlayByObjId.set(obj.id, { cap, border, obj });
      }

      // Badge kendala (!) atau badal (↺) — disembunyikan total pada mode PUBLIC
      if (this.roleMode !== 'PUBLIC' && zi && (zi.kendala > 0 || zi.isBadal) && (this.roleMode !== 'PETUGAS' || this.petugasScope === 'ALL' || zi.isMine)) {
        const ikon = zi.kendala > 0 ? '!' : '↺';
        const warna = zi.kendala > 0 ? '#dc2626' : '#7c3aed';
        const sp = buatSpriteIkon(ikon, warna, is2D ? 0.68 : 0.75, '#fef08a');
        sp.position.set(obj.x + w * 0.25, yTop + (is2D ? 3.5 : 2.3), obj.z - d * 0.2);
        this.gOverlays.add(sp);
      }

      // Label Ruang & Petugas (dibuat sekali, visibilitas filter diatur in-place oleh updateLabelDensity)
      const eligibleLabel = this.layers.labels && (zi || obj._source === 'lain' || obj.kategori === 'kebersihan' || is2D);
      if (eligibleLabel && (w >= 1.6 || d >= 1.6)) {
        const shortStaff = zi?.petugas && zi.petugas !== '-' ? zi.petugas.replace(/^Bapak\s+|^Ibu\s+/i, '').split(' ')[0] : '';
        const bgCol = zi ? this.getOverlayColor(obj, zi) : (isFlat ? '#334155' : '#0f172a');
        const sub = (is2D && shortStaff) ? `${(this.roleMode !== 'PUBLIC' && zi.isBadal) ? '🔄 ' : ''}${shortStaff}` : '';
        const scaleLbl = Math.max(0.46, Math.min(0.82, Math.min(w, d) * 0.14));
        const sp = buatSpriteLabel(obj.nama, bgCol, '#ffffff', scaleLbl, sub);
        sp.position.set(obj.x, yTop + (is2D ? 4.2 : 1.75), obj.z);
        sp.userData = { areaSize: w * d, hasZone: Boolean(zi), objId: obj.id, filterVisible: isVisible };
        this.gLabels.add(sp);
        this.labelSprites.push(sp);
      }
    });

    this.gOverlays.visible = this.layers.area2d;
    this.gLabels.visible = this.layers.labels;
    this.updateLabelDensity();
    this.requestRender();
  }

  updateLabelDensity() {
    if (!this.labelSprites.length || !this.hostEl) return;
    const w = this.hostEl.clientWidth || 800;
    const isSmall = w <= 640;
    const is2D = this.viewMode === '2D';
    const zoom = is2D ? (this.orthoCam.zoom || 1) : 1;

    this.labelSprites.forEach((sp) => {
      if (!this.layers.labels) { sp.visible = false; return; }
      const { areaSize, hasZone, objId, filterVisible } = sp.userData || {};
      if (objId === this.selectedId) { sp.visible = true; return; }
      if (filterVisible === false) { sp.visible = false; return; }
      if (isSmall && zoom < 1.35) {
        sp.visible = hasZone ? areaSize >= 18 : areaSize >= 38;
      } else if (is2D && zoom < 0.85) {
        sp.visible = areaSize >= 12;
      } else {
        sp.visible = true;
      }
    });
  }

  buildDecor() {
    clearGroup(this.gDecor);
    this.decorMeshById.clear();
    this.pickables = this.pickables.filter((p) => p.meta.tipe !== 'decor');
    const items = Array.isArray(this.data?.decor) ? this.data.decor : [];
    items.forEach((o) => {
      if (!o || o._deleted) return;
      const g = this.createDecorMesh(o);
      g.position.set(ke3DX(o.x), 0.12, ke3DZ(o.y));
      g.rotation.y = THREE.MathUtils.degToRad(Number(o.rotasi || 0));
      g.userData = { decorId: o.id };
      this.gDecor.add(g);
      this.decorMeshById.set(String(o.id), g);
      g.traverse((ch) => {
        if (ch.isMesh || ch.isSprite) {
          this.pickables.push({ mesh: ch, meta: { tipe: 'decor', id: o.id, ref: o, mesh: g } });
        }
      });
    });
    this.gDecor.visible = this.layers.decor;
  }

  createDecorMesh(o) {
    const g = new THREE.Group();
    const s = Number(o.skala || 1);
    if (o.jenis === 'pohon') {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * s, 0.25 * s, 1.5 * s, 6), new THREE.MeshStandardMaterial({ color: '#6b4423', roughness: 0.9 }));
      trunk.position.y = 0.75 * s;
      const leaves = new THREE.Mesh(new THREE.IcosahedronGeometry(1.15 * s, 0), new THREE.MeshStandardMaterial({ color: o.warna || '#3a7d34', roughness: 0.85 }));
      leaves.position.y = 2.05 * s;
      leaves.castShadow = true;
      g.add(trunk, leaves);
    } else if (o.jenis === 'gazebo') {
      const floor = new THREE.Mesh(new THREE.BoxGeometry(2.1 * s, 0.22, 2.1 * s), new THREE.MeshStandardMaterial({ color: '#d6d3d1', roughness: 0.85 }));
      floor.position.y = 0.11;
      const pMat = new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.8 });
      [[-0.85, -0.85], [0.85, -0.85], [-0.85, 0.85], [0.85, 0.85]].forEach(([tx, tz]) => {
        const t = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.7 * s, 0.14), pMat);
        t.position.set(tx * s, 0.95 * s, tz * s);
        g.add(t);
      });
      const roof = new THREE.Mesh(new THREE.ConeGeometry(1.85 * s, 1.25 * s, 4), new THREE.MeshStandardMaterial({ color: o.warna || '#e06d2c', roughness: 0.7 }));
      roof.rotation.y = Math.PI / 4;
      roof.position.y = 2.35 * s;
      roof.castShadow = true;
      g.add(floor, roof);
    } else if (o.jenis === 'mobil') {
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.3 * s, 0.55 * s, 2.6 * s), new THREE.MeshStandardMaterial({ color: o.warna || '#1e3a8a', roughness: 0.4, metalness: 0.3 }));
      body.position.y = 0.45 * s;
      const cab = new THREE.Mesh(new THREE.BoxGeometry(1.15 * s, 0.45 * s, 1.45 * s), new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.3 }));
      cab.position.set(0, 0.88 * s, -0.1 * s);
      g.add(body, cab);
    } else if (o.jenis === 'motor') {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.45 * s, 0.65 * s, 1.2 * s), new THREE.MeshStandardMaterial({ color: o.warna || '#334155', roughness: 0.5 }));
      m.position.y = 0.35 * s;
      g.add(m);
    } else if (o.jenis === 'bendera') {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.13, 8.2, 8), new THREE.MeshStandardMaterial({ color: '#e5e7eb', metalness: 0.6, roughness: 0.3 }));
      pole.position.y = 4.1;
      const red = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.48, 0.05), new THREE.MeshBasicMaterial({ color: '#dc2626' }));
      red.position.set(0.82, 7.65, 0);
      const white = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.48, 0.05), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
      white.position.set(0.82, 7.17, 0);
      g.add(pole, red, white);
    } else if (o.jenis === 'sumur') {
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(1.15 * s, 1.2 * s, 0.95 * s, 16, 1, true), new THREE.MeshStandardMaterial({ color: o.warna || '#78716c', side: THREE.DoubleSide }));
      rim.position.y = 0.48 * s;
      const water = new THREE.Mesh(new THREE.CircleGeometry(1.0 * s, 16), new THREE.MeshStandardMaterial({ color: '#0284c7' }));
      water.rotation.x = -Math.PI / 2;
      water.position.y = 0.55 * s;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(1.65 * s, 0.95 * s, 4), new THREE.MeshStandardMaterial({ color: '#b45309' }));
      roof.rotation.y = Math.PI / 4;
      roof.position.y = 2.4 * s;
      g.add(rim, water, roof);
    } else if (o.jenis === 'toren_air') {
      const legMat = new THREE.MeshStandardMaterial({ color: '#475569' });
      [[-0.65, -0.65], [0.65, -0.65], [-0.65, 0.65], [0.65, 0.65]].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14 * s, 2.2 * s, 0.14 * s), legMat);
        leg.position.set(lx * s, 1.1 * s, lz * s);
        g.add(leg);
      });
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.75 * s, 0.75 * s, 1.55 * s, 16), new THREE.MeshStandardMaterial({ color: o.warna || '#0ea5e9' }));
      tank.position.y = 3.05 * s;
      g.add(tank);
    } else if (o.jenis === 'tiang_lampu') {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 3.8 * s, 6), new THREE.MeshStandardMaterial({ color: o.warna || '#334155' }));
      pole.position.y = 1.9 * s;
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.24 * s, 8, 8), new THREE.MeshBasicMaterial({ color: '#fef08a' }));
      bulb.position.y = 3.9 * s;
      g.add(pole, bulb);
    } else if (o.jenis === 'bangku') {
      const b = new THREE.Mesh(new THREE.BoxGeometry(1.5 * s, 0.45 * s, 0.55 * s), new THREE.MeshStandardMaterial({ color: o.warna || '#92400e' }));
      b.position.y = 0.25 * s;
      g.add(b);
    } else if (o.jenis === 'tempat_sampah') {
      const t = new THREE.Mesh(new THREE.CylinderGeometry(0.28 * s, 0.24 * s, 0.72 * s, 8), new THREE.MeshStandardMaterial({ color: o.warna || '#15803d' }));
      t.position.y = 0.36 * s;
      g.add(t);
    } else if (o.jenis === 'label_teks') {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.45 * s, 0.55 * s, 0.16, 12), new THREE.MeshStandardMaterial({ color: o.warna || '#0f172a', roughness: 0.6 }));
      base.position.y = 0.08;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09 * s, 0.11 * s, 1.9 * s, 6), new THREE.MeshStandardMaterial({ color: '#334155' }));
      pole.position.y = 0.95 * s;
      const sp = buatSpriteLabel(o.label || o.nama || o.catatan || 'TEKS', o.warna || '#0f172a', '#ffffff', 0.85 * s);
      sp.position.set(0, 2.5 * s, 0);
      g.add(base, pole, sp);
    } else {
      const box = new THREE.Mesh(new THREE.BoxGeometry(2.0 * s, 1.4 * s, 1.6 * s), new THREE.MeshStandardMaterial({ color: o.warna || '#64748b' }));
      box.position.y = 0.7 * s;
      g.add(box);
    }
    return g;
  }

  buildUtilities() {
    Object.values(this.gUtils).forEach(clearGroup);
    this.elecDots = [];
    this.pickables = this.pickables.filter((p) => p.meta.tipe !== 'utility_line' && p.meta.tipe !== 'utility_pt');
    const um = this.data?.utilityMap || { jalur: [], titik: [] };
    const fl = Number(this.activeFloor || 0);

    URUTAN_JENIS_UTILITAS.forEach((jenis, idx) => {
      const grp = this.gUtils[jenis];
      const allowed = this.isLayerAllowedForRole(jenis);
      grp.visible = Boolean(allowed && this.layers[jenis]);
      if (!grp.visible) return;
      const metaJ = JENIS_UTILITAS[jenis];
      const yOff = 0.85 + idx * 0.25;

      (um.jalur || []).filter((u) => {
        if (!u || u.jenis !== jenis || !Array.isArray(u.pts) || u.pts.length < 2) return false;
        if (fl !== 0) {
          const lineFloor = Number(u.aras || 1);
          const hasPointOnFloor = u.pts.some((pt) => Number(pt[2] || lineFloor) <= fl);
          if (!hasPointOnFloor && lineFloor > fl) return false;
        }
        return true;
      }).forEach((u) => {
        const filteredPts = fl === 0 ? u.pts : u.pts.filter((pt) => Number(pt[2] || u.aras || 1) <= fl);
        const ptsUse = filteredPts.length >= 2 ? filteredPts : u.pts;
        const vecs = ptsUse.map(([x, y, aras]) => new THREE.Vector3(ke3DX(x), (Math.max(1, Number(aras || u.aras || 1)) - 1) * KONFIG_SEKOLAH.tinggiLantai + yOff, ke3DZ(y)));
        const curve = new THREE.CatmullRomCurve3(vecs, false, 'catmullrom', 0.04);
        const radius = TEBAL_JALUR_MAP[u.tebal] || TEBAL_JALUR_MAP.sedang;
        const tube = new THREE.Mesh(
          new THREE.TubeGeometry(curve, Math.max(16, ptsUse.length * 12), radius, 8, false),
          new THREE.MeshBasicMaterial({ color: u.warna || metaJ.warna, depthTest: false, transparent: true, opacity: 0.92 })
        );
        tube.renderOrder = 25;
        grp.add(tube);
        this.pickables.push({ mesh: tube, meta: { tipe: 'utility_line', id: u.id, ref: u, mesh: tube } });

        if (jenis === 'listrik' && this.isLayerAllowedForRole('listrik')) {
          const dGeo = new THREE.SphereGeometry(0.28, 8, 8);
          const dMat = new THREE.MeshBasicMaterial({ color: '#fef08a', depthTest: false });
          for (let i = 0; i < 3; i++) {
            const dot = new THREE.Mesh(dGeo, dMat);
            dot.renderOrder = 26;
            grp.add(dot);
            this.elecDots.push({ dot, curve, offset: i / 3 });
          }
        }
      });

      (um.titik || []).filter((t) => {
        if (!t || t.jenis !== jenis) return false;
        if (fl !== 0 && Number(t.aras || 1) > fl) return false;
        return true;
      }).forEach((t) => {
        const sp = buatSpriteIkon(metaJ.ikon, t.warna || metaJ.warna, 0.82);
        sp.position.set(ke3DX(t.x), (Math.max(1, Number(t.aras || 1)) - 1) * KONFIG_SEKOLAH.tinggiLantai + 2.8, ke3DZ(t.y));
        grp.add(sp);
        this.pickables.push({ mesh: sp, meta: { tipe: 'utility_pt', id: t.id, ref: t, mesh: sp } });
      });
    });
    this.buildUtilityPreview();
  }

  buildUtilityPreview() {
    clearGroup(this.gUtilPreview);
    const ud = this.utilityDraw;
    if (!ud || !ud.pts.length) return;
    const metaJ = JENIS_UTILITAS[ud.jenis] || JENIS_UTILITAS.listrik;
    const vecs = ud.pts.map(([x, y, aras]) => new THREE.Vector3(ke3DX(x), (Math.max(1, aras) - 1) * KONFIG_SEKOLAH.tinggiLantai + 1.4, ke3DZ(y)));
    vecs.forEach((v) => {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 10), new THREE.MeshBasicMaterial({ color: '#ffffff', depthTest: false }));
      b.position.copy(v);
      b.renderOrder = 35;
      this.gUtilPreview.add(b);
    });
    if (vecs.length >= 2) {
      const curve = new THREE.CatmullRomCurve3(vecs, false, 'catmullrom', 0.04);
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, Math.max(16, vecs.length * 10), 0.28, 8, false), new THREE.MeshBasicMaterial({ color: ud.warna || metaJ.warna, depthTest: false }));
      tube.renderOrder = 34;
      this.gUtilPreview.add(tube);
    }
  }

  buildCctv() {
    clearGroup(this.gCctv);
    this.pickables = this.pickables.filter((p) => p.meta.tipe !== 'cctv');
    const allowed = this.isLayerAllowedForRole('cctv');
    this.gCctv.visible = Boolean(allowed && this.layers.cctv);
    if (!this.gCctv.visible) return;
    const fl = Number(this.activeFloor || 0);
    const allowFov = this.layers.fovCctv && this.isLayerAllowedForRole('fovCctv');
    (this.data?.cctv || []).forEach((c) => {
      if (fl !== 0 && Number(c.aras || 1) > fl) return;
      const g = new THREE.Group();
      const y = (Math.max(1, Number(c.aras || 1)) - 1) * KONFIG_SEKOLAH.tinggiLantai + 3.0;
      g.position.set(ke3DX(c.x), y, ke3DZ(c.y));
      const col = c.status === 'Aktif' ? '#16a34a' : '#f59e0b';
      const sp = buatSpriteIkon('📹', col, 0.85);
      g.add(sp);
      if (allowFov) {
        const r = c.jangkauan || 10;
        const fov = THREE.MathUtils.degToRad(c.sudutFOV || 65);
        const geo = new THREE.CircleGeometry(r, 16, -fov / 2, fov);
        geo.rotateX(-Math.PI / 2);
        geo.rotateY(THREE.MathUtils.degToRad(-(c.arahDeg || 0)));
        const cone = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthTest: false }));
        cone.position.y = -y + 0.5;
        g.add(cone);
      }
      this.gCctv.add(g);
      this.pickables.push({ mesh: sp, meta: { tipe: 'cctv', id: c.id, ref: c, mesh: g } });
    });
  }

  buildK3() {
    clearGroup(this.gK3);
    this.pickables = this.pickables.filter((p) => p.meta.tipe !== 'k3');
    const allowed = this.isLayerAllowedForRole('k3');
    this.gK3.visible = Boolean(allowed && this.layers.k3);
    if (!this.gK3.visible) return;
    const fl = Number(this.activeFloor || 0);
    const mapIkon = { apar: ['🧯', '#dc2626'], hydrant: ['🚒', '#b91c1c'], p3k: ['➕', '#16a34a'], genset: ['⚙', '#d97706'], titik_bahaya: ['⚠', '#f59e0b'] };
    (this.data?.k3 || []).forEach((k) => {
      if (fl !== 0 && Number(k.aras || 1) > fl) return;
      const [sim, w] = mapIkon[k.jenis] || mapIkon.apar;
      const sp = buatSpriteIkon(sim, w, 0.85);
      sp.position.set(ke3DX(k.x), (Math.max(1, Number(k.aras || 1)) - 1) * KONFIG_SEKOLAH.tinggiLantai + 2.9, ke3DZ(k.y));
      this.gK3.add(sp);
      this.pickables.push({ mesh: sp, meta: { tipe: 'k3', id: k.id, ref: k, mesh: sp } });
    });
  }

  buildPoi() {
    clearGroup(this.gPoi);
    this.pickables = this.pickables.filter((p) => p.meta.tipe !== 'poi');
    const allowed = this.isLayerAllowedForRole('poi');
    this.gPoi.visible = Boolean(allowed && this.layers.poi);
    if (!this.gPoi.visible) return;
    const fl = Number(this.activeFloor || 0);
    (this.data?.poi || []).forEach((p) => {
      if (fl !== 0 && Number(p.aras || 1) > fl) return;
      const sp = buatSpriteIkon('📍', p.kategori === 'Evakuasi' ? '#16a34a' : '#0f766e', 0.8);
      sp.position.set(ke3DX(p.x), (Math.max(1, Number(p.aras || 1)) - 1) * KONFIG_SEKOLAH.tinggiLantai + 4.3, ke3DZ(p.y));
      this.gPoi.add(sp);
      this.pickables.push({ mesh: sp, meta: { tipe: 'poi', id: p.id, ref: p, mesh: sp } });
    });
  }

  buildEvacuation() {
    clearGroup(this.gEvac);
    this.evacArrows = [];
    if (!this.evacuation || !this.isLayerAllowedForRole('evakuasi')) return;
    const fl = Number(this.activeFloor || 0);
    const lineMat = new THREE.LineBasicMaterial({ color: '#dc2626', depthTest: false, transparent: true, opacity: 0.9 });
    const coneGeo = new THREE.ConeGeometry(0.42, 1.2, 8);
    coneGeo.rotateX(Math.PI / 2);
    const coneMat = new THREE.MeshBasicMaterial({ color: '#ef4444', depthTest: false });
    (this.data?.laluan || []).forEach((r) => {
      const pts = fl === 0 ? r.pts : r.pts.filter((pt) => Number(pt[2] || 1) <= fl);
      if (pts.length < 2) return;
      const vecs = pts.map(([x, y, aras]) => new THREE.Vector3(ke3DX(x), (aras - 1) * KONFIG_SEKOLAH.tinggiLantai + 1.35, ke3DZ(y)));
      const curve = new THREE.CatmullRomCurve3(vecs, false, 'catmullrom', 0.08);
      const ln = new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(32)), lineMat);
      ln.renderOrder = 26;
      this.gEvac.add(ln);
      const cnt = Math.max(2, Math.min(5, Math.round(curve.getLength() / 12)));
      for (let i = 0; i < cnt; i++) {
        const cone = new THREE.Mesh(coneGeo, coneMat);
        cone.renderOrder = 27;
        this.gEvac.add(cone);
        this.evacArrows.push({ cone, curve, offset: i / cnt });
      }
    });
  }

  // =============================================================================
  // 6. SELEKSI, TRANSFORM CONTROLS & GAMBAR KOTAK DI MODE 2D
  // =============================================================================
  selectObjectById(id, focus = false) {
    if (!id) {
      this.selectedId = '';
      this.selectedMeta = null;
      this.transform?.detach();
      this.updateSelectionHighlight();
      this.updateLabelDensity();
      this.requestRender();
      this.callbacks.onSelect?.(null);
      return;
    }
    const obj = (this.data?.objects || []).find((o) => o && (String(o.id) === String(id) || String(o.zoneId) === String(id)));
    if (!obj) return;
    this.selectedId = obj.id;
    const mesh = this.meshById.get(obj.id) || null;
    this.selectedMeta = { tipe: 'object', id: obj.id, ref: obj, zoneInfo: this.getZoneInfoForObj(obj), mesh };
    this.updateSelectionHighlight();
    this.updateLabelDensity();
    this.attachTransformForSelection();
    if (focus) this.focusObject(obj);
    this.requestRender();
    this.callbacks.onSelect?.(obj, this.selectedMeta.zoneInfo);
  }

  focusObject(obj) {
    if (!obj) return;
    const tx = Number(obj.x) || 0;
    const tz = Number(obj.z) || 0;
    const fl = Number(obj.lantai || 1);
    const ty = this.getFloorYBase(fl) + (obj.bentuk === 'area_2d' ? 0.4 : 1.4);
    if (this.viewMode === '2D') {
      const targetZoom = Math.max(1.85, Math.min(3.5, this.orthoCam.zoom || 1.85));
      this.orthoTransition = {
        startX: this.orbit2D.target.x,
        startZ: this.orbit2D.target.z,
        startZoom: this.orthoCam.zoom || 1,
        endX: tx,
        endZ: tz,
        endZoom: targetZoom,
        t: 0
      };
    } else {
      const target = new THREE.Vector3(tx, ty, tz);
      const pos = new THREE.Vector3(tx + 12, target.y + 15, tz + 19);
      this.camTransition = { startPos: this.perspCam.position.clone(), endPos: pos, startTgt: this.orbit.target.clone(), endTgt: target, t: 0 };
    }
    this.requestRender();
  }

  selectDecorById(id, focus = false) {
    if (!id) {
      this.selectObjectById('');
      return;
    }
    const d = (this.data?.decor || []).find((o) => o && String(o.id) === String(id));
    if (!d) return;
    this.selectedId = d.id;
    const mesh = this.decorMeshById.get(String(d.id)) || null;
    this.selectedMeta = { tipe: 'decor', id: d.id, ref: d, mesh };
    this.updateSelectionHighlight();
    this.attachTransformForSelection();
    if (focus) {
      const tx = ke3DX(d.x);
      const tz = ke3DZ(d.y);
      if (this.viewMode === '2D') {
        this.orthoCam.position.set(tx, 140, tz + 0.001);
        this.orbit2D.target.set(tx, 0, tz);
        this.orthoCam.lookAt(tx, 0, tz);
        this.orbit2D.update();
      } else {
        const target = new THREE.Vector3(tx, 1.5, tz);
        const pos = new THREE.Vector3(tx + 9, 10, tz + 14);
        this.camTransition = { startPos: this.perspCam.position.clone(), endPos: pos, startTgt: this.orbit3D.target.clone(), endTgt: target, t: 0 };
      }
    }
    this.callbacks.onSelectDecor?.(d);
  }

  updateSelectionHighlight() {
    clearGroup(this.gSelection);
    if (!this.selectedMeta || !this.selectedMeta.ref) return;
    if (this.selectedMeta.tipe === 'decor' && this.selectedMeta.mesh) {
      const box = new THREE.Box3().setFromObject(this.selectedMeta.mesh);
      if (!box.isEmpty()) {
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);
        const pad = 0.4;
        const edge = new THREE.LineSegments(
          new THREE.EdgesGeometry(new THREE.BoxGeometry(Math.max(1.2, size.x + pad), Math.max(1.0, size.y + pad), Math.max(1.2, size.z + pad))),
          new THREE.LineBasicMaterial({ color: '#facc15', depthTest: false, transparent: true, opacity: 1 })
        );
        edge.position.copy(center);
        edge.renderOrder = 38;
        this.gSelection.add(edge);
      }
      return;
    }
    const o = this.selectedMeta.ref;
    const w = Math.max(0.5, Number(o.w) || 3) + 0.35;
    const d = Math.max(0.5, Number(o.d) || 3) + 0.35;
    const isFlat = o.bentuk === 'area_2d';
    const h = isFlat ? 0.45 : Math.max(1.0, Number(o.h) || 2.9) + 0.35;
    const yBase = this.getFloorYBase(o.lantai || 1);
    const edge = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(w, h, d)),
      new THREE.LineBasicMaterial({ color: '#facc15', depthTest: false, transparent: true, opacity: 1 })
    );
    edge.position.set(o.x, yBase + h / 2, o.z);
    edge.rotation.y = THREE.MathUtils.degToRad(Number(o.rotasi || 0));
    edge.renderOrder = 38;
    this.gSelection.add(edge);
  }

  attachTransformForSelection() {
    if (!this.transform) return;
    if (this.roleMode !== 'MANAGER' || !this.selectedMeta?.mesh || !['translate', 'scale', 'rotate'].includes(this.toolMode)) {
      this.transform.detach();
      return;
    }
    const mesh = this.selectedMeta.mesh;
    this.transform.camera = this.activeCam;
    this.transform.setMode(this.toolMode);
    this.transform.showX = this.toolMode !== 'rotate';
    this.transform.showZ = this.toolMode !== 'rotate';
    this.transform.showY = this.toolMode === 'rotate';
    this.transform.setTranslationSnap(this.snapToGrid ? this.gridStep : null);
    this.transform.setRotationSnap(this.snapToGrid ? THREE.MathUtils.degToRad(15) : null);
    this.transform.attach(mesh);
  }

  commitTransformToData() {
    const m = this.selectedMeta;
    if (!m || !m.ref || !m.mesh) return;
    const obj = m.ref;
    const mesh = m.mesh;

    // Aset dekorasi (pohon, gazebo, sumur, toren_air, label_teks, bendera, dll.)
    if (m.tipe === 'decor') {
      if (this.toolMode === 'scale') {
        const sx = Math.abs(mesh.scale.x || 1);
        const sz = Math.abs(mesh.scale.z || 1);
        obj.skala = round2(Math.max(0.35, Math.min(4.0, (Number(obj.skala) || 1) * ((sx + sz) / 2))));
        mesh.scale.set(1, 1, 1);
      }
      if (this.toolMode === 'translate' || this.toolMode === 'scale') {
        let nx = mesh.position.x;
        let nz = mesh.position.z;
        if (this.snapToGrid) {
          nx = Math.round(nx / this.gridStep) * this.gridStep;
          nz = Math.round(nz / this.gridStep) * this.gridStep;
        }
        obj.x = Math.round(kePxX(nx));
        obj.y = Math.round(kePxY(nz));
      }
      if (this.toolMode === 'rotate') {
        let deg = Math.round(THREE.MathUtils.radToDeg(mesh.rotation.y));
        if (this.snapToGrid) deg = Math.round(deg / 15) * 15;
        obj.rotasi = ((deg % 360) + 360) % 360;
      }
      if (this.drawBadgeEl) this.drawBadgeEl.style.display = 'none';
      this.buildDecor();
      this.selectDecorById(obj.id, false);
      this.callbacks.onDecorChanged?.(this.data.decor, obj);
      return;
    }

    // Bake scale ke w dan d, lalu reset scale mesh ke 1 agar outline & label tetap presisi!
    if (this.toolMode === 'scale') {
      const sx = Math.abs(mesh.scale.x || 1);
      const sz = Math.abs(mesh.scale.z || 1);
      obj.w = round2(Math.max(1.0, (Number(obj.w) || 3) * sx));
      obj.d = round2(Math.max(1.0, (Number(obj.d) || 3) * sz));
      mesh.scale.set(1, 1, 1);
    }

    if (this.toolMode === 'translate' || this.toolMode === 'scale') {
      let nx = mesh.position.x;
      let nz = mesh.position.z;
      if (this.snapToGrid) {
        nx = Math.round(nx / this.gridStep) * this.gridStep;
        nz = Math.round(nz / this.gridStep) * this.gridStep;
      }
      obj.x = round2(nx);
      obj.z = round2(nz);
    }

    if (this.toolMode === 'rotate') {
      let deg = Math.round(THREE.MathUtils.radToDeg(mesh.rotation.y));
      if (this.snapToGrid) deg = Math.round(deg / 15) * 15;
      obj.rotasi = ((deg % 360) + 360) % 360;
    }

    if (this.drawBadgeEl) this.drawBadgeEl.style.display = 'none';
    this.rebuildAll();
    this.selectObjectById(obj.id, false);
    this.callbacks.onObjectMutated?.(obj, 'transform');
  }

  updateLiveDragBadge() {
    if (!this.drawBadgeEl || !this.selectedMeta?.mesh || !this.selectedMeta?.ref) return;
    const mesh = this.selectedMeta.mesh;
    const o = this.selectedMeta.ref;
    let txt = '';
    if (this.toolMode === 'translate') {
      txt = `Geser: X ${mesh.position.x.toFixed(1)}m • Z ${mesh.position.z.toFixed(1)}m`;
    } else if (this.toolMode === 'scale') {
      if (this.selectedMeta.tipe === 'decor') {
        const ns = Math.max(0.35, Math.min(4.0, (Number(o.skala) || 1) * ((Math.abs(mesh.scale.x || 1) + Math.abs(mesh.scale.z || 1)) / 2)));
        txt = `Skala: ${ns.toFixed(2)}×`;
      } else {
        const nw = Math.max(1, (o.w || 3) * Math.abs(mesh.scale.x || 1));
        const nd = Math.max(1, (o.d || 3) * Math.abs(mesh.scale.z || 1));
        txt = `Ukuran: ${nw.toFixed(1)}m × ${nd.toFixed(1)}m`;
      }
    } else if (this.toolMode === 'rotate') {
      txt = `Rotasi: ${Math.round(THREE.MathUtils.radToDeg(mesh.rotation.y))}°`;
    }
    if (!txt) return;
    const rect = this.hostEl.getBoundingClientRect();
    this.drawBadgeEl.textContent = txt;
    this.drawBadgeEl.style.left = `${rect.left + rect.width / 2 - 90}px`;
    this.drawBadgeEl.style.top = `${Math.max(12, rect.top + 14)}px`;
    this.drawBadgeEl.style.display = 'block';
  }

  getGroundPointFromEvent(e) {
    const rect = this.canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1
    );
    this.raycaster.setFromCamera(ndc, this.activeCam);
    const pt = new THREE.Vector3();
    if (!this.raycaster.ray.intersectPlane(this.groundPlane, pt)) return null;
    if (this.snapToGrid) {
      pt.x = Math.round(pt.x / this.gridStep) * this.gridStep;
      pt.z = Math.round(pt.z / this.gridStep) * this.gridStep;
    }
    return pt;
  }

  clearDrawBoxPreview() {
    clearGroup(this.gDrawPreview);
    this.drawPreviewMesh = null;
    if (this.drawBadgeEl) this.drawBadgeEl.style.display = 'none';
  }

  onPointerDown(e) {
    this.pointerDownClient = { x: e.clientX, y: e.clientY };

    // Gambar kotak baru di Mode 2D
    if ((this.toolMode === 'draw_area' || this.toolMode === 'draw_building') && this.roleMode === 'MANAGER') {
      if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
      const pt = this.getGroundPointFromEvent(e);
      if (!pt) return;
      this.isDrawingBox = true;
      this.drawStart = pt.clone();
      if (this.orbit) this.orbit.enabled = false;
      this.canvas.setPointerCapture?.(e.pointerId);
      return;
    }
  }

  onPointerMove(e) {
    // Live preview gambar kotak
    if (this.isDrawingBox && this.drawStart) {
      const cur = this.getGroundPointFromEvent(e);
      if (!cur) return;
      const minX = Math.min(this.drawStart.x, cur.x);
      const maxX = Math.max(this.drawStart.x, cur.x);
      const minZ = Math.min(this.drawStart.z, cur.z);
      const maxZ = Math.max(this.drawStart.z, cur.z);
      const w = Math.max(1.0, maxX - minX);
      const d = Math.max(1.0, maxZ - minZ);
      const isBldg = this.toolMode === 'draw_building';

      clearGroup(this.gDrawPreview);
      const color = isBldg ? '#3b82f6' : '#10b981';
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(w, isBldg ? 2.8 : 0.3, d),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.45, depthTest: false })
      );
      mesh.position.set((minX + maxX) / 2, isBldg ? 1.4 : 0.25, (minZ + maxZ) / 2);
      const edge = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(w + 0.08, isBldg ? 2.84 : 0.34, d + 0.08)),
        new THREE.LineBasicMaterial({ color: '#0f172a', depthTest: false })
      );
      mesh.add(edge);
      this.gDrawPreview.add(mesh);

      if (this.drawBadgeEl) {
        this.drawBadgeEl.textContent = `${isBldg ? 'Bangunan 3D' : 'Area 2D'}: ${w.toFixed(1)}m × ${d.toFixed(1)}m`;
        this.drawBadgeEl.style.left = `${Math.min(window.innerWidth - 220, e.clientX + 14)}px`;
        this.drawBadgeEl.style.top = `${Math.max(12, e.clientY + 14)}px`;
        this.drawBadgeEl.style.display = 'block';
      }
      return;
    }

    // Tooltip hover (khusus mouse non-drag)
    if (e.pointerType === 'touch' || e.buttons || this.isDrawingBox || this.toolMode === 'draw_utility') {
      if (this.tooltipEl) this.tooltipEl.style.display = 'none';
      return;
    }
    const rect = this.canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    this.raycaster.setFromCamera(ndc, this.activeCam);
    const meshes = this.pickables.filter((p) => p.mesh.visible && p.mesh.parent?.visible !== false && p.mesh.parent?.parent?.visible !== false).map((p) => p.mesh);
    const hits = this.raycaster.intersectObjects(meshes, false);
    if (!hits.length) {
      if (this.tooltipEl) this.tooltipEl.style.display = 'none';
      return;
    }
    const found = this.pickables.find((p) => p.mesh === hits[0].object);
    if (!found || !this.tooltipEl) return;
    const m = found.meta;
    let html = '';
    if (m.tipe === 'object') {
      const zi = m.zoneInfo;
      html = `<strong>${this.esc(m.ref.nama)}</strong><div style="opacity:.85;">${m.ref.bentuk === 'area_2d' ? 'Area 2D Datar' : `Bangunan 3D • Lt.${m.ref.lantai}`}</div>`;
      if (this.roleMode === 'PUBLIC') {
        if (zi) {
          html += `<div style="margin-top:3px;color:#86efac;">👤 ${this.esc(zi.petugas || '-')}</div>`;
          if (zi.coordinatorName) html += `<div style="opacity:.85;">Koordinator: ${this.esc(zi.coordinatorName)}</div>`;
        }
      } else {
        if (zi) html += `<div style="margin-top:2px;color:#86efac;">🧹 ${this.esc(zi.petugas)} • ${this.esc(zi.status)}${zi.isBadal ? ' (Badal)' : ''}</div>`;
        if (zi?.kendala > 0) html += `<div style="color:#fca5a5;">⚠ ${zi.kendala} kendala terbuka</div>`;
      }
    } else if (m.tipe === 'decor') {
      const nm = m.ref.label || m.ref.nama || m.ref.jenis;
      const hint = this.roleMode !== 'MANAGER' ? 'Mode lihat saja' : 'Klik untuk geser/ubah';
      html = `<strong>${this.esc(nm)}</strong><div style="opacity:.85;">Aset: ${this.esc(m.ref.jenis)} • ${hint}</div>`;
    } else if (m.tipe === 'utility_line') {
      const mj = JENIS_UTILITAS[m.ref.jenis] || JENIS_UTILITAS.listrik;
      const hint = this.roleMode === 'PETUGAS' ? 'Klik untuk lihat detail & catatan' : 'Klik untuk kelola / lihat detail';
      html = `<strong>${mj.ikon} ${this.esc(m.ref.nama || mj.label)}</strong><div>±${this.calcUtilityMeter(m.ref.pts)} m • Lt.${m.ref.aras || 1}</div><div style="opacity:.85;">${hint}</div>`;
    } else if (m.tipe === 'utility_pt') {
      const mj = JENIS_UTILITAS[m.ref.jenis] || JENIS_UTILITAS.listrik;
      html = `<strong>${mj.ikon} ${this.esc(m.ref.nama || mj.contohAlat)}</strong><div>Lt.${m.ref.aras || 1} • Klik untuk lihat detail & catatan</div>`;
    } else if (m.tipe === 'k3') {
      html = `<strong>🧯 ${this.esc(m.ref.nama || 'Titik K3')}</strong><div>Lt.${m.ref.aras || 1} • Klik untuk lihat detail & catatan</div>`;
    } else if (m.tipe === 'cctv') {
      html = `<strong>📹 ${this.esc(m.ref.nama || 'Kamera CCTV')}</strong><div>Lt.${m.ref.aras || 1} • ${this.esc(m.ref.status || 'Aktif')}</div>`;
    } else if (m.tipe === 'poi') {
      html = `<strong>📍 ${this.esc(m.ref.nama || 'Titik Lokasi')}</strong><div>${this.esc(m.ref.kategori || 'Umum')} • Lt.${m.ref.aras || 1}</div>`;
    }
    this.tooltipEl.innerHTML = html;
    this.tooltipEl.style.left = `${Math.min(window.innerWidth - 245, e.clientX + 14)}px`;
    this.tooltipEl.style.top = `${Math.max(10, e.clientY + 14)}px`;
    this.tooltipEl.style.display = 'block';
  }

  onPointerUp(e) {
    // Akhiri gambar kotak baru
    if (this.isDrawingBox && this.drawStart) {
      this.isDrawingBox = false;
      const end = this.getGroundPointFromEvent(e) || this.drawStart;
      const start = this.drawStart;
      this.drawStart = null;
      this.clearDrawBoxPreview();
      if (this.orbit) this.orbit.enabled = true;

      const w = Math.abs(end.x - start.x);
      const d = Math.abs(end.z - start.z);
      if (w >= 1.5 && d >= 1.5) {
        const isBldg = this.toolMode === 'draw_building';
        const newObj = {
          id: `obj_${Date.now()}`,
          nama: isBldg ? 'Bangunan Baru' : 'Area Baru',
          kategori: isBldg ? 'bangunan' : 'kebersihan',
          bentuk: isBldg ? 'bangunan_3d' : 'area_2d',
          x: round2((start.x + end.x) / 2),
          z: round2((start.z + end.z) / 2),
          w: round2(w),
          d: round2(d),
          h: isBldg ? 3.0 : 0.24,
          lantai: Math.max(1, this.activeFloor || 1),
          warna: isBldg ? '#3b82f6' : '#10b981',
          petugas: '-',
          status: 'Belum',
          rotasi: 0,
          kondisi: 'Baik',
          catatan: '',
          _source: 'custom_draw'
        };
        this.callbacks.onCreateObject?.(newObj);
        this.setToolMode('select');
      }
      return;
    }

    const moved = Math.hypot(e.clientX - this.pointerDownClient.x, e.clientY - this.pointerDownClient.y);
    if (moved >= 7) return;

    // Tambah titik jalur utilitas
    if (this.toolMode === 'draw_utility' && this.utilityDraw && this.roleMode === 'MANAGER') {
      const pt = this.getGroundPointFromEvent(e);
      if (!pt) return;
      const px = Math.round(kePxX(pt.x));
      const py = Math.round(kePxY(pt.z));
      const aras = Math.max(1, Number(this.utilityDraw.aras || 1));
      const pts = this.utilityDraw.pts;
      if (this.sikuOtomatis && pts.length) {
        const prev = pts[pts.length - 1];
        if (Math.abs(px - prev[0]) > 16 && Math.abs(py - prev[1]) > 16) {
          pts.push([px, prev[1], prev[2]]);
        }
      }
      pts.push([px, py, aras]);
      this.buildUtilityPreview();
      this.callbacks.onUtilityDrawUpdate?.(this.utilityDraw);
      return;
    }

    // Raycast seleksi objek
    const rect = this.canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    this.raycaster.setFromCamera(ndc, this.activeCam);
    const meshes = this.pickables.filter((p) => p.mesh.visible && p.mesh.parent?.visible !== false && p.mesh.parent?.parent?.visible !== false).map((p) => p.mesh);
    const hits = this.raycaster.intersectObjects(meshes, false);
    if (!hits.length) {
      if ((this.roleMode === 'MANAGER' || this.roleMode === 'PUBLIC') && this.selectedId) this.selectObjectById('');
      return;
    }
    const found = this.pickables.find((p) => p.mesh === hits[0].object);
    if (!found) return;
    if (found.meta.tipe === 'object') {
      this.selectObjectById(found.meta.id, false);
    } else if (found.meta.tipe === 'decor') {
      if (this.roleMode !== 'PUBLIC') this.selectDecorById(found.meta.id, false);
    } else if (['utility_line', 'utility_pt', 'k3', 'cctv', 'poi'].includes(found.meta.tipe)) {
      const t = found.meta.tipe;
      const r = found.meta.ref;
      if (this.roleMode !== 'MANAGER') {
        if ((t === 'utility_line' || t === 'utility_pt') && !this.isLayerAllowedForRole(r.jenis)) return;
        if ((t === 'k3' || t === 'cctv' || t === 'poi') && !this.isLayerAllowedForRole(t)) return;
      }
      this.selectedId = found.meta.id;
      this.selectedMeta = found.meta;
      this.callbacks.onSelectExtra?.(t, r);
      this.callbacks.onSelectUtility?.(t, r);
    }
  }

  onPointerCancel() {
    this.isDrawingBox = false;
    this.drawStart = null;
    this.clearDrawBoxPreview();
    if (this.orbit) this.orbit.enabled = true;
  }

  handleKeyDown(e) {
    if (e.key === 'Escape') {
      if (this.isDrawingBox) { this.onPointerCancel(); return; }
      if (this.toolMode !== 'select') { this.setToolMode('select'); return; }
      if (this.selectedId) this.selectObjectById('');
    }
  }

  // =============================================================================
  // 7. API UTILITAS & ASET CEPAT
  // =============================================================================
  startUtilityDraw(jenis, nama, warna, tebal = 'sedang', aras = 1) {
    if (this.roleMode !== 'MANAGER') return;
    this.setLayer(jenis, true);
    this.utilityDraw = { jenis, nama: nama || JENIS_UTILITAS[jenis]?.label || 'Jalur Baru', warna: warna || JENIS_UTILITAS[jenis]?.warna || '#0ea5e9', tebal, aras: Number(aras || 1), pts: [] };
    this.setToolMode('draw_utility');
    this.buildUtilityPreview();
    this.callbacks.onUtilityDrawUpdate?.(this.utilityDraw);
  }

  finishUtilityDraw() {
    if (this.roleMode !== 'MANAGER') return null;
    const ud = this.utilityDraw;
    if (!ud || ud.pts.length < 2) return null;
    const item = {
      id: `${ud.jenis.slice(0, 3)}-${Date.now()}`,
      jenis: ud.jenis,
      nama: ud.nama,
      aras: ud.pts[0][2] || 1,
      warna: ud.warna,
      tebal: ud.tebal || 'sedang',
      pts: clone(ud.pts),
      cekTerakhir: getTodayWibISO()
    };
    this.data.utilityMap = this.data.utilityMap || { jalur: [], titik: [] };
    this.data.utilityMap.jalur.push(item);
    this.utilityDraw = null;
    this.buildUtilities();
    this.setToolMode('select');
    this.callbacks.onUtilityChanged?.(this.data.utilityMap);
    return item;
  }

  cancelUtilityDraw() {
    this.utilityDraw = null;
    this.buildUtilityPreview();
    this.setToolMode('select');
    this.callbacks.onUtilityDrawUpdate?.(null);
  }

  calcUtilityMeter(pts) {
    if (!Array.isArray(pts) || pts.length < 2) return 0;
    let total = 0;
    for (let i = 1; i < pts.length; i++) {
      const dx = (pts[i][0] - pts[i - 1][0]) * KONFIG_SEKOLAH.skala;
      const dz = (pts[i][1] - pts[i - 1][1]) * KONFIG_SEKOLAH.skala;
      const dy = ((pts[i][2] || 1) - (pts[i - 1][2] || 1)) * KONFIG_SEKOLAH.tinggiLantai;
      total += Math.sqrt(dx * dx + dy * dy + dz * dz);
    }
    return Math.round(total * 10) / 10;
  }

  addDecor(jenis, label = '', warna = '') {
    if (this.roleMode !== 'MANAGER') return null;
    const c = this.orbit ? this.orbit.target : new THREE.Vector3();
    const item = {
      id: `${jenis}-${Date.now().toString().slice(-5)}`,
      jenis,
      label,
      nama: label,
      x: Math.round(kePxX(c.x)),
      y: Math.round(kePxY(c.z)),
      rotasi: 0,
      skala: 1,
      warna: warna || (jenis === 'pohon' ? '#3a7d34' : jenis === 'toren_air' ? '#0ea5e9' : jenis === 'gazebo' ? '#e06d2c' : '#334155')
    };
    this.data.decor = this.data.decor || [];
    this.data.decor.push(item);
    this.setLayer('decor', true);
    this.buildDecor();
    this.callbacks.onDecorChanged?.(this.data.decor);
    return item;
  }

  /**
   * Tangkap gambar resolusi tinggi tampak atas (2D Orthographic) untuk cetak PDF resmi!
   */
  captureTopDownSnapshot() {
    if (!this.renderer || !this.scene) return '';
    const prevMode = this.viewMode;
    const prevPos = this.orthoCam.position.clone();
    const prevZoom = this.orthoCam.zoom;
    const prevHalfH = this.orthoHalfH;
    const prevTarget = this.orbit.target.clone();
    const prevGrid = this.gGrid.visible;

    const w = this.hostEl?.clientWidth || 1024;
    const h = this.hostEl?.clientHeight || 680;
    const snapW = 1400;
    const snapH = 980;
    const aspect = snapW / snapH;

    this.gGrid.visible = false;
    const neededHalfH = Math.max((WORLD_D * 1.12) / 2, ((WORLD_W * 1.08) / 2) / aspect);
    this.orthoCam.left = -neededHalfH * aspect;
    this.orthoCam.right = neededHalfH * aspect;
    this.orthoCam.top = neededHalfH;
    this.orthoCam.bottom = -neededHalfH;
    this.orthoCam.zoom = 1;
    this.orthoCam.position.set(0, 140, 0.001);
    this.orthoCam.up.set(0, 0, -1);
    this.orthoCam.lookAt(0, 0, 0);
    this.orthoCam.updateProjectionMatrix();

    this.renderer.setSize(snapW, snapH, false);
    this.renderer.render(this.scene, this.orthoCam);
    const dataUrl = this.canvas.toDataURL('image/png');

    // Pulihkan state tampilan semula
    this.gGrid.visible = prevGrid;
    this.orthoHalfH = prevHalfH;
    this.orthoCam.position.copy(prevPos);
    this.orthoCam.zoom = prevZoom;
    this.orbit.target.copy(prevTarget);
    this.renderer.setSize(w, h, false);
    this.resize();
    this.viewMode = prevMode;
    this.renderer.render(this.scene, this.activeCam);
    return dataUrl;
  }

  setHidden(flag) {
    const next = Boolean(flag);
    if (this.hidden === next) return;
    this.hidden = next;
    if (this.hidden) {
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = 0;
      }
    } else if (this.initialized) {
      this.lastFrameTime = performance.now();
      this.requestRender();
      this.startLoop();
    }
  }

  // =============================================================================
  // 8. RENDER LOOP & CLEANUP
  // =============================================================================
  startLoop() {
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.lastFrameTime = performance.now();
    let prevZoom = this.orthoCam?.zoom || 1;
    const tick = (now) => {
      if (this.hidden) { this.rafId = 0; return; }
      this.rafId = requestAnimationFrame(tick);
      if (this.contextLost || !this.renderer || !this.scene || !this.activeCam) return;

      const isKioskMoving = this.kiosk.active && !this.kiosk.paused && now >= this.kiosk.manualPauseUntil && this.kiosk.mode !== 'still';
      const hasEvacAnim = Boolean(this.evacArrows.length && this.evacuation && this.isLayerAllowedForRole('evakuasi'));
      const hasElecAnim = Boolean(this.elecDots.length && this.layers.listrik && this.isLayerAllowedForRole('listrik'));
      const hasTransition = Boolean(this.camTransition || this.orthoTransition);

      if (this.isLowSpec) {
        const isInteracting = (now - this.lastInteractAt) < 420;
        const isContinuousAnim = Boolean(hasTransition || isKioskMoving || hasEvacAnim || hasElecAnim);
        // True Render-on-Demand: saat benar-benar diam (idle), JANGAN panggil renderer.render() sama sekali!
        if (!isContinuousAnim && !isInteracting && !this.needsRender) {
          return;
        }
        const minGap = this.needsRender ? 28 : 42;
        if (now - this.lastRenderAt < minGap) return;
        this.lastRenderAt = now;
      }

      const dt = Math.min(0.05, (now - this.lastFrameTime) / 1000);
      this.lastFrameTime = now;

      if (this.camTransition && this.viewMode === '3D') {
        this.camTransition.t = Math.min(1, this.camTransition.t + dt * 2.4);
        const ease = 1 - Math.pow(1 - this.camTransition.t, 3);
        this.perspCam.position.lerpVectors(this.camTransition.startPos, this.camTransition.endPos, ease);
        this.orbit.target.lerpVectors(this.camTransition.startTgt, this.camTransition.endTgt, ease);
        this.needsRender = true;
        if (this.camTransition.t >= 1) this.camTransition = null;
      }

      if (this.orthoTransition && this.viewMode === '2D') {
        this.orthoTransition.t = Math.min(1, this.orthoTransition.t + dt * 3.0);
        const ease = 1 - Math.pow(1 - this.orthoTransition.t, 3);
        const nx = this.orthoTransition.startX + (this.orthoTransition.endX - this.orthoTransition.startX) * ease;
        const nz = this.orthoTransition.startZ + (this.orthoTransition.endZ - this.orthoTransition.startZ) * ease;
        const nzom = this.orthoTransition.startZoom + (this.orthoTransition.endZoom - this.orthoTransition.startZoom) * ease;
        this.orthoCam.position.set(nx, 140, nz + 0.001);
        this.orbit2D.target.set(nx, 0, nz);
        this.orthoCam.zoom = nzom;
        this.orthoCam.updateProjectionMatrix();
        this.updateLabelDensity();
        this.needsRender = true;
        if (this.orthoTransition.t >= 1) this.orthoTransition = null;
      }

      // Pada perangkat low-spec, ring Badal tetap tampil statis tanpa animasi denyut terus-menerus
      if (this.badalRings.length && !this.isLowSpec) {
        const sNow = now * 0.0038;
        this.badalRings.forEach((b) => {
          if (!b.mesh.visible) return;
          const wv = 0.5 + 0.5 * Math.sin(sNow + b.phase);
          const sc = 0.92 + wv * 0.24;
          b.mesh.scale.set(sc, sc, 1);
          b.mat.opacity = 0.25 + (1 - wv) * 0.55;
        });
      }

      if (this.callbacks.onCompassChange) {
        let deg = 0;
        if (this.viewMode === '3D' && this.perspCam && this.orbit3D) {
          const dx = this.perspCam.position.x - this.orbit3D.target.x;
          const dz = this.perspCam.position.z - this.orbit3D.target.z;
          deg = Math.round(THREE.MathUtils.radToDeg(Math.atan2(dx, dz)) * 10) / 10;
        }
        if (this.lastCompassDeg === null || Math.abs(deg - this.lastCompassDeg) >= 0.6) {
          this.lastCompassDeg = deg;
          this.callbacks.onCompassChange(deg);
        }
      }

      if (this.viewMode === '2D' && Math.abs((this.orthoCam.zoom || 1) - prevZoom) > 0.08) {
        prevZoom = this.orthoCam.zoom || 1;
        this.updateLabelDensity();
      }

      if (hasEvacAnim) {
        const speed = (now * 0.00018) % 1;
        const p = new THREE.Vector3();
        const lk = new THREE.Vector3();
        this.evacArrows.forEach(({ cone, curve, offset }) => {
          const u = (offset + speed) % 1;
          curve.getPointAt(u, p);
          curve.getPointAt(Math.min(1, u + 0.02), lk);
          cone.position.copy(p);
          cone.lookAt(lk);
        });
      }

      if (hasElecAnim) {
        const speed = (now * 0.00028) % 1;
        this.elecDots.forEach(({ dot, curve, offset }) => {
          curve.getPointAt((offset + speed) % 1, dot.position);
        });
      }

      let orbitMoved = false;
      if (this.kiosk.active) {
        this.updateKioskCamera(dt, now);
        if (this.kiosk.paused || now < this.kiosk.manualPauseUntil || this.kiosk.mode === 'still') {
          orbitMoved = Boolean(this.orbit?.update());
        }
      } else {
        orbitMoved = Boolean(this.orbit?.update());
      }
      this.renderer.render(this.scene, this.activeCam);
      this.renderCount++;
      this.needsRender = orbitMoved;
    };
    this.rafId = requestAnimationFrame(tick);
  }

  focusWorldPoint(px, py, aras = 1) {
    const tx = ke3DX(px);
    const tz = ke3DZ(py);
    const fl = Number(aras || 1);
    if (this.activeFloor !== 0 && this.activeFloor < fl) this.setFloor(fl);
    if (this.viewMode === '2D') {
      this.orthoCam.position.set(tx, 140, tz + 0.001);
      this.orbit2D.target.set(tx, 0, tz);
      this.orthoCam.zoom = Math.max(2.0, this.orthoCam.zoom);
      this.orthoCam.lookAt(tx, 0, tz);
      this.orthoCam.updateProjectionMatrix();
      this.orbit2D.update();
      this.updateLabelDensity();
    } else {
      const target = new THREE.Vector3(tx, (fl - 1) * KONFIG_SEKOLAH.tinggiLantai + 1.5, tz);
      const pos = new THREE.Vector3(tx + 12, target.y + 14, tz + 18);
      this.camTransition = { startPos: this.perspCam.position.clone(), endPos: pos, startTgt: this.orbit3D.target.clone(), endTgt: target, t: 0 };
    }
    this.requestRender();
  }

  setPresetView(name) {
    const presets = {
      penuh: { pos: [-14, 72, 78], target: [0, 0, 2] },
      depan: { pos: [-16, 22, 46], target: [-14, 1, 16] },
      lapangan: { pos: [0, 26, 24], target: [-6, 1, -10] },
      masjid: { pos: [38, 16, 24], target: [25, 2, 4] }
    };
    if (name === 'penuh') { this.fitView(false); return; }
    const p = presets[name];
    if (!p) return;
    if (this.viewMode !== '3D') this.setViewMode('3D', true);
    this.camTransition = { startPos: this.perspCam.position.clone(), endPos: new THREE.Vector3(...p.pos), startTgt: this.orbit3D.target.clone(), endTgt: new THREE.Vector3(...p.target), t: 0 };
  }

  undoUtilityPoint() {
    if (!this.utilityDraw?.pts?.length) return;
    this.utilityDraw.pts.pop();
    this.buildUtilityPreview();
    this.callbacks.onUtilityDrawUpdate?.(this.utilityDraw);
  }

  esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }
}

// Singleton global untuk diakses dari index.html klasik & denah3d.html
export const mapEngine = new UnifiedMapEngine();

window.UnifiedMapAPI = {
  engine: mapEngine,
  KONFIG_SEKOLAH,
  JENIS_UTILITAS,
  WARNA_KATEGORI,
  DEFAULT_PETUGAS_MAP_PERMISSIONS,
  normalizePetugasPermissions,
  sanitizeMapDataForRole,
  buildDefaultObjects,
  legacyGridToWorld,
  migrateLegacyZonesToUnified,
  worldToLegacyApprox(obj) {
    const c = Math.max(0, Math.min(119, Math.round((kePxX(obj.x - obj.w / 2) / KONFIG_SEKOLAH.lebarDenahPx) * 72)));
    const r = Math.max(0, Math.min(89, Math.round((kePxY(obj.z - obj.d / 2) / KONFIG_SEKOLAH.tinggiDenahPx) * 66)));
    const cw = Math.max(2, Math.round((obj.w / WORLD_W) * 72));
    const rw = Math.max(1, Math.round((obj.d / WORLD_D) * 66));
    return { r1: r, c1: c, r2: r + rw - 1, c2: c + cw - 1 };
  }
};

window.dispatchEvent(new CustomEvent('unified-map-ready'));
