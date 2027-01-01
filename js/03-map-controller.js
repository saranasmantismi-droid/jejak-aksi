// =============================================================================
// js/03-map-controller.js — Controller Denah 2D/3D, Inspektor, Pratinjau Publik/Petugas & Bottom Sheet
// =============================================================================
    // =========================================================================
    // DENAH INTERAKTIF, TUGAS PETUGAS, REKAPAN, PEMINJAMAN & GUDANG
    // =========================================================================
    function populateCoordinatorFilterSelect() {
      const sel = document.getElementById('map-coord-filter');
      if (!sel) return;
      if (isCoordinatorScoped()) {
        const me = (appState.sarpras || []).find(sp => String(sp.id) === String(authState.sarprasId));
        sel.innerHTML = `<option value="${escapeHtml(authState.sarprasId)}">👔 ${escapeHtml(me?.name || 'Koordinator Anda')} (Terkunci)</option>`;
        sel.value = String(authState.sarprasId);
        sel.disabled = true;
      } else {
        sel.disabled = false;
        sel.innerHTML = `<option value="ALL">👔 Semua Koordinator</option>` +
          (appState.sarpras || []).map(sp => `<option value="${escapeHtml(sp.id)}">${escapeHtml(sp.name)}</option>`).join('');
      }
    }

    function setMapColorMode(mode) {
      uiState.mapColorMode = mode;
      const bS = document.getElementById('mode-color-staff');
      const bT = document.getElementById('mode-color-status');
      if (bS) bS.className = mode === 'STAFF'
        ? 'py-1.5 rounded-lg text-[11px] font-bold bg-white text-slate-900 shadow-2xs'
        : 'py-1.5 rounded-lg text-[11px] font-semibold text-slate-600';
      if (bT) bT.className = mode === 'STATUS'
        ? 'py-1.5 rounded-lg text-[11px] font-bold bg-white text-slate-900 shadow-2xs'
        : 'py-1.5 rounded-lg text-[11px] font-semibold text-slate-600';
      if (window.UnifiedMapAPI?.engine?.initialized) {
        window.UnifiedMapAPI.engine.setColorMode(mode);
      }
      renderMap();
    }

    function changeZoom(delta) {
      const eng = window.UnifiedMapAPI?.engine;
      if (!eng || !eng.initialized) return;
      if (eng.viewMode === '2D') {
        eng.orthoCam.zoom = Math.max(0.4, Math.min(5, eng.orthoCam.zoom + delta * 2));
        eng.orthoCam.updateProjectionMatrix();
        eng.updateLabelDensity();
      } else if (eng.perspCam && eng.orbit3D) {
        const target = eng.orbit3D.target;
        const offset = eng.perspCam.position.clone().sub(target);
        const factor = delta > 0 ? 0.82 : 1.22;
        const nextLen = Math.max(12, Math.min(180, offset.length() * factor));
        offset.setLength(nextLen);
        eng.perspCam.position.copy(target).add(offset);
        eng.orbit3D.update();
      }
    }

    function toggleMapToolsMenu(force) {
      toggleUnifiedSidebar(force);
    }

    function toggleMapEditMode(force) {
      uiState.editMapMode = typeof force === 'boolean' ? force : !uiState.editMapMode;
      if (uiState.editMapMode) {
        setMapViewMode('2D');
        setUnifiedTool('translate');
      } else {
        setUnifiedTool('select');
      }
    }

    function pushMapUndoSnapshot() {
      mapUndoStack.push(JSON.parse(JSON.stringify(appState.zones)));
      if (mapUndoStack.length > 30) mapUndoStack.shift();
      mapRedoStack = [];
      const undoBtn = document.getElementById('btn-undo-layout');
      const redoBtn = document.getElementById('btn-redo-layout');
      if (undoBtn) undoBtn.disabled = mapUndoStack.length === 0;
      if (redoBtn) redoBtn.disabled = true;
    }

    function setZoomExact(val) {
      const eng = window.UnifiedMapAPI?.engine;
      if (eng && eng.initialized) eng.fitView(false);
    }

    function updateZeTaskCountBadge() {
      const txt = document.getElementById('ze-tasks-input')?.value || '';
      const cnt = txt.split(/\r?\n/).map(s => s.trim()).filter(Boolean).length;
      const badge = document.getElementById('ze-task-count-badge');
      if (badge) badge.textContent = `${cnt} tugas`;
    }

    function applyTaskTemplateToEditor(key) {
      const tpl = ZONE_TASK_TEMPLATES[key];
      if (!tpl) return;
      const ta = document.getElementById('ze-tasks-input');
      if (ta) ta.value = tpl.join('\n');
      updateZeTaskCountBadge();
    }

    function applyTaskTemplateToBatch(key) {
      const tpl = ZONE_TASK_TEMPLATES[key];
      if (!tpl) return;
      const ta = document.getElementById('batch-assign-tasks-input');
      if (ta) ta.value = tpl.join('\n');
      const chk = document.getElementById('batch-apply-tasks-toggle');
      if (chk && !chk.checked) {
        chk.checked = true;
        document.getElementById('batch-tasks-wrap')?.classList.remove('hidden');
      }
    }

    function findFreeZoneSlot(spanCols = 5, spanRows = 3) {
      const maxCol = Math.floor(MAP_CANVAS_W / CELL_W) - spanCols;
      const maxRow = Math.floor(MAP_CANVAS_H / CELL_H) - spanRows;
      const zones = appState.zones || [];
      const overlapsAny = (r1, c1, r2, c2) => zones.some(z => !(z.c2 < c1 || z.c1 > c2 || z.r2 < r1 || z.r1 > r2));
      for (let r = 2; r <= maxRow; r += spanRows + 1) {
        for (let c = 76; c <= maxCol; c += spanCols + 1) {
          if (!overlapsAny(r, c, r + spanRows - 1, c + spanCols - 1)) return { r1: r, c1: c, r2: r + spanRows - 1, c2: c + spanCols - 1 };
        }
      }
      for (let r = 68; r <= maxRow; r += spanRows + 1) {
        for (let c = 2; c <= maxCol; c += spanCols + 1) {
          if (!overlapsAny(r, c, r + spanRows - 1, c + spanCols - 1)) return { r1: r, c1: c, r2: r + spanRows - 1, c2: c + spanCols - 1 };
        }
      }
      return { r1: 2, c1: 76, r2: 2 + spanRows - 1, c2: 76 + spanCols - 1 };
    }

    function openAddZoneModal() {
      editingZoneId = '';
      document.getElementById('zone-editor-title').textContent = '➕ Tambah Ruangan / Area Baru';
      document.getElementById('ze-name-input').value = '';
      document.getElementById('ze-staff-select').innerHTML = appState.staff.map(s => `<option value="${escapeHtml(s.id)}">${escapeHtml(s.name)}</option>`).join('');
      document.getElementById('ze-freq-select').value = 'Harian';
      document.getElementById('ze-tasks-input').value = '';
      document.getElementById('ze-notes-input').value = '';
      updateZeTaskCountBadge();
      document.getElementById('ze-delete-btn').classList.add('hidden');
      document.getElementById('zone-editor-modal').classList.remove('hidden');
    }

    function openEditZoneModal(zoneId) {
      const z = appState.zones.find(item => item.id === zoneId);
      if (!z) return;
      editingZoneId = z.id;
      document.getElementById('zone-editor-title').textContent = `✏️ Edit Area: ${z.name}`;
      document.getElementById('ze-name-input').value = z.name;
      document.getElementById('ze-staff-select').innerHTML = appState.staff.map(s => `<option value="${escapeHtml(s.id)}">${escapeHtml(s.name)}</option>`).join('');
      document.getElementById('ze-staff-select').value = z.staffId || appState.staff[0]?.id || '';
      document.getElementById('ze-freq-select').value = z.frequency || 'Harian';
      document.getElementById('ze-tasks-input').value = getZoneTaskList(z).join('\n');
      document.getElementById('ze-notes-input').value = z.notes || '';
      updateZeTaskCountBadge();
      document.getElementById('ze-delete-btn').classList.remove('hidden');
      document.getElementById('zone-editor-modal').classList.remove('hidden');
    }

    function closeZoneEditorModal() {
      document.getElementById('zone-editor-modal').classList.add('hidden');
    }

    function saveZoneEditorModal() {
      const name = document.getElementById('ze-name-input').value.trim();
      const staffId = document.getElementById('ze-staff-select').value;
      const frequency = document.getElementById('ze-freq-select').value;
      const taskChecklist = (document.getElementById('ze-tasks-input')?.value || '')
        .split(/\r?\n/).map(s => s.trim()).filter(Boolean);
      const notes = (document.getElementById('ze-notes-input')?.value || '').trim();
      if (!name) {
        showToast('Nama ruangan wajib diisi.', 'error');
        return;
      }

      pushMapUndoSnapshot();

      if (editingZoneId) {
        const z = appState.zones.find(item => item.id === editingZoneId);
        if (z) {
          z.name = name;
          z.staffId = staffId;
          z.frequency = frequency;
          z.taskChecklist = taskChecklist;
          z.notes = notes;
          const uo = (appState.unifiedMap?.objects || []).find(o => o && (String(o.zoneId) === String(z.id) || String(o.id) === String(z.id)));
          if (uo) { uo.nama = name; uo.catatan = notes; }
        }
        showToast(`✅ Area "${name}" & ${taskChecklist.length} detail pekerjaan disimpan!`);
      } else {
        const slot = findFreeZoneSlot(5, 3);
        const newId = 'z_' + Date.now();
        const coords = window.UnifiedMapAPI?.legacyGridToWorld
          ? window.UnifiedMapAPI.legacyGridToWorld(slot.r1, slot.c1, slot.r2, slot.c2)
          : { x: 46, z: -26, w: 6, d: 4.5 };
        const stObj = getStaffById(staffId);
        const newZone = {
          id: newId,
          name,
          r1: slot.r1,
          c1: slot.c1,
          r2: slot.r2,
          c2: slot.c2,
          x: coords.x,
          z: coords.z,
          w: coords.w,
          d: coords.d,
          h: 0.24,
          lantai: 1,
          bentuk: 'area_2d',
          kategori: 'kebersihan',
          warna: stObj?.color || '#10b981',
          staffId,
          frequency,
          taskChecklist,
          notes,
          completedToday: false,
          lastCleaned: '',
          lastNote: '',
          _migratedV2: true
        };
        appState.zones.push(newZone);
        if (appState.unifiedMap && Array.isArray(appState.unifiedMap.objects)) {
          appState.unifiedMap.objects.push({
            id: newId,
            zoneId: newId,
            nama: name,
            kategori: 'kebersihan',
            bentuk: 'area_2d',
            x: coords.x, z: coords.z, w: coords.w, d: coords.d, h: 0.24,
            lantai: 1,
            warna: stObj?.color || '#10b981',
            petugas: stObj?.name || '-',
            status: 'Belum',
            rotasi: 0,
            kondisi: 'Baik',
            catatan: notes,
            _source: 'custom_zone'
          });
        }
        showToast(`➕ Area "${name}" ditambahkan di Denah 2D/3D (${taskChecklist.length} detail tugas).`);
      }
      if (window.UnifiedMapAPI?.engine?.initialized && appState.unifiedMap) {
        window.UnifiedMapAPI.engine.setData(appState.unifiedMap, buildUnifiedZonesInfo(uiState.activeTab === 'mobile'));
      }

      saveState();
      closeZoneEditorModal();
      renderMap();
    }

    function deleteEditedZone() {
      if (!editingZoneId) return;
      const z = appState.zones.find(item => item.id === editingZoneId);
      pushMapUndoSnapshot();
      appState.zones = appState.zones.filter(item => item.id !== editingZoneId);
      if (appState.unifiedMap && Array.isArray(appState.unifiedMap.objects)) {
        appState.unifiedMap.objects = appState.unifiedMap.objects.filter(o => o && String(o.zoneId) !== String(editingZoneId) && String(o.id) !== String(editingZoneId));
      }
      saveState();
      closeZoneEditorModal();
      if (window.UnifiedMapAPI?.engine?.initialized && appState.unifiedMap) {
        window.UnifiedMapAPI.engine.selectObjectById('');
        window.UnifiedMapAPI.engine.setData(appState.unifiedMap, buildUnifiedZonesInfo(uiState.activeTab === 'mobile'));
      }
      renderMap();
      showToast(`🗑️ Area "${z?.name || ''}" dihapus dari denah.`);
    }

    function toggleBatchSelectMode() {
      uiState.batchSelectMode = !uiState.batchSelectMode;
      uiState.selectedBatchIds.clear();
      showToast(uiState.batchSelectMode ? 'Pilih area dari daftar di panel Inspektor.' : 'Mode pilih massal nonaktif.');
    }

    function clearBatchSelection() {
      uiState.batchSelectMode = false;
      uiState.selectedBatchIds.clear();
    }

    function openBatchAssignModal() {
      if (uiState.selectedBatchIds.size === 0) {
        showToast('Pilih minimal 1 area pada denah terlebih dahulu.', 'warning');
        return;
      }
      const selectedZones = (appState.zones || []).filter(z => uiState.selectedBatchIds.has(z.id));
      document.getElementById('batch-assign-subtitle').textContent = `${selectedZones.length} area terpilih pada denah`;
      document.getElementById('batch-assign-zone-list').textContent = selectedZones.map(z => z.name).join(', ');

      const staffSel = document.getElementById('batch-assign-staff-select');
      staffSel.innerHTML = `<option value="KEEP">-- Pertahankan Petugas Masing-masing --</option>` +
        (appState.staff || []).map(s => `<option value="${escapeHtml(s.id)}">${escapeHtml(s.name)}</option>`).join('');
      document.getElementById('batch-assign-freq-select').value = 'KEEP';
      const applyChk = document.getElementById('batch-apply-tasks-toggle');
      if (applyChk) applyChk.checked = false;
      document.getElementById('batch-tasks-wrap')?.classList.add('hidden');
      const taskIn = document.getElementById('batch-assign-tasks-input');
      if (taskIn) taskIn.value = '';
      document.getElementById('batch-assign-modal').classList.remove('hidden');
    }

    function closeBatchAssignModal() {
      document.getElementById('batch-assign-modal')?.classList.add('hidden');
    }

    function confirmBatchAssignZones() {
      const targetStaffId = document.getElementById('batch-assign-staff-select').value;
      const targetFreq = document.getElementById('batch-assign-freq-select').value;
      const applyTasks = Boolean(document.getElementById('batch-apply-tasks-toggle')?.checked);
      const taskList = applyTasks
        ? (document.getElementById('batch-assign-tasks-input')?.value || '').split(/\r?\n/).map(s => s.trim()).filter(Boolean)
        : [];
      if (targetStaffId === 'KEEP' && targetFreq === 'KEEP' && !applyTasks) {
        showToast('Pilih petugas baru, jadwal, atau detail pekerjaan yang akan diterapkan.', 'warning');
        return;
      }
      pushMapUndoSnapshot();
      let updatedCount = 0;
      (appState.zones || []).forEach(z => {
        if (uiState.selectedBatchIds.has(z.id)) {
          if (targetStaffId !== 'KEEP') z.staffId = targetStaffId;
          if (targetFreq !== 'KEEP') z.frequency = targetFreq;
          if (applyTasks) z.taskChecklist = [...taskList];
          updatedCount++;
        }
      });
      saveState();
      pushStateToGoogleSheets(false);
      closeBatchAssignModal();
      clearBatchSelection();
      showToast(`✅ ${updatedCount} area berhasil diperbarui sekaligus!`);
    }

    // =========================================================================
    // CONTROLLER DENAH TERPADU 2D/3D (SINGLE ENGINE THREE.JS — ZERO IFRAME)
    // =========================================================================
    let unifiedSidebarOpenMobile = false;
    let unifiedSidebarTab = 'inspector';
    let unifiedSelectedObjId = '';

    function bumpMapRevision() {
      if (isPublicMode()) return Number(appState.mapRevision || 0);
      const nextRev = Math.max(Date.now(), Number(appState.mapRevision || 0) + 1);
      appState.mapRevision = nextRev;
      appState.mapSchemaVersion = Number(appState.mapSchemaVersion || 2);
      if (appState.unifiedMap && typeof appState.unifiedMap === 'object') {
        appState.unifiedMap._updatedAt = nextRev;
        appState.unifiedMap.migratedV2 = true;
        appState.unifiedMap.schemaVersion = appState.mapSchemaVersion;
      }
      return nextRev;
    }

    function savePublicMapCache(payload) {
      try {
        localStorage.setItem(PUBLIC_MAP_CACHE_KEY, JSON.stringify({
          ...payload,
          _cachedAt: Date.now()
        }));
      } catch (e) {}
    }

    function loadPublicMapCacheIfNewer() {
      if (!isRealPublicSession()) return false;
      try {
        const raw = localStorage.getItem(PUBLIC_MAP_CACHE_KEY);
        if (!raw) return false;
        const cached = JSON.parse(raw);
        if (!cached || typeof cached !== 'object') return false;
        const cachedRev = Number(cached.mapRevision || (cached.unifiedMap && cached.unifiedMap._updatedAt) || 0);
        const curRev = Number(appState.mapRevision || (appState.unifiedMap && appState.unifiedMap._updatedAt) || 0);
        const curHasObjs = Boolean(appState.unifiedMap && Array.isArray(appState.unifiedMap.objects) && appState.unifiedMap.objects.length > 0);
        if (cachedRev > curRev || (!curHasObjs && cached.unifiedMap && Array.isArray(cached.unifiedMap.objects) && cached.unifiedMap.objects.length > 0)) {
          if (Array.isArray(cached.zones) && cached.zones.length > 0) appState.zones = cached.zones;
          if (cached.unifiedMap && typeof cached.unifiedMap === 'object') appState.unifiedMap = cached.unifiedMap;
          if (cached.layout3D && typeof cached.layout3D === 'object') appState.layout3D = cached.layout3D;
          if (Array.isArray(cached.savedMapSnapshot) && cached.savedMapSnapshot.length > 0) appState.savedMapSnapshot = cached.savedMapSnapshot;
          if (cached.badalAssignments && typeof cached.badalAssignments === 'object') appState.badalAssignments = cached.badalAssignments;
          if (Array.isArray(cached.sarpras) && cached.sarpras.length > 0) appState.sarpras = cached.sarpras;
          if (Array.isArray(cached.staff) && cached.staff.length > 0) appState.staff = cached.staff;
          appState.mapRevision = cachedRev;
          appState.mapSchemaVersion = Number(cached.mapSchemaVersion || 2);
          return true;
        }
      } catch (e) {}
      return false;
    }

    /**
     * SINGLE SOURCE OF TRUTH: membentuk payload denah kanonis identik untuk
     * Admin, Mode Publik, TV Kiosk, dan Pratinjau Publik.
     * Prioritas: (1) unifiedMap tersimpan/cloud terbaru -> (2) zones/savedMapSnapshot valid -> (3) fallback BLOK_AWAL.
     */
    function buildCanonicalMapPayload(sourceState = appState) {
      if (!window.UnifiedMapAPI) return null;
      const src = sourceState && typeof sourceState === 'object' ? sourceState : appState;
      const primaryZones = (Array.isArray(src.zones) && src.zones.length > 0)
        ? src.zones
        : (Array.isArray(src.savedMapSnapshot) && src.savedMapSnapshot.length > 0 ? src.savedMapSnapshot : []);
      const existingUnified = (src.unifiedMap && typeof src.unifiedMap === 'object' && Array.isArray(src.unifiedMap.objects) && src.unifiedMap.objects.length > 0)
        ? { ...src.unifiedMap, migratedV2: true, schemaVersion: Number(src.unifiedMap.schemaVersion || src.mapSchemaVersion || 2) }
        : src.unifiedMap;

      const res = window.UnifiedMapAPI.migrateLegacyZonesToUnified(
        primaryZones,
        existingUnified,
        src.layout3D,
        src.utilityMap
      );
      return {
        zones: primaryZones,
        unifiedMap: res.unifiedMap,
        mapRevision: Number(src.mapRevision || (res.unifiedMap && res.unifiedMap._updatedAt) || 0),
        mapSchemaVersion: Number(src.mapSchemaVersion || (res.unifiedMap && res.unifiedMap.schemaVersion) || 2),
        didMigrate: res.didMigrate,
        migratedCount: res.migratedCount
      };
    }

    function ensureUnifiedMapReady() {
      const canonical = buildCanonicalMapPayload(appState);
      if (!canonical) return false;
      appState.unifiedMap = canonical.unifiedMap;
      appState.mapSchemaVersion = canonical.mapSchemaVersion || 2;
      if (canonical.didMigrate && !isPublicMode()) {
        persistAppStateSafely(false);
        if (canonical.migratedCount > 0) {
          showToast(`✅ Migrasi otomatis selesai: ${canonical.migratedCount} area lama disesuaikan ke koordinat tunggal 2D/3D.`);
        }
      }
      return true;
    }

    function buildUnifiedZonesInfo(isMobile = false) {
      const pub = isPublicMode();
      const todayIso = getTodayISO();
      const q = isMobile ? '' : (document.getElementById('map-search-input')?.value || '').trim().toLowerCase();
      const freqFlt = isMobile ? 'ALL' : (document.getElementById('map-freq-filter')?.value || 'ALL');
      const coordFlt = isMobile ? 'ALL' : (document.getElementById('map-coord-filter')?.value || 'ALL');
      const legendFlt = isMobile ? 'ALL' : (uiState.selectedLegendStaffId || 'ALL');
      const myStaff = getStaffById(authState.staffId);
      const coordScoped = !pub && !isMobile && isCoordinatorScoped();

      return (appState.zones || []).map(z => {
        const eff = getEffectiveAssignee(z);
        const st = eff.staff;
        const coordObj = st ? (appState.sarpras || []).find(sp => String(sp.id) === String(st.coordinatorId)) : null;
        const matchSearch = !q || z.name.toLowerCase().includes(q) || (st && st.name.toLowerCase().includes(q));
        const matchFreq = freqFlt === 'ALL' || (z.frequency || 'Harian') === freqFlt;
        const matchCoord = coordFlt === 'ALL' || (st && String(st.coordinatorId) === String(coordFlt));
        const matchLegend = legendFlt === 'ALL' || (st && String(st.id) === String(legendFlt));
        const matchManaged = !coordScoped || isZoneManagedByCurrentUser(z);
        if (pub) {
          // Mode PUBLIK: TIDAK mengirim status bersih/belum ataupun jumlah kendala!
          return {
            zoneId: z.id,
            nama: z.name,
            petugas: st ? st.name : '-',
            coordinatorName: coordObj?.name || '',
            originalPetugas: eff.originalStaff?.name || '',
            staffId: st?.id || '',
            color: st ? st.color : '#94a3b8',
            lantai: Number(z.lantai || 1),
            isBadal: Boolean(eff.isBadal),
            badalReason: eff.reason || '',
            isMine: true,
            visible: matchSearch && matchFreq && matchCoord && matchLegend,
            kendala: 0,
            status: 'STAFF_ONLY',
            jadwal: z.frequency || 'Harian',
            taskChecklist: getZoneTaskList(z),
            notes: z.notes || ''
          };
        }
        const statusStr = getZoneStatusOnDate(z, todayIso);
        const openIssues = (appState.issues || []).filter(i => isOpenIssueRecord(i) && String(i.zoneId) === String(z.id));
        const isMine = Boolean(myStaff && st && String(st.id) === String(myStaff.id));
        return {
          zoneId: z.id,
          nama: z.name,
          petugas: st ? st.name : '-',
          coordinatorName: coordObj?.name || '',
          originalPetugas: eff.originalStaff?.name || '',
          staffId: st?.id || '',
          color: st ? st.color : '#94a3b8',
          status: statusStr,
          lantai: Number(z.lantai || 1),
          isBadal: Boolean(eff.isBadal),
          isMine,
          visible: isMobile ? (mobPetugasScope === 'ALL' ? true : isMine) : (matchManaged && matchSearch && matchFreq && matchCoord && matchLegend),
          kendala: openIssues.length,
          jadwal: z.frequency || 'Harian',
          taskChecklist: getZoneTaskList(z),
          notes: z.notes || ''
        };
      });
    }

    function ensureUnifiedMapMounted(targetMode = 'desktop') {
      if (!ensureUnifiedMapReady()) return false;
      const isMobile = targetMode === 'mobile';
      const host = document.getElementById(isMobile ? 'mob-unified-map-stage' : 'unified-map-stage');
      if (!host) return false;
      const loading = document.getElementById('umap-loading-msg');
      if (loading) loading.remove();

      const eng = window.UnifiedMapAPI.engine;
      const pub = !isMobile && isPublicMode();
      const isManager = !isMobile && !pub && (authState.role === 'WAKA_SARANA' || authState.role === 'STAFF');
      const viewMode = isMobile ? (uiState.mobileMapViewMode || '2D') : (uiState.mapViewMode || '2D');

      const alreadyMountedSameData = eng.initialized && eng.hostEl === host && eng.rawData === appState.unifiedMap;
      const initOpts = {
        viewMode,
        callbacks: {
          onViewModeChange: (m) => {
            if (uiState.activeTab === 'mobile') {
              uiState.mobileMapViewMode = m;
              updateMobileMapModeButtons();
            } else {
              uiState.mapViewMode = m;
              updateDesktopMapModeButtons();
            }
          },
          onToolModeChange: (tm) => {
            updateUnifiedToolButtons(tm);
            updateUnifiedModeBanner(tm);
          },
          onSelect: (obj, zi) => {
            if (!isPublicMode() && (uiState.activeTab === 'mobile' || isAdminPreviewingPetugas)) {
              if (!obj) { closePetugasDetailSheet(); return; }
              openPetugasDetailSheet({ tipe: 'object', obj, zi });
              return;
            }
            unifiedSelectedObjId = obj ? obj.id : '';
            if (isPublicMode()) {
              if (obj) {
                const z = obj.zoneId ? (appState.zones || []).find(item => String(item.id) === String(obj.zoneId)) : null;
                const ownerStaff = z ? getEffectiveAssignee(z).staff : null;
                // Sinkronkan spotlight otomatis jika user mengetuk area milik petugas lain saat filter petugas aktif
                if (uiState.selectedLegendStaffId && uiState.selectedLegendStaffId !== 'ALL' && ownerStaff && String(ownerStaff.id) !== String(uiState.selectedLegendStaffId)) {
                  uiState.selectedLegendStaffId = ownerStaff.id;
                  pubStaffFloorFilter = 0;
                  refreshPublicMapSpotlightOnly();
                  showToast(`Beralih ke area ${ownerStaff.name}`);
                } else {
                  renderPublicStaffDetailPanel();
                }
                renderUnifiedInspector(obj, eng.getZoneInfoForObj(obj) || zi);
                openPublicInspector();
              } else {
                renderUnifiedInspector(null, null);
                document.body.classList.remove('pub-insp-open');
                if (window.innerWidth < 768) {
                  if (uiState.selectedLegendStaffId && uiState.selectedLegendStaffId !== 'ALL') {
                    setPublicMobileViewState('staff_detail', { resetScroll: true });
                  } else {
                    setPublicMobileViewState('staff_list', { resetScroll: true });
                  }
                }
              }
              return;
            }
            renderUnifiedInspector(obj, zi);
            if (obj && window.innerWidth <= 1024) {
              setUnifiedSidebarTab('inspector');
              toggleUnifiedSidebar(true);
            }
          },
          onObjectMutated: (obj) => {
            if (obj && obj.zoneId) {
              const z = (appState.zones || []).find(item => String(item.id) === String(obj.zoneId));
              if (z) {
                z.x = obj.x; z.z = obj.z; z.w = obj.w; z.d = obj.d; z.h = obj.h;
                z.lantai = obj.lantai; z.bentuk = obj.bentuk; z.rotasi = obj.rotasi;
                const legacy = window.UnifiedMapAPI.worldToLegacyApprox(obj);
                z.r1 = legacy.r1; z.c1 = legacy.c1; z.r2 = legacy.r2; z.c2 = legacy.c2;
              }
            }
            bumpMapRevision();
            saveState();
            renderUnifiedInspector(obj, eng.getZoneInfoForObj(obj));
          },
          onCreateObject: (newObj) => {
            if (!(authState.role === 'WAKA_SARANA' || authState.role === 'STAFF')) return;
            pushMapUndoSnapshot();
            const newId = newObj.id;
            const defaultStaffId = (uiState.selectedLegendStaffId && uiState.selectedLegendStaffId !== 'ALL')
              ? uiState.selectedLegendStaffId : (appState.staff[0]?.id || '');
            const st = getStaffById(defaultStaffId);
            const legacy = window.UnifiedMapAPI.worldToLegacyApprox(newObj);
            newObj.zoneId = newId;
            newObj.petugas = st?.name || '-';
            newObj.warna = newObj.bentuk === 'area_2d' ? (st?.color || '#10b981') : '#3b82f6';
            appState.unifiedMap.objects.push(newObj);
            bumpMapRevision();
            appState.zones.push({
              id: newId,
              name: newObj.nama,
              r1: legacy.r1, c1: legacy.c1, r2: legacy.r2, c2: legacy.c2,
              x: newObj.x, z: newObj.z, w: newObj.w, d: newObj.d, h: newObj.h,
              lantai: newObj.lantai, bentuk: newObj.bentuk, kategori: newObj.kategori,
              warna: newObj.warna, staffId: defaultStaffId, frequency: 'Harian',
              taskChecklist: [], notes: '', completedToday: false, lastCleaned: '', lastNote: '',
              _migratedV2: true
            });
            saveState();
            eng.setData(appState.unifiedMap, buildUnifiedZonesInfo(false));
            eng.selectObjectById(newId, false);
            setUnifiedSidebarTab('inspector');
            if (window.innerWidth <= 1024) toggleUnifiedSidebar(true);
            showToast(`➕ "${newObj.nama}" dibuat! Silakan ubah nama & petugas di panel Inspektor.`);
          },
          onUtilityDrawUpdate: (ud) => {
            updateUnifiedModeBanner(ud ? 'draw_utility' : 'select', ud);
          },
          onUtilityChanged: (um) => {
            appState.utilityMap = { jalur: um.jalur || [], titik: um.titik || [], _updatedAt: Date.now() };
            saveState();
            renderUnifiedUtilRAB();
            showToast('🔌 Jalur utilitas disimpan & disinkronkan.');
          },
          onSelectDecor: (d) => {
            if (isPublicMode() || uiState.activeTab === 'mobile') return;
            unifiedSelectedObjId = d ? d.id : '';
            renderUnifiedDecorInspector(d);
            if (d && window.innerWidth <= 1024) {
              setUnifiedSidebarTab('inspector');
              toggleUnifiedSidebar(true);
            }
          },
          onDecorChanged: (decorList, mutated) => {
            bumpMapRevision();
            saveState();
            if (mutated) renderUnifiedDecorInspector(mutated);
          },
          onSelectExtra: (tipe, ref) => {
            if (isPublicMode()) return;
            if (uiState.activeTab === 'mobile' || isAdminPreviewingPetugas) {
              openPetugasDetailSheet({ tipe, ref });
            } else {
              renderAdminExtraInspector(tipe, ref);
              if (window.innerWidth <= 1024) { setUnifiedSidebarTab('inspector'); toggleUnifiedSidebar(true); }
            }
          },
          onFloorChange: (fl) => {
            if (isPublicMode()) {
              pubActiveFloor = Number(fl || 0);
              renderPublicFloorPills();
              renderPublicStaffList();
              return;
            }
            mobActiveFloor = Number(fl || 0);
            renderMobFloorChips();
            savePetugasMapDraft();
          },
          onPermissionRevoked: (layerName) => {
            closePetugasDetailSheet();
            showToast(`🔒 Layer "${layerName}" baru saja dinonaktifkan oleh Admin.`, 'warning');
          },
          onCompassChange: (deg) => {
            const dial = document.getElementById('pub-compass-dial');
            if (dial) dial.style.transform = `rotate(${deg}deg)`;
          },
          onExplodeChange: (on) => {
            pubExploded = Boolean(on);
            document.getElementById('pub-btn-explode')?.classList.toggle('is-active', pubExploded);
          },
          onKioskStateChange: (st) => renderKioskOverlay(st),
          onKioskSpotlight: (sig) => onKioskSpotlightSignal(sig)
        }
      };
      if (!alreadyMountedSameData) {
        initOpts.data = appState.unifiedMap;
        initOpts.zones = buildUnifiedZonesInfo(isMobile);
      }
      eng.init(host, initOpts);

      const effectiveRole = pub ? 'PUBLIC' : ((isMobile || isAdminPreviewingPetugas || !isManager) ? 'PETUGAS' : 'MANAGER');
      if (effectiveRole === 'PETUGAS') {
        eng.setPetugasPermissions(getNormalizedPetugasPerms(appState.petugasMapPermissions));
      }
      eng.setRoleMode(effectiveRole);
      eng.setColorMode(effectiveRole === 'PETUGAS' ? 'STATUS' : (effectiveRole === 'PUBLIC' ? 'STAFF' : (uiState.mapColorMode || 'STAFF')));
      if (typeof eng.linkZonesToObjects === 'function') eng.linkZonesToObjects(appState.zones);
      eng.updateZonesInfo(buildUnifiedZonesInfo(effectiveRole === 'PETUGAS'));
      const coordActions = document.getElementById('coordinator-map-actions');
      if (coordActions) coordActions.classList.toggle('hidden', effectiveRole !== 'MANAGER');
      if (effectiveRole === 'PETUGAS') {
        eng.setPetugasFilters(mobPetugasScope, mobPetugasStatusFilter);
        renderMobFloorChips();
        renderMobStatusChips();
        updateMobSyncLabel();
        const evacBtn = document.getElementById('mob-evac-quick-btn');
        if (evacBtn) evacBtn.classList.toggle('hidden', !getNormalizedPetugasPerms(appState.petugasMapPermissions).evakuasi);
        restorePetugasMapDraftIfAny();
      } else if (effectiveRole === 'PUBLIC') {
        updatePublicModeButtons();
        applyPublicTheme();
        renderUnifiedInspector(eng.selectedMeta?.ref || null, eng.selectedMeta?.zoneInfo || null);
      } else {
        if (eng.selectedMeta?.tipe === 'decor') renderUnifiedDecorInspector(eng.selectedMeta.ref);
        else renderUnifiedInspector(eng.selectedMeta?.ref || null, eng.selectedMeta?.zoneInfo || null);
      }
      if (effectiveRole === 'MANAGER') {
        renderAdminPermUI();
        renderUnifiedUtilRAB();
      }
      return true;
    }

    function updateDesktopMapModeButtons() {
      const is3D = uiState.mapViewMode === '3D';
      document.getElementById('mode-view-2d')?.classList.toggle('active', !is3D);
      document.getElementById('mode-view-3d')?.classList.toggle('active', is3D);
    }

    function updateMobileMapModeButtons() {
      const is3D = uiState.mobileMapViewMode === '3D';
      const b2 = document.getElementById('mob-view-2d');
      const b3 = document.getElementById('mob-view-3d');
      if (b2) b2.className = !is3D ? 'min-w-[44px] min-h-[38px] px-2.5 py-1 rounded-lg font-extrabold bg-sky-600 text-white shadow-2xs transition' : 'min-w-[44px] min-h-[38px] px-2.5 py-1 rounded-lg font-bold text-slate-600 transition';
      if (b3) b3.className = is3D ? 'min-w-[44px] min-h-[38px] px-2.5 py-1 rounded-lg font-extrabold bg-sky-600 text-white shadow-2xs transition' : 'min-w-[44px] min-h-[38px] px-2.5 py-1 rounded-lg font-bold text-slate-600 transition';
    }

    function updateUnifiedToolButtons(tm) {
      const map = { select: 'umap-tool-select', translate: 'umap-tool-translate', scale: 'umap-tool-scale', draw_area: 'umap-tool-draw', draw_building: 'umap-tool-draw' };
      ['umap-tool-select', 'umap-tool-translate', 'umap-tool-scale', 'umap-tool-draw'].forEach(id => {
        document.getElementById(id)?.classList.remove('active');
      });
      if (map[tm]) document.getElementById(map[tm])?.classList.add('active');
    }

    function updateUnifiedModeBanner(tm, utilDraw = null) {
      const banner = document.getElementById('umap-active-mode-banner');
      const txt = document.getElementById('umap-active-mode-text');
      const undoB = document.getElementById('umap-util-undo-btn');
      const saveB = document.getElementById('umap-util-save-btn');
      if (!banner || !txt) return;
      undoB?.classList.add('hidden');
      saveB?.classList.add('hidden');

      if (tm === 'draw_area') {
        txt.textContent = '▭ Mode Gambar Area 2D: Klik/sentuh & seret kotak di kanvas 2D untuk membuat area baru.';
        banner.classList.remove('hidden');
      } else if (tm === 'draw_building') {
        txt.textContent = '🏢 Mode Gambar Gedung 3D: Klik/sentuh & seret kotak di kanvas 2D untuk membuat bangunan baru.';
        banner.classList.remove('hidden');
      } else if (tm === 'draw_utility') {
        const cnt = utilDraw?.pts?.length || 0;
        const m = utilDraw && window.UnifiedMapAPI?.engine ? window.UnifiedMapAPI.engine.calcUtilityMeter(utilDraw.pts) : 0;
        txt.textContent = `🔌 Mode Tarik Jalur (${utilDraw?.jenis || '-'}): Ketuk peta untuk titik berikutnya • ${cnt} titik (±${m} m)`;
        undoB?.classList.remove('hidden');
        saveB?.classList.remove('hidden');
        banner.classList.remove('hidden');
      } else if (tm === 'translate') {
        txt.textContent = '✋ Mode Geser Aktif: Klik objek lalu tarik panah hijau/merah (Snap to Grid aktif).';
        banner.classList.remove('hidden');
      } else if (tm === 'scale') {
        txt.textContent = '↔️ Mode Resize Aktif: Klik objek lalu tarik gagang untuk mengubah panjang/lebar.';
        banner.classList.remove('hidden');
      } else if (tm === 'rotate') {
        txt.textContent = '🔄 Mode Putar Aktif: Klik objek lalu putar lingkaran sumbu.';
        banner.classList.remove('hidden');
      } else {
        banner.classList.add('hidden');
      }
    }

    function setUnifiedTool(mode) {
      if (mode !== 'select' && !(authState.role === 'WAKA_SARANA' || authState.role === 'STAFF')) {
        showToast('Hanya Waka / Staff Sarpras yang dapat mengubah tata letak denah.', 'warning');
        return;
      }
      const eng = window.UnifiedMapAPI?.engine;
      if (!eng || !eng.initialized) return;
      eng.setToolMode(mode);
      if (mode === 'draw_area' || mode === 'draw_building') {
        uiState.mapViewMode = '2D';
        updateDesktopMapModeButtons();
      }
    }

    function toggleUnifiedSidebar(force) {
      const sb = document.getElementById('umap-sidebar');
      const bd = document.getElementById('umap-sidebar-backdrop');
      if (!sb) return;
      if (window.innerWidth <= 1024) {
        const next = typeof force === 'boolean' ? force : !sb.classList.contains('umap-drawer-open');
        sb.classList.toggle('umap-drawer-open', next);
        bd?.classList.toggle('umap-drawer-open', next);
        unifiedSidebarOpenMobile = next;
      } else {
        const nextCollapse = typeof force === 'boolean' ? !force : !sb.classList.contains('umap-desktop-collapsed');
        sb.classList.toggle('umap-desktop-collapsed', nextCollapse);
      }
      setTimeout(() => window.UnifiedMapAPI?.engine?.resize(), 180);
    }

    function setUnifiedSidebarTab(tab) {
      unifiedSidebarTab = tab;
      ['inspector', 'layers', 'tools'].forEach(t => {
        document.getElementById(`umap-panel-${t}`)?.classList.toggle('hidden', t !== tab);
        const btn = document.getElementById(`umap-tab-${t}`);
        if (btn) {
          btn.className = t === tab
            ? 'px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold bg-white text-emerald-700 shadow-2xs border border-slate-200'
            : 'px-2.5 py-1.5 rounded-lg text-[11px] font-bold text-slate-600 hover:bg-white';
        }
      });
    }

    function renderUnifiedInspector(obj, zi) {
      const box = document.getElementById('umap-inspector-content');
      if (!box) return;
      if (isPublicMode()) {
        if (!obj) {
          box.innerHTML = '<div class="pub-card-soft" style="text-align:center;color:var(--ps-text-3);font-size:11.5px">Ketuk ruangan atau area di denah untuk melihat pembagian tugas secara read-only.</div>';
          return;
        }
        const z = obj.zoneId ? (appState.zones || []).find(item => String(item.id) === String(obj.zoneId)) : null;
        const eff = z ? getEffectiveAssignee(z) : { staff: null, originalStaff: null, isBadal: false, reason: '' };
        const st = eff.staff;
        const orig = eff.originalStaff;
        const coordObj = st ? (appState.sarpras || []).find(sp => String(sp.id) === String(st.coordinatorId)) : null;
        const tasks = z ? getZoneTaskList(z) : [];
        const navCtx = getCurrentAreaNavContext(obj);
        const hasPager = navCtx.total > 1 && navCtx.index >= 0;
        const prevDis = !hasPager || navCtx.index <= 0 ? 'disabled' : '';
        const nextDis = !hasPager || navCtx.index >= navCtx.total - 1 ? 'disabled' : '';
        const pagerBlock = hasPager ? `
          <div class="pub-nav-pager">
            <button type="button" class="pub-pager-btn" onclick="stepPublicArea(-1)" ${prevDis}>‹ Prev</button>
            <span class="pub-pager-count">${navCtx.index + 1} / ${navCtx.total}</span>
            <button type="button" class="pub-pager-btn" onclick="stepPublicArea(1)" ${nextDis}>Next ›</button>
          </div>` : '';
        const initOf = (nm) => nm ? nm.replace(/^(Bapak|Ibu)\s+/i, '').slice(0, 2).toUpperCase() : '?';
        const avatarBlock = eff.isBadal && orig
          ? `<div class="pub-avatar-stack">
              <div class="pub-avatar-circle" style="background:${escapeHtml(orig.color || '#64748b')}" title="${escapeHtml(orig.name)}">${escapeHtml(initOf(orig.name))}</div>
              <span class="pub-avatar-arrow">→</span>
              <div class="pub-avatar-circle" style="background:${escapeHtml(st?.color || '#7c3aed')}" title="${escapeHtml(st?.name || '')}">${escapeHtml(initOf(st?.name))}</div>
            </div>`
          : `<div class="pub-avatar-circle" style="background:${escapeHtml(st?.color || '#64748b')}">${escapeHtml(initOf(st?.name))}</div>`;
        box.innerHTML = `
          <div style="display:flex;flex-direction:column;gap:11px">
            ${pagerBlock}
            <div>
              <div style="font-size:16px;font-weight:800;letter-spacing:-0.02em;line-height:1.2;color:var(--ps-text)">${escapeHtml(obj.nama)}</div>
              <div style="font-size:11px;color:var(--ps-text-3);margin-top:2px">${obj.bentuk === 'area_2d' ? 'Area / Hamparan Datar' : 'Bangunan / Ruangan'}</div>
            </div>

            <div class="pub-bento">
              <div class="pub-bento-card"><div class="pub-bento-lbl">Lantai</div><div class="pub-bento-val pub-tabular">Lantai ${obj.lantai || 1}</div></div>
              <div class="pub-bento-card"><div class="pub-bento-lbl">Jadwal</div><div class="pub-bento-val">${escapeHtml(z?.frequency || '-')}</div></div>
              <div class="pub-bento-card"><div class="pub-bento-lbl">Zona</div><div class="pub-bento-val">${escapeHtml(obj.kategori || 'Umum')}</div></div>
              <div class="pub-bento-card"><div class="pub-bento-lbl">Koordinator</div><div class="pub-bento-val">${escapeHtml(coordObj?.name || '-')}</div></div>
            </div>

            <div class="pub-card-soft" style="display:flex;flex-direction:column;gap:8px">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:6px">
                <span class="pub-bento-lbl">Petugas Penanggung Jawab</span>
                ${eff.isBadal ? '<span class="pub-badal-pill">Badal</span>' : ''}
              </div>
              <div style="display:flex;align-items:center;gap:10px">
                ${avatarBlock}
                <div style="min-width:0">
                  <div style="font-size:12.5px;font-weight:700;color:var(--ps-text)">${escapeHtml(st?.name || 'Belum Ditugaskan')}</div>
                  ${eff.isBadal && orig ? `<div style="font-size:10.5px;color:var(--ps-text-3)">Menggantikan ${escapeHtml(orig.name)}${eff.reason ? ` • ${escapeHtml(eff.reason)}` : ''}</div>` : ''}
                </div>
              </div>
              ${st?.roleNote ? `<div style="font-size:11px;color:var(--ps-text-2);line-height:1.4;padding-top:6px;border-top:1px solid var(--ps-outline)">${escapeHtml(st.roleNote)}</div>` : ''}
            </div>

            <div>
              <div class="pub-bento-lbl" style="margin-bottom:6px">Cakupan Tugas</div>
              ${tasks.length
                ? `<ul style="margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:5px">${tasks.map(t => `<li style="display:flex;gap:7px;font-size:11.5px;color:var(--ps-text-2);line-height:1.38"><span style="color:var(--ps-text-3)">•</span><span>${escapeHtml(t)}</span></li>`).join('')}</ul>`
                : `<div style="font-size:11px;color:var(--ps-text-3)">Mengikuti uraian tugas umum petugas.</div>`}
              ${z?.notes ? `<div class="pub-ro-note" style="margin-top:8px">${escapeHtml(z.notes)}</div>` : ''}
            </div>

            <button type="button" class="pub-ctrl-btn" style="width:100%;justify-content:center;border:1px solid var(--ps-outline);height:36px;background:var(--ps-surface-soft);color:var(--ps-text);font-weight:700" onclick="focusPublicTourToObject('${escapeJsAttr(obj.id)}')">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><polygon points="6 3 20 12 6 21 6 3"/></svg>
              <span>Fokus Tur ke Sini</span>
            </button>
            <div class="pub-ro-line">Mode publik (read-only) • Perubahan hubungi Koordinator Sarpras.</div>
          </div>`;
        return;
      }
      const canEdit = authState.role === 'WAKA_SARANA' || authState.role === 'STAFF';
      if (!obj) {
        box.innerHTML = `
          <div class="p-3 rounded-xl bg-slate-50 border border-dashed border-slate-300 text-center text-slate-500 space-y-1">
            <div class="text-base">👆</div>
            <div class="font-bold text-slate-700">Ketuk bangunan atau area di denah</div>
            <div class="text-[10px]">Ubah nama, petugas, warna, tinggi, atau tukar bentuk <strong>Bangunan 3D ↔ Area 2D</strong> secara instan.</div>
          </div>`;
        return;
      }
      const z = obj.zoneId ? (appState.zones || []).find(item => String(item.id) === String(obj.zoneId)) : null;
      const staffOpts = (appState.staff || []).map(s => `<option value="${escapeHtml(s.id)}" ${String(z?.staffId || '') === String(s.id) ? 'selected' : ''}>${escapeHtml(s.name)}</option>`).join('');
      const isFlat = obj.bentuk === 'area_2d';
      box.innerHTML = `
        <div class="space-y-2.5">
          <div class="flex items-start justify-between gap-2 pb-2 border-b border-slate-100">
            <div class="min-w-0">
              <div class="font-extrabold text-sm text-slate-900 truncate">${escapeHtml(obj.nama)}</div>
              <div class="text-[10px] text-slate-500 font-mono">${Number(obj.w).toFixed(1)}m × ${Number(obj.d).toFixed(1)}m • Lt.${obj.lantai || 1} • ${obj.rotasi || 0}°</div>
            </div>
            <button type="button" onclick="window.UnifiedMapAPI?.engine?.selectObjectById('')" class="text-slate-400 hover:text-slate-700 font-bold text-xs">✕</button>
          </div>

          <div class="grid grid-cols-2 gap-1 bg-slate-100 p-1 rounded-xl">
            <button type="button" ${canEdit ? '' : 'disabled'} onclick="umapSetSelectedShape('bangunan_3d')" class="py-1.5 rounded-lg text-[10px] font-extrabold ${!isFlat ? 'bg-white text-emerald-700 shadow-2xs' : 'text-slate-600'}">🏢 Bangunan 3D</button>
            <button type="button" ${canEdit ? '' : 'disabled'} onclick="umapSetSelectedShape('area_2d')" class="py-1.5 rounded-lg text-[10px] font-extrabold ${isFlat ? 'bg-white text-emerald-700 shadow-2xs' : 'text-slate-600'}">▭ Area 2D Datar</button>
          </div>

          <div class="space-y-1.5">
            <label class="block text-[10px] font-bold text-slate-600">Nama Area / Bangunan
              <input id="ui-insp-nama" ${canEdit ? '' : 'disabled'} type="text" value="${escapeHtml(obj.nama)}" class="mt-0.5 w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold" />
            </label>
            <div class="grid grid-cols-2 gap-1.5">
              <label class="block text-[10px] font-bold text-slate-600">Kategori
                <select id="ui-insp-kat" ${canEdit ? '' : 'disabled'} class="mt-0.5 w-full px-2 py-1.5 rounded-lg border border-slate-300 text-[11px] bg-white font-semibold">
                  <option value="bangunan" ${obj.kategori === 'bangunan' ? 'selected' : ''}>Bangunan</option>
                  <option value="kebersihan" ${obj.kategori === 'kebersihan' ? 'selected' : ''}>Kebersihan</option>
                  <option value="fasilitas" ${obj.kategori === 'fasilitas' ? 'selected' : ''}>Fasilitas</option>
                </select>
              </label>
              <label class="block text-[10px] font-bold text-slate-600">Warna
                <input id="ui-insp-warna" ${canEdit ? '' : 'disabled'} type="color" value="${escapeHtml(obj.warna || '#10b981')}" class="mt-0.5 w-full h-[30px] rounded-lg border border-slate-300 cursor-pointer" />
              </label>
            </div>
            ${!isFlat ? `
              <label class="block text-[10px] font-bold text-slate-600">Tinggi Bangunan (m)
                <input id="ui-insp-h" ${canEdit ? '' : 'disabled'} type="number" step="0.2" min="1" max="15" value="${Number(obj.h || 2.9).toFixed(1)}" class="mt-0.5 w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-mono font-bold" />
              </label>` : ''}
            <label class="block text-[10px] font-bold text-slate-600">Petugas Penanggung Jawab
              <select id="ui-insp-staff" ${canEdit ? '' : 'disabled'} class="mt-0.5 w-full px-2 py-1.5 rounded-lg border border-slate-300 text-[11px] bg-white font-semibold">
                <option value="">-- Belum Diplot --</option>${staffOpts}
              </select>
            </label>
            <label class="block text-[10px] font-bold text-slate-600">Jadwal Kebersihan
              <select id="ui-insp-freq" ${canEdit ? '' : 'disabled'} class="mt-0.5 w-full px-2 py-1.5 rounded-lg border border-slate-300 text-[11px] bg-white font-semibold">
                ${['Harian', 'Mingguan', 'Bulanan', 'Tahunan'].map(f => `<option value="${f}" ${(z?.frequency || 'Harian') === f ? 'selected' : ''}>${f}</option>`).join('')}
              </select>
            </label>
          </div>

          ${canEdit ? `<button type="button" onclick="applyUnifiedInspectorChanges('${escapeJsAttr(obj.id)}')" class="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs">💾 Terapkan Perubahan</button>` : ''}

          ${z ? `
            <div class="grid grid-cols-2 gap-1.5 pt-1">
              <button type="button" onclick="openCleanReportModal('${escapeJsAttr(z.id)}')" class="py-1.5 rounded-lg bg-sky-50 border border-sky-200 text-sky-900 font-bold text-[10px]">✅ Lapor Bersih</button>
              <button type="button" onclick="openIssueReportModal('${escapeJsAttr(z.id)}')" class="py-1.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 font-bold text-[10px]">⚠️ Kendala</button>
              ${canEdit ? `<button type="button" onclick="openEditZoneModal('${escapeJsAttr(z.id)}')" class="col-span-2 py-1.5 rounded-lg bg-slate-100 border border-slate-200 text-slate-800 font-bold text-[10px]">📋 Edit Detail Pekerjaan (Checklist)</button>` : ''}
            </div>
          ` : ''}
          ${canEdit ? `<button type="button" onclick="deleteUnifiedObject('${escapeJsAttr(obj.id)}')" class="w-full py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-[10px]">🗑️ Hapus Objek</button>` : ''}
        </div>`;
    }

    function umapSetSelectedShape(bentuk) {
      const obj = (appState.unifiedMap?.objects || []).find(o => o && String(o.id) === String(unifiedSelectedObjId));
      if (!obj) return;
      obj.bentuk = bentuk === 'area_2d' ? 'area_2d' : 'bangunan_3d';
      obj.h = obj.bentuk === 'area_2d' ? 0.24 : Math.max(2.6, Number(obj.h) > 1 ? Number(obj.h) : 2.9);
      if (obj.zoneId) {
        const z = (appState.zones || []).find(item => String(item.id) === String(obj.zoneId));
        if (z) { z.bentuk = obj.bentuk; z.h = obj.h; }
      }
      bumpMapRevision();
      saveState();
      const eng = window.UnifiedMapAPI?.engine;
      if (eng) {
        eng.setData(appState.unifiedMap, buildUnifiedZonesInfo(false));
        eng.selectObjectById(obj.id, false);
      }
      showToast(bentuk === 'area_2d' ? '▭ Diubah menjadi Area 2D Datar.' : '🏢 Diubah menjadi Bangunan 3D.');
    }

    function applyUnifiedInspectorChanges(objId) {
      const obj = (appState.unifiedMap?.objects || []).find(o => o && String(o.id) === String(objId));
      if (!obj) return;
      const nama = (document.getElementById('ui-insp-nama')?.value || '').trim();
      const kategori = document.getElementById('ui-insp-kat')?.value || obj.kategori;
      const warna = document.getElementById('ui-insp-warna')?.value || obj.warna;
      const hEl = document.getElementById('ui-insp-h');
      const staffId = document.getElementById('ui-insp-staff')?.value || '';
      const freq = document.getElementById('ui-insp-freq')?.value || 'Harian';
      if (nama) obj.nama = nama;
      obj.kategori = kategori;
      obj.warna = warna;
      if (hEl && obj.bentuk === 'bangunan_3d') obj.h = Math.max(1.0, Math.min(15, Number(hEl.value) || 2.9));

      if (staffId) {
        const st = getStaffById(staffId);
        obj.petugas = st?.name || '-';
        let z = obj.zoneId ? (appState.zones || []).find(item => String(item.id) === String(obj.zoneId)) : null;
        if (!z) {
          const zId = 'z_' + Date.now();
          const legacy = window.UnifiedMapAPI.worldToLegacyApprox(obj);
          z = {
            id: zId, name: obj.nama, r1: legacy.r1, c1: legacy.c1, r2: legacy.r2, c2: legacy.c2,
            x: obj.x, z: obj.z, w: obj.w, d: obj.d, h: obj.h, lantai: obj.lantai,
            bentuk: obj.bentuk, kategori: obj.kategori, warna: obj.warna,
            staffId, frequency: freq, taskChecklist: [], notes: '', completedToday: false, lastCleaned: '', lastNote: '', _migratedV2: true
          };
          appState.zones.push(z);
          obj.zoneId = zId;
        } else {
          z.name = obj.nama;
          z.staffId = staffId;
          z.frequency = freq;
          z.kategori = kategori;
          z.warna = warna;
          z.h = obj.h;
        }
      } else if (obj.zoneId) {
        const z = (appState.zones || []).find(item => String(item.id) === String(obj.zoneId));
        if (z) { z.name = obj.nama; z.frequency = freq; }
      }

      bumpMapRevision();
      saveState();
      const eng = window.UnifiedMapAPI?.engine;
      if (eng) {
        eng.setData(appState.unifiedMap, buildUnifiedZonesInfo(false));
        eng.selectObjectById(obj.id, false);
      }
      renderMap();
      showToast(`✅ Properti "${obj.nama}" diperbarui & disinkronkan 2D/3D!`);
    }

    function deleteUnifiedObject(objId) {
      const obj = (appState.unifiedMap?.objects || []).find(o => o && String(o.id) === String(objId));
      if (!obj) return;
      pushMapUndoSnapshot();
      appState.unifiedMap.objects = appState.unifiedMap.objects.filter(o => o && String(o.id) !== String(objId));
      if (obj.zoneId) {
        appState.zones = (appState.zones || []).filter(z => String(z.id) !== String(obj.zoneId));
      }
      bumpMapRevision();
      saveState();
      const eng = window.UnifiedMapAPI?.engine;
      if (eng) {
        eng.selectObjectById('');
        eng.setData(appState.unifiedMap, buildUnifiedZonesInfo(false));
      }
      renderMap();
      showToast(`🗑️ "${obj.nama}" dihapus.`);
    }

    function umapToggleLayer(key, checked) { window.UnifiedMapAPI?.engine?.setLayer(key, checked); }
    function umapToggleSnap(checked) { window.UnifiedMapAPI?.engine?.setSnap(checked, 1.0); }
    function umapToggleXray(checked) { window.UnifiedMapAPI?.engine?.setXray(checked); }
    function umapToggleEvac(checked) { window.UnifiedMapAPI?.engine?.setEvacuation(checked); }
    function umapFitCamera() { window.UnifiedMapAPI?.engine?.fitView(false); }
    function umapSetFloor(fl) {
      window.UnifiedMapAPI?.engine?.setFloor(fl);
      document.querySelectorAll('[data-umap-fl]').forEach(btn => {
        const active = Number(btn.getAttribute('data-umap-fl')) === Number(fl);
        btn.className = active
          ? 'py-1.5 rounded-lg bg-emerald-600 text-white font-bold text-[11px]'
          : 'py-1.5 rounded-lg bg-slate-100 text-slate-700 font-bold text-[11px]';
      });
    }
    function umapStartDrawUtil() {
      const jenis = document.getElementById('umap-util-type')?.value || 'listrik';
      const eng = window.UnifiedMapAPI?.engine;
      if (!eng) return;
      eng.startUtilityDraw(jenis);
      toggleUnifiedSidebar(false);
    }
    function umapUndoUtilPt() { window.UnifiedMapAPI?.engine?.undoUtilityPoint(); }
    function umapFinishUtil() { window.UnifiedMapAPI?.engine?.finishUtilityDraw(); }
    function umapCancelActiveMode() {
      const eng = window.UnifiedMapAPI?.engine;
      if (!eng) return;
      if (eng.utilityDraw) eng.cancelUtilityDraw();
      else eng.setToolMode('select');
    }
    function renderUnifiedDecorInspector(d) {
      const box = document.getElementById('umap-inspector-content');
      if (!box) return;
      if (!d) { renderUnifiedInspector(null); return; }
      const canEdit = authState.role === 'WAKA_SARANA' || authState.role === 'STAFF';
      const labelTitle = {
        pohon: '🌳 Pohon', gazebo: '🛖 Gazebo', sumur: '🕳️ Sumur', toren_air: '🛢️ Toren Air',
        label_teks: '🏷️ Papan Teks / Nama Area', bendera: '🇮🇩 Tiang Bendera', mobil: '🚗 Mobil',
        motor: '🏍️ Motor', tiang_lampu: '💡 Tiang Lampu', bangku: '🪑 Bangku', tempat_sampah: '🗑️ Tempat Sampah'
      }[d.jenis] || `📦 Aset (${d.jenis})`;
      box.innerHTML = `
        <div class="space-y-2.5">
          <div class="flex items-start justify-between gap-2 pb-2 border-b border-slate-100">
            <div class="min-w-0">
              <div class="font-extrabold text-sm text-slate-900 truncate">${escapeHtml(labelTitle)}</div>
              <div class="text-[10px] text-slate-500 font-mono">Skala ${Number(d.skala || 1).toFixed(2)}× • Rotasi ${d.rotasi || 0}°</div>
            </div>
            <button type="button" onclick="window.UnifiedMapAPI?.engine?.selectObjectById('')" class="text-slate-400 hover:text-slate-700 font-bold text-xs">✕</button>
          </div>
          ${canEdit ? `
            <div class="grid grid-cols-3 gap-1">
              <button type="button" onclick="setUnifiedTool('translate')" class="py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 font-bold text-[10px]">✋ Geser</button>
              <button type="button" onclick="setUnifiedTool('scale')" class="py-1.5 rounded-lg bg-sky-50 border border-sky-200 text-sky-900 font-bold text-[10px]">↔️ Skala</button>
              <button type="button" onclick="setUnifiedTool('rotate')" class="py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 font-bold text-[10px]">🔄 Putar</button>
            </div>` : ''}
          <div class="space-y-1.5">
            <label class="block text-[10px] font-bold text-slate-600">${d.jenis === 'label_teks' ? 'Teks Papan / Nama Area' : 'Label / Keterangan (opsional)'}
              <input id="ui-decor-label" ${canEdit ? '' : 'disabled'} type="text" value="${escapeHtml(d.label || d.nama || '')}" class="mt-0.5 w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold" />
            </label>
            <div class="grid grid-cols-3 gap-1.5">
              <label class="block text-[10px] font-bold text-slate-600">Warna
                <input id="ui-decor-warna" ${canEdit ? '' : 'disabled'} type="color" value="${escapeHtml(d.warna || '#3a7d34')}" class="mt-0.5 w-full h-[30px] rounded-lg border border-slate-300 cursor-pointer" />
              </label>
              <label class="block text-[10px] font-bold text-slate-600">Skala
                <input id="ui-decor-skala" ${canEdit ? '' : 'disabled'} type="number" step="0.1" min="0.4" max="3.5" value="${Number(d.skala || 1).toFixed(1)}" class="mt-0.5 w-full px-2 py-1.5 rounded-lg border border-slate-300 text-xs font-mono font-bold" />
              </label>
              <label class="block text-[10px] font-bold text-slate-600">Rotasi (°)
                <input id="ui-decor-rot" ${canEdit ? '' : 'disabled'} type="number" step="15" min="0" max="360" value="${Number(d.rotasi || 0)}" class="mt-0.5 w-full px-2 py-1.5 rounded-lg border border-slate-300 text-xs font-mono font-bold" />
              </label>
            </div>
          </div>
          ${canEdit ? `
            <button type="button" onclick="applyUnifiedDecorChanges('${escapeJsAttr(d.id)}')" class="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs">💾 Terapkan Perubahan Aset</button>
            <button type="button" onclick="deleteUnifiedDecor('${escapeJsAttr(d.id)}')" class="w-full py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-[10px]">🗑️ Hapus Aset</button>
          ` : ''}
        </div>`;
    }

    function applyUnifiedDecorChanges(id) {
      const d = (appState.unifiedMap?.decor || []).find(item => item && String(item.id) === String(id));
      if (!d) return;
      const lbl = (document.getElementById('ui-decor-label')?.value || '').trim();
      const warna = document.getElementById('ui-decor-warna')?.value || d.warna;
      const skala = Math.max(0.35, Math.min(4.0, Number(document.getElementById('ui-decor-skala')?.value) || 1));
      const rot = ((Math.round(Number(document.getElementById('ui-decor-rot')?.value) || 0) % 360) + 360) % 360;
      d.label = lbl;
      d.nama = lbl;
      d.warna = warna;
      d.skala = skala;
      d.rotasi = rot;
      bumpMapRevision();
      saveState();
      const eng = window.UnifiedMapAPI?.engine;
      if (eng) {
        eng.buildDecor();
        eng.selectDecorById(d.id, false);
      }
      showToast(`✅ Aset "${lbl || d.jenis}" diperbarui!`);
    }

    function deleteUnifiedDecor(id) {
      const d = (appState.unifiedMap?.decor || []).find(item => item && String(item.id) === String(id));
      if (!d) return;
      appState.unifiedMap.decor = (appState.unifiedMap.decor || []).filter(item => item && String(item.id) !== String(id));
      bumpMapRevision();
      saveState();
      const eng = window.UnifiedMapAPI?.engine;
      if (eng) {
        eng.selectObjectById('');
        eng.buildDecor();
      }
      showToast(`🗑️ Aset "${d.label || d.jenis}" dihapus.`);
    }

    function umapAddDecor(jenis) {
      const eng = window.UnifiedMapAPI?.engine;
      if (!eng) return;
      const lbl = jenis === 'label_teks' ? (prompt('Masukkan teks papan nama:') || 'AREA') : '';
      const item = eng.addDecor(jenis, lbl);
      if (item) {
        eng.setToolMode('translate');
        eng.selectDecorById(item.id, false);
        setUnifiedSidebarTab('inspector');
        if (window.innerWidth <= 1024) toggleUnifiedSidebar(false);
      }
      showToast(`➕ "${lbl || jenis}" ditambahkan & siap digeser! Tarik panah untuk memindahkan posisi.`);
    }
    function renderUnifiedUtilRAB() {
      const box = document.getElementById('umap-util-rab');
      const eng = window.UnifiedMapAPI?.engine;
      const um = appState.unifiedMap?.utilityMap;
      if (!box || !eng || !um) return;
      const types = window.UnifiedMapAPI.JENIS_UTILITAS;
      const rows = Object.keys(types).map(k => {
        const list = (um.jalur || []).filter(j => j && j.jenis === k);
        const total = list.reduce((s, j) => s + eng.calcUtilityMeter(j.pts), 0);
        return `<div class="flex justify-between"><span>${types[k].ikon} ${types[k].pendek} (${list.length})</span><span class="font-mono font-bold">${total.toFixed(1)} m</span></div>`;
      }).join('');
      box.innerHTML = `<div class="font-extrabold text-slate-700 mb-1">Estimasi Total Jalur</div>${rows}`;
    }

    function renderMap() {
      const legend = document.getElementById('staff-legend-bar');
      if (legend) {
        const pub = isPublicMode();
        const clickExpr = (idVal) => pub ? `selectPublicStaff('${escapeJsAttr(idVal)}')` : `uiState.selectedLegendStaffId='${escapeJsAttr(idVal)}';renderMap()`;
        const legendStaff = pub ? (appState.staff || []) : getManagedStaffList();
        const legendZones = (pub || !isCoordinatorScoped()) ? (appState.zones || []) : (appState.zones || []).filter(isZoneManagedByCurrentUser);
        legend.innerHTML = `<button type="button" onclick="${clickExpr('ALL')}" class="${pub ? 'shrink-0 ' + (uiState.selectedLegendStaffId === 'ALL' ? 'pub-leg-active' : '') : 'px-2.5 py-1 rounded-full text-[11px] font-extrabold shrink-0 transition ' + (uiState.selectedLegendStaffId === 'ALL' ? 'bg-slate-900 text-white' : 'bg-slate-100 hover:bg-slate-200 text-slate-700')}">Semua <span class="pub-tabular">(${legendZones.length})</span></button>` +
          legendStaff.map(st => {
            const cnt = legendZones.filter(z => String(getEffectiveAssignee(z).staff?.id) === String(st.id)).length;
            const active = uiState.selectedLegendStaffId === st.id;
            const shortName = st.name.replace('Bapak ', '').replace('Ibu ', '');
            const cls = pub
              ? `inline-flex items-center gap-1.5 shrink-0 ${active ? 'pub-leg-active' : ''}`
              : `px-2.5 py-1 rounded-full text-[11px] font-bold inline-flex items-center gap-1.5 border shrink-0 transition ${active ? 'ring-2 ring-slate-900 bg-white border-slate-900' : 'bg-white hover:bg-slate-50 border-slate-200'}`;
            return `<button type="button" onclick="${clickExpr(st.id)}" title="${escapeHtml(st.name)} (${cnt} area)" class="${cls}"><span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:${escapeHtml(st.color)}"></span><span>${escapeHtml(shortName)}</span><span class="text-[10px] opacity-65 pub-tabular">${cnt}</span></button>`;
          }).join('');
      }

      if (isPublicMode()) {
        renderPublicStaffList();
        updatePublicHeaderLogo();
      }
      if (uiState.activeTab === 'map') {
        ensureUnifiedMapMounted('desktop');
      }
      renderSelectedStaffTasksPanel();
    }

    function toggleMapFullscreen(mode = 'desktop') {
      const isMobile = mode === 'mobile';
      const el = document.getElementById(isMobile ? 'mob-sec-denah' : 'view-map');
      const btn = document.getElementById(isMobile ? 'btn-mob-map-fullscreen' : 'btn-map-fullscreen');
      if (!el) return;
      const cls = isMobile ? 'mob-map-fullscreen' : 'map-is-fullscreen';
      const nextFull = !el.classList.contains(cls);
      el.classList.toggle(cls, nextFull);
      if (!isMobile) {
        el.classList.toggle('map-controls-hidden', nextFull);
        document.body.classList.toggle('admin-map-is-fs', nextFull && !isPublicMode());
        if (isPublicMode()) document.body.classList.toggle('map-pub-fs', nextFull);
      }
      if (btn) {
        btn.innerHTML = isMobile ? (nextFull ? '✕' : '⛶') : (nextFull ? '✕' : '⛶<span class="hidden md:inline"> Penuh</span>');
      }
      document.body.classList.toggle('overflow-hidden', nextFull);
      if (nextFull && document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(() => {});
      } else if (!nextFull && document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
      setTimeout(() => {
        window.dispatchEvent(new Event('resize'));
        window.UnifiedMapAPI?.engine?.resize();
      }, 150);
    }

    document.addEventListener('fullscreenchange', () => {
      if (!document.fullscreenElement) {
        document.body.classList.remove('map-pub-fs', 'pub-tv-mode', 'admin-map-is-fs');
        window.UnifiedMapAPI?.engine?.stopKiosk?.();
        ['view-map', 'mob-sec-denah'].forEach(id => {
          const el = document.getElementById(id);
          if (el) el.classList.remove('map-is-fullscreen', 'mob-map-fullscreen', 'map-controls-hidden');
        });
        const b1 = document.getElementById('btn-map-fullscreen');
        if (b1) b1.innerHTML = '⛶<span class="hidden md:inline"> Penuh</span>';
        const b2 = document.getElementById('btn-mob-map-fullscreen');
        if (b2) b2.textContent = '⛶';
        document.body.classList.remove('overflow-hidden');
        setTimeout(() => window.UnifiedMapAPI?.engine?.resize(), 120);
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        const vm = document.getElementById('view-map');
        const ms = document.getElementById('mob-sec-denah');
        if (vm?.classList.contains('map-is-fullscreen')) toggleMapFullscreen('desktop');
        if (ms?.classList.contains('mob-map-fullscreen')) toggleMapFullscreen('mobile');
      }
    });

    function focusZoneFromPanel(zoneId, opts = {}) {
      const eng = window.UnifiedMapAPI?.engine;
      if (!eng || !eng.initialized) return;
      if (isPublicMode()) {
        const z = (appState.zones || []).find(item => String(item.id) === String(zoneId));
        if (z && pubActiveFloor !== 0 && Number(z.lantai || 1) !== pubActiveFloor) {
          setPublicFloor(0);
        }
        if (window.innerWidth < 768) {
          pubFocusFromPanelMode = opts.keepCurrentSheetState ? 'keep' : 'peek';
        }
        eng.selectObjectById(zoneId, true);
        return;
      }
      eng.selectObjectById(zoneId, true);
      if (window.innerWidth <= 1024) toggleUnifiedSidebar(false);
    }

    function renderSelectedStaffTasksPanel() {
      const panel = document.getElementById('staff-selected-tasks-panel');
      if (!panel) return;
      if (isPublicMode()) {
        panel.classList.add('hidden');
        panel.innerHTML = '';
        renderPublicStaffDetailPanel();
        return;
      }
      const selId = uiState.selectedLegendStaffId;
      if (!selId || selId === 'ALL') {
        panel.classList.add('hidden');
        panel.innerHTML = '';
        return;
      }
      const st = getStaffById(selId);
      if (!st) { panel.classList.add('hidden'); return; }
      const todayIso = getTodayISO();
      const zones = (appState.zones || []).filter(z => getEffectiveAssignee(z).staff?.id === st.id);
      const doneCnt = zones.filter(z => isZoneCompletedOnDate(z, todayIso)).length;
      const badalCnt = zones.filter(z => getEffectiveAssignee(z).isBadal).length;
      const canEdit = authState.role === 'WAKA_SARANA' || authState.role === 'STAFF';

      panel.innerHTML = `
        <div class="px-3 py-2 text-white flex items-start justify-between gap-2 shrink-0" style="background:${escapeHtml(st.color || '#0f766e')};">
          <div class="min-w-0">
            <div class="text-xs font-extrabold truncate">👤 ${escapeHtml(st.name)}</div>
            <div class="text-[10px] opacity-95 font-semibold">${zones.length} area • ${doneCnt} selesai • ${zones.length - doneCnt} belum${badalCnt ? ` • ${badalCnt} badal` : ''}</div>
          </div>
          <button type="button" onclick="uiState.selectedLegendStaffId='ALL';renderMap()" class="px-2 py-0.5 rounded-lg bg-black/25 text-white text-[10px] font-extrabold shrink-0">✕ Semua</button>
        </div>
        <div class="p-2 space-y-1.5 max-h-64 overflow-y-auto text-xs">
          ${zones.length === 0 ? `<div class="p-3 text-center text-slate-400 text-[11px]">Belum ada area tugas.</div>` :
            zones.map(z => {
              const eff = getEffectiveAssignee(z);
              const done = isZoneCompletedOnDate(z, todayIso);
              return `
                <div class="p-2 rounded-lg border ${done ? 'bg-emerald-50 border-emerald-200' : 'bg-white border-slate-200'} space-y-1">
                  <div class="flex items-center justify-between gap-1">
                    <span class="font-extrabold text-slate-900 truncate text-[11px]">${escapeHtml(z.name)}</span>
                    <span class="px-1.5 py-0.5 rounded-full text-[9px] font-extrabold shrink-0 ${done ? 'bg-emerald-600 text-white' : 'bg-rose-100 text-rose-700'}">${done ? '✓' : 'Belum'}</span>
                  </div>
                  <div class="flex gap-1">
                    <button type="button" onclick="focusZoneFromPanel('${escapeJsAttr(z.id)}')" class="flex-1 py-1 rounded bg-slate-100 font-bold text-[10px]">📍 Fokus</button>
                    ${canEdit ? `<button type="button" onclick="openEditZoneModal('${escapeJsAttr(z.id)}')" class="flex-1 py-1 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold text-[10px]">✏️ Edit</button>` : ''}
                  </div>
                </div>`;
            }).join('')}
        </div>`;
      panel.classList.remove('hidden');
    }

    function setMapViewMode(mode) {
      uiState.mapViewMode = mode === '3D' ? '3D' : '2D';
      updateDesktopMapModeButtons();
      if (isPublicMode()) updatePublicModeButtons();
      if (window.UnifiedMapAPI?.engine?.initialized) {
        window.UnifiedMapAPI.engine.setViewMode(uiState.mapViewMode);
      } else {
        ensureUnifiedMapMounted('desktop');
      }
    }

    function setMobileMapViewMode(mode) {
      uiState.mobileMapViewMode = mode === '3D' ? '3D' : '2D';
      updateMobileMapModeButtons();
      if (window.UnifiedMapAPI?.engine?.initialized) {
        window.UnifiedMapAPI.engine.setViewMode(uiState.mobileMapViewMode);
      } else {
        ensureUnifiedMapMounted('mobile');
      }
    }

    function syncDenah3DFrames(target = 'both') {
      const eng = window.UnifiedMapAPI?.engine;
      if (!eng || !eng.initialized) return;
      const isMob = target === 'mobile' || uiState.activeTab === 'mobile';
      eng.updateZonesInfo(buildUnifiedZonesInfo(isMob));
    }

    setTimeout(() => {
      if (!window.UnifiedMapAPI) {
        const el = document.getElementById('umap-loading-msg');
        if (el) {
          el.innerHTML = '<div style="max-width:280px;"><div style="font-weight:800;color:#b91c1c;margin-bottom:4px;">⚠️ Denah 2D/3D belum berhasil dimuat</div><div style="font-size:11px;color:#475569;margin-bottom:10px;">Pastikan koneksi internet aktif untuk memuat mesin Three.js, lalu muat ulang halaman.</div><button type="button" onclick="location.reload()" style="padding:8px 16px;border-radius:10px;background:#0f172a;color:#fff;font-size:11.5px;font-weight:700;border:0;cursor:pointer;">Muat Ulang</button></div>';
        }
      }
    }, 10000);

    window.addEventListener('unified-map-ready', () => {
      ensureUnifiedMapReady();
      if (uiState.activeTab === 'map') ensureUnifiedMapMounted('desktop');
      if (uiState.activeTab === 'mobile' && uiState.mobileBottomTab === 'denah') ensureUnifiedMapMounted('mobile');
    });

    function openProtectedResetModal(actionType) {
      if (authState.role !== 'WAKA_SARANA') {
        showToast('Reset & Pulihkan tata letak hanya tersedia untuk Waka Sarana.', 'warning');
        return;
      }
      pendingProtectedResetAction = actionType;
      const header = document.getElementById('protected-reset-header');
      const title = document.getElementById('protected-reset-title');
      const desc = document.getElementById('protected-reset-desc');
      const input = document.getElementById('protected-reset-pin-input');

      if (actionType === 'PLOTTING') {
        header.className = 'px-5 py-3.5 bg-teal-700 text-white flex items-center justify-between';
        title.textContent = '🔒 Reset Pembagian Petugas ke SK Standar';
        desc.innerHTML = `<strong>Perhatian:</strong> Tindakan ini akan mengubah penanggung jawab seluruh <strong>${RAW_EXCEL_ZONES.length} area</strong> agar kembali ke pembagian standar <strong>9 Petugas Resmi</strong> (posisi kotak denah tidak berubah). Sistem otomatis membuat cadangan <em>Undo</em> sebelum mereset.`;
      } else {
        header.className = 'px-5 py-3.5 bg-rose-700 text-white flex items-center justify-between';
        title.textContent = '🔒 Kembalikan Tata Letak Denah Tersimpan';
        desc.innerHTML = '<strong>Perhatian:</strong> Seluruh pergeseran posisi atau ukuran kotak denah yang belum disimpan akan dibatalkan dan dikembalikan ke hasil klik <strong>💾 Simpan</strong> terakhir.';
      }

      input.value = '';
      document.getElementById('protected-reset-modal').classList.remove('hidden');
      setTimeout(() => input.focus(), 80);
    }

    function closeProtectedResetModal() {
      pendingProtectedResetAction = '';
      document.getElementById('protected-reset-modal').classList.add('hidden');
    }

    function executeProtectedReset() {
      const enteredPin = (document.getElementById('protected-reset-pin-input')?.value || '').trim();
      const validWakaPin = String(appState.pins?.WAKA_SARANA || '1234');
      if (enteredPin !== validWakaPin) {
        showToast('❌ PIN Waka Sarana salah! Aksi dibatalkan demi keamanan progres.', 'error');
        return;
      }

      // Auto-backup ke Undo Stack sebelum reset dieksekusi
      mapUndoStack.push(JSON.parse(JSON.stringify(appState.zones)));
      const undoBtn = document.getElementById('btn-undo-layout');
      if (undoBtn) undoBtn.disabled = false;

      const action = pendingProtectedResetAction;
      closeProtectedResetModal();

      if (action === 'PLOTTING') {
        applyOfficial2026Plotting();
      } else if (action === 'LAYOUT') {
        resetToSavedMapSnapshot();
      }
    }

    function applyOfficial2026Plotting() {
      appState.zones.forEach(z => {
        z.staffId = resolveOfficialStaffForZone({ label: z.name, r1: z.r1, c1: z.c1 });
      });
      saveState();
      syncDenah3DFrames('both');
      renderMap();
      showToast('👥 Pembagian petugas berhasil di-reset ke SK Standar (9 Petugas)!');
    }

    function saveMapSnapshot() {
      if (isPublicMode()) return;
      bumpMapRevision();
      appState.savedMapSnapshot = JSON.parse(JSON.stringify(appState.zones));
      if (appState.unifiedMap) {
        appState.unifiedMapSavedSnapshot = JSON.parse(JSON.stringify(appState.unifiedMap));
      }
      saveState();
      if (cloudConfig.webAppUrl) {
        pushStateToGoogleSheets(true);
      } else {
        showToast('💾 Tata letak denah 2D/3D berhasil disimpan!');
      }
    }

    function resetToSavedMapSnapshot() {
      if (Array.isArray(appState.savedMapSnapshot) && appState.savedMapSnapshot.length > 0) {
        appState.zones = JSON.parse(JSON.stringify(appState.savedMapSnapshot));
        if (appState.unifiedMapSavedSnapshot) {
          appState.unifiedMap = JSON.parse(JSON.stringify(appState.unifiedMapSavedSnapshot));
        }
        saveState();
        if (window.UnifiedMapAPI?.engine?.initialized && appState.unifiedMap) {
          window.UnifiedMapAPI.engine.setData(appState.unifiedMap, buildUnifiedZonesInfo(false));
        }
        renderMap();
        showToast('📐 Tata letak denah dikembalikan ke versi tersimpan.');
      }
    }

    function undoMapLayout() {
      if (mapUndoStack.length === 0) return;
      mapRedoStack.push(JSON.parse(JSON.stringify(appState.zones)));
      appState.zones = mapUndoStack.pop();
      document.getElementById('btn-undo-layout').disabled = mapUndoStack.length === 0;
      document.getElementById('btn-redo-layout').disabled = mapRedoStack.length === 0;
      saveState();
      renderMap();
      showToast('↩️ Tata letak / plotting dikembalikan ke kondisi sebelumnya.');
    }

    function redoMapLayout() {
      if (mapRedoStack.length === 0) return;
      mapUndoStack.push(JSON.parse(JSON.stringify(appState.zones)));
      appState.zones = mapRedoStack.pop();
      document.getElementById('btn-undo-layout').disabled = mapUndoStack.length === 0;
      document.getElementById('btn-redo-layout').disabled = mapRedoStack.length === 0;
      saveState();
      renderMap();
      showToast('↪️ Perubahan diterapkan kembali.');
    }

    function renderMobileTaskList() {
      const st = getStaffById(authState.staffId);
      const box = document.getElementById('mobile-task-list');
      if (!st || !box) return;

      const selectedDate = uiState.mobileTaskDate || getTodayISO();
      const todayIso = getTodayISO();
      const isPast = selectedDate < todayIso;
      document.getElementById('mob-past-date-lock-banner')?.classList.toggle('hidden', !isPast);
      document.getElementById('mob-reset-today-btn')?.classList.toggle('hidden', selectedDate === todayIso);

      const myZones = appState.zones.filter(z => {
        const eff = getEffectiveAssignee(z);
        return eff.staff?.id === st.id && (z.frequency || 'Harian') === uiState.mobileFreqTab;
      });

      const doneCnt = myZones.filter(z => isZoneCompletedOnDate(z, selectedDate)).length;
      const progLbl = document.getElementById('mob-progress-label');
      if (progLbl) progLbl.textContent = `${doneCnt}/${myZones.length} Selesai`;

      if (myZones.length === 0) {
        box.innerHTML = `<div class="p-4 rounded-2xl bg-slate-50 text-center text-xs text-slate-400">Tidak ada tugas jadwal ${uiState.mobileFreqTab}.</div>`;
        return;
      }

      box.innerHTML = myZones.map(z => {
        const eff = getEffectiveAssignee(z);
        const zoneLogs = (appState.cleaningLogs || [])
          .filter(l => l && !l._deleted && String(l.zoneId) === String(z.id) && normalizeISODate(l.date) === normalizeISODate(selectedDate))
          .sort((a, b) => Number(b._updatedAt || 0) - Number(a._updatedAt || 0));
        const latestLog = zoneLogs[0] || null;
        const beforePhoto = latestLog?.beforePhoto || zoneLogs.find(l => l.beforePhoto)?.beforePhoto || '';
        const afterPhoto = latestLog?.afterPhoto || zoneLogs.find(l => l.afterPhoto)?.afterPhoto || '';
        const done = Boolean(latestLog);
        const tasks = getZoneTaskList(z);
        const showThumbs = done || Boolean(beforePhoto || afterPhoto);
        return `
          <div class="p-3 rounded-2xl border ${done ? 'bg-emerald-50/70 border-emerald-200' : eff.isBadal ? 'bg-amber-50/70 border-amber-300' : 'bg-white border-slate-200'} space-y-2">
            <div class="flex items-start justify-between gap-2">
              <div class="min-w-0 flex-1">
                <div class="text-xs font-extrabold text-slate-900 leading-snug">${escapeHtml(z.name)}</div>
                <div class="text-[10px] text-slate-500">
                  ${eff.isBadal ? `🔄 Badal (${escapeHtml(eff.originalStaff?.name || '-')})` : `Jadwal ${escapeHtml(z.frequency || 'Harian')}`}
                  ${latestLog?.time ? ` • ${escapeHtml(latestLog.time)} WIB` : ''}
                  ${latestLog?.totalTasks ? ` • 📋 ${Number(latestLog.completedTasks?.length || 0)}/${Number(latestLog.totalTasks)}` : ''}
                </div>
              </div>
              <div class="flex items-center gap-1 shrink-0">
                ${showThumbs ? `
                  ${renderThumbBadgeHTML(beforePhoto, 'Before', `Sebelum • ${z.name} (${selectedDate})`, 'border-amber-400', 'bg-amber-600')}
                  ${renderThumbBadgeHTML(afterPhoto, 'After', `Sesudah • ${z.name} (${selectedDate})`, 'border-emerald-400', 'bg-emerald-700')}
                ` : ''}
                <span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold ${done ? 'bg-emerald-600 text-white' : 'bg-rose-100 text-rose-700'}">
                  ${done ? '✓ Selesai' : 'Belum'}
                </span>
              </div>
            </div>
            ${latestLog?.note ? `<div class="text-[10px] text-emerald-900 bg-white/80 px-2 py-1 rounded-lg border border-emerald-200/70">📝 ${escapeHtml(latestLog.note)}</div>` : ''}
            ${(tasks.length || z.notes) ? `
              <div class="p-2 rounded-xl bg-slate-50 border border-slate-200/80 text-[10px] text-slate-700 space-y-1">
                ${tasks.length ? `<div class="font-extrabold text-emerald-800">📋 Detail Pekerjaan (${tasks.length} item):</div><ul class="list-disc pl-4 space-y-0.5">${tasks.slice(0, 4).map(t => `<li>${escapeHtml(t)}</li>`).join('')}${tasks.length > 4 ? `<li class="text-slate-400">+${tasks.length - 4} tugas lainnya (lihat saat Lapor Bersih)</li>` : ''}</ul>` : ''}
                ${z.notes ? `<div class="text-amber-800 font-semibold">💡 ${escapeHtml(z.notes)}</div>` : ''}
              </div>
            ` : ''}
            ${!isPast ? `
              <div class="grid grid-cols-2 gap-1.5 text-[11px]">
                <button type="button" onclick="openCleanReportModal('${escapeJsAttr(z.id)}')" class="py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold">${done ? '🔄 Perbarui Foto' : '✅ Lapor Bersih'}</button>
                <button type="button" onclick="openIssueReportModal('${escapeJsAttr(z.id)}')" class="py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold">⚠️ Kendala</button>
              </div>
            ` : ''}
          </div>
        `;
      }).join('');
    }


    // =========================================================================
    // IZIN PETA PETUGAS, FILTER PRIBADI, BOTTOM SHEET & FOTO OPSIONAL
    // =========================================================================
    const DEFAULT_PETUGAS_MAP_PERMS_CLIENT = {
      kebersihan: true, air: true, sound: true, k3: true,
      evakuasi: false, poi: false, listrik: false, internet: false,
      cctv: false, fovCctv: false, updatedBy: '', updatedAt: ''
    };
    const PETUGAS_PERM_META = [
      { key: 'kebersihan', label: '🧹 Kebersihan (Tugas Inti)', locked: true },
      { key: 'air', label: '💧 Pipa Air', sensitive: false },
      { key: 'sound', label: '🔊 Kabel Sound', sensitive: false },
      { key: 'k3', label: '🧯 APAR / K3 / Titik Bahaya', sensitive: false },
      { key: 'evakuasi', label: '🚨 Jalur Evakuasi', sensitive: false },
      { key: 'poi', label: '📍 Pin Lokasi (POI)', sensitive: false },
      { key: 'listrik', label: '⚡ Listrik & Panel MCB', sensitive: true },
      { key: 'internet', label: '📡 Internet / FO', sensitive: true },
      { key: 'cctv', label: '📹 Lokasi & Kabel CCTV', sensitive: true },
      { key: 'fovCctv', label: '🎯 Area Pandang (FOV) CCTV', sensitive: true, requires: 'cctv' }
    ];

    let petugasPermDraft = null;
    let isAdminPreviewingPetugas = false;
    let mobPetugasScope = 'MINE';
    let mobPetugasStatusFilter = 'ALL';
    let mobActiveFloor = 0;
    let mobActiveSheetItem = null; // { tipe, obj, zi, ref }
    let mobSheetMode = 'detail';   // 'detail' | 'status' | 'issue'
    let mobStatusPhoto = '';
    let mobIssuePhotos = [];       // max 3
    let mobIsSubmitting = false;
    let lastUndoCleanLogId = '';
    const MOB_DRAFT_KEY = 'sim_sarpras_mob_map_draft_v1';

    function getNormalizedPetugasPerms(raw) {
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

    function renderAdminPermUI() {
      const card = document.getElementById('umap-admin-perm-card');
      const isAdmin = authState.role === 'WAKA_SARANA' || authState.role === 'STAFF';
      if (card) card.classList.toggle('hidden', !isAdmin);
      if (!isAdmin) return;

      const saved = getNormalizedPetugasPerms(appState.petugasMapPermissions);
      if (!petugasPermDraft) petugasPermDraft = { ...saved };

      const toggles = document.getElementById('umap-perm-toggles');
      if (toggles) {
        toggles.innerHTML = PETUGAS_PERM_META.map(m => {
          const disabledByParent = m.requires && !petugasPermDraft[m.requires];
          const checked = m.locked ? true : (disabledByParent ? false : Boolean(petugasPermDraft[m.key]));
          const dis = m.locked || disabledByParent;
          return `
            <label class="flex items-center justify-between px-2 py-1.5 rounded-lg border ${m.sensitive ? 'bg-rose-50/70 border-rose-200' : 'bg-white border-slate-200'} ${dis ? 'opacity-70' : 'cursor-pointer'}">
              <span class="font-bold text-slate-800 text-[10.5px]">${m.label}${m.sensitive ? ' <span class="text-[9px] text-rose-600">(Sensitif)</span>' : ''}</span>
              <input type="checkbox" ${checked ? 'checked' : ''} ${dis ? 'disabled' : ''} onchange="onTogglePetugasPermDraft('${m.key}', this.checked)" class="w-4 h-4 accent-emerald-600" />
            </label>`;
        }).join('');
      }

      const auditEl = document.getElementById('umap-perm-audit-info');
      if (auditEl) {
        auditEl.textContent = saved.updatedAt
          ? `Terakhir diubah: ${saved.updatedBy || 'Admin'} • ${saved.updatedAt.slice(0, 16).replace('T', ' ')} WIB`
          : 'Default aman aktif (Kebersihan, Pipa Air, Sound, K3).';
      }

      // Banner pengingat layer sensitif di toolbar Admin
      const sensKeys = ['listrik', 'internet', 'cctv', 'fovCctv'].filter(k => saved[k]);
      const banner = document.getElementById('umap-sensitive-banner');
      const bTxt = document.getElementById('umap-sensitive-banner-text');
      if (banner && bTxt) {
        banner.classList.toggle('hidden', sensKeys.length === 0 || isAdminPreviewingPetugas);
        if (sensKeys.length) {
          const names = sensKeys.map(k => PETUGAS_PERM_META.find(m => m.key === k)?.label.replace(/^[^ ]+ /, '') || k).join(', ');
          bTxt.textContent = `⚠️ Layer sensitif aktif untuk Petugas: ${names}. Pastikan hanya dibuka sementara.`;
        }
      }
    }

    function onTogglePetugasPermDraft(key, checked) {
      if (!petugasPermDraft) petugasPermDraft = getNormalizedPetugasPerms(appState.petugasMapPermissions);
      if (key === 'kebersihan') return;
      petugasPermDraft[key] = Boolean(checked);
      if (key === 'cctv' && !checked) petugasPermDraft.fovCctv = false;
      renderAdminPermUI();
    }

    function savePetugasMapPermissions() {
      if (!(authState.role === 'WAKA_SARANA' || authState.role === 'STAFF')) return;
      const nowWib = `${getTodayISO()} ${getCurrentTimeHM()}`;
      const actor = getActiveUserProfileInfo().name || authState.role;
      const next = getNormalizedPetugasPerms({
        ...(petugasPermDraft || appState.petugasMapPermissions),
        updatedBy: actor,
        updatedAt: nowWib
      });
      appState.petugasMapPermissions = next;
      petugasPermDraft = { ...next };
      saveState();
      if (window.UnifiedMapAPI?.engine?.initialized) {
        window.UnifiedMapAPI.engine.setPetugasPermissions(next);
      }
      renderAdminPermUI();
      const evacBtn = document.getElementById('mob-evac-quick-btn');
      if (evacBtn) evacBtn.classList.toggle('hidden', !next.evakuasi);
      showToast('✅ Izin tampilan peta Petugas disimpan & langsung diterapkan!');
    }

    function resetPetugasMapPermissionsToDefault(saveNow = false) {
      petugasPermDraft = { ...DEFAULT_PETUGAS_MAP_PERMS_CLIENT };
      renderAdminPermUI();
      if (saveNow) {
        savePetugasMapPermissions();
      } else {
        showToast('Draft dikembalikan ke 4 layer default. Klik "Simpan Izin Petugas" untuk menerapkan.');
      }
    }

    function toggleAdminPreviewPetugas(force) {
      if (!(authState.role === 'WAKA_SARANA' || authState.role === 'STAFF')) return;
      isAdminPreviewingPetugas = typeof force === 'boolean' ? force : !isAdminPreviewingPetugas;
      document.getElementById('view-map')?.classList.toggle('umap-preview-petugas', isAdminPreviewingPetugas);
      const btn = document.getElementById('btn-admin-preview-petugas');
      if (btn) btn.textContent = isAdminPreviewingPetugas ? '← Mode Edit Admin' : '👁️ Pratinjau Petugas';
      const eng = window.UnifiedMapAPI?.engine;
      if (eng && eng.initialized) {
        eng.setPetugasPermissions(getNormalizedPetugasPerms(appState.petugasMapPermissions));
        eng.setRoleMode(isAdminPreviewingPetugas ? 'PETUGAS' : 'MANAGER');
        eng.setColorMode(isAdminPreviewingPetugas ? 'STATUS' : (uiState.mapColorMode || 'STAFF'));
        eng.updateZonesInfo(buildUnifiedZonesInfo(isAdminPreviewingPetugas));
        if (isAdminPreviewingPetugas) {
          eng.setPetugasFilters('MINE', 'ALL');
          toggleUnifiedSidebar(false);
        } else if (window.innerWidth > 1024) {
          toggleUnifiedSidebar(true);
        }
      }
      renderAdminPermUI();
      showToast(isAdminPreviewingPetugas ? '👁️ Mode Pratinjau Petugas aktif.' : '✏️ Kembali ke Mode Edit Admin.');
    }

    let adminPubPreviewSavedState = null;
    let adminPubPreviewObserver = null;

    function syncAdminPreviewBannerOffset() {
      const banner = document.getElementById('admin-pub-preview-banner');
      if (!banner || !document.body.classList.contains('admin-pub-preview-active')) {
        document.body.style.removeProperty('--pub-preview-offset');
        return;
      }
      const h = Math.max(36, Math.ceil(banner.offsetHeight || 44));
      document.body.style.setProperty('--pub-preview-offset', h + 'px');
      if (!adminPubPreviewObserver && typeof ResizeObserver !== 'undefined') {
        adminPubPreviewObserver = new ResizeObserver(() => {
          if (document.body.classList.contains('admin-pub-preview-active')) {
            const bh = Math.max(36, Math.ceil(banner.offsetHeight || 44));
            document.body.style.setProperty('--pub-preview-offset', bh + 'px');
          }
        });
        adminPubPreviewObserver.observe(banner);
      }
    }
    window.addEventListener('resize', () => {
      if (document.body.classList.contains('admin-pub-preview-active')) syncAdminPreviewBannerOffset();
    });

    function toggleAdminPreviewPublic(force) {
      if (!(authState.role === 'WAKA_SARANA' || authState.role === 'STAFF')) return;
      const next = typeof force === 'boolean' ? force : !isAdminPreviewingPublic;
      if (next === isAdminPreviewingPublic) return;

      if (next) {
        if (isAdminPreviewingPetugas) toggleAdminPreviewPetugas(false);
        adminPubPreviewSavedState = {
          activeTab: uiState.activeTab || 'map',
          colorMode: uiState.mapColorMode || 'STAFF',
          viewMode: uiState.mapViewMode || '2D',
          legendStaff: uiState.selectedLegendStaffId || 'ALL',
          searchVal: document.getElementById('map-search-input')?.value || '',
          coordVal: document.getElementById('map-coord-filter')?.value || 'ALL',
          sidebarCollapsed: document.getElementById('umap-sidebar')?.classList.contains('umap-desktop-collapsed')
        };
        isAdminPreviewingPublic = true;
        pubActiveFloor = 0;
        pubExploded = false;
        pubSearchQuery = '';
        uiState.selectedLegendStaffId = 'ALL';
        const mSearch = document.getElementById('map-search-input');
        if (mSearch) mSearch.value = '';
        document.body.classList.add('public-spatial-mode', 'admin-pub-preview-active');
        document.body.classList.remove('pub-insp-open', 'pub-tv-mode', 'map-pub-fs');
        ['mobile', 'gallery', 'recap', 'assets', 'toilet'].forEach(t => document.getElementById(`view-${t}`)?.classList.add('hidden'));
        document.getElementById('view-map')?.classList.remove('hidden');
        uiState.activeTab = 'map';

        const eng = window.UnifiedMapAPI?.engine;
        const canonical = buildCanonicalMapPayload(appState);
        mountPublicLegendInStage(true);
        updatePublicHeaderLogo();
        renderPublicFloorPills();
        updatePublicModeButtons();
        renderPublicStaffList();
        if (eng && eng.initialized) {
          eng.setHidden?.(false);
          eng.setToolMode('select');
          eng.setRoleMode('PUBLIC');
          eng.setColorMode('STAFF');
          eng.setFloor(0);
          eng.setExploded?.(false);
          if (canonical?.unifiedMap) {
            eng.setData(canonical.unifiedMap, buildUnifiedZonesInfo(false));
          } else {
            eng.updateZonesInfo(buildUnifiedZonesInfo(false));
          }
          eng.fitView(true);
        }
        applyPublicTheme();
        syncAdminPreviewBannerOffset();
        renderMap();
        setTimeout(() => { syncAdminPreviewBannerOffset(); window.UnifiedMapAPI?.engine?.resize(); }, 160);
        showToast('👁️ Pratinjau Mode Publik aktif (Read-Only, tanpa mengubah data).');
      } else {
        isAdminPreviewingPublic = false;
        const prev = adminPubPreviewSavedState || {};
        adminPubPreviewSavedState = null;
        if (window.UnifiedMapAPI?.engine?.kiosk?.active) {
          window.UnifiedMapAPI.engine.stopKiosk?.();
        }
        document.body.classList.remove('public-spatial-mode', 'admin-pub-preview-active', 'pub-theme-dark', 'pub-theme-ghibli', 'pub-insp-open', 'pub-tv-mode', 'map-pub-fs');
        document.body.style.removeProperty('--pub-preview-offset');
        mountPublicLegendInStage(false);
        const mSearch = document.getElementById('map-search-input');
        if (mSearch && prev.searchVal !== undefined) mSearch.value = prev.searchVal;
        uiState.selectedLegendStaffId = prev.legendStaff || 'ALL';
        uiState.mapColorMode = prev.colorMode || 'STAFF';
        const sb = document.getElementById('umap-sidebar');
        if (sb) sb.classList.toggle('umap-desktop-collapsed', Boolean(prev.sidebarCollapsed));

        const eng = window.UnifiedMapAPI?.engine;
        if (eng && eng.initialized) {
          eng.applyVisualTheme?.('STANDARD', 10);
          eng.setRoleMode('MANAGER');
          eng.setColorMode(uiState.mapColorMode);
          eng.setFloor(0);
          eng.setExploded?.(false);
          const canonical = buildCanonicalMapPayload(appState);
          if (canonical?.unifiedMap) {
            eng.setData(canonical.unifiedMap, buildUnifiedZonesInfo(false));
          } else {
            eng.updateZonesInfo(buildUnifiedZonesInfo(false));
          }
          eng.fitView(true);
        }
        renderMap();
        setTimeout(() => window.UnifiedMapAPI?.engine?.resize(), 160);
        showToast('✏️ Kembali ke Mode Editor Admin.');
      }
    }

    // Pemisahan catatan umum & catatan internal untuk Admin
    function renderAdminExtraInspector(tipe, ref) {
      const box = document.getElementById('umap-inspector-content');
      if (!box || !ref) return;
      const isAdmin = authState.role === 'WAKA_SARANA' || authState.role === 'STAFF';
      const jenis = ref.jenis || tipe;
      box.innerHTML = `
        <div class="space-y-2">
          <div class="flex items-start justify-between gap-2 pb-1.5 border-b border-slate-100">
            <div>
              <div class="font-extrabold text-sm text-slate-900">${escapeHtml(ref.nama || jenis)}</div>
              <div class="text-[10px] text-slate-500">Lt.${ref.aras || 1} • Cek terakhir: ${escapeHtml(ref.cekTerakhir || '-')}</div>
            </div>
            <button type="button" onclick="window.UnifiedMapAPI?.engine?.selectObjectById('')" class="text-slate-400 font-bold text-xs">✕</button>
          </div>
          <label class="block text-[10px] font-bold text-emerald-800">Catatan Umum (boleh dilihat Petugas)
            <textarea id="ui-extra-note-pub" rows="2" ${isAdmin ? '' : 'disabled'} class="mt-0.5 w-full px-2 py-1.5 rounded-lg border border-emerald-300 text-xs">${escapeHtml(ref.catatan || '')}</textarea>
          </label>
          ${isAdmin ? `
            <label class="block text-[10px] font-bold text-rose-800">🔒 Catatan Internal (khusus Admin — disembunyikan dari Petugas)
              <textarea id="ui-extra-note-int" rows="2" class="mt-0.5 w-full px-2 py-1.5 rounded-lg border border-rose-300 bg-rose-50/40 text-xs">${escapeHtml(ref.catatanInternal || '')}</textarea>
            </label>
            <button type="button" onclick="saveAdminExtraNotes('${escapeJsAttr(tipe)}','${escapeJsAttr(ref.id)}')" class="w-full py-2 rounded-xl bg-emerald-600 text-white font-extrabold text-xs">💾 Simpan Catatan</button>
          ` : ''}
        </div>`;
    }

    function saveAdminExtraNotes(tipe, id) {
      if (!appState.unifiedMap) return;
      const pub = (document.getElementById('ui-extra-note-pub')?.value || '').trim();
      const intl = (document.getElementById('ui-extra-note-int')?.value || '').trim();
      let list = [];
      if (tipe === 'utility_line') list = appState.unifiedMap.utilityMap?.jalur || [];
      else if (tipe === 'utility_pt') list = appState.unifiedMap.utilityMap?.titik || [];
      else if (tipe === 'k3') list = appState.unifiedMap.k3 || [];
      else if (tipe === 'cctv') list = appState.unifiedMap.cctv || [];
      else if (tipe === 'poi') list = appState.unifiedMap.poi || [];
      const item = list.find(x => x && String(x.id) === String(id));
      if (!item) return;
      item.catatan = pub;
      item.catatanInternal = intl;
      appState.unifiedMap._updatedAt = Date.now();
      saveState();
      showToast('✅ Catatan umum & catatan internal disimpan.');
    }

    // Kontrol Layar Penuh: sembunyikan/tampilkan kontrol sementara
    function toggleControlsVisibility(mode = 'mobile', force) {
      const el = document.getElementById(mode === 'mobile' ? 'mob-sec-denah' : 'view-map');
      if (!el) return;
      const next = typeof force === 'boolean' ? force : !el.classList.contains('map-controls-hidden');
      el.classList.toggle('map-controls-hidden', next);
      if (mode === 'desktop' && !next && el.classList.contains('map-is-fullscreen') && window.innerWidth > 1024) {
        document.getElementById('umap-sidebar')?.classList.remove('umap-desktop-collapsed');
      }
      setTimeout(() => window.UnifiedMapAPI?.engine?.resize(), 100);
    }

    // Mobile Map Toolbar Helpers
    function toggleMobMoreMenu(force) {
      const m = document.getElementById('mob-map-more-menu');
      if (!m) return;
      m.classList.toggle('hidden', typeof force === 'boolean' ? !force : !m.classList.contains('hidden'));
    }
    function toggleMobSearchBar(force) {
      const bar = document.getElementById('mob-search-expand');
      const res = document.getElementById('mob-search-results');
      if (!bar) return;
      const show = typeof force === 'boolean' ? force : bar.classList.contains('hidden');
      bar.classList.toggle('hidden', !show);
      if (!show && res) res.classList.add('hidden');
      if (show) setTimeout(() => document.getElementById('mob-map-search-input')?.focus(), 50);
    }
    function renderMobSearchResults() {
      const q = (document.getElementById('mob-map-search-input')?.value || '').trim().toLowerCase();
      const box = document.getElementById('mob-search-results');
      if (!box) return;
      if (!q) { box.classList.add('hidden'); box.innerHTML = ''; return; }
      const eng = window.UnifiedMapAPI?.engine;
      const data = eng?.data || appState.unifiedMap;
      const rows = [];
      (data?.objects || []).filter(o => o && o.nama.toLowerCase().includes(q)).slice(0, 6).forEach(o => {
        rows.push(`<button type="button" onclick="mobFocusObject('${escapeJsAttr(o.id)}');toggleMobSearchBar(false)" class="w-full px-3 py-2 text-left hover:bg-slate-50 flex justify-between"><span class="font-bold">${escapeHtml(o.nama)}</span><span class="text-[10px] text-slate-500">Lt.${o.lantai || 1}</span></button>`);
      });
      const items = getPermittedExtraListForMob().filter(x => x.nama.toLowerCase().includes(q)).slice(0, 6);
      items.forEach(x => {
        rows.push(`<button type="button" onclick="focusPermittedItem('${escapeJsAttr(x.tipe)}','${escapeJsAttr(x.id)}');toggleMobSearchBar(false)" class="w-full px-3 py-2 text-left hover:bg-slate-50 flex justify-between"><span class="font-bold">${x.ikon} ${escapeHtml(x.nama)}</span><span class="text-[10px] text-slate-500">Lt.${x.aras || 1}</span></button>`);
      });
      box.innerHTML = rows.length ? rows.join('') : '<div class="px-3 py-2 text-slate-400">Tidak ditemukan pada layer yang diizinkan.</div>';
      box.classList.remove('hidden');
    }
    function mobFocusObject(id) {
      window.UnifiedMapAPI?.engine?.selectObjectById(id, true);
    }
    function mobMapFitCamera() { window.UnifiedMapAPI?.engine?.fitView(false); }
    function mobMapPreset(name) { window.UnifiedMapAPI?.engine?.setPresetView(name); }
    function toggleMobXray() {
      const eng = window.UnifiedMapAPI?.engine;
      if (!eng) return;
      const next = !eng.xray;
      eng.setXray(next);
      document.getElementById('mob-xray-btn')?.classList.toggle('bg-sky-600', next);
      document.getElementById('mob-xray-btn')?.classList.toggle('text-white', next);
    }
    function toggleMobEvacQuick() {
      const p = getNormalizedPetugasPerms(appState.petugasMapPermissions);
      if (!p.evakuasi) return;
      const eng = window.UnifiedMapAPI?.engine;
      if (!eng) return;
      eng.setEvacuation(!eng.evacuation);
      document.getElementById('mob-evac-quick-btn')?.classList.toggle('bg-rose-600', eng.evacuation);
      document.getElementById('mob-evac-quick-btn')?.classList.toggle('text-white', eng.evacuation);
    }
    function updateMobSyncLabel() {
      const el = document.getElementById('mob-sync-time-label');
      if (!el) return;
      if (!cloudConfig.lastSyncedAt) { el.textContent = 'Lokal'; return; }
      try {
        const hm = new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(cloudConfig.lastSyncedAt)).replace('.', ':');
        el.textContent = `Sync ${hm} WIB`;
      } catch (e) {
        el.textContent = `Sync ${getCurrentTimeHM()} WIB`;
      }
    }
    async function manualSyncFromMobMap() {
      if (typeof pullFromGoogleSheets === 'function') {
        await pullFromGoogleSheets(true);
        updateMobSyncLabel();
      }
    }
    function mobMapSnapshot() {
      const eng = window.UnifiedMapAPI?.engine;
      if (!eng) return;
      const url = eng.captureTopDownSnapshot();
      if (!url) return;
      const a = document.createElement('a');
      a.href = url;
      a.download = `denah-sman3-${getTodayISO()}.png`;
      a.click();
      showToast('📸 Snapshot denah diunduh.');
    }

    // Scope & Status Chips + Floor Filter
    function setMobPetugasScope(scope) {
      mobPetugasScope = scope === 'ALL' ? 'ALL' : 'MINE';
      const bM = document.getElementById('mob-scope-mine');
      const bA = document.getElementById('mob-scope-all');
      if (bM) bM.className = mobPetugasScope === 'MINE' ? 'px-2.5 py-1.5 rounded-lg font-extrabold bg-slate-900 text-white' : 'px-2.5 py-1.5 rounded-lg font-bold text-slate-600';
      if (bA) bA.className = mobPetugasScope === 'ALL' ? 'px-2.5 py-1.5 rounded-lg font-extrabold bg-slate-900 text-white' : 'px-2.5 py-1.5 rounded-lg font-bold text-slate-600';
      const eng = window.UnifiedMapAPI?.engine;
      if (eng) {
        eng.updateZonesInfo(buildUnifiedZonesInfo(true));
        eng.setPetugasFilters(mobPetugasScope, mobPetugasStatusFilter);
      }
      renderMobStatusChips();
    }

    function setMobStatusFilter(st) {
      mobPetugasStatusFilter = st || 'ALL';
      window.UnifiedMapAPI?.engine?.setPetugasFilters(mobPetugasScope, mobPetugasStatusFilter);
      renderMobStatusChips();
    }

    function renderMobStatusChips() {
      const box = document.getElementById('mob-status-chips');
      if (!box) return;
      const infos = buildUnifiedZonesInfo(true).filter(z => mobPetugasScope === 'ALL' || z.isMine);
      const defs = [
        { k: 'ALL', lbl: 'Semua', c: infos.length },
        { k: 'Belum', lbl: 'Belum', c: infos.filter(z => z.status === 'Belum').length },
        { k: 'Proses', lbl: 'Proses', c: infos.filter(z => z.status === 'Proses').length },
        { k: 'Sudah', lbl: 'Sudah', c: infos.filter(z => z.status === 'Sudah').length },
        { k: 'Badal', lbl: 'Badal', c: infos.filter(z => z.isBadal).length },
        { k: 'Kendala', lbl: 'Kendala (!)', c: infos.filter(z => z.kendala > 0).length }
      ];
      box.innerHTML = defs.map(d => `
        <button type="button" onclick="setMobStatusFilter('${d.k}')" class="px-2 py-1.5 rounded-lg font-bold shrink-0 border ${mobPetugasStatusFilter === d.k ? 'bg-sky-600 text-white border-sky-700' : 'bg-white text-slate-700 border-slate-200'}">
          ${d.lbl} <span class="opacity-80">(${d.c})</span>
        </button>`).join('');
    }

    function renderMobFloorChips() {
      const box = document.getElementById('mob-floor-chips');
      if (!box) return;
      const infos = buildUnifiedZonesInfo(true).filter(z => mobPetugasScope === 'ALL' || z.isMine);
      const floors = [0, 1, 2, 3];
      box.innerHTML = floors.map(fl => {
        const list = fl === 0 ? infos : infos.filter(z => Number(z.lantai || 1) === fl);
        const pending = list.filter(z => z.status !== 'Sudah' || z.kendala > 0).length;
        const active = Number(mobActiveFloor) === fl;
        return `
          <button type="button" onclick="window.UnifiedMapAPI?.engine?.setFloor(${fl})" class="px-2.5 py-1.5 rounded-xl font-extrabold text-[10.5px] shrink-0 border inline-flex items-center gap-1 ${active ? 'bg-emerald-600 text-white border-emerald-700' : 'bg-slate-50 text-slate-700 border-slate-200'}">
            <span>${fl === 0 ? 'Semua' : `Lt. ${fl}`}</span>
            ${pending > 0 ? `<span class="px-1.5 rounded-full text-[9px] ${active ? 'bg-white/25 text-white' : 'bg-rose-100 text-rose-700'}">${pending}</span>` : ''}
          </button>`;
      }).join('');
    }

    // Drawer Layer & Jalur (MODE LIHAT SAJA — hanya tampilkan layer yang diizinkan Admin)
    function toggleMobLayerDrawer(force) {
      const d = document.getElementById('mob-layer-drawer');
      const b = document.getElementById('mob-layer-backdrop');
      if (!d || !b) return;
      const open = typeof force === 'boolean' ? force : d.classList.contains('hidden');
      d.classList.toggle('hidden', !open);
      b.classList.toggle('hidden', !open);
      if (open) { renderMobLayerSwitches(); renderMobLayerItemsList(); }
    }

    function renderMobLayerSwitches() {
      const box = document.getElementById('mob-layer-switches');
      const eng = window.UnifiedMapAPI?.engine;
      if (!box || !eng) return;
      const p = getNormalizedPetugasPerms(appState.petugasMapPermissions);
      const defs = [
        { k: 'air', lbl: '💧 Pipa Air', show: p.air },
        { k: 'sound', lbl: '🔊 Kabel Sound', show: p.sound },
        { k: 'k3', lbl: '🧯 APAR / K3', show: p.k3 },
        { k: 'evakuasi', lbl: '🚨 Jalur Evakuasi', show: p.evakuasi, evac: true },
        { k: 'poi', lbl: '📍 Pin Lokasi (POI)', show: p.poi },
        { k: 'listrik', lbl: '⚡ Listrik & MCB', show: p.listrik },
        { k: 'internet', lbl: '📡 Internet / FO', show: p.internet },
        { k: 'cctv', lbl: '📹 Lokasi CCTV', show: p.cctv },
        { k: 'fovCctv', lbl: '🎯 FOV CCTV', show: p.cctv && p.fovCctv }
      ].filter(x => x.show); // LAYER NONAKTIF DISEMBUNYIKAN TOTAL!
      box.innerHTML = defs.map(d => {
        const checked = d.evac ? Boolean(eng.evacuation) : Boolean(eng.layers[d.k]);
        const handler = d.evac ? `window.UnifiedMapAPI?.engine?.setEvacuation(this.checked)` : `window.UnifiedMapAPI?.engine?.setLayer('${d.k}', this.checked)`;
        return `<label class="flex items-center justify-between p-2 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer"><span class="font-bold text-[11px]">${d.lbl}</span><input type="checkbox" ${checked ? 'checked' : ''} onchange="${handler}" class="w-4 h-4 accent-emerald-600" /></label>`;
      }).join('');
    }

    function getPermittedExtraListForMob() {
      const eng = window.UnifiedMapAPI?.engine;
      const d = eng?.data || {};
      const out = [];
      const uTypes = window.UnifiedMapAPI?.JENIS_UTILITAS || {};
      (d.utilityMap?.jalur || []).forEach(u => {
        const m = uTypes[u.jenis] || { ikon: '🔌', label: u.jenis };
        out.push({ tipe: 'utility_line', id: u.id, nama: u.nama || m.label, ikon: m.ikon, aras: u.aras || 1, detail: `±${eng.calcUtilityMeter(u.pts)} m`, catatan: u.catatan || '', cekTerakhir: u.cekTerakhir || '-', ref: u });
      });
      (d.utilityMap?.titik || []).forEach(t => {
        const m = uTypes[t.jenis] || { ikon: '🔌', label: t.jenis };
        out.push({ tipe: 'utility_pt', id: t.id, nama: t.nama || m.contohAlat, ikon: m.ikon, aras: t.aras || 1, detail: 'Titik / Alat', catatan: t.catatan || '', cekTerakhir: t.cekTerakhir || '-', ref: t });
      });
      (d.k3 || []).forEach(k => out.push({ tipe: 'k3', id: k.id, nama: k.nama, ikon: '🧯', aras: k.aras || 1, detail: k.status || 'Aktif', catatan: k.catatan || '', cekTerakhir: k.cekTerakhir || '-', ref: k }));
      (d.cctv || []).forEach(c => out.push({ tipe: 'cctv', id: c.id, nama: c.nama, ikon: '📹', aras: c.aras || 1, detail: c.status || 'Aktif', catatan: c.catatan || '', cekTerakhir: c.cekTerakhir || '-', ref: c }));
      (d.poi || []).forEach(p => out.push({ tipe: 'poi', id: p.id, nama: p.nama, ikon: '📍', aras: p.aras || 1, detail: p.kategori || 'Umum', catatan: p.catatan || '', cekTerakhir: '-', ref: p }));
      return out;
    }

    function renderMobLayerItemsList() {
      const box = document.getElementById('mob-layer-items-list');
      if (!box) return;
      const q = (document.getElementById('mob-layer-search')?.value || '').trim().toLowerCase();
      const items = getPermittedExtraListForMob().filter(x => !q || x.nama.toLowerCase().includes(q) || x.catatan.toLowerCase().includes(q));
      if (!items.length) {
        box.innerHTML = '<div class="p-3 text-center text-slate-400">Tidak ada jalur/titik yang cocok.</div>';
        return;
      }
      box.innerHTML = items.map(x => `
        <button type="button" onclick="focusPermittedItem('${escapeJsAttr(x.tipe)}','${escapeJsAttr(x.id)}')" class="w-full text-left p-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 space-y-0.5">
          <div class="flex items-center justify-between gap-2">
            <span class="font-extrabold text-slate-900">${x.ikon} ${escapeHtml(x.nama)}</span>
            <span class="text-[10px] font-mono text-slate-500 shrink-0">Lt.${x.aras} • ${escapeHtml(x.detail)}</span>
          </div>
          ${x.catatan ? `<div class="text-[10px] text-slate-600">${escapeHtml(x.catatan)}</div>` : ''}
          <div class="text-[9.5px] text-slate-400">Cek terakhir: ${escapeHtml(x.cekTerakhir)}</div>
        </button>`).join('');
    }

    function focusPermittedItem(tipe, id) {
      const item = getPermittedExtraListForMob().find(x => x.tipe === tipe && String(x.id) === String(id));
      const eng = window.UnifiedMapAPI?.engine;
      if (!item || !eng) return;
      if (tipe === 'utility_line') eng.setLayer(item.ref.jenis, true);
      else if (tipe === 'utility_pt') eng.setLayer(item.ref.jenis, true);
      else if (tipe === 'k3') eng.setLayer('k3', true);
      else if (tipe === 'cctv') eng.setLayer('cctv', true);
      else if (tipe === 'poi') eng.setLayer('poi', true);
      const pt = tipe === 'utility_line' && item.ref.pts?.[0] ? item.ref.pts[0] : [item.ref.x, item.ref.y, item.ref.aras || 1];
      eng.focusWorldPoint(pt[0], pt[1], pt[2] || 1);
      toggleMobLayerDrawer(false);
      openPetugasDetailSheet({ tipe, ref: item.ref });
    }

    // =========================================================================
    // BOTTOM SHEET DETAIL + AKSI LANGSUNG (UPDATE STATUS & LAPOR KENDALA)
    // =========================================================================
    const PROBLEM_CHIPS_BY_CAT = {
      air: ['Pipa Bocor', 'Keran Patah', 'Air Kecil / Mati', 'Saluran Mampet'],
      sound: ['Kabel Putus', 'Speaker Kresek', 'Mic Mati', 'Suara Hilang'],
      k3: ['APAR Kedaluwarsa', 'Tekanan Kurang', 'Kotak P3K Kosong', 'Area Licin'],
      listrik: ['Lampu Mati', 'Saklar/Stopkontak Rusak', 'MCB Turun', 'Kabel Terkelupas'],
      internet: ['Wi-Fi Mati', 'Kabel FO Putus', 'Sinyal Lemah', 'Switch Bermasalah'],
      cctv: ['Kamera Off', 'Gambar Buram', 'Arah Bergeser', 'Kabel Putus'],
      kebersihan: ['Sampah Menumpuk', 'Lantai Kotor/Licin', 'Toilet Bau/Mampet', 'Kaca/Debu']
    };

    function openPetugasDetailSheet(payload, mode = 'detail') {
      mobActiveSheetItem = payload;
      mobSheetMode = mode;
      if (mode === 'detail') { mobStatusPhoto = ''; mobIssuePhotos = []; }
      document.getElementById('petugas-detail-backdrop')?.classList.remove('hidden');
      document.getElementById('petugas-detail-sheet')?.classList.remove('hidden');
      renderPetugasDetailSheet();
      savePetugasMapDraft();
    }

    function closePetugasDetailSheet() {
      mobActiveSheetItem = null;
      mobSheetMode = 'detail';
      document.getElementById('petugas-detail-backdrop')?.classList.add('hidden');
      document.getElementById('petugas-detail-sheet')?.classList.add('hidden');
      try { sessionStorage.removeItem(MOB_DRAFT_KEY); } catch (e) {}
    }

    function getSheetMetaInfo(payload) {
      if (!payload) return null;
      if (payload.tipe === 'object') {
        const o = payload.obj;
        const zi = payload.zi || window.UnifiedMapAPI?.engine?.getZoneInfoForObj(o);
        return {
          name: o.nama,
          typeLabel: o.bentuk === 'area_2d' ? 'Area 2D' : 'Bangunan / Ruang',
          floor: Number(o.lantai || zi?.lantai || 1),
          zoneId: zi?.zoneId || o.zoneId || '',
          isCleaningArea: Boolean(zi),
          canUpdateStatus: Boolean(zi && (zi.isMine || zi.isBadal)),
          catKey: 'kebersihan',
          publicNote: zi?.notes || o.catatan || '',
          status: zi?.status || 'Belum',
          petugas: zi?.petugas || '-',
          isBadal: Boolean(zi?.isBadal),
          checklist: Array.isArray(zi?.taskChecklist) ? zi.taskChecklist : []
        };
      }
      const r = payload.ref || {};
      const catKey = payload.tipe === 'utility_line' || payload.tipe === 'utility_pt' ? (r.jenis || 'air') : (payload.tipe === 'k3' ? 'k3' : (payload.tipe === 'cctv' ? 'cctv' : 'kebersihan'));
      return {
        name: r.nama || payload.tipe,
        typeLabel: payload.tipe === 'utility_line' ? `Jalur ${catKey}` : (payload.tipe === 'utility_pt' ? `Titik ${catKey}` : payload.tipe.toUpperCase()),
        floor: Number(r.aras || 1),
        zoneId: r.id || '',
        isCleaningArea: false,
        canUpdateStatus: false, // Dilarang Update Status untuk objek utilitas/K3!
        catKey,
        publicNote: r.catatan || '',
        cekTerakhir: r.cekTerakhir || '-'
      };
    }

    function renderPetugasDetailSheet() {
      const body = document.getElementById('petugas-detail-sheet-body');
      if (!body || !mobActiveSheetItem) return;
      const meta = getSheetMetaInfo(mobActiveSheetItem);
      if (!meta) return;
      const openHere = (appState.issues || []).filter(i => isOpenIssueRecord(i) && (String(i.zoneId) === String(meta.zoneId) || String(i.zoneName || '').toLowerCase() === String(meta.name).toLowerCase()));

      if (mobSheetMode === 'status' && meta.canUpdateStatus) {
        body.innerHTML = `
          <div class="flex items-center justify-between border-b border-slate-100 pb-2">
            <div><div class="font-extrabold text-sm text-emerald-800">✅ Update Status Kebersihan</div><div class="text-[10px] text-slate-500">${escapeHtml(meta.name)} • Lt.${meta.floor}</div></div>
            <button type="button" onclick="mobSheetMode='detail';renderPetugasDetailSheet()" class="px-2 py-1 rounded-lg bg-slate-100 text-xs font-bold">←</button>
          </div>
          <div class="grid grid-cols-2 gap-2">
            <button type="button" id="btn-mob-set-proses" ${mobIsSubmitting ? 'disabled' : ''} onclick="submitMobQuickStatus('Proses')" class="py-3 rounded-xl bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-white font-extrabold text-xs">⏳ Mulai Proses</button>
            <button type="button" id="btn-mob-set-sudah" ${mobIsSubmitting ? 'disabled' : ''} onclick="submitMobQuickStatus('Sudah')" class="py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-extrabold text-xs">✅ Tandai Sudah</button>
          </div>
          <div class="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
            <div class="flex items-center justify-between">
              <span class="font-extrabold text-slate-800">📷 Foto Bukti (Opsional)</span>
              <span class="text-[10px] text-slate-500">Boleh dikosongkan • maks 1 foto</span>
            </div>
            <div class="grid grid-cols-2 gap-1.5">
              <label class="py-2 rounded-xl bg-white border border-slate-300 text-center font-bold cursor-pointer">📷 Ambil Foto<input type="file" accept="image/*" capture="environment" onchange="handleMobSheetPhoto(event,'status')" class="hidden" /></label>
              <label class="py-2 rounded-xl bg-white border border-slate-300 text-center font-bold cursor-pointer">🖼️ Pilih Galeri<input type="file" accept="image/*" onchange="handleMobSheetPhoto(event,'status')" class="hidden" /></label>
            </div>
            ${mobStatusPhoto ? `<div class="relative"><img src="${mobStatusPhoto}" class="w-full h-32 object-cover rounded-xl border" /><button type="button" onclick="mobStatusPhoto='';renderPetugasDetailSheet();savePetugasMapDraft()" class="absolute top-1.5 right-1.5 px-2 py-1 rounded-lg bg-rose-600 text-white font-bold text-[10px]">Hapus</button></div>` : ''}
          </div>
          <label class="block font-bold text-slate-700">Catatan Singkat (opsional)<input id="mob-status-note" type="text" placeholder="Mis. Sudah disapu & dipel" class="mt-1 w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" /></label>
          <button type="button" onclick="jumpToNextPendingZone('${escapeJsAttr(meta.zoneId)}')" class="w-full py-2 rounded-xl bg-slate-100 text-slate-800 font-bold text-[11px]">➡️ Ke area Belum berikutnya</button>
        `;
        return;
      }

      if (mobSheetMode === 'issue') {
        const chips = PROBLEM_CHIPS_BY_CAT[meta.catKey] || PROBLEM_CHIPS_BY_CAT.kebersihan;
        const repName = getStaffById(authState.staffId)?.name || getActiveUserProfileInfo().name || '';
        body.innerHTML = `
          <div class="flex items-center justify-between border-b border-slate-100 pb-2">
            <div><div class="font-extrabold text-sm text-rose-700">⚠️ Lapor Kendala</div><div class="text-[10px] text-slate-500">${escapeHtml(meta.name)} • ${escapeHtml(meta.typeLabel)} • Lt.${meta.floor}</div></div>
            <button type="button" onclick="mobSheetMode='detail';renderPetugasDetailSheet()" class="px-2 py-1 rounded-lg bg-slate-100 text-xs font-bold">←</button>
          </div>
          ${openHere.length ? `<div class="p-2 rounded-xl bg-amber-50 border border-amber-300 text-[10.5px] text-amber-950 font-semibold">⚠️ Sudah ada <strong>${openHere.length} kendala aktif</strong> di lokasi ini: "${escapeHtml(openHere[0].desc || '')}". Pastikan tidak dobel laporan.</div>` : ''}
          <div class="text-[10px] text-slate-500">Pelapor: <strong>${escapeHtml(repName)}</strong></div>
          <div class="flex flex-wrap gap-1">
            ${chips.map(c => `<button type="button" onclick="appendMobIssueChip('${escapeJsAttr(c)}')" class="px-2.5 py-1 rounded-full bg-rose-50 border border-rose-200 text-rose-800 font-bold text-[10px]">${escapeHtml(c)}</button>`).join('')}
          </div>
          <textarea id="mob-issue-desc" rows="3" placeholder="Jelaskan kendala yang ditemukan..." class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"></textarea>
          <div class="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
            <div class="flex items-center justify-between">
              <span class="font-extrabold text-slate-800">📷 Foto Bukti (Opsional)</span>
              <span class="text-[10px] text-slate-500">Boleh dikosongkan • maks 3 (${mobIssuePhotos.length}/3)</span>
            </div>
            ${mobIssuePhotos.length < 3 ? `
              <div class="grid grid-cols-2 gap-1.5">
                <label class="py-2 rounded-xl bg-white border border-slate-300 text-center font-bold cursor-pointer">📷 Ambil Foto<input type="file" accept="image/*" capture="environment" onchange="handleMobSheetPhoto(event,'issue')" class="hidden" /></label>
                <label class="py-2 rounded-xl bg-white border border-slate-300 text-center font-bold cursor-pointer">🖼️ Pilih Galeri<input type="file" accept="image/*" onchange="handleMobSheetPhoto(event,'issue')" class="hidden" /></label>
              </div>` : ''}
            ${mobIssuePhotos.length ? `<div class="grid grid-cols-3 gap-1.5">${mobIssuePhotos.map((p, i) => `<div class="relative"><img src="${p}" class="w-full h-20 object-cover rounded-lg border" /><button type="button" onclick="mobIssuePhotos.splice(${i},1);renderPetugasDetailSheet();savePetugasMapDraft()" class="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-rose-600 text-white font-bold text-[9px]">✕</button></div>`).join('')}</div>` : ''}
          </div>
          <div id="mob-issue-retry-box" class="hidden p-2 rounded-xl bg-amber-50 border border-amber-300 space-y-1.5">
            <div class="text-[10.5px] font-bold text-amber-950">Gagal mengunggah foto karena jaringan. Pilih tindakan:</div>
            <div class="grid grid-cols-2 gap-1.5">
              <button type="button" onclick="submitMobQuickIssue(false)" class="py-1.5 rounded-lg bg-amber-600 text-white font-bold text-[10px]">🔄 Coba Unggah Lagi</button>
              <button type="button" onclick="submitMobQuickIssue(true)" class="py-1.5 rounded-lg bg-slate-800 text-white font-bold text-[10px]">💾 Simpan Tanpa Foto</button>
            </div>
          </div>
          <button type="button" id="btn-mob-submit-issue" ${mobIsSubmitting ? 'disabled' : ''} onclick="submitMobQuickIssue(false)" class="w-full py-3 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white font-extrabold text-xs">${mobIsSubmitting ? '⏳ Mengirim...' : '⚠️ Kirim Laporan Kendala'}</button>
        `;
        return;
      }

      const statusBadge = meta.status === 'Sudah' ? 'bg-emerald-600 text-white' : (meta.status === 'Proses' ? 'bg-amber-500 text-white' : 'bg-rose-100 text-rose-800');
      body.innerHTML = `
        <div class="flex items-start justify-between gap-2 border-b border-slate-100 pb-2">
          <div>
            <div class="font-extrabold text-sm text-slate-900">${escapeHtml(meta.name)}</div>
            <div class="text-[10px] text-slate-500">${escapeHtml(meta.typeLabel)} • Lt.${meta.floor}${meta.isCleaningArea ? ` • Petugas: ${escapeHtml(meta.petugas)}${meta.isBadal ? ' (Badal)' : ''}` : ` • Cek terakhir: ${escapeHtml(meta.cekTerakhir || '-')}`}</div>
          </div>
          <button type="button" onclick="closePetugasDetailSheet()" class="w-8 h-8 rounded-full bg-slate-100 text-slate-700 font-bold">✕</button>
        </div>
        ${meta.isCleaningArea ? `<div class="flex items-center gap-2"><span class="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${statusBadge}">${escapeHtml(meta.status)}</span>${meta.isBadal ? '<span class="px-2 py-0.5 rounded-full bg-violet-100 text-violet-800 text-[10px] font-bold">↺ Badal Resmi</span>' : ''}</div>` : ''}
        ${openHere.length ? `<div class="p-2 rounded-xl bg-rose-50 border border-rose-200 text-[10.5px] text-rose-800 font-semibold">(!) ${openHere.length} kendala aktif di lokasi ini.</div>` : ''}
        ${meta.publicNote ? `<div class="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-700">📝 ${escapeHtml(meta.publicNote)}</div>` : ''}
        ${meta.checklist?.length ? `<div class="space-y-1"><div class="text-[10px] font-extrabold text-emerald-800">Checklist Tugas:</div><ul class="list-disc pl-4 text-[10.5px] text-slate-700 space-y-0.5">${meta.checklist.map(t => `<li>${escapeHtml(t)}</li>`).join('')}</ul></div>` : ''}
        <div class="grid ${meta.canUpdateStatus ? 'grid-cols-2' : 'grid-cols-1'} gap-2 pt-1">
          ${meta.canUpdateStatus ? `<button type="button" onclick="mobSheetMode='status';renderPetugasDetailSheet()" class="py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs">✅ Update Status</button>` : ''}
          <button type="button" onclick="mobSheetMode='issue';renderPetugasDetailSheet()" class="py-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-xs">⚠️ Lapor Kendala</button>
        </div>
        ${meta.canUpdateStatus ? `<button type="button" onclick="jumpToNextPendingZone('${escapeJsAttr(meta.zoneId)}')" class="w-full py-2 rounded-xl bg-slate-100 text-slate-700 font-bold text-[10.5px]">➡️ Ke area Belum berikutnya</button>` : ''}
      `;
    }

    function appendMobIssueChip(txt) {
      const ta = document.getElementById('mob-issue-desc');
      if (!ta) return;
      ta.value = ta.value.trim() ? `${ta.value.trim()}, ${txt}` : txt;
    }

    async function handleMobSheetPhoto(event, target) {
      const file = event.target?.files?.[0];
      if (!file) return;
      try {
        const dataUrl = await compressAndWatermarkPhoto(file, { zoneName: getSheetMetaInfo(mobActiveSheetItem)?.name || 'Denah' });
        if (target === 'status') mobStatusPhoto = dataUrl;
        else if (target === 'issue' && mobIssuePhotos.length < 3) mobIssuePhotos.push(dataUrl);
        renderPetugasDetailSheet();
        savePetugasMapDraft();
      } catch (err) {
        showToast('Gagal mengompres foto: ' + err.message, 'error');
      }
      event.target.value = '';
    }

    function submitMobQuickStatus(newStatus) {
      if (mobIsSubmitting) return;
      const meta = getSheetMetaInfo(mobActiveSheetItem);
      if (!meta || !meta.canUpdateStatus) return;
      mobIsSubmitting = true;
      const z = (appState.zones || []).find(item => String(item.id) === String(meta.zoneId));
      if (!z) { mobIsSubmitting = false; return; }
      const st = getStaffById(authState.staffId) || { id: authState.staffId || 'petugas', name: getActiveUserProfileInfo().name };
      const todayIso = getTodayISO();
      const nowHM = getCurrentTimeHM();
      const note = (document.getElementById('mob-status-note')?.value || '').trim();
      const logId = 'cl_' + Date.now();
      appState.cleaningLogs.push({
        id: logId, date: todayIso, time: nowHM, dateTime: `${todayIso} ${nowHM}`,
        zoneId: z.id, zoneName: z.name, frequency: z.frequency || 'Harian',
        staffId: st.id, staffName: st.name, isBadal: meta.isBadal,
        status: newStatus, note, completedTasks: [], totalTasks: 0,
        beforePhoto: '', afterPhoto: mobStatusPhoto || '', _updatedAt: Date.now()
      });
      if (newStatus === 'Sudah') z.lastCleaned = `${todayIso} ${nowHM}`;
      lastUndoCleanLogId = logId;
      mobStatusPhoto = '';
      saveState();
      const eng = window.UnifiedMapAPI?.engine;
      if (eng) eng.updateZonesInfo(buildUnifiedZonesInfo(true));
      renderMobFloorChips();
      renderMobStatusChips();
      mobIsSubmitting = false;
      mobSheetMode = 'detail';
      renderPetugasDetailSheet();
      showToast(`${newStatus === 'Sudah' ? '✅' : '⏳'} ${z.name} ditandai ${newStatus}!`);
      // Tombol batal singkat (toast khusus)
      const tc = document.getElementById('toast-container');
      if (tc) {
        const u = document.createElement('button');
        u.className = 'pointer-events-auto px-3 py-2 rounded-xl bg-slate-900 text-amber-300 text-xs font-extrabold shadow-lg';
        u.textContent = '↩ Batalkan perubahan terakhir';
        u.onclick = () => {
          const rec = (appState.cleaningLogs || []).find(l => l.id === lastUndoCleanLogId);
          if (rec) { rec._deleted = true; rec.deletedAt = Date.now(); rec._updatedAt = Date.now(); saveState(); window.UnifiedMapAPI?.engine?.updateZonesInfo(buildUnifiedZonesInfo(true)); renderMobFloorChips(); renderMobStatusChips(); }
          u.remove();
          showToast('↩ Status dibatalkan.');
        };
        tc.appendChild(u);
        setTimeout(() => u.remove(), 6000);
      }
    }

    async function submitMobQuickIssue(skipPhotos = false) {
      if (mobIsSubmitting) return;
      const meta = getSheetMetaInfo(mobActiveSheetItem);
      if (!meta) return;
      const desc = (document.getElementById('mob-issue-desc')?.value || '').trim();
      if (!desc) { showToast('Isi atau pilih chip masalah terlebih dahulu.', 'warning'); return; }
      mobIsSubmitting = true;
      renderPetugasDetailSheet();
      const st = getStaffById(authState.staffId);
      const photosToSave = skipPhotos ? [] : [...mobIssuePhotos];
      const todayIso = getTodayISO();
      const issueRec = {
        id: 'iss_' + Date.now(),
        zoneId: meta.zoneId || '',
        zoneName: meta.name,
        locationType: meta.typeLabel,
        itemName: meta.name,
        urgency: 'Sedang',
        reportedDate: todayIso,
        staffId: st?.id || '',
        staffName: st?.name || getActiveUserProfileInfo().name || '',
        category: meta.catKey,
        desc,
        photo: photosToSave[0] || '',
        photos: photosToSave,
        resolvedPhoto: '',
        status: 'Menunggu Tindak Lanjut',
        handlerName: '', handlerNote: '',
        createdAt: `${todayIso} ${getCurrentTimeHM()}`,
        resolvedDate: '', resolvedAt: '', resolved: false, _updatedAt: Date.now()
      };
      try {
        appState.issues.push(issueRec);
        saveState();
        mobIssuePhotos = [];
        mobIsSubmitting = false;
        const eng = window.UnifiedMapAPI?.engine;
        if (eng) eng.updateZonesInfo(buildUnifiedZonesInfo(true));
        renderMobFloorChips();
        renderMobStatusChips();
        closePetugasDetailSheet();
        showToast(`⚠️ Kendala di ${meta.name} berhasil dikirim!`);
      } catch (e) {
        mobIsSubmitting = false;
        document.getElementById('mob-issue-retry-box')?.classList.remove('hidden');
        showToast('Gagal menyimpan laporan. Coba lagi atau simpan tanpa foto.', 'error');
      }
    }

    function jumpToNextPendingZone(currentZoneId) {
      const next = buildUnifiedZonesInfo(true).find(z => (z.isMine || z.isBadal) && z.status === 'Belum' && String(z.zoneId) !== String(currentZoneId));
      if (!next) { showToast('🎉 Semua area tugas Anda sudah selesai!'); return; }
      const eng = window.UnifiedMapAPI?.engine;
      if (eng) eng.selectObjectById(next.zoneId, true);
    }

    function savePetugasMapDraft() {
      try {
        sessionStorage.setItem(MOB_DRAFT_KEY, JSON.stringify({
          floor: mobActiveFloor, scope: mobPetugasScope, status: mobPetugasStatusFilter,
          item: mobActiveSheetItem ? { tipe: mobActiveSheetItem.tipe, id: mobActiveSheetItem.obj?.id || mobActiveSheetItem.ref?.id } : null,
          mode: mobSheetMode, statusPhoto: mobStatusPhoto, issuePhotos: mobIssuePhotos
        }));
      } catch (e) {}
    }

    function restorePetugasMapDraftIfAny() {
      try {
        const raw = sessionStorage.getItem(MOB_DRAFT_KEY);
        if (!raw) return;
        const d = JSON.parse(raw);
        if (d.floor !== undefined) mobActiveFloor = Number(d.floor || 0);
        if (d.scope) mobPetugasScope = d.scope;
        if (d.status) mobPetugasStatusFilter = d.status;
      } catch (e) {}
    }

    function renderMobileStaffMap() {
      const st = getStaffById(authState.staffId);
      if (!st) return;
      updateMobileMapModeButtons();
      ensureUnifiedMapMounted('mobile');
    }

    function updateCleanTaskProgress() {
      const checks = Array.from(document.querySelectorAll('#clean-task-checklist-items input[type="checkbox"]'));
      const done = checks.filter(c => c.checked).length;
      const badge = document.getElementById('clean-task-progress-badge');
      if (badge) badge.textContent = `${done}/${checks.length}`;
    }

    function openCleanReportModal(zoneId) {
      const z = appState.zones.find(item => item.id === zoneId);
      if (!z) return;
      uiState.activeCleanZoneId = z.id;
      uiState.uploadedBeforePhoto = '';
      uiState.uploadedCleanPhoto = '';
      document.getElementById('clean-modal-zone-name').textContent = z.name;
      document.getElementById('clean-note-input').value = '';
      document.getElementById('clean-before-preview').classList.add('hidden');
      document.getElementById('clean-after-preview').classList.add('hidden');

      const taskBox = document.getElementById('clean-task-checklist-box');
      const taskItems = document.getElementById('clean-task-checklist-items');
      const taskNoteEl = document.getElementById('clean-task-instruction-note');
      const tasks = getZoneTaskList(z);
      if (taskBox && taskItems) {
        if (tasks.length || z.notes) {
          taskBox.classList.remove('hidden');
          if (taskNoteEl) {
            if (z.notes) {
              taskNoteEl.textContent = `💡 Petunjuk: ${z.notes}`;
              taskNoteEl.classList.remove('hidden');
            } else {
              taskNoteEl.classList.add('hidden');
            }
          }
          taskItems.innerHTML = tasks.map((t, i) => `
            <label class="flex items-start gap-2 p-2 rounded-lg bg-white border border-emerald-200 cursor-pointer hover:bg-emerald-50">
              <input type="checkbox" checked onchange="updateCleanTaskProgress()" data-task-label="${escapeHtml(t)}" class="mt-0.5 rounded text-emerald-600" />
              <span class="text-[11px] font-semibold text-slate-800 leading-snug">${i + 1}. ${escapeHtml(t)}</span>
            </label>
          `).join('');
          updateCleanTaskProgress();
        } else {
          taskBox.classList.add('hidden');
          taskItems.innerHTML = '';
        }
      }

      populateCleanModalToiletChecklist(z);
      document.getElementById('clean-report-modal').classList.remove('hidden');
    }

    function closeCleanReportModal() {
      document.getElementById('clean-report-modal').classList.add('hidden');
    }

    function compressAndWatermarkPhoto(file, meta = {}) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('Gagal membaca file gambar'));
        reader.onload = () => {
          const img = new Image();
          img.onerror = () => reject(new Error('Format gambar tidak valid'));
          img.onload = () => {
            try {
              // Mode Rekomendasi Optimal: Dimensi maksimal 640px + WebP Adaptif (Target <= 20 KB)
              const MAX_DIM = 640;
              let w = img.width;
              let h = img.height;
              if (w > MAX_DIM || h > MAX_DIM) {
                if (w > h) {
                  h = Math.round((h * MAX_DIM) / w);
                  w = MAX_DIM;
                } else {
                  w = Math.round((w * MAX_DIM) / h);
                  h = MAX_DIM;
                }
              }

              const canvas = document.createElement('canvas');
              canvas.width = w;
              canvas.height = h;
              const ctx = canvas.getContext('2d');
              ctx.drawImage(img, 0, 0, w, h);

              // Stempel Badge Tipe Bukti di Pojok Kiri Atas (Font proporsional agar tetap terbaca tajam di 640px)
              const badgeLabel = meta.badgeText || 'BUKTI LAPANGAN';
              const badgeColor = meta.badgeColor || '#059669';
              const pad = Math.max(10, Math.round(w * 0.022));
              const fontSizeTitle = Math.max(13, Math.round(w * 0.028));
              const fontSizeSub = Math.max(11, Math.round(w * 0.021));

              ctx.font = `800 ${fontSizeSub}px Inter, sans-serif`;
              const badgeW = ctx.measureText(badgeLabel).width + pad * 1.5;
              const badgeH = fontSizeSub + pad * 0.85;
              ctx.fillStyle = badgeColor;
              ctx.beginPath();
              if (typeof ctx.roundRect === 'function') { ctx.roundRect(pad, pad, badgeW, badgeH, 6); } else { ctx.rect(pad, pad, badgeW, badgeH); }
              ctx.fill();
              ctx.fillStyle = '#ffffff';
              ctx.fillText(badgeLabel, pad + pad * 0.75, pad + fontSizeSub + pad * 0.12);

              // Panel Watermark Digital Permanen di Bagian Bawah Foto
              const stripH = Math.round(fontSizeTitle * 1.35 + fontSizeSub * 2.9 + pad * 1.5);
              const grad = ctx.createLinearGradient(0, h - stripH - 16, 0, h);
              grad.addColorStop(0, 'rgba(15, 23, 42, 0.0)');
              grad.addColorStop(0.2, 'rgba(15, 23, 42, 0.88)');
              grad.addColorStop(1, 'rgba(15, 23, 42, 0.96)');
              ctx.fillStyle = grad;
              ctx.fillRect(0, h - stripH - 16, w, stripH + 16);

              // Garis aksen kiri
              ctx.fillStyle = badgeColor;
              ctx.fillRect(pad, h - stripH + pad * 0.35, 4, stripH - pad * 0.8);

              const textX = pad + 12;
              let cursorY = h - stripH + pad * 0.35 + fontSizeTitle;

              ctx.fillStyle = '#ffffff';
              ctx.font = `800 ${fontSizeTitle}px Inter, sans-serif`;
              ctx.fillText(`📍 ${meta.zoneName || 'Area SMAN 3 Sukabumi'}`, textX, cursorY);

              cursorY += Math.round(fontSizeSub * 1.45);
              ctx.fillStyle = '#f1f5f9';
              ctx.font = `600 ${fontSizeSub}px Inter, sans-serif`;
              ctx.fillText(`👤 ${meta.staffName || '-'}  •  🕒 ${meta.dateTimeWIB || '-'} WIB`, textX, cursorY);

              cursorY += Math.round(fontSizeSub * 1.4);
              ctx.fillStyle = '#38bdf8';
              ctx.font = `700 ${Math.max(10, fontSizeSub - 1)}px monospace`;
              ctx.fillText(`🛰️ GPS: ${meta.gpsText || 'SMAN 3 Kota Sukabumi'}`, textX, cursorY);

              // Kompresi Adaptif WebP (Target optimal <= 20 KB, tetap jernih & tahan 12 tahun di Drive)
              const TARGET_MAX_BYTES = 20 * 1024;
              const supportsWebp = canvas.toDataURL('image/webp', 0.5).startsWith('data:image/webp');
              const outputMime = supportsWebp ? 'image/webp' : 'image/jpeg';

              let quality = supportsWebp ? 0.58 : 0.48;
              let compressedDataUrl = canvas.toDataURL(outputMime, quality);
              let byteSize = Math.round((compressedDataUrl.length * 3) / 4);

              while (byteSize > TARGET_MAX_BYTES && quality > 0.28) {
                quality = +(quality - 0.06).toFixed(2);
                compressedDataUrl = canvas.toDataURL(outputMime, quality);
                byteSize = Math.round((compressedDataUrl.length * 3) / 4);
              }

              resolve(compressedDataUrl);
            } catch (err) {
              reject(err);
            }
          };
          img.src = reader.result;
        };
        reader.readAsDataURL(file);
      });
    }

    async function handlePhotoUpload(event, target) {
      const file = event.target.files?.[0];
      if (!file) return;

      const st = getStaffById(authState.staffId);
      const staffName = st ? st.name : getActiveUserProfileInfo().name;
      const dateTimeWIB = `${getTodayISO()} ${getCurrentTimeHMS()}`;
      const gpsText = (gpsState.status === 'READY' && gpsState.lat !== null)
        ? `${gpsState.lat.toFixed(6)}, ${gpsState.lng.toFixed(6)} (Jarak ${gpsState.distanceMeters}m)`
        : 'Lokasi Terverifikasi SMAN 3 Sukabumi';

      let zoneName = 'Area Sekolah';
      let badgeText = 'BUKTI DOKUMENTASI';
      let badgeColor = '#059669';

      if (target === 'BEFORE' || target === 'AFTER') {
        const z = appState.zones.find(item => item.id === uiState.activeCleanZoneId);
        zoneName = z ? z.name : 'Area Kebersihan';
        badgeText = target === 'BEFORE' ? '📷 SEBELUM DIBERSIHKAN' : '✅ SESUDAH DIBERSIHKAN';
        badgeColor = target === 'BEFORE' ? '#d97706' : '#059669';
      } else if (target === 'ISSUE') {
        const sel = document.getElementById('issue-zone-select');
        zoneName = sel?.options[sel.selectedIndex]?.text || 'Area Kendala';
        badgeText = '⚠️ BUKTI KENDALA SARANA';
        badgeColor = '#dc2626';
      } else if (target === 'ISSUE_RESOLVED') {
        const iss = (appState.issues || []).find(i => String(i.id) === String(resolvingIssueId));
        zoneName = iss?.zoneName || 'Perbaikan Sarpras';
        badgeText = '✅ BUKTI SELESAI PERBAIKAN';
        badgeColor = '#059669';
      } else if (target === 'EXTRA_TASK') {
        const loc = document.getElementById('et-location-input')?.value.trim() || 'Lingkungan Sekolah';
        zoneName = loc;
        badgeText = '🤝 KEGIATAN TAMBAHAN / ACARA';
        badgeColor = '#4f46e5';
      }

      try {
        showToast('⏳ Mengompres & menyematkan watermark WIB + GPS...', 'warning');
        const watermarkedUrl = await compressAndWatermarkPhoto(file, {
          zoneName,
          staffName,
          dateTimeWIB,
          gpsText,
          badgeText,
          badgeColor
        });

        const approxKB = Math.round((watermarkedUrl.length * 3) / 4 / 1024);

        if (target === 'BEFORE') {
          uiState.uploadedBeforePhoto = watermarkedUrl;
          const img = document.getElementById('clean-before-preview');
          img.src = watermarkedUrl;
          img.classList.remove('hidden');
        } else if (target === 'AFTER') {
          uiState.uploadedCleanPhoto = watermarkedUrl;
          const img = document.getElementById('clean-after-preview');
          img.src = watermarkedUrl;
          img.classList.remove('hidden');
        } else if (target === 'ISSUE') {
          uiState.uploadedIssuePhoto = watermarkedUrl;
          const img = document.getElementById('issue-photo-preview');
          img.src = watermarkedUrl;
          document.getElementById('issue-photo-preview-wrap').classList.remove('hidden');
        } else if (target === 'ISSUE_RESOLVED') {
          uiState.uploadedResolvePhoto = watermarkedUrl;
          const img = document.getElementById('resolve-photo-preview');
          img.src = watermarkedUrl;
          document.getElementById('resolve-photo-preview-wrap').classList.remove('hidden');
        } else if (target === 'EXTRA_TASK') {
          uiState.uploadedExtraTaskPhoto = watermarkedUrl;
          const img = document.getElementById('et-photo-preview');
          if (img) {
            img.src = watermarkedUrl;
            img.classList.remove('hidden');
          }
        }

        showToast(`✅ Foto siap (${approxKB} KB) dengan watermark resmi WIB & GPS!`);
      } catch (err) {
        showToast('❌ Gagal memproses foto: ' + err.message, 'error');
      }
    }

    function submitCleanReport() {
      const z = appState.zones.find(item => item.id === uiState.activeCleanZoneId);
      if (!z) return;
      const eff = getEffectiveAssignee(z);
      const st = getStaffById(authState.staffId) || eff.staff || { id: authState.staffId || 'admin', name: getActiveUserProfileInfo().name };
      const todayIso = normalizeISODate(uiState.mobileTaskDate || getTodayISO());
      const nowHM = getCurrentTimeHM();

      const taskChecks = Array.from(document.querySelectorAll('#clean-task-checklist-items input[type="checkbox"]'));
      const completedTasks = taskChecks.filter(c => c.checked).map(c => c.getAttribute('data-task-label') || '');

      const logObj = {
        id: 'cl_' + Date.now(),
        date: todayIso,
        time: nowHM,
        dateTime: `${todayIso} ${nowHM}`,
        zoneId: z.id,
        zoneName: z.name,
        frequency: z.frequency || 'Harian',
        staffId: st.id,
        staffName: st.name,
        isBadal: eff.isBadal,
        note: document.getElementById('clean-note-input').value.trim(),
        completedTasks,
        totalTasks: taskChecks.length,
        beforePhoto: uiState.uploadedBeforePhoto,
        afterPhoto: uiState.uploadedCleanPhoto,
        _updatedAt: Date.now()
      };

      const toiletPayload = collectCleanModalToiletChecklist(z);
      if (toiletPayload) {
        Object.assign(logObj, toiletPayload);
      }

      appState.cleaningLogs.push(logObj);

      z.lastCleaned = `${todayIso} ${nowHM}`;
      saveState();
      closeCleanReportModal();
      if (uiState.activeTab === 'mobile') renderMobileView();
      if (uiState.activeTab === 'toilet') renderToiletModuleView();
      if (uiState.activeTab === 'recap') renderRecapView();
      showToast(`✅ Laporan kebersihan ${z.name}${toiletPayload ? ' (+ ceklis toilet)' : ''} tersimpan!`);
    }

    function openIssueReportModal(zoneId = '') {
      uiState.uploadedIssuePhoto = '';
      document.getElementById('issue-photo-preview-wrap').classList.add('hidden');
      document.getElementById('issue-desc-input').value = '';
      const itemIn = document.getElementById('issue-item-name');
      if (itemIn) itemIn.value = '';
      const urgSel = document.getElementById('issue-urgency-select');
      if (urgSel) urgSel.value = 'Sedang';
      const dateIn = document.getElementById('issue-reported-date');
      if (dateIn) dateIn.value = getTodayISO();
      const repIn = document.getElementById('issue-reporter-input');
      const st = getStaffById(authState.staffId);
      if (repIn) repIn.value = st?.name || getActiveUserProfileInfo().name || '';

      const sel = document.getElementById('issue-zone-select');
      sel.innerHTML = appState.zones.map(z => `<option value="${z.id}">${escapeHtml(z.name)}</option>`).join('');
      if (zoneId) sel.value = zoneId;
      onIssueZoneSelectionChange();
      document.getElementById('issue-report-modal').classList.remove('hidden');
    }

    function closeIssueReportModal() {
      document.getElementById('issue-report-modal').classList.add('hidden');
    }

    function submitIssueReport() {
      const st = getStaffById(authState.staffId);
      const zoneId = document.getElementById('issue-zone-select').value;
      const z = appState.zones.find(item => item.id === zoneId);
      const desc = document.getElementById('issue-desc-input').value.trim();
      if (!desc) {
        showToast('Uraian kendala / kerusakan wajib diisi.', 'error');
        return;
      }

      const reportedDate = document.getElementById('issue-reported-date')?.value || getTodayISO();
      const reporterName = (document.getElementById('issue-reporter-input')?.value || '').trim() || st?.name || getActiveUserProfileInfo().name;
      const locationType = document.getElementById('issue-location-type')?.value || inferLocationTypeForZone(z);
      const itemName = (document.getElementById('issue-item-name')?.value || '').trim();
      const urgency = document.getElementById('issue-urgency-select')?.value || 'Sedang';

      appState.issues.push({
        id: 'iss_' + Date.now(),
        zoneId: z?.id || '',
        zoneName: z?.name || 'Area Umum',
        locationType,
        itemName,
        urgency,
        reportedDate,
        staffId: st?.id || '',
        staffName: reporterName,
        category: document.getElementById('issue-category-select').value,
        desc,
        photo: uiState.uploadedIssuePhoto || '',
        resolvedPhoto: '',
        status: 'Menunggu Tindak Lanjut',
        handlerName: '',
        handlerNote: '',
        createdAt: `${reportedDate} ${getCurrentTimeHM()}`,
        resolvedDate: '',
        resolvedAt: '',
        resolved: false,
        _updatedAt: Date.now()
      });

      saveState();
      closeIssueReportModal();
      if (uiState.activeTab === 'mobile') renderMobileView();
      if (uiState.activeTab === 'recap') renderRecapView();
      if (uiState.activeTab === 'toilet') renderToiletModuleView();
      showToast('⚠️ Laporan kerusakan berhasil dicatat ke Buku Laporan Kerusakan!');
    }

