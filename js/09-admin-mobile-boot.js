// =============================================================================
// js/09-admin-mobile-boot.js — Dashboard Mobile Admin Bento, 4-Tab Mobile Bento & DOMContentLoaded Boot
// =============================================================================
    // =========================================================================
    // MOBILE ADMIN BENTO HUB, MENU CEPAT & TOGGLE MODE RINGAN (LOW-SPEC)
    // =========================================================================
    const AMB_QM_KEY = 'sim_sarpras_amb_qm_open';
    const LOW_SPEC_KEY = 'sim_sarpras_low_spec';

    function updateLowSpecButtonLabel() {
      const btn = document.getElementById('btn-toggle-low-spec');
      if (!btn) return;
      const active = document.documentElement.classList.contains('low-spec-device');
      btn.textContent = active ? '⚡ Mode Ringan: AKTIF (Ketuk untuk Matikan)' : '⚡ Mode Ringan: MATI (Ketuk untuk Aktifkan)';
    }

    function toggleLowSpecMode() {
      const next = !document.documentElement.classList.contains('low-spec-device');
      try { localStorage.setItem(LOW_SPEC_KEY, next ? '1' : '0'); } catch {}
      document.documentElement.classList.toggle('low-spec-device', next);
      updateLowSpecButtonLabel();
      renderAdminMobileBentoHub();
      showToast(next ? '⚡ Mode Ringan aktif — memuat ulang agar WebGL hemat memori…' : '✨ Mode Normal aktif — memuat ulang…');
      setTimeout(() => location.reload(), 650);
    }

    function isAdminMobileQuickMenuOpen() {
      try {
        const saved = localStorage.getItem(AMB_QM_KEY);
        if (saved === '1') return true;
        if (saved === '0') return false;
      } catch {}
      if (document.documentElement.classList.contains('low-spec-device') && window.innerHeight < 720) {
        return false;
      }
      return true;
    }

    function toggleAdminMobileQuickMenu(force) {
      const next = typeof force === 'boolean' ? force : !isAdminMobileQuickMenuOpen();
      try { localStorage.setItem(AMB_QM_KEY, next ? '1' : '0'); } catch {}
      applyAdminMobileQuickMenuVis();
    }

    function applyAdminMobileQuickMenuVis() {
      const grid = document.getElementById('amb-quick-menu-grid');
      const lbl = document.getElementById('amb-qm-toggle-lbl');
      const open = isAdminMobileQuickMenuOpen();
      if (grid) grid.style.display = open ? 'grid' : 'none';
      if (lbl) lbl.textContent = open ? 'Tutup ▲' : 'Buka ▼';
    }

    function renderAdminMobileBentoHub() {
      updateLowSpecButtonLabel();
      const hub = document.getElementById('admin-mobile-bento-hub');
      const row = document.getElementById('amb-bento-row');
      const qm = document.getElementById('amb-quick-menu-grid');
      if (!hub || !row || !qm) return;
      if (!authState.loggedIn || authState.role === 'PETUGAS' || isPublicMode()) return;

      const todayIso = getTodayISO();
      const isWaka = authState.role === 'WAKA_SARANA';
      const isManager = isWaka || authState.role === 'STAFF';
      const managedStaff = getManagedStaffList();
      const nonAsn = managedStaff.filter(s => !isStaffExemptFromLocalAttendance(s));
      const logsToday = (appState.attendanceLogs || []).filter(a => a && !a._deleted && normalizeISODate(a.date) === todayIso);
      const hadirList = nonAsn.filter(s => logsToday.some(a => String(a.staffId) === String(s.id) && isHadirAttendance(a)));
      const lateCount = nonAsn.filter(s => logsToday.some(a => String(a.staffId) === String(s.id) && isLateAttendance(a))).length;
      const absentList = nonAsn.filter(s => !logsToday.some(a => String(a.staffId) === String(s.id)));
      const openIssuesCount = (appState.issues || []).filter(i => isOpenIssueRecord(i) && (isStaffManagedByCurrentUser(i.staffId) || isZoneManagedByCurrentUser(appState.zones.find(z => String(z.id) === String(i.zoneId))))).length;
      const allGood = absentList.length === 0 && openIssuesCount === 0;
      const firstAbsent = absentList[0]?.name ? absentList[0].name.replace(/^(Bapak|Ibu)\s+/i, '') : '';
      const moreAbsent = absentList.length > 1 ? ` dan ${absentList.length - 1} lainnya` : '';

      row.innerHTML = `
        <div class="amb-card rounded-2xl p-3 flex flex-col justify-between gap-2" style="background:#ecfdf5;border:1px solid #a7f3d0;">
          <div>
            <div class="flex items-center gap-1 text-[10.5px] font-extrabold text-emerald-900">
              <span>📍</span><span>Kehadiran Tim</span>
            </div>
            <div class="text-lg font-black text-emerald-950 mt-0.5 leading-tight" style="font-variant-numeric:tabular-nums;">${hadirList.length} / ${nonAsn.length} <span class="text-[11px] font-bold text-emerald-800">Hadir</span></div>
            <div class="text-[10px] font-semibold text-emerald-800 mt-0.5">GPS Aktif • ${lateCount} Telat</div>
          </div>
          ${isManager ? `<button type="button" onclick="openManualAttendanceModal()" class="amb-tap w-full rounded-xl bg-emerald-600 text-white text-[11px] font-extrabold py-2">⚡ Absen Manual</button>` : ''}
        </div>
        <div class="amb-card rounded-2xl p-3 flex flex-col justify-between gap-2" style="background:${allGood ? '#ecfdf5' : '#fffbeb'};border:1px solid ${allGood ? '#a7f3d0' : '#fde68a'};">
          <div>
            <div class="flex items-center gap-1 text-[10.5px] font-extrabold ${allGood ? 'text-emerald-900' : 'text-amber-900'}">
              <span>${allGood ? '✅' : '⚠️'}</span><span>Tindakan Mendesak</span>
            </div>
            <div class="text-[12.5px] font-black ${allGood ? 'text-emerald-950' : 'text-amber-950'} mt-1 leading-snug">
              ${allGood ? 'Semua Hadir ✓' : (absentList.length ? `Belum Absen: ${escapeHtml(firstAbsent)}${escapeHtml(moreAbsent)}` : `${openIssuesCount} Kendala Aktif`)}
            </div>
            <div class="text-[10px] font-semibold ${allGood ? 'text-emerald-800' : 'text-amber-800'} mt-0.5">${allGood ? 'Tidak ada kendala tertunda' : (absentList.length ? `${openIssuesCount} kendala menunggu` : 'Semua petugas sudah hadir ✓')}</div>
          </div>
          ${isManager ? `<button type="button" onclick="openBadalForAbsentStaff()" class="amb-tap w-full rounded-xl ${allGood ? 'bg-emerald-600' : 'bg-amber-500'} text-white text-[11px] font-extrabold py-2">Atur Badal</button>` : ''}
        </div>`;

      const items = [
        { show: isManager, bg: '#ffe4e6', fg: '#be123c', label: 'Jam & GPS', fn: 'openWorkScheduleModal()', icon: '<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 14"/>' },
        { show: isManager, bg: '#ede9fe', fg: '#6d28d9', label: 'Pengumuman', fn: 'openAnnouncementModal()', icon: '<path d="m3 11 18-5v12L3 14v-3z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/>' },
        { show: isWaka, bg: '#d1fae5', fg: '#047857', label: 'Dokumen', fn: 'openDocSettingsModal()', icon: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>' },
        { show: !isWaka && isManager, bg: '#fef3c7', fg: '#b45309', label: 'Badal', fn: 'openBadalModal()', icon: '<path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>' },
        { show: true, bg: '#e0f2fe', fg: '#0369a1', label: 'Arsip', fn: 'openArchiveCenterModal()', icon: '<rect width="20" height="5" x="2" y="3" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8"/><path d="M10 12h4"/>' },
        { show: isWaka, bg: '#f1f5f9', fg: '#334155', label: 'Cloud & PIN', fn: 'openCloudSettingsModal()', icon: '<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>' },
        { show: isWaka, bg: '#dcfce7', fg: '#15803d', label: 'Petugas', fn: 'openStaffManagerModal()', icon: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>' },
        { show: true, bg: '#fef9c3', fg: '#a16207', label: document.documentElement.classList.contains('low-spec-device') ? 'Ringan: ON' : 'Mode Ringan', fn: 'toggleLowSpecMode()', icon: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>' },
        { show: isManager, bg: '#e0f2fe', fg: '#0284c7', label: 'Publik', fn: 'toggleAdminPreviewPublic(true)', icon: '<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>' },
        { show: true, bg: '#e0e7ff', fg: '#4338ca', label: 'Sinkron', fn: 'pullFromGoogleSheets(true)', icon: '<path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/>' }
      ].filter(x => x.show);

      qm.innerHTML = items.map(it => `
        <button type="button" onclick="${it.fn}" class="amb-tap flex flex-col items-center justify-center gap-1 p-1 rounded-xl hover:bg-slate-50">
          <span class="w-10 h-10 rounded-xl flex items-center justify-center" style="background:${it.bg};color:${it.fg};">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">${it.icon}</svg>
          </span>
          <span class="text-[10px] font-bold text-slate-700 leading-tight">${escapeHtml(it.label)}</span>
        </button>`).join('');
      applyAdminMobileQuickMenuVis();

      // Sinkron mini badge Bottom Navigation Bar
      const galToday = (appState.cleaningLogs || []).filter(l => l && !l._deleted && isStaffManagedByCurrentUser(l.staffId) && normalizeISODate(l.date || l.dateTime) === todayIso).length;
      const gBadge = document.getElementById('amb-nav-gal-badge');
      if (gBadge) { gBadge.textContent = galToday; gBadge.classList.toggle('hidden', galToday === 0); }
      const iBadge = document.getElementById('amb-nav-issue-badge');
      if (iBadge) { iBadge.textContent = openIssuesCount; iBadge.classList.toggle('hidden', openIssuesCount === 0); }
    }


    // =========================================================================
    // MOBILE 4-TAB BENTO GRID (< 768px): GALERI, REKAPAN, ASET, TOILET
    // =========================================================================
    function renderMobileGalleryBento(filteredLogs, managedStaff, selStaff, selDate) {
      const box = document.getElementById('mob-gallery-bento');
      if (!box) return;
      const todayIso = getTodayISO();
      const allManagedLogs = (appState.cleaningLogs || []).filter(l => l && !l._deleted && isStaffManagedByCurrentUser(l.staffId));
      const todayLogs = allManagedLogs.filter(l => normalizeISODate(l.date || l.dateTime) === todayIso);
      const todayPhotoCount = todayLogs.reduce((acc, l) => acc + (l.beforePhoto ? 1 : 0) + (l.afterPhoto ? 1 : 0), 0);
      const managedZones = isCoordinatorScoped() ? (appState.zones || []).filter(isZoneManagedByCurrentUser) : (appState.zones || []);
      const verifiedZones = managedZones.filter(z => todayLogs.some(l => String(l.zoneId) === String(z.id) && (l.beforePhoto || l.afterPhoto))).length;
      const verifyPct = managedZones.length > 0 ? Math.round((verifiedZones / managedZones.length) * 100) : 0;

      const chips = [
        `<button type="button" onclick="setMobGalleryStaff('ALL')" class="mob4-chip ${selStaff === 'ALL' ? 'is-active' : ''}">Semua (${allManagedLogs.length})</button>`,
        ...managedStaff.map(st => {
          const shortName = String(st.name || '').replace(/^(Bapak|Ibu)\s+/i, '').split(' ')[0];
          const act = String(selStaff) === String(st.id) ? 'is-active' : '';
          return `<button type="button" onclick="setMobGalleryStaff('${escapeJsAttr(st.id)}')" class="mob4-chip ${act}">${escapeHtml(shortName)}</button>`;
        })
      ].join('');

      box.innerHTML = `
        <div class="grid grid-cols-2 gap-2.5">
          <div class="mob4-card p-3" style="background:#ecfdf5;border-color:#a7f3d0;">
            <div class="text-[10.5px] font-extrabold text-emerald-900 flex items-center gap-1">📸 Dokumentasi Hari Ini</div>
            <div class="text-xl font-black text-emerald-950 mt-0.5 leading-tight" style="font-variant-numeric:tabular-nums;">${todayPhotoCount} <span class="text-xs font-bold text-emerald-800">Foto</span></div>
            <div class="inline-block mt-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[9.5px] font-extrabold">✓ Terunggah Hari Ini</div>
          </div>
          <div class="mob4-card p-3" style="background:#f0f9ff;border-color:#bae6fd;">
            <div class="text-[10.5px] font-extrabold text-sky-900 flex items-center gap-1">✅ Terverifikasi Foto</div>
            <div class="text-xl font-black text-sky-950 mt-0.5 leading-tight" style="font-variant-numeric:tabular-nums;">${verifiedZones} / ${managedZones.length} <span class="text-[11px] font-bold text-sky-800">Area</span></div>
            <div class="inline-block mt-1 px-2 py-0.5 rounded-full bg-sky-100 text-sky-800 text-[9.5px] font-extrabold">${verifyPct}% Selesai Diperiksa</div>
          </div>
        </div>
        <div class="mob4-card p-3 space-y-2.5">
          <div>
            <div class="text-[13px] font-extrabold text-slate-900">Galeri Dokumentasi Kebersihan</div>
            <div class="text-[10.5px] text-slate-500">Bukti visual sebelum &amp; sesudah pelaksanaan tugas</div>
          </div>
          <div class="flex items-center gap-1.5">
            <select aria-label="Filter Petugas Galeri" onchange="setMobGalleryStaff(this.value)" class="mob4-tap flex-1 min-w-0 px-2.5 rounded-xl border border-slate-300 bg-white text-[11.5px] font-bold text-slate-800">
              <option value="ALL" ${selStaff === 'ALL' ? 'selected' : ''}>Semua Petugas</option>
              ${managedStaff.map(st => `<option value="${escapeHtml(st.id)}" ${String(selStaff) === String(st.id) ? 'selected' : ''}>${escapeHtml(st.name)}</option>`).join('')}
            </select>
            <input aria-label="Filter Tanggal Galeri" type="date" value="${escapeHtml(selDate || '')}" onchange="setMobGalleryDate(this.value)" class="mob4-tap w-[124px] shrink-0 px-2 rounded-xl border border-slate-300 bg-white text-[11px] font-bold text-slate-800" />
            <button type="button" onclick="resetMobGalleryFilters()" aria-label="Reset Filter Galeri" title="Reset Filter" class="mob4-tap min-w-[40px] px-2 rounded-xl bg-slate-100 border border-slate-300 text-slate-700 font-bold text-xs shrink-0">↺</button>
          </div>
          <div class="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">${chips}</div>
        </div>`;
    }
    function setMobGalleryStaff(val) {
      const el = document.getElementById('gallery-staff-filter');
      if (el) el.value = val;
      uiState.galleryPageLimit = 12;
      renderGalleryView();
    }
    function setMobGalleryDate(val) {
      const el = document.getElementById('gallery-date-filter');
      if (el) el.value = val;
      uiState.galleryPageLimit = 12;
      renderGalleryView();
    }
    function resetMobGalleryFilters() {
      const sf = document.getElementById('gallery-staff-filter');
      const df = document.getElementById('gallery-date-filter');
      if (sf) sf.value = 'ALL';
      if (df) df.value = '';
      uiState.galleryPageLimit = 12;
      renderGalleryView();
    }

    function renderMobileRecapBento(ctx) {
      const box = document.getElementById('mob-recap-bento');
      if (!box) return;
      const isWaka = authState.role === 'WAKA_SARANA';
      const lateCnt = (ctx.periodAttendanceLogs || []).filter(a => isLateAttendance(a) && (ctx.selectedStaffId === 'ALL' || String(a.staffId) === String(ctx.selectedStaffId))).length;
      const izinCnt = (ctx.periodAttendanceLogs || []).filter(a => !isHadirAttendance(a) && (ctx.selectedStaffId === 'ALL' || String(a.staffId) === String(ctx.selectedStaffId))).length;
      const periods = [
        ['daily', 'Harian'],
        ['weekly', 'Mingguan'],
        ['monthly', 'Bulanan'],
        ['yearly', 'Tahunan']
      ];
      box.innerHTML = `
        <div class="mob4-card p-3 space-y-2.5">
          <div class="grid grid-cols-4 gap-1 p-1 rounded-xl bg-slate-100">
            ${periods.map(([k, lbl]) => `<button type="button" onclick="setMobRecapPeriod('${k}')" class="mob4-seg-btn ${ctx.selectedPeriod === k ? 'is-active' : ''}">${lbl}</button>`).join('')}
          </div>
          <div class="flex items-center gap-2">
            <select aria-label="Filter Petugas Rekapan" onchange="setMobRecapStaff(this.value)" class="mob4-tap flex-1 min-w-0 px-2.5 rounded-xl border border-slate-300 bg-white text-[11.5px] font-bold text-slate-800">
              <option value="ALL" ${ctx.selectedStaffId === 'ALL' ? 'selected' : ''}>${isCoordinatorScoped() ? `Semua Binaan (${ctx.managedStaff.length})` : `Semua Petugas (${ctx.managedStaff.length})`}</option>
              ${ctx.managedStaff.map(st => `<option value="${escapeHtml(st.id)}" ${String(ctx.selectedStaffId) === String(st.id) ? 'selected' : ''}>${escapeHtml(st.name)}</option>`).join('')}
            </select>
            <input aria-label="Filter Tanggal Rekapan" type="date" value="${escapeHtml(ctx.targetDate)}" onchange="syncRecapDateFilters(this.value)" class="mob4-tap w-[128px] shrink-0 px-2 rounded-xl border border-slate-300 bg-white text-[11px] font-bold text-slate-800" />
          </div>
        </div>

        <div class="grid grid-cols-2 gap-2.5">
          <div class="mob4-card p-3" style="background:#ecfdf5;border-color:#a7f3d0;">
            <div class="text-[10.5px] font-extrabold text-emerald-900">Progres Kebersihan</div>
            <div class="text-2xl font-black text-emerald-950 mt-0.5 leading-none" style="font-variant-numeric:tabular-nums;">${ctx.pctDone}%</div>
            <div class="w-full h-1.5 rounded-full bg-emerald-200/70 mt-2 overflow-hidden"><div class="h-full bg-emerald-600" style="width:${ctx.pctDone}%"></div></div>
            <div class="text-[10px] font-bold text-emerald-800 mt-1">${ctx.doneZones} / ${ctx.totalZones} Area Tuntas</div>
          </div>
          <div class="mob4-card p-3" style="background:#f0f9ff;border-color:#bae6fd;">
            <div class="text-[10.5px] font-extrabold text-sky-900">Presensi Tim</div>
            <div class="text-2xl font-black text-sky-950 mt-0.5 leading-none" style="font-variant-numeric:tabular-nums;">${ctx.effectivePresentCount} / ${ctx.targetCapacity}</div>
            <div class="text-[10px] font-bold text-sky-800 mt-2">Hadir Periode Ini</div>
            <div class="text-[10px] font-semibold text-sky-700 mt-0.5">${lateCnt} Telat • ${izinCnt} Izin</div>
          </div>
        </div>

        <div class="grid grid-cols-3 gap-2">
          <button type="button" onclick="scrollRecapSection('recap-issues-section')" class="mob4-tap rounded-xl px-2 py-2 text-center font-extrabold text-[11px] border" style="background:#fff1f2;border-color:#fecdd3;color:#be123c;">Kendala: ${ctx.openIssues}</button>
          <button type="button" onclick="scrollRecapSection('recap-badal-section')" class="mob4-tap rounded-xl px-2 py-2 text-center font-extrabold text-[11px] border" style="background:#fffbeb;border-color:#fde68a;color:#b45309;">Badal: ${ctx.badalCount}</button>
          <button type="button" onclick="uiState.mobAssetSubTab='loans';switchMainTab('assets')" class="mob4-tap rounded-xl px-2 py-2 text-center font-extrabold text-[11px] border" style="background:#f5f3ff;border-color:#ddd6fe;color:#6d28d9;">Pinjam: ${ctx.pendingSupplyCount}</button>
        </div>

        <div class="mob4-card p-3 space-y-2">
          <div class="flex items-center justify-between">
            <span class="text-xs font-extrabold text-slate-900">Dokumen &amp; Aksi</span>
            <button type="button" onclick="toggleMobLeaderboardExpand()" class="text-[10.5px] font-bold text-emerald-700">Top KPI ▼</button>
          </div>
          <div class="grid grid-cols-3 gap-2 text-center">
            <button type="button" onclick="openPdfOptionsModal()" class="mob4-tap flex flex-col items-center justify-center gap-1 rounded-xl p-2 border" style="background:#ecfdf5;border-color:#a7f3d0;color:#047857;">
              <span class="text-base leading-none">🖨️</span>
              <span class="text-[10.5px] font-extrabold leading-tight">Cetak PDF</span>
            </button>
            <button type="button" onclick="exportRecapExcel()" class="mob4-tap flex flex-col items-center justify-center gap-1 rounded-xl p-2 border" style="background:#f0fdf4;border-color:#bbf7d0;color:#15803d;">
              <span class="text-base leading-none">📗</span>
              <span class="text-[10.5px] font-extrabold leading-tight">Ekspor Excel</span>
            </button>
            <button type="button" onclick="openArchiveCenterModal()" class="mob4-tap flex flex-col items-center justify-center gap-1 rounded-xl p-2 border" style="background:#fffbeb;border-color:#fde68a;color:#b45309;">
              <span class="text-base leading-none">🗄️</span>
              <span class="text-[10.5px] font-extrabold leading-tight">${isWaka ? 'Arsip &amp; Reset' : 'Lihat Arsip'}</span>
            </button>
          </div>
        </div>`;
      // Padatkan Papan Peringkat secara default di HP
      const lb = document.getElementById('recap-gamification-leaderboard');
      if (lb && !lb.dataset.mobInit) {
        lb.classList.add('mob-lb-collapsed');
        lb.dataset.mobInit = '1';
      }
    }
    function setMobRecapPeriod(val) {
      uiState.recapPeriod = val;
      const sel = document.getElementById('recap-period-filter');
      if (sel) sel.value = val;
      renderRecapView();
    }
    function setMobRecapStaff(val) {
      const sel = document.getElementById('recap-exec-staff-filter');
      if (sel) sel.value = val;
      renderRecapView();
    }
    function scrollRecapSection(id) {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    function toggleMobLeaderboardExpand() {
      const lb = document.getElementById('recap-gamification-leaderboard');
      if (!lb) return;
      lb.classList.toggle('mob-lb-collapsed');
      lb.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    function renderMobileAssetsBento() {
      const box = document.getElementById('mob-assets-bento');
      if (!box) return;
      const subTab = uiState.mobAssetSubTab || 'fixed';
      const condFilter = uiState.mobAssetCondFilter || 'ALL';
      const lim = Number(uiState.mobAssetLimit || 20);
      const canEdit = isSarprasAdminRole();
      const showDesk = Boolean(document.getElementById('view-assets')?.classList.contains('mob-assets-show-desk'));

      const fixed = (appState.fixedAssets || []).map(item => {
        const nextDate = addDaysToISO(item.lastServiceDate, item.intervalDays);
        const daysLeft = diffDaysFromToday(nextDate);
        const status = daysLeft < 0 ? 'OVERDUE' : (daysLeft <= 14 ? 'WARNING' : 'SAFE');
        return { ...item, nextDate, daysLeft, status };
      });
      const overdueCnt = fixed.filter(x => x.status === 'OVERDUE').length;
      const warningCnt = fixed.filter(x => x.status === 'WARNING').length;
      const safeCnt = fixed.filter(x => x.status === 'SAFE').length;
      const cons = (appState.assets || []);
      const lowStockCnt = cons.filter(a => Number(a.stock) <= Number(a.minStock)).length;
      const reqs = (appState.supplyRequests || []).filter(r => r && !r._deleted && isStaffManagedByCurrentUser(r.staffId)).slice().reverse();

      const totalCount = subTab === 'consumable' ? cons.length : (subTab === 'loans' ? reqs.length : fixed.length);
      const goodCount = subTab === 'consumable' ? (cons.length - lowStockCnt) : (subTab === 'loans' ? reqs.filter(r => r.status === 'APPROVED').length : safeCnt);
      const goodPct = totalCount > 0 ? Math.round((goodCount / totalCount) * 100) : 100;
      const warnLabel = subTab === 'consumable' ? 'Menipis' : (subTab === 'loans' ? 'Menunggu' : 'Segera Servis');
      const warnCount = subTab === 'consumable' ? lowStockCnt : (subTab === 'loans' ? reqs.filter(r => r.status === 'PENDING').length : warningCnt);
      const badLabel = subTab === 'consumable' ? 'Habis' : (subTab === 'loans' ? 'Ditolak' : 'Jatuh Tempo');
      const badCount = subTab === 'consumable' ? cons.filter(a => Number(a.stock) <= 0).length : (subTab === 'loans' ? reqs.filter(r => r.status === 'REJECTED').length : overdueCnt);

      let cardsHtml = '';
      if (subTab === 'fixed') {
        const list = fixed.filter(x => condFilter === 'ALL' || (condFilter === 'WARN' && x.status === 'WARNING') || (condFilter === 'BAD' && x.status === 'OVERDUE')).sort((a, b) => a.daysLeft - b.daysLeft);
        cardsHtml = list.length === 0
          ? '<div class="mob4-card p-6 text-center text-xs text-slate-400">Tidak ada aset tetap pada filter ini.</div>'
          : list.slice(0, lim).map(item => {
              const badge = item.status === 'OVERDUE'
                ? `<span class="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[10px] font-extrabold shrink-0">Jatuh Tempo</span>`
                : item.status === 'WARNING'
                  ? `<span class="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-extrabold shrink-0">Segera (${item.daysLeft} hr)</span>`
                  : `<span class="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-extrabold shrink-0">Prima</span>`;
              return `
                <div class="mob4-card p-3 space-y-2 text-xs">
                  <div class="flex items-start justify-between gap-2">
                    <div class="min-w-0">
                      <div class="font-extrabold text-slate-900 truncate">${escapeHtml(item.name)}</div>
                      <div class="text-[10.5px] text-slate-500 mt-0.5">Lokasi: ${escapeHtml(item.zoneName)} • Siklus ${item.intervalDays} hr</div>
                    </div>
                    ${badge}
                  </div>
                  <div class="flex items-center justify-between gap-2 pt-1 border-t border-slate-100">
                    <span class="text-[10px] text-slate-500 font-mono">Servis: ${escapeHtml(item.nextDate)}</span>
                    ${canEdit ? `<button type="button" onclick="recordFixedAssetService('${escapeJsAttr(item.id)}')" class="mob4-tap px-3 rounded-xl bg-indigo-600 text-white font-extrabold text-[10.5px]">🛠️ Selesai Servis</button>` : ''}
                  </div>
                </div>`;
            }).join('') + (list.length > lim ? `<div class="text-center pt-1"><button type="button" onclick="uiState.mobAssetLimit=(uiState.mobAssetLimit||20)+20;renderMobileAssetsBento()" class="mob4-tap px-4 rounded-xl bg-slate-900 text-white font-bold text-xs">Muat Lebih Banyak (${list.length - lim} tersisa)</button></div>` : '');
      } else if (subTab === 'consumable') {
        const list = cons.filter(a => condFilter === 'ALL' || (condFilter === 'WARN' && Number(a.stock) <= Number(a.minStock)) || (condFilter === 'BAD' && Number(a.stock) <= 0));
        cardsHtml = list.length === 0
          ? '<div class="mob4-card p-6 text-center text-xs text-slate-400">Tidak ada barang gudang pada filter ini.</div>'
          : list.slice(0, lim).map(a => {
              const isLow = Number(a.stock) <= Number(a.minStock);
              return `
                <div class="mob4-card p-3 space-y-2 text-xs">
                  <div class="flex items-start justify-between gap-2">
                    <div class="min-w-0">
                      <div class="font-extrabold text-slate-900 truncate">${escapeHtml(a.name)}</div>
                      <div class="text-[10.5px] text-slate-500">${escapeHtml(a.code)} • ${escapeHtml(a.category)}</div>
                    </div>
                    <span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold shrink-0 ${isLow ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-800'}">${isLow ? 'Menipis' : 'Aman'}</span>
                  </div>
                  <div class="flex items-center justify-between gap-2 pt-1 border-t border-slate-100">
                    <span class="text-[11px] font-black ${isLow ? 'text-rose-700' : 'text-emerald-700'}">Stok: ${a.stock} ${escapeHtml(a.unit)} <span class="text-[10px] font-semibold text-slate-500">(Min ${a.minStock})</span></span>
                    ${canEdit ? `<button type="button" onclick="quickRestockAsset('${escapeJsAttr(a.id)}',1)" class="mob4-tap px-3 rounded-xl bg-emerald-600 text-white font-extrabold text-[10.5px]">+1 Stok</button>` : ''}
                  </div>
                </div>`;
            }).join('') + (list.length > lim ? `<div class="text-center pt-1"><button type="button" onclick="uiState.mobAssetLimit=(uiState.mobAssetLimit||20)+20;renderMobileAssetsBento()" class="mob4-tap px-4 rounded-xl bg-slate-900 text-white font-bold text-xs">Muat Lebih Banyak (${list.length - lim} tersisa)</button></div>` : '');
      } else {
        const list = reqs.filter(r => condFilter === 'ALL' || (condFilter === 'WARN' && r.status === 'PENDING') || (condFilter === 'BAD' && r.status === 'REJECTED'));
        cardsHtml = list.length === 0
          ? '<div class="mob4-card p-6 text-center text-xs text-slate-400">Belum ada pengajuan peminjaman/alat.</div>'
          : list.slice(0, lim).map(r => {
              const itemsText = (r.items || []).map(i => `${i.name} (${i.qty} ${i.unit})`).join(', ');
              return `
                <div class="mob4-card p-3 space-y-2 text-xs">
                  <div class="flex items-start justify-between gap-2">
                    <div class="min-w-0">
                      <div class="font-extrabold text-slate-900 truncate">${escapeHtml(r.staffName)}</div>
                      <div class="text-[10.5px] text-slate-500">${escapeHtml(r.createdAt || '')}</div>
                    </div>
                    <span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold shrink-0 ${r.status === 'PENDING' ? 'bg-amber-100 text-amber-800' : (r.status === 'APPROVED' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-700')}">${escapeHtml(r.status)}</span>
                  </div>
                  <div class="text-[11px] font-bold text-emerald-900">${escapeHtml(itemsText || '-')}</div>
                  ${r.status === 'PENDING' && canEdit ? `<div class="grid grid-cols-2 gap-2 pt-1 border-t border-slate-100">
                    <button type="button" onclick="approveOrRejectSupplyRequest('${escapeJsAttr(r.id)}','APPROVED')" class="mob4-tap rounded-xl bg-emerald-600 text-white font-extrabold text-[11px]">✅ ACC</button>
                    <button type="button" onclick="approveOrRejectSupplyRequest('${escapeJsAttr(r.id)}','REJECTED')" class="mob4-tap rounded-xl bg-rose-50 text-rose-700 border border-rose-200 font-extrabold text-[11px]">✕ Tolak</button>
                  </div>` : ''}
                </div>`;
            }).join('') + (list.length > lim ? `<div class="text-center pt-1"><button type="button" onclick="uiState.mobAssetLimit=(uiState.mobAssetLimit||20)+20;renderMobileAssetsBento()" class="mob4-tap px-4 rounded-xl bg-slate-900 text-white font-bold text-xs">Muat Lebih Banyak (${list.length - lim} tersisa)</button></div>` : '');
      }

      box.innerHTML = `
        <div class="grid grid-cols-3 gap-1 p-1 rounded-full bg-slate-100 border border-slate-200">
          <button type="button" onclick="setMobAssetSubTab('fixed')" class="mob4-seg-btn rounded-full ${subTab === 'fixed' ? 'is-active' : ''}">Aset Tetap</button>
          <button type="button" onclick="setMobAssetSubTab('consumable')" class="mob4-seg-btn rounded-full ${subTab === 'consumable' ? 'is-active' : ''}">Habis Pakai</button>
          <button type="button" onclick="setMobAssetSubTab('loans')" class="mob4-seg-btn rounded-full ${subTab === 'loans' ? 'is-active' : ''}">Peminjaman</button>
        </div>
        <div class="grid grid-cols-2 gap-2.5">
          <div class="mob4-card p-3" style="background:#f0f9ff;border-color:#bae6fd;">
            <div class="text-[10.5px] font-extrabold text-sky-900">Total Unit Aset</div>
            <div class="text-2xl font-black text-sky-950 mt-0.5 leading-tight" style="font-variant-numeric:tabular-nums;">${totalCount}</div>
            <div class="text-[10px] font-semibold text-sky-700">KIB Sekolah • Terdata</div>
          </div>
          <div class="mob4-card p-3" style="background:#ecfdf5;border-color:#a7f3d0;">
            <div class="text-[10.5px] font-extrabold text-emerald-900">Kondisi Baik</div>
            <div class="text-2xl font-black text-emerald-950 mt-0.5 leading-tight" style="font-variant-numeric:tabular-nums;">${goodCount}</div>
            <div class="text-[10px] font-semibold text-emerald-700">${goodPct}% Layak Pakai</div>
          </div>
        </div>
        <div class="grid grid-cols-2 gap-2">
          <button type="button" onclick="toggleMobAssetCond('WARN')" class="mob4-tap mob4-bento-filter ${condFilter === 'WARN' ? 'is-active' : ''} rounded-xl px-3 font-extrabold text-[11px] border text-left" style="background:#fffbeb;border-color:#fde68a;color:#b45309;">${warnLabel}: ${warnCount}</button>
          <button type="button" onclick="toggleMobAssetCond('BAD')" class="mob4-tap mob4-bento-filter ${condFilter === 'BAD' ? 'is-active' : ''} rounded-xl px-3 font-extrabold text-[11px] border text-left" style="background:#fff1f2;border-color:#fecdd3;color:#be123c;">${badLabel}: ${badCount}</button>
        </div>
        ${overdueCnt > 0 ? `<button type="button" onclick="setMobAssetSubTab('fixed');uiState.mobAssetCondFilter='BAD';renderMobileAssetsBento()" class="mob4-tap w-full rounded-xl px-3 py-2 flex items-center justify-between text-[11px] font-bold border" style="background:#f5f3ff;border-color:#ddd6fe;color:#5b21b6;"><span>Siklus Servis Berkala — ${overdueCnt} Jatuh Tempo</span><span class="font-extrabold">Lihat →</span></button>` : ''}
        <div class="flex items-center gap-2">
          ${canEdit ? `<button type="button" onclick="toggleMobAssetsDesktopForm()" class="mob4-tap flex-1 rounded-xl bg-emerald-600 text-white font-extrabold text-xs px-3">${showDesk ? 'Tutup Form' : '+ Tambah Aset'}</button>` : ''}
          <button type="button" onclick="exportAssetsExcel()" class="mob4-tap rounded-xl px-3 font-extrabold text-xs border" style="background:#f0fdf4;border-color:#bbf7d0;color:#15803d;">Excel</button>
          <button type="button" onclick="exportAssetsCSV()" class="mob4-tap rounded-xl px-3 font-extrabold text-xs border" style="background:#f0f9ff;border-color:#bae6fd;color:#0369a1;">CSV</button>
        </div>
        <div class="space-y-2">${cardsHtml}</div>`;
    }
    function setMobAssetSubTab(tab) {
      uiState.mobAssetSubTab = tab;
      uiState.mobAssetCondFilter = 'ALL';
      uiState.mobAssetLimit = 20;
      renderMobileAssetsBento();
    }
    function toggleMobAssetCond(cond) {
      uiState.mobAssetCondFilter = uiState.mobAssetCondFilter === cond ? 'ALL' : cond;
      uiState.mobAssetLimit = 20;
      renderMobileAssetsBento();
    }
    function toggleMobAssetsDesktopForm() {
      const view = document.getElementById('view-assets');
      if (!view) return;
      view.classList.toggle('mob-assets-show-desk');
      renderMobileAssetsBento();
    }

    function inferToiletUnitFloor(u) {
      const txt = `${u.name || ''} ${u.locationNote || ''}`.toLowerCase();
      if (/lt\.?\s*3|lantai\s*3/.test(txt)) return '3';
      if (/lt\.?\s*2|lantai\s*2/.test(txt)) return '2';
      return '1';
    }

    function renderMobileToiletBento() {
      const box = document.getElementById('mob-toilet-bento');
      if (!box) return;
      ensureToiletDataInitialized();
      const canEdit = isSarprasAdminRole();
      const todayIso = getTodayISO();
      const stFilter = uiState.mobToiletStatus || 'ALL';
      const flFilter = uiState.mobToiletFloor || 'ALL';
      const q = String(uiState.mobToiletSearch || '').trim().toLowerCase();
      const lim = Number(uiState.mobToiletLimit || 20);
      const showDesk = Boolean(document.getElementById('view-toilet')?.classList.contains('mob-toilet-show-desk'));

      const units = (appState.toiletUnits || []).filter(u => !isCoordinatorScoped() || !u.defaultStaffId || isStaffManagedByCurrentUser(u.defaultStaffId));
      const enriched = units.map(u => {
        const floor = inferToiletUnitFloor(u);
        const logsToday = (appState.cleaningLogs || []).filter(l => {
          if (!l || l._deleted) return false;
          if (normalizeISODate(l.date || l.dateTime) !== todayIso) return false;
          return (l.toiletUnitId && String(l.toiletUnitId) === String(u.id)) || (!l.toiletUnitId && u.zoneId && String(l.zoneId) === String(u.zoneId));
        });
        const hasShift = (sh) => logsToday.some(l => {
          const s = String(l.shift || '').toUpperCase();
          if (s) return s === sh;
          const hr = parseInt(String(l.time || '08:00').split(':')[0] || '8', 10);
          if (sh === 'PAGI') return hr < 11;
          if (sh === 'SIANG') return hr >= 11 && hr < 15;
          return hr >= 15;
        });
        const pagi = hasShift('PAGI'), siang = hasShift('SIANG'), sore = hasShift('SORE');
        const issue = (appState.issues || []).find(i => isOpenIssueRecord(i) && ((u.zoneId && String(i.zoneId) === String(u.zoneId)) || String(i.zoneName || '').toLowerCase() === String(u.name || '').toLowerCase()));
        const isClean = logsToday.length > 0 && !issue;
        const pjName = getStaffById(u.defaultStaffId)?.name || 'Belum diatur';
        const status = issue ? 'ISSUE' : (isClean ? 'CLEAN' : 'NEED');
        return { ...u, floor, pagi, siang, sore, issue, pjName, status };
      });

      const cntAll = enriched.length;
      const cntClean = enriched.filter(x => x.status === 'CLEAN').length;
      const cntNeed = enriched.filter(x => x.status === 'NEED').length;
      const cntIssue = enriched.filter(x => x.status === 'ISSUE').length;

      const filtered = enriched.filter(x => {
        if (stFilter !== 'ALL' && x.status !== stFilter) return false;
        if (flFilter !== 'ALL' && x.floor !== flFilter) return false;
        if (q && !`${x.name} ${x.locationNote || ''} ${x.pjName}`.toLowerCase().includes(q)) return false;
        return true;
      });

      const cardsHtml = filtered.length === 0
        ? '<div class="mob4-card p-6 text-center text-xs text-slate-400">Tidak ada unit toilet pada filter ini.</div>'
        : filtered.slice(0, lim).map(u => {
            const stBadge = u.status === 'ISSUE'
              ? '<span class="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[10px] font-extrabold shrink-0">⚠ Kendala</span>'
              : (u.status === 'CLEAN'
                ? '<span class="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-extrabold shrink-0">✓ Bersih</span>'
                : '<span class="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-extrabold shrink-0">Perlu Cek</span>');
            const shPill = (lbl, ok, shKey) => `<button type="button" onclick="openAdminToiletCheckModal('${escapeJsAttr(u.id)}','${todayIso}','${shKey}')" class="mob4-tap flex-1 rounded-xl text-[10.5px] font-extrabold border ${ok ? 'bg-emerald-50 border-emerald-300 text-emerald-800' : 'bg-slate-50 border-slate-200 text-slate-600'}">${lbl} ${ok ? '✓' : '•'}</button>`;
            return `
              <div class="mob4-card p-3.5 space-y-2 text-xs">
                <div class="flex items-start justify-between gap-2">
                  <div class="min-w-0">
                    <div class="font-extrabold text-slate-900 truncate">${escapeHtml(u.name)} • Lt. ${u.floor}</div>
                    <div class="text-[10.5px] text-slate-500 mt-0.5">PJ: ${escapeHtml(u.pjName)}</div>
                  </div>
                  ${stBadge}
                </div>
                ${u.issue ? `<div class="text-[10.5px] font-bold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-2 py-1">🔧 ${escapeHtml(u.issue.desc || 'Kendala dilaporkan')}</div>` : ''}
                <div class="grid grid-cols-3 gap-1.5 pt-0.5">
                  ${shPill('Pagi', u.pagi, 'PAGI')}
                  ${shPill('Siang', u.siang, 'SIANG')}
                  ${shPill('Sore', u.sore, 'SORE')}
                </div>
              </div>`;
          }).join('') + (filtered.length > lim ? `<div class="text-center pt-1"><button type="button" onclick="uiState.mobToiletLimit=(uiState.mobToiletLimit||20)+20;renderMobileToiletBento()" class="mob4-tap px-4 rounded-xl bg-slate-900 text-white font-bold text-xs">Muat Lebih Banyak (${filtered.length - lim} tersisa)</button></div>` : '');

      box.innerHTML = `
        <div class="flex items-center justify-between gap-2">
          <h2 class="text-[15px] font-extrabold text-slate-900">Perawatan Toilet</h2>
          ${canEdit ? `<button type="button" onclick="addCustomToiletUnit();renderMobileToiletBento();" class="mob4-tap px-3 rounded-full bg-emerald-600 text-white font-extrabold text-[11px] shrink-0">+ Tambah Unit</button>` : ''}
        </div>
        <div class="grid grid-cols-2 gap-2.5">
          <button type="button" onclick="setMobToiletStatus('ALL')" class="mob4-card mob4-tap mob4-bento-filter ${stFilter === 'ALL' ? 'is-active' : ''} p-3 text-left">
            <div class="text-[10.5px] font-bold text-slate-600">🚪 Total Unit</div>
            <div class="text-xl font-black text-slate-900 mt-0.5" style="font-variant-numeric:tabular-nums;">${cntAll}</div>
          </button>
          <button type="button" onclick="setMobToiletStatus('CLEAN')" class="mob4-card mob4-tap mob4-bento-filter ${stFilter === 'CLEAN' ? 'is-active' : ''} p-3 text-left" style="background:#ecfdf5;border-color:#a7f3d0;">
            <div class="text-[10.5px] font-bold text-emerald-800">✅ Bersih Hari Ini</div>
            <div class="text-xl font-black text-emerald-950 mt-0.5" style="font-variant-numeric:tabular-nums;">${cntClean}</div>
          </button>
          <button type="button" onclick="setMobToiletStatus('NEED')" class="mob4-card mob4-tap mob4-bento-filter ${stFilter === 'NEED' ? 'is-active' : ''} p-3 text-left" style="background:#fffbeb;border-color:#fde68a;">
            <div class="text-[10.5px] font-bold text-amber-800">🕒 Perlu Dibersihkan</div>
            <div class="text-xl font-black text-amber-950 mt-0.5" style="font-variant-numeric:tabular-nums;">${cntNeed}</div>
          </button>
          <button type="button" onclick="setMobToiletStatus('ISSUE')" class="mob4-card mob4-tap mob4-bento-filter ${stFilter === 'ISSUE' ? 'is-active' : ''} p-3 text-left" style="background:#fff1f2;border-color:#fecdd3;">
            <div class="text-[10.5px] font-bold text-rose-800">⚠️ Ada Kendala</div>
            <div class="text-xl font-black text-rose-950 mt-0.5" style="font-variant-numeric:tabular-nums;">${cntIssue}</div>
          </button>
        </div>
        <div class="mob4-card p-3 space-y-2">
          <input id="mob-toilet-search-input" type="text" value="${escapeHtml(uiState.mobToiletSearch || '')}" oninput="onMobToiletSearchInput(this.value)" placeholder="🔍 Cari nama / lokasi toilet..." class="mob4-tap w-full px-3 rounded-xl border border-slate-300 bg-white text-xs font-semibold" />
          <div class="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            ${[['ALL','Semua'],['1','Lt. 1'],['2','Lt. 2'],['3','Lt. 3']].map(([k, lbl]) => `<button type="button" onclick="uiState.mobToiletFloor='${k}';renderMobileToiletBento()" class="mob4-chip ${flFilter === k ? 'is-active' : ''}">${lbl}</button>`).join('')}
          </div>
        </div>
        <div class="space-y-2">${cardsHtml}</div>
        <div class="grid grid-cols-2 gap-2 pt-1">
          <button type="button" onclick="toggleMobToiletDesktopPanel('jadwal')" class="mob4-tap rounded-xl border border-slate-300 bg-white text-slate-800 font-bold text-[11px]">${showDesk ? 'Tutup Tabel' : '📅 Jadwal Lengkap'}</button>
          <button type="button" onclick="toggleMobToiletDesktopPanel('kerusakan')" class="mob4-tap rounded-xl border border-rose-200 bg-rose-50 text-rose-800 font-bold text-[11px]">📖 Buku Kerusakan</button>
        </div>`;
    }
    function onMobToiletSearchInput(val) {
      uiState.mobToiletSearch = val;
      uiState.mobToiletLimit = 20;
      renderMobileToiletBento();
      const inp = document.getElementById('mob-toilet-search-input');
      if (inp) { inp.focus(); try { inp.setSelectionRange(val.length, val.length); } catch {} }
    }
    function setMobToiletStatus(st) {
      uiState.mobToiletStatus = st;
      uiState.mobToiletLimit = 20;
      renderMobileToiletBento();
    }
    function toggleMobToiletDesktopPanel(sub) {
      const view = document.getElementById('view-toilet');
      if (!view) return;
      if (sub && !view.classList.contains('mob-toilet-show-desk')) {
        view.classList.add('mob-toilet-show-desk');
        switchToiletSubTab(sub);
      } else {
        view.classList.toggle('mob-toilet-show-desk');
      }
      renderMobileToiletBento();
    }

    document.addEventListener('DOMContentLoaded', () => {
      const wibYearNow = getCurrentWibYear();
      const cloudBadge = document.getElementById('mob-cloud-badge');
      if (cloudBadge) cloudBadge.textContent = `v${APP_VERSION} • Live`;
      const mobSelfYr = document.getElementById('mob-self-recap-year');
      if (mobSelfYr) mobSelfYr.textContent = wibYearNow;
      ['toilet-ctrl-year-filter', 'pdf-month-year', 'pdf-year-single', 'pdf-toilet-year'].forEach(id => {
        const el = document.getElementById(id);
        if (el && !el.value) el.value = wibYearNow;
      });
      loadState();
      loadCloudConfig();
      syncTrustedServerTime(false);
      populateCoordinatorFilterSelect();
      initLoginFromURL();
      updateNavBadges();
      checkAbsentAttendanceAlert();
      renderWakaNotifications();
      renderAnnouncementsEverywhere();
      startLiveClock();

      if (cloudConfig.webAppUrl) {
        pullFromGoogleSheets(false);
        startCloudBackgroundPolling();
      }

      const splash = document.getElementById('app-boot-splash');
      if (splash) {
        requestAnimationFrame(() => {
          splash.classList.add('is-fading');
          setTimeout(() => {
            splash.remove();
            document.getElementById('app-boot-splash-style')?.remove();
          }, 300);
        });
      }
    });
