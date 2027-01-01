// =============================================================================
// js/04-gallery-kpi-recap.js — Galeri Dokumentasi, Engine KPI & Leaderboard, Rekapan, Badal & Aset Gudang
// =============================================================================
    function renderGalleryView() {
      const grid = document.getElementById('gallery-grid');
      if (!grid) return;
      const managedStaff = getManagedStaffList();
      const staffFilter = document.getElementById('gallery-staff-filter');
      if (staffFilter) {
        const prevVal = staffFilter.value || 'ALL';
        const allLabel = isCoordinatorScoped() ? `Semua Petugas Binaan (${managedStaff.length} Orang)` : 'Semua Petugas';
        staffFilter.innerHTML = `<option value="ALL">${escapeHtml(allLabel)}</option>` +
          managedStaff.map(s => `<option value="${escapeHtml(s.id)}">${escapeHtml(s.name)}</option>`).join('');
        staffFilter.value = (prevVal === 'ALL' || managedStaff.some(s => String(s.id) === String(prevVal))) ? prevVal : 'ALL';
      }
      if (isCoordinatorScoped() && managedStaff.length === 0) {
        renderMobileGalleryBento([], managedStaff, 'ALL', '');
        grid.innerHTML = `<div class="col-span-full">${getCoordinatorEmptyStateHtml('galeri dokumentasi')}</div>`;
        return;
      }
      const selStaff = staffFilter?.value || 'ALL';
      const selDate = normalizeISODate(document.getElementById('gallery-date-filter')?.value || '');

      const logs = (appState.cleaningLogs || []).filter(l => {
        if (!l || l._deleted) return false;
        if (!isStaffManagedByCurrentUser(l.staffId)) return false;
        if (selStaff !== 'ALL' && String(l.staffId) !== String(selStaff)) return false;
        if (selDate && normalizeISODate(l.date) !== selDate) return false;
        return true;
      }).slice().reverse();

      renderMobileGalleryBento(logs, managedStaff, selStaff, selDate);
      if (logs.length === 0) {
        grid.innerHTML = `<div class="col-span-full bg-white rounded-2xl border border-slate-200 p-8 text-center text-xs text-slate-400">Belum ada dokumentasi kebersihan pada filter ini.</div>`;
        return;
      }

      const galLimit = Number(uiState.galleryPageLimit || 12);
      const galSlice = logs.slice(0, galLimit);
      const galMoreBtn = logs.length > galLimit
        ? `<div class="col-span-full text-center pt-1"><button type="button" onclick="uiState.galleryPageLimit=(uiState.galleryPageLimit||12)+12;renderGalleryView()" class="amb-tap px-4 py-2 rounded-xl bg-slate-900 text-white font-bold text-xs">Muat Lebih Banyak (${logs.length - galLimit} tersisa)</button></div>`
        : '';
      grid.innerHTML = galSlice.map(l => `
        <div class="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-2xs space-y-2.5 text-xs">
          <div class="flex items-start justify-between gap-2">
            <div>
              <div class="font-extrabold text-slate-900">${escapeHtml(l.zoneName)}</div>
              <div class="text-[11px] text-slate-500">${escapeHtml(l.staffName)} • ${escapeHtml(l.dateTime || l.date)}</div>
            </div>
            <span class="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-extrabold">✓ Bersih</span>
          </div>
          <div class="grid grid-cols-2 gap-2">
            <div class="space-y-1">
              <div class="text-[10px] font-bold text-slate-400 uppercase">Sebelum</div>
              ${l.beforePhoto
                ? `<img src="${escapeHtml(resolvePhotoUrl(l.beforePhoto))}" onerror="handlePhotoImgError(this,'${escapeJsAttr(l.beforePhoto)}')" onclick="openPhotoLightbox('${escapeJsAttr(l.beforePhoto)}','Sebelum - ${escapeJsAttr(l.zoneName)}','${escapeJsAttr(l.staffName)}')" loading="lazy" decoding="async" class="w-full aspect-[4/3] md:aspect-auto md:h-28 object-cover rounded-xl border border-slate-200 cursor-pointer" />`
                : `<div class="w-full h-28 rounded-xl bg-slate-100 flex items-center justify-center text-[10px] text-slate-400">Tanpa Foto</div>`}
            </div>
            <div class="space-y-1">
              <div class="text-[10px] font-bold text-emerald-600 uppercase">Sesudah</div>
              ${l.afterPhoto
                ? `<img src="${escapeHtml(resolvePhotoUrl(l.afterPhoto))}" onerror="handlePhotoImgError(this,'${escapeJsAttr(l.afterPhoto)}')" onclick="openPhotoLightbox('${escapeJsAttr(l.afterPhoto)}','Sesudah - ${escapeJsAttr(l.zoneName)}','${escapeJsAttr(l.staffName)}')" loading="lazy" decoding="async" class="w-full aspect-[4/3] md:aspect-auto md:h-28 object-cover rounded-xl border border-emerald-200 cursor-pointer" />`
                : `<div class="w-full h-28 rounded-xl bg-emerald-50 flex items-center justify-center text-[10px] text-emerald-600 font-bold">✓ Terlapor</div>`}
            </div>
          </div>
          ${l.note ? `<div class="text-[11px] text-slate-600 bg-slate-50 p-2 rounded-xl">📝 ${escapeHtml(l.note)}</div>` : ''}
        </div>
      `).join('') + galMoreBtn;
    }

    function renderMobileIssueTracking() {
      const st = getStaffById(authState.staffId);
      const box = document.getElementById('mobile-issue-status-list');
      if (!st || !box) return;
      const myIssues = (appState.issues || []).filter(i => i && !i._deleted && String(i.staffId) === String(st.id)).slice().reverse();
      if (myIssues.length === 0) {
        box.innerHTML = `<div class="p-3 rounded-2xl bg-slate-50 text-slate-400 text-center">Belum ada laporan kendala yang Anda kirim.</div>`;
        return;
      }
      box.innerHTML = myIssues.map(i => `
        <div class="p-3 rounded-2xl border ${i.resolved ? 'bg-emerald-50/60 border-emerald-200' : 'bg-rose-50/50 border-rose-200'} space-y-1">
          <div class="flex items-center justify-between gap-2">
            <span class="font-extrabold text-slate-900">${escapeHtml(i.zoneName)}</span>
            <span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold ${i.resolved ? 'bg-emerald-600 text-white' : 'bg-amber-100 text-amber-800'}">${escapeHtml(i.status)}</span>
          </div>
          <div class="text-[11px] text-slate-700">${escapeHtml(i.category)}: ${escapeHtml(i.desc)}</div>
          <div class="text-[10px] text-slate-500">Dilaporkan: ${escapeHtml(i.createdAt)}${i.resolvedAt ? ` • Selesai: ${escapeHtml(i.resolvedAt)}` : ''}</div>
          ${i.handlerNote ? `<div class="text-[10px] font-bold text-emerald-800">🛠️ Catatan Sarpras: ${escapeHtml(i.handlerNote)}</div>` : ''}
        </div>
      `).join('');
    }

    function renderRecapDonutCard(label, count, total, color) {
      const pct = total > 0 ? Math.round((count / total) * 100) : 0;
      return `
        <div class="p-2.5 rounded-2xl bg-slate-50 border border-slate-100 text-center space-y-1">
          <div class="text-base font-black" style="color:${color}">${count}</div>
          <div class="text-[10px] font-extrabold text-slate-700">${label}</div>
          <div class="w-full h-1.5 rounded-full bg-slate-200 overflow-hidden">
            <div class="h-full" style="width:${pct}%;background:${color}"></div>
          </div>
        </div>
      `;
    }

    function syncRecapDateFilters(val) {
      const norm = normalizeISODate(val) || getTodayISO();
      const attInput = document.getElementById('recap-att-date-filter');
      if (attInput) attInput.value = norm;
      renderRecapView();
    }

    // =========================================================================
    // ENGINE PERHITUNGAN SKOR KPI OTOMATIS & GAMIFICATION LEADERBOARD
    // =========================================================================
    function computeStaffKpiMetrics(targetDate = getTodayISO()) {
      const normDate = normalizeISODate(targetDate);
      const activeBadals = Object.values(appState.badalAssignments || {});

      const metrics = getManagedStaffList().map(st => {
        // Kebersihan Area (40 Poin)
        const myZones = appState.zones.filter(z => String(getEffectiveAssignee(z).staff?.id) === String(st.id));
        const doneZones = myZones.filter(z => isZoneCompletedOnDate(z, normDate));
        const cleanRatio = myZones.length > 0 ? (doneZones.length / myZones.length) : 1;
        const scoreClean = Math.round(cleanRatio * 40);

        // Kedisiplinan Presensi (30 Poin) - Otomatis penuh (30 pts) jika berstatus ASN
        const isAsnExempt = isStaffExemptFromLocalAttendance(st);
        const attToday = (appState.attendanceLogs || []).find(a =>
          String(a.staffId) === String(st.id) && normalizeISODate(a.date) === normDate
        );
        const totalLateMin = isAsnExempt ? 0 : (appState.attendanceLogs || [])
          .filter(a => String(a.staffId) === String(st.id))
          .reduce((acc, a) => acc + (Number(a.lateMinutes) || 0), 0);

        let scoreDiscipline = isAsnExempt ? 30 : 15; // ASN langsung 30 pts; Non-ASN nilai dasar 15 jika belum tap
        if (!isAsnExempt && attToday) {
          if (isHadirAttendance(attToday)) {
            scoreDiscipline = isLateAttendance(attToday)
              ? Math.max(18, 30 - Math.min(12, Math.ceil((Number(attToday.lateMinutes) || 5) / 3)))
              : 30;
          } else if (isIzinAttendance(attToday) && attToday.approvalStatus === 'APPROVED') {
            scoreDiscipline = 26;
          }
        }
        // Penalti ringan akumulasi keterlambatan historis (hanya untuk Non-ASN)
        if (!isAsnExempt) {
          scoreDiscipline = Math.max(10, scoreDiscipline - Math.min(5, Math.floor(totalLateMin / 30)));
        }

        // Kontribusi Badal & Kelengkapan Dokumentasi Foto (30 Poin = 15 + 15)
        const myBadalCount = activeBadals.filter(b => String(b.substituteId) === String(st.id)).length;
        const scoreBadal = myBadalCount > 0 ? 15 : 10;

        const logsToday = (appState.cleaningLogs || []).filter(l =>
          String(l.staffId) === String(st.id) && normalizeISODate(l.date) === normDate
        );
        const photoLogsCount = logsToday.filter(l => Boolean(l.beforePhoto || l.afterPhoto)).length;
        const scorePhoto = logsToday.length > 0
          ? Math.round((photoLogsCount / logsToday.length) * 15)
          : 8;

        const totalScore = Math.min(100, scoreClean + scoreDiscipline + scoreBadal + scorePhoto);

        // Lencana Penghargaan Otomatis (Badges)
        const badges = [];
        if (isAsnExempt) {
          badges.push({ icon: '🏛️', label: 'ASN (Presensi Dinas)', cls: 'bg-indigo-100 text-indigo-800 border-indigo-200' });
        } else if (attToday && isHadirAttendance(attToday) && !isLateAttendance(attToday)) {
          badges.push({ icon: '⚡', label: 'Pejuang Subuh', cls: 'bg-sky-100 text-sky-800 border-sky-200' });
        }
        if (myZones.length > 0 && doneZones.length === myZones.length) {
          badges.push({ icon: '✨', label: 'Zero Kotor 100%', cls: 'bg-emerald-100 text-emerald-800 border-emerald-200' });
        }
        if (myBadalCount > 0) {
          badges.push({ icon: '🤝', label: `Pahlawan Badal (${myBadalCount})`, cls: 'bg-amber-100 text-amber-900 border-amber-300' });
        }
        if (photoLogsCount >= 2) {
          badges.push({ icon: '📸', label: 'Dokumentator Aktif', cls: 'bg-purple-100 text-purple-800 border-purple-200' });
        }

        let predicate = { label: 'Perlu Pembinaan', cls: 'bg-rose-100 text-rose-700' };
        if (totalScore >= 88) predicate = { label: '🏆 Teladan Utama', cls: 'bg-emerald-100 text-emerald-800' };
        else if (totalScore >= 75) predicate = { label: '⭐ Sangat Baik', cls: 'bg-sky-100 text-sky-800' };
        else if (totalScore >= 60) predicate = { label: '✓ Baik', cls: 'bg-amber-100 text-amber-800' };

        return {
          staff: st,
          totalZones: myZones.length,
          doneZones: doneZones.length,
          cleanPct: Math.round(cleanRatio * 100),
          scoreClean,
          scoreDiscipline,
          scoreBadal,
          scorePhoto,
          totalScore,
          totalLateMin,
          myBadalCount,
          photoLogsCount,
          badges,
          predicate
        };
      });

      metrics.sort((a, b) =>
        b.totalScore - a.totalScore ||
        b.doneZones - a.doneZones ||
        a.totalLateMin - b.totalLateMin
      );

      metrics.forEach((m, idx) => { m.rank = idx + 1; });
      return metrics;
    }

    function getPeriodDateKeys(period, anchorDateStr) {
      const parsed = anchorDateStr ? new Date(`${anchorDateStr}T12:00:00`) : new Date();
      const ref = Number.isNaN(parsed.getTime()) ? new Date() : parsed;
      const keys = new Set();

      if (period === 'daily') {
        const yyyy = ref.getFullYear();
        const mm = String(ref.getMonth() + 1).padStart(2, '0');
        const dd = String(ref.getDate()).padStart(2, '0');
        keys.add(`${yyyy}-${mm}-${dd}`);
        return keys;
      }

      if (period === 'weekly') {
        const dayIdx = (ref.getDay() + 6) % 7; // Senin = 0, Minggu = 6
        const start = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate() - dayIdx, 12, 0, 0, 0);
        for (let i = 0; i < 7; i++) {
          const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i, 12, 0, 0, 0);
          const yyyy = d.getFullYear();
          const mm = String(d.getMonth() + 1).padStart(2, '0');
          const dd = String(d.getDate()).padStart(2, '0');
          keys.add(`${yyyy}-${mm}-${dd}`);
        }
        return keys;
      }

      if (period === 'monthly') {
        const y = ref.getFullYear();
        const m = ref.getMonth();
        const daysInMonth = new Date(y, m + 1, 0).getDate();
        for (let ddNum = 1; ddNum <= daysInMonth; ddNum++) {
          const mm = String(m + 1).padStart(2, '0');
          const dd = String(ddNum).padStart(2, '0');
          keys.add(`${y}-${mm}-${dd}`);
        }
        return keys;
      }

      if (period === 'yearly') {
        const y = ref.getFullYear();
        const start = new Date(y, 0, 1, 12, 0, 0, 0);
        const end = new Date(y, 11, 31, 12, 0, 0, 0);
        for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
          const yyyy = d.getFullYear();
          const mm = String(d.getMonth() + 1).padStart(2, '0');
          const dd = String(d.getDate()).padStart(2, '0');
          keys.add(`${yyyy}-${mm}-${dd}`);
        }
        return keys;
      }

      return keys;
    }

    function renderRecapView() {
      updateRolloverBannerAndArchiveLabels();
      renderEarlyLeaveApprovalPanel();
      const todayIso = getTodayISO();
      const execDateInput = document.getElementById('recap-exec-date-filter');
      if (execDateInput && !execDateInput.value) execDateInput.value = todayIso;
      const targetDate = normalizeISODate(execDateInput?.value || todayIso);

      // Buat otomatis dropdown pilihan periode jika belum ada di HTML
      let periodSel = document.getElementById('recap-period-filter');
      if (!periodSel && execDateInput && execDateInput.parentElement) {
        periodSel = document.createElement('select');
        periodSel.id = 'recap-period-filter';
        periodSel.className = execDateInput.className || 'px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold bg-white text-slate-700';
        periodSel.innerHTML = `
          <option value="daily">📅 Harian</option>
          <option value="weekly">🗓️ Mingguan</option>
          <option value="monthly">📆 Bulanan</option>
          <option value="yearly">🗃️ Tahunan</option>
        `;
        periodSel.value = uiState.recapPeriod || 'daily';
        periodSel.addEventListener('change', () => {
          uiState.recapPeriod = periodSel.value;
          renderRecapView();
        });
        execDateInput.insertAdjacentElement('afterend', periodSel);
      }
      const selectedPeriod = periodSel?.value || uiState.recapPeriod || 'daily';

      const periodLabels = {
        daily: 'Harian',
        weekly: 'Mingguan',
        monthly: 'Bulanan',
        yearly: 'Tahunan'
      };
      const periodLabel = periodLabels[selectedPeriod] || 'Harian';

      const managedStaff = getManagedStaffList();
      const execStaffSel = document.getElementById('recap-exec-staff-filter');
      if (execStaffSel) {
        const prevSel = execStaffSel.value || 'ALL';
        const allOptLabel = isCoordinatorScoped()
          ? `👥 Semua Petugas Binaan (${managedStaff.length} Orang)`
          : `👥 Semua Petugas (${managedStaff.length} Orang)`;
        execStaffSel.innerHTML = `<option value="ALL">${escapeHtml(allOptLabel)}</option>` +
          managedStaff.map(s => `<option value="${escapeHtml(s.id)}">${escapeHtml(s.name)}</option>`).join('');
        execStaffSel.value = (prevSel === 'ALL' || managedStaff.some(s => String(s.id) === String(prevSel))) ? prevSel : 'ALL';
      }
      const selectedStaffId = execStaffSel?.value || 'ALL';

      if (isCoordinatorScoped() && managedStaff.length === 0) {
        const kpiE = document.getElementById('recap-kpi-cards');
        if (kpiE) kpiE.innerHTML = `<div class="col-span-full">${getCoordinatorEmptyStateHtml('rekapan & KPI')}</div>`;
        const lbE = document.getElementById('recap-gamification-leaderboard');
        if (lbE) lbE.innerHTML = '';
        const cgE = document.getElementById('corr-zones-grid');
        if (cgE) cgE.innerHTML = '';
        const tbE = document.getElementById('recap-staff-tbody');
        if (tbE) tbE.innerHTML = `<tr><td colspan="7" class="py-4 text-center text-amber-800">Belum ada petugas binaan untuk koordinator ini.</td></tr>`;
        renderRecapAttendanceSection();
        renderRecapIssuesSection();
        renderRecapBadalAndUnassignedSection();
        renderRecapExtraTasksSection(targetDate, selectedPeriod, 'ALL');
        return;
      }

      const allKpiMetrics = computeStaffKpiMetrics(targetDate);
      const filteredKpiMetrics = selectedStaffId === 'ALL'
        ? allKpiMetrics
        : allKpiMetrics.filter(m => String(m.staff.id) === String(selectedStaffId));

      const filteredStaff = selectedStaffId === 'ALL'
        ? managedStaff
        : managedStaff.filter(s => String(s.id) === String(selectedStaffId));

      const managedZones = isCoordinatorScoped() ? (appState.zones || []).filter(isZoneManagedByCurrentUser) : (appState.zones || []);
      const filteredZones = selectedStaffId === 'ALL'
        ? managedZones
        : managedZones.filter(z => String(getEffectiveAssignee(z).staff?.id) === String(selectedStaffId));

      const totalZones = filteredZones.length;
      const doneZones = filteredZones.filter(z => isZoneCompletedOnDate(z, targetDate)).length;
      const pctDone = totalZones > 0 ? Math.round((doneZones / totalZones) * 100) : 0;
      const openIssues = (appState.issues || []).filter(i => isOpenIssueRecord(i) && (isStaffManagedByCurrentUser(i.staffId) || isZoneManagedByCurrentUser(appState.zones.find(z => String(z.id) === String(i.zoneId)))) && (selectedStaffId === 'ALL' || String(i.staffId) === String(selectedStaffId))).length;
      const nonAsnFiltered = filteredStaff.filter(s => !isStaffExemptFromLocalAttendance(s));
      const asnCountFiltered = filteredStaff.length - nonAsnFiltered.length;

      // Filter attendanceLogs dari Google Sheets sesuai periode (daily / weekly / monthly / yearly)
      const periodAttendanceLogs = filterAttendanceByPeriod(
        appState.attendanceLogs || [],
        selectedPeriod,
        targetDate
      );

      const hadirInPeriod = periodAttendanceLogs.filter(a =>
        isHadirAttendance(a) &&
        !isStaffExemptFromLocalAttendance(a.staffId) &&
        (selectedStaffId === 'ALL' || String(a.staffId) === String(selectedStaffId))
      ).length;

      const avgKpiScore = filteredKpiMetrics.length > 0
        ? Math.round(filteredKpiMetrics.reduce((acc, m) => acc + m.totalScore, 0) / filteredKpiMetrics.length)
        : 0;

      const periodDateKeys = getPeriodDateKeys(selectedPeriod, targetDate);
      const periodDayCount = Math.max(1, periodDateKeys.size);
      const targetCapacity = filteredStaff.length * periodDayCount;
      const effectivePresentCount = hadirInPeriod + (asnCountFiltered * periodDayCount);
      const attendancePct = targetCapacity > 0 ? Math.round((effectivePresentCount / targetCapacity) * 100) : 100;

      const pendingSupplyCount = (appState.supplyRequests || []).filter(r =>
        r && !r._deleted && r.status === 'PENDING' && isStaffManagedByCurrentUser(r.staffId) && (selectedStaffId === 'ALL' || String(r.staffId) === String(selectedStaffId))
      ).length;

      renderMobileRecapBento({
        selectedPeriod, targetDate, selectedStaffId, managedStaff,
        pctDone, doneZones, totalZones, effectivePresentCount, targetCapacity,
        hadirInPeriod, asnCountFiltered, periodAttendanceLogs,
        openIssues, pendingSupplyCount,
        badalCount: Object.keys(appState.badalAssignments || {}).length + (appState.badalLogs || []).filter(b => b && !b._deleted && isStaffManagedByCurrentUser(b.absentStaffId)).length
      });
      const kpi = document.getElementById('recap-kpi-cards');
      if (kpi) {
        kpi.innerHTML = `
          <div class="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
            <div class="text-[11px] font-bold text-slate-500">CAPAIAN KEBERSIHAN</div>
            <div class="text-xl font-black text-emerald-700 mt-1">${pctDone}% <span class="text-xs font-bold text-slate-500">(${doneZones}/${totalZones})</span></div>
            <div class="w-full h-1.5 rounded-full bg-slate-100 mt-2 overflow-hidden"><div class="h-full bg-emerald-600" style="width:${pctDone}%"></div></div>
          </div>
          <div class="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
            <div class="text-[11px] font-bold text-slate-500">KEHADIRAN PETUGAS (${periodLabel.toUpperCase()})</div>
            <div class="text-xl font-black text-sky-700 mt-1">${effectivePresentCount} / ${targetCapacity} <span class="text-xs font-bold text-slate-500">(${attendancePct}%)</span></div>
            <div class="text-[10px] text-slate-500 mt-1">${nonAsnFiltered.length > 0 ? `Non-ASN (${periodLabel}): ${hadirInPeriod} hadir` : 'Status: ASN'}${asnCountFiltered > 0 && nonAsnFiltered.length > 0 ? ` • +${asnCountFiltered * periodDayCount} ASN` : ''}</div>
          </div>
          <div class="bg-white p-4 rounded-2xl border border-amber-200 bg-amber-50/30 shadow-2xs">
            <div class="text-[11px] font-bold text-amber-800">RATA-RATA SKOR KPI</div>
            <div class="text-xl font-black text-amber-600 mt-1">${avgKpiScore} <span class="text-xs font-bold text-slate-500">/ 100 Poin</span></div>
            <div class="text-[10px] text-slate-500 mt-1">Penilaian otomatis multi-indikator</div>
          </div>
          <div class="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
            <div class="text-[11px] font-bold text-slate-500">KENDALA SARANA AKTIF</div>
            <div class="text-xl font-black text-rose-600 mt-1">${openIssues} Tiket</div>
            <div class="text-[10px] text-slate-400 mt-1">Menunggu / sedang diproses</div>
          </div>
          <div class="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
            <div class="text-[11px] font-bold text-slate-500">AJUAN ALAT KEBERSIHAN</div>
            <div class="text-xl font-black text-indigo-700 mt-1">${pendingSupplyCount} Pending</div>
            <div class="text-[10px] text-slate-400 mt-1">Terhubung ke Gudang</div>
          </div>
        `;
      }
    
      // Render Papan Peringkat Podium Top 3 (Gamification Leaderboard)
      const lbBox = document.getElementById('recap-gamification-leaderboard');
      if (lbBox && allKpiMetrics.length > 0) {
        const top3 = allKpiMetrics.slice(0, 3);
        const medals = [
          { icon: '🥇', title: 'JUARA 1 • PETUGAS TELADAN', ring: 'border-amber-400 bg-amber-500/15', scoreColor: 'text-amber-300' },
          { icon: '🥈', title: 'JUARA 2 • KINERJA PRIMA', ring: 'border-slate-300 bg-white/10', scoreColor: 'text-slate-200' },
          { icon: '🥉', title: 'JUARA 3 • DISIPLIN TERBAIK', ring: 'border-orange-400 bg-orange-500/15', scoreColor: 'text-orange-300' }
        ];
        const isKpiVisibleOnMobile = Boolean(appState.showKpiOnPetugasMobile);
        const isWakaRole = authState.role === 'WAKA_SARANA';

        lbBox.innerHTML = `
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div class="flex items-center gap-2">
                <span class="text-lg">🏆</span>
                <h3 class="text-sm sm:text-base font-black tracking-tight">Papan Peringkat Kinerja Petugas (KPI Leaderboard)</h3>
                <span class="px-2.5 py-0.5 rounded-full bg-amber-400/20 border border-amber-400/40 text-amber-300 text-[10px] font-extrabold">Auto-Gamification</span>
              </div>
              <p class="text-[11px] text-slate-300 mt-0.5">Peringkat dihitung otomatis dari ketuntasan area (40%), ketepatan absen WIB (30%), solidaritas badal (15%), dan foto bukti (15%)</p>
            </div>
            <div class="flex flex-wrap items-center gap-2 no-print">
              ${isWakaRole ? `
                <button type="button" onclick="toggleKpiVisibilityOnPetugasMobile()" class="px-3 py-1.5 rounded-xl text-[11px] font-extrabold border transition flex items-center gap-1.5 ${isKpiVisibleOnMobile ? 'bg-emerald-600 hover:bg-emerald-700 border-emerald-400 text-white' : 'bg-slate-800 hover:bg-slate-700 border-slate-500 text-amber-300'}">
                  <span>${isKpiVisibleOnMobile ? '👁️ KPI di HP Petugas: TAMPIL' : '🙈 KPI di HP Petugas: DISEMBUNYIKAN'}</span>
                </button>
              ` : ''}
              <span class="px-3 py-1.5 rounded-xl bg-white/10 text-[11px] font-bold text-emerald-300">📅 Periode: ${formatIndonesianDateWithDay(targetDate)}</span>
            </div>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
            ${top3.map((m, idx) => {
              const md = medals[idx];
              return `
                <div class="p-3.5 rounded-2xl border-2 ${md.ring} backdrop-blur-xs space-y-2.5">
                  <div class="flex items-center justify-between">
                    <span class="text-[10px] font-black tracking-wider uppercase ${md.scoreColor}">${md.icon} ${escapeHtml(md.title)}</span>
                    <span class="text-lg font-black ${md.scoreColor}">${m.totalScore} <span class="text-[10px] font-bold text-slate-300">pts</span></span>
                  </div>
                  <div class="flex items-center gap-3">
                    <div class="w-11 h-11 rounded-2xl overflow-hidden border border-white/30 shrink-0">${renderAvatarHTML(m.staff.avatar, m.staff.name, m.staff.color)}</div>
                    <div class="min-w-0">
                      <div class="font-extrabold text-sm text-white truncate">${escapeHtml(m.staff.name)}</div>
                      <div class="text-[11px] text-slate-300">Bersih: <strong>${m.doneZones}/${m.totalZones}</strong> (${m.cleanPct}%) • Telat: <strong>${m.totalLateMin}m</strong></div>
                    </div>
                  </div>
                  <div class="flex flex-wrap gap-1 pt-0.5">
                    ${m.badges.length > 0
                      ? m.badges.map(b => `<span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-white/15 text-white">${b.icon} ${escapeHtml(b.label)}</span>`).join('')
                      : `<span class="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-white/10 text-slate-300">🎯 Konsisten Bertugas</span>`}
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        `;
      }

      const corrGrid = document.getElementById('corr-zones-grid');
      if (corrGrid) {
        const corrList = isCoordinatorScoped()
          ? (appState.sarpras || []).filter(sp => String(sp.id) === String(authState.sarprasId))
          : (appState.sarpras || []);
        corrGrid.innerHTML = corrList.map(sp => {
          const team = appState.staff.filter(s => s.coordinatorId === sp.id);
          const teamIds = new Set(team.map(s => s.id));
          const teamZones = appState.zones.filter(z => teamIds.has(getEffectiveAssignee(z).staff?.id));
          const teamDone = teamZones.filter(z => isZoneCompletedOnDate(z, targetDate)).length;
          const teamPct = teamZones.length > 0 ? Math.round((teamDone / teamZones.length) * 100) : 0;
          return `
            <div class="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 text-xs">
              <div class="flex items-center justify-between gap-2">
                <span class="font-extrabold text-slate-900 truncate">${escapeHtml(sp.name)}</span>
                <span class="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-extrabold text-[10px]">${teamPct}%</span>
              </div>
              <div class="text-[11px] text-slate-500">${team.length} Petugas • ${teamDone}/${teamZones.length} Area Selesai</div>
              <div class="w-full h-1.5 rounded-full bg-slate-200 overflow-hidden"><div class="h-full bg-emerald-600" style="width:${teamPct}%"></div></div>
            </div>
          `;
        }).join('');
      }

      const staffTbody = document.getElementById('recap-staff-tbody');
      if (staffTbody) {
        staffTbody.innerHTML = filteredKpiMetrics.map(m => {
          const rankBadge = m.rank === 1
            ? `<span class="inline-flex items-center justify-center w-7 h-7 rounded-full bg-amber-100 text-amber-800 font-black text-xs">🥇1</span>`
            : m.rank === 2
              ? `<span class="inline-flex items-center justify-center w-7 h-7 rounded-full bg-slate-200 text-slate-800 font-black text-xs">🥈2</span>`
              : m.rank === 3
                ? `<span class="inline-flex items-center justify-center w-7 h-7 rounded-full bg-orange-100 text-orange-800 font-black text-xs">🥉3</span>`
                : `<span class="inline-flex items-center justify-center w-7 h-7 rounded-full bg-slate-100 text-slate-600 font-extrabold text-xs">#${m.rank}</span>`;

          return `
            <tr class="hover:bg-slate-50/80">
              <td class="py-2.5 px-3 text-center">${rankBadge}</td>
              <td class="py-2.5 px-3">
                <div class="flex items-center gap-2 font-extrabold text-slate-900">
                  <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:${escapeHtml(m.staff.color || '#64748b')}"></span>
                  <span>${escapeHtml(m.staff.name)}</span>
                </div>
                <div class="flex flex-wrap gap-1 mt-1">
                  ${m.badges.map(b => `<span class="px-1.5 py-0.2 rounded-full border text-[9px] font-extrabold ${b.cls}">${b.icon} ${escapeHtml(b.label)}</span>`).join('')}
                </div>
              </td>
              <td class="py-2.5 px-3 text-center">
                <div class="font-extrabold text-emerald-700">${m.scoreClean} / 40 pts</div>
                <div class="text-[10px] text-slate-500">${m.doneZones}/${m.totalZones} area (${m.cleanPct}%)</div>
              </td>
              <td class="py-2.5 px-3 text-center">
                <div class="font-extrabold text-sky-700">${m.scoreDiscipline} / 30 pts</div>
                <div class="text-[10px] ${isStaffExemptFromLocalAttendance(m.staff) ? 'text-indigo-700 font-bold' : m.totalLateMin > 0 ? 'text-rose-600 font-bold' : 'text-slate-500'}">${isStaffExemptFromLocalAttendance(m.staff) ? '🏛️ ASN (Bebas Absen App)' : `Telat: ${m.totalLateMin} mnt`}</div>
              </td>
              <td class="py-2.5 px-3 text-center">
                <div class="font-extrabold text-indigo-700">${m.scoreBadal + m.scorePhoto} / 30 pts</div>
                <div class="text-[10px] text-slate-500">Badal: ${m.myBadalCount} • Foto: ${m.photoLogsCount}</div>
              </td>
              <td class="py-2.5 px-3 text-center">
                <span class="px-2.5 py-1 rounded-xl bg-slate-900 text-amber-300 font-black text-xs">${m.totalScore}</span>
              </td>
              <td class="py-2.5 px-3 text-center">
                <span class="px-2.5 py-0.5 rounded-full font-extrabold text-[10px] ${m.predicate.cls}">${m.predicate.label}</span>
              </td>
            </tr>
          `;
        }).join('');
      }

      const attInput = document.getElementById('recap-att-date-filter');
      if (attInput) attInput.value = targetDate;
      renderRecapAttendanceSection();
      renderRecapIssuesSection();
      renderRecapBadalAndUnassignedSection();
      renderRecapExtraTasksSection(targetDate, selectedPeriod, selectedStaffId);
    }

    function openExtraTaskModal(presetStaffId = '') {
      uiState.uploadedExtraTaskPhoto = '';
      const isManager = authState.role === 'WAKA_SARANA' || authState.role === 'STAFF';
      const staffWrap = document.getElementById('extra-task-staff-wrap');
      const staffSel = document.getElementById('et-staff-select');
      if (staffWrap && staffSel) {
        const etStaff = isManager ? getManagedStaffList() : (appState.staff || []);
        staffWrap.classList.toggle('hidden', !isManager);
        staffSel.innerHTML = etStaff.map(s => `<option value="${escapeHtml(s.id)}">${escapeHtml(s.name)}</option>`).join('');
        staffSel.value = (presetStaffId && etStaff.some(s => String(s.id) === String(presetStaffId))) ? presetStaffId : (authState.staffId || etStaff[0]?.id || '');
      }
      const dateIn = document.getElementById('et-date-input');
      if (dateIn) dateIn.value = getTodayISO();
      const durIn = document.getElementById('et-duration-input');
      if (durIn) durIn.value = '60';
      const locIn = document.getElementById('et-location-input');
      if (locIn) locIn.value = '';
      const titleIn = document.getElementById('et-title-input');
      if (titleIn) titleIn.value = '';
      const noteIn = document.getElementById('et-note-input');
      if (noteIn) noteIn.value = '';
      const fileIn = document.getElementById('et-photo-input');
      if (fileIn) fileIn.value = '';
      const prevImg = document.getElementById('et-photo-preview');
      if (prevImg) prevImg.classList.add('hidden');

      const stId = isManager ? (staffSel?.value || authState.staffId) : authState.staffId;
      const myZones = (appState.zones || []).filter(z => String(getEffectiveAssignee(z).staff?.id) === String(stId) && (z.frequency || 'Harian') === 'Harian');
      const doneCnt = myZones.filter(z => isZoneCompletedOnDate(z, getTodayISO())).length;
      const remain = Math.max(0, myZones.length - doneCnt);
      const remBox = document.getElementById('extra-task-main-reminder');
      if (remBox) {
        if (myZones.length > 0 && remain > 0) {
          remBox.innerHTML = `📌 Pengingat: Masih ada <strong>${remain} dari ${myZones.length} area tugas harian</strong> yang belum selesai hari ini. Silakan tetap kerjakan tugas utama setelah kegiatan tambahan selesai.`;
          remBox.classList.remove('hidden');
        } else if (myZones.length > 0) {
          remBox.innerHTML = `✅ Mantap! Semua <strong>${myZones.length} tugas harian utama</strong> hari ini sudah selesai.`;
          remBox.classList.remove('hidden');
        } else {
          remBox.classList.add('hidden');
        }
      }
      document.getElementById('extra-task-modal')?.classList.remove('hidden');
    }

    function closeExtraTaskModal() {
      document.getElementById('extra-task-modal')?.classList.add('hidden');
    }

    function setExtraTaskLocation(loc) {
      const el = document.getElementById('et-location-input');
      if (el) el.value = loc;
    }

    function submitExtraTask() {
      const isManager = authState.role === 'WAKA_SARANA' || authState.role === 'STAFF';
      const staffId = isManager
        ? (document.getElementById('et-staff-select')?.value || authState.staffId)
        : authState.staffId;
      const st = getStaffById(staffId) || { id: staffId || 'admin', name: getActiveUserProfileInfo().name };
      const dateIso = normalizeISODate(document.getElementById('et-date-input')?.value || getTodayISO());
      const nowHM = getCurrentTimeHM();
      const category = document.getElementById('et-category-select')?.value || 'Persiapan Acara';
      const location = (document.getElementById('et-location-input')?.value || '').trim();
      const title = (document.getElementById('et-title-input')?.value || '').trim();
      const note = (document.getElementById('et-note-input')?.value || '').trim();
      const durationMinutes = Math.max(5, Math.min(600, parseInt(document.getElementById('et-duration-input')?.value || '60', 10) || 60));

      if (!location || !title) {
        showToast('Lokasi dan uraian kegiatan wajib diisi.', 'error');
        return;
      }

      const myDaily = (appState.zones || []).filter(z => String(getEffectiveAssignee(z).staff?.id) === String(st.id) && (z.frequency || 'Harian') === 'Harian');
      const mainDone = myDaily.filter(z => isZoneCompletedOnDate(z, dateIso)).length;

      if (!Array.isArray(appState.extraTasks)) appState.extraTasks = [];
      appState.extraTasks.push({
        id: 'et_' + Date.now(),
        date: dateIso,
        time: nowHM,
        dateTime: `${dateIso} ${nowHM}`,
        staffId: st.id,
        staffName: st.name,
        category,
        location,
        title,
        durationMinutes,
        note,
        photo: uiState.uploadedExtraTaskPhoto || '',
        mainTasksDone: mainDone,
        mainTasksTotal: myDaily.length,
        status: 'SELESAI',
        _updatedAt: Date.now()
      });

      saveState();
      closeExtraTaskModal();
      if (uiState.activeTab === 'mobile') renderMobileView();
      if (uiState.activeTab === 'recap') renderRecapView();
      showToast(`🤝 Kegiatan tambahan di ${location} berhasil dicatat!`);
    }

    function deleteExtraTaskRecord(id) {
      if (!confirm('Hapus catatan kegiatan tambahan ini?')) return;
      const item = (appState.extraTasks || []).find(x => String(x.id) === String(id));
      if (!item) return;
      item._deleted = true;
      item.deletedAt = Date.now();
      item._updatedAt = Date.now();
      saveState();
      if (uiState.activeTab === 'mobile') renderMobileView();
      if (uiState.activeTab === 'recap') renderRecapView();
      showToast('🗑️ Catatan kegiatan tambahan dihapus.');
    }

    function renderRecapExtraTasksSection(targetDate, selectedPeriod = 'daily', selectedStaffId = 'ALL') {
      const box = document.getElementById('recap-extra-tasks-panel');
      if (!box) return;
      const dateKeys = getPeriodDateKeys(selectedPeriod, targetDate);
      const list = (appState.extraTasks || []).filter(et => {
        if (!et || et._deleted) return false;
        if (!isStaffManagedByCurrentUser(et.staffId)) return false;
        if (!dateKeys.has(normalizeISODate(et.date))) return false;
        if (selectedStaffId !== 'ALL' && String(et.staffId) !== String(selectedStaffId)) return false;
        return true;
      }).sort((a, b) => Number(b._updatedAt || 0) - Number(a._updatedAt || 0));

      const totalMinutes = list.reduce((acc, x) => acc + Number(x.durationMinutes || 0), 0);
      const totalJamLabel = totalMinutes >= 60 ? `${(totalMinutes / 60).toFixed(1)} jam` : `${totalMinutes} mnt`;

      box.innerHTML = `
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 class="text-sm font-extrabold text-indigo-950">🤝 Kegiatan di Luar Tugas Utama (Bantu Acara, GOR, Aula, Taman, dll.)</h3>
            <p class="text-[11px] text-slate-500">Total <strong>${list.length} kegiatan</strong> (±${totalJamLabel}) — tercatat terpisah dari persentase tugas rutin agar tetap adil.</p>
          </div>
          <button type="button" onclick="openExtraTaskModal()" class="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs no-print">➕ Catat Bantuan Acara</button>
        </div>
        ${list.length === 0 ? `<div class="p-4 rounded-xl bg-slate-50 text-center text-xs text-slate-400">Belum ada catatan kegiatan tambahan pada periode ini.</div>` : `
          <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse text-xs">
              <thead>
                <tr class="bg-indigo-50 text-indigo-950 border-b border-indigo-200">
                  <th class="py-2 px-3 font-extrabold">Tanggal</th>
                  <th class="py-2 px-3 font-extrabold">Petugas</th>
                  <th class="py-2 px-3 font-extrabold">Lokasi & Jenis</th>
                  <th class="py-2 px-3 font-extrabold">Uraian Kegiatan</th>
                  <th class="py-2 px-3 font-extrabold text-center">Durasi</th>
                  <th class="py-2 px-3 font-extrabold text-center">Tugas Utama</th>
                  <th class="py-2 px-3 font-extrabold text-center">Foto</th>
                  <th class="py-2 px-3 font-extrabold text-right no-print">Aksi</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                ${list.map(et => `
                  <tr class="hover:bg-slate-50/70">
                    <td class="py-2 px-3 whitespace-nowrap font-semibold">${formatIndonesianDateWithDay(et.date)}<div class="text-[10px] text-slate-400">${escapeHtml(et.time || '')} WIB</div></td>
                    <td class="py-2 px-3 font-extrabold text-slate-900">${escapeHtml(et.staffName || '-')}</td>
                    <td class="py-2 px-3"><span class="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800 font-bold text-[10px]">${escapeHtml(et.location)}</span><div class="text-[10px] text-slate-500 mt-0.5">${escapeHtml(et.category)}</div></td>
                    <td class="py-2 px-3 font-semibold text-slate-800">${escapeHtml(et.title)}${et.note ? `<div class="text-[10px] font-normal text-slate-500">${escapeHtml(et.note)}</div>` : ''}</td>
                    <td class="py-2 px-3 text-center font-bold">${Number(et.durationMinutes || 0)} mnt</td>
                    <td class="py-2 px-3 text-center"><span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold ${et.mainTasksTotal > 0 && et.mainTasksDone >= et.mainTasksTotal ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}">${Number(et.mainTasksDone || 0)}/${Number(et.mainTasksTotal || 0)}</span></td>
                    <td class="py-2 px-3 text-center">${et.photo ? renderThumbBadgeHTML(et.photo, 'Foto', `${et.title} • ${et.location}`, 'border-indigo-300', 'bg-indigo-700') : '<span class="text-slate-300">-</span>'}</td>
                    <td class="py-2 px-3 text-right no-print">${(authState.role === 'WAKA_SARANA' || authState.role === 'STAFF') ? `<button type="button" onclick="deleteExtraTaskRecord('${escapeJsAttr(et.id)}')" class="px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-[10px]">Hapus</button>` : '-'}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        `}
      `;
    }

    function renderRecapBadalAndUnassignedSection() {
      const badalBox = document.getElementById('recap-badal-section');
      const unassBox = document.getElementById('recap-unassigned-box');
      const todayIso = getTodayISO();

      if (badalBox) {
        const izinToday = (appState.attendanceLogs || []).filter(a =>
          a && !a._deleted && normalizeISODate(a.date) === todayIso && a.status === 'Izin' && isStaffManagedByCurrentUser(a.staffId)
        );
        const entries = Object.entries(appState.badalAssignments || {}).filter(([zId, info]) => {
          const z = appState.zones.find(item => String(item.id) === String(zId));
          return !isCoordinatorScoped() || isZoneManagedByCurrentUser(z) || isStaffManagedByCurrentUser(info?.absentStaffId) || isStaffManagedByCurrentUser(info?.substituteId);
        });
        const grouped = {};
        entries.forEach(([zId, info]) => {
          const z = appState.zones.find(item => String(item.id) === String(zId));
          if (!z) return;
          const key = `${info.absentStaffId}__${info.substituteId}`;
          if (!grouped[key]) {
            grouped[key] = {
              absentStaff: getStaffById(info.absentStaffId),
              subStaff: getStaffById(info.substituteId),
              reason: info.reason || 'Sakit / Izin',
              date: info.date || todayIso,
              zones: []
            };
          }
          grouped[key].zones.push(z);
        });

        const historyLogs = (appState.badalLogs || []).filter(b =>
          !isCoordinatorScoped() || isStaffManagedByCurrentUser(b.absentStaffId) || isStaffManagedByCurrentUser(b.substituteId)
        ).slice().reverse().slice(0, 8);

        badalBox.innerHTML = `
          <div class="flex items-center justify-between gap-2">
            <div>
              <h3 class="text-sm font-extrabold text-slate-900">🔄 Monitoring Sakit / Izin & Pembagian Badal</h3>
              <p class="text-[11px] text-slate-500">Pantau petugas berhalangan, rekan pengganti, dan progres kebersihan area titipan</p>
            </div>
            <button type="button" onclick="openBadalModal()" class="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-extrabold text-xs shrink-0 no-print">
              + Atur Badal
            </button>
          </div>

          <div class="space-y-2 text-xs pt-1">
            <div class="font-extrabold text-slate-700">1. Petugas Sakit / Izin Hari Ini (${izinToday.length} Orang):</div>
            ${izinToday.length === 0
              ? `<div class="p-2.5 rounded-xl bg-slate-50 text-slate-400">Tidak ada petugas yang berhalangan (Sakit/Izin/Cuti) hari ini.</div>`
              : izinToday.map(a => {
                  const totalAreas = appState.zones.filter(z => String(z.staffId) === String(a.staffId));
                  const coveredAreas = totalAreas.filter(z => Boolean((appState.badalAssignments || {})[z.id]));
                  const isFull = totalAreas.length > 0 && coveredAreas.length >= totalAreas.length;
                  return `
                    <div class="p-2.5 rounded-xl border ${isFull ? 'bg-emerald-50/60 border-emerald-200' : 'bg-amber-50 border-amber-300'} flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span class="font-extrabold text-slate-900">${escapeHtml(a.staffName || '-')}</span>
                        <span class="ml-1.5 px-2 py-0.5 rounded-full bg-amber-200/80 text-amber-950 font-extrabold text-[10px]">${escapeHtml(a.reason || 'Izin')}</span>
                        <div class="text-[11px] text-slate-600 mt-0.5">${escapeHtml(a.note || '-')} • Terbadal: <strong>${coveredAreas.length}/${totalAreas.length} area</strong></div>
                      </div>
                      ${!isFull ? `<button type="button" onclick="openBadalModal()" class="px-2.5 py-1 rounded-lg bg-amber-600 text-white font-extrabold text-[10px] no-print">Bagi Sisa Area</button>` : `<span class="text-[10px] font-extrabold text-emerald-700">✅ Semua Area Terbagi</span>`}
                    </div>
                  `;
                }).join('')}
          </div>

          <div class="space-y-2 text-xs pt-2 border-t border-slate-100">
            <div class="font-extrabold text-slate-700">2. Rincian Tugas Badal Aktif Hari Ini (${entries.length} Area):</div>
            ${Object.values(grouped).length === 0
              ? `<div class="p-2.5 rounded-xl bg-slate-50 text-slate-400">Belum ada penugasan badal aktif saat ini.</div>`
              : Object.values(grouped).map(g => {
                  const doneCnt = g.zones.filter(z => isZoneCompletedOnDate(z, todayIso)).length;
                  return `
                    <div class="p-3 rounded-xl bg-amber-50/60 border border-amber-200 space-y-1.5">
                      <div class="flex flex-wrap items-center justify-between gap-1">
                        <div class="font-extrabold text-slate-900">
                          ${escapeHtml(g.absentStaff?.name || '-')} <span class="text-slate-500 font-normal">(${escapeHtml(g.reason || '-')})</span> ➔ <span class="text-amber-800">${escapeHtml(g.subStaff?.name || '-')}</span>
                        </div>
                        <span class="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-extrabold text-[10px]">Selesai: ${doneCnt}/${g.zones.length}</span>
                      </div>
                      <div class="flex flex-wrap gap-1">
                        ${g.zones.map(z => {
                          const done = isZoneCompletedOnDate(z, todayIso);
                          return `<span class="px-2 py-0.5 rounded-md text-[10px] font-bold ${done ? 'bg-emerald-600 text-white' : 'bg-white border border-amber-300 text-slate-700'}">${done ? '✓ ' : '⏳ '}${escapeHtml(z.name)}</span>`;
                        }).join('')}
                      </div>
                    </div>
                  `;
                }).join('')}
          </div>

          ${historyLogs.length > 0 ? `
            <div class="space-y-1.5 text-xs pt-2 border-t border-slate-100">
              <div class="font-extrabold text-slate-700">3. Riwayat Histori Badal Tercatat:</div>
              <div class="max-h-36 overflow-y-auto space-y-1">
                ${historyLogs.map(h => `
                  <div class="p-2 rounded-lg bg-slate-50 border border-slate-200 text-[11px] flex items-center justify-between gap-2">
                    <div><strong>${escapeHtml(h.date || '-')}</strong>: ${escapeHtml(h.absentStaffName || '-')} (${escapeHtml(h.reason || '-')}) ➔ <strong>${escapeHtml(h.substituteName || '-')}</strong> (${Number(h.zoneCount || 0)} area: ${escapeHtml(h.zoneNames || '-')})</div>
                  </div>
                `).join('')}
              </div>
            </div>
          ` : ''}
        `;
      }

      if (unassBox) {
        const unassigned = appState.zones.filter(z => !getEffectiveAssignee(z).staff);
        unassBox.innerHTML = `
          <h3 class="text-sm font-extrabold text-slate-900">📌 Area Belum Memiliki Petugas (${unassigned.length})</h3>
          <p class="text-[11px] text-slate-500">Daftar ruangan pada denah yang belum di-plotting ke petugas manapun</p>
          ${unassigned.length === 0
            ? `<div class="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800">✅ Seluruh ${appState.zones.length} area sekolah sudah ter-plotting ke petugas!</div>`
            : `<div class="flex flex-wrap gap-1.5 pt-1">${unassigned.map(z => `<span class="px-2.5 py-1 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold">${escapeHtml(z.name)}</span>`).join('')}</div>`}
        `;
      }
    }

    function renderRecapAttendanceSection() {
      const filterInput = document.getElementById('recap-att-date-filter');
      if (filterInput && !filterInput.value) filterInput.value = getTodayISO();
      const targetDate = filterInput?.value || getTodayISO();

      const todayGrid = document.getElementById('recap-attendance-today-grid');
      if (todayGrid) {
        const normTarget = normalizeISODate(targetDate);
        const managedAttStaff = getManagedStaffList();
        todayGrid.innerHTML = (isCoordinatorScoped() && managedAttStaff.length === 0)
          ? `<div class="col-span-full">${getCoordinatorEmptyStateHtml('presensi hari ini')}</div>`
          : managedAttStaff.map(st => {
          const isAsn = isStaffExemptFromLocalAttendance(st);
          const log = (appState.attendanceLogs || []).find(a =>
            String(a.staffId) === String(st.id) && normalizeISODate(a.date) === normTarget
          );
          const badge = isAsn
            ? `<span class="px-2 py-0.5 rounded-full bg-sky-100 text-sky-800 text-[10px] font-extrabold shrink-0">ASN (Bebas Absen)</span>`
            : log
              ? `<span class="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-extrabold shrink-0">${escapeHtml(log.status)} • ${escapeHtml(log.checkIn || '-')}</span>`
              : `<span class="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[10px] font-extrabold shrink-0">Belum Absen</span>`;
          return `
            <div class="p-2.5 rounded-xl border border-slate-200 bg-slate-50/70 flex items-center justify-between gap-2 text-xs">
              <div class="font-bold text-slate-800 truncate">${escapeHtml(st.name)}</div>
              ${badge}
            </div>`;
        }).join('');
      }

      const tbody = document.getElementById('recap-attendance-tbody');
      if (!tbody) return;
      const logs = (appState.attendanceLogs || []).filter(a => a && !a._deleted && isStaffManagedByCurrentUser(a.staffId) && (!targetDate || normalizeISODate(a.date) === targetDate));

      const attLim = Number(uiState.recapAttLimit || 20);
      const attSlice = logs.slice(0, attLim);
      const attMore = logs.length > attLim
        ? `<tr><td colspan="7" class="py-2 text-center"><button type="button" onclick="uiState.recapAttLimit=(uiState.recapAttLimit||20)+20;renderRecapAttendanceSection()" class="mob4-tap px-4 py-1.5 rounded-xl bg-slate-900 text-white font-bold text-xs">Muat Lebih Banyak (${logs.length - attLim} tersisa)</button></td></tr>`
        : '';
      tbody.innerHTML = logs.length === 0
        ? `<tr><td colspan="7" class="py-4 text-center text-slate-400">Belum ada data presensi pada tanggal ini.</td></tr>`
        : attSlice.map(a => {
            const stName = a.staffName || getStaffById(a.staffId)?.name || '-';
            const isHadir = isHadirAttendance(a);
            return `
            <tr>
              <td class="py-2 px-3 font-bold">${escapeHtml(a.date)}</td>
              <td class="py-2 px-3 font-extrabold text-slate-900">${escapeHtml(stName)}</td>
              <td class="py-2 px-3">${isHadir ? '✅ Hadir' : `📋 ${escapeHtml(a.reason || a.status || 'Izin')}`}</td>
              <td class="py-2 px-3 font-mono">${escapeHtml(a.checkIn || '-')}</td>
              <td class="py-2 px-3 font-mono">${escapeHtml(a.checkOut || '-')}</td>
              <td class="py-2 px-3">${escapeHtml(a.note || a.lateLabel || '-')}</td>
              <td class="py-2 px-3 text-right">
                ${a.approvalStatus === 'PENDING' ? `
                  <button type="button" onclick="approveAttendanceEntry('${escapeJsAttr(a.id)}','APPROVED')" class="px-2 py-1 rounded bg-emerald-600 text-white font-bold text-[10px]">✅ ACC</button>
                  <button type="button" onclick="approveAttendanceEntry('${escapeJsAttr(a.id)}','REJECTED')" class="px-2 py-1 rounded bg-rose-600 text-white font-bold text-[10px]">✕ Tolak</button>
                ` : `<span class="text-[10px] font-bold text-slate-500">${escapeHtml(a.approvalStatus || 'OK')}</span>`}
              </td>
            </tr>
          `;
          }).join('') + attMore;
    }

    function approveAttendanceEntry(attId, status) {
      const a = (appState.attendanceLogs || []).find(item => String(item.id) === String(attId));
      if (!a) return;
      a.approvalStatus = status;
      if (status === 'APPROVED') a.isOutOfAreaAllowed = true;
      saveState();
      renderRecapAttendanceSection();
      showToast(`Pengajuan presensi ${a.staffName} diubah menjadi ${status}.`);
    }

    function renderRecapIssuesSection() {
      const tbody = document.getElementById('recap-issues-tbody');
      if (!tbody) return;
      const list = (appState.issues || []).filter(i => i && !i._deleted && (isStaffManagedByCurrentUser(i.staffId) || isZoneManagedByCurrentUser(appState.zones.find(z => String(z.id) === String(i.zoneId))))).slice().reverse();
      const issLim = Number(uiState.recapIssuesLimit || 20);
      const issSlice = list.slice(0, issLim);
      const issMore = list.length > issLim
        ? `<tr><td colspan="6" class="py-2 text-center"><button type="button" onclick="uiState.recapIssuesLimit=(uiState.recapIssuesLimit||20)+20;renderRecapIssuesSection()" class="mob4-tap px-4 py-1.5 rounded-xl bg-slate-900 text-white font-bold text-xs">Muat Lebih Banyak (${list.length - issLim} tersisa)</button></td></tr>`
        : '';
      tbody.innerHTML = list.length === 0
        ? `<tr><td colspan="6" class="py-4 text-center text-slate-400">Belum ada laporan kendala fasilitas.</td></tr>`
        : issSlice.map(i => {
            const locType = i.locationType || inferLocationTypeForZone(appState.zones.find(z => z.id === i.zoneId) || { name: i.zoneName });
            const resolvedStr = i.resolvedDate || i.resolvedAt || '';
            const statusCls = i.resolved
              ? 'bg-emerald-100 text-emerald-800'
              : (i.status === 'Sedang Diproses' ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-800');
            return `
            <tr>
              <td class="py-2.5 px-3">
                <strong>${escapeHtml(i.zoneName)}</strong>
                <span class="ml-1 px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 text-[9px] font-bold">${escapeHtml(locType)}</span>
                <div class="text-[10px] text-slate-400">Lapor: ${escapeHtml(i.reportedDate || i.createdAt)}</div>
              </td>
              <td class="py-2.5 px-3 font-bold">${escapeHtml(i.staffName)}</td>
              <td class="py-2.5 px-3">
                <span class="font-bold text-rose-700">${escapeHtml(i.category)}</span>${i.itemName ? ` • <span class="font-bold text-slate-800">${escapeHtml(i.itemName)}</span>` : ''}
                <div>${escapeHtml(i.desc)}</div>
                ${i.handlerNote ? `<div class="text-[10px] text-emerald-700 font-semibold mt-0.5">🛠️ ${escapeHtml(i.handlerNote)}${i.handlerName ? ` (${escapeHtml(i.handlerName)})` : ''}</div>` : ''}
              </td>
              <td class="py-2.5 px-3">
                <div class="flex items-center gap-1">
                  ${i.photo ? `<img src="${escapeHtml(resolvePhotoUrl(i.photo))}" onerror="handlePhotoImgError(this,'${escapeJsAttr(i.photo)}')" title="Foto Kerusakan" onclick="openPhotoLightbox('${escapeJsAttr(i.photo)}','${escapeJsAttr(i.zoneName)} (Awal)','${escapeJsAttr(i.staffName)}')" loading="lazy" class="w-11 h-11 object-cover rounded-lg cursor-pointer border" />` : '<span class="text-slate-400">-</span>'}
                  ${i.resolvedPhoto ? `<img src="${escapeHtml(resolvePhotoUrl(i.resolvedPhoto))}" onerror="handlePhotoImgError(this,'${escapeJsAttr(i.resolvedPhoto)}')" title="Foto Selesai Perbaikan" onclick="openPhotoLightbox('${escapeJsAttr(i.resolvedPhoto)}','${escapeJsAttr(i.zoneName)} (Selesai)','${escapeJsAttr(i.handlerName || 'Sarpras')}')" loading="lazy" class="w-11 h-11 object-cover rounded-lg cursor-pointer border-2 border-emerald-400" />` : ''}
                </div>
              </td>
              <td class="py-2.5 px-3">
                <span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold ${statusCls}">${escapeHtml(i.status)}</span>
                ${resolvedStr ? `<div class="text-[10px] text-emerald-700 font-bold mt-0.5">Selesai: ${escapeHtml(resolvedStr)}</div>` : ''}
              </td>
              <td class="py-2.5 px-3 no-print"><button type="button" onclick="openResolveIssueModal('${escapeJsAttr(i.id)}')" class="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10px]">🛠️ Tindak Lanjut</button></td>
            </tr>
          `;
          }).join('') + issMore;
    }

    function openResolveIssueModal(issueId) {
      const iss = (appState.issues || []).find(i => String(i.id) === String(issueId));
      if (!iss) return;
      resolvingIssueId = iss.id;
      uiState.uploadedResolvePhoto = iss.resolvedPhoto || '';
      document.getElementById('resolve-issue-subtitle').textContent = `${iss.zoneName} • ${iss.staffName} (${iss.reportedDate || iss.createdAt || '-'})`;
      document.getElementById('resolve-issue-summary').innerHTML = `<div><strong>${escapeHtml(iss.category)}${iss.itemName ? ' — ' + escapeHtml(iss.itemName) : ''}:</strong> ${escapeHtml(iss.desc)}</div>`;
      const statusSel = document.getElementById('resolve-status-select');
      if (statusSel) statusSel.value = iss.status === 'Selesai Ditangani' ? 'Selesai Ditangani' : (iss.status === 'Menunggu Tindak Lanjut' ? 'Sedang Diproses' : iss.status);
      document.getElementById('resolve-date-input').value = iss.resolvedDate || normalizeISODate(iss.resolvedAt) || getTodayISO();
      const handlerNameIn = document.getElementById('resolve-handler-name');
      if (handlerNameIn) handlerNameIn.value = iss.handlerName || getActiveUserProfileInfo().name || '';
      const handlerNoteIn = document.getElementById('resolve-handler-note');
      if (handlerNoteIn) handlerNoteIn.value = iss.handlerNote || '';
      const prevWrap = document.getElementById('resolve-photo-preview-wrap');
      const prevImg = document.getElementById('resolve-photo-preview');
      if (iss.resolvedPhoto && prevWrap && prevImg) {
        prevImg.src = iss.resolvedPhoto;
        prevWrap.classList.remove('hidden');
      } else if (prevWrap) {
        prevWrap.classList.add('hidden');
      }
      toggleResolveDateInput();
      document.getElementById('resolve-asset-select').innerHTML = `<option value="">-- Tidak pakai barang gudang --</option>` +
        (appState.assets || []).map(a => `<option value="${a.id}">[${escapeHtml(a.code)}] ${escapeHtml(a.name)} (Stok: ${a.stock})</option>`).join('');
      document.getElementById('resolve-issue-modal').classList.remove('hidden');
    }

    function closeResolveIssueModal() {
      document.getElementById('resolve-issue-modal').classList.add('hidden');
    }

    function toggleResolveDateInput() {
      const stVal = document.getElementById('resolve-status-select')?.value;
      const wrap = document.getElementById('resolve-date-wrap');
      if (wrap) {
        wrap.classList.toggle('hidden', stVal !== 'Selesai Ditangani');
      }
    }

    function confirmResolveIssueWithAsset() {
      const iss = (appState.issues || []).find(i => String(i.id) === String(resolvingIssueId));
      if (!iss) return;
      const stVal = document.getElementById('resolve-status-select').value;
      const assetId = document.getElementById('resolve-asset-select').value;
      const qty = Math.max(1, parseInt(document.getElementById('resolve-asset-qty').value || '1', 10));
      const handlerName = (document.getElementById('resolve-handler-name')?.value || '').trim() || getActiveUserProfileInfo().name;
      let handlerNote = (document.getElementById('resolve-handler-note')?.value || '').trim();

      if (assetId) {
        const asset = (appState.assets || []).find(a => String(a.id) === String(assetId));
        if (asset && Number(asset.stock) >= qty) {
          asset.stock = Number(asset.stock) - qty;
          appState.assetLogs.push({
            id: 'alog_' + Date.now(),
            time: `${getTodayISO()} ${getCurrentTimeHM()}`,
            zoneId: iss.zoneId,
            zoneName: iss.zoneName,
            assetId: asset.id,
            assetCode: asset.code,
            assetName: asset.name,
            qty,
            unit: asset.unit,
            remainingStock: asset.stock,
            reportedBy: iss.staffName,
            handledBy: handlerName,
            note: `Perbaikan kendala: ${iss.desc}`
          });
          const assetTag = `[Pakai ${qty} ${asset.unit} ${asset.name}]`;
          if (!handlerNote.includes(asset.name)) {
            handlerNote = handlerNote ? `${handlerNote} ${assetTag}` : assetTag;
          }
        }
      }

      iss.status = stVal;
      iss.resolved = stVal === 'Selesai Ditangani';
      if (iss.resolved) {
        const rd = document.getElementById('resolve-date-input').value || getTodayISO();
        iss.resolvedDate = rd;
        iss.resolvedAt = rd;
      } else {
        iss.resolvedDate = '';
        iss.resolvedAt = '';
      }
      iss.handlerName = handlerName;
      iss.handlerNote = handlerNote;
      if (uiState.uploadedResolvePhoto) {
        iss.resolvedPhoto = uiState.uploadedResolvePhoto;
      }
      iss._updatedAt = Date.now();

      saveState();
      closeResolveIssueModal();
      if (uiState.activeTab === 'recap') renderRecapView();
      if (uiState.activeTab === 'toilet') renderToiletModuleView();
      if (uiState.activeTab === 'assets') renderAssetsView();
      showToast('✅ Tindak lanjut kerusakan & tanggal perbaikan berhasil disimpan!');
    }

    // GUDANG & ASET SARPRAS
    function addDaysToISO(isoDate, days) {
      const base = parseSafeWibNoonDate(isoDate);
      if (!base) return getTodayISO();
      base.setDate(base.getDate() + Number(days || 90));
      return getWibParts(base).isoDate;
    }

    function diffDaysFromToday(targetIso) {
      const todayDate = parseSafeWibNoonDate(getTodayISO());
      const targetDate = parseSafeWibNoonDate(targetIso);
      if (!todayDate || !targetDate) return 0;
      return Math.round((targetDate.getTime() - todayDate.getTime()) / 86400000);
    }

    function renderPredictiveMaintenanceSection() {
      const zoneSel = document.getElementById('pm-new-zone');
      if (zoneSel && zoneSel.options.length === 0) {
        zoneSel.innerHTML = appState.zones.map(z => `<option value="${escapeHtml(z.name)}">${escapeHtml(z.name)}</option>`).join('');
      }
      const lastDateInput = document.getElementById('pm-new-last-date');
      if (lastDateInput && !lastDateInput.value) lastDateInput.value = getTodayISO();

      const tbody = document.getElementById('pm-assets-tbody');
      const kpiPills = document.getElementById('pm-kpi-pills');
      if (!tbody) return;

      let overdueCnt = 0;
      let warningCnt = 0;
      let safeCnt = 0;

      const enriched = (appState.fixedAssets || []).map(item => {
        const nextDate = addDaysToISO(item.lastServiceDate, item.intervalDays);
        const daysLeft = diffDaysFromToday(nextDate);
        let statusType = 'SAFE';
        if (daysLeft < 0) {
          statusType = 'OVERDUE';
          overdueCnt++;
        } else if (daysLeft <= 14) {
          statusType = 'WARNING';
          warningCnt++;
        } else {
          safeCnt++;
        }
        return { ...item, nextDate, daysLeft, statusType };
      }).sort((a, b) => a.daysLeft - b.daysLeft);

      if (kpiPills) {
        kpiPills.innerHTML = `
          <span class="px-2.5 py-1 rounded-full bg-rose-100 text-rose-800 font-extrabold text-[11px]">🔴 Jatuh Tempo: ${overdueCnt}</span>
          <span class="px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 font-extrabold text-[11px]">🟡 Segera Servis: ${warningCnt}</span>
          <span class="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 font-extrabold text-[11px]">🟢 Prima: ${safeCnt}</span>
        `;
      }

      tbody.innerHTML = enriched.map(item => {
        const badge = item.statusType === 'OVERDUE'
          ? `<span class="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 font-extrabold text-[10px]">🔴 Terlambat ${Math.abs(item.daysLeft)} hr</span>`
          : item.statusType === 'WARNING'
            ? `<span class="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-extrabold text-[10px]">🟡 ${item.daysLeft} hari lagi</span>`
            : `<span class="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-extrabold text-[10px]">🟢 Aman (${item.daysLeft} hr)</span>`;

        return `
          <tr class="hover:bg-slate-50/80">
            <td class="py-2 px-3">
              <div class="font-extrabold text-slate-900">${escapeHtml(item.name)}</div>
              <div class="text-[10px] text-slate-500">Lokasi: <strong>${escapeHtml(item.zoneName || '-')}</strong> • Riwayat: ${Number(item.serviceCount || 1)}x servis</div>
            </td>
            <td class="py-2 px-3 text-center font-bold text-slate-600">${Number(item.intervalDays || 0)} hr</td>
            <td class="py-2 px-3 text-center font-mono">${escapeHtml(item.lastServiceDate || '-')}</td>
            <td class="py-2 px-3 text-center font-mono font-bold text-slate-900">${escapeHtml(item.nextDate || '-')}</td>
            <td class="py-2 px-3">${badge}</td>
            <td class="py-2 px-3 text-right">
              <button type="button" onclick="recordFixedAssetService('${escapeJsAttr(item.id)}')" class="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-[10px]">🛠️ Selesai Servis</button>
            </td>
          </tr>
        `;
      }).join('');

      // Hotspot Kerusakan Ruangan berdasarkan histori tiket kendala
      const hotspotBox = document.getElementById('pm-hotspot-list');
      if (hotspotBox) {
        const counts = {};
        (appState.issues || []).forEach(iss => {
          const zName = iss.zoneName || 'Area Umum';
          counts[zName] = (counts[zName] || 0) + 1;
        });
        const sortedHotspots = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 5);

        if (sortedHotspots.length === 0) {
          hotspotBox.innerHTML = `<div class="p-3 rounded-xl bg-white border border-slate-200 text-[11px] text-slate-500">✅ Belum ada riwayat kerusakan berulang yang tercatat pada ruangan sekolah.</div>`;
        } else {
          const maxVal = sortedHotspots[0][1] || 1;
          hotspotBox.innerHTML = sortedHotspots.map(([zName, cnt], idx) => {
            const pct = Math.round((cnt / maxVal) * 100);
            return `
              <div class="p-2.5 rounded-xl bg-white border border-slate-200 space-y-1">
                <div class="flex items-center justify-between text-[11px]">
                  <span class="font-extrabold text-slate-900">#${idx + 1} ${escapeHtml(zName)}</span>
                  <span class="px-2 py-0.5 rounded-full ${cnt >= 3 ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-800'} font-extrabold text-[10px]">${cnt}x Kendala</span>
                </div>
                <div class="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden"><div class="h-full ${cnt >= 3 ? 'bg-rose-500' : 'bg-amber-500'}" style="width:${pct}%"></div></div>
                <div class="text-[10px] text-slate-500">${cnt >= 3 ? '⚠️ Rekomendasi: Prioritaskan peremajaan komponen di RKAS.' : 'Pantau rutin saat inspeksi mingguan.'}</div>
              </div>
            `;
          }).join('');
        }
      }
    }

    function addFixedAssetItem() {
      const name = document.getElementById('pm-new-name')?.value.trim();
      const zoneName = document.getElementById('pm-new-zone')?.value || 'Area Sekolah';
      const intervalDays = Number(document.getElementById('pm-new-interval')?.value || 90);
      const lastServiceDate = normalizeISODate(document.getElementById('pm-new-last-date')?.value || getTodayISO());
      if (!name) {
        showToast('Nama unit aset wajib diisi.', 'error');
        return;
      }
      appState.fixedAssets.push({
        id: 'pm_' + Date.now(),
        name,
        zoneName,
        intervalDays,
        lastServiceDate,
        condition: 'Prima',
        serviceCount: 1
      });
      document.getElementById('pm-new-name').value = '';
      saveState();
      renderPredictiveMaintenanceSection();
      showToast(`🔧 Unit "${name}" berhasil didaftarkan ke jadwal perawatan berkala!`);
    }

    function recordFixedAssetService(pmId) {
      const item = (appState.fixedAssets || []).find(a => a.id === pmId);
      if (!item) return;
      item.lastServiceDate = getTodayISO();
      item.serviceCount = (Number(item.serviceCount) || 0) + 1;
      item.condition = 'Prima';
      saveState();
      renderPredictiveMaintenanceSection();
      renderMobileAssetsBento();
      const nextIso = addDaysToISO(item.lastServiceDate, item.intervalDays);
      showToast(`✅ Servis "${item.name}" dicatat! Jadwal perawatan berikutnya: ${nextIso}.`);
    }

    function renderAssetsView() {
      renderPredictiveMaintenanceSection();
      renderMobileAssetsBento();
      const q = (document.getElementById('asset-search-input')?.value || '').trim().toLowerCase();
      const masterTbody = document.getElementById('assets-master-tbody');
      if (masterTbody) {
        const list = (appState.assets || []).filter(a => !q || a.name.toLowerCase().includes(q) || a.code.toLowerCase().includes(q));
        masterTbody.innerHTML = list.map(a => {
          const isLow = Number(a.stock) <= Number(a.minStock);
          return `
            <tr>
              <td class="py-2 px-3 font-mono font-bold">${escapeHtml(a.code)}</td>
              <td class="py-2 px-3 font-extrabold text-slate-900">${escapeHtml(a.name)}</td>
              <td class="py-2 px-3 text-slate-600">${escapeHtml(a.category)}</td>
              <td class="py-2 px-3 text-center font-black ${isLow ? 'text-rose-600' : 'text-emerald-700'}">${Number(a.stock || 0)} ${escapeHtml(a.unit)}</td>
              <td class="py-2 px-3 text-center">${Number(a.minStock || 0)} ${escapeHtml(a.unit)}</td>
              <td class="py-2 px-3"><span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold ${isLow ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-800'}">${isLow ? '⚠️ Menipis' : '✅ Aman'}</span></td>
              <td class="py-2 px-3 text-right"><button type="button" onclick="quickRestockAsset('${escapeJsAttr(a.id)}',1)" class="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-extrabold text-[10px]">+1 Stok</button></td>
            </tr>
          `;
        }).join('');
      }

      const supTbody = document.getElementById('assets-supply-requests-tbody');
      const supBadge = document.getElementById('assets-pending-supply-count');
      if (supTbody) {
        const reqs = (appState.supplyRequests || []).slice().reverse();
        const pend = reqs.filter(r => r.status === 'PENDING').length;
        if (supBadge) supBadge.textContent = `${pend} Menunggu ACC`;
        supTbody.innerHTML = reqs.length === 0
          ? `<tr><td colspan="6" class="py-4 text-center text-slate-400">Belum ada permintaan alat & bahan kebersihan dari petugas.</td></tr>`
          : reqs.map(r => {
              const itemsText = (r.items || []).map(i => `${i.name} (${i.qty} ${i.unit})`).join(', ');
              return `
                <tr>
                  <td class="py-2 px-3">${escapeHtml(r.createdAt || '-')}</td>
                  <td class="py-2 px-3 font-extrabold text-slate-900">${escapeHtml(r.staffName || '-')}</td>
                  <td class="py-2 px-3 font-bold text-emerald-900">${escapeHtml(itemsText)}</td>
                  <td class="py-2 px-3 text-slate-600">${escapeHtml(r.note || '-')}</td>
                  <td class="py-2 px-3"><span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold ${r.status === 'PENDING' ? 'bg-amber-100 text-amber-800' : r.status === 'APPROVED' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-700'}">${escapeHtml(r.status)}</span></td>
                  <td class="py-2 px-3 text-right">
                    ${r.status === 'PENDING' ? `
                      <button type="button" onclick="approveOrRejectSupplyRequest('${escapeJsAttr(r.id)}','APPROVED')" class="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-extrabold text-[10px]">✅ ACC & Potong Stok</button>
                      <button type="button" onclick="approveOrRejectSupplyRequest('${escapeJsAttr(r.id)}','REJECTED')" class="px-2 py-1 rounded-lg bg-rose-100 text-rose-700 font-bold text-[10px]">Tolak</button>
                    ` : `<span class="text-[10px] text-slate-400">${escapeHtml(r.handledBy || '')}</span>`}
                  </td>
                </tr>
              `;
            }).join('');
      }

      const logTbody = document.getElementById('assets-log-tbody');
      if (logTbody) {
        const logs = (appState.assetLogs || []).slice().reverse().slice(0, 30);
        logTbody.innerHTML = logs.length === 0
          ? `<tr><td colspan="7" class="py-4 text-center text-slate-400">Belum ada mutasi keluar/masuk gudang.</td></tr>`
          : logs.map(l => `
              <tr>
                <td class="py-2 px-3">${escapeHtml(l.time || '-')}</td>
                <td class="py-2 px-3 font-bold">${escapeHtml(l.zoneName || '-')}</td>
                <td class="py-2 px-3">[${escapeHtml(l.assetCode || '-')}] ${escapeHtml(l.assetName || '-')}</td>
                <td class="py-2 px-3 text-center font-extrabold">${Number(l.qty || 0)} ${escapeHtml(l.unit || '')}</td>
                <td class="py-2 px-3 text-center font-bold">${Number(l.remainingStock || 0)} ${escapeHtml(l.unit || '')}</td>
                <td class="py-2 px-3">${escapeHtml(l.reportedBy || '-')}</td>
                <td class="py-2 px-3">${escapeHtml(l.handledBy || '-')}</td>
              </tr>
            `).join('');
      }
    }

    function addNewAssetItem() {
      const code = document.getElementById('new-asset-code').value.trim();
      const name = document.getElementById('new-asset-name').value.trim();
      if (!code || !name) {
        showToast('Kode dan nama barang wajib diisi.', 'error');
        return;
      }
      appState.assets.push({
        id: 'ast_' + Date.now(),
        code,
        name,
        category: document.getElementById('new-asset-cat').value,
        stock: Number(document.getElementById('new-asset-stock').value || 0),
        minStock: Number(document.getElementById('new-asset-min').value || 2),
        unit: document.getElementById('new-asset-unit').value.trim() || 'pcs'
      });
      document.getElementById('new-asset-code').value = '';
      document.getElementById('new-asset-name').value = '';
      saveState();
      renderAssetsView();
      showToast('📦 Barang baru ditambahkan ke gudang!');
    }

    function quickRestockAsset(assetId, addQty) {
      const a = (appState.assets || []).find(item => item.id === assetId);
      if (!a) return;
      a.stock = Number(a.stock) + addQty;
      saveState();
      renderAssetsView();
      showToast(`Stok ${a.name} ditambah (+${addQty}).`);
    }

    function exportAssetsCSV() {
      const rows = [['Waktu', 'Ruang/Tujuan', 'Kode', 'Barang', 'Jumlah', 'Sisa Stok', 'Pelapor', 'Petugas Sarpras']];
      (appState.assetLogs || []).forEach(l => rows.push([l.time, l.zoneName, l.assetCode, l.assetName, l.qty, l.remainingStock, l.reportedBy, l.handledBy]));
      const csv = rows.map(r => r.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `Log_Gudang_Sarpras_${getTodayISO()}.csv`;
      a.click();
    }

