// =============================================================================
// js/02-zones-cloud-sync.js — Data Zona SMAN 3, LocalStorage, Cloud Sync, Coordinator Scoping & Sesi Auth
// =============================================================================
    // =========================================================================
    // DATA DENAH RESMI SMAN 3 KOTA SUKABUMI (108+ ZONA) & STATE AWAL
    // =========================================================================
    const RAW_EXCEL_ZONES = [
      { label: 'GREEN HOUSE', r1: 1, c1: 37, r2: 4, c2: 43 },
      { label: 'BANK SAMPAH', r1: 1, c1: 48, r2: 3, c2: 53 },
      { label: 'TPS', r1: 1, c1: 54, r2: 3, c2: 58 },
      { label: 'KOMPOSER', r1: 1, c1: 59, r2: 3, c2: 64 },
      { label: 'GOR', r1: 5, c1: 35, r2: 12, c2: 44 },
      { label: 'WC 12 UNIT', r1: 5, c1: 45, r2: 8, c2: 52 },
      { label: 'WC 8 UNIT', r1: 5, c1: 53, r2: 8, c2: 59 },
      { label: 'R.OSIS & MPK', r1: 9, c1: 45, r2: 12, c2: 51 },
      { label: 'R. IKA SMANTI', r1: 9, c1: 52, r2: 12, c2: 58 },
      { label: 'L 1', r1: 13, c1: 45, r2: 14, c2: 51 },
      { label: 'L 2', r1: 13, c1: 52, r2: 14, c2: 58 },
      { label: 'TAMAN LITERASI', r1: 6, c1: 60, r2: 14, c2: 68 },
      { label: '11-A', r1: 15, c1: 58, r2: 17, c2: 62 },
      { label: '11-B', r1: 15, c1: 63, r2: 17, c2: 67 },
      { label: '11-C', r1: 18, c1: 58, r2: 20, c2: 62 },
      { label: '11-D', r1: 18, c1: 63, r2: 20, c2: 67 },
      { label: '11-E', r1: 21, c1: 58, r2: 23, c2: 62 },
      { label: '11-F', r1: 21, c1: 63, r2: 23, c2: 67 },
      { label: '11-G', r1: 24, c1: 58, r2: 26, c2: 62 },
      { label: '11-H', r1: 24, c1: 63, r2: 26, c2: 67 },
      { label: '11-I', r1: 27, c1: 58, r2: 29, c2: 62 },
      { label: '11-J', r1: 27, c1: 63, r2: 29, c2: 67 },
      { label: '11-K', r1: 30, c1: 58, r2: 32, c2: 62 },
      { label: '11-L', r1: 30, c1: 63, r2: 32, c2: 67 },
      { label: 'L 1', r1: 33, c1: 58, r2: 34, c2: 60 },
      { label: 'L 2', r1: 33, c1: 61, r2: 34, c2: 63 },
      { label: 'L 3', r1: 33, c1: 64, r2: 34, c2: 67 },
      { label: '12-A', r1: 36, c1: 58, r2: 38, c2: 62 },
      { label: '12-B', r1: 36, c1: 63, r2: 38, c2: 67 },
      { label: '12-C', r1: 39, c1: 58, r2: 41, c2: 62 },
      { label: '12-D', r1: 39, c1: 63, r2: 41, c2: 67 },
      { label: '12-E', r1: 42, c1: 58, r2: 44, c2: 62 },
      { label: '12-F', r1: 42, c1: 63, r2: 44, c2: 67 },
      { label: '12-G', r1: 45, c1: 58, r2: 47, c2: 62 },
      { label: '12-H', r1: 45, c1: 63, r2: 47, c2: 67 },
      { label: '12 I', r1: 48, c1: 58, r2: 50, c2: 62 },
      { label: '12 J', r1: 48, c1: 63, r2: 50, c2: 67 },
      { label: 'LAB.KIMIA', r1: 7, c1: 24, r2: 10, c2: 31 },
      { label: 'WC', r1: 11, c1: 24, r2: 12, c2: 27 },
      { label: 'LAB. BIOLOGI', r1: 13, c1: 24, r2: 16, c2: 31 },
      { label: 'LAB. FISIKA', r1: 17, c1: 24, r2: 20, c2: 31 },
      { label: 'R. AGAMA', r1: 11, c1: 16, r2: 14, c2: 22 },
      { label: 'WC 5 UNIT', r1: 15, c1: 16, r2: 17, c2: 22 },
      { label: '10-B', r1: 18, c1: 16, r2: 20, c2: 22 },
      { label: '10-C', r1: 21, c1: 16, r2: 23, c2: 22 },
      { label: '10-D', r1: 24, c1: 16, r2: 26, c2: 22 },
      { label: '10-E', r1: 27, c1: 16, r2: 29, c2: 22 },
      { label: '10-F', r1: 30, c1: 16, r2: 32, c2: 22 },
      { label: '10-G', r1: 33, c1: 16, r2: 34, c2: 22 },
      { label: '10 I', r1: 6, c1: 7, r2: 8, c2: 13 },
      { label: '10 J', r1: 9, c1: 7, r2: 11, c2: 13 },
      { label: '10 K', r1: 12, c1: 7, r2: 14, c2: 13 },
      { label: '10 L', r1: 15, c1: 7, r2: 17, c2: 13 },
      { label: 'MESJID IBNU SINA', r1: 18, c1: 5, r2: 24, c2: 13 },
      { label: 'PARKIR MOTOR SISWA', r1: 25, c1: 2, r2: 33, c2: 13 },
      { label: 'LAPANG BASKET', r1: 15, c1: 34, r2: 24, c2: 44 },
      { label: 'LAPANG FUTSAL', r1: 15, c1: 45, r2: 24, c2: 56 },
      { label: 'WC 2 UNIT', r1: 27, c1: 34, r2: 29, c2: 38 },
      { label: 'UKS', r1: 27, c1: 39, r2: 29, c2: 44 },
      { label: 'LAB.KOM 4', r1: 27, c1: 45, r2: 29, c2: 51 },
      { label: '10-A', r1: 27, c1: 52, r2: 29, c2: 57 },
      { label: '10 H', r1: 30, c1: 34, r2: 32, c2: 39 },
      { label: 'RUANG INOVASI', r1: 30, c1: 40, r2: 32, c2: 46 },
      { label: 'TEATER TERBUKA', r1: 30, c1: 47, r2: 34, c2: 56 },
      { label: 'WC 2', r1: 36, c1: 30, r2: 37, c2: 34 },
      { label: 'WC 2', r1: 38, c1: 36, r2: 40, c2: 40 },
      { label: 'WC 2 UNIT', r1: 35, c1: 50, r2: 37, c2: 55 },
      { label: 'BK', r1: 38, c1: 42, r2: 40, c2: 48 },
      { label: 'R KESISWAAN', r1: 38, c1: 49, r2: 40, c2: 56 },
      { label: 'R. GURU PEREMPUAN', r1: 41, c1: 42, r2: 44, c2: 56 },
      { label: 'R. GURU LAKI LAKI', r1: 45, c1: 42, r2: 48, c2: 56 },
      { label: 'LAPANGAN UPACARA', r1: 35, c1: 24, r2: 47, c2: 35 },
      { label: 'LAPANG PARKIR MOBIL', r1: 48, c1: 25, r2: 52, c2: 36 },
      { label: 'WC 2 UNIT', r1: 35, c1: 20, r2: 37, c2: 23 },
      { label: 'LAB. KOMP 1', r1: 35, c1: 13, r2: 37, c2: 19 },
      { label: 'LAB. KOMP 2', r1: 38, c1: 13, r2: 40, c2: 19 },
      { label: 'LAB. KOMP 3', r1: 41, c1: 13, r2: 43, c2: 19 },
      { label: 'WC', r1: 35, c1: 12, r2: 37, c2: 12 },
      { label: 'L2', r1: 38, c1: 9, r2: 40, c2: 12 },
      { label: 'Aula', r1: 35, c1: 2, r2: 43, c2: 8 },
      { label: 'LOBI', r1: 44, c1: 13, r2: 46, c2: 22 },
      { label: 'R. TU', r1: 47, c1: 13, r2: 50, c2: 22 },
      { label: 'WC', r1: 51, c1: 14, r2: 52, c2: 17 },
      { label: 'EKS KANTIN', r1: 45, c1: 2, r2: 48, c2: 8 },
      { label: 'KOPERASI', r1: 49, c1: 2, r2: 52, c2: 8 },
      { label: 'KANTIN', r1: 53, c1: 2, r2: 57, c2: 11 },
      { label: 'PARKIR MOTOR GURU', r1: 58, c1: 2, r2: 63, c2: 12 },
      { label: 'GERBANG BARAT', r1: 60, c1: 13, r2: 63, c2: 16 },
      { label: 'GUDANG', r1: 54, c1: 14, r2: 57, c2: 18 },
      { label: 'R. KESENIAN', r1: 54, c1: 19, r2: 57, c2: 22 },
      { label: 'R PADUS', r1: 58, c1: 18, r2: 61, c2: 22 },
      { label: 'WC', r1: 54, c1: 25, r2: 56, c2: 27 },
      { label: 'R. PERTEMUAN', r1: 57, c1: 25, r2: 60, c2: 31 },
      { label: 'R. KASEK', r1: 54, c1: 32, r2: 57, c2: 38 },
      { label: 'R. WAKSEK', r1: 58, c1: 32, r2: 61, c2: 38 },
      { label: 'WC 5', r1: 54, c1: 39, r2: 56, c2: 42 },
      { label: 'PERPUSTAKAAN', r1: 50, c1: 43, r2: 56, c2: 51 },
      { label: 'TAMAN', r1: 51, c1: 52, r2: 61, c2: 65 },
      { label: 'POS SATPAM', r1: 62, c1: 38, r2: 64, c2: 42 },
      { label: 'GERBANG UTAMA', r1: 62, c1: 43, r2: 64, c2: 50 }
    ];

    function buildInitialZonesFromRaw() {
      return RAW_EXCEL_ZONES.map((raw, idx) => ({
        id: `z_${idx + 1}`,
        name: raw.label,
        r1: raw.r1, c1: raw.c1, r2: raw.r2, c2: raw.c2,
        staffId: resolveOfficialStaffForZone(raw),
        frequency: 'Harian',
        notes: '',
        completedToday: false,
        lastCleaned: '',
        lastNote: ''
      }));
    }

    function loadState() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          appState = { ...appState, ...parsed };
        }
      } catch (e) {}
      if (!Array.isArray(appState.zones) || appState.zones.length === 0) {
        appState.zones = buildInitialZonesFromRaw();
        appState.savedMapSnapshot = JSON.parse(JSON.stringify(appState.zones));
      }
      if (!Array.isArray(appState.staff) || appState.staff.length === 0) {
        appState.staff = JSON.parse(JSON.stringify(DEFAULT_STAFF));
      }
      if (!Array.isArray(appState.assets) || appState.assets.length === 0) {
        appState.assets = JSON.parse(JSON.stringify(DEFAULT_ASSETS));
      }
      if (!Array.isArray(appState.fixedAssets) || appState.fixedAssets.length === 0) {
        appState.fixedAssets = JSON.parse(JSON.stringify(DEFAULT_FIXED_ASSETS));
      }
      if (!Array.isArray(appState.supplyRequests)) appState.supplyRequests = [];
      if (appState.schoolLocation) applyServerSchoolLocation(appState.schoolLocation);
      ensureToiletDataInitialized();
    }

    function mergeArrayByIdClient(localArr, serverArr) {
      const map = new Map();
      (Array.isArray(serverArr) ? serverArr : []).forEach(item => {
        if (item && item.id != null) map.set(String(item.id), item);
      });
      (Array.isArray(localArr) ? localArr : []).forEach(item => {
        if (!item || item.id == null) return;
        const id = String(item.id);
        const srv = map.get(id);
        if (!srv) {
          map.set(id, item);
          return;
        }
        const localTs = Number(item._updatedAt || item.deletedAt || 0);
        const srvTs = Number(srv._updatedAt || srv.deletedAt || 0);

        if (item._deleted && localTs >= srvTs) {
          map.set(id, { id: item.id, _deleted: true, deletedAt: item.deletedAt || localTs, _updatedAt: localTs });
          locallyDeletedLogIds.add(id);
          return;
        }
        if (srv._deleted && srvTs >= localTs) {
          map.set(id, srv);
          locallyDeletedLogIds.add(id);
          return;
        }

        const merged = localTs > srvTs ? { ...srv, ...item } : { ...item, ...srv };
        ['beforePhoto', 'afterPhoto', 'photo', 'resolvedPhoto'].forEach(field => {
          if (
            srv[field] &&
            String(srv[field]).startsWith('http') &&
            (!item[field] || String(item[field]).startsWith('data:'))
          ) {
            merged[field] = srv[field];
          }
        });
        map.set(id, merged);
      });
      return Array.from(map.values());
    }

function buildCompactCacheForLocalStorage() {
      const copy = JSON.parse(JSON.stringify(appState));
      const nowMs = getTrustedNowDate().getTime();
      const cutoffDate = getWibParts(new Date(nowMs - 60 * 86400000)).isoDate;
      const photoCutoffDate = getWibParts(new Date(nowMs - 7 * 86400000)).isoDate;

      MERGE_COLLECTIONS.forEach(col => {
        if (!Array.isArray(copy[col])) return;
        copy[col] = copy[col]
          .filter(item => {
            const d = normalizeISODate(item.date || item.createdAt || '');
            return !d || d >= cutoffDate;
          })
          .map(item => {
            const d = normalizeISODate(item.date || item.createdAt || '');
            if (d && d < photoCutoffDate) {
              const slim = { ...item };
              if (String(slim.beforePhoto || '').startsWith('data:')) slim.beforePhoto = '';
              if (String(slim.afterPhoto || '').startsWith('data:')) slim.afterPhoto = '';
              if (String(slim.photo || '').startsWith('data:')) slim.photo = '';
              if (String(slim.resolvedPhoto || '').startsWith('data:')) slim.resolvedPhoto = '';
              return slim;
            }
            return item;
          });
      });
      return copy;
    }

    function persistAppStateSafely(showWarningOnTrim = false) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(appState));
        return true;
      } catch (e) {
        try {
          const compact = buildCompactCacheForLocalStorage();
          localStorage.setItem(STORAGE_KEY, JSON.stringify(compact));
          if (showWarningOnTrim) {
            showToast('🧹 Cache HP diringkas otomatis (arsip penuh tetap aman di Google Sheets).', 'warning');
          }
          return true;
        } catch (e2) {
          if (showWarningOnTrim) {
            showToast('⚠️ Penyimpanan browser penuh! Segera tekan Sync Cloud sekarang.', 'warning');
          }
          return false;
        }
      }
    }

    function saveState(options = {}) {
      if (isPublicMode()) return;
      const markDirty = options.markDirty !== false;
      const allowSync = options.sync !== false;
      appState.schemaVersion = SCHEMA_VERSION;

      if (markDirty) {
        lastLocalMutationAt = Date.now();
        hasPendingLocalChanges = true;
      }

      persistAppStateSafely(true);

      updateNavBadges();
      renderWakaNotifications();
      if (typeof syncDenah3DFrames === 'function') syncDenah3DFrames();

      if (allowSync && markDirty && cloudConfig.autoSync && cloudConfig.webAppUrl) {
        clearTimeout(cloudSyncDebounceTimer);
        cloudSyncDebounceTimer = setTimeout(() => pushStateToGoogleSheets(false), 1000);
      }
    }
    function loadCloudConfig() {
      try {
        const raw = localStorage.getItem(CLOUD_CONFIG_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          cloudConfig = { ...cloudConfig, ...parsed };
          if (DEFAULT_WEBAPP_URL && !parsed.isCustomUrl) {
            cloudConfig.webAppUrl = DEFAULT_WEBAPP_URL;
          }
          if (!cloudConfig.apiToken && DEFAULT_API_TOKEN) {
            cloudConfig.apiToken = DEFAULT_API_TOKEN;
          }
        }
      } catch (e) {}
      const params = new URLSearchParams(window.location.search);
      const urlParam = params.get('api');
      if (urlParam) {
        cloudConfig.webAppUrl = urlParam;
        cloudConfig.isCustomUrl = true;
      }
      const tokenParam = params.get('token');
      if (tokenParam) {
        cloudConfig.apiToken = tokenParam;
      }
    }

function applyUploadedDriveUrls(updatedUrls) {
      if (!updatedUrls || typeof updatedUrls !== 'object') return;
      let replacedAny = false;

      if (updatedUrls.cleaningLogs && Array.isArray(appState.cleaningLogs)) {
        appState.cleaningLogs.forEach(log => {
          const u = updatedUrls.cleaningLogs[log.id];
          if (u && typeof u === 'object') {
            if (u.beforePhoto && String(log.beforePhoto || '').startsWith('data:')) {
              log.beforePhoto = u.beforePhoto;
              replacedAny = true;
            }
            if (u.afterPhoto && String(log.afterPhoto || '').startsWith('data:')) {
              log.afterPhoto = u.afterPhoto;
              replacedAny = true;
            }
          }
        });
      }

      if (updatedUrls.issues && Array.isArray(appState.issues)) {
        appState.issues.forEach(iss => {
          const u = updatedUrls.issues[iss.id];
          if (typeof u === 'string' && String(iss.photo || '').startsWith('data:')) {
            iss.photo = u;
            replacedAny = true;
          } else if (u && typeof u === 'object') {
            if (u.photo && String(iss.photo || '').startsWith('data:')) {
              iss.photo = u.photo;
              replacedAny = true;
            }
            if (u.resolvedPhoto && String(iss.resolvedPhoto || '').startsWith('data:')) {
              iss.resolvedPhoto = u.resolvedPhoto;
              replacedAny = true;
            }
          }
        });
      }

      if (updatedUrls.issueResolvedPhotos && Array.isArray(appState.issues)) {
        appState.issues.forEach(iss => {
          if (updatedUrls.issueResolvedPhotos[iss.id] && String(iss.resolvedPhoto || '').startsWith('data:')) {
            iss.resolvedPhoto = updatedUrls.issueResolvedPhotos[iss.id];
            replacedAny = true;
          }
        });
      }

      if (updatedUrls.extraTasks && typeof updatedUrls.extraTasks === 'object' && Array.isArray(appState.extraTasks)) {
        appState.extraTasks.forEach(et => {
          const u = updatedUrls.extraTasks[et.id];
          if (u && String(et.photo || '').startsWith('data:')) {
            et.photo = u;
            replacedAny = true;
          }
        });
      }

      if (updatedUrls.avatars && typeof updatedUrls.avatars === 'object') {
        if (updatedUrls.avatars.waka && appState.wakaProfile && String(appState.wakaProfile.avatar || '').startsWith('data:')) {
          appState.wakaProfile.avatar = updatedUrls.avatars.waka;
          replacedAny = true;
        }
        (appState.staff || []).forEach(st => {
          if (updatedUrls.avatars[st.id] && String(st.avatar || '').startsWith('data:')) {
            st.avatar = updatedUrls.avatars[st.id];
            replacedAny = true;
          }
        });
      }

      if (updatedUrls.docSettings && typeof updatedUrls.docSettings === 'object' && appState.docSettings) {
        Object.keys(updatedUrls.docSettings).forEach(field => {
          const url = updatedUrls.docSettings[field];
          if (url && String(appState.docSettings[field] || '').startsWith('data:')) {
            appState.docSettings[field] = url;
            replacedAny = true;
          }
        });
      }

      if (replacedAny) {
        persistAppStateSafely(false);
      }
    }

let globalSavePillTimer = null;
function setGlobalSavePill(state, text) {
      const el = document.getElementById('global-save-pill');
      if (!el) return;
      clearTimeout(globalSavePillTimer);
      el.classList.remove('is-ok', 'is-warn');
      if (state === 'hide') { el.classList.remove('is-visible'); return; }
      if (state === 'saving') {
        el.innerHTML = '<span class="sim-mini-spinner" style="width:12px;height:12px;border-width:2px;"></span><span>' + escapeHtml(text || 'Menyimpan perubahan…') + '</span>';
      } else if (state === 'ok') {
        el.classList.add('is-ok');
        el.textContent = text || '✓ Tersimpan ke server';
        globalSavePillTimer = setTimeout(() => el.classList.remove('is-visible'), 2000);
      } else if (state === 'warn') {
        el.classList.add('is-warn');
        el.textContent = text || '⚠ Tersimpan lokal • menunggu sync';
        globalSavePillTimer = setTimeout(() => el.classList.remove('is-visible'), 3600);
      }
      el.classList.add('is-visible');
    }

async function pushStateToGoogleSheets(notify = false) {
      if (!cloudConfig.webAppUrl || !authState.loggedIn || authState.role === 'PUBLIC' || isAdminPreviewingPublic) return;
      if (isCloudSyncInFlight) {
        needsResyncAfterCurrentPush = true;
        return;
      }
      isCloudSyncInFlight = true;
      needsResyncAfterCurrentPush = false;
      const pushStartedAt = Date.now();
      setGlobalSavePill('saving', 'Menyimpan perubahan…');

      try {
        const res = await fetch(cloudConfig.webAppUrl, {
          method: 'POST',
          body: JSON.stringify({
            action: 'syncState',
            token: cloudConfig.apiToken || '',
            actorRole: authState.role || '',
            actorId: getActiveActorId(),
            state: appState
          })
        });
        const json = await res.json();
        if (json && json.ok) {
          applyUploadedDriveUrls(json.updatedUrls);
          if (json.schoolLocation) applyServerSchoolLocation(json.schoolLocation);
          if (Number(json.mapRevision || 0) > 0) {
            appState.mapRevision = Number(json.mapRevision);
            if (appState.unifiedMap) appState.unifiedMap._updatedAt = appState.mapRevision;
          }
          if (Number(json.mapSchemaVersion || 0) >= 2) {
            appState.mapSchemaVersion = Number(json.mapSchemaVersion);
          }
          // Bersihkan penanda pending hanya untuk log absensi yang sudah ikut terkirim pada push ini
          (appState.attendanceLogs || []).forEach(item => {
            if (item && item._isLocalPending && Number(item._updatedAt || 0) <= pushStartedAt) {
              delete item._isLocalPending;
            }
          });
          if (lastLocalMutationAt <= pushStartedAt && !needsResyncAfterCurrentPush) {
            hasPendingLocalChanges = false;
          }
          cloudConfig.lastSyncedAt = new Date().toISOString();
          localStorage.setItem(CLOUD_CONFIG_KEY, JSON.stringify(cloudConfig));
          persistAppStateSafely(false);
          setGlobalSavePill('ok', '✓ Tersimpan ke server');
          if (notify) showToast('☁️ Data berhasil disimpan ke Google Sheets & Drive!');
        } else if (json && json.error === 'SERVER_BUSY_RETRY') {
          needsResyncAfterCurrentPush = true;
          setGlobalSavePill('warn', '⚠ Tersimpan lokal • menunggu sync');
        } else {
          setGlobalSavePill('warn', '⚠ Tersimpan lokal • menunggu sync');
          if (notify) showToast('⚠️ Respon server tidak OK saat sinkronisasi.', 'warning');
        }
      } catch (e) {
        setGlobalSavePill('warn', '⚠ Tersimpan lokal • menunggu sync');
        if (notify) showToast('⚠️ Gagal sinkronisasi ke Google Sheets. Data tetap tersimpan lokal.', 'warning');
      } finally {
        isCloudSyncInFlight = false;
        if (needsResyncAfterCurrentPush) {
          needsResyncAfterCurrentPush = false;
          setTimeout(() => pushStateToGoogleSheets(false), 1500);
        }
      }
    }

    function reconcileAttendanceLogsFromServer(localLogs, serverLogs) {
      const srvList = Array.isArray(serverLogs) ? serverLogs : [];
      const locList = Array.isArray(localLogs) ? localLogs : [];
      const hasPendingAttendance = locList.some(item => item && item._isLocalPending);

      // Jika tidak ada perubahan lokal maupun absensi pending, ikuti penuh data dari Google Sheets
      // (termasuk jika dikosongkan / di-reset, maka di HP juga ikut kosong/tereset).
      if (!hasPendingLocalChanges && !hasPendingAttendance) {
        return srvList.filter(item => item && item.id != null);
      }

      const mergedMap = new Map();
      srvList.forEach(item => {
        if (item && item.id != null) {
          mergedMap.set(String(item.id), item);
        }
      });

      locList.forEach(item => {
        if (!item || item.id == null) return;
        const id = String(item.id);
        const locTs = Number(item._updatedAt || item.timestamp || 0);

        if (!mergedMap.has(id)) {
          // Pertahankan seluruh log absensi lokal yang masih menunggu terkirim ke server,
          // tanpa terpengaruh perubahan lastLocalMutationAt dari koleksi lain.
          if (item._isLocalPending) {
            mergedMap.set(id, item);
          }
        } else {
          const srv = mergedMap.get(id);
          const srvTs = Number(srv._updatedAt || srv.timestamp || 0);
          if (item._isLocalPending && locTs >= srvTs) {
            mergedMap.set(id, { ...srv, ...item });
          } else {
            mergedMap.set(id, locTs > srvTs ? { ...srv, ...item } : { ...item, ...srv });
          }
        }
      });

      return Array.from(mergedMap.values());
    }

    function getAttendanceDateKey(item) {
      if (!item) return '';
      if (typeof item.date === 'string' && /^\d{4}-\d{2}-\d{2}/.test(item.date)) {
        return item.date.slice(0, 10);
      }
      const rawTs = item.timestamp || item._updatedAt;
      if (!rawTs) return '';
      const dt = new Date(rawTs);
      if (Number.isNaN(dt.getTime())) return '';
      const yyyy = dt.getFullYear();
      const mm = String(dt.getMonth() + 1).padStart(2, '0');
      const dd = String(dt.getDate()).padStart(2, '0');
      return `${yyyy}-${mm}-${dd}`;
    }

    function filterAttendanceByPeriod(logs, period = 'daily', anchorDateStr = '') {
      const list = Array.isArray(logs) ? logs : [];
      const parsed = anchorDateStr ? new Date(`${anchorDateStr}T12:00:00`) : new Date();
      const ref = Number.isNaN(parsed.getTime()) ? new Date() : parsed;

      if (period === 'daily') {
        const targetKey = getAttendanceDateKey({ timestamp: ref.getTime() });
        return list.filter(item => getAttendanceDateKey(item) === targetKey);
      }

      if (period === 'weekly') {
        const dayIdx = (ref.getDay() + 6) % 7; // Senin = 0, Minggu = 6
        const start = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate() - dayIdx, 0, 0, 0, 0);
        const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6, 23, 59, 59, 999);
        return list.filter(item => {
          const key = getAttendanceDateKey(item);
          if (!key) return false;
          const dt = new Date(`${key}T12:00:00`);
          return dt >= start && dt <= end;
        });
      }

      if (period === 'monthly') {
        const prefix = `${ref.getFullYear()}-${String(ref.getMonth() + 1).padStart(2, '0')}`;
        return list.filter(item => getAttendanceDateKey(item).startsWith(prefix));
      }

      if (period === 'yearly') {
        const yearPrefix = `${ref.getFullYear()}-`;
        return list.filter(item => getAttendanceDateKey(item).startsWith(yearPrefix));
      }

      return list;
    }

    function applyPublicMapServerPayload(d, notify = false) {
      if (!d || typeof d !== 'object') return false;
      const prevRev = Number(appState.mapRevision || 0);
      const serverRev = Number(d.mapRevision || (d.unifiedMap && d.unifiedMap._updatedAt) || 0);
      const revChanged = (serverRev !== prevRev) || !appState.unifiedMap || !(appState.unifiedMap.objects || []).length;

      if (Array.isArray(d.sarpras) && d.sarpras.length > 0) {
        appState.sarpras = d.sarpras.map(sp => ({ id: sp.id, name: sp.name }));
      }
      if (Array.isArray(d.staff) && d.staff.length > 0) {
        appState.staff = d.staff.map(st => ({
          id: st.id,
          name: st.name,
          color: st.color || '#64748b',
          coordinatorId: st.coordinatorId || '',
          roleNote: st.roleNote || '',
          avatar: st.avatar || ''
        }));
      }
      if (Array.isArray(d.zones) && d.zones.length > 0) {
        appState.zones = d.zones;
      }
      if (Array.isArray(d.savedMapSnapshot) && d.savedMapSnapshot.length > 0) {
        appState.savedMapSnapshot = d.savedMapSnapshot;
      }
      if (d.layout3D && typeof d.layout3D === 'object') {
        appState.layout3D = d.layout3D;
      }
      if (d.badalAssignments && typeof d.badalAssignments === 'object') {
        appState.badalAssignments = d.badalAssignments;
      }
      if (d.unifiedMap && typeof d.unifiedMap === 'object') {
        const objs = Array.isArray(d.unifiedMap.objects) ? d.unifiedMap.objects : [];
        appState.unifiedMap = {
          objects: objs,
          decor: Array.isArray(d.unifiedMap.decor) ? d.unifiedMap.decor : [],
          grounds: Array.isArray(d.unifiedMap.grounds) ? d.unifiedMap.grounds : [],
          ...(Array.isArray(d.unifiedMap.bloks) && d.unifiedMap.bloks.length > 0 ? { bloks: d.unifiedMap.bloks } : {}),
          migratedV2: Boolean(d.unifiedMap.migratedV2 || objs.length > 0),
          schemaVersion: Number(d.unifiedMap.schemaVersion || d.mapSchemaVersion || 2),
          _updatedAt: Number(d.unifiedMap._updatedAt || serverRev || 0)
        };
      }
      if (serverRev > 0) appState.mapRevision = serverRev;
      appState.mapSchemaVersion = Number(d.mapSchemaVersion || 2);

      // Simpan ke cache publik terisolasi (tidak menimpa STORAGE_KEY admin)
      savePublicMapCache({
        zones: appState.zones,
        unifiedMap: appState.unifiedMap,
        layout3D: appState.layout3D,
        savedMapSnapshot: appState.savedMapSnapshot,
        badalAssignments: appState.badalAssignments,
        sarpras: appState.sarpras,
        staff: appState.staff,
        mapRevision: appState.mapRevision,
        mapSchemaVersion: appState.mapSchemaVersion
      });

      const canonical = buildCanonicalMapPayload(appState);
      if (canonical && canonical.unifiedMap) {
        appState.unifiedMap = canonical.unifiedMap;
        if (window.UnifiedMapAPI?.engine?.initialized) {
          if (typeof window.UnifiedMapAPI.engine.linkZonesToObjects === 'function') {
            window.UnifiedMapAPI.engine.linkZonesToObjects(appState.zones);
          }
          if (revChanged) {
            window.UnifiedMapAPI.engine.setData(appState.unifiedMap, buildUnifiedZonesInfo(false));
          } else {
            window.UnifiedMapAPI.engine.updateZonesInfo(buildUnifiedZonesInfo(false));
          }
        }
      }
      cloudConfig.lastSyncedAt = new Date().toISOString();
      try { localStorage.setItem(CLOUD_CONFIG_KEY, JSON.stringify(cloudConfig)); } catch {}
      populateCoordinatorFilterSelect();
      refreshAllActiveViews();
      if (notify) showToast('⬇️ Data denah publik terbaru berhasil dimuat!');
      return revChanged;
    }

    async function pullFromGoogleSheets(notify = false) {
      if (!cloudConfig.webAppUrl || isCloudSyncInFlight) return;
      const isPub = isRealPublicSession();
      if (isPub) document.body.classList.add('pub-is-syncing');
      document.getElementById('global-sync-bar')?.classList.add('is-active');
      try {
        const tokenParam = (!isPub && cloudConfig.apiToken) ? `&token=${encodeURIComponent(cloudConfig.apiToken)}` : '';
        const cacheBust = `_t=${Date.now()}`;
        const endpoint = isPub
          ? `${cloudConfig.webAppUrl}?action=pullPublicMap&${cacheBust}`
          : `${cloudConfig.webAppUrl}?action=pullAll${tokenParam}&includeTombstones=1&${cacheBust}`;
        const res = await fetch(endpoint, { cache: 'no-store' });
        const json = await res.json();
        if (json && json.ok && json.data) {
          const d = json.data;

          // Mode PUBLIC hanya menerima subset aman dari `action=pullPublicMap`
          if (isPub) {
            applyPublicMapServerPayload(d, notify);
            return;
          }

          // Koleksi selain attendanceLogs tetap memakai mergeArrayByIdClient seperti semula
          MERGE_COLLECTIONS.forEach(k => {
            if (k === 'attendanceLogs') return;
            if (Array.isArray(d[k])) {
              appState[k] = mergeArrayByIdClient(appState[k], d[k]);
            }
          });

          // Khusus attendanceLogs: jika server mengirim array (termasuk array kosong saat reset),
          // rekonsiliasi agar reset di Google Sheets langsung terpantul di HP.
          if (Array.isArray(d.attendanceLogs)) {
            appState.attendanceLogs = reconcileAttendanceLogsFromServer(
              appState.attendanceLogs,
              d.attendanceLogs
            );
          }

          if (!hasPendingLocalChanges) {
            if (Array.isArray(d.sarpras) && d.sarpras.length > 0) {
              appState.sarpras = d.sarpras;
            }
            if (Array.isArray(d.staff) && d.staff.length > 0) {
              const localStatusMap = {};
              (appState.staff || []).forEach(s => {
                if (s.employmentStatus) localStatusMap[String(s.id)] = s.employmentStatus;
              });
              appState.staff = d.staff.map(s => ({
                ...s,
                employmentStatus: s.employmentStatus || localStatusMap[String(s.id)] || 'NON_ASN'
              }));
            }
            if (Array.isArray(d.zones) && d.zones.length > 0) {
              appState.zones = d.zones;
              if (window.UnifiedMapAPI?.engine?.initialized && typeof window.UnifiedMapAPI.engine.linkZonesToObjects === 'function') {
                window.UnifiedMapAPI.engine.linkZonesToObjects(appState.zones);
              }
            }
            if (Array.isArray(d.loans)) appState.loans = d.loans;
            if (Array.isArray(d.assets) && d.assets.length > 0) appState.assets = d.assets;
            if (Array.isArray(d.fixedAssets) && d.fixedAssets.length > 0) appState.fixedAssets = d.fixedAssets;
            if (d.wakaProfile) appState.wakaProfile = d.wakaProfile;
            if (Array.isArray(d.customUsers)) appState.customUsers = d.customUsers;
            if (Array.isArray(d.savedMapSnapshot) && d.savedMapSnapshot.length > 0) appState.savedMapSnapshot = d.savedMapSnapshot;
            if (d.workSchedule) appState.workSchedule = d.workSchedule;
            if (Array.isArray(d.toiletUnits) && d.toiletUnits.length > 0) {
              appState.toiletUnits = d.toiletUnits;
            } else if (d.workSchedule && Array.isArray(d.workSchedule.toiletUnits) && d.workSchedule.toiletUnits.length > 0) {
              appState.toiletUnits = d.workSchedule.toiletUnits;
            }
            if (d.toiletSchedules && Object.keys(d.toiletSchedules).length > 0) {
              appState.toiletSchedules = d.toiletSchedules;
            } else if (d.workSchedule && d.workSchedule.toiletSchedules && Object.keys(d.workSchedule.toiletSchedules).length > 0) {
              appState.toiletSchedules = d.workSchedule.toiletSchedules;
            }
            ensureToiletDataInitialized();
            if (d.badal) appState.badal = d.badal;
            if (d.badalAssignments) appState.badalAssignments = d.badalAssignments;
            if (d.schoolLocation) applyServerSchoolLocation(d.schoolLocation);
            if (d.docSettings && typeof d.docSettings === 'object') {
              appState.docSettings = { ...DEFAULT_DOC_SETTINGS, ...d.docSettings };
            }
            if (d.utilityMap && typeof d.utilityMap === 'object') {
              appState.utilityMap = {
                jalur: Array.isArray(d.utilityMap.jalur) ? d.utilityMap.jalur : [],
                titik: Array.isArray(d.utilityMap.titik) ? d.utilityMap.titik : [],
                _updatedAt: Number(d.utilityMap._updatedAt || 0)
              };
            }
            if (d.layout3D && typeof d.layout3D === 'object') {
              appState.layout3D = d.layout3D;
            }
            if (d.petugasMapPermissions && typeof d.petugasMapPermissions === 'object') {
              appState.petugasMapPermissions = getNormalizedPetugasPerms(d.petugasMapPermissions);
              if (typeof renderAdminPermUI === 'function') renderAdminPermUI();
              if (window.UnifiedMapAPI?.engine?.initialized) {
                window.UnifiedMapAPI.engine.setPetugasPermissions(appState.petugasMapPermissions);
              }
            }
            if (Number(d.mapRevision || 0) > 0) appState.mapRevision = Number(d.mapRevision);
            if (Number(d.mapSchemaVersion || 0) >= 2) appState.mapSchemaVersion = Number(d.mapSchemaVersion);
            if (d.unifiedMap && typeof d.unifiedMap === 'object') {
              const objs = Array.isArray(d.unifiedMap.objects) ? d.unifiedMap.objects : [];
              appState.unifiedMap = {
                ...d.unifiedMap,
                migratedV2: Boolean(d.unifiedMap.migratedV2 || objs.length > 0),
                schemaVersion: Number(d.unifiedMap.schemaVersion || appState.mapSchemaVersion || 2)
              };
              appState.mapSchemaVersion = Number(appState.unifiedMap.schemaVersion || 2);
              const canonical = buildCanonicalMapPayload(appState);
              if (canonical && canonical.unifiedMap) appState.unifiedMap = canonical.unifiedMap;
              if (window.UnifiedMapAPI?.engine?.initialized) {
                window.UnifiedMapAPI.engine.setData(appState.unifiedMap, buildUnifiedZonesInfo(uiState.activeTab === 'mobile' || isAdminPreviewingPetugas));
              }
            }
            if (typeof d.showKpiOnPetugasMobile === 'boolean') appState.showKpiOnPetugasMobile = d.showKpiOnPetugasMobile;
            if (d.pins) appState.pins = { ...appState.pins, ...d.pins };
          }

          if (!isPublicMode()) persistAppStateSafely(false);
          cloudConfig.lastSyncedAt = new Date().toISOString();
          localStorage.setItem(CLOUD_CONFIG_KEY, JSON.stringify(cloudConfig));
          populateCoordinatorFilterSelect();
          if (!document.getElementById('login-screen')?.classList.contains('hidden')) {
            selectLoginRole(authState.role || 'WAKA_SARANA');
          }
          refreshAllActiveViews();
          if (notify) showToast('⬇️ Data terbaru berhasil disinkronkan dari Google Sheets!');
        }
      } catch (e) {
        if (notify) showToast('⚠️ Gagal menarik data dari Google Sheets. Cek URL Web App.', 'warning');
      } finally {
        document.body.classList.remove('pub-is-syncing');
        document.getElementById('global-sync-bar')?.classList.remove('is-active');
      }
    }
    function exportFullBackupJSON() {
      const payload = {
        exportedAt: new Date().toISOString(),
        schemaVersion: SCHEMA_VERSION,
        appState: appState
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `backup_sim_sarpras_sman3_${getTodayISO()}.json`;
      a.click();
      showToast('💾 File backup JSON berhasil diunduh!');
    }

    function importFullBackupJSON(event) {
      const file = event.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(reader.result);
          const restored = parsed.appState || parsed;
          if (!restored || !Array.isArray(restored.zones)) {
            showToast('File backup tidak valid.', 'error');
            return;
          }
          appState = { ...appState, ...restored };
          saveState();
          refreshAllActiveViews();
          showToast('✅ Data berhasil dipulihkan dari file backup JSON!');
        } catch (err) {
          showToast('Gagal membaca file JSON.', 'error');
        }
      };
      reader.readAsText(file);
    }

    function exportRecapAttendanceCSV() {
      const rows = [['Tanggal', 'Petugas', 'Status', 'Jam Masuk', 'Jam Pulang', 'Keterangan']];
      (appState.attendanceLogs || []).filter(a => a && !a._deleted && isStaffManagedByCurrentUser(a.staffId)).forEach(a => {
        rows.push([
          normalizeISODate(a.date),
          a.staffName || '',
          a.status || '',
          a.checkIn || '',
          a.checkOut || '',
          (a.note || a.lateLabel || '').replace(/[\r\n]+/g, ' ')
        ]);
      });
      const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
      const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `rekap_presensi_sman3_${getTodayISO()}.csv`;
      a.click();
      showToast('📊 File CSV presensi berhasil diunduh!');
    }

    function updateLoginSelectedAvatar() {
      const box = document.getElementById('login-selected-avatar');
      const val = document.getElementById('login-staff-select')?.value;
      if (!box) return;
      if (authState.role === 'PETUGAS') {
        const st = getStaffById(val);
        box.innerHTML = st ? renderAvatarHTML(st.avatar, st.name, st.color) : '🧹';
      } else if (authState.role === 'CUSTOM_USER') {
        box.textContent = '🏛️';
      } else {
        box.textContent = '📋';
      }
    }

let isLoginSubmitting = false;

async function handleLoginSubmit() {
      if (isLoginSubmitting) return;
      const pinEl = document.getElementById('login-pin-input');
      const btnEl = document.getElementById('btn-login-submit');
      const pin = (pinEl?.value || '').trim();
      const selVal = document.getElementById('login-staff-select')?.value || '';

      if (!pin) {
        showToast('Masukkan PIN atau password terlebih dahulu!', 'error');
        pinEl?.focus();
        return;
      }
      if (!cloudConfig.webAppUrl) {
        showToast('URL Server (Web App) belum diatur.', 'error');
        return;
      }

      const resetBtn = () => {
        isLoginSubmitting = false;
        if (pinEl) pinEl.disabled = false;
        if (btnEl) {
          btnEl.disabled = false;
          btnEl.innerHTML = '<span>Masuk ke Sistem</span>';
        }
      };

      isLoginSubmitting = true;
      if (pinEl) pinEl.disabled = true;
      if (btnEl) {
        btnEl.disabled = true;
        btnEl.innerHTML = '<span class="sim-mini-spinner"></span><span>Memverifikasi PIN…</span>';
      }

      const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timeoutId = ctrl ? setTimeout(() => ctrl.abort(), 15000) : null;

      try {
        const res = await fetch(cloudConfig.webAppUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          signal: ctrl ? ctrl.signal : undefined,
          body: JSON.stringify({
            action: 'login',
            token: cloudConfig.apiToken || '',
            role: authState.role,
            targetId: selVal,
            pin: pin
          })
        });
        const json = await res.json();
        if (!json || !json.ok) {
          showToast('PIN / Password salah!', 'error');
          resetBtn();
          return;
        }
        if (authState.role === 'STAFF') authState.sarprasId = json.userId || selVal;
        if (authState.role === 'PETUGAS') authState.staffId = json.userId || selVal;
        if (authState.role === 'CUSTOM_USER') authState.customUserId = json.userId || selVal;
        if (json.schoolLocation) applyServerSchoolLocation(json.schoolLocation);
      } catch (err) {
        if (err && err.name === 'AbortError') {
          showToast('⏱️ Waktu verifikasi habis (15 detik). Periksa koneksi internet Anda lalu coba lagi.', 'error');
        } else {
          showToast('Gagal terhubung ke server login. Cek koneksi internet Anda.', 'error');
        }
        resetBtn();
        return;
      } finally {
        if (timeoutId) clearTimeout(timeoutId);
      }

      authState.loggedIn = true;
      sessionStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(authState));
      if (btnEl) btnEl.innerHTML = '<span>✓ Berhasil, membuka sistem…</span>';
      requestAnimationFrame(() => {
        setTimeout(() => {
          applyAuthenticatedSession();
          resetBtn();
          if (cloudConfig.webAppUrl) pullFromGoogleSheets(false);
        }, 30);
      });
    }

    // =========================================================================
    // COORDINATOR SCOPING HELPERS (Pembatasan Lingkup Petugas Binaan STAFF)
    // =========================================================================
    function isCoordinatorScoped() {
      return Boolean(authState.loggedIn && authState.role === 'STAFF' && authState.sarprasId);
    }

    function getManagedStaffList() {
      const all = Array.isArray(appState.staff) ? appState.staff : [];
      if (!isCoordinatorScoped()) return all;
      return all.filter(s => s && String(s.coordinatorId) === String(authState.sarprasId));
    }

    function getManagedStaffIdSet() {
      return new Set(getManagedStaffList().map(s => String(s.id)));
    }

    function isStaffManagedByCurrentUser(staffId) {
      if (!isCoordinatorScoped()) return true;
      return getManagedStaffIdSet().has(String(staffId));
    }

    function isZoneManagedByCurrentUser(zone) {
      if (!isCoordinatorScoped()) return true;
      if (!zone) return false;
      const ids = getManagedStaffIdSet();
      const effId = getEffectiveAssignee(zone).staff?.id;
      return (effId != null && ids.has(String(effId))) || (zone.staffId != null && ids.has(String(zone.staffId)));
    }

    function getCoordinatorEmptyStateHtml(context = 'bagian ini') {
      return `<div class="p-6 rounded-2xl bg-amber-50 border border-amber-200 text-center text-xs text-amber-900 space-y-1">
        <div class="text-base">👥</div>
        <div class="font-extrabold">Belum ada petugas binaan yang ditunjuk oleh Waka Sarana untuk koordinator ini</div>
        <div class="text-[11px] text-amber-800/80">Setelah Waka Sarana menetapkan petugas binaan Anda, data pada ${escapeHtml(context)} akan tampil otomatis.</div>
      </div>`;
    }

    function resetSessionFilterCaches() {
      uiState.selectedLegendStaffId = 'ALL';
      ['gallery-staff-filter', 'recap-exec-staff-filter', 'map-coord-filter'].forEach(id => {
        const el = document.getElementById(id);
        if (el) { el.innerHTML = ''; el.disabled = false; }
      });
    }

    function applyAuthenticatedSession() {
      isAdminPreviewingPublic = false;
      document.body.classList.remove('public-spatial-mode', 'is-public-mode', 'admin-pub-preview-active', 'pub-theme-dark', 'pub-theme-ghibli', 'pub-insp-open', 'pub-tv-mode', 'map-pub-fs', 'pub-is-syncing');
      pubActiveFloor = 0;
      pubExploded = false;
      closePublicCmdK();
      togglePublicThemePopover(false);
      if (window.UnifiedMapAPI?.engine?.initialized) {
        window.UnifiedMapAPI.engine.stopKiosk?.();
        window.UnifiedMapAPI.engine.setXray(false);
        window.UnifiedMapAPI.engine.setExploded?.(false);
        window.UnifiedMapAPI.engine.resetAtmosphere?.();
      }
      mountPublicLegendInStage(false);
      setUnifiedSidebarTab('inspector');
      document.getElementById('login-screen').classList.add('hidden');
      document.getElementById('btn-back-to-public')?.classList.add('hidden');
      resetSessionFilterCaches();
      const info = getActiveUserProfileInfo();
      const isWaka = authState.role === 'WAKA_SARANA';
      const isManager = isWaka || authState.role === 'STAFF';
      const isPetugas = authState.role === 'PETUGAS';
      document.body.classList.toggle('is-petugas-role', isPetugas);
      document.body.classList.toggle('admin-mobile-active', !isPetugas && authState.loggedIn);
      document.body.classList.toggle('admin-tab-map', (uiState.activeTab || 'map') === 'map');
      document.getElementById('header-user-avatar').innerHTML = renderAvatarHTML(info.avatar, info.name, '#059669');
      document.getElementById('active-role-badge').textContent = isCoordinatorScoped()
        ? `Koordinator • ${getManagedStaffList().length} Petugas Binaan`
        : info.roleLabel;
      document.getElementById('header-subtitle').textContent = isCoordinatorScoped()
        ? `${info.name} • Tim Binaan: ${getManagedStaffList().length} Petugas`
        : `${info.name} • SMAN 3 Kota Sukabumi`;

      document.getElementById('btn-waka-workschedule')?.classList.toggle('hidden', !isManager);
      document.getElementById('btn-waka-announcement')?.classList.toggle('hidden', !isManager);
      document.getElementById('btn-waka-docsettings')?.classList.toggle('hidden', !isWaka);
      document.getElementById('btn-open-staff-manager')?.classList.toggle('hidden', !isWaka);
      document.getElementById('btn-protected-reset-plotting')?.classList.toggle('hidden', !isWaka);
      document.getElementById('btn-protected-reset-layout')?.classList.toggle('hidden', !isWaka);
      document.getElementById('waka-notif-wrapper')?.classList.toggle('hidden', !isManager);
      document.getElementById('btn-waka-manual-att')?.classList.toggle('hidden', !isManager);
      document.getElementById('btn-pin-settings')?.classList.toggle('hidden', !isWaka);
      document.getElementById('btn-cloud-settings')?.classList.toggle('hidden', !isWaka);
      document.getElementById('coordinator-map-actions')?.classList.toggle('hidden', !isManager);
      if (!isManager) document.getElementById('waka-urgent-banner')?.classList.add('hidden');
      populateCoordinatorFilterSelect();

      if (authState.role === 'PETUGAS') {
        document.getElementById('main-app-header').classList.add('hidden');
        document.getElementById('tab-btn-mobile').classList.remove('hidden');
        refreshPetugasGpsLocation(false);
        switchMainTab('mobile');
      } else {
        document.getElementById('main-app-header').classList.remove('hidden');
        document.getElementById('tab-btn-mobile').classList.remove('hidden');
        switchMainTab('map');
      }
      refreshAllActiveViews();
    }

    function logoutUser() {
      authState.loggedIn = false;
      authState.role = 'PUBLIC';
      authState.staffId = '';
      authState.sarprasId = '';
      authState.customUserId = '';
      authState.lockedPetugasId = '';
      isAdminPreviewingPetugas = false;
      isAdminPreviewingPublic = false;
      document.body.classList.remove('is-petugas-role', 'admin-mobile-active', 'admin-map-is-fs', 'admin-tab-map', 'admin-pub-preview-active', 'pub-theme-ghibli');
      resetSessionFilterCaches();
      sessionStorage.removeItem(AUTH_SESSION_KEY);
      const pinIn = document.getElementById('login-pin-input');
      if (pinIn) pinIn.value = '';
      document.getElementById('waka-urgent-banner')?.classList.add('hidden');
      document.getElementById('global-announcement-banner')?.classList.add('hidden');
      document.getElementById('mob-announcement-box')?.classList.add('hidden');
      toggleWakaNotifDropdown(false);
      enterPublicMapMode();
    }

    function switchMainTab(tab) {
      uiState.activeTab = tab;
      ['map', 'mobile', 'gallery', 'recap', 'assets', 'toilet'].forEach(t => {
        document.getElementById(`view-${t}`)?.classList.toggle('hidden', t !== tab);
        const btn = document.getElementById(`tab-btn-${t}`);
        if (btn) {
          btn.className = t === tab
            ? 'px-3 py-1.5 rounded-lg text-xs font-bold bg-white text-emerald-700 shadow-2xs transition'
            : 'px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900 transition';
        }
      });
      document.body.classList.toggle('admin-tab-map', tab === 'map');
      document.querySelectorAll('#admin-mobile-bottom-nav button[data-amtab]').forEach(b => {
        b.classList.toggle('is-active', b.dataset.amtab === tab);
      });
      if (window.UnifiedMapAPI?.engine?.setHidden) {
        window.UnifiedMapAPI.engine.setHidden(tab !== 'map');
      }
      renderAnnouncementsEverywhere();
      renderAdminMobileBentoHub();
      if (tab === 'map') {
        renderMap();
        setTimeout(() => window.UnifiedMapAPI?.engine?.resize(), 120);
      }
      if (tab === 'mobile') renderMobileView();
      if (tab === 'gallery') renderGalleryView();
      if (tab === 'recap') renderRecapView();
      if (tab === 'assets') renderAssetsView();
      if (tab === 'toilet') renderToiletModuleView();
    }

    function refreshAllActiveViews() {
      if (isPublicMode()) {
        if (uiState.activeTab === 'map') renderMap();
        return;
      }
      updateNavBadges();
      renderAdminMobileBentoHub();
      checkAbsentAttendanceAlert();
      renderWakaNotifications();
      renderAnnouncementsEverywhere();
      if (uiState.activeTab === 'map') renderMap();
      if (uiState.activeTab === 'mobile') renderMobileView();
      if (uiState.activeTab === 'gallery') renderGalleryView();
      if (uiState.activeTab === 'recap') renderRecapView();
      if (uiState.activeTab === 'assets') renderAssetsView();
      if (uiState.activeTab === 'toilet') renderToiletModuleView();
    }

    function updateNavBadges() {
      const galCount = document.getElementById('nav-gallery-count');
      if (galCount) galCount.textContent = (appState.cleaningLogs || []).length;

      const lowStock = (appState.assets || []).filter(a => Number(a.stock) <= Number(a.minStock)).length;
      const pendingSupply = (appState.supplyRequests || []).filter(r => r.status === 'PENDING').length;
      const assetBadge = document.getElementById('nav-low-stock-badge');
      if (assetBadge) {
        assetBadge.textContent = lowStock + pendingSupply;
        assetBadge.classList.toggle('hidden', (lowStock + pendingSupply) === 0);
      }

      const openIssues = (appState.issues || []).filter(isOpenIssueRecord).length;
      const issueBadge = document.getElementById('nav-open-issues-badge');
      if (issueBadge) {
        issueBadge.textContent = openIssues;
        issueBadge.classList.toggle('hidden', openIssues === 0);
      }
      const subtabPill = document.getElementById('subtab-open-issues-pill');
      if (subtabPill) {
        subtabPill.textContent = openIssues;
        subtabPill.classList.toggle('hidden', openIssues === 0);
      }
    }

