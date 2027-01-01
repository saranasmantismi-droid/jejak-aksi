// =============================================================================
// js/01-config-auth-public.js — Konfigurasi, State Awal, Utilitas WIB, Mode Publik, Tema, QR & TV Kiosk
// =============================================================================
    const STORAGE_KEY = 'sim_kebersihan_sman3_v7';
    const CLOUD_CONFIG_KEY = 'sim_sarpras_cloud_cfg_v1';
    const AUTH_SESSION_KEY = 'sim_sarpras_auth_session_v1';
    // TODO(security): Token API & kredensial demo default dipertahankan sementara untuk kompatibilitas boot offline/demo.
    // Rekomendasi produksi: pindahkan autentikasi ke sesi server berbatas waktu (short-lived session token),
    // rotasi Script Property API_TOKEN secara berkala, dan jangan menyimpan password plaintext di DEFAULT_STAFF.
    const DEFAULT_WEBAPP_URL = 'https://script.google.com/macros/s/AKfycbyz19iWyygVUofDuCCpilKNXk-yuc4BKuqeDmrT__RUTIOtqOJEcu-e6pvQczNS0vmm2Q/exec';
	const DEFAULT_API_TOKEN = 'Sarana@24';
    const CELL_W = 20;
    const CELL_H = 20;
    const MAP_CANVAS_W = 2400;
    const MAP_CANVAS_H = 1800;

    const ZONE_TASK_TEMPLATES = {
      KELAS: [
        'Sapu dan pel seluruh lantai ruangan',
        'Lap meja guru, meja/kursi siswa, dan papan tulis',
        'Bersihkan kaca jendela, kusen, dan ventilasi dari debu',
        'Kosongkan dan buang sampah ke TPS'
      ],
      TOILET: [
        'Sikat dan siram kloset/urinoir hingga bersih & tidak bau',
        'Sikat lantai, dinding bawah, dan saluran air',
        'Pastikan air lancar, gayung/ember bersih, dan sabun terisi',
        'Kosongkan tempat sampah & cek keran/lampu'
      ],
      LAB: [
        'Sapu dan pel lantai laboratorium dengan hati-hati',
        'Lap meja praktikum, kursi, dan rak peralatan (bebas debu)',
        'Bersihkan kaca jendela dan papan tulis',
        'Pastikan sampah kering/basah terpilah dan dibuang'
      ],
      KANTOR: [
        'Sapu dan pel lantai ruang kerja',
        'Lap meja kerja, kursi tamu, kaca, dan lemari',
        'Rapikan area minum/dapur kecil dan gelas',
        'Kosongkan tempat sampah dan cek kerapihan umum'
      ],
      HALAMAN: [
        'Sapu daun kering dan sampah di seluruh area',
        'Bersihkan saluran/parit dari sumbatan daun atau sampah',
        'Rapikan rumput/tanaman liar & siram tanaman bila kering',
        'Kumpulkan sampah ke titik pengumpulan / bank sampah'
      ],
      MASJID: [
        'Sapu, vacuum/bersihkan karpet dan lantai utama',
        'Bersihkan area wudhu, keran, dan keset agar tidak licin',
        'Lap kaca, kusen, rak mukena/Al-Quran agar rapi',
        'Kosongkan tempat sampah di serambi dan halaman'
      ],
      GUDANG: [
        'Sapu lantai dan singkirkan debu/sarang laba-laba',
        'Tata ulang barang/alat agar akses jalur aman dan rapi',
        'Periksa kondisi kebocoran atap, kelembaban, dan kunci pintu'
      ]
    };

    function getZoneTaskList(z) {
      if (!z || !Array.isArray(z.taskChecklist)) return [];
      return z.taskChecklist.map(t => String(t || '').trim()).filter(Boolean);
    }
    const DEFAULT_SCHOOL_COORDS = {
      lat: -6.920649233507659,
      lng: 106.94461924724176,
      maxRadiusMeters: 500
    };
    const SCHOOL_COORDS = { ...DEFAULT_SCHOOL_COORDS };

    const OFFICIAL_LEADERSHIP_2026 = {
      wakaName: 'Gun Gun Gumilar, S.Si',
      wakaNip: '197105072014101001',
      pjName: 'Aris Munandar, S.Pd',
      pjNip: '19760331204101001',
      kepsekName: 'Dr. Dudung Koswara, M.Pd',
      kepsekNip: '197012112003121003'
    };

    const DEFAULT_DOC_SETTINGS = {
      govLine: 'PEMERINTAH DAERAH PROVINSI JAWA BARAT',
      deptLine: 'DINAS PENDIDIKAN • CABANG DINAS PENDIDIKAN WILAYAH V',
      schoolName: 'SMA NEGERI 3 KOTA SUKABUMI',
      addressLine: 'Jl. Ciaul Baru No. 21 Kel. Subangjaya Kec. Cikole Kota Sukabumi 43116',
      phone: '(0266) 22145',
      website: 'sman3kotasukabumi.sch.id',
      cityLabel: 'Kota Sukabumi',
      schoolLogo: '',
      kepsekTitle: 'Kepala SMAN 3 Kota Sukabumi',
      kepsekName: OFFICIAL_LEADERSHIP_2026.kepsekName,
      kepsekNip: OFFICIAL_LEADERSHIP_2026.kepsekNip,
      kepsekSignature: '',
      pjTitle: 'Penanggung Jawab Karyawan',
      pjName: OFFICIAL_LEADERSHIP_2026.pjName,
      pjNip: OFFICIAL_LEADERSHIP_2026.pjNip,
      pjSignature: '',
      wakaTitle: 'Wakasek Bidang Sarana Prasarana',
      wakaName: OFFICIAL_LEADERSHIP_2026.wakaName,
      wakaNip: OFFICIAL_LEADERSHIP_2026.wakaNip,
      wakaSignature: '',
      footerNote: 'SIM SARPRAS SMAN 3 KOTA SUKABUMI — JEJAK AKSI',
      showLogoInHeader: true,
      showSignatureImages: true
    };

    let docSettingsDraft = null;

    function getDocSettings() {
      const saved = (appState && appState.docSettings && typeof appState.docSettings === 'object') ? appState.docSettings : {};
      const merged = { ...DEFAULT_DOC_SETTINGS, ...saved };
      if (!saved.wakaName && appState?.wakaProfile?.name) merged.wakaName = appState.wakaProfile.name;
      return merged;
    }

    // Sinkronisasi Waktu Server WIB (Anti-Manipulasi Jam HP / Perbedaan Zona Waktu)
    let serverTimeOffsetMs = 0;
    let isServerTimeVerified = false;
    let isClockTampered = false;

    const SCHEMA_VERSION = 10;
    let cloudConfig = {
      webAppUrl: DEFAULT_WEBAPP_URL,
      apiToken: DEFAULT_API_TOKEN,
      autoSync: true,
      lastSyncedAt: ''
    };

    let cloudSyncDebounceTimer = null;
    let cloudBackgroundPollTimer = null;
    let isCloudSyncInFlight = false;
    let hasPendingLocalChanges = false;
    let needsResyncAfterCurrentPush = false;
    const MERGE_COLLECTIONS = ['cleaningLogs', 'attendanceLogs', 'issues', 'assetLogs', 'supplyRequests', 'badalLogs', 'extraTasks', 'announcements'];
    let lastLocalMutationAt = 0;
    let lastKnownPendingNotifCount = -1;
    let locallyDeletedLogIds = new Set();
    let editingStaffMemberId = null;

    let gpsState = {
      lat: null,
      lng: null,
      distanceMeters: null,
      withinRadius: false,
      status: 'CHECKING',
      errorMessage: '',
      watchId: null
    };

    const DEFAULT_SARPRAS = [
      { id: 'sp_aris', name: 'Aris Munandar, S.Pd (PJ Karyawan)', password: '2345' },
      { id: 'sp_hendra', name: 'Bapak Hendra (Staff Sarpras)', password: '2345' },
      { id: 'sp_rina', name: 'Ibu Rina (Staff Sarpras)', password: '2345' }
    ];

    const DEFAULT_STAFF = [
      { id: 'st_yayah', name: 'Ibu Yayah', color: '#f43f5e', password: 'yayah123', coordinatorId: 'sp_aris', employmentStatus: 'NON_ASN', roleNote: 'R. Wakasek (Kurikulum & Sarana), R. Kepsek, R. Pertemuan, Dapur, WC Kasek/Kurikulum & Satpam' },
      { id: 'st_yani', name: 'Ibu Yani', color: '#a855f7', password: 'yani123', coordinatorId: 'sp_aris', employmentStatus: 'NON_ASN', roleNote: 'R. Guru Prp & Lk, BK, R. Kesiswaan, Lab IPA, WC Guru, WC Prp/Lk Gd. C & WC Al Muchtar' },
      { id: 'st_jejen', name: 'Bapak Jejen', color: '#3b82f6', password: 'jejen123', coordinatorId: 'sp_hendra', employmentStatus: 'NON_ASN', roleNote: 'Parkir Motor Siswa, Lapang Basket/Futsal, Depan Lab, Masjid Ibnu Sina, Sampah & Parit Gd. C & D' },
      { id: 'st_dadi', name: 'Bapak Dadi', color: '#10b981', password: 'dadi123', coordinatorId: 'sp_hendra', employmentStatus: 'NON_ASN', roleNote: 'Penataan Taman & Babad Rumput, Halaman Depan & Kolam, Perpustakaan, Bank Sampah/TPS/Komposer' },
      { id: 'st_asep_w', name: 'Bapak Asep Waludin', color: '#64748b', password: 'asepw123', coordinatorId: 'sp_aris', employmentStatus: 'NON_ASN', roleNote: 'Sopir, Parkir Motor Guru, Kantin, Belakang Koperasi, Masalah Listrik & Kelancaran Sumber/Saluran/Keran Air' },
      { id: 'st_rizal', name: 'Bapak Rizal', color: '#14b8a6', password: 'rizal123', coordinatorId: 'sp_rina', employmentStatus: 'NON_ASN', roleNote: 'Lapang Upacara, Teater Terbuka, Parkir Mobil, UKS, Labkom 4, Kelas 10-A, WC dekat Kelas & WC GOR' },
      { id: 'st_rizki', name: 'Bapak Rizki', color: '#ec4899', password: 'rizki123', coordinatorId: 'sp_rina', employmentStatus: 'NON_ASN', roleNote: 'Taman Literasi, Lorong & Kelas XI (11-A s/d 11-L), Blok Kelas XII (12-A s/d 12-H)' },
      { id: 'st_asep', name: 'Bapak Asep', color: '#f59e0b', password: 'asep123', coordinatorId: 'sp_hendra', employmentStatus: 'NON_ASN', roleNote: 'Aula & Lorongnya, Lobi, R. TU, Labkom 1–3, WC Siswa dekat TU, WC Belakang Koperasi & Eks Kantin' },
      { id: 'st_nanang', name: 'Bapak Nanang', color: '#8b5cf6', password: 'nanang123', coordinatorId: 'sp_rina', employmentStatus: 'NON_ASN', roleNote: 'WC Gd. 3 Lantai (12 Unit), WC 8 Unit, Penataan Taman & Babad Rumput, Green House, GOR, R. OSIS & IKA Smanti' }
    ];

    const DEFAULT_ASSETS = [
      { id: 'ast_1', code: 'KRN-01', name: 'Keran Air Onda 1/2 Inch', category: 'Sanitasi & Air', stock: 12, minStock: 4, unit: 'pcs' },
      { id: 'ast_2', code: 'LMP-18', name: 'Lampu LED 18 Watt Putih', category: 'Kelistrikan', stock: 20, minStock: 5, unit: 'pcs' },
      { id: 'ast_3', code: 'KNC-01', name: 'Kunci Pintu Silinder Set', category: 'Bangunan & Kunci', stock: 6, minStock: 3, unit: 'set' },
      { id: 'ast_4', code: 'PVC-05', name: 'Pipa PVC 1/2 Inch + Lem', category: 'Sanitasi & Air', stock: 8, minStock: 2, unit: 'btg' },
      { id: 'ast_5', code: 'SKL-01', name: 'Saklar Ganda Broco', category: 'Kelistrikan', stock: 10, minStock: 3, unit: 'pcs' },
      { id: 'ast_6', code: 'ALT-01', name: 'Sapu Ijuk & Pel Lantai', category: 'Alat Kebersihan', stock: 8, minStock: 3, unit: 'set' },
      { id: 'ast_7', code: 'ALT-02', name: 'Cairan Pembersih Lantai / Karbol (Dirigen)', category: 'Alat Kebersihan', stock: 10, minStock: 3, unit: 'botol' },
      { id: 'ast_8', code: 'ALT-03', name: 'Kantong Sampah Besar (Trash Bag)', category: 'Alat Kebersihan', stock: 15, minStock: 5, unit: 'pack' },
      { id: 'ast_9', code: 'ALT-04', name: 'Sikat WC, Pengki & Lap Kanebo', category: 'Alat Kebersihan', stock: 10, minStock: 3, unit: 'set' }
    ];

    const DEFAULT_FIXED_ASSETS = [
      { id: 'pm_1', name: 'AC Split 2 PK (2 Unit)', zoneName: 'R. WAKSEK', intervalDays: 90, lastServiceDate: '2026-09-05', condition: 'Baik', serviceCount: 4 },
      { id: 'pm_2', name: 'AC Split 2 PK (2 Unit)', zoneName: 'R. KASEK', intervalDays: 90, lastServiceDate: '2026-09-20', condition: 'Baik', serviceCount: 4 },
      { id: 'pm_3', name: 'Mesin Pompa Jetpump & Toren Utama', zoneName: 'WC 12 UNIT', intervalDays: 90, lastServiceDate: '2026-11-15', condition: 'Prima', serviceCount: 6 },
      { id: 'pm_4', name: 'Proyektor LCD & Sound System Utama', zoneName: 'Aula', intervalDays: 180, lastServiceDate: '2026-07-10', condition: 'Perlu Cek Filter', serviceCount: 3 },
      { id: 'pm_5', name: 'Tabung APAR Pemadam Kebakaran (6 Kg)', zoneName: 'LAB.KIMIA', intervalDays: 180, lastServiceDate: '2026-06-01', condition: 'Jatuh Tempo Refill', serviceCount: 2 },
      { id: 'pm_6', name: 'Panel Induk Listrik & MCB Utama', zoneName: 'R. TU', intervalDays: 180, lastServiceDate: '2026-10-12', condition: 'Prima', serviceCount: 5 }
    ];

    /**
     * Memetakan label zona denah ke ID petugas resmi (100% backward-compatible).
     * Menjaga variasi label historis: "10-A".."10-G" vs "10 H".."10 L", "12-A".."12-H" vs "12 I"/"12 J",
     * "LAB.KOM 4" vs "LAB. KOMP 1".."3", serta "L 2" vs "L2" (termasuk toleransi spasi/tanda hubung).
     */
    function resolveOfficialStaffForZone(raw) {
      const lbl = String(raw?.label || '').trim();
      const up = lbl.toUpperCase().replace(/s+/g, ' ');
      const compact = up.replace(/[s.-]+/g, '');

      if (['R. WAKSEK', 'R. KASEK', 'R. PERTEMUAN', 'WC 5', 'GERBANG UTAMA', 'POS SATPAM'].includes(up)) return 'st_yayah';
      if (up === 'WC' && raw.r1 === 54 && raw.c1 === 25) return 'st_yayah';

      if (['R. GURU PEREMPUAN', 'R. GURU LAKI LAKI', 'BK', 'R KESISWAAN', 'LAB.KIMIA', 'LAB. BIOLOGI', 'LAB. FISIKA'].includes(up) || ['LABKIMIA', 'LABBIOLOGI', 'LABFISIKA', 'RKESISWAAN'].includes(compact)) return 'st_yani';
      if (up === 'WC 2' && raw.r1 === 38 && raw.c1 === 36) return 'st_yani';
      if (up === 'WC 2 UNIT' && raw.r1 === 35 && raw.c1 === 50) return 'st_yani';
      if (up === 'WC' && raw.r1 === 11) return 'st_yani';

      if (['MESJID IBNU SINA', 'PARKIR MOTOR SISWA', 'LAPANG BASKET', 'LAPANG FUTSAL', 'R. AGAMA', 'WC 5 UNIT'].includes(up)) return 'st_jejen';
      if (['10-B', '10-C', '10-D', '10-E', '10-F', '10-G', '10 I', '10 J', '10 K', '10 L'].includes(up) || ['10B', '10C', '10D', '10E', '10F', '10G', '10I', '10J', '10K', '10L'].includes(compact)) return 'st_jejen';

      if (['PERPUSTAKAAN', 'TAMAN', 'BANK SAMPAH', 'TPS', 'KOMPOSER', 'GERBANG BARAT', 'GUDANG', 'R. KESENIAN', 'R PADUS'].includes(up)) return 'st_dadi';

      if (['PARKIR MOTOR GURU', 'KANTIN', 'KOPERASI', 'EKS KANTIN'].includes(up)) return 'st_asep_w';

      if (['LAPANGAN UPACARA', 'TEATER TERBUKA', 'LAPANG PARKIR MOBIL', 'UKS', 'LAB.KOM 4', '10-A', '10 H', 'RUANG INOVASI'].includes(up) || ['LABKOM4', 'LABKOMP4', '10A', '10H'].includes(compact)) return 'st_rizal';
      if (up === 'WC 2 UNIT' && raw.r1 === 27) return 'st_rizal';
      if (up === 'WC 2' && raw.r1 === 36) return 'st_rizal';

      if (up === 'TAMAN LITERASI') return 'st_rizki';
      if (up.startsWith('11-') || /^11[A-Z]$/.test(compact) || ['12-A', '12-B', '12-C', '12-D', '12-E', '12-F', '12-G', '12-H'].includes(up) || ['12A', '12B', '12C', '12D', '12E', '12F', '12G', '12H'].includes(compact)) return 'st_rizki';
      if (['L 1', 'L 2', 'L 3'].includes(up) || (['L1', 'L2', 'L3'].includes(compact) && raw.c1 === 58)) {
        if (raw.c1 === 58) return 'st_rizki';
      }

      if (['AULA', 'LOBI', 'R. TU', 'LAB. KOMP 1', 'LAB. KOMP 2', 'LAB. KOMP 3', '12 I', '12 J'].includes(up) || ['LABKOMP1', 'LABKOMP2', 'LABKOMP3', 'LABKOM1', 'LABKOM2', 'LABKOM3', '12I', '12J'].includes(compact)) return 'st_asep';
      if (up === 'WC 2 UNIT' && raw.r1 === 35 && raw.c1 === 20) return 'st_asep';
      if (up === 'WC' && (raw.c1 === 12 || raw.c1 === 14)) return 'st_asep';
      if ((up === 'L2' || compact === 'L2') && raw.c1 === 9) return 'st_asep';

      if (['GREEN HOUSE', 'GOR', 'WC 12 UNIT', 'WC 8 UNIT', 'R.OSIS & MPK', 'R. IKA SMANTI'].includes(up)) return 'st_nanang';
      if ((['L 1', 'L 2'].includes(up) || ['L1', 'L2'].includes(compact)) && raw.c1 === 45) return 'st_nanang';

      return 'st_dadi';
    }

    let appState = {
      wakaProfile: { name: OFFICIAL_LEADERSHIP_2026.wakaName, avatar: '' },
      workSchedule: {
        defaultStart: '06:30:00',
        defaultEnd: '15:00:00',
        toleranceMinutes: 15,
        staffShifts: {}
      },
      sarpras: JSON.parse(JSON.stringify(DEFAULT_SARPRAS)),
      customUsers: [],
      staff: JSON.parse(JSON.stringify(DEFAULT_STAFF)),
      zones: [],
      savedMapSnapshot: [],
      cleaningLogs: [],
      attendanceLogs: [],
      issues: [],
      loans: [],
      assets: JSON.parse(JSON.stringify(DEFAULT_ASSETS)),
      fixedAssets: JSON.parse(JSON.stringify(DEFAULT_FIXED_ASSETS)),
      assetLogs: [],
      supplyRequests: [],
      announcements: [],
      badal: {},
      badalAssignments: {},
      badalLogs: [],
      extraTasks: [],
      toiletUnits: [],
      toiletSchedules: {},
      utilityMap: null,
      layout3D: null,
      unifiedMap: null,
      petugasMapPermissions: null,
      mapRevision: 0,
      mapSchemaVersion: 2,
      showKpiOnPetugasMobile: false,
      pins: { WAKA_SARANA: '1234', STAFF: '2345' }
    };

    let authState = {
      loggedIn: false,
      role: 'WAKA_SARANA',
      staffId: '',
      sarprasId: '',
      customUserId: '',
      lockedPetugasId: ''
    };

    let uiState = {
      activeTab: 'map',
      mobileBottomTab: 'beranda',
      mobileRecapSubTab: 'self',
      mobileRecapPeriod: 'daily',
      mobileRecapDate: '',
      mobileAllStaffFilter: 'ALL',
      mapColorMode: 'STAFF',
      mapViewMode: '2D',
      mobileMapViewMode: '2D',
      editMapMode: false,
      batchSelectMode: false,
      selectedBatchIds: new Set(),
      selectedLegendStaffId: 'ALL',
      zoom: 1,
      mobileZoom: 0.45,
      mobileFreqTab: 'Harian',
      mobileTaskDate: '',
      activeCleanZoneId: '',
      activeIssueZoneId: '',
      uploadedBeforePhoto: '',
      uploadedCleanPhoto: '',
      uploadedIssuePhoto: '',
      uploadedResolvePhoto: '',
      uploadedExtraTaskPhoto: '',
      toiletSubTab: 'jadwal',
      galleryVisibleLimit: 18
    };

    let resolvingIssueId = '';
    let pendingProtectedResetAction = '';
    let editingZoneId = '';
    let mapUndoStack = [];
    let mapRedoStack = [];
    let mapDragState = null;

    // =========================================================================
    // UTILITAS WAKTU WIB SERVER, FORMAT TANGGAL & NOTIFIKASI TOAST
    // =========================================================================
    function getStaffById(staffId) {
      return (appState.staff || []).find(s => String(s.id) === String(staffId)) || null;
    }

    function isStaffExemptFromLocalAttendance(staffOrId) {
      const st = typeof staffOrId === 'object' ? staffOrId : getStaffById(staffOrId);
      return Boolean(st && String(st.employmentStatus || '').toUpperCase() === 'ASN');
    }

    function getEffectiveAssignee(zone) {
      if (!zone) return { staff: null, originalStaff: null, isBadal: false, reason: '' };
      const orig = getStaffById(zone.staffId);
      const b = (appState.badalAssignments || {})[zone.id];
      if (b && b.substituteId) {
        const sub = getStaffById(b.substituteId);
        if (sub) {
          return {
            staff: sub,
            originalStaff: orig,
            isBadal: true,
            reason: b.reason || 'Sakit / Izin'
          };
        }
      }
      return { staff: orig, originalStaff: orig, isBadal: false, reason: '' };
    }

    function escapeHtml(str) {
      return String(str == null ? '' : str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }

    function escapeJsAttr(str) {
      return String(str == null ? '' : str)
        .replace(/\\/g, '\\\\')
        .replace(/'/g, "\\'")
        .replace(/"/g, '&quot;')
        .replace(/\r|\n/g, ' ');
    }

    const APP_VERSION = '10.2';

    function applyServerSchoolLocation(loc) {
      if (!loc || typeof loc !== 'object') return;
      const lat = Number(loc.lat);
      const lng = Number(loc.lng);
      const radius = Number(loc.maxRadiusMeters);
      if (Number.isFinite(lat)) SCHOOL_COORDS.lat = lat;
      if (Number.isFinite(lng)) SCHOOL_COORDS.lng = lng;
      if (Number.isFinite(radius) && radius > 0) SCHOOL_COORDS.maxRadiusMeters = Math.round(radius);
      appState.schoolLocation = { ...SCHOOL_COORDS };

      if (gpsState.lat !== null && gpsState.lng !== null && typeof calculateDistanceMeters === 'function') {
        gpsState.distanceMeters = calculateDistanceMeters(
          gpsState.lat, gpsState.lng,
          SCHOOL_COORDS.lat, SCHOOL_COORDS.lng
        );
        gpsState.withinRadius = gpsState.distanceMeters <= SCHOOL_COORDS.maxRadiusMeters;
        if (typeof updateMobileGpsUI === 'function') updateMobileGpsUI();
      }

      const gpsPill = document.getElementById('mob-gps-status-pill');
      if (gpsPill && gpsPill.textContent.includes('Radius')) {
        gpsPill.textContent = `Ketuk lonceng di atas untuk absen masuk (Radius ≤ ${SCHOOL_COORDS.maxRadiusMeters} m)`;
      }
    }

    function getActiveActorId() {
      if (authState.role === 'PETUGAS') return authState.staffId || '';
      if (authState.role === 'STAFF') return authState.sarprasId || '';
      if (authState.role === 'CUSTOM_USER') return authState.customUserId || '';
      return 'waka';
    }

    function isHadirAttendance(a) {
      if (!a || a._deleted) return false;
      const s = String(a.status || '').trim().toUpperCase();
      return s === 'HADIR' || s === 'TERLAMBAT' || s.startsWith('HADIR');
    }

    function isIzinAttendance(a) {
      if (!a || a._deleted) return false;
      const s = String(a.status || '').trim().toUpperCase();
      return s === 'IZIN' || s === 'SAKIT' || s === 'CUTI' || s === 'DINAS LUAR';
    }

    function isLateAttendance(a) {
      if (!a || a._deleted) return false;
      return Boolean(
        a.isLate ||
        Number(a.lateMinutes || 0) > 0 ||
        String(a.baseStatus || '').toUpperCase() === 'TERLAMBAT' ||
        String(a.status || '').toUpperCase().includes('TERLAMBAT')
      );
    }

    function isEarlyLeaveApproved(el) {
      const s = String(el?.approvalStatus || '').trim().toUpperCase();
      return s === 'DISETUJUI' || s === 'APPROVED';
    }

    function isEarlyLeaveRejected(el) {
      const s = String(el?.approvalStatus || '').trim().toUpperCase();
      return s === 'DITOLAK' || s === 'REJECTED';
    }

    function isOpenIssueRecord(i) {
      return Boolean(i && !i._deleted && !i.resolved && i.status !== 'Selesai Ditangani');
    }

    function getZoneStatusOnDate(zone, targetIso = getTodayISO()) {
      if (!zone) return 'Belum';
      const norm = normalizeISODate(targetIso);
      const logs = (appState.cleaningLogs || [])
        .filter(l => l && !l._deleted && String(l.zoneId) === String(zone.id) && normalizeISODate(l.date) === norm)
        .sort((a, b) => Number(b._updatedAt || 0) - Number(a._updatedAt || 0));
      if (!logs.length) return 'Belum';
      const st = String(logs[0].status || 'Sudah').trim();
      if (st === 'Proses') return 'Proses';
      if (st === 'Belum') return 'Belum';
      return 'Sudah';
    }

    function isZoneCompletedOnDate(zone, targetIso = getTodayISO()) {
      return getZoneStatusOnDate(zone, targetIso) === 'Sudah';
    }

    function extractDriveFileId(url) {
      const s = String(url || '').trim();
      if (!s) return '';
      const m1 = s.match(/googleusercontent\.com\/d\/([a-zA-Z0-9_-]+)/);
      if (m1) return m1[1];
      const m2 = s.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
      if (m2) return m2[1];
      const m3 = s.match(/[?&]id=([a-zA-Z0-9_-]+)/);
      if (m3 && s.includes('drive.google.com')) return m3[1];
      return '';
    }

    function resolvePhotoUrl(rawUrl) {
      const s = String(rawUrl || '').trim();
      if (!s) return '';
      if (s.startsWith('data:image/')) return s;
      const id = extractDriveFileId(s);
      if (id) return `https://drive.google.com/thumbnail?id=${id}&sz=w800`;
      if (s.startsWith('http://') || s.startsWith('https://')) return s;
      return '';
    }

    function handlePhotoImgError(imgEl, rawUrl) {
      if (!imgEl || imgEl.dataset.retried === '1') {
        imgEl?.classList.add('opacity-30');
        return;
      }
      imgEl.dataset.retried = '1';
      const id = extractDriveFileId(rawUrl);
      if (id) {
        const cur = imgEl.getAttribute('src') || '';
        imgEl.src = cur.includes('thumbnail')
          ? `https://lh3.googleusercontent.com/d/${id}`
          : `https://drive.google.com/thumbnail?id=${id}&sz=w800`;
      }
    }

    function openPhotoLightbox(rawUrl, title = 'Bukti Foto', subtitle = '') {
      const url = resolvePhotoUrl(rawUrl);
      if (!url) return;
      const modal = document.getElementById('photo-lightbox-modal');
      const img = document.getElementById('lightbox-img');
      const titleEl = document.getElementById('lightbox-title');
      const subEl = document.getElementById('lightbox-subtitle');
      if (!modal || !img) return;
      img.dataset.retried = '0';
      img.classList.remove('opacity-30');
      img.onerror = () => handlePhotoImgError(img, rawUrl);
      img.src = url;
      if (titleEl) titleEl.textContent = title || 'Bukti Foto';
      if (subEl) subEl.textContent = subtitle || 'SMAN 3 Kota Sukabumi';
      window.UnifiedMapAPI?.engine?.setHidden?.(true);
      modal.classList.remove('hidden');
    }

    function closePhotoLightbox() {
      document.getElementById('photo-lightbox-modal')?.classList.add('hidden');
      const archOpen = !document.getElementById('archive-center-modal')?.classList.contains('hidden');
      if (uiState.activeTab === 'map' && !archOpen) {
        window.UnifiedMapAPI?.engine?.setHidden?.(false);
      }
    }

    function renderThumbBadgeHTML(rawUrl, shortTag, caption, borderCls = 'border-emerald-300', badgeBg = 'bg-emerald-700') {
      const resolved = resolvePhotoUrl(rawUrl);
      if (!resolved) {
        return `<div class="w-11 h-9 rounded-lg border border-dashed border-slate-300 bg-slate-50/80 flex flex-col items-center justify-center text-[7px] font-bold text-slate-400 shrink-0" title="Belum ada foto ${escapeHtml(shortTag)}"><span>${escapeHtml(shortTag)}</span><span class="opacity-60">-</span></div>`;
      }
      return `<button type="button" onclick="openPhotoLightbox('${escapeJsAttr(rawUrl)}','${escapeJsAttr(caption)}')" title="Ketuk untuk memperbesar foto ${escapeHtml(shortTag)}" class="relative w-11 h-9 rounded-lg overflow-hidden border ${borderCls} bg-slate-100 shrink-0 shadow-2xs active:scale-95 transition">
        <img src="${escapeHtml(resolved)}" onerror="handlePhotoImgError(this,'${escapeJsAttr(rawUrl)}')" alt="${escapeHtml(shortTag)}" loading="lazy" class="w-full h-full object-cover" />
        <span class="absolute bottom-0 inset-x-0 ${badgeBg}/85 text-white text-[7px] font-black leading-tight text-center">${escapeHtml(shortTag)}</span>
      </button>`;
    }

    function renderAvatarHTML(avatarUrl, name = 'U', bgColor = '#059669') {
      const safeUrl = String(avatarUrl || '').trim();
      const safeName = escapeHtml(name || 'U');
      if (safeUrl && (safeUrl.startsWith('http://') || safeUrl.startsWith('https://') || safeUrl.startsWith('data:image/'))) {
        return `<img src="${escapeHtml(safeUrl)}" alt="${safeName}" class="w-full h-full object-cover" />`;
      }
      const initials = String(name || 'U')
        .replace(/^(Bapak|Ibu|Dr\.|H\.|Hj\.)\s+/i, '')
        .split(/\s+/)
        .slice(0, 2)
        .map(w => w[0] || '')
        .join('')
        .toUpperCase() || 'U';
      return `<div class="w-full h-full flex items-center justify-center text-white font-extrabold" style="background:${escapeHtml(bgColor)}">${escapeHtml(initials)}</div>`;
    }
	function getActiveUserProfileInfo() {
      if (authState.role === 'WAKA_SARANA') {
        return {
          name: appState.wakaProfile?.name || OFFICIAL_LEADERSHIP_2026.wakaName,
          avatar: appState.wakaProfile?.avatar || '',
          roleLabel: 'Waka Sarana'
        };
      }
      if (authState.role === 'STAFF') {
        const sp = (appState.sarpras || []).find(s => String(s.id) === String(authState.sarprasId)) || appState.sarpras?.[0];
        return {
          name: sp?.name || 'Staff Sarpras',
          avatar: sp?.avatar || '',
          roleLabel: 'Staff Sarpras'
        };
      }
      if (authState.role === 'PETUGAS') {
        const st = getStaffById(authState.staffId);
        return {
          name: st?.name || 'Petugas Kebersihan',
          avatar: st?.avatar || '',
          roleLabel: 'Petugas'
        };
      }
      const cu = (appState.customUsers || []).find(u => String(u.id) === String(authState.customUserId));
      return {
        name: cu?.name || OFFICIAL_LEADERSHIP_2026.kepsekName,
        avatar: cu?.avatar || '',
        roleLabel: cu?.roleLabel || 'Pimpinan / TU'
      };
    }

    function selectLoginRole(role) {
      authState.role = role;
      ['WAKA_SARANA', 'STAFF', 'CUSTOM_USER', 'PETUGAS'].forEach(r => {
        const btn = document.getElementById(`role-btn-${r}`);
        if (btn) {
          btn.className = r === role
            ? 'role-btn px-3 py-2.5 rounded-2xl border-2 border-emerald-600 bg-emerald-50 text-emerald-950 flex items-center gap-2 text-left transition ring-2 ring-emerald-500/20'
            : 'role-btn px-3 py-2.5 rounded-2xl border-2 border-slate-200 bg-white text-slate-700 flex items-center gap-2 text-left hover:bg-slate-50 transition';
        }
      });

      const pickerWrap = document.getElementById('login-staff-picker-wrap');
      const pickerLabel = document.getElementById('login-staff-picker-label');
      const selectEl = document.getElementById('login-staff-select');
      const hintEl = document.getElementById('login-hint-text');

      if (role === 'WAKA_SARANA') {
        pickerWrap?.classList.add('hidden');
        if (selectEl) selectEl.innerHTML = '';
        if (hintEl) hintEl.textContent = 'Masukkan PIN / kata sandi akun Waka Sarana Anda.';
      } else if (role === 'CUSTOM_USER') {
        const listCustom = Array.isArray(appState.customUsers) ? appState.customUsers : [];
        if (listCustom.length > 0) {
          pickerWrap?.classList.remove('hidden');
          if (pickerLabel) pickerLabel.textContent = 'Pilih Nama Pimpinan / TU:';
          if (selectEl) {
            selectEl.innerHTML = listCustom.map(cu => `<option value="${escapeHtml(cu.id)}">${escapeHtml(cu.name)}${cu.roleLabel ? ` (${escapeHtml(cu.roleLabel)})` : ''}</option>`).join('');
          }
          if (hintEl) hintEl.textContent = 'Masukkan PIN / kata sandi akun Pimpinan / TU Anda.';
          updateLoginSelectedAvatar();
        } else {
          pickerWrap?.classList.add('hidden');
          if (selectEl) selectEl.innerHTML = '';
          if (hintEl) hintEl.textContent = 'Masukkan PIN / kata sandi akun Pimpinan / TU Anda.';
        }
      } else if (role === 'STAFF') {
        pickerWrap?.classList.remove('hidden');
        if (pickerLabel) pickerLabel.textContent = 'Pilih Staff / Koordinator Sarpras:';
        if (selectEl) {
          selectEl.innerHTML = (appState.sarpras || []).map(sp => `<option value="${escapeHtml(sp.id)}">${escapeHtml(sp.name)}</option>`).join('');
        }
        if (hintEl) hintEl.textContent = 'Masukkan PIN / kata sandi akun Staff Sarpras Anda.';
        updateLoginSelectedAvatar();
      } else if (role === 'PETUGAS') {
        pickerWrap?.classList.remove('hidden');
        if (pickerLabel) pickerLabel.textContent = 'Pilih Nama Petugas:';
        if (selectEl) {
          selectEl.innerHTML = (appState.staff || []).map(st => `<option value="${escapeHtml(st.id)}">${escapeHtml(st.name)}</option>`).join('');
          if (authState.lockedPetugasId) selectEl.value = authState.lockedPetugasId;
        }
        if (hintEl) hintEl.innerHTML = 'Masukkan password akun petugas Anda.';
        updateLoginSelectedAvatar();
      }
    }
   
    function unlockRoleSelector() {
      authState.lockedPetugasId = '';
      document.getElementById('locked-petugas-banner')?.classList.add('hidden');
      document.getElementById('role-selector-group')?.classList.remove('hidden');
      if (!authState.loggedIn) document.getElementById('btn-back-to-public')?.classList.remove('hidden');
      selectLoginRole('WAKA_SARANA');
    }

    let isAdminPreviewingPublic = false;
    const PUBLIC_MAP_CACHE_KEY = 'sim_sarpras_public_map_cache';

    function isRealPublicSession() {
      return !authState.loggedIn || authState.role === 'PUBLIC';
    }

    function isPublicMode() {
      return isRealPublicSession() || isAdminPreviewingPublic;
    }

    let pubActiveFloor = 0;
    let pubLegendHomeParent = null;
    let pubThemePref = 'auto'; // 'light' | 'ghibli' | 'dark' | 'auto'
    let pubSunHour = 10;
    let pubExploded = false;
    let pubSheetTab = 'staff';
    let pubViewState = 'staff_list'; // 'staff_list' | 'staff_detail' | 'area_detail'
    let pubStaffFloorFilter = 0;
    let pubSearchDebounceTimer = null;
    let pubFocusFromPanelMode = ''; // '' | 'peek' | 'keep'
    let pubCmdKItems = [];
    let pubCmdKIndex = 0;
    let pubSearchQuery = '';
    const PUB_THEME_KEY = 'sim_sarpras_pub_theme_v1';

    function updatePublicLowSpecToggleUI() {
      const btn = document.getElementById('pub-lowspec-toggle');
      if (!btn) return;
      const isOn = document.documentElement.classList.contains('low-spec-device');
      btn.classList.toggle('is-on', isOn);
      btn.setAttribute('aria-checked', String(isOn));
    }

    function togglePublicLowSpecMode(force) {
      const next = typeof force === 'boolean' ? force : !document.documentElement.classList.contains('low-spec-device');
      document.documentElement.classList.toggle('low-spec-device', next);
      try { localStorage.setItem('sim_sarpras_low_spec', next ? '1' : '0'); } catch {}
      updatePublicLowSpecToggleUI();
      const eng = window.UnifiedMapAPI?.engine;
      if (eng && eng.initialized && typeof eng.setLowSpec === 'function') {
        eng.setLowSpec(next);
      }
      showToast(next ? 'Mode Ringan aktif (hemat GPU & RAM).' : 'Mode Ringan dimatikan (grafis penuh).');
    }

    function getEffectivePublicTheme() {
      if (pubThemePref === 'dark') return 'dark';
      if (pubThemePref === 'ghibli') return 'ghibli';
      if (pubThemePref === 'light') return 'light';
      const hh = Number(getWibParts(new Date()).hour || 12);
      return (hh >= 18 || hh < 6) ? 'dark' : 'light';
    }

    function applyPublicTheme() {
      if (!isPublicMode()) {
        document.body.classList.remove('pub-theme-dark', 'pub-theme-ghibli');
        return;
      }
      const eff = getEffectivePublicTheme();
      document.body.classList.toggle('pub-theme-dark', eff === 'dark');
      document.body.classList.toggle('pub-theme-ghibli', eff === 'ghibli');
      const lbl = document.getElementById('pub-theme-label');
      if (lbl) lbl.textContent = pubThemePref === 'auto' ? 'Auto WIB' : (pubThemePref === 'dark' ? 'Malam' : (pubThemePref === 'ghibli' ? 'Ghibli' : 'Standar'));
      const icon = document.getElementById('pub-theme-icon');
      if (icon) {
        icon.innerHTML = eff === 'dark'
          ? '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>'
          : '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>';
      }
      ['light', 'ghibli', 'dark', 'auto'].forEach(k => {
        document.getElementById('pub-tm-' + k)?.classList.toggle('is-active', pubThemePref === k);
      });
      ['light', 'ghibli', 'dark'].forEach(k => {
        document.getElementById('apv-tm-' + k)?.classList.toggle('is-active', eff === k);
      });
      const hrLbl = document.getElementById('pub-sun-hour-label');
      if (hrLbl) {
        const hh = Math.floor(pubSunHour);
        const mm = pubSunHour % 1 >= 0.5 ? '30' : '00';
        hrLbl.textContent = String(hh).padStart(2, '0') + ':' + mm + ' WIB';
      }
      const slider = document.getElementById('pub-sun-hour-slider');
      if (slider && Number(slider.value) !== pubSunHour) slider.value = String(pubSunHour);
      const eng = window.UnifiedMapAPI?.engine;
      if (eng && eng.initialized && eng.roleMode === 'PUBLIC') {
        const visualName = eff === 'dark' ? 'DARK' : (eff === 'ghibli' ? 'GHIBLI' : 'STANDARD');
        if (typeof eng.applyVisualTheme === 'function') eng.applyVisualTheme(visualName, pubSunHour);
        else if (typeof eng.setAtmosphere === 'function') eng.setAtmosphere(eff, pubSunHour);
      }
    }

    function setPublicThemeMode(mode) {
      pubThemePref = (mode === 'light' || mode === 'dark' || mode === 'ghibli') ? mode : 'auto';
      try { localStorage.setItem(PUB_THEME_KEY, pubThemePref); } catch {}
      if (pubThemePref === 'auto') {
        const nowH = Number(getWibParts(new Date()).hour || 10);
        pubSunHour = Math.max(6, Math.min(22, nowH));
      } else if (pubThemePref === 'dark' && pubSunHour < 18) {
        pubSunHour = 20;
      } else if ((pubThemePref === 'light' || pubThemePref === 'ghibli') && pubSunHour >= 18) {
        pubSunHour = 10;
      }
      applyPublicTheme();
    }

    function onPublicSunSlider(val) {
      pubSunHour = Math.max(6, Math.min(22, Number(val) || 10));
      if (pubThemePref === 'auto') pubThemePref = pubSunHour >= 18 ? 'dark' : 'light';
      applyPublicTheme();
    }

    function togglePublicThemePopover(force) {
      const pop = document.getElementById('pub-theme-popover');
      const btn = document.getElementById('pub-theme-btn');
      if (!pop) return;
      const next = typeof force === 'boolean' ? force : !pop.classList.contains('is-open');
      pop.classList.toggle('is-open', next);
      if (btn) btn.setAttribute('aria-expanded', String(next));
      if (next) updatePublicLowSpecToggleUI();
    }

    // Pure-JS QR Code SVG Generator (ISO/IEC 18004 Model 2, Byte Mode, ECC-L, v1–v6, ZERO CDN)
    const PUB_QR_EXP = new Uint8Array(512);
    const PUB_QR_LOG = new Uint8Array(256);
    (() => {
      let x = 1;
      for (let i = 0; i < 255; i++) {
        PUB_QR_EXP[i] = x; PUB_QR_LOG[x] = i;
        x <<= 1; if (x & 0x100) x ^= 0x11d;
      }
      for (let i = 255; i < 512; i++) PUB_QR_EXP[i] = PUB_QR_EXP[i - 255];
    })();
    function qrMul(a, b) { return (a === 0 || b === 0) ? 0 : PUB_QR_EXP[PUB_QR_LOG[a] + PUB_QR_LOG[b]]; }
    function qrPolyMul(p, q) {
      const r = new Uint8Array(p.length + q.length - 1);
      for (let i = 0; i < p.length; i++) for (let j = 0; j < q.length; j++) r[i + j] ^= qrMul(p[i], q[j]);
      return r;
    }
    function qrRsEc(data, ecLen) {
      let gen = new Uint8Array([1]);
      for (let i = 0; i < ecLen; i++) gen = qrPolyMul(gen, new Uint8Array([1, PUB_QR_EXP[i]]));
      const buf = new Uint8Array(data.length + ecLen);
      buf.set(data, 0);
      for (let i = 0; i < data.length; i++) {
        const c = buf[i];
        if (c !== 0) for (let j = 0; j < gen.length; j++) buf[i + j] ^= qrMul(gen[j], c);
      }
      return buf.slice(data.length);
    }
    function generateQrSvg(text, size = 88) {
      const enc = new TextEncoder();
      let rawText = String(text || 'https://sman3sukabumi.sch.id');
      let bytes = Array.from(enc.encode(rawText));
      // Versions 1..6 ECC-L single-block / two-block capacities
      const specs = [
        { v: 1, n: 21, cap: 17, dataCW: 19, ecCW: 7, blocks: 1, align: [] },
        { v: 2, n: 25, cap: 32, dataCW: 34, ecCW: 10, blocks: 1, align: [6, 18] },
        { v: 3, n: 29, cap: 53, dataCW: 55, ecCW: 15, blocks: 1, align: [6, 22] },
        { v: 4, n: 33, cap: 78, dataCW: 80, ecCW: 20, blocks: 1, align: [6, 26] },
        { v: 5, n: 37, cap: 106, dataCW: 108, ecCW: 26, blocks: 1, align: [6, 30] },
        { v: 6, n: 41, cap: 134, dataCW: 136, ecCW: 18, blocks: 2, align: [6, 34] }
      ];
      const maxCap = specs[specs.length - 1].cap;
      if (bytes.length > maxCap) {
        // Fallback aman: bersihkan query string / hash panjang agar URL tetap valid dan bisa dipindai
        try {
          const u = new URL(rawText);
          if (u.origin && u.origin !== 'null') {
            rawText = u.origin + (u.pathname || '/');
            bytes = Array.from(enc.encode(rawText));
          }
        } catch (e) {}
      }
      const sp = specs.find(s => bytes.length <= s.cap);
      if (!sp) {
        return `<div style="width:${size}px;height:${size}px;display:flex;align-items:center;justify-content:center;text-align:center;background:#f8fafc;color:#475569;font-size:9px;font-weight:700;padding:6px;border-radius:8px;border:1px dashed #cbd5e1;line-height:1.25;">URL terlalu panjang untuk QR</div>`;
      }
      const bits = [];
      const pushBits = (val, len) => { for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1); };
      pushBits(0b0100, 4); // byte mode
      pushBits(bytes.length, 8);
      bytes.forEach(b => pushBits(b, 8));
      const maxBits = sp.dataCW * 8;
      for (let i = 0; i < 4 && bits.length < maxBits; i++) bits.push(0);
      while (bits.length % 8 !== 0) bits.push(0);
      const cw = [];
      for (let i = 0; i < bits.length; i += 8) {
        let v = 0; for (let j = 0; j < 8; j++) v = (v << 1) | (bits[i + j] || 0); cw.push(v);
      }
      const pads = [0xec, 0x11]; let pi = 0;
      while (cw.length < sp.dataCW) cw.push(pads[pi++ % 2]);
      const dataArr = new Uint8Array(cw);
      let finalCW = [];
      if (sp.blocks === 1) {
        const ec = qrRsEc(dataArr, sp.ecCW);
        finalCW = [...dataArr, ...ec];
      } else {
        const bLen = sp.dataCW / sp.blocks;
        const ds = [], es = [];
        for (let b = 0; b < sp.blocks; b++) {
          const sl = dataArr.slice(b * bLen, (b + 1) * bLen);
          ds.push(sl); es.push(qrRsEc(sl, sp.ecCW));
        }
        for (let i = 0; i < bLen; i++) for (let b = 0; b < sp.blocks; b++) finalCW.push(ds[b][i]);
        for (let i = 0; i < sp.ecCW; i++) for (let b = 0; b < sp.blocks; b++) finalCW.push(es[b][i]);
      }

      const n = sp.n;
      const mat = Array.from({ length: n }, () => new Int8Array(n).fill(-1));
      const res = Array.from({ length: n }, () => new Uint8Array(n));
      const setMod = (r, c, v, lock = true) => { if (r >= 0 && r < n && c >= 0 && c < n) { mat[r][c] = v ? 1 : 0; if (lock) res[r][c] = 1; } };
      const placeFinder = (r0, c0) => {
        for (let dr = -1; dr <= 7; dr++) for (let dc = -1; dc <= 7; dc++) {
          const inB = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
          const dark = inB && (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
          setMod(r0 + dr, c0 + dc, dark, true);
        }
      };
      placeFinder(0, 0); placeFinder(0, n - 7); placeFinder(n - 7, 0);
      for (let i = 8; i < n - 8; i++) { setMod(6, i, i % 2 === 0, true); setMod(i, 6, i % 2 === 0, true); }
      setMod(n - 8, 8, 1, true);
      // Alignment patterns
      if (sp.align.length >= 2) {
        const a = sp.align;
        for (const r0 of a) for (const c0 of a) {
          if (res[r0][c0]) continue;
          for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) {
            const dark = Math.max(Math.abs(dr), Math.abs(dc)) === 2 || (dr === 0 && dc === 0);
            setMod(r0 + dr, c0 + dc, dark, true);
          }
        }
      }
      // Reserve format info cells
      for (let i = 0; i < 9; i++) {
        if (i !== 6) { res[8][i] = 1; res[i][8] = 1; }
      }
      for (let i = 0; i < 8; i++) { res[8][n - 1 - i] = 1; res[n - 1 - i][8] = 1; }

      // Place data bits (mask 0: (r+c)%2 === 0)
      const stream = [];
      finalCW.forEach(b => { for (let i = 7; i >= 0; i--) stream.push((b >> i) & 1); });
      let bitIdx = 0; let up = true;
      for (let col = n - 1; col >= 1; col -= 2) {
        if (col === 6) col--;
        for (let step = 0; step < n; step++) {
          const r = up ? (n - 1 - step) : step;
          for (let dx = 0; dx < 2; dx++) {
            const c = col - dx;
            if (res[r][c]) continue;
            const b = bitIdx < stream.length ? stream[bitIdx++] : 0;
            const masked = ((r + c) % 2 === 0) ? (b ^ 1) : b;
            mat[r][c] = masked;
          }
        }
        up = !up;
      }
      // Format info for ECC-L (01) + Mask 0 (000) -> BCH = 0x77c4 (111011111000100)
      const fmt = 0x77c4;
      for (let i = 0; i < 15; i++) {
        const bit = (fmt >> i) & 1;
        if (i < 6) setMod(i, 8, bit, true);
        else if (i === 6) setMod(7, 8, bit, true);
        else if (i === 7) setMod(8, 8, bit, true);
        else if (i === 8) setMod(8, 7, bit, true);
        else setMod(8, 14 - i, bit, true);
        if (i < 8) setMod(8, n - 1 - i, bit, true);
        else setMod(n - 15 + i, 8, bit, true);
      }

      const quiet = 2;
      const tot = n + quiet * 2;
      let path = '';
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
        if (mat[r][c] === 1) path += `M${c + quiet},${r + quiet}h1v1h-1z`;
      }
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${tot} ${tot}" width="${size}" height="${size}" shape-rendering="crispEdges"><rect width="${tot}" height="${tot}" fill="#fff"/><path d="${path}" fill="#0f172a"/></svg>`;
    }

    let pubKioskHudTimer = null;
    let pubKioskSpotIdx = 0;

    function wakeKioskHud() {
      if (!document.body.classList.contains('pub-tv-mode')) return;
      document.body.classList.add('pub-kiosk-hud-active');
      clearTimeout(pubKioskHudTimer);
      pubKioskHudTimer = setTimeout(() => document.body.classList.remove('pub-kiosk-hud-active'), 3200);
    }

    function togglePublicTvMode(force, mode = 'auto') {
      if (!isPublicMode()) return;
      const next = typeof force === 'boolean' ? force : !document.body.classList.contains('pub-tv-mode');
      document.body.classList.toggle('pub-tv-mode', next);
      const eng = window.UnifiedMapAPI?.engine;
      if (next) {
        closePublicCmdK();
        togglePublicThemePopover(false);
        document.body.classList.remove('pub-insp-open');
        // Render QR SVG lokal menuju URL halaman saat ini
        const qrBox = document.getElementById('pk-qr-box');
        if (qrBox) qrBox.innerHTML = generateQrSvg(window.location.href, 88);
        // Fullscreen opsional / non-blocking agar animasi Kiosk tetap berjalan
        if (document.documentElement.requestFullscreen) {
          document.documentElement.requestFullscreen().catch(() => {});
        }
        pubKioskSpotIdx = 0;
        if (eng && eng.initialized) {
          eng.updateZonesInfo(buildUnifiedZonesInfo(false));
          eng.startKiosk(mode);
        }
        wakeKioskHud();
      } else {
        if (eng && eng.initialized) eng.stopKiosk();
        if (uiState.selectedLegendStaffId && uiState.selectedLegendStaffId !== 'ALL') {
          uiState.selectedLegendStaffId = 'ALL';
          renderPublicStaffList();
          renderPublicStaffDetailPanel();
          if (eng && eng.initialized) {
            if (typeof eng.refreshFilterHighlightOnly === 'function') eng.refreshFilterHighlightOnly(buildUnifiedZonesInfo(false));
            else eng.updateZonesInfo(buildUnifiedZonesInfo(false));
          }
        }
        if (document.fullscreenElement && document.exitFullscreen) {
          document.exitFullscreen().catch(() => {});
        }
      }
      setTimeout(() => window.UnifiedMapAPI?.engine?.resize(), 120);
    }

    function startPublicTour3D() {
      if (!isPublicMode()) return;
      togglePublicTvMode(true, 'tour');
    }

    function focusPublicTourToObject(objId) {
      if (!isPublicMode() || !objId) return;
      togglePublicTvMode(true, 'tour');
      setTimeout(() => window.UnifiedMapAPI?.engine?.focusTourToObject(objId), 80);
    }

    function setKioskModeUI(mode) {
      window.UnifiedMapAPI?.engine?.setKioskMode(mode);
      wakeKioskHud();
    }

    function toggleKioskPauseUI() {
      const eng = window.UnifiedMapAPI?.engine;
      if (!eng) return;
      eng.setKioskPaused(!eng.kiosk.paused);
      wakeKioskHud();
    }

    function setKioskSpeedUI(sp) {
      window.UnifiedMapAPI?.engine?.setKioskSpeed(sp);
      wakeKioskHud();
    }

    function onKioskSpotlightSignal(sig) {
      if (!document.body.classList.contains('pub-tv-mode')) return;
      const staffs = appState.staff || [];
      if (!staffs.length) return;
      if (sig === 'ALL') {
        uiState.selectedLegendStaffId = 'ALL';
      } else if (sig === 'STEP:-1') {
        pubKioskSpotIdx = (pubKioskSpotIdx - 1 + staffs.length) % staffs.length;
        uiState.selectedLegendStaffId = staffs[pubKioskSpotIdx].id;
      } else {
        pubKioskSpotIdx = (pubKioskSpotIdx + 1) % staffs.length;
        uiState.selectedLegendStaffId = staffs[pubKioskSpotIdx].id;
      }
      renderPublicStaffList();
      const eng = window.UnifiedMapAPI?.engine;
      if (eng && eng.initialized) {
        if (typeof eng.refreshFilterHighlightOnly === 'function') {
          eng.refreshFilterHighlightOnly(buildUnifiedZonesInfo(false));
        } else {
          eng.updateZonesInfo(buildUnifiedZonesInfo(false));
        }
      }
    }

    function renderKioskRadar(r) {
      const svg = document.getElementById('pk-radar-svg');
      if (!svg || !r) return;
      const W = 160, H = 116;
      const sx = (x) => ((x / (r.worldW || 100)) + 0.5) * (W - 14) + 7;
      const sy = (z) => ((z / (r.worldD || 72)) + 0.5) * (H - 14) + 7;
      const rects = (r.buildings || []).map(b => {
        const bw = Math.max(2, (b.w / r.worldW) * (W - 14));
        const bh = Math.max(2, (b.d / r.worldD) * (H - 14));
        return `<rect x="${(sx(b.x) - bw / 2).toFixed(1)}" y="${(sy(b.z) - bh / 2).toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="1" fill="${b.flat ? 'rgba(16,185,129,0.28)' : 'rgba(100,116,139,0.5)'}"/>`;
      }).join('');
      const cx = Math.max(6, Math.min(W - 6, sx(r.camX)));
      const cy = Math.max(6, Math.min(H - 6, sy(r.camZ)));
      const tx = sx(r.tgtX), ty = sy(r.tgtZ);
      const ang = Math.atan2(ty - cy, tx - cx);
      const coneLen = r.phase === 'tour' ? 28 : 18;
      const spread = r.phase === 'tour' ? 0.48 : 0.36;
      const p1x = cx + Math.cos(ang - spread) * coneLen, p1y = cy + Math.sin(ang - spread) * coneLen;
      const p2x = cx + Math.cos(ang + spread) * coneLen, p2y = cy + Math.sin(ang + spread) * coneLen;
      const dots = (r.stops || []).map((s, i) => `<circle cx="${sx(s.x).toFixed(1)}" cy="${sy(s.z).toFixed(1)}" r="${i === r.currentStopIdx && r.phase === 'tour' ? 3 : 1.6}" fill="${i === r.currentStopIdx && r.phase === 'tour' ? '#10b981' : '#94a3b8'}"/>`).join('');
      svg.innerHTML = `${rects}${dots}<polygon points="${cx.toFixed(1)},${cy.toFixed(1)} ${p1x.toFixed(1)},${p1y.toFixed(1)} ${p2x.toFixed(1)},${p2y.toFixed(1)}" fill="rgba(16,185,129,0.26)"/><circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="3.4" fill="#10b981" stroke="#fff" stroke-width="1.2"/>`;
    }

    function renderKioskOverlay(st) {
      if (!st || !st.active) return;
      const pLabel = document.getElementById('pk-phase-label');
      const cnt = document.getElementById('pk-counter');
      const ttl = document.getElementById('pk-title');
      const fz = document.getElementById('pk-floor-zone');
      const sDot = document.getElementById('pk-staff-dot');
      const sNm = document.getElementById('pk-staff-name');
      const badal = document.getElementById('pk-badal-badge');
      const bar = document.getElementById('pk-progress-bar');
      const rMode = document.getElementById('pk-radar-mode');
      const playBtn = document.getElementById('pk-play-btn');

      document.querySelectorAll('.pub-kiosk-seg button[data-km]').forEach(b => b.classList.toggle('is-active', b.dataset.km === st.mode));
      document.querySelectorAll('.pub-kiosk-seg button[data-ks]').forEach(b => b.classList.toggle('is-active', Number(b.dataset.ks) === Number(st.speed)));
      if (playBtn) playBtn.textContent = st.manualPaused ? 'Putar' : (st.paused ? 'Jeda…' : 'Jeda');

      if (st.phase === 'tour' || st.phase === 'dive_in') {
        const stop = st.stop || {};
        if (pLabel) pLabel.textContent = st.phase === 'dive_in' ? 'Menuju Jalur Koridor' : 'Tur Perspektif 3D';
        if (rMode) rMode.textContent = 'TUR';
        if (cnt) cnt.textContent = `${String((st.stopIndex || 0) + 1).padStart(2, '0')} / ${String(Math.max(1, st.stopCount || 1)).padStart(2, '0')}`;
        if (ttl) ttl.textContent = stop.nama || 'SMAN 3 Kota Sukabumi';
        if (fz) fz.textContent = `Lantai ${stop.lantai || 1} • ${stop.kategori || 'Area'}`;
        if (sDot) sDot.style.background = stop.color || '#10b981';
        if (sNm) sNm.textContent = stop.petugas || '-';
        if (badal) badal.style.display = stop.isBadal ? 'inline-flex' : 'none';
        if (bar) bar.style.width = `${Math.round((st.tourProgress || 0) * 100)}%`;
      } else {
        const staffs = appState.staff || [];
        const sel = staffs.find(s => String(s.id) === String(uiState.selectedLegendStaffId));
        if (pLabel) pLabel.textContent = st.phase === 'pull_back' ? 'Kembali ke Orbit' : 'Orbit Kampus 360°';
        if (rMode) rMode.textContent = '360°';
        if (cnt) cnt.textContent = sel ? `${String(staffs.indexOf(sel) + 1).padStart(2, '0')} / ${String(staffs.length).padStart(2, '0')}` : `00 / ${String(staffs.length).padStart(2, '0')}`;
        if (ttl) ttl.textContent = sel ? sel.name : 'SMAN 3 Kota Sukabumi';
        const areaCnt = sel ? (appState.zones || []).filter(z => String(getEffectiveAssignee(z).staff?.id) === String(sel.id)).length : (appState.zones || []).length;
        if (fz) fz.textContent = sel ? `${areaCnt} Area Penugasan` : `${areaCnt} Area • ${staffs.length} Petugas`;
        if (sDot) sDot.style.background = sel?.color || '#10b981';
        if (sNm) sNm.textContent = sel?.roleNote ? sel.roleNote.slice(0, 44) : 'Peta Pembagian Tugas';
        if (badal) badal.style.display = 'none';
        if (bar) bar.style.width = `${Math.round((st.spotlightProgress || 0) * 100)}%`;
      }
      renderKioskRadar(st.radar);
    }

    function togglePublicExplode(force) {
      const eng = window.UnifiedMapAPI?.engine;
      if (!eng) return;
      pubExploded = typeof force === 'boolean' ? force : !pubExploded;
      if (pubExploded && eng.viewMode === '2D') setMapViewMode('3D');
      if (typeof eng.setExploded === 'function') eng.setExploded(pubExploded);
      document.getElementById('pub-btn-explode')?.classList.toggle('is-active', pubExploded);
    }

    function getOrderedAreasForStaff(staffId, floorFilter = 0) {
      if (!staffId || staffId === 'ALL') return [];
      const q = (pubSearchQuery || document.getElementById('map-search-input')?.value || '').trim().toLowerCase();
      return (appState.zones || [])
        .filter(z => {
          const eff = getEffectiveAssignee(z);
          if (String(eff.staff?.id) !== String(staffId)) return false;
          if (floorFilter !== 0 && Number(z.lantai || 1) !== Number(floorFilter)) return false;
          if (q && !String(z.name || '').toLowerCase().includes(q) && !String(eff.staff?.name || '').toLowerCase().includes(q)) return false;
          return true;
        })
        .sort((a, b) => (Number(a.lantai || 1) - Number(b.lantai || 1)) || String(a.name || '').localeCompare(String(b.name || ''), 'id'));
    }

    function getCurrentAreaNavContext(obj) {
      if (!obj) return { staff: null, areas: [], index: -1, total: 0 };
      const z = obj.zoneId ? (appState.zones || []).find(item => String(item.id) === String(obj.zoneId)) : null;
      const eff = z ? getEffectiveAssignee(z) : { staff: null };
      const ownerId = (uiState.selectedLegendStaffId && uiState.selectedLegendStaffId !== 'ALL')
        ? uiState.selectedLegendStaffId
        : (eff.staff?.id || '');
      const staff = ownerId ? getStaffById(ownerId) : (eff.staff || null);
      if (!staff) return { staff: null, areas: [], index: -1, total: 0 };
      const areas = getOrderedAreasForStaff(staff.id, 0);
      const targetId = String(z?.id || obj.zoneId || obj.id);
      const index = areas.findIndex(item => String(item.id) === targetId);
      return { staff, areas, index, total: areas.length };
    }

    function stepPublicArea(delta) {
      if (!isPublicMode()) return;
      const eng = window.UnifiedMapAPI?.engine;
      const curObj = eng?.selectedMeta?.ref || (appState.unifiedMap?.objects || []).find(o => o && String(o.id) === String(unifiedSelectedObjId));
      const ctx = getCurrentAreaNavContext(curObj);
      if (!ctx.areas.length || ctx.index < 0) return;
      const nextIdx = ctx.index + Number(delta || 0);
      if (nextIdx < 0 || nextIdx >= ctx.areas.length) return;
      const nextZone = ctx.areas[nextIdx];
      if (!nextZone) return;
      if (pubActiveFloor !== 0 && Number(nextZone.lantai || 1) !== pubActiveFloor) {
        setPublicFloor(0);
      }
      focusZoneFromPanel(nextZone.id, { keepCurrentSheetState: true });
    }

    function refreshPublicLegendBarOnly() {
      const legend = document.getElementById('staff-legend-bar');
      if (!legend || !isPublicMode()) return;
      const legendStaff = appState.staff || [];
      const legendZones = appState.zones || [];
      legend.innerHTML = `<button type="button" onclick="selectPublicStaff('ALL')" class="shrink-0 ${uiState.selectedLegendStaffId === 'ALL' ? 'pub-leg-active' : ''}">Semua <span class="pub-tabular">(${legendZones.length})</span></button>` +
        legendStaff.map(st => {
          const cnt = legendZones.filter(z => String(getEffectiveAssignee(z).staff?.id) === String(st.id)).length;
          const active = String(uiState.selectedLegendStaffId) === String(st.id);
          const shortName = st.name.replace('Bapak ', '').replace('Ibu ', '');
          return `<button type="button" onclick="selectPublicStaff('${escapeJsAttr(st.id)}')" title="${escapeHtml(st.name)} (${cnt} area)" class="inline-flex items-center gap-1.5 shrink-0 ${active ? 'pub-leg-active' : ''}"><span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:${escapeHtml(st.color)}"></span><span>${escapeHtml(shortName)}</span><span class="text-[10px] opacity-65 pub-tabular">${cnt}</span></button>`;
        }).join('');
    }

    function refreshPublicMapSpotlightOnly() {
      if (!isPublicMode()) return;
      refreshPublicLegendBarOnly();
      renderPublicStaffList();
      renderPublicStaffDetailPanel();
      const eng = window.UnifiedMapAPI?.engine;
      if (eng && eng.initialized) {
        if (typeof eng.refreshFilterHighlightOnly === 'function') {
          eng.refreshFilterHighlightOnly(buildUnifiedZonesInfo(false));
        } else {
          eng.updateZonesInfo(buildUnifiedZonesInfo(false));
        }
      } else {
        renderMap();
      }
    }

    function setPublicStaffFloorFilter(fl) {
      pubStaffFloorFilter = Number(fl || 0);
      renderPublicStaffDetailPanel(true);
    }

    function goBackToPublicStaffList() {
      if (!isPublicMode()) return;
      selectPublicStaff('ALL');
      if (window.innerWidth < 768) {
        setPublicMobileViewState('staff_list', { sheetState: 'half', resetScroll: true });
      }
    }

    function goBackFromPublicAreaDetail() {
      if (!isPublicMode()) return;
      const eng = window.UnifiedMapAPI?.engine;
      const curObj = eng?.selectedMeta?.ref || (appState.unifiedMap?.objects || []).find(o => o && String(o.id) === String(unifiedSelectedObjId));
      const ctx = getCurrentAreaNavContext(curObj);
      if (ctx.staff) {
        if (String(uiState.selectedLegendStaffId) !== String(ctx.staff.id)) {
          uiState.selectedLegendStaffId = ctx.staff.id;
          refreshPublicMapSpotlightOnly();
        }
        document.body.classList.remove('pub-insp-open');
        if (window.innerWidth < 768) {
          renderPublicStaffDetailPanel(true);
          setPublicMobileViewState('staff_detail', { sheetState: 'half', resetScroll: true });
        }
      } else {
        goBackToPublicStaffList();
      }
    }

    function renderPublicStaffDetailPanel(resetScroll = false) {
      const lpList = document.getElementById('pub-lp-view-list');
      const lpStaff = document.getElementById('pub-lp-view-staff');
      const mobStaff = document.getElementById('pub-ms-state-staff-detail');
      const selId = uiState.selectedLegendStaffId;
      if (!selId || selId === 'ALL') {
        if (lpList) lpList.style.display = 'flex';
        if (lpStaff) { lpStaff.style.display = 'none'; lpStaff.innerHTML = ''; }
        if (mobStaff) mobStaff.innerHTML = '';
        return;
      }
      const st = getStaffById(selId);
      if (!st) {
        if (lpList) lpList.style.display = 'flex';
        if (lpStaff) lpStaff.style.display = 'none';
        return;
      }
      const coordObj = (appState.sarpras || []).find(sp => String(sp.id) === String(st.coordinatorId));
      const allMyZones = getOrderedAreasForStaff(st.id, 0);
      const filteredZones = getOrderedAreasForStaff(st.id, pubStaffFloorFilter);
      const floorsHtml = [0, 1, 2, 3].map(f => {
        const lbl = f === 0 ? `Semua (${allMyZones.length})` : `Lt.${f}`;
        const active = pubStaffFloorFilter === f;
        return `<button type="button" onclick="setPublicStaffFloorFilter(${f})" class="${active ? 'is-active' : ''}">${lbl}</button>`;
      }).join('');

      const listHtml = filteredZones.length === 0
        ? `<div style="padding:18px;text-align:center;font-size:11.5px;color:var(--ps-text-3)">Tidak ada area di lantai ini.</div>`
        : filteredZones.map(z => {
            const eff = getEffectiveAssignee(z);
            const isActive = String(unifiedSelectedObjId) === String(z.id) || (window.UnifiedMapAPI?.engine?.selectedMeta?.ref?.zoneId && String(window.UnifiedMapAPI.engine.selectedMeta.ref.zoneId) === String(z.id));
            return `
              <div class="pub-area-item ${isActive ? 'is-active' : ''}">
                <div class="pub-area-item-info" onclick="focusZoneFromPanel('${escapeJsAttr(z.id)}')">
                  <div class="pub-area-item-name">${escapeHtml(z.name)}</div>
                  <div class="pub-area-item-meta">Lt.${z.lantai || 1} • ${escapeHtml(z.frequency || 'Harian')}${eff.isBadal ? ' • Badal' : ''}</div>
                </div>
                <button type="button" class="pub-focus-btn" onclick="focusZoneFromPanel('${escapeJsAttr(z.id)}')">Fokus</button>
              </div>`;
          }).join('');

      const desktopMarkup = `
        <div class="pub-drill-head">
          <button type="button" class="pub-back-btn" onclick="goBackToPublicStaffList()">← Semua Petugas</button>
          <div class="pub-drill-staff-row">
            <span class="pub-staff-dot" style="background:${escapeHtml(st.color || '#64748b')}"></span>
            <div style="min-width:0">
              <div class="pub-staff-name" style="font-size:13px;font-weight:800">${escapeHtml(st.name)}</div>
              <div class="pub-staff-meta pub-tabular">${allMyZones.length} area${coordObj ? ` • ${escapeHtml(coordObj.name)}` : ''}</div>
            </div>
          </div>
          ${st.roleNote ? `<div class="pub-drill-role-note">${escapeHtml(st.roleNote)}</div>` : ''}
          <div class="pub-seg" style="margin-top:2px">${floorsHtml}</div>
        </div>
        <div id="pub-lp-staff-scroll" class="pub-lp-scroll">${listHtml}</div>`;

      const mobileMarkup = `
        <div style="display:flex;flex-direction:column;gap:10px">
          <div class="pub-card-soft" style="display:flex;flex-direction:column;gap:6px">
            <div class="pub-drill-staff-row">
              <span class="pub-staff-dot" style="background:${escapeHtml(st.color || '#64748b')}"></span>
              <div style="min-width:0">
                <div class="pub-staff-name" style="font-size:13px;font-weight:800">${escapeHtml(st.name)}</div>
                <div class="pub-staff-meta pub-tabular">${allMyZones.length} area penugasan${coordObj ? ` • ${escapeHtml(coordObj.name)}` : ''}</div>
              </div>
            </div>
            ${st.roleNote ? `<div class="pub-drill-role-note">${escapeHtml(st.roleNote)}</div>` : ''}
          </div>
          <div class="pub-seg" style="margin-top:0">${floorsHtml}</div>
          <div style="display:flex;flex-direction:column;gap:6px">${listHtml}</div>
        </div>`;

      if (lpList) lpList.style.display = 'none';
      if (lpStaff) {
        lpStaff.innerHTML = desktopMarkup;
        lpStaff.style.display = 'flex';
        if (resetScroll) {
          const sc = document.getElementById('pub-lp-staff-scroll');
          if (sc) sc.scrollTop = 0;
        }
      }
      if (mobStaff) mobStaff.innerHTML = mobileMarkup;
    }

    function updatePublicMobileSheetHeaderAndStrip() {
      const sheet = document.getElementById('pub-mobile-sheet');
      const hdr = document.getElementById('pub-ms-header');
      const hdrLeft = document.getElementById('pub-ms-header-left');
      const strip = document.getElementById('pub-ms-mini-strip');
      if (!sheet || !hdr || !hdrLeft || !strip) return;

      const curState = sheet.dataset.state || 'peek';
      const eng = window.UnifiedMapAPI?.engine;
      const curObj = eng?.selectedMeta?.ref || (appState.unifiedMap?.objects || []).find(o => o && String(o.id) === String(unifiedSelectedObjId));
      const ctx = getCurrentAreaNavContext(curObj);

      // Tampilkan mini strip navigasi di mode peek saat 1 area sedang difokuskan
      const showMiniStrip = pubViewState === 'area_detail' && curState === 'peek' && Boolean(curObj);
      if (showMiniStrip) {
        const hasNav = ctx.total > 1 && ctx.index >= 0;
        const prevDis = !hasNav || ctx.index <= 0 ? 'disabled' : '';
        const nextDis = !hasNav || ctx.index >= ctx.total - 1 ? 'disabled' : '';
        const subParts = [];
        if (ctx.total > 0 && ctx.index >= 0) subParts.push(`${ctx.index + 1}/${ctx.total}`);
        if (ctx.staff?.name) subParts.push(ctx.staff.name);
        strip.innerHTML = `
          <div class="pub-mini-strip-info" onclick="setPublicSheetState('half')">
            <div class="pub-mini-strip-name">${escapeHtml(curObj.nama)}</div>
            <div class="pub-mini-strip-sub">${escapeHtml(subParts.join(' • ') || `Lt.${curObj.lantai || 1}`)}</div>
          </div>
          <div class="pub-mini-strip-actions">
            ${hasNav ? `<button type="button" class="pub-pager-btn" style="padding:0 8px" onclick="stepPublicArea(-1)" ${prevDis} aria-label="Area sebelumnya">‹</button>
            <button type="button" class="pub-pager-btn" style="padding:0 8px" onclick="stepPublicArea(1)" ${nextDis} aria-label="Area berikutnya">›</button>` : ''}
            <button type="button" class="pub-focus-btn" onclick="setPublicSheetState('half')">Detail</button>
          </div>`;
        strip.style.display = 'flex';
        hdr.style.display = 'none';
        return;
      }

      strip.style.display = 'none';
      hdr.style.display = 'flex';

      if (pubViewState === 'staff_detail') {
        const st = getStaffById(uiState.selectedLegendStaffId);
        hdrLeft.innerHTML = `
          <div style="display:flex;align-items:center;gap:8px;min-width:0">
            <button type="button" class="pub-back-btn" onclick="goBackToPublicStaffList()">← Semua Petugas</button>
            ${st ? `<span class="pub-ms-hdr-sub" style="font-weight:700;color:var(--ps-text)">${escapeHtml(st.name)}</span>` : ''}
          </div>`;
      } else if (pubViewState === 'area_detail') {
        const backLbl = ctx.staff ? `← Area ${ctx.staff.name}` : '← Semua Petugas';
        hdrLeft.innerHTML = `<button type="button" class="pub-back-btn" onclick="goBackFromPublicAreaDetail()">${escapeHtml(backLbl)}</button>`;
      } else {
        const totalZ = (appState.zones || []).length;
        const totalS = (appState.staff || []).length;
        hdrLeft.innerHTML = `
          <div class="pub-ms-hdr-title">Pembagian Tugas</div>
          <div class="pub-ms-hdr-sub pub-tabular">Total: ${totalZ} Area • ${totalS} Petugas</div>`;
      }
    }

    function setPublicMobileViewState(viewState, opts = {}) {
      const next = ['staff_list', 'staff_detail', 'area_detail'].includes(viewState) ? viewState : 'staff_list';
      pubViewState = next;
      const sheet = document.getElementById('pub-mobile-sheet');
      if (sheet) sheet.dataset.view = next;
      const elList = document.getElementById('pub-ms-state-staff-list');
      const elStaff = document.getElementById('pub-ms-state-staff-detail');
      const elArea = document.getElementById('pub-ms-state-area-detail');
      if (elList) elList.style.display = next === 'staff_list' ? 'block' : 'none';
      if (elStaff) elStaff.style.display = next === 'staff_detail' ? 'block' : 'none';
      if (elArea) elArea.style.display = next === 'area_detail' ? 'block' : 'none';
      if (opts.sheetState) setPublicSheetState(opts.sheetState);
      else updatePublicMobileSheetHeaderAndStrip();
      if (opts.resetScroll !== false) {
        const body = document.getElementById('pub-ms-body');
        if (body) body.scrollTop = 0;
      }
    }

    function openPublicInspector() {
      if (!isPublicMode()) return;
      document.body.classList.add('pub-insp-open');
      const sbScroll = document.querySelector('#umap-sidebar > .flex-1');
      if (sbScroll) sbScroll.scrollTop = 0;
      if (window.innerWidth < 768) {
        syncMobileDetailSheet();
        const mode = pubFocusFromPanelMode;
        pubFocusFromPanelMode = '';
        if (mode === 'peek') {
          setPublicMobileViewState('area_detail', { sheetState: 'peek', resetScroll: true });
        } else if (mode === 'keep') {
          setPublicMobileViewState('area_detail', { resetScroll: true });
        } else {
          setPublicMobileViewState('area_detail', { sheetState: 'half', resetScroll: true });
        }
      }
    }

    function closePublicInspector() {
      document.body.classList.remove('pub-insp-open');
      unifiedSelectedObjId = '';
      if (window.UnifiedMapAPI?.engine?.selectedId) {
        window.UnifiedMapAPI.engine.selectObjectById('');
      }
      if (uiState.selectedLegendStaffId && uiState.selectedLegendStaffId !== 'ALL') {
        renderPublicStaffDetailPanel();
        if (window.innerWidth < 768) {
          setPublicMobileViewState('staff_detail', { sheetState: 'half', resetScroll: true });
        }
      } else {
        if (window.innerWidth < 768) {
          setPublicMobileViewState('staff_list', { sheetState: 'peek', resetScroll: true });
        }
      }
    }

    function setPublicSheetState(state) {
      const el = document.getElementById('pub-mobile-sheet');
      if (!el) return;
      el.dataset.state = ['peek', 'half', 'full'].includes(state) ? state : 'peek';
      updatePublicMobileSheetHeaderAndStrip();
    }

    function cyclePublicSheetState() {
      const el = document.getElementById('pub-mobile-sheet');
      if (!el) return;
      const order = { peek: 'half', half: 'full', full: 'peek' };
      setPublicSheetState(order[el.dataset.state] || 'half');
    }

    function setPublicSheetTab(tab) {
      pubSheetTab = tab === 'detail' ? 'detail' : 'staff';
      if (pubSheetTab === 'detail') {
        if (unifiedSelectedObjId) setPublicMobileViewState('area_detail', { resetScroll: true });
        else if (uiState.selectedLegendStaffId && uiState.selectedLegendStaffId !== 'ALL') setPublicMobileViewState('staff_detail', { resetScroll: true });
        else setPublicMobileViewState('staff_list', { resetScroll: true });
      } else {
        setPublicMobileViewState('staff_list', { resetScroll: true });
      }
    }

    function syncMobileDetailSheet() {
      const areaWrap = document.getElementById('pub-ms-state-area-detail');
      if (!areaWrap || !isPublicMode()) return;
      // STRICT SINGLE-CONTEXT: hanya detail 1 area dari #umap-inspector-content, JANGAN pernah digabung daftar petugas!
      const insp = document.getElementById('umap-inspector-content')?.innerHTML || '';
      areaWrap.innerHTML = insp;
      const body = document.getElementById('pub-ms-body');
      if (body) body.scrollTop = 0;
      updatePublicMobileSheetHeaderAndStrip();
    }

    function initPublicSheetDrag() {
      const handle = document.getElementById('pub-sheet-handle');
      const sheet = document.getElementById('pub-mobile-sheet');
      if (!handle || !sheet || handle.dataset.bound) return;
      handle.dataset.bound = '1';
      let dragging = false;
      let startY = 0;
      let startOffset = 0;
      let lastDy = 0;

      const getStateOffsets = () => {
        const h = sheet.offsetHeight || Math.round(window.innerHeight * 0.88);
        return {
          full: 0,
          half: Math.round(h * 0.44),
          peek: Math.max(0, h - 82)
        };
      };

      handle.addEventListener('pointerdown', (e) => {
        dragging = true;
        startY = e.clientY;
        lastDy = 0;
        const offs = getStateOffsets();
        startOffset = offs[sheet.dataset.state || 'peek'] ?? offs.peek;
        sheet.classList.add('pub-sheet-dragging');
        try { handle.setPointerCapture(e.pointerId); } catch {}
      });

      handle.addEventListener('pointermove', (e) => {
        if (!dragging) return;
        const offs = getStateOffsets();
        lastDy = e.clientY - startY;
        const nextY = Math.max(0, Math.min(offs.peek, startOffset + lastDy));
        sheet.style.transform = `translateY(${nextY}px)`;
      });

      const endDrag = (e) => {
        if (!dragging) return;
        dragging = false;
        sheet.classList.remove('pub-sheet-dragging');
        sheet.style.transform = '';
        const dy = e && typeof e.clientY === 'number' ? (e.clientY - startY) : lastDy;
        const cur = sheet.dataset.state || 'peek';
        if (Math.abs(dy) < 12) {
          cyclePublicSheetState();
          return;
        }
        if (dy < -36) setPublicSheetState(cur === 'peek' ? 'half' : 'full');
        else if (dy > 36) setPublicSheetState(cur === 'full' ? 'half' : 'peek');
        else {
          const offs = getStateOffsets();
          const finalY = startOffset + dy;
          const dists = [
            { s: 'full', d: Math.abs(finalY - offs.full) },
            { s: 'half', d: Math.abs(finalY - offs.half) },
            { s: 'peek', d: Math.abs(finalY - offs.peek) }
          ].sort((a, b) => a.d - b.d);
          setPublicSheetState(dists[0].s);
        }
      };

      handle.addEventListener('pointerup', endDrag);
      handle.addEventListener('pointercancel', endDrag);
    }

    function mountPublicLegendInStage(toPublic) {
      const bar = document.getElementById('staff-legend-bar');
      const wrap = document.getElementById('pub-legend-wrap');
      const tb = document.getElementById('umap-toolbar');
      if (!bar || !wrap || !tb) return;
      if (!pubLegendHomeParent) pubLegendHomeParent = bar.parentElement;
      if (toPublic) {
        if (bar.parentElement !== wrap) wrap.appendChild(bar);
      } else if (pubLegendHomeParent && bar.parentElement !== pubLegendHomeParent) {
        pubLegendHomeParent.appendChild(bar);
      }
    }

    function updatePublicHeaderLogo() {
      const el = document.getElementById('pub-school-logo');
      if (!el) return;
      const ds = getDocSettings();
      if (ds.showLogoInHeader && ds.schoolLogo) {
        el.innerHTML = `<img src="${escapeHtml(ds.schoolLogo)}" alt="Logo" class="w-full h-full object-contain bg-white p-0.5" />`;
      } else {
        el.textContent = 'S3';
      }
    }

    function syncPublicSearch(val) {
      pubSearchQuery = String(val || '');
      const m = document.getElementById('map-search-input');
      if (m && m.value !== pubSearchQuery) m.value = pubSearchQuery;
      renderPublicStaffList();
      renderPublicStaffDetailPanel();
      clearTimeout(pubSearchDebounceTimer);
      pubSearchDebounceTimer = setTimeout(() => {
        refreshPublicMapSpotlightOnly();
      }, 180);
    }

    function setPublicFloor(fl) {
      pubActiveFloor = Number(fl || 0);
      renderPublicFloorPills();
      renderPublicStaffList();
      const eng = window.UnifiedMapAPI?.engine;
      if (eng && eng.initialized) eng.setFloor(pubActiveFloor);
    }

    function renderPublicFloorPills() {
      const ind = document.getElementById('pub-floor-indicator');
      if (ind) ind.style.transform = `translateX(${pubActiveFloor * 100}%)`;
      document.querySelectorAll('#pub-left-floor-seg button[data-fl]').forEach(btn => {
        btn.classList.toggle('is-active', Number(btn.dataset.fl) === pubActiveFloor);
      });
      document.querySelectorAll('#pub-ms-floor-row button[data-mfl]').forEach(btn => {
        btn.classList.toggle('is-active', Number(btn.dataset.mfl) === pubActiveFloor);
      });
    }

    function togglePublicLeftDrawer() {
      if (window.innerWidth < 768) {
        setPublicSheetTab('staff');
        setPublicSheetState('half');
      }
    }

    function togglePublicXray() {
      const eng = window.UnifiedMapAPI?.engine;
      if (!eng) return;
      const next = !eng.xray;
      eng.setXray(next);
      document.getElementById('pub-btn-xray')?.classList.toggle('is-active', next);
    }

    function updatePublicModeButtons() {
      const is3D = uiState.mapViewMode === '3D';
      const b2 = document.getElementById('pub-btn-2d');
      const b3 = document.getElementById('pub-btn-3d');
      const ind = document.getElementById('pub-mode-indicator');
      if (b2) b2.classList.toggle('is-active', !is3D);
      if (b3) b3.classList.toggle('is-active', is3D);
      if (ind) ind.style.transform = is3D ? 'translateX(100%)' : 'translateX(0%)';
    }

    function renderPublicStaffList() {
      const box = document.getElementById('pub-staff-cards-list');
      const mobBox = document.getElementById('pub-ms-staff-list');
      const footer = document.getElementById('pub-left-footer');
      const q = (pubSearchQuery || document.getElementById('map-search-input')?.value || '').trim().toLowerCase();
      const allZones = appState.zones || [];
      const flZones = pubActiveFloor === 0 ? allZones : allZones.filter(z => Number(z.lantai || 1) === pubActiveFloor);
      const staffList = appState.staff || [];

      const rows = [];
      staffList.forEach(st => {
        const myZones = flZones.filter(z => String(getEffectiveAssignee(z).staff?.id) === String(st.id));
        const matchQ = !q || st.name.toLowerCase().includes(q) || myZones.some(z => z.name.toLowerCase().includes(q));
        if (!matchQ) return;
        const selected = String(uiState.selectedLegendStaffId) === String(st.id);
        const floors = [...new Set(myZones.map(z => Number(z.lantai || 1)))].sort().map(f => `Lt.${f}`).join(', ');
        const preview = myZones.slice(0, 2).map(z => z.name).join(', ') + (myZones.length > 2 ? ` +${myZones.length - 2}` : '');
        rows.push(`
          <button type="button" onclick="selectPublicStaff('${escapeJsAttr(st.id)}')" class="pub-staff-row ${selected ? 'is-active' : ''}">
            <div style="display:flex;align-items:center;gap:9px;min-width:0">
              <span class="pub-staff-dot" style="background:${escapeHtml(st.color || '#64748b')}"></span>
              <div style="min-width:0">
                <div class="pub-staff-name">${escapeHtml(st.name)}</div>
                <div class="pub-staff-meta">${myZones.length ? `${floors ? floors + ' • ' : ''}${escapeHtml(preview)}` : 'Tidak ada area di lantai ini'}</div>
              </div>
            </div>
            <span class="pub-staff-count">${myZones.length}</span>
          </button>`);
      });

      const allSel = !uiState.selectedLegendStaffId || uiState.selectedLegendStaffId === 'ALL';
      const headBtn = `<button type="button" onclick="selectPublicStaff('ALL')" class="pub-staff-row ${allSel ? 'is-active' : ''}"><span style="font-size:12px;font-weight:700">Semua Petugas</span><span class="pub-staff-count">${flZones.length}</span></button>`;
      const markup = headBtn + (rows.length ? rows.join('') : '<div style="padding:18px;text-align:center;font-size:11.5px;color:var(--ps-text-3)">Tidak ada petugas atau area cocok.</div>');
      if (box) box.innerHTML = markup;
      if (mobBox) mobBox.innerHTML = markup;
      if (footer) footer.textContent = `Total: ${allZones.length} Area • ${staffList.length} Petugas`;
    }

    function selectPublicStaff(staffId) {
      const nextId = staffId || 'ALL';
      uiState.selectedLegendStaffId = nextId;
      pubStaffFloorFilter = 0;
      const eng = window.UnifiedMapAPI?.engine;

      if (nextId !== 'ALL') {
        // Jika area terpilih sebelumnya milik petugas lain, bersihkan agar tidak ada 2 petugas berbeda tampil bersamaan
        const curObj = eng?.selectedMeta?.ref;
        const curZone = curObj?.zoneId ? (appState.zones || []).find(z => String(z.id) === String(curObj.zoneId)) : null;
        const curOwnerId = curZone ? getEffectiveAssignee(curZone).staff?.id : '';
        if (curObj && String(curOwnerId) !== String(nextId)) {
          unifiedSelectedObjId = '';
          eng.selectedId = '';
          eng.selectedMeta = null;
          eng.updateSelectionHighlight?.();
          document.body.classList.remove('pub-insp-open');
        }
        refreshPublicMapSpotlightOnly();
        renderPublicStaffDetailPanel(true);
        if (window.innerWidth < 768) {
          setPublicMobileViewState('staff_detail', { sheetState: 'half', resetScroll: true });
        }
      } else {
        document.body.classList.remove('pub-insp-open');
        if (eng && eng.selectedId) {
          unifiedSelectedObjId = '';
          eng.selectedId = '';
          eng.selectedMeta = null;
          eng.updateSelectionHighlight?.();
        }
        refreshPublicMapSpotlightOnly();
        if (window.innerWidth < 768) {
          const curSheet = document.getElementById('pub-mobile-sheet')?.dataset.state || 'peek';
          setPublicMobileViewState('staff_list', { sheetState: curSheet === 'peek' ? 'peek' : 'half', resetScroll: true });
        }
      }
    }

    function openPublicCmdK() {
      if (!isPublicMode()) return;
      const m = document.getElementById('pub-cmdk-modal');
      const inp = document.getElementById('pub-cmdk-input');
      if (!m || !inp) return;
      m.classList.add('is-open');
      inp.value = '';
      pubCmdKIndex = 0;
      renderPublicCmdKList();
      setTimeout(() => inp.focus(), 40);
    }

    function closePublicCmdK() {
      document.getElementById('pub-cmdk-modal')?.classList.remove('is-open');
    }

    function buildPublicCmdKItems(query) {
      const q = String(query || '').trim().toLowerCase();
      const groups = [];
      const allZones = appState.zones || [];

      const rooms = allZones
        .filter(z => !q || z.name.toLowerCase().includes(q) || (getEffectiveAssignee(z).staff?.name || '').toLowerCase().includes(q))
        .slice(0, q ? 12 : 6)
        .map(z => {
          const eff = getEffectiveAssignee(z);
          return {
            group: 'Ruangan',
            label: z.name,
            meta: `Lt.${z.lantai || 1} • ${eff.staff?.name || '-'}`,
            run: () => {
              if (pubActiveFloor !== 0 && pubActiveFloor < Number(z.lantai || 1)) setPublicFloor(Number(z.lantai || 1));
              window.UnifiedMapAPI?.engine?.selectObjectById(z.id, true);
              openPublicInspector();
            }
          };
        });
      if (rooms.length) groups.push(...rooms);

      const staffs = (appState.staff || [])
        .filter(s => !q || s.name.toLowerCase().includes(q))
        .slice(0, q ? 10 : 5)
        .map(s => ({
          group: 'Petugas',
          label: s.name,
          meta: `${allZones.filter(z => String(getEffectiveAssignee(z).staff?.id) === String(s.id)).length} area`,
          run: () => selectPublicStaff(s.id)
        }));
      if (staffs.length) groups.push(...staffs);

      const floors = [
        { k: 0, lbl: 'Semua Lantai' },
        { k: 1, lbl: 'Tampilkan Lantai 1' },
        { k: 2, lbl: 'Tampilkan Lantai 2' },
        { k: 3, lbl: 'Tampilkan Lantai 3' }
      ].filter(f => !q || f.lbl.toLowerCase().includes(q)).map(f => ({
        group: 'Lantai',
        label: f.lbl,
        meta: 'Filter',
        run: () => setPublicFloor(f.k)
      }));
      if (floors.length) groups.push(...floors);

      const badalZones = allZones.filter(z => getEffectiveAssignee(z).isBadal);
      const actions = [
        { label: 'Ganti Tema (Terang / Malam / Auto WIB)', meta: 'Tampilan', run: () => setPublicThemeMode(getEffectivePublicTheme() === 'dark' ? 'light' : 'dark') },
        { label: pubExploded ? 'Satukan Lantai 3D' : 'Pisah Lantai 3D (Exploded View)', meta: 'E', run: () => togglePublicExplode() },
        { label: window.UnifiedMapAPI?.engine?.xray ? 'Nonaktifkan X-Ray' : 'Aktifkan X-Ray Bangunan', meta: 'X', run: () => togglePublicXray() },
        { label: 'Lihat Area Badal', meta: `${badalZones.length} area`, run: () => {
          if (!badalZones.length) { showToast('Saat ini tidak ada penugasan Badal.'); return; }
          const z = badalZones[0];
          window.UnifiedMapAPI?.engine?.selectObjectById(z.id, true);
          openPublicInspector();
        }},
        { label: 'Reset Kamera & Filter', meta: 'R', run: () => {
          syncPublicSearch('');
          setPublicFloor(0);
          selectPublicStaff('ALL');
          umapFitCamera();
        }}
      ].filter(a => !q || a.label.toLowerCase().includes(q)).map(a => ({ group: 'Aksi Cepat', ...a }));
      if (actions.length) groups.push(...actions);

      return groups;
    }

    function renderPublicCmdKList() {
      const box = document.getElementById('pub-cmdk-list');
      const inp = document.getElementById('pub-cmdk-input');
      if (!box) return;
      pubCmdKItems = buildPublicCmdKItems(inp?.value || '');
      if (pubCmdKIndex >= pubCmdKItems.length) pubCmdKIndex = 0;
      if (!pubCmdKItems.length) {
        box.innerHTML = '<div style="padding:24px;text-align:center;font-size:12px;color:var(--ps-text-3)">Tidak ditemukan hasil yang cocok.</div>';
        return;
      }
      let lastGrp = '';
      box.innerHTML = pubCmdKItems.map((it, idx) => {
        const grpHead = it.group !== lastGrp ? `<div class="pub-cmdk-group">${escapeHtml(it.group)}</div>` : '';
        lastGrp = it.group;
        return `${grpHead}<button type="button" class="pub-cmdk-item ${idx === pubCmdKIndex ? 'is-selected' : ''}" onclick="execPublicCmdK(${idx})"><span>${escapeHtml(it.label)}</span><span class="pub-cmdk-meta">${escapeHtml(it.meta || '')}</span></button>`;
      }).join('');
    }

    function execPublicCmdK(idx) {
      const it = pubCmdKItems[idx];
      closePublicCmdK();
      if (it && typeof it.run === 'function') it.run();
    }

    function onPublicCmdKKey(e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); pubCmdKIndex = (pubCmdKIndex + 1) % Math.max(1, pubCmdKItems.length); renderPublicCmdKList(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); pubCmdKIndex = (pubCmdKIndex - 1 + Math.max(1, pubCmdKItems.length)) % Math.max(1, pubCmdKItems.length); renderPublicCmdKList(); }
      else if (e.key === 'Enter') { e.preventDefault(); execPublicCmdK(pubCmdKIndex); }
      else if (e.key === 'Escape') { e.preventDefault(); closePublicCmdK(); }
    }

    function enterPublicMapMode() {
      authState.loggedIn = false;
      authState.role = 'PUBLIC';
      isAdminPreviewingPetugas = false;
      isAdminPreviewingPublic = false;
      document.body.classList.remove('admin-mobile-active', 'is-petugas-role', 'admin-map-is-fs', 'admin-pub-preview-active');
      loadPublicMapCacheIfNewer();
      pubActiveFloor = 0;
      pubStaffFloorFilter = 0;
      pubViewState = 'staff_list';
      pubExploded = false;
      pubSearchQuery = '';
      uiState.selectedLegendStaffId = 'ALL';
      try {
        const savedTheme = localStorage.getItem(PUB_THEME_KEY);
        if (savedTheme === 'light' || savedTheme === 'ghibli' || savedTheme === 'dark' || savedTheme === 'auto') pubThemePref = savedTheme;
      } catch {}
      const nowH = Number(getWibParts(new Date()).hour || 10);
      pubSunHour = pubThemePref === 'dark' ? 20 : (pubThemePref === 'auto' ? Math.max(6, Math.min(22, nowH)) : 10);

      const mSearch = document.getElementById('map-search-input');
      if (mSearch) mSearch.value = '';
      document.body.classList.add('public-spatial-mode');
      document.body.classList.remove('is-public-mode', 'pub-insp-open', 'pub-tv-mode', 'map-pub-fs');
      document.getElementById('umap-sidebar')?.classList.remove('umap-desktop-collapsed', 'umap-drawer-open');
      document.getElementById('login-screen')?.classList.add('hidden');
      document.getElementById('btn-back-to-public')?.classList.add('hidden');
      document.getElementById('pub-btn-xray')?.classList.remove('is-active');
      document.getElementById('pub-btn-explode')?.classList.remove('is-active');
      if (window.UnifiedMapAPI?.engine?.initialized) {
        window.UnifiedMapAPI.engine.setXray(false);
        window.UnifiedMapAPI.engine.setExploded?.(false);
        window.UnifiedMapAPI.engine.setFloor(0);
      }
      mountPublicLegendInStage(true);
      updatePublicHeaderLogo();
      renderPublicFloorPills();
      updatePublicModeButtons();
      updatePublicLowSpecToggleUI();
      applyPublicTheme();
      initPublicSheetDrag();
      ['mobile', 'gallery', 'recap', 'assets', 'toilet'].forEach(t => {
        document.getElementById(`view-${t}`)?.classList.add('hidden');
      });
      document.getElementById('view-map')?.classList.remove('hidden');
      uiState.activeTab = 'map';
      uiState.mapColorMode = 'STAFF';
      uiState.editMapMode = false;
      renderPublicStaffList();
      renderPublicStaffDetailPanel();
      setPublicMobileViewState('staff_list', { sheetState: 'peek', resetScroll: true });
      setUnifiedSidebarTab('inspector');
      renderMap();
      setTimeout(() => window.UnifiedMapAPI?.engine?.resize(), 180);
    }

    function resetLoginPinVisibility() {
      const inp = document.getElementById('login-pin-input');
      const eye = document.getElementById('login-pin-eye-icon');
      if (inp) inp.type = 'password';
      if (eye) eye.innerHTML = '<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>';
    }

    function toggleLoginPinVisibility() {
      const inp = document.getElementById('login-pin-input');
      const eye = document.getElementById('login-pin-eye-icon');
      if (!inp) return;
      const show = inp.type === 'password';
      inp.type = show ? 'text' : 'password';
      if (eye) {
        eye.innerHTML = show
          ? '<path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" x2="22" y1="2" y2="22"/>'
          : '<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>';
      }
      inp.focus();
    }

    function openLoginScreenFromPublic() {
      togglePublicThemePopover(false);
      closePublicCmdK();
      resetLoginPinVisibility();
      const btnBack = document.getElementById('btn-back-to-public');
      if (btnBack) btnBack.classList.toggle('hidden', Boolean(authState.loggedIn || authState.lockedPetugasId));
      selectLoginRole('WAKA_SARANA');
      document.getElementById('login-screen')?.classList.remove('hidden');
    }

    function closeLoginToPublic() {
      if (authState.loggedIn || authState.lockedPetugasId) return;
      resetLoginPinVisibility();
      document.getElementById('login-screen')?.classList.add('hidden');
      enterPublicMapMode();
    }

    // Shortcut keyboard khusus Mode Publik (⌘K / Ctrl+K / /, E, X, R, Esc)
    document.addEventListener('keydown', (e) => {
      if (!isPublicMode()) return;
      const loginOpen = !document.getElementById('login-screen')?.classList.contains('hidden');
      if (loginOpen) return;
      const tag = (document.activeElement?.tagName || '').toLowerCase();
      const typing = tag === 'input' || tag === 'textarea' || tag === 'select';
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        openPublicCmdK();
        return;
      }
      if (e.key === 'Escape') {
        if (document.getElementById('pub-cmdk-modal')?.classList.contains('is-open')) { closePublicCmdK(); return; }
        if (document.getElementById('pub-theme-popover')?.classList.contains('is-open')) { togglePublicThemePopover(false); return; }
        if (document.body.classList.contains('pub-tv-mode')) { togglePublicTvMode(false); return; }
        if (document.body.classList.contains('pub-insp-open')) { closePublicInspector(); return; }
        return;
      }
      if (typing) return;
      if (e.key === '/') { e.preventDefault(); openPublicCmdK(); }
      else if (e.key.toLowerCase() === 'k') { togglePublicTvMode(); }
      else if (e.key.toLowerCase() === 't') { startPublicTour3D(); }
      else if (e.key.toLowerCase() === 'e') { togglePublicExplode(); }
      else if (e.key.toLowerCase() === 'x') { togglePublicXray(); }
      else if (e.key.toLowerCase() === 'r') { umapFitCamera(); }
    });
    document.addEventListener('pointermove', () => { if (document.body.classList.contains('pub-tv-mode')) wakeKioskHud(); }, { passive: true });
    document.addEventListener('click', (e) => {
      if (!isPublicMode()) return;
      const pop = document.getElementById('pub-theme-popover');
      const anchor = e.target.closest?.('.pub-theme-anchor');
      if (pop?.classList.contains('is-open') && !anchor) togglePublicThemePopover(false);
    });

    function initLoginFromURL() {
      const params = new URLSearchParams(window.location.search);
      const petugasParam = params.get('petugas');

      try {
        const savedSession = sessionStorage.getItem(AUTH_SESSION_KEY);
        if (savedSession) {
          const parsed = JSON.parse(savedSession);
          if (parsed && parsed.loggedIn && parsed.role && parsed.role !== 'PUBLIC') {
            authState = { ...authState, ...parsed };
            applyAuthenticatedSession();
            return;
          }
        }
      } catch (e) {}

      if (petugasParam && getStaffById(petugasParam)) {
        const st = getStaffById(petugasParam);
        authState.lockedPetugasId = st.id;
        authState.staffId = st.id;
        document.getElementById('locked-petugas-banner')?.classList.remove('hidden');
        document.getElementById('locked-petugas-name').textContent = st.name;
        document.getElementById('role-selector-group')?.classList.add('hidden');
        document.getElementById('btn-back-to-public')?.classList.add('hidden');
        document.getElementById('login-screen')?.classList.remove('hidden');
        selectLoginRole('PETUGAS');
      } else {
        enterPublicMapMode();
      }
    }

    function openCloudSettingsModal() {
      const inp = document.getElementById('cloud-webapp-url-input');
      if (inp) inp.value = cloudConfig.webAppUrl || DEFAULT_WEBAPP_URL;
      const tok = document.getElementById('cloud-api-token-input');
      if (tok) tok.value = cloudConfig.apiToken || '';
      document.getElementById('cloud-settings-modal')?.classList.remove('hidden');
    }

    async function saveCloudConfigAndSync() {
      const urlVal = document.getElementById('cloud-webapp-url-input')?.value.trim();
      const tokVal = document.getElementById('cloud-api-token-input')?.value.trim() || '';
      if (!urlVal) {
        showToast('URL Web App Google Apps Script tidak boleh kosong.', 'error');
        return;
      }
      cloudConfig.webAppUrl = urlVal;
      cloudConfig.apiToken = tokVal;
      cloudConfig.autoSync = true;
      cloudConfig.isCustomUrl = (urlVal !== DEFAULT_WEBAPP_URL);
      localStorage.setItem(CLOUD_CONFIG_KEY, JSON.stringify(cloudConfig));
      document.getElementById('cloud-settings-modal')?.classList.add('hidden');
      await pushStateToGoogleSheets(true);
    }

    function startCloudBackgroundPolling() {
      clearInterval(cloudBackgroundPollTimer);
      cloudBackgroundPollTimer = setInterval(() => {
        if (cloudConfig.webAppUrl && !isCloudSyncInFlight) {
          if (hasPendingLocalChanges) {
            pushStateToGoogleSheets(false);
          } else {
            pullFromGoogleSheets(false);
          }
        }
      }, 30000);
    }

    function showToast(message, type = 'success') {
      const container = document.getElementById('toast-container');
      if (!container) return;
      const toast = document.createElement('div');
      const bg = type === 'error'
        ? 'bg-rose-600 text-white'
        : type === 'warning'
          ? 'bg-amber-600 text-white'
          : 'bg-slate-900 text-white';
      toast.className = `pointer-events-auto px-4 py-2.5 rounded-2xl shadow-xl text-xs font-extrabold ${bg} transition-all duration-300`;
      toast.textContent = message;
      container.appendChild(toast);
      setTimeout(() => {
        toast.style.opacity = '0';
        setTimeout(() => toast.remove(), 300);
      }, 3400);
    }

    function getTrustedNowDate() {
      return new Date(Date.now() + (serverTimeOffsetMs || 0));
    }

    function getWibParts(dateObj = getTrustedNowDate()) {
      const fmt = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Jakarta',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false
      });
      const parts = {};
      fmt.formatToParts(dateObj).forEach(p => {
        if (p.type !== 'literal') parts[p.type] = p.value;
      });
      const hour = parts.hour === '24' ? '00' : (parts.hour || '00');
      const minute = parts.minute || '00';
      const second = parts.second || '00';
      return {
        isoDate: `${parts.year}-${parts.month}-${parts.day}`,
        hms: `${hour}:${minute}:${second}`,
        hm: `${hour}:${minute}`,
        hourNum: parseInt(hour, 10) || 0
      };
    }

    function getTodayISO() {
      return getWibParts().isoDate;
    }

    function getCurrentWibYear() {
      return String(getWibParts().year || new Date().getFullYear());
    }

    function getCurrentTimeHMS() {
      return getWibParts().hms;
    }

    function getCurrentTimeHM() {
      return getWibParts().hm;
    }

    function normalizeISODate(val) {
      if (val === null || val === undefined || val === '') return '';
      if (val instanceof Date && !isNaN(val.getTime())) {
        return getWibParts(val).isoDate;
      }
      // Tangani nomor seri tanggal Excel / Google Sheets (misal 46001)
      if (typeof val === 'number' && val > 20000 && val < 100000) {
        const utcMs = Math.round((val - 25569) * 86400 * 1000);
        const dSerial = new Date(utcMs);
        if (!isNaN(dSerial.getTime())) return getWibParts(dSerial).isoDate;
      }
      const s = String(val).trim();
      if (!s) return '';

      // 1. ISO penuh dengan timestamp UTC/offset (misal 2026-12-10T17:00:00.000Z dari Google Sheets) -> konversi ke WIB agar tidak meleset hari!
      if (/^\d{4}-\d{2}-\d{2}T/.test(s)) {
        const dIsoTs = new Date(s);
        if (!isNaN(dIsoTs.getTime())) return getWibParts(dIsoTs).isoDate;
        return s.slice(0, 10);
      }

      // 2. YYYY-MM-DD atau YYYY/MM/DD (opsional dengan jam)
      const ymdMatch = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?:\s|$)/);
      if (ymdMatch) {
        const y = ymdMatch[1];
        const m = ymdMatch[2].padStart(2, '0');
        const d = ymdMatch[3].padStart(2, '0');
        return `${y}-${m}-${d}`;
      }

      // 3. DD/MM/YYYY atau DD-MM-YYYY (format lokal Indonesia / Google Sheets ID)
      const dmyMatch = s.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})(?:\s|$)/);
      if (dmyMatch) {
        let p1 = parseInt(dmyMatch[1], 10);
        let p2 = parseInt(dmyMatch[2], 10);
        const y = dmyMatch[3];
        // Jika p2 > 12 maka formatnya MM/DD/YYYY, selain itu prioritaskan DD/MM/YYYY
        let day = p1;
        let month = p2;
        if (p2 > 12 && p1 <= 12) {
          month = p1;
          day = p2;
        }
        return `${y}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      }

      // 4. Nama bulan Indonesia / Inggris (misal "10 Desember 2026" atau "Dec 10, 2026")
      const idMonths = {
        januari: '01', jan: '01',
        februari: '02', feb: '02',
        maret: '03', mar: '03',
        april: '04', apr: '04',
        mei: '05', may: '05',
        juni: '06', jun: '06',
        juli: '07', jul: '07',
        agustus: '08', agu: '08', aug: '08',
        september: '09', sep: '09',
        oktober: '10', okt: '10', oct: '10',
        november: '11', nov: '11',
        desember: '12', des: '12', dec: '12'
      };
      const textMonthMatch = s.toLowerCase().match(/(\d{1,2})\s+([a-z]+)\s+(\d{4})/);
      if (textMonthMatch && idMonths[textMonthMatch[2]]) {
        const d = textMonthMatch[1].padStart(2, '0');
        const m = idMonths[textMonthMatch[2]];
        const y = textMonthMatch[3];
        return `${y}-${m}-${d}`;
      }

      // 5. Fallback Date parser standar
      const d = new Date(s);
      if (!isNaN(d.getTime())) return getWibParts(d).isoDate;
      return s;
    }

    function parseSafeWibNoonDate(isoDate) {
      const norm = normalizeISODate(isoDate);
      const m = norm.match(/^(\d{4})-(\d{2})-(\d{2})$/);
      if (!m) return null;
      const d = new Date(`${m[1]}-${m[2]}-${m[3]}T12:00:00+07:00`);
      return isNaN(d.getTime()) ? null : d;
    }

    function formatIndonesianDateWithDay(isoDate) {
      const norm = normalizeISODate(isoDate);
      if (!norm) return '-';
      const d = parseSafeWibNoonDate(norm);
      if (!d) return norm;
      const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
      const months = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
      return `${days[d.getDay()]}, ${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
    }

    function timeToSeconds(hms) {
      if (!hms) return 0;
      const [h = 0, m = 0, s = 0] = String(hms).split(':').map(n => parseInt(n, 10) || 0);
      return h * 3600 + m * 60 + s;
    }

    function getStaffWorkShift(staffId) {
      const ws = appState.workSchedule || { defaultStart: '06:30:00', defaultEnd: '15:00:00', toleranceMinutes: 15, staffShifts: {} };
      const custom = (ws.staffShifts || {})[staffId] || {};
      return {
        start: custom.start || ws.defaultStart || '06:30:00',
        end: custom.end || ws.defaultEnd || '15:00:00',
        toleranceMinutes: Number(ws.toleranceMinutes ?? 15)
      };
    }

    function calculateLateMinutes(checkInHMS, staffId) {
      if (!checkInHMS) return 0;
      const shift = getStaffWorkShift(staffId);
      const startSec = timeToSeconds(shift.start) + shift.toleranceMinutes * 60;
      const actualSec = timeToSeconds(checkInHMS);
      if (actualSec <= startSec) return 0;
      return Math.ceil((actualSec - timeToSeconds(shift.start)) / 60);
    }

    function isLateArrival(checkInHMS, staffId) {
      return calculateLateMinutes(checkInHMS, staffId) > 0;
    }

async function syncTrustedServerTime(manualNotify = false) {
  try {
    if (cloudConfig.webAppUrl) {
      const t0 = Date.now();
      const tokenParam = cloudConfig.apiToken ? `&token=${encodeURIComponent(cloudConfig.apiToken)}` : '';
      const res = await fetch(`${cloudConfig.webAppUrl}?action=ping${tokenParam}&_=${t0}`);
      const json = await res.json();
      const rawServerTime = json && (json.serverTimeMs != null ? json.serverTimeMs : json.serverTime);
      if (json && json.ok !== false && rawServerTime != null) {
        const t1 = Date.now();
        const serverMs = typeof rawServerTime === 'number' ? rawServerTime : new Date(rawServerTime).getTime();
        if (!Number.isNaN(serverMs)) {
          const clientMidMs = Math.round((t0 + t1) / 2);
          serverTimeOffsetMs = serverMs - clientMidMs;
          isServerTimeVerified = true;
          isClockTampered = Math.abs(serverTimeOffsetMs) > 180000;
        }
      }
      if (json && json.schoolLocation) applyServerSchoolLocation(json.schoolLocation);
    }
  } catch (e) {
    isClockTampered = false;
  }

  const banner = document.getElementById('mob-clock-tamper-banner');
  if (banner) banner.classList.toggle('hidden', !isClockTampered);
  if (manualNotify) {
    showToast(isClockTampered
      ? '⚠️ Selisih jam perangkat > 3 menit dari server WIB!'
      : '🔒 Waktu perangkat sinkron dengan jam resmi WIB.');
  }
  return !isClockTampered;
}

