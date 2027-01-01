// =============================================================================
// js/05-notifications-pdf.js — Pengumuman, Jam Kerja/GPS Waka, Modal Badal, Notifikasi & Cetak PDF Resmi
// =============================================================================
    // =========================================================================
    // PENGUMUMAN, JAM KERJA WAKASEK, BADAL, NOTIFIKASI & CETAK PDF
    // =========================================================================
    function checkAbsentAttendanceAlert() {
      const todayIso = getTodayISO();
      const izinToday = (appState.attendanceLogs || []).filter(a =>
        a && !a._deleted && normalizeISODate(a.date) === todayIso && a.status === 'Izin' && isStaffManagedByCurrentUser(a.staffId)
      );
      const box = document.getElementById('map-attendance-alert');
      if (!box) return;
      if (izinToday.length === 0) {
        box.classList.add('hidden');
        return;
      }
      box.classList.remove('hidden');
      document.getElementById('map-attendance-alert-text').textContent =
        `⚠️ Hari ini ada ${izinToday.length} petugas izin/sakit (${izinToday.map(i => i.staffName).join(', ')}). Atur petugas pengganti (Badal) jika diperlukan.`;
    }

    function openBadalForAbsentStaff() {
      openBadalModal();
    }

    function openBadalModal() {
      const managed = getManagedStaffList();
      if (isCoordinatorScoped() && managed.length === 0) {
        showToast('Belum ada petugas binaan yang ditunjuk oleh Waka Sarana untuk koordinator ini.', 'warning');
        return;
      }
      const absSel = document.getElementById('badal-absent-staff');
      const subSel = document.getElementById('badal-sub-staff');
      absSel.innerHTML = managed.map(s => `<option value="${escapeHtml(s.id)}">${escapeHtml(s.name)}</option>`).join('');
      if (isCoordinatorScoped()) {
        const managedIds = getManagedStaffIdSet();
        const others = (appState.staff || []).filter(s => !managedIds.has(String(s.id)));
        const teamGroup = `<optgroup label="Tim Binaan Anda">${managed.map(s => `<option value="${escapeHtml(s.id)}">${escapeHtml(s.name)}</option>`).join('')}</optgroup>`;
        const crossGroup = others.length > 0
          ? `<optgroup label="Lintas Koordinator (Darurat)">${others.map(s => `<option value="${escapeHtml(s.id)}">${escapeHtml(s.name)}</option>`).join('')}</optgroup>`
          : '';
        subSel.innerHTML = teamGroup + crossGroup;
        if (managed.length > 1 || others.length > 0) subSel.selectedIndex = 1;
      } else {
        subSel.innerHTML = (appState.staff || []).map(s => `<option value="${escapeHtml(s.id)}">${escapeHtml(s.name)}</option>`).join('');
        if ((appState.staff || []).length > 1) subSel.selectedIndex = 1;
      }
      renderBadalZoneChecklist();
      renderActiveBadalList();
      document.getElementById('badal-modal').classList.remove('hidden');
    }

    function renderBadalZoneChecklist() {
      const absentId = document.getElementById('badal-absent-staff')?.value;
      const box = document.getElementById('badal-zone-checklist');
      if (!box) return;

      const zones = appState.zones.filter(z => String(z.staffId) === String(absentId));
      if (zones.length === 0) {
        box.innerHTML = `<div class="col-span-full text-center text-slate-400 py-3">Petugas ini tidak memiliki area plotting.</div>`;
        updateBadalSelectedCount();
        return;
      }

      box.innerHTML = zones.map(z => {
        const existingBadal = (appState.badalAssignments || {})[z.id];
        const assignedSub = existingBadal ? getStaffById(existingBadal.substituteId) : null;
        return `
          <label class="flex items-start gap-2 p-1.5 rounded-lg border ${assignedSub ? 'bg-emerald-50/70 border-emerald-200' : 'bg-slate-50 border-slate-200 hover:bg-amber-50/40'} cursor-pointer">
            <input type="checkbox" class="badal-zone-chk mt-0.5 rounded text-amber-600" value="${z.id}" onchange="updateBadalSelectedCount()" ${!assignedSub ? 'checked' : ''} />
            <div class="min-w-0 flex-1 leading-tight">
              <div class="font-extrabold text-slate-900 truncate">${z.name}</div>
              ${assignedSub
                ? `<div class="text-[10px] font-bold text-emerald-700 truncate">✓ Dibadal: ${assignedSub.name.replace('Bapak ', '').replace('Ibu ', '')}</div>`
                : `<div class="text-[10px] text-amber-700">Belum ada pengganti</div>`}
            </div>
          </label>
        `;
      }).join('');
      updateBadalSelectedCount();
    }

    function toggleSelectAllBadalZones(checked, onlyUnassigned = false) {
      document.querySelectorAll('.badal-zone-chk').forEach(chk => {
        if (!checked) {
          chk.checked = false;
        } else if (onlyUnassigned) {
          const already = Boolean((appState.badalAssignments || {})[chk.value]);
          chk.checked = !already;
        } else {
          chk.checked = true;
        }
      });
      updateBadalSelectedCount();
    }

    function updateBadalSelectedCount() {
      const cnt = document.querySelectorAll('.badal-zone-chk:checked').length;
      const el = document.getElementById('badal-selected-zones-count');
      if (el) el.textContent = cnt;
    }

    function applyBadalAssignment() {
      const absentId = document.getElementById('badal-absent-staff').value;
      const subId = document.getElementById('badal-sub-staff').value;
      const reason = document.getElementById('badal-reason-input').value.trim() || 'Sakit / Izin';
      if (absentId === subId) {
        showToast('Petugas pengganti harus berbeda dengan petugas yang berhalangan.', 'error');
        return;
      }

      const selectedZoneIds = Array.from(document.querySelectorAll('.badal-zone-chk:checked')).map(c => c.value);
      if (selectedZoneIds.length === 0) {
        showToast('Pilih minimal 1 area yang akan dialihkan ke petugas pengganti.', 'warning');
        return;
      }

      selectedZoneIds.forEach(zId => {
        appState.badalAssignments[zId] = {
          absentStaffId: absentId,
          substituteId: subId,
          reason,
          date: getTodayISO()
        };
      });

      if (!Array.isArray(appState.badalLogs)) appState.badalLogs = [];
      const zoneNames = selectedZoneIds.map(id => appState.zones.find(z => z.id === id)?.name).filter(Boolean).join(', ');
      appState.badalLogs.push({
        id: 'bdl_' + Date.now(),
        date: getTodayISO(),
        absentStaffId: absentId,
        absentStaffName: getStaffById(absentId)?.name || '-',
        substituteId: subId,
        substituteName: getStaffById(subId)?.name || '-',
        reason,
        zoneCount: selectedZoneIds.length,
        zoneNames
      });

      saveState();
      renderBadalZoneChecklist();
      renderActiveBadalList();
      renderMap();
      if (uiState.activeTab === 'recap') renderRecapBadalAndUnassignedSection();
      showToast(`🔄 ${selectedZoneIds.length} area dialihkan ke ${getStaffById(subId)?.name}! Anda dapat memilih sisa area untuk rekan pengganti lainnya.`);
    }

    function removeSingleBadalAssignment(zoneId) {
      delete appState.badalAssignments[zoneId];
      saveState();
      renderBadalZoneChecklist();
      renderActiveBadalList();
      renderMap();
    }

    function renderActiveBadalList() {
      const box = document.getElementById('active-badal-list');
      if (!box) return;
      const entries = Object.entries(appState.badalAssignments || {}).filter(([zId, info]) => {
        const z = appState.zones.find(item => String(item.id) === String(zId));
        return !isCoordinatorScoped() || isZoneManagedByCurrentUser(z) || isStaffManagedByCurrentUser(info?.absentStaffId) || isStaffManagedByCurrentUser(info?.substituteId);
      });
      if (entries.length === 0) {
        box.innerHTML = `<div class="text-slate-400">Belum ada tugas badal aktif hari ini.</div>`;
        return;
      }

      // Kelompokkan per petugas pengganti agar Waka Sarana mudah memantau pembagian
      const groupedBySub = {};
      entries.forEach(([zId, info]) => {
        const z = appState.zones.find(item => item.id === zId);
        if (!z) return;
        const key = `${info.absentStaffId}__${info.substituteId}`;
        if (!groupedBySub[key]) {
          groupedBySub[key] = {
            absentStaff: getStaffById(info.absentStaffId),
            subStaff: getStaffById(info.substituteId),
            reason: info.reason,
            zones: []
          };
        }
        groupedBySub[key].zones.push(z);
      });

      box.innerHTML = `
        <div class="flex items-center justify-between">
          <span class="font-extrabold text-slate-800">Rincian Pembagian Tugas Badal (${entries.length} Area):</span>
          ${authState.role === 'WAKA_SARANA' ? `<button type="button" onclick="appState.badalAssignments={};saveState();renderBadalZoneChecklist();renderActiveBadalList();renderMap();showToast('Semua badal direset.');" class="text-rose-600 font-bold underline">Reset Semua</button>` : ''}
        </div>
        <div class="space-y-1.5">
          ${Object.values(groupedBySub).map(grp => `
            <div class="p-2.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              <div class="flex items-center justify-between">
                <div class="font-extrabold text-slate-900">
                  ${grp.absentStaff?.name || '-'} ➔ <span class="text-amber-700">${grp.subStaff?.name || '-'}</span>
                </div>
                <span class="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 font-extrabold text-[10px]">${grp.zones.length} Area</span>
              </div>
              <div class="flex flex-wrap gap-1">
                ${grp.zones.map(z => `
                  <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[10px] font-bold text-slate-700">
                    ${z.name}
                    <button type="button" onclick="removeSingleBadalAssignment('${z.id}')" class="text-rose-500 hover:text-rose-700 font-black" title="Batalkan area ini">×</button>
                  </span>
                `).join('')}
              </div>
            </div>
          `).join('')}
        </div>
      `;
    }

    function setWsGpsRadiusPreset(meters) {
      const el = document.getElementById('ws-gps-radius');
      if (el) el.value = meters;
      const badge = document.getElementById('ws-gps-current-badge');
      if (badge) badge.textContent = `Radius: ${meters} m`;
    }

    function updateWsGpsMapLink() {
      const lat = (document.getElementById('ws-gps-lat')?.value || '').trim();
      const lng = (document.getElementById('ws-gps-lng')?.value || '').trim();
      const link = document.getElementById('ws-gps-maps-link');
      if (link && lat && lng) {
        link.href = `https://maps.google.com/?q=${encodeURIComponent(lat + ',' + lng)}`;
      }
    }

    function resetWsGpsToDefault() {
      document.getElementById('ws-gps-radius').value = DEFAULT_SCHOOL_COORDS.maxRadiusMeters;
      document.getElementById('ws-gps-lat').value = DEFAULT_SCHOOL_COORDS.lat;
      document.getElementById('ws-gps-lng').value = DEFAULT_SCHOOL_COORDS.lng;
      setWsGpsRadiusPreset(DEFAULT_SCHOOL_COORDS.maxRadiusMeters);
      updateWsGpsMapLink();
      showToast('↺ Nilai GPS dikembalikan ke bawaan (500 m). Klik Simpan Pengaturan.');
    }

    function useMyLocationForSchoolGps() {
      if (!navigator.geolocation) {
        showToast('Perangkat/browser ini tidak mendukung GPS.', 'error');
        return;
      }
      showToast('🛰️ Mengambil titik koordinat lokasi Anda saat ini...', 'warning');
      navigator.geolocation.getCurrentPosition(
        pos => {
          document.getElementById('ws-gps-lat').value = pos.coords.latitude.toFixed(6);
          document.getElementById('ws-gps-lng').value = pos.coords.longitude.toFixed(6);
          updateWsGpsMapLink();
          showToast(`✅ Koordinat terisi (akurasi ±${Math.round(pos.coords.accuracy || 0)} m). Klik Simpan Pengaturan.`);
        },
        err => {
          showToast(`❌ Gagal membaca lokasi: ${err.message || 'Izin lokasi ditolak.'}`, 'error');
        },
        { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
      );
    }

    function openWorkScheduleModal() {
      const ws = appState.workSchedule || { defaultStart: '06:30:00', defaultEnd: '15:00:00', toleranceMinutes: 15, staffShifts: {} };
      document.getElementById('ws-default-start').value = ws.defaultStart;
      document.getElementById('ws-default-end').value = ws.defaultEnd;
      document.getElementById('ws-tolerance-min').value = ws.toleranceMinutes;
      const wsStaff = getManagedStaffList();
      document.getElementById('ws-staff-shifts-list').innerHTML = (isCoordinatorScoped() && wsStaff.length === 0)
        ? getCoordinatorEmptyStateHtml('jadwal shift')
        : wsStaff.map(st => {
        const custom = (ws.staffShifts || {})[st.id] || {};
        return `
          <div class="flex items-center justify-between gap-2 p-2 rounded-xl bg-slate-50 border border-slate-200">
            <span class="font-bold text-slate-800">${escapeHtml(st.name)}</span>
            <div class="flex items-center gap-1">
              <input type="text" id="ws-st-start-${escapeHtml(st.id)}" value="${escapeHtml(custom.start || '')}" placeholder="${escapeHtml(ws.defaultStart)}" class="w-20 px-2 py-1 rounded border border-slate-300 font-mono text-[11px]" />
              <input type="text" id="ws-st-end-${escapeHtml(st.id)}" value="${escapeHtml(custom.end || '')}" placeholder="${escapeHtml(ws.defaultEnd)}" class="w-20 px-2 py-1 rounded border border-slate-300 font-mono text-[11px]" />
            </div>
          </div>
        `;
      }).join('');

      const isWaka = authState.role === 'WAKA_SARANA';
      const loc = {
        lat: Number.isFinite(Number(SCHOOL_COORDS.lat)) ? SCHOOL_COORDS.lat : DEFAULT_SCHOOL_COORDS.lat,
        lng: Number.isFinite(Number(SCHOOL_COORDS.lng)) ? SCHOOL_COORDS.lng : DEFAULT_SCHOOL_COORDS.lng,
        maxRadiusMeters: Number(SCHOOL_COORDS.maxRadiusMeters || DEFAULT_SCHOOL_COORDS.maxRadiusMeters)
      };
      const badge = document.getElementById('ws-gps-current-badge');
      if (badge) badge.textContent = `Radius: ${loc.maxRadiusMeters} m`;

      const editWrap = document.getElementById('ws-gps-editable-wrap');
      const roBox = document.getElementById('ws-gps-readonly-box');
      const roleNote = document.getElementById('ws-gps-role-note');
      if (isWaka) {
        editWrap?.classList.remove('hidden');
        roBox?.classList.add('hidden');
        if (roleNote) roleNote.textContent = 'Atur seberapa jauh petugas boleh absen dari titik sekolah (minimal 20 m, maksimal 5.000 m).';
        document.getElementById('ws-gps-radius').value = loc.maxRadiusMeters;
        document.getElementById('ws-gps-lat').value = loc.lat;
        document.getElementById('ws-gps-lng').value = loc.lng;
        updateWsGpsMapLink();
      } else {
        editWrap?.classList.add('hidden');
        roBox?.classList.remove('hidden');
        if (roleNote) roleNote.textContent = 'Hanya Waka Sarana yang dapat mengubah jarak & titik GPS absensi.';
        if (roBox) {
          roBox.innerHTML = `<div><strong>Radius Maksimal:</strong> ${escapeHtml(String(loc.maxRadiusMeters))} meter</div><div class="font-mono text-[10px] text-slate-500">Titik: ${escapeHtml(String(loc.lat))}, ${escapeHtml(String(loc.lng))}</div>`;
        }
      }

      document.getElementById('work-schedule-modal').classList.remove('hidden');
    }

    function saveWorkScheduleSettings() {
      let nextSchoolLoc = null;
      if (authState.role === 'WAKA_SARANA') {
        const radiusRaw = Number(document.getElementById('ws-gps-radius')?.value);
        const latRaw = Number(String(document.getElementById('ws-gps-lat')?.value || '').trim().replace(',', '.'));
        const lngRaw = Number(String(document.getElementById('ws-gps-lng')?.value || '').trim().replace(',', '.'));
        if (!Number.isFinite(radiusRaw) || radiusRaw < 20 || radiusRaw > 5000) {
          showToast('⚠️ Jarak maksimal absensi harus antara 20 sampai 5.000 meter.', 'error');
          return;
        }
        if (!Number.isFinite(latRaw) || latRaw < -90 || latRaw > 90 || !Number.isFinite(lngRaw) || lngRaw < -180 || lngRaw > 180) {
          showToast('⚠️ Titik koordinat Latitude / Longitude sekolah tidak valid.', 'error');
          return;
        }
        nextSchoolLoc = {
          lat: latRaw,
          lng: lngRaw,
          maxRadiusMeters: Math.round(radiusRaw)
        };
      }

      const staffShifts = { ...((appState.workSchedule && appState.workSchedule.staffShifts) || {}) };
      getManagedStaffList().forEach(st => {
        const s = document.getElementById(`ws-st-start-${st.id}`)?.value.trim();
        const e = document.getElementById(`ws-st-end-${st.id}`)?.value.trim();
        if (s || e) staffShifts[st.id] = { start: s, end: e };
      });
      appState.workSchedule = {
        ...(appState.workSchedule || {}),
        defaultStart: document.getElementById('ws-default-start').value.trim() || '06:30:00',
        defaultEnd: document.getElementById('ws-default-end').value.trim() || '15:00:00',
        toleranceMinutes: Number(document.getElementById('ws-tolerance-min').value || 15),
        staffShifts,
        toiletUnits: appState.toiletUnits || (appState.workSchedule || {}).toiletUnits || [],
        toiletSchedules: appState.toiletSchedules || (appState.workSchedule || {}).toiletSchedules || {}
      };
      if (nextSchoolLoc) {
        applyServerSchoolLocation(nextSchoolLoc);
      }
      saveState();
      pushStateToGoogleSheets(true);
      document.getElementById('work-schedule-modal').classList.add('hidden');
      showToast(nextSchoolLoc
        ? `⏰ Jam kerja & jarak GPS (${nextSchoolLoc.maxRadiusMeters} m) berhasil disimpan!`
        : '⏰ Pengaturan jam kerja berhasil disimpan!');
    }

function openPinSettingsModal() {
      const wakaIn = document.getElementById('pin-waka-input');
      const staffIn = document.getElementById('pin-staff-input');
      if (wakaIn) {
        wakaIn.value = '';
        wakaIn.placeholder = 'Kosongkan jika PIN Waka tetap';
      }
      if (staffIn) {
        staffIn.value = '';
        staffIn.placeholder = 'Kosongkan jika PIN Staff tetap';
      }
      document.getElementById('pin-settings-modal').classList.remove('hidden');
    }

    function savePinSettings() {
      const wakaPin = document.getElementById('pin-waka-input').value.trim();
      const staffPin = document.getElementById('pin-staff-input').value.trim();
      const nextPins = { ...(appState.pins || {}) };
      if (wakaPin) nextPins.WAKA_SARANA = wakaPin;
      if (staffPin) nextPins.STAFF = staffPin;
      appState.pins = nextPins;
      saveState();
      document.getElementById('pin-settings-modal').classList.add('hidden');
      showToast('🔑 PIN pengelola berhasil diperbarui!');
    }
    function openAnnouncementModal() {
      document.getElementById('ann-title-input').value = '';
      document.getElementById('ann-body-input').value = '';
      document.getElementById('announcement-modal').classList.remove('hidden');
    }

    function publishAnnouncement() {
      const title = document.getElementById('ann-title-input').value.trim();
      const body = document.getElementById('ann-body-input').value.trim();
      if (!title || !body) return;
      appState.announcements.unshift({
        id: 'ann_' + Date.now(),
        title,
        body,
        date: getTodayISO(),
        author: getActiveUserProfileInfo().name
      });
      saveState();
      document.getElementById('announcement-modal').classList.add('hidden');
      renderAnnouncementsEverywhere();
      showToast('📢 Pengumuman berhasil diterbitkan!');
    }

    function renderAnnouncementsEverywhere() {
      const latest = (appState.announcements || [])[0];
      const deskBanner = document.getElementById('global-announcement-banner');
      const mobBox = document.getElementById('mob-announcement-box');
      if (!latest || !authState.loggedIn) {
        deskBanner?.classList.add('hidden');
        mobBox?.classList.add('hidden');
        return;
      }

      const isPetugas = authState.role === 'PETUGAS';
      const isManager = authState.role === 'WAKA_SARANA' || authState.role === 'STAFF';

      if (deskBanner) {
        if (isManager && uiState.activeTab !== 'mobile') {
          deskBanner.classList.remove('hidden');
          deskBanner.innerHTML = `<div class="p-3 rounded-2xl bg-indigo-50 border border-indigo-200 text-xs text-indigo-950 flex items-center justify-between gap-2"><div>📢 <strong>${latest.title}:</strong> ${latest.body}</div><span class="text-[10px] text-indigo-600 font-bold shrink-0">${latest.date}</span></div>`;
        } else {
          deskBanner.classList.add('hidden');
        }
      }

      if (mobBox) {
        if (isPetugas || uiState.activeTab === 'mobile') {
          mobBox.classList.remove('hidden');
          mobBox.innerHTML = `<div class="p-3 rounded-2xl bg-indigo-600 text-white text-xs shadow-xs"><div class="font-extrabold">📢 ${latest.title}</div><div class="text-[11px] opacity-95 mt-0.5">${latest.body}</div></div>`;
        } else {
          mobBox.classList.add('hidden');
        }
      }
    }

    function toggleWakaNotifDropdown(force) {
      const dd = document.getElementById('waka-notif-dropdown');
      if (!dd) return;
      if (typeof force === 'boolean') dd.classList.toggle('hidden', !force);
      else dd.classList.toggle('hidden');
    }

    function renderWakaNotifications() {
      const pendingLeaves = (appState.attendanceLogs || []).filter(a => a && !a._deleted && a.approvalStatus === 'PENDING' && isStaffManagedByCurrentUser(a.staffId));
      const openIssues = (appState.issues || []).filter(i => isOpenIssueRecord(i) && (isStaffManagedByCurrentUser(i.staffId) || isZoneManagedByCurrentUser(appState.zones.find(z => String(z.id) === String(i.zoneId)))));
      const pendingSupplies = (appState.supplyRequests || []).filter(r => r && !r._deleted && r.status === 'PENDING' && isStaffManagedByCurrentUser(r.staffId));
      const total = pendingLeaves.length + openIssues.length + pendingSupplies.length;

      const badge = document.getElementById('waka-notif-badge');
      const hdrCnt = document.getElementById('waka-notif-header-count');
      const list = document.getElementById('waka-notif-list');
      const urgentBanner = document.getElementById('waka-urgent-banner');

      if (badge) {
        badge.textContent = total;
        badge.classList.toggle('hidden', total === 0);
      }
      if (hdrCnt) hdrCnt.textContent = total;
      if (urgentBanner) {
        const isManager = authState.loggedIn && (authState.role === 'WAKA_SARANA' || authState.role === 'STAFF');
        if (isManager) {
          urgentBanner.classList.toggle('hidden', total === 0);
          const txt = document.getElementById('waka-urgent-banner-text');
          if (txt) txt.textContent = `🔔 Terdapat ${pendingLeaves.length} pengajuan izin/banding, ${pendingSupplies.length} permintaan alat kebersihan, dan ${openIssues.length} laporan kendala yang menunggu tindakan.`;
        } else {
          urgentBanner.classList.add('hidden');
        }
      }

      if (list) {
        const items = [
          ...pendingLeaves.map(a => `<div class="p-3 hover:bg-slate-50"><div class="font-extrabold text-amber-800">🤒 Pengajuan ${escapeHtml(a.reason || 'Presensi')} - ${escapeHtml(a.staffName || getStaffById(a.staffId)?.name || '-')}</div><div class="text-[11px] text-slate-500">${escapeHtml(a.date)} • ${escapeHtml(a.note || '-')}</div><div class="flex gap-1.5 mt-1.5"><button type="button" onclick="approveAttendanceEntry('${escapeJsAttr(a.id)}','APPROVED');renderWakaNotifications()" class="px-2.5 py-1 rounded bg-emerald-600 text-white font-bold text-[10px]">✅ ACC</button><button type="button" onclick="approveAttendanceEntry('${escapeJsAttr(a.id)}','REJECTED');renderWakaNotifications()" class="px-2.5 py-1 rounded bg-rose-600 text-white font-bold text-[10px]">✕ Tolak</button></div></div>`),
          ...pendingSupplies.map(r => `<div class="p-3 hover:bg-slate-50"><div class="font-extrabold text-emerald-800">🧴 Minta Alat Kebersihan - ${escapeHtml(r.staffName)}</div><div class="text-[11px] text-slate-600">${escapeHtml((r.items || []).map(i => `${i.name} (${i.qty})`).join(', '))}</div><button type="button" onclick="switchMainTab('assets');toggleWakaNotifDropdown(false)" class="mt-1.5 px-2.5 py-1 rounded bg-emerald-600 text-white font-bold text-[10px]">Buka Gudang & ACC</button></div>`),
          ...openIssues.map(i => `<div class="p-3 hover:bg-slate-50"><div class="font-extrabold text-rose-700">⚠️ Kendala: ${escapeHtml(i.zoneName)} (${escapeHtml(i.staffName)})</div><div class="text-[11px] text-slate-600">${escapeHtml(i.desc)}</div><button type="button" onclick="openResolveIssueModal('${escapeJsAttr(i.id)}');toggleWakaNotifDropdown(false)" class="mt-1.5 px-2.5 py-1 rounded bg-slate-800 text-white font-bold text-[10px]">🛠️ Tindak Lanjut</button></div>`)
        ];
        list.innerHTML = items.length > 0 ? items.join('') : `<div class="p-4 text-center text-slate-400">Tidak ada notifikasi tertunda.</div>`;
      }
	  injectEarlyLeaveIntoWakaNotif();
    }

    function openManualAttendanceModal() {
      const managed = getManagedStaffList();
      if (isCoordinatorScoped() && managed.length === 0) {
        showToast('Belum ada petugas binaan yang ditunjuk oleh Waka Sarana untuk koordinator ini.', 'warning');
        return;
      }
      document.getElementById('manual-att-staff').innerHTML = managed.map(s => `<option value="${escapeHtml(s.id)}">${escapeHtml(s.name)}</option>`).join('');
      document.getElementById('manual-att-date').value = getTodayISO();
      document.getElementById('manual-attendance-modal').classList.remove('hidden');
    }

    function closeManualAttendanceModal() {
      document.getElementById('manual-attendance-modal').classList.add('hidden');
    }

    function toggleManualAttTimeInputs() {
      const st = document.getElementById('manual-att-status').value;
      document.getElementById('manual-att-times-wrap')?.classList.toggle('hidden', st !== 'Hadir');
    }

    function submitManualAttendanceByWaka() {
      const staffId = document.getElementById('manual-att-staff').value;
      const st = getStaffById(staffId);
      const dateIso = normalizeISODate(document.getElementById('manual-att-date').value || getTodayISO());
      const statusVal = document.getElementById('manual-att-status').value;
      if (!st) return;

      appState.attendanceLogs = (appState.attendanceLogs || []).filter(a =>
        !(String(a.staffId) === String(staffId) && normalizeISODate(a.date) === dateIso)
      );
      appState.attendanceLogs.push({
        id: 'att_' + Date.now(),
        date: dateIso,
        staffId: st.id,
        staffName: st.name,
        status: statusVal === 'Hadir' ? 'Hadir' : 'Izin',
        checkIn: statusVal === 'Hadir' ? document.getElementById('manual-att-checkin').value : '',
        checkOut: statusVal === 'Hadir' ? document.getElementById('manual-att-checkout').value : '',
        isLate: false,
        lateMinutes: 0,
        lateLabel: statusVal === 'Hadir' ? 'Koreksi Waka Sarana' : statusVal,
        isOutOfAreaAllowed: true,
        reason: statusVal === 'Hadir' ? '' : statusVal,
        note: document.getElementById('manual-att-note').value.trim() || 'Input Manual Waka Sarana',
        approvalStatus: 'APPROVED',
        _updatedAt: Date.now(),
        _isLocalPending: true
      });
      saveState();
      closeManualAttendanceModal();
      renderRecapAttendanceSection();
      showToast('✅ Presensi manual berhasil disimpan!');
    }

    function openPdfOptionsModal() {
      const todayIso = getTodayISO();
      const [yr, mo] = todayIso.split('-');
      const pdfStaff = getManagedStaffList();
      document.getElementById('pdf-filter-staff').innerHTML = `<option value="ALL">${isCoordinatorScoped() ? `Semua Petugas Binaan (${pdfStaff.length} Orang)` : `Semua Petugas (${pdfStaff.length} Orang)`}</option>` +
        pdfStaff.map(s => `<option value="${escapeHtml(s.id)}">${escapeHtml(s.name)}</option>`).join('');
      document.getElementById('pdf-date-single').value = todayIso;
      document.getElementById('pdf-month-start').value = mo || '01';
      document.getElementById('pdf-month-end').value = mo || '12';
      const wibYr = yr || getCurrentWibYear();
      document.getElementById('pdf-month-year').value = wibYr;
      document.getElementById('pdf-year-single').value = wibYr;
      document.getElementById('pdf-doc-number').value = `421.3 / ${String((appState.cleaningLogs || []).length + 101).padStart(3, '0')} / SARPRAS-SMAN3 / ${wibYr}`;
      ensureToiletDataInitialized();
      const unitSel = document.getElementById('pdf-toilet-unit-select');
      if (unitSel) {
        unitSel.innerHTML = (appState.toiletUnits || []).map(u => `<option value="${escapeHtml(u.id)}">[${escapeHtml(u.gender)}] ${escapeHtml(u.name)}</option>`).join('');
      }
      const tm = document.getElementById('pdf-toilet-month');
      if (tm) tm.value = mo || '01';
      const ty = document.getElementById('pdf-toilet-year');
      if (ty) ty.value = wibYr;
      togglePdfDocTypeOptions();
      document.getElementById('pdf-options-modal').classList.remove('hidden');
    }

    function closePdfOptionsModal() {
      document.getElementById('pdf-options-modal').classList.add('hidden');
    }

    function togglePdfPeriodInputs() {
      const t = document.getElementById('pdf-period-type').value;
      document.getElementById('pdf-input-harian').classList.toggle('hidden', t !== 'HARIAN');
      document.getElementById('pdf-input-bulanan').classList.toggle('hidden', t !== 'BULANAN');
      document.getElementById('pdf-input-tahunan').classList.toggle('hidden', t !== 'TAHUNAN');
    }

    function executeFilteredPdfPrint() {
      const docType = document.getElementById('pdf-doc-type')?.value || 'BERITA_ACARA';
      if (docType === 'JADWAL_PIKET_TOILET') {
        const g = document.getElementById('pdf-toilet-gender-select')?.value || 'ALL';
        const docNo = document.getElementById('pdf-doc-number')?.value.trim() || '';
        closePdfOptionsModal();
        printToiletScheduleDoc(g, docNo);
        return;
      }
      if (docType === 'KONTROL_TOILET') {
        const uId = document.getElementById('pdf-toilet-unit-select')?.value || '';
        const mo = document.getElementById('pdf-toilet-month')?.value || getTodayISO().slice(5, 7);
        const yr = document.getElementById('pdf-toilet-year')?.value.trim() || getTodayISO().slice(0, 4);
        const isBlank = (document.getElementById('pdf-toilet-blank-mode')?.value || 'FILLED') === 'BLANK';
        closePdfOptionsModal();
        printToiletControlSheet(isBlank, { unitId: uId, month: mo, year: yr });
        return;
      }
      if (docType === 'BUKU_KERUSAKAN') {
        const loc = document.getElementById('pdf-damage-loc')?.value || 'ALL';
        const st = document.getElementById('pdf-damage-status')?.value || 'ALL';
        const incPhotos = !!document.getElementById('pdf-damage-photos')?.checked;
        const pType = document.getElementById('pdf-period-type')?.value || 'BULANAN';
        let fromD = '', toD = '';
        if (pType === 'HARIAN') {
          fromD = toD = document.getElementById('pdf-date-single')?.value || getTodayISO();
        } else if (pType === 'BULANAN') {
          const ms = document.getElementById('pdf-month-start')?.value || '01';
          const me = document.getElementById('pdf-month-end')?.value || '12';
          const yr = document.getElementById('pdf-month-year')?.value.trim() || getTodayISO().slice(0, 4);
          fromD = `${yr}-${ms}-01`;
          toD = `${yr}-${me}-31`;
        } else {
          const yr = document.getElementById('pdf-year-single')?.value.trim() || getTodayISO().slice(0, 4);
          fromD = `${yr}-01-01`;
          toD = `${yr}-12-31`;
        }
        const docNo = document.getElementById('pdf-doc-number')?.value.trim() || '';
        closePdfOptionsModal();
        printDamageLogBook({ fromDate: fromD, toDate: toD, locationType: loc, status: st, includePhotos: incPhotos, docNumber: docNo });
        return;
      }
      setDynamicPrintOrientation('portrait');
      const staffFilter = document.getElementById('pdf-filter-staff')?.value || 'ALL';
      const periodType = document.getElementById('pdf-period-type')?.value || 'HARIAN';
      const curYr = getCurrentWibYear();
      const docNumber = document.getElementById('pdf-doc-number')?.value.trim() || `421.3 / 101 / SARPRAS-SMAN3 / ${curYr}`;
      const execNote = document.getElementById('pdf-exec-note')?.value.trim() || '-';

      const todayIso = getTodayISO();
      let periodLabel = '';
      let datePredicate = () => true;

      if (periodType === 'HARIAN') {
        const dSingle = normalizeISODate(document.getElementById('pdf-date-single')?.value || todayIso);
        periodLabel = `Hari / Tanggal: ${formatIndonesianDateWithDay(dSingle)}`;
        datePredicate = d => normalizeISODate(d) === dSingle;
      } else if (periodType === 'BULANAN') {
        const mStart = document.getElementById('pdf-month-start')?.value || '01';
        const mEnd = document.getElementById('pdf-month-end')?.value || '12';
        const yr = document.getElementById('pdf-month-year')?.value.trim() || curYr;
        periodLabel = `Periode Bulan ${mStart} s.d. ${mEnd} Tahun ${yr}`;
        datePredicate = d => {
          const norm = normalizeISODate(d);
          if (!norm.startsWith(yr)) return false;
          const m = norm.slice(5, 7);
          return m >= mStart && m <= mEnd;
        };
      } else {
        const yr = document.getElementById('pdf-year-single')?.value.trim() || curYr;
        periodLabel = `Tahun Anggaran / Pelajaran ${yr}`;
        datePredicate = d => normalizeISODate(d).startsWith(yr);
      }

      const managedPdfStaff = getManagedStaffList();
      const targetStaff = staffFilter === 'ALL'
        ? managedPdfStaff
        : managedPdfStaff.filter(s => String(s.id) === String(staffFilter));

      const filteredLogs = (appState.cleaningLogs || []).filter(l =>
        l && !l._deleted && isStaffManagedByCurrentUser(l.staffId) && datePredicate(l.date) && (staffFilter === 'ALL' || String(l.staffId) === String(staffFilter))
      );
      const filteredAtts = (appState.attendanceLogs || []).filter(a =>
        a && !a._deleted && isStaffManagedByCurrentUser(a.staffId) && datePredicate(a.date) && (staffFilter === 'ALL' || String(a.staffId) === String(staffFilter))
      );
      const filteredIssues = (appState.issues || []).filter(i =>
        i && !i._deleted && isStaffManagedByCurrentUser(i.staffId) && datePredicate(i.createdAt) && (staffFilter === 'ALL' || String(i.staffId) === String(staffFilter))
      );

      const hadirCnt = filteredAtts.filter(isHadirAttendance).length;
      const izinCnt = filteredAtts.filter(isIzinAttendance).length;
      const lateTotalMin = filteredAtts.reduce((acc, a) => acc + (Number(a.lateMinutes) || 0), 0);
      const resolvedIssuesCnt = filteredIssues.filter(i => i.resolved).length;

      closePdfOptionsModal();
      document.getElementById('print-map-container')?.classList.add('hidden');
      document.getElementById('print-petugas-container')?.classList.add('hidden');
      const box = document.getElementById('print-report-container');
      box.classList.remove('hidden');

      const kopSuratHTML = buildOfficialKopSuratHTML();

      const beritaAcaraHeaderHTML = docType === 'BERITA_ACARA' ? `
        <div class="text-center pt-2 space-y-1">
          <div class="text-sm font-black underline uppercase tracking-wide">BERITA ACARA PEMELIHARAAN KEBERSIHAN & SARANA PRASARANA</div>
          <div class="text-[11px] font-mono font-bold">Nomor: ${docNumber}</div>
        </div>
        <p class="text-[11px] leading-relaxed text-justify">
          Pada hari ini, <strong>${formatIndonesianDateWithDay(todayIso)}</strong>, kami yang bertanda tangan di bawah ini selaku pengelola Sarana dan Prasarana SMA Negeri 3 Kota Sukabumi telah melaksanakan pemantauan, rekapitulasi, dan verifikasi pelaksanaan tugas kebersihan lingkungan serta pemeliharaan sarana prasarana sekolah untuk <strong>${periodLabel}</strong> dengan rincian hasil sebagai berikut:
        </p>
      ` : `
        <div class="text-center pt-2 space-y-1">
          <div class="text-sm font-black underline uppercase tracking-wide">LAPORAN REKAPITULASI KINERJA & PRESENSI PETUGAS SARPRAS</div>
          <div class="text-[11px] font-bold">${periodLabel}</div>
        </div>
      `;

      box.innerHTML = `
        ${kopSuratHTML}
        ${beritaAcaraHeaderHTML}

        <div class="grid grid-cols-4 gap-2 text-center border border-slate-400 p-2 bg-slate-50 text-[11px]">
          <div><div class="text-slate-600">Total Realisasi Kebersihan</div><div class="font-black text-sm">${filteredLogs.length} Laporan</div></div>
          <div><div class="text-slate-600">Kehadiran / Izin</div><div class="font-black text-sm">${hadirCnt} Hadir / ${izinCnt} Izin</div></div>
          <div><div class="text-slate-600">Akumulasi Terlambat</div><div class="font-black text-sm">${lateTotalMin} Menit</div></div>
          <div><div class="text-slate-600">Kendala Sarana</div><div class="font-black text-sm">${resolvedIssuesCnt}/${filteredIssues.length} Selesai</div></div>
        </div>

        <div class="space-y-1">
          <div class="font-extrabold text-[11px] uppercase">I. Rekapitulasi Capaian & Kedisiplinan Petugas</div>
          <table class="w-full border-collapse border border-slate-500 text-[11px]">
            <thead>
              <tr class="bg-slate-100">
                <th class="border border-slate-500 p-1.5 text-center w-8">No</th>
                <th class="border border-slate-500 p-1.5 text-left">Nama Petugas</th>
                <th class="border border-slate-500 p-1.5 text-center">Area Plotting</th>
                <th class="border border-slate-500 p-1.5 text-center">Laporan Bersih</th>
                <th class="border border-slate-500 p-1.5 text-center">Hadir / Izin</th>
                <th class="border border-slate-500 p-1.5 text-center">Terlambat</th>
              </tr>
            </thead>
            <tbody>
              ${targetStaff.map((st, idx) => {
                const myZ = appState.zones.filter(z => getEffectiveAssignee(z).staff?.id === st.id);
                const logCnt = filteredLogs.filter(l => String(l.staffId) === String(st.id)).length;
                const stHadir = filteredAtts.filter(a => String(a.staffId) === String(st.id) && isHadirAttendance(a)).length;
                const stIzin = filteredAtts.filter(a => String(a.staffId) === String(st.id) && isIzinAttendance(a)).length;
                const stLate = filteredAtts.filter(a => String(a.staffId) === String(st.id)).reduce((acc, a) => acc + (Number(a.lateMinutes) || 0), 0);
                return `
                  <tr>
                    <td class="border border-slate-500 p-1.5 text-center">${idx + 1}</td>
                    <td class="border border-slate-500 p-1.5 font-bold">${st.name}</td>
                    <td class="border border-slate-500 p-1.5 text-center">${myZ.length} Area</td>
                    <td class="border border-slate-500 p-1.5 text-center font-bold">${logCnt}x</td>
                    <td class="border border-slate-500 p-1.5 text-center">${stHadir} / ${stIzin}</td>
                    <td class="border border-slate-500 p-1.5 text-center">${stLate} mnt</td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>

        <div class="space-y-1">
          <div class="font-extrabold text-[11px] uppercase">II. Catatan & Evaluasi Sarana Prasarana</div>
          <div class="p-2.5 border border-slate-400 rounded text-[11px] leading-relaxed">
            ${execNote}
            ${filteredIssues.length > 0 ? `<div class="mt-1.5"><strong>Ringkasan Laporan Kendala (${filteredIssues.length} tiket):</strong> ${filteredIssues.slice(0, 6).map(i => `${i.zoneName} (${i.desc} - ${i.status})`).join('; ')}.</div>` : ''}
          </div>
        </div>

        <p class="text-[11px] leading-relaxed">
          Demikian ${docType === 'BERITA_ACARA' ? 'Berita Acara' : 'Laporan'} ini dibuat dengan sebenar-benarnya untuk dipergunakan sebagaimana mestinya sebagai bahan evaluasi dan pertanggungjawaban pengelolaan sarana prasarana sekolah.
        </p>

        ${buildOfficialSignatureBlockHTML(todayIso)}
      `;

      setTimeout(() => {
        window.print();
        box.classList.add('hidden');
      }, 250);
    }

    function printDenahMap() {
      const box = document.getElementById('print-map-container');
      if (!box) {
        window.print();
        return;
      }

      const todayIso = getTodayISO();
      const modeLabel = uiState.mapColorMode === 'STATUS'
        ? 'Status Kebersihan Harian (Hijau = Selesai, Merah = Belum)'
        : 'Plotting Penanggung Jawab Area (Warna Petugas)';

      const zones = appState.zones || [];
      let snapshotDataUrl = '';
      try {
        if (window.UnifiedMapAPI?.engine?.initialized) {
          snapshotDataUrl = window.UnifiedMapAPI.engine.captureTopDownSnapshot();
        }
      } catch (e) {
        snapshotDataUrl = '';
      }

      const activeBadals = Object.entries(appState.badalAssignments || {})
        .map(([zoneId, b]) => {
          const z = zones.find(item => String(item.id) === String(zoneId));
          const orig = z ? getStaffById(z.staffId) : null;
          const sub = b?.substituteId ? getStaffById(b.substituteId) : null;
          if (!z || !sub) return null;
          return { zoneName: z.name, origName: orig?.name || '-', subName: sub.name, reason: b.reason || '-' };
        })
        .filter(Boolean);

      const legendHTML = getManagedStaffList().map(st => {
        const assignedZones = zones.filter(z => String(getEffectiveAssignee(z).staff?.id) === String(st.id));
        const doneCount = assignedZones.filter(z => isZoneCompletedOnDate(z, todayIso)).length;
        const shortName = st.name.replace(/^Bapak\s+|^Ibu\s+/i, '');
        return `
          <div class="flex items-center justify-between gap-1.5 px-2 py-1 rounded border border-slate-300 bg-slate-50 text-[10px]">
            <div class="flex items-center gap-1.5 min-w-0">
              <span class="w-2.5 h-2.5 rounded-xs shrink-0 border border-slate-500" style="background:${escapeHtml(st.color)}"></span>
              <span class="font-bold text-slate-900 truncate">${escapeHtml(shortName)}</span>
            </div>
            <span class="font-mono font-extrabold text-slate-700 shrink-0">${uiState.mapColorMode === 'STATUS' ? `${doneCount}/${assignedZones.length}` : `${assignedZones.length} area`}</span>
          </div>
        `;
      }).join('');

      const dsMap = getDocSettings();
      const mapVisualHTML = snapshotDataUrl
        ? `<img src="${snapshotDataUrl}" alt="Denah Sekolah 2D" class="w-full h-auto max-h-[520px] object-contain mx-auto block" />`
        : `<div class="p-8 text-center text-xs text-slate-500">Buka tab <strong>Denah & Plotting</strong> terlebih dahulu agar gambar denah 2D terbaru dapat dicetak.</div>`;

      box.innerHTML = `
        <div class="border-b-4 border-double border-slate-900 pb-2 flex items-center justify-between gap-4">
          <div class="flex items-center gap-3 min-w-0">
            ${(dsMap.showLogoInHeader && dsMap.schoolLogo) ? `<img src="${escapeHtml(dsMap.schoolLogo)}" alt="Logo" class="w-12 h-12 object-contain shrink-0" />` : ''}
            <div class="min-w-0">
              <div class="text-[10px] font-bold uppercase tracking-wider text-slate-600">${escapeHtml(dsMap.govLine)} • ${escapeHtml(dsMap.deptLine)}</div>
              <div class="text-sm font-black uppercase tracking-tight text-slate-900">DENAH PLOTTING PETUGAS KEBERSIHAN & SARPRAS — ${escapeHtml(dsMap.schoolName)}</div>
              <div class="text-[10px] text-slate-700">${escapeHtml(dsMap.addressLine)}${dsMap.phone ? ` • Telp. ${escapeHtml(dsMap.phone)}` : ''} • Dicetak: <strong>${formatIndonesianDateWithDay(todayIso)} (${getCurrentTimeHM()} WIB)</strong></div>
            </div>
          </div>
          <div class="text-right text-[10px] shrink-0">
            <div class="px-2.5 py-1 rounded border border-slate-400 bg-slate-100 font-extrabold text-slate-900">Mode: ${modeLabel}</div>
            <div class="text-slate-600 mt-0.5">Total Area Terpetakan: <strong>${zones.length} Zona</strong></div>
          </div>
        </div>

        <div class="grid grid-cols-4 sm:grid-cols-6 gap-1.5">
          ${legendHTML}
        </div>

        <div class="border-2 border-slate-800 rounded-lg overflow-hidden bg-white p-1">
          ${mapVisualHTML}
        </div>

        ${activeBadals.length > 0 ? `
          <div class="p-2 rounded border border-amber-400 bg-amber-50 text-[10px] text-slate-900">
            <strong>🔄 Catatan Penugasan Pengganti (Badal) Aktif:</strong>
            ${activeBadals.map(b => `${escapeHtml(b.zoneName)} (${escapeHtml(b.origName)} → digantikan <strong>${escapeHtml(b.subName)}</strong>, ket: ${escapeHtml(b.reason)})`).join(' • ')}
          </div>
        ` : ''}

        ${buildOfficialSignatureBlockHTML(todayIso)}
      `;

      document.getElementById('print-report-container')?.classList.add('hidden');
      document.getElementById('print-petugas-container')?.classList.add('hidden');
      box.classList.remove('hidden');
      const cleanupPrintMap = () => {
        box.classList.add('hidden');
        window.removeEventListener('afterprint', cleanupPrintMap);
      };
      window.addEventListener('afterprint', cleanupPrintMap);

      setTimeout(() => {
        window.print();
        setTimeout(() => box.classList.add('hidden'), 1500);
      }, 200);
    }

    function openProfileModal() {
      if (isPublicMode()) return;
      const info = getActiveUserProfileInfo();
      const modal = document.getElementById('user-profile-modal');
      if (!modal) return;
      document.getElementById('profile-modal-role').textContent = info.roleLabel;
      document.getElementById('profile-modal-name').textContent = info.name;
      const st = authState.role === 'PETUGAS' ? getStaffById(authState.staffId) : null;
      document.getElementById('profile-modal-meta').textContent = st?.roleNote || 'SMAN 3 Kota Sukabumi';
      const bg = st?.color || '#059669';
      document.getElementById('profile-modal-avatar-preview').innerHTML = renderAvatarHTML(info.avatar, info.name, bg);
      const removeBtn = document.getElementById('btn-remove-profile-photo');
      if (removeBtn) removeBtn.classList.toggle('hidden', !info.avatar);
      const fileInput = document.getElementById('profile-photo-file-input');
      if (fileInput) fileInput.value = '';
      modal.classList.remove('hidden');
    }

    function closeProfileModal() {
      document.getElementById('user-profile-modal')?.classList.add('hidden');
    }

    function applyUserProfilePhotoData(dataUrl) {
      if (authState.role === 'WAKA_SARANA') {
        appState.wakaProfile = {
          name: appState.wakaProfile?.name || OFFICIAL_LEADERSHIP_2026.wakaName,
          avatar: dataUrl
        };
      } else if (authState.role === 'STAFF') {
        const sp = (appState.sarpras || []).find(s => String(s.id) === String(authState.sarprasId)) || appState.sarpras?.[0];
        if (sp) sp.avatar = dataUrl;
      } else if (authState.role === 'PETUGAS') {
        const st = getStaffById(authState.staffId);
        if (st) st.avatar = dataUrl;
      } else {
        showToast('Mode Pimpinan / TU menggunakan avatar default.', 'warning');
        return;
      }
      saveState();
      pushStateToGoogleSheets(false);
      const info = getActiveUserProfileInfo();
      const st = authState.role === 'PETUGAS' ? getStaffById(authState.staffId) : null;
      const bg = st?.color || '#059669';
      const headerAv = document.getElementById('header-user-avatar');
      if (headerAv) headerAv.innerHTML = renderAvatarHTML(info.avatar, info.name, '#059669');
      const mobAv = document.getElementById('mobile-staff-avatar');
      if (mobAv && st) mobAv.innerHTML = renderAvatarHTML(st.avatar, st.name, st.color);
      const akunAv = document.getElementById('mob-akun-avatar');
      if (akunAv && st) akunAv.innerHTML = renderAvatarHTML(st.avatar, st.name, st.color);
      document.getElementById('profile-modal-avatar-preview').innerHTML = renderAvatarHTML(info.avatar, info.name, bg);
      const removeBtn = document.getElementById('btn-remove-profile-photo');
      if (removeBtn) removeBtn.classList.toggle('hidden', !info.avatar);
    }

    function handleProfilePhotoUpload(event) {
      const file = event.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const maxDim = 256;
          const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const compressed = canvas.toDataURL('image/jpeg', 0.82);
          applyUserProfilePhotoData(compressed);
          showToast('📷 Foto profil berhasil diperbarui!');
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    }

    function removeCurrentUserProfilePhoto() {
      applyUserProfilePhotoData('');
      showToast('🗑️ Foto profil dihapus.');
    }

