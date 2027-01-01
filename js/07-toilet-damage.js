// =============================================================================
// js/07-toilet-damage.js — Modul v4 Toilet (Jadwal, Kontrol, Kerusakan) & Pengaturan Kop/TTD
// =============================================================================
    // =========================================================================
    // MODUL v4: JADWAL PIKET TOILET, LEMBAR KONTROL KEBERSIHAN & BUKU KERUSAKAN
    // Kompatibel penuh dengan Backend Apps Script v10.1 (cleaningLogs, issues,
    // workSchedule) & v10.2 (toiletUnits, toiletSchedules, resolvedPhoto)
    // =========================================================================
    const TOILET_DAYS = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
    const TOILET_INDICATORS = [
      { key: 'lantai', label: 'Lantai & Dinding', short: 'Lantai' },
      { key: 'kloset', label: 'Kloset / Urinoir', short: 'Kloset' },
      { key: 'air', label: 'Ketersediaan Air', short: 'Air' },
      { key: 'sabun', label: 'Sabun / Handwash', short: 'Sabun' },
      { key: 'sampah', label: 'Tempat Sampah', short: 'Sampah' },
      { key: 'bau', label: 'Bau & Ventilasi', short: 'Bau' },
      { key: 'lampuKeran', label: 'Lampu, Keran & Pintu', short: 'Lampu/Keran' }
    ];
    const TOILET_STATUS_META = {
      BERSIH: { symbol: '✓', label: 'Bersih', cls: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
      CUKUP:  { symbol: '~', label: 'Cukup',  cls: 'bg-amber-100 text-amber-800 border-amber-200' },
      KOTOR:  { symbol: '✗', label: 'Kotor',  cls: 'bg-rose-100 text-rose-800 border-rose-200' },
      RUSAK:  { symbol: '!', label: 'Rusak',  cls: 'bg-red-600 text-white border-red-700' }
    };
    const TOILET_GENDER_BADGE = {
      PUTRA: { label: 'Toilet Putra', icon: '🚹', cls: 'bg-sky-100 text-sky-800 border-sky-200' },
      PUTRI: { label: 'Toilet Putri', icon: '🚺', cls: 'bg-pink-100 text-pink-800 border-pink-200' },
      GURU:  { label: 'Toilet Guru/Pimpinan', icon: '👔', cls: 'bg-indigo-100 text-indigo-800 border-indigo-200' },
      UMUM:  { label: 'Toilet Umum', icon: '🚻', cls: 'bg-slate-100 text-slate-700 border-slate-200' }
    };
    const INDONESIAN_MONTHS = {
      '01': 'Januari', '02': 'Februari', '03': 'Maret', '04': 'April',
      '05': 'Mei', '06': 'Juni', '07': 'Juli', '08': 'Agustus',
      '09': 'September', '10': 'Oktober', '11': 'November', '12': 'Desember'
    };

    function isSarprasAdminRole() {
      return authState.role === 'WAKA_SARANA' || authState.role === 'STAFF';
    }

    function isToiletZone(zone) {
      if (!zone) return false;
      return /\bWC\b|TOILET|KAMAR\s*MANDI/i.test(String(zone.name || ''));
    }

    function inferDefaultToiletUnitMeta(zone, idx) {
      const up = String(zone.name || '').toUpperCase().trim();
      const r1 = Number(zone.r1 || 0);
      const c1 = Number(zone.c1 || 0);
      if (up === 'WC 12 UNIT') return { name: 'WC 12 Unit (Gd. 3 Lantai - Putra)', gender: 'PUTRA', locationNote: 'Gedung 3 Lantai' };
      if (up === 'WC 8 UNIT') return { name: 'WC 8 Unit (Gd. 3 Lantai - Putri)', gender: 'PUTRI', locationNote: 'Gedung 3 Lantai / GOR' };
      if (up === 'WC 5 UNIT') return { name: 'WC 5 Unit (Dekat Masjid / Kelas X)', gender: 'PUTRA', locationNote: 'Area Masjid & Kelas X' };
      if (up === 'WC 5') return { name: 'WC 5 (Dekat Gerbang & Kasek)', gender: 'GURU', locationNote: 'Area R. Kepsek & Wakasek' };
      if (up === 'WC 2 UNIT' && r1 === 27) return { name: 'WC 2 Unit (Dekat Kelas 10-A / UKS)', gender: 'PUTRA', locationNote: 'Area UKS & Kelas X' };
      if (up === 'WC 2 UNIT' && r1 === 35 && c1 === 50) return { name: 'WC 2 Unit (Gedung C - Putri)', gender: 'PUTRI', locationNote: 'Gedung C / Lab IPA' };
      if (up === 'WC 2 UNIT' && r1 === 35 && c1 === 20) return { name: 'WC 2 Unit (Dekat R. TU - Putra)', gender: 'PUTRA', locationNote: 'Dekat Ruang TU & Aula' };
      if (up === 'WC 2' && r1 === 36) return { name: 'WC 2 (Dekat Kelas / Lapang)', gender: 'PUTRI', locationNote: 'Area Tengah / Kelas' };
      if (up === 'WC 2' && r1 === 38) return { name: 'WC 2 (Dekat Ruang Guru)', gender: 'GURU', locationNote: 'Area Ruang Guru' };
      if (up === 'WC' && r1 === 11) return { name: 'WC Al Muchtar / Lab IPA', gender: 'PUTRI', locationNote: 'Area Lab IPA' };
      if (up === 'WC' && c1 === 12) return { name: 'WC Belakang Koperasi', gender: 'PUTRA', locationNote: 'Belakang Koperasi' };
      if (up === 'WC' && c1 === 14) return { name: 'WC Eks Kantin', gender: 'PUTRI', locationNote: 'Area Eks Kantin' };
      if (up === 'WC' && r1 === 54) return { name: 'WC Kurikulum / Pimpinan', gender: 'GURU', locationNote: 'Dekat R. Wakasek' };
      return {
        name: `${zone.name} (${idx % 2 === 0 ? 'Putra' : 'Putri'})`,
        gender: idx % 2 === 0 ? 'PUTRA' : 'PUTRI',
        locationNote: 'Area Sekolah'
      };
    }

    function mirrorToiletDataToWorkSchedule() {
      if (!appState.workSchedule || typeof appState.workSchedule !== 'object') {
        appState.workSchedule = { defaultStart: '06:30:00', defaultEnd: '15:00:00', toleranceMinutes: 15, staffShifts: {} };
      }
      appState.workSchedule.toiletUnits = appState.toiletUnits;
      appState.workSchedule.toiletSchedules = appState.toiletSchedules;
    }

    function ensureToiletDataInitialized() {
      // Ambil dari top-level (v10.2) atau mirror workSchedule (v10.1)
      if ((!Array.isArray(appState.toiletUnits) || appState.toiletUnits.length === 0) &&
          appState.workSchedule && Array.isArray(appState.workSchedule.toiletUnits) && appState.workSchedule.toiletUnits.length > 0) {
        appState.toiletUnits = JSON.parse(JSON.stringify(appState.workSchedule.toiletUnits));
      }
      if ((!appState.toiletSchedules || Object.keys(appState.toiletSchedules).length === 0) &&
          appState.workSchedule && appState.workSchedule.toiletSchedules && Object.keys(appState.workSchedule.toiletSchedules).length > 0) {
        appState.toiletSchedules = JSON.parse(JSON.stringify(appState.workSchedule.toiletSchedules));
      }

      if (!Array.isArray(appState.toiletUnits) || appState.toiletUnits.length === 0) {
        const wcZones = (appState.zones || []).filter(isToiletZone);
        appState.toiletUnits = wcZones.map((z, idx) => {
          const meta = inferDefaultToiletUnitMeta(z, idx);
          return {
            id: `tu_${z.id}`,
            zoneId: z.id,
            name: meta.name,
            gender: meta.gender,
            locationNote: meta.locationNote,
            defaultStaffId: z.staffId || '',
            active: true
          };
        });
      }

      if (!appState.toiletSchedules || typeof appState.toiletSchedules !== 'object') {
        appState.toiletSchedules = {};
      }

      (appState.toiletUnits || []).forEach(u => {
        const z = (appState.zones || []).find(item => item.id === u.zoneId);
        const fallbackStaff = u.defaultStaffId || z?.staffId || (appState.staff[0]?.id || '');
        if (!appState.toiletSchedules[u.id]) {
          appState.toiletSchedules[u.id] = {};
        }
        TOILET_DAYS.forEach(day => {
          if (!appState.toiletSchedules[u.id][day]) {
            appState.toiletSchedules[u.id][day] = { pagi: fallbackStaff, siang: fallbackStaff };
          }
        });
      });

      mirrorToiletDataToWorkSchedule();
    }

    function getToiletUnitsForZone(zoneId) {
      ensureToiletDataInitialized();
      return (appState.toiletUnits || []).filter(u => String(u.zoneId) === String(zoneId));
    }

    function inferLocationTypeForZone(zone) {
      if (!zone) return 'Sarpras Lainnya';
      const up = String(zone.name || '').toUpperCase().trim();
      if (isToiletZone(zone)) {
        const units = getToiletUnitsForZone(zone.id);
        if (units.length > 0) {
          const g = units[0].gender;
          if (g === 'PUTRA') return 'Toilet Putra';
          if (g === 'PUTRI') return 'Toilet Putri';
          return 'Toilet Guru/Umum';
        }
        return 'Toilet Putra';
      }
      if (/^(10|11|12)[\s\-]?[A-L]\b|KELAS/i.test(up)) return 'Ruang Kelas';
      return 'Sarpras Lainnya';
    }

    function onIssueZoneSelectionChange() {
      const sel = document.getElementById('issue-zone-select');
      const zoneName = sel?.options[sel.selectedIndex]?.text || '-';
      document.getElementById('issue-modal-zone-name').textContent = zoneName;
      const z = (appState.zones || []).find(item => String(item.id) === String(sel?.value));
      const locSel = document.getElementById('issue-location-type');
      if (locSel && z) {
        locSel.value = inferLocationTypeForZone(z);
      }
      const catSel = document.getElementById('issue-category-select');
      if (catSel && z) {
        if (isToiletZone(z)) catSel.value = 'Sanitasi & Air';
        else if (/^(10|11|12)[\s\-]?[A-L]\b|KELAS/i.test(String(z.name || ''))) catSel.value = 'Meubelair & Fasilitas Kelas';
      }
    }

    // -------------------------------------------------------------------------
    // INTEGRASI CEKLIS TOILET DI MODAL CLEAN-REPORT (HP PETUGAS & DESKTOP)
    // -------------------------------------------------------------------------
    function populateCleanModalToiletChecklist(zone) {
      const box = document.getElementById('clean-toilet-checklist-box');
      if (!box) return;
      if (!isToiletZone(zone)) {
        box.classList.add('hidden');
        return;
      }
      box.classList.remove('hidden');

      const nowH = parseInt(getCurrentTimeHM().split(':')[0] || '8', 10);
      const shiftSel = document.getElementById('clean-toilet-shift');
      if (shiftSel) shiftSel.value = nowH < 12 ? 'PAGI' : 'SIANG';

      const units = getToiletUnitsForZone(zone.id);
      const unitWrap = document.getElementById('clean-toilet-unit-picker-wrap');
      const unitSel = document.getElementById('clean-toilet-unit-select');
      if (unitWrap && unitSel) {
        if (units.length > 1) {
          unitWrap.classList.remove('hidden');
          unitSel.innerHTML = units.map(u => `<option value="${escapeHtml(u.id)}">[${escapeHtml(u.gender)}] ${escapeHtml(u.name)}</option>`).join('');
        } else {
          unitWrap.classList.add('hidden');
          unitSel.innerHTML = units.length === 1
            ? `<option value="${units[0].id}">[${units[0].gender}] ${escapeHtml(units[0].name)}</option>`
            : '';
        }
      }

      const grid = document.getElementById('clean-toilet-indicators-grid');
      if (grid) {
        grid.innerHTML = TOILET_INDICATORS.map(ind => `
          <div class="flex items-center justify-between gap-2 bg-white px-2.5 py-1.5 rounded-lg border border-teal-200">
            <span class="font-bold text-slate-700 text-[11px]">${escapeHtml(ind.label)}</span>
            <select id="clean-ind-${ind.key}" class="px-2 py-0.5 rounded-md border border-slate-300 bg-white font-extrabold text-[11px]">
              <option value="BERSIH" selected>✓ Bersih</option>
              <option value="CUKUP">~ Cukup</option>
              <option value="KOTOR">✗ Kotor</option>
              <option value="RUSAK">! Rusak</option>
            </select>
          </div>
        `).join('');
      }
    }

    function collectCleanModalToiletChecklist(zone) {
      if (!isToiletZone(zone)) return null;
      const units = getToiletUnitsForZone(zone.id);
      const pickedId = document.getElementById('clean-toilet-unit-select')?.value || units[0]?.id || `tu_${zone.id}`;
      const unit = (appState.toiletUnits || []).find(u => String(u.id) === String(pickedId)) || units[0];
      const shift = document.getElementById('clean-toilet-shift')?.value || 'PAGI';
      const checklist = {};
      TOILET_INDICATORS.forEach(ind => {
        checklist[ind.key] = document.getElementById(`clean-ind-${ind.key}`)?.value || 'BERSIH';
      });
      return {
        isToiletCheck: true,
        toiletUnitId: unit?.id || pickedId,
        toiletUnitName: unit?.name || zone.name,
        toiletGender: unit?.gender || 'UMUM',
        shift,
        toiletChecklist: checklist
      };
    }

    function openIssueFromCleanModal() {
      const zid = uiState.activeCleanZoneId || '';
      closeCleanReportModal();
      openIssueReportModal(zid);
    }

    // -------------------------------------------------------------------------
    // NAVIGASI SUB-TAB & RENDER UTAMA TAB TOILET & KERUSAKAN
    // -------------------------------------------------------------------------
    function openToiletModuleSubTab(subTab) {
      uiState.toiletSubTab = subTab || 'jadwal';
      switchMainTab('toilet');
    }

    function switchToiletSubTab(sub) {
      uiState.toiletSubTab = sub;
      ['jadwal', 'kontrol', 'kerusakan'].forEach(k => {
        document.getElementById(`toilet-subview-${k}`)?.classList.toggle('hidden', k !== sub);
        const btn = document.getElementById(`toilet-subbtn-${k}`);
        if (btn) {
          btn.className = k === sub
            ? 'px-4 py-2 rounded-xl font-extrabold bg-teal-600 text-white shadow-2xs transition'
            : 'px-4 py-2 rounded-xl font-bold text-slate-600 hover:bg-slate-100 transition';
        }
      });
      if (sub === 'jadwal') renderToiletScheduleSubTab();
      if (sub === 'kontrol') renderToiletControlSubTab();
      if (sub === 'kerusakan') renderDamageBookSubTab();
    }

    function renderToiletModuleView() {
      ensureToiletDataInitialized();
      const canEdit = isSarprasAdminRole();
      ['btn-toilet-quick-check', 'btn-toggle-toilet-unit-mgr', 'btn-autofill-toilet-sched', 'btn-toilet-ctrl-add'].forEach(id => {
        document.getElementById(id)?.classList.toggle('hidden', !canEdit);
      });

      // Set default bulan/tahun pada filter kontrol jika belum diset
      const todayIso = getTodayISO();
      const [yr, mo] = todayIso.split('-');
      const mSel = document.getElementById('toilet-ctrl-month-filter');
      const yIn = document.getElementById('toilet-ctrl-year-filter');
      if (mSel && !mSel.dataset.inited) {
        mSel.value = mo || '01';
        mSel.dataset.inited = '1';
      }
      if (yIn && !yIn.dataset.inited) {
        yIn.value = yr || getCurrentWibYear();
        yIn.dataset.inited = '1';
      }

      switchToiletSubTab(uiState.toiletSubTab || 'jadwal');
      renderMobileToiletBento();
    }

    // -------------------------------------------------------------------------
    // SUB-TAB 1: JADWAL PIKET TOILET & KELOLA UNIT PUTRA/PUTRI
    // -------------------------------------------------------------------------
    function toggleToiletUnitManager() {
      const panel = document.getElementById('toilet-unit-manager-panel');
      if (!panel) return;
      panel.classList.toggle('hidden');
      if (!panel.classList.contains('hidden')) {
        renderToiletUnitsConfigTable();
      }
    }

    function renderToiletUnitsConfigTable() {
      const tbody = document.getElementById('toilet-units-config-tbody');
      if (!tbody) return;
      ensureToiletDataInitialized();
      const wcZones = (appState.zones || []).filter(isToiletZone);
      tbody.innerHTML = (appState.toiletUnits || []).map(u => `
        <tr>
          <td class="py-1.5 px-2">
            <input type="text" value="${escapeHtml(u.name)}" onchange="updateToiletUnitField('${escapeJsAttr(u.id)}', 'name', this.value)" class="w-full px-2 py-1 rounded-lg border border-slate-300 font-bold" />
          </td>
          <td class="py-1.5 px-2">
            <select onchange="updateToiletUnitField('${escapeJsAttr(u.id)}', 'gender', this.value)" class="w-full px-2 py-1 rounded-lg border border-slate-300 bg-white font-bold">
              <option value="PUTRA" ${u.gender === 'PUTRA' ? 'selected' : ''}>🚹 Putra</option>
              <option value="PUTRI" ${u.gender === 'PUTRI' ? 'selected' : ''}>🚺 Putri</option>
              <option value="GURU" ${u.gender === 'GURU' ? 'selected' : ''}>👔 Guru/Pimpinan</option>
              <option value="UMUM" ${u.gender === 'UMUM' ? 'selected' : ''}>🚻 Umum</option>
            </select>
          </td>
          <td class="py-1.5 px-2">
            <input type="text" value="${escapeHtml(u.locationNote || '')}" onchange="updateToiletUnitField('${escapeJsAttr(u.id)}', 'locationNote', this.value)" class="w-full px-2 py-1 rounded-lg border border-slate-300" />
          </td>
          <td class="py-1.5 px-2">
            <select onchange="updateToiletUnitField('${escapeJsAttr(u.id)}', 'zoneId', this.value)" class="w-full px-2 py-1 rounded-lg border border-slate-300 bg-white">
              <option value="">-- Tanpa Tautan Denah --</option>
              ${wcZones.map(z => `<option value="${z.id}" ${String(u.zoneId) === String(z.id) ? 'selected' : ''}>${escapeHtml(z.name)}</option>`).join('')}
            </select>
          </td>
          <td class="py-1.5 px-2">
            <select onchange="updateToiletUnitField('${escapeJsAttr(u.id)}', 'defaultStaffId', this.value)" class="w-full px-2 py-1 rounded-lg border border-slate-300 bg-white font-bold">
              <option value="">-- Pilih Petugas --</option>
              ${getManagedStaffList().map(st => `<option value="${st.id}" ${String(u.defaultStaffId) === String(st.id) ? 'selected' : ''}>${escapeHtml(st.name)}</option>`).join('')}
            </select>
          </td>
          <td class="py-1.5 px-2 text-right">
            <button type="button" onclick="deleteToiletUnit('${escapeJsAttr(u.id)}')" class="px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold border border-rose-200" title="Hapus Unit">🗑️</button>
          </td>
        </tr>
      `).join('');
    }

    function updateToiletUnitField(unitId, field, value) {
      const u = (appState.toiletUnits || []).find(item => String(item.id) === String(unitId));
      if (!u) return;
      u[field] = String(value || '').trim();
      mirrorToiletDataToWorkSchedule();
      saveState();
      renderToiletScheduleSubTab();
      showToast('✅ Pengaturan unit toilet diperbarui.');
    }

    function addCustomToiletUnit() {
      if (!isSarprasAdminRole()) return;
      const wcZones = (appState.zones || []).filter(isToiletZone);
      const newId = 'tu_custom_' + Date.now();
      const firstStaff = appState.staff[0]?.id || '';
      const newUnit = {
        id: newId,
        zoneId: wcZones[0]?.id || '',
        name: 'Toilet Baru (Putri)',
        gender: 'PUTRI',
        locationNote: 'Gedung Sekolah',
        defaultStaffId: firstStaff,
        active: true
      };
      appState.toiletUnits.push(newUnit);
      appState.toiletSchedules[newId] = {};
      TOILET_DAYS.forEach(d => {
        appState.toiletSchedules[newId][d] = { pagi: firstStaff, siang: firstStaff };
      });
      mirrorToiletDataToWorkSchedule();
      saveState();
      renderToiletUnitsConfigTable();
      renderToiletScheduleSubTab();
      showToast('➕ Unit toilet baru ditambahkan.');
    }

    function deleteToiletUnit(unitId) {
      if (!isSarprasAdminRole()) return;
      if (!confirm('Hapus unit toilet ini dari jadwal piket? (Data log historis tetap aman)')) return;
      appState.toiletUnits = (appState.toiletUnits || []).filter(u => String(u.id) !== String(unitId));
      delete appState.toiletSchedules[unitId];
      mirrorToiletDataToWorkSchedule();
      saveState();
      renderToiletUnitsConfigTable();
      renderToiletScheduleSubTab();
      showToast('🗑️ Unit toilet dihapus dari daftar jadwal.');
    }

    function autoFillToiletSchedulesFromZones() {
      if (!isSarprasAdminRole()) return;
      if (!confirm('Sinkronkan ulang petugas piket Pagi & Siang semua hari mengikuti plotting petugas utama masing-masing unit/zona denah?')) return;
      ensureToiletDataInitialized();
      (appState.toiletUnits || []).forEach(u => {
        const z = (appState.zones || []).find(item => String(item.id) === String(u.zoneId));
        const stId = u.defaultStaffId || z?.staffId || (appState.staff[0]?.id || '');
        u.defaultStaffId = stId;
        appState.toiletSchedules[u.id] = {};
        TOILET_DAYS.forEach(d => {
          appState.toiletSchedules[u.id][d] = { pagi: stId, siang: stId };
        });
      });
      mirrorToiletDataToWorkSchedule();
      saveState();
      renderToiletScheduleSubTab();
      showToast('🔄 Jadwal piket toilet berhasil disinkronkan dari plotting denah!');
    }

    function getShortStaffName(staffId) {
      const st = getStaffById(staffId);
      if (!st) return '-';
      return st.name.replace(/^(Bapak|Ibu)\s+/i, m => m.toLowerCase().startsWith('bapak') ? 'Bp. ' : 'Ibu ');
    }

    function renderToiletScheduleSubTab() {
      ensureToiletDataInitialized();
      const tbody = document.getElementById('toilet-schedule-tbody');
      if (!tbody) return;
      const gFilter = document.getElementById('toilet-sched-gender-filter')?.value || 'ALL';
      const units = (appState.toiletUnits || []).filter(u => gFilter === 'ALL' || u.gender === gFilter);
      const canEdit = isSarprasAdminRole();

      if (units.length === 0) {
        tbody.innerHTML = `<tr><td colspan="8" class="py-6 text-center text-slate-400">Belum ada unit toilet untuk kategori ini.</td></tr>`;
        return;
      }

      tbody.innerHTML = units.map(u => {
        const gm = TOILET_GENDER_BADGE[u.gender] || TOILET_GENDER_BADGE.UMUM;
        const sched = (appState.toiletSchedules || {})[u.id] || {};
        return `
          <tr class="hover:bg-slate-50/80">
            <td class="py-2.5 px-3">
              <div class="font-extrabold text-slate-900">${escapeHtml(u.name)}</div>
              <div class="flex items-center gap-1.5 mt-0.5 flex-wrap">
                <span class="px-1.5 py-0.5 rounded-md border text-[10px] font-extrabold ${gm.cls}">${gm.icon} ${gm.label}</span>
                ${u.locationNote ? `<span class="text-[10px] text-slate-500">${escapeHtml(u.locationNote)}</span>` : ''}
              </div>
            </td>
            ${TOILET_DAYS.map(day => {
              const slot = sched[day] || {};
              const pagiName = getShortStaffName(slot.pagi);
              const siangName = getShortStaffName(slot.siang);
              const same = slot.pagi && slot.pagi === slot.siang;
              return `
                <td class="py-2 px-2 text-center align-middle">
                  ${same
                    ? `<div class="px-2 py-1 rounded-lg bg-emerald-50 border border-emerald-200 font-bold text-emerald-950 text-[11px]">${escapeHtml(pagiName)}</div><div class="text-[9px] text-slate-400 mt-0.5">Pagi & Siang</div>`
                    : `<div class="space-y-1">
                         <div class="px-1.5 py-0.5 rounded bg-sky-50 border border-sky-200 text-[10px] font-bold text-sky-900">🌅 ${escapeHtml(pagiName)}</div>
                         <div class="px-1.5 py-0.5 rounded bg-amber-50 border border-amber-200 text-[10px] font-bold text-amber-900">☀️ ${escapeHtml(siangName)}</div>
                       </div>`
                  }
                </td>
              `;
            }).join('')}
            <td class="py-2 px-2.5 text-center no-print">
              ${canEdit
                ? `<button type="button" onclick="openToiletScheduleEditModal('${escapeJsAttr(u.id)}')" class="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-900 text-white font-bold text-[10px]">✏️ Atur</button>`
                : `<span class="text-[10px] text-slate-400">Lihat</span>`}
            </td>
          </tr>
        `;
      }).join('');
    }

    function openToiletScheduleEditModal(unitId) {
      if (!isSarprasAdminRole()) return;
      ensureToiletDataInitialized();
      const u = (appState.toiletUnits || []).find(item => String(item.id) === String(unitId));
      if (!u) return;
      document.getElementById('tse-unit-id').value = u.id;
      const gm = TOILET_GENDER_BADGE[u.gender] || TOILET_GENDER_BADGE.UMUM;
      document.getElementById('tse-unit-subtitle').textContent = `${u.name} • ${gm.label}`;

      const staffOpts = `<option value="">-- Kosong --</option>` +
        (appState.staff || []).map(st => `<option value="${st.id}">${escapeHtml(st.name)}</option>`).join('');
      const quickSel = document.getElementById('tse-quick-staff');
      if (quickSel) {
        quickSel.innerHTML = staffOpts;
        quickSel.value = u.defaultStaffId || '';
      }

      const sched = (appState.toiletSchedules || {})[u.id] || {};
      document.getElementById('tse-days-rows').innerHTML = TOILET_DAYS.map(day => {
        const slot = sched[day] || {};
        return `
          <div class="grid grid-cols-12 items-center gap-2 p-2 rounded-xl bg-slate-50 border border-slate-200">
            <div class="col-span-3 font-extrabold text-slate-800">${day}</div>
            <div class="col-span-4">
              <div class="text-[9px] font-bold text-sky-700 mb-0.5">🌅 Sesi Pagi</div>
              <select id="tse-day-${day}-pagi" class="w-full px-2 py-1 rounded-lg border border-slate-300 bg-white font-bold text-[11px]">${staffOpts}</select>
            </div>
            <div class="col-span-5">
              <div class="text-[9px] font-bold text-amber-700 mb-0.5">☀️ Sesi Siang</div>
              <select id="tse-day-${day}-siang" class="w-full px-2 py-1 rounded-lg border border-slate-300 bg-white font-bold text-[11px]">${staffOpts}</select>
            </div>
          </div>
        `;
      }).join('');

      TOILET_DAYS.forEach(day => {
        const slot = sched[day] || {};
        const pSel = document.getElementById(`tse-day-${day}-pagi`);
        const sSel = document.getElementById(`tse-day-${day}-siang`);
        if (pSel) pSel.value = slot.pagi || '';
        if (sSel) sSel.value = slot.siang || '';
      });

      document.getElementById('toilet-schedule-edit-modal').classList.remove('hidden');
    }

    function closeToiletScheduleEditModal() {
      document.getElementById('toilet-schedule-edit-modal').classList.add('hidden');
    }

    function applyQuickStaffToToiletScheduleModal() {
      const stId = document.getElementById('tse-quick-staff')?.value || '';
      TOILET_DAYS.forEach(day => {
        const pSel = document.getElementById(`tse-day-${day}-pagi`);
        const sSel = document.getElementById(`tse-day-${day}-siang`);
        if (pSel) pSel.value = stId;
        if (sSel) sSel.value = stId;
      });
    }

    function saveToiletScheduleEditModal() {
      const unitId = document.getElementById('tse-unit-id')?.value;
      if (!unitId) return;
      if (!appState.toiletSchedules) appState.toiletSchedules = {};
      appState.toiletSchedules[unitId] = {};
      TOILET_DAYS.forEach(day => {
        appState.toiletSchedules[unitId][day] = {
          pagi: document.getElementById(`tse-day-${day}-pagi`)?.value || '',
          siang: document.getElementById(`tse-day-${day}-siang`)?.value || ''
        };
      });
      mirrorToiletDataToWorkSchedule();
      saveState();
      closeToiletScheduleEditModal();
      renderToiletScheduleSubTab();
      showToast('📅 Jadwal piket unit toilet berhasil disimpan!');
    }

    // -------------------------------------------------------------------------
    // SUB-TAB 2: LEMBAR KONTROL KEBERSIHAN TOILET HARIAN (TERISI)
    // -------------------------------------------------------------------------
    function getToiletLogsForUnitMonth(unit, yearStr, monthStr, shiftFilter = 'ALL') {
      const prefix = `${yearStr}-${monthStr}-`;
      return (appState.cleaningLogs || []).filter(log => {
        const d = normalizeISODate(log.date || log.dateTime || '');
        if (!d.startsWith(prefix)) return false;
        const unitMatch = (log.toiletUnitId && String(log.toiletUnitId) === String(unit.id)) ||
                          (!log.toiletUnitId && unit.zoneId && String(log.zoneId) === String(unit.zoneId));
        if (!unitMatch) return false;
        const logShift = log.shift || (parseInt(String(log.time || '08:00').split(':')[0] || '8', 10) < 12 ? 'PAGI' : 'SIANG');
        if (shiftFilter !== 'ALL' && logShift !== shiftFilter) return false;
        return true;
      });
    }

    function getDaysInMonth(yearNum, monthNum) {
      return new Date(yearNum, monthNum, 0).getDate();
    }

    function getIndonesianDayNameFromIso(isoDate) {
      const dt = parseSafeWibNoonDate(isoDate);
      if (!dt) return '';
      const names = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
      return names[dt.getDay()] || '';
    }

    function renderToiletControlSubTab() {
      ensureToiletDataInitialized();
      const unitSel = document.getElementById('toilet-ctrl-unit-filter');
      const prevUnit = unitSel?.value || '';
      if (unitSel) {
        unitSel.innerHTML = (appState.toiletUnits || []).map(u => {
          const gm = TOILET_GENDER_BADGE[u.gender] || TOILET_GENDER_BADGE.UMUM;
          return `<option value="${u.id}">${gm.icon} [${u.gender}] ${escapeHtml(u.name)}</option>`;
        }).join('');
        if (prevUnit && (appState.toiletUnits || []).some(u => String(u.id) === String(prevUnit))) {
          unitSel.value = prevUnit;
        }
      }

      const selectedUnitId = unitSel?.value || appState.toiletUnits?.[0]?.id;
      const unit = (appState.toiletUnits || []).find(u => String(u.id) === String(selectedUnitId));
      const monthStr = document.getElementById('toilet-ctrl-month-filter')?.value || getTodayISO().slice(5, 7);
      const yearStr = String(document.getElementById('toilet-ctrl-year-filter')?.value || getTodayISO().slice(0, 4)).trim();
      const shiftFilter = document.getElementById('toilet-ctrl-shift-filter')?.value || 'ALL';

      const tbody = document.getElementById('toilet-control-tbody');
      const kpiStrip = document.getElementById('toilet-ctrl-kpi-strip');
      if (!tbody || !unit) return;

      const logs = getToiletLogsForUnitMonth(unit, yearStr, monthStr, shiftFilter);
      const daysCount = getDaysInMonth(Number(yearStr) || Number(getCurrentWibYear()), Number(monthStr) || 1);
      const canEdit = isSarprasAdminRole();

      // Hitung KPI ringkas
      const filledDates = new Set(logs.map(l => normalizeISODate(l.date || l.dateTime)));
      let totalIndChecks = 0, cleanIndChecks = 0, issueIndChecks = 0;
      logs.forEach(l => {
        const chk = l.toiletChecklist || {};
        TOILET_INDICATORS.forEach(ind => {
          const val = chk[ind.key] || 'BERSIH';
          totalIndChecks++;
          if (val === 'BERSIH') cleanIndChecks++;
          if (val === 'KOTOR' || val === 'RUSAK') issueIndChecks++;
        });
      });
      const cleanPct = totalIndChecks > 0 ? Math.round((cleanIndChecks / totalIndChecks) * 100) : 0;

      if (kpiStrip) {
        kpiStrip.innerHTML = `
          <div class="p-3 rounded-xl bg-teal-50 border border-teal-200">
            <div class="text-[10px] font-bold text-teal-700">Hari Terisi Bulan Ini</div>
            <div class="text-lg font-black text-teal-950">${filledDates.size} <span class="text-xs font-semibold text-teal-700">/ ${daysCount} hari</span></div>
          </div>
          <div class="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
            <div class="text-[10px] font-bold text-emerald-700">Total Sesi Ceklis</div>
            <div class="text-lg font-black text-emerald-950">${logs.length} <span class="text-xs font-semibold text-emerald-700">catatan</span></div>
          </div>
          <div class="p-3 rounded-xl bg-sky-50 border border-sky-200">
            <div class="text-[10px] font-bold text-sky-700">Indeks Kebersihan (✓)</div>
            <div class="text-lg font-black text-sky-950">${cleanPct}%</div>
          </div>
          <div class="p-3 rounded-xl ${issueIndChecks > 0 ? 'bg-rose-50 border-rose-200' : 'bg-slate-50 border-slate-200'} border">
            <div class="text-[10px] font-bold ${issueIndChecks > 0 ? 'text-rose-700' : 'text-slate-600'}">Temuan Kotor / Rusak</div>
            <div class="text-lg font-black ${issueIndChecks > 0 ? 'text-rose-900' : 'text-slate-900'}">${issueIndChecks} <span class="text-xs font-semibold">item</span></div>
          </div>
        `;
      }

      const rowsHtml = [];
      for (let d = 1; d <= daysCount; d++) {
        const dd = String(d).padStart(2, '0');
        const iso = `${yearStr}-${monthStr}-${dd}`;
        const dayName = getIndonesianDayNameFromIso(iso);
        const isSunday = dayName === 'Minggu';
        const dayLogs = logs.filter(l => normalizeISODate(l.date || l.dateTime) === iso);

        if (dayLogs.length === 0) {
          rowsHtml.push(`
            <tr class="${isSunday ? 'bg-slate-50/90 text-slate-400' : 'hover:bg-slate-50/70'}">
              <td class="py-1.5 px-2 text-center font-bold">${dd}<div class="text-[9px] font-normal">${dayName.slice(0, 3)}</div></td>
              <td class="py-1.5 px-2 text-center text-slate-400">-</td>
              ${TOILET_INDICATORS.map(() => `<td class="py-1.5 px-1.5 text-center text-slate-300">·</td>`).join('')}
              <td class="py-1.5 px-2.5 text-[11px] text-slate-400">${isSunday ? 'Hari Libur' : 'Belum diisi'}</td>
              <td class="py-1.5 px-2.5 text-slate-300">-</td>
              <td class="py-1.5 px-2 text-center no-print">
                ${canEdit ? `<button type="button" onclick="openAdminToiletCheckModal('${escapeJsAttr(unit.id)}', '${iso}', 'PAGI')" class="px-2 py-0.5 rounded-md bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 font-bold text-[10px]">+ Isi</button>` : '-'}
              </td>
            </tr>
          `);
        } else {
          dayLogs.forEach((l, idx) => {
            const logShift = l.shift || (parseInt(String(l.time || '08:00').split(':')[0] || '8', 10) < 12 ? 'PAGI' : 'SIANG');
            const chk = l.toiletChecklist || {};
            const hasExplicitChecklist = !!l.toiletChecklist;
            rowsHtml.push(`
              <tr class="bg-emerald-50/20 hover:bg-emerald-50/50">
                <td class="py-1.5 px-2 text-center font-extrabold text-slate-900">${idx === 0 ? `${dd}<div class="text-[9px] font-normal text-slate-500">${dayName.slice(0, 3)}</div>` : ''}</td>
                <td class="py-1.5 px-2 text-center">
                  <span class="px-1.5 py-0.5 rounded text-[10px] font-extrabold ${logShift === 'PAGI' ? 'bg-sky-100 text-sky-800' : 'bg-amber-100 text-amber-800'}">${logShift}</span>
                </td>
                ${TOILET_INDICATORS.map(ind => {
                  const val = chk[ind.key] || 'BERSIH';
                  const m = TOILET_STATUS_META[val] || TOILET_STATUS_META.BERSIH;
                  return `<td class="py-1.5 px-1.5 text-center"><span title="${m.label}${hasExplicitChecklist ? '' : ' (dari laporan kebersihan umum)'}" class="inline-flex items-center justify-center w-6 h-6 rounded-md border font-black text-xs ${m.cls}">${m.symbol}</span></td>`;
                }).join('')}
                <td class="py-1.5 px-2.5">
                  <div class="font-bold text-slate-900">${escapeHtml(l.staffName || '-')}</div>
                  <div class="text-[10px] text-slate-500">${escapeHtml(l.time || '-')} WIB${l.isBadal ? ' • <span class="text-amber-700 font-bold">Badal</span>' : ''}</div>
                </td>
                <td class="py-1.5 px-2.5">
                  <div class="text-[11px] text-slate-700">${escapeHtml(l.note || (hasExplicitChecklist ? '-' : 'Laporan bersih mobile'))}</div>
                  ${(l.beforePhoto || l.afterPhoto) ? `
                    <div class="flex gap-1 mt-1">
                      ${l.beforePhoto ? `<img src="${escapeHtml(resolvePhotoUrl(l.beforePhoto))}" onerror="handlePhotoImgError(this,'${escapeJsAttr(l.beforePhoto)}')" onclick="openPhotoLightbox('${escapeJsAttr(l.beforePhoto)}','${escapeJsAttr(unit.name)} (Sebelum)','${escapeJsAttr(l.staffName)}')" loading="lazy" class="w-8 h-8 rounded object-cover border cursor-pointer" />` : ''}
                      ${l.afterPhoto ? `<img src="${escapeHtml(resolvePhotoUrl(l.afterPhoto))}" onerror="handlePhotoImgError(this,'${escapeJsAttr(l.afterPhoto)}')" onclick="openPhotoLightbox('${escapeJsAttr(l.afterPhoto)}','${escapeJsAttr(unit.name)} (Sesudah)','${escapeJsAttr(l.staffName)}')" loading="lazy" class="w-8 h-8 rounded object-cover border cursor-pointer" />` : ''}
                    </div>
                  ` : ''}
                </td>
                <td class="py-1.5 px-2 text-center no-print">
                  ${canEdit ? `<button type="button" onclick="openAdminToiletCheckModal('${escapeJsAttr(unit.id)}', '${iso}', '${logShift}', '${escapeJsAttr(l.id)}')" class="px-2 py-0.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 font-bold text-[10px]">✏️ Edit</button>` : '-'}
                </td>
              </tr>
            `);
          });
        }
      }
      tbody.innerHTML = rowsHtml.join('');
    }

    // Modal Admin Input/Edit Ceklis Toilet
    function openAdminToiletCheckModal(unitId = '', dateIso = '', shift = '', editLogId = '') {
      if (!isSarprasAdminRole()) {
        showToast('Hanya Waka Sarana / Staff Sarpras yang dapat mengisi verifikasi admin.', 'warning');
        return;
      }
      ensureToiletDataInitialized();
      const unitSel = document.getElementById('atc-unit-select');
      const staffSel = document.getElementById('atc-staff-select');
      if (unitSel) {
        unitSel.innerHTML = (appState.toiletUnits || []).map(u => `<option value="${escapeHtml(u.id)}">[${escapeHtml(u.gender)}] ${escapeHtml(u.name)}</option>`).join('');
      }
      if (staffSel) {
        staffSel.innerHTML = (appState.staff || []).map(st => `<option value="${st.id}">${escapeHtml(st.name)}</option>`).join('');
      }

      const defaultUnitId = unitId || document.getElementById('toilet-ctrl-unit-filter')?.value || appState.toiletUnits?.[0]?.id || '';
      const defaultDate = dateIso || getTodayISO();
      const nowH = parseInt(getCurrentTimeHM().split(':')[0] || '8', 10);
      const defaultShift = shift || (nowH < 12 ? 'PAGI' : 'SIANG');

      document.getElementById('atc-edit-log-id').value = editLogId || '';
      if (unitSel && defaultUnitId) unitSel.value = defaultUnitId;
      document.getElementById('atc-date-input').value = defaultDate;
      document.getElementById('atc-shift-select').value = defaultShift;

      const existing = editLogId ? (appState.cleaningLogs || []).find(l => String(l.id) === String(editLogId)) : null;

      document.getElementById('atc-indicators-grid').innerHTML = TOILET_INDICATORS.map(ind => {
        const curVal = existing?.toiletChecklist?.[ind.key] || 'BERSIH';
        return `
          <div class="flex items-center justify-between gap-2 bg-white px-2.5 py-1.5 rounded-lg border border-slate-200">
            <span class="font-bold text-slate-700 text-[11px]">${escapeHtml(ind.label)}</span>
            <select id="atc-ind-${ind.key}" class="px-2 py-0.5 rounded-md border border-slate-300 bg-white font-extrabold text-[11px]">
              <option value="BERSIH" ${curVal === 'BERSIH' ? 'selected' : ''}>✓ Bersih</option>
              <option value="CUKUP" ${curVal === 'CUKUP' ? 'selected' : ''}>~ Cukup</option>
              <option value="KOTOR" ${curVal === 'KOTOR' ? 'selected' : ''}>✗ Kotor</option>
              <option value="RUSAK" ${curVal === 'RUSAK' ? 'selected' : ''}>! Rusak</option>
            </select>
          </div>
        `;
      }).join('');

      document.getElementById('atc-note-input').value = existing?.note || '';
      if (existing?.staffId && staffSel) {
        staffSel.value = existing.staffId;
      } else {
        autoSelectStaffForAdminToiletCheck();
      }

      document.getElementById('admin-toilet-check-modal').classList.remove('hidden');
    }

    function closeAdminToiletCheckModal() {
      document.getElementById('admin-toilet-check-modal').classList.add('hidden');
    }

    function autoSelectStaffForAdminToiletCheck() {
      const unitId = document.getElementById('atc-unit-select')?.value;
      const dateIso = document.getElementById('atc-date-input')?.value || getTodayISO();
      const shift = (document.getElementById('atc-shift-select')?.value || 'PAGI').toLowerCase();
      const staffSel = document.getElementById('atc-staff-select');
      if (!unitId || !staffSel) return;
      const dayName = getIndonesianDayNameFromIso(dateIso);
      const schedStaff = appState.toiletSchedules?.[unitId]?.[dayName]?.[shift];
      const unit = (appState.toiletUnits || []).find(u => String(u.id) === String(unitId));
      const pick = schedStaff || unit?.defaultStaffId || '';
      if (pick) staffSel.value = pick;
    }

    function setAllAdminToiletIndicators(val) {
      TOILET_INDICATORS.forEach(ind => {
        const el = document.getElementById(`atc-ind-${ind.key}`);
        if (el) el.value = val;
      });
    }

    function openIssueFromAdminToiletModal() {
      const unitId = document.getElementById('atc-unit-select')?.value;
      const unit = (appState.toiletUnits || []).find(u => String(u.id) === String(unitId));
      closeAdminToiletCheckModal();
      openIssueReportModal(unit?.zoneId || '');
    }

    function submitAdminToiletCheck() {
      const editLogId = document.getElementById('atc-edit-log-id')?.value || '';
      const unitId = document.getElementById('atc-unit-select')?.value;
      const dateIso = document.getElementById('atc-date-input')?.value || getTodayISO();
      const shift = document.getElementById('atc-shift-select')?.value || 'PAGI';
      const staffId = document.getElementById('atc-staff-select')?.value || '';
      const note = (document.getElementById('atc-note-input')?.value || '').trim();
      const unit = (appState.toiletUnits || []).find(u => String(u.id) === String(unitId));
      if (!unit) return;

      const st = getStaffById(staffId);
      const z = (appState.zones || []).find(item => String(item.id) === String(unit.zoneId));
      const checklist = {};
      TOILET_INDICATORS.forEach(ind => {
        checklist[ind.key] = document.getElementById(`atc-ind-${ind.key}`)?.value || 'BERSIH';
      });
      const nowHM = getCurrentTimeHM();

      let target = editLogId ? (appState.cleaningLogs || []).find(l => String(l.id) === String(editLogId)) : null;
      if (!target) {
        // Cek apakah sudah ada entri untuk unit+tanggal+shift yang sama
        target = (appState.cleaningLogs || []).find(l =>
          normalizeISODate(l.date || l.dateTime) === dateIso &&
          String(l.toiletUnitId || '') === String(unit.id) &&
          String(l.shift || 'PAGI') === String(shift)
        );
      }

      if (target) {
        target.date = dateIso;
        target.shift = shift;
        target.staffId = st?.id || target.staffId || '';
        target.staffName = st?.name || target.staffName || getActiveUserProfileInfo().name;
        target.toiletUnitId = unit.id;
        target.toiletUnitName = unit.name;
        target.toiletGender = unit.gender;
        target.isToiletCheck = true;
        target.toiletChecklist = checklist;
        target.note = note;
        target.verifiedBy = getActiveUserProfileInfo().name;
        target._updatedAt = Date.now();
      } else {
        appState.cleaningLogs.push({
          id: 'cl_' + Date.now(),
          date: dateIso,
          time: nowHM,
          dateTime: `${dateIso} ${nowHM}`,
          zoneId: z?.id || unit.zoneId || '',
          zoneName: z?.name || unit.name,
          frequency: 'Harian',
          staffId: st?.id || '',
          staffName: st?.name || getActiveUserProfileInfo().name,
          isBadal: false,
          note,
          beforePhoto: '',
          afterPhoto: '',
          isToiletCheck: true,
          toiletUnitId: unit.id,
          toiletUnitName: unit.name,
          toiletGender: unit.gender,
          shift,
          toiletChecklist: checklist,
          verifiedBy: getActiveUserProfileInfo().name,
          _updatedAt: Date.now()
        });
      }

      if (z && dateIso === getTodayISO()) {
        z.lastCleaned = `${dateIso} ${nowHM}`;
      }

      saveState();
      closeAdminToiletCheckModal();
      renderToiletControlSubTab();
      showToast(`✅ Ceklis kebersihan ${unit.name} (${dateIso} • ${shift}) tersimpan!`);
    }

    // -------------------------------------------------------------------------
    // SUB-TAB 3: BUKU LAPORAN KERUSAKAN SARPRAS
    // -------------------------------------------------------------------------
    function resetDamageBookFilters() {
      ['damage-filter-from', 'damage-filter-to', 'damage-filter-search'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = '';
      });
      const loc = document.getElementById('damage-filter-loc');
      if (loc) loc.value = 'ALL';
      const st = document.getElementById('damage-filter-status');
      if (st) st.value = 'ALL';
      renderDamageBookSubTab();
    }

    function getFilteredDamageIssues(customOpts = null) {
      const fromD = customOpts ? (customOpts.fromDate || '') : (document.getElementById('damage-filter-from')?.value || '');
      const toD = customOpts ? (customOpts.toDate || '') : (document.getElementById('damage-filter-to')?.value || '');
      const locFilter = customOpts ? (customOpts.locationType || 'ALL') : (document.getElementById('damage-filter-loc')?.value || 'ALL');
      const statusFilter = customOpts ? (customOpts.status || 'ALL') : (document.getElementById('damage-filter-status')?.value || 'ALL');
      const kw = customOpts ? '' : (document.getElementById('damage-filter-search')?.value || '').trim().toLowerCase();

      return (appState.issues || []).filter(iss => iss && !iss._deleted).map(iss => {
        const z = (appState.zones || []).find(item => String(item.id) === String(iss.zoneId));
        const locType = iss.locationType || inferLocationTypeForZone(z || { name: iss.zoneName });
        const repDate = normalizeISODate(iss.reportedDate || iss.createdAt || '');
        const resDate = normalizeISODate(iss.resolvedDate || iss.resolvedAt || '');
        return { ...iss, _locType: locType, _repDate: repDate, _resDate: resDate };
      }).filter(iss => {
        if (fromD && iss._repDate && iss._repDate < fromD) return false;
        if (toD && iss._repDate && iss._repDate > toD) return false;
        if (locFilter !== 'ALL' && iss._locType !== locFilter) return false;
        if (statusFilter !== 'ALL' && iss.status !== statusFilter) return false;
        if (kw) {
          const hay = `${iss.zoneName} ${iss._locType} ${iss.itemName || ''} ${iss.category} ${iss.desc} ${iss.staffName} ${iss.handlerName || ''} ${iss.handlerNote || ''}`.toLowerCase();
          if (!hay.includes(kw)) return false;
        }
        return true;
      }).sort((a, b) => String(b._repDate || b.createdAt || '').localeCompare(String(a._repDate || a.createdAt || '')));
    }

    function renderDamageBookSubTab() {
      const tbody = document.getElementById('damage-book-tbody');
      const kpiStrip = document.getElementById('damage-book-kpi-strip');
      if (!tbody) return;

      const list = getFilteredDamageIssues();
      const waitCnt = list.filter(i => !i.resolved && i.status === 'Menunggu Tindak Lanjut').length;
      const procCnt = list.filter(i => !i.resolved && i.status === 'Sedang Diproses').length;
      const doneCnt = list.filter(i => i.resolved || i.status === 'Selesai Ditangani').length;
      const canEdit = isSarprasAdminRole();

      if (kpiStrip) {
        kpiStrip.innerHTML = `
          <div class="p-3 rounded-xl bg-slate-50 border border-slate-200">
            <div class="text-[10px] font-bold text-slate-500">Total Tercatat (Filter)</div>
            <div class="text-lg font-black text-slate-900">${list.length} <span class="text-xs font-semibold text-slate-500">laporan</span></div>
          </div>
          <div class="p-3 rounded-xl bg-rose-50 border border-rose-200">
            <div class="text-[10px] font-bold text-rose-700">Menunggu Tindak Lanjut</div>
            <div class="text-lg font-black text-rose-900">${waitCnt}</div>
          </div>
          <div class="p-3 rounded-xl bg-amber-50 border border-amber-200">
            <div class="text-[10px] font-bold text-amber-700">Sedang Diproses</div>
            <div class="text-lg font-black text-amber-900">${procCnt}</div>
          </div>
          <div class="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
            <div class="text-[10px] font-bold text-emerald-700">Selesai Diperbaiki</div>
            <div class="text-lg font-black text-emerald-900">${doneCnt}</div>
          </div>
        `;
      }

      if (list.length === 0) {
        tbody.innerHTML = `<tr><td colspan="9" class="py-8 text-center text-slate-400">Belum ada data pada Buku Laporan Kerusakan sesuai filter yang dipilih.</td></tr>`;
        return;
      }

      tbody.innerHTML = list.map((i, idx) => {
        const urgCls = i.urgency === 'Berat' ? 'bg-rose-600 text-white' : (i.urgency === 'Ringan' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800');
        const stCls = (i.resolved || i.status === 'Selesai Ditangani')
          ? 'bg-emerald-100 text-emerald-800'
          : (i.status === 'Sedang Diproses' ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-800');
        return `
          <tr class="hover:bg-slate-50/80">
            <td class="py-2.5 px-2.5 text-center font-bold text-slate-500">${idx + 1}</td>
            <td class="py-2.5 px-2.5 whitespace-nowrap">
              <div class="font-extrabold text-slate-900">${escapeHtml(i._repDate || '-')}</div>
              <div class="text-[10px] text-slate-400">${escapeHtml((i.createdAt || '').split(' ')[1] || '')}</div>
            </td>
            <td class="py-2.5 px-2.5">
              <div class="font-extrabold text-slate-900">${escapeHtml(i.zoneName || '-')}</div>
              <span class="inline-block mt-0.5 px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 text-[10px] font-bold text-slate-700">${escapeHtml(i._locType)}</span>
            </td>
            <td class="py-2.5 px-2.5 max-w-[260px]">
              <div class="font-bold text-rose-700 text-[11px]">${escapeHtml(i.category || '-')}${i.itemName ? ` • <span class="text-slate-900">${escapeHtml(i.itemName)}</span>` : ''}</div>
              <div class="text-slate-700 leading-snug mt-0.5">${escapeHtml(i.desc || '-')}</div>
            </td>
            <td class="py-2.5 px-2.5">
              <div class="font-bold text-slate-800">${escapeHtml(i.staffName || '-')}</div>
              <span class="inline-block mt-0.5 px-1.5 py-0.5 rounded text-[9px] font-extrabold ${urgCls}">${escapeHtml(i.urgency || 'Sedang')}</span>
            </td>
            <td class="py-2.5 px-2.5 text-center">
              <div class="flex items-center justify-center gap-1">
                ${i.photo ? `<img src="${escapeHtml(resolvePhotoUrl(i.photo))}" onerror="handlePhotoImgError(this,'${escapeJsAttr(i.photo)}')" title="Bukti Kerusakan Awal" onclick="openPhotoLightbox('${escapeJsAttr(i.photo)}','${escapeJsAttr(i.zoneName)} (Awal)','${escapeJsAttr(i.staffName)}')" loading="lazy" class="w-10 h-10 object-cover rounded-lg border cursor-pointer" />` : '<span class="text-slate-300">-</span>'}
                ${i.resolvedPhoto ? `<img src="${escapeHtml(resolvePhotoUrl(i.resolvedPhoto))}" onerror="handlePhotoImgError(this,'${escapeJsAttr(i.resolvedPhoto)}')" title="Bukti Selesai Perbaikan" onclick="openPhotoLightbox('${escapeJsAttr(i.resolvedPhoto)}','${escapeJsAttr(i.zoneName)} (Selesai)','${escapeJsAttr(i.handlerName || 'Sarpras')}')" loading="lazy" class="w-10 h-10 object-cover rounded-lg border-2 border-emerald-400 cursor-pointer" />` : ''}
              </div>
            </td>
            <td class="py-2.5 px-2.5 whitespace-nowrap">
              <span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold ${stCls}">${escapeHtml(i.status)}</span>
              <div class="text-[10px] mt-1 ${i._resDate ? 'text-emerald-700 font-bold' : 'text-slate-400'}">
                ${i._resDate ? `Tgl Perbaikan: ${escapeHtml(i._resDate)}` : 'Belum diperbaiki'}
              </div>
            </td>
            <td class="py-2.5 px-2.5 max-w-[220px]">
              <div class="text-slate-800 font-semibold">${escapeHtml(i.handlerNote || '-')}</div>
              ${i.handlerName ? `<div class="text-[10px] text-slate-500 mt-0.5">Teknisi/PJ: <strong>${escapeHtml(i.handlerName)}</strong></div>` : ''}
            </td>
            <td class="py-2.5 px-2.5 text-center no-print whitespace-nowrap">
              ${canEdit ? `
                <button type="button" onclick="openResolveIssueModal('${escapeJsAttr(i.id)}')" class="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10px]">🛠️ Tangani</button>
                <button type="button" onclick="deleteDamageIssueRecord('${escapeJsAttr(i.id)}')" class="ml-1 px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-[10px]" title="Hapus">🗑️</button>
              ` : '<span class="text-[10px] text-slate-400">-</span>'}
            </td>
          </tr>
        `;
      }).join('');
    }

    async function deleteDamageIssueRecord(issueId) {
      if (!isSarprasAdminRole()) return;
      if (!confirm('Hapus catatan laporan kerusakan ini dari buku register?')) return;
      const now = Date.now();
      const idStr = String(issueId);
      locallyDeletedLogIds.add(idStr);
      appState.issues = (appState.issues || []).map(i =>
        String(i.id) === idStr
          ? { id: i.id, _deleted: true, deletedAt: now, _updatedAt: now }
          : i
      );
      saveState();
      renderDamageBookSubTab();
      if (uiState.activeTab === 'recap') renderRecapView();
      if (cloudConfig.webAppUrl) {
        try {
          await fetch(cloudConfig.webAppUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify({
              action: 'deleteRecord',
              token: cloudConfig.apiToken || '',
              actorRole: authState.role || '',
              collection: 'issues',
              id: idStr
            })
          });
        } catch (e) {}
      }
      showToast('🗑️ Catatan kerusakan berhasil dihapus.');
    }

    // -------------------------------------------------------------------------
    // MODUL CETAK RESMI (KOP SURAT SMAN 3 KOTA SUKABUMI + TTD PIMPINAN)
    // -------------------------------------------------------------------------
    function togglePdfDocTypeOptions() {
      const t = document.getElementById('pdf-doc-type')?.value || 'BERITA_ACARA';
      document.getElementById('pdf-extra-toilet-jadwal')?.classList.toggle('hidden', t !== 'JADWAL_PIKET_TOILET');
      document.getElementById('pdf-extra-toilet-kontrol')?.classList.toggle('hidden', t !== 'KONTROL_TOILET');
      document.getElementById('pdf-extra-buku-kerusakan')?.classList.toggle('hidden', t !== 'BUKU_KERUSAKAN');
    }

    function setDynamicPrintOrientation(orientation = 'portrait') {
      const st = document.getElementById('dynamic-print-page-style');
      if (!st) return;
      st.textContent = orientation === 'landscape'
        ? '@media print { @page { size: A4 landscape; margin: 10mm; } }'
        : '@media print { @page { size: A4 portrait; margin: 12mm; } }';
    }

    function buildOfficialKopSuratHTML(overrideSettings = null) {
      const ds = overrideSettings || getDocSettings();
      const contactParts = [];
      if (ds.addressLine) contactParts.push(escapeHtml(ds.addressLine));
      if (ds.phone) contactParts.push(`Telp. ${escapeHtml(ds.phone)}`);
      if (ds.website) contactParts.push(`Web: ${escapeHtml(ds.website)}`);
      const logoHtml = (ds.showLogoInHeader && ds.schoolLogo)
        ? `<img src="${escapeHtml(ds.schoolLogo)}" alt="Logo" class="w-14 h-14 object-contain shrink-0" />`
        : '';
      return `
        <div class="border-b-4 border-double border-slate-900 pb-2.5 flex items-center justify-center gap-3 text-center">
          ${logoHtml}
          <div class="space-y-0.5">
            <div class="text-[11px] font-bold tracking-wide uppercase">${escapeHtml(ds.govLine)}</div>
            <div class="text-[11px] font-bold tracking-wide uppercase">${escapeHtml(ds.deptLine)}</div>
            <div class="text-base font-black tracking-tight uppercase">${escapeHtml(ds.schoolName)}</div>
            <div class="text-[10px] text-slate-700">${contactParts.join(' • ')}</div>
          </div>
        </div>
      `;
    }

    function buildOfficialSignatureBlockHTML(todayIso, overrideSettings = null) {
      const ds = overrideSettings || getDocSettings();
      const dateStr = formatIndonesianDateWithDay(todayIso).split(', ')[1] || todayIso;
      const renderSigImg = (src) => (ds.showSignatureImages && src)
        ? `<img src="${escapeHtml(src)}" alt="TTD" class="mx-auto h-12 max-w-[140px] object-contain" />`
        : '';
      return `
        <div class="grid grid-cols-3 gap-4 pt-5 text-center text-[11px] print-avoid-break">
          <div>
            <div>Mengetahui,</div>
            <div class="font-bold">${escapeHtml(ds.kepsekTitle)}</div>
            <div class="h-14 flex items-center justify-center my-1">${renderSigImg(ds.kepsekSignature)}</div>
            <div class="font-extrabold underline">${escapeHtml(ds.kepsekName)}</div>
            <div>NIP. ${escapeHtml(ds.kepsekNip)}</div>
          </div>
          <div>
            <div>Koordinator Lapangan,</div>
            <div class="font-bold">${escapeHtml(ds.pjTitle)}</div>
            <div class="h-14 flex items-center justify-center my-1">${renderSigImg(ds.pjSignature)}</div>
            <div class="font-extrabold underline">${escapeHtml(ds.pjName)}</div>
            <div>NIP. ${escapeHtml(ds.pjNip)}</div>
          </div>
          <div>
            <div>${escapeHtml(ds.cityLabel)}, ${escapeHtml(dateStr)}</div>
            <div class="font-bold">${escapeHtml(ds.wakaTitle)}</div>
            <div class="h-14 flex items-center justify-center my-1">${renderSigImg(ds.wakaSignature)}</div>
            <div class="font-extrabold underline">${escapeHtml(ds.wakaName)}</div>
            <div>NIP. ${escapeHtml(ds.wakaNip)}</div>
          </div>
        </div>
      `;
    }

    function openDocSettingsModal() {
      if (authState.role !== 'WAKA_SARANA') {
        showToast('Hanya Waka Sarana yang dapat mengubah kop surat, logo & tanda tangan resmi.', 'warning');
        return;
      }
      docSettingsDraft = JSON.parse(JSON.stringify(getDocSettings()));
      document.getElementById('ds-gov-line').value = docSettingsDraft.govLine || '';
      document.getElementById('ds-dept-line').value = docSettingsDraft.deptLine || '';
      document.getElementById('ds-school-name').value = docSettingsDraft.schoolName || '';
      document.getElementById('ds-city-label').value = docSettingsDraft.cityLabel || '';
      document.getElementById('ds-address-line').value = docSettingsDraft.addressLine || '';
      document.getElementById('ds-phone').value = docSettingsDraft.phone || '';
      document.getElementById('ds-website').value = docSettingsDraft.website || '';
      document.getElementById('ds-kepsek-title').value = docSettingsDraft.kepsekTitle || '';
      document.getElementById('ds-kepsek-name').value = docSettingsDraft.kepsekName || '';
      document.getElementById('ds-kepsek-nip').value = docSettingsDraft.kepsekNip || '';
      document.getElementById('ds-pj-title').value = docSettingsDraft.pjTitle || '';
      document.getElementById('ds-pj-name').value = docSettingsDraft.pjName || '';
      document.getElementById('ds-pj-nip').value = docSettingsDraft.pjNip || '';
      document.getElementById('ds-waka-title').value = docSettingsDraft.wakaTitle || '';
      document.getElementById('ds-waka-name').value = docSettingsDraft.wakaName || '';
      document.getElementById('ds-waka-nip').value = docSettingsDraft.wakaNip || '';
      document.getElementById('ds-footer-note').value = docSettingsDraft.footerNote || '';
      document.getElementById('ds-show-logo').checked = docSettingsDraft.showLogoInHeader !== false;
      document.getElementById('ds-show-sigs').checked = docSettingsDraft.showSignatureImages !== false;
      renderDocSettingsImagePreviews();
      refreshDocSettingsPreview();
      document.getElementById('doc-settings-modal')?.classList.remove('hidden');
    }

    function closeDocSettingsModal() {
      docSettingsDraft = null;
      document.getElementById('doc-settings-modal')?.classList.add('hidden');
    }

    function renderDocSettingsImagePreviews() {
      if (!docSettingsDraft) return;
      const logoBox = document.getElementById('ds-logo-preview');
      if (logoBox) {
        logoBox.innerHTML = docSettingsDraft.schoolLogo
          ? `<img src="${escapeHtml(docSettingsDraft.schoolLogo)}" alt="Logo" class="w-full h-full object-contain" />`
          : 'Logo';
      }
      const sigMap = [
        ['kepsekSignature', 'ds-kepsek-sig-preview'],
        ['pjSignature', 'ds-pj-sig-preview'],
        ['wakaSignature', 'ds-waka-sig-preview']
      ];
      sigMap.forEach(([field, elId]) => {
        const box = document.getElementById(elId);
        if (!box) return;
        box.innerHTML = docSettingsDraft[field]
          ? `<img src="${escapeHtml(docSettingsDraft[field])}" alt="TTD" class="max-h-12 max-w-full object-contain" />`
          : 'Belum ada TTD';
      });
    }

    function refreshDocSettingsPreview() {
      if (!docSettingsDraft) return;
      const previewEl = document.getElementById('ds-live-kop-preview');
      if (!previewEl) return;
      const tmp = {
        ...docSettingsDraft,
        govLine: document.getElementById('ds-gov-line')?.value ?? docSettingsDraft.govLine,
        deptLine: document.getElementById('ds-dept-line')?.value ?? docSettingsDraft.deptLine,
        schoolName: document.getElementById('ds-school-name')?.value ?? docSettingsDraft.schoolName,
        addressLine: document.getElementById('ds-address-line')?.value ?? docSettingsDraft.addressLine,
        phone: document.getElementById('ds-phone')?.value ?? docSettingsDraft.phone,
        website: document.getElementById('ds-website')?.value ?? docSettingsDraft.website,
        showLogoInHeader: Boolean(document.getElementById('ds-show-logo')?.checked)
      };
      previewEl.innerHTML = buildOfficialKopSuratHTML(tmp);
    }

    function compressDocImageFile(file, maxDim = 360) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
        reader.onload = () => {
          const img = new Image();
          img.onerror = () => reject(new Error('Format gambar tidak didukung.'));
          img.onload = () => {
            const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
            const canvas = document.createElement('canvas');
            canvas.width = Math.max(1, Math.round(img.width * scale));
            canvas.height = Math.max(1, Math.round(img.height * scale));
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            // Gunakan PNG untuk menjaga transparansi logo & tanda tangan
            let out = canvas.toDataURL('image/png');
            if (out.length > 48000) {
              const webp = canvas.toDataURL('image/webp', 0.72);
              if (webp.startsWith('data:image/webp')) out = webp;
            }
            resolve(out);
          };
          img.src = reader.result;
        };
        reader.readAsDataURL(file);
      });
    }

    async function handleDocImageUpload(event, field) {
      const file = event.target.files?.[0];
      if (!file || !docSettingsDraft) return;
      try {
        const maxDim = field === 'schoolLogo' ? 320 : 360;
        const dataUrl = await compressDocImageFile(file, maxDim);
        docSettingsDraft[field] = dataUrl;
        renderDocSettingsImagePreviews();
        refreshDocSettingsPreview();
        const kb = Math.max(1, Math.round((dataUrl.length * 3) / 4 / 1024));
        showToast(`✅ Gambar siap disimpan (~${kb} KB). Klik Simpan Pengaturan Dokumen.`);
      } catch (err) {
        showToast('❌ ' + err.message, 'error');
      } finally {
        event.target.value = '';
      }
    }

    function clearDocImage(field) {
      if (!docSettingsDraft) return;
      docSettingsDraft[field] = '';
      renderDocSettingsImagePreviews();
      refreshDocSettingsPreview();
      showToast('Gambar dihapus dari pratinjau. Klik Simpan Pengaturan Dokumen.');
    }

    function saveDocSettings() {
      if (authState.role !== 'WAKA_SARANA' || !docSettingsDraft) return;
      const next = {
        ...docSettingsDraft,
        govLine: document.getElementById('ds-gov-line').value.trim() || DEFAULT_DOC_SETTINGS.govLine,
        deptLine: document.getElementById('ds-dept-line').value.trim() || DEFAULT_DOC_SETTINGS.deptLine,
        schoolName: document.getElementById('ds-school-name').value.trim() || DEFAULT_DOC_SETTINGS.schoolName,
        cityLabel: document.getElementById('ds-city-label').value.trim() || DEFAULT_DOC_SETTINGS.cityLabel,
        addressLine: document.getElementById('ds-address-line').value.trim(),
        phone: document.getElementById('ds-phone').value.trim(),
        website: document.getElementById('ds-website').value.trim(),
        kepsekTitle: document.getElementById('ds-kepsek-title').value.trim() || DEFAULT_DOC_SETTINGS.kepsekTitle,
        kepsekName: document.getElementById('ds-kepsek-name').value.trim() || DEFAULT_DOC_SETTINGS.kepsekName,
        kepsekNip: document.getElementById('ds-kepsek-nip').value.trim(),
        pjTitle: document.getElementById('ds-pj-title').value.trim() || DEFAULT_DOC_SETTINGS.pjTitle,
        pjName: document.getElementById('ds-pj-name').value.trim() || DEFAULT_DOC_SETTINGS.pjName,
        pjNip: document.getElementById('ds-pj-nip').value.trim(),
        wakaTitle: document.getElementById('ds-waka-title').value.trim() || DEFAULT_DOC_SETTINGS.wakaTitle,
        wakaName: document.getElementById('ds-waka-name').value.trim() || DEFAULT_DOC_SETTINGS.wakaName,
        wakaNip: document.getElementById('ds-waka-nip').value.trim(),
        footerNote: document.getElementById('ds-footer-note').value.trim() || DEFAULT_DOC_SETTINGS.footerNote,
        showLogoInHeader: Boolean(document.getElementById('ds-show-logo').checked),
        showSignatureImages: Boolean(document.getElementById('ds-show-sigs').checked)
      };
      appState.docSettings = next;
      if (appState.wakaProfile) appState.wakaProfile.name = next.wakaName;
      saveState();
      pushStateToGoogleSheets(true);
      closeDocSettingsModal();
      showToast('📄 Pengaturan Kop Surat, Logo & TTD resmi berhasil disimpan!');
    }

    function triggerOfficialPrintContainer(htmlContent, orientation = 'landscape') {
      setDynamicPrintOrientation(orientation);
      document.getElementById('print-map-container')?.classList.add('hidden');
      document.getElementById('print-petugas-container')?.classList.add('hidden');
      const box = document.getElementById('print-report-container');
      if (!box) return;
      box.innerHTML = htmlContent;
      box.classList.remove('hidden');
      setTimeout(() => {
        window.print();
        box.classList.add('hidden');
        setDynamicPrintOrientation('portrait');
      }, 260);
    }

    // 1. CETAK JADWAL PIKET KEBERSIHAN TOILET
    function printToiletScheduleDoc(genderOverride = null, docNumber = '') {
      ensureToiletDataInitialized();
      const todayIso = getTodayISO();
      const yr = todayIso.slice(0, 4);
      const gFilter = genderOverride || document.getElementById('toilet-sched-gender-filter')?.value || 'ALL';
      const units = (appState.toiletUnits || []).filter(u => gFilter === 'ALL' || u.gender === gFilter);
      const catTitle = gFilter === 'ALL' ? 'TOILET PUTRA, PUTRI, GURU & UMUM' : (TOILET_GENDER_BADGE[gFilter]?.label || gFilter).toUpperCase();

      const html = `
        ${buildOfficialKopSuratHTML()}
        <div class="text-center pt-1 space-y-0.5">
          <div class="text-sm font-black underline uppercase tracking-wide">JADWAL PIKET PEMBERSIHAN RUTIN ${escapeHtml(catTitle)}</div>
          <div class="text-[11px] font-bold">Tahun Pelajaran / Anggaran ${escapeHtml(yr)}${docNumber ? ` • Nomor: ${escapeHtml(docNumber)}` : ''}</div>
        </div>

        <table class="w-full border-collapse border border-slate-700 text-[10px]">
          <thead>
            <tr class="bg-slate-100">
              <th class="border border-slate-700 p-1.5 text-center w-7">No</th>
              <th class="border border-slate-700 p-1.5 text-left">Unit Toilet & Lokasi</th>
              <th class="border border-slate-700 p-1.5 text-center w-20">Kategori</th>
              ${TOILET_DAYS.map(d => `<th class="border border-slate-700 p-1.5 text-center">${d}<div class="text-[8px] font-normal">(Pagi / Siang)</div></th>`).join('')}
            </tr>
          </thead>
          <tbody>
            ${units.length === 0
              ? `<tr><td colspan="9" class="border border-slate-700 p-3 text-center">Belum ada unit toilet terdaftar.</td></tr>`
              : units.map((u, idx) => {
                  const sched = (appState.toiletSchedules || {})[u.id] || {};
                  const gm = TOILET_GENDER_BADGE[u.gender] || TOILET_GENDER_BADGE.UMUM;
                  return `
                    <tr>
                      <td class="border border-slate-700 p-1.5 text-center font-bold">${idx + 1}</td>
                      <td class="border border-slate-700 p-1.5">
                        <div class="font-bold">${escapeHtml(u.name)}</div>
                        ${u.locationNote ? `<div class="text-[9px] text-slate-600">${escapeHtml(u.locationNote)}</div>` : ''}
                      </td>
                      <td class="border border-slate-700 p-1.5 text-center font-bold">${escapeHtml(u.gender)}</td>
                      ${TOILET_DAYS.map(d => {
                        const slot = sched[d] || {};
                        const p = getShortStaffName(slot.pagi);
                        const s = getShortStaffName(slot.siang);
                        return `<td class="border border-slate-700 p-1 text-center">${slot.pagi && slot.pagi === slot.siang ? `<strong>${escapeHtml(p)}</strong>` : `<div>P: ${escapeHtml(p)}</div><div>S: ${escapeHtml(s)}</div>`}</td>`;
                      }).join('')}
                    </tr>
                  `;
                }).join('')}
          </tbody>
        </table>

        <div class="text-[10px] border border-slate-400 p-2 bg-slate-50 leading-relaxed">
          <strong>Ketentuan Pelaksanaan:</strong> Pembersihan rutin dilaksanakan minimal 2 (dua) kali sehari, yaitu <strong>Sesi Pagi</strong> (sebelum jam masuk KBM) dan <strong>Sesi Siang</strong> (setelah jam istirahat). Setiap selesai pembersihan, petugas wajib mengisi ceklis kontrol kebersihan pada aplikasi atau lembar kontrol dinding serta melaporkan segera apabila terdapat fasilitas toilet yang rusak.
        </div>
        ${buildOfficialSignatureBlockHTML(todayIso)}
      `;
      triggerOfficialPrintContainer(html, 'landscape');
    }

    // 2. CETAK LEMBAR KONTROL KEBERSIHAN TOILET (TERISI / BLANKO KOSONG)
    function printToiletControlSheet(isBlank = false, opts = null) {
      ensureToiletDataInitialized();
      const todayIso = getTodayISO();
      const unitId = opts?.unitId || document.getElementById('toilet-ctrl-unit-filter')?.value || appState.toiletUnits?.[0]?.id;
      const monthStr = opts?.month || document.getElementById('toilet-ctrl-month-filter')?.value || todayIso.slice(5, 7);
      const yearStr = String(opts?.year || document.getElementById('toilet-ctrl-year-filter')?.value || todayIso.slice(0, 4)).trim();
      const shiftFilter = opts ? 'ALL' : (document.getElementById('toilet-ctrl-shift-filter')?.value || 'ALL');

      const unit = (appState.toiletUnits || []).find(u => String(u.id) === String(unitId)) || appState.toiletUnits?.[0];
      if (!unit) {
        showToast('Belum ada unit toilet untuk dicetak.', 'warning');
        return;
      }

      const monthName = INDONESIAN_MONTHS[monthStr] || monthStr;
      const daysCount = getDaysInMonth(Number(yearStr) || Number(getCurrentWibYear()), Number(monthStr) || 1);
      const logs = isBlank ? [] : getToiletLogsForUnitMonth(unit, yearStr, monthStr, shiftFilter);
      const gm = TOILET_GENDER_BADGE[unit.gender] || TOILET_GENDER_BADGE.UMUM;
      const pjPetugas = getStaffById(unit.defaultStaffId)?.name || '-';

      const rows = [];
      for (let d = 1; d <= daysCount; d++) {
        const dd = String(d).padStart(2, '0');
        const iso = `${yearStr}-${monthStr}-${dd}`;
        const dayShort = getIndonesianDayNameFromIso(iso).slice(0, 3);
        const dayLogs = isBlank ? [] : logs.filter(l => normalizeISODate(l.date || l.dateTime) === iso);

        if (dayLogs.length === 0) {
          rows.push(`
            <tr>
              <td class="border border-slate-700 px-1 py-0.5 text-center font-bold">${dd}</td>
              <td class="border border-slate-700 px-1 py-0.5 text-center">${dayShort}</td>
              <td class="border border-slate-700 px-1 py-0.5 text-center">${isBlank ? '' : '-'}</td>
              ${TOILET_INDICATORS.map(() => `<td class="border border-slate-700 px-1 py-0.5 text-center"></td>`).join('')}
              <td class="border border-slate-700 px-1.5 py-0.5"></td>
              <td class="border border-slate-700 px-1.5 py-0.5"></td>
              <td class="border border-slate-700 px-1 py-0.5 text-center"></td>
            </tr>
          `);
        } else {
          dayLogs.forEach((l, idx) => {
            const logShift = l.shift || (parseInt(String(l.time || '08:00').split(':')[0] || '8', 10) < 12 ? 'PAGI' : 'SIANG');
            const chk = l.toiletChecklist || {};
            rows.push(`
              <tr>
                <td class="border border-slate-700 px-1 py-0.5 text-center font-bold">${idx === 0 ? dd : ''}</td>
                <td class="border border-slate-700 px-1 py-0.5 text-center">${idx === 0 ? dayShort : ''}</td>
                <td class="border border-slate-700 px-1 py-0.5 text-center font-bold">${escapeHtml(logShift)}</td>
                ${TOILET_INDICATORS.map(ind => {
                  const val = chk[ind.key] || 'BERSIH';
                  const sym = (TOILET_STATUS_META[val] || TOILET_STATUS_META.BERSIH).symbol;
                  return `<td class="border border-slate-700 px-1 py-0.5 text-center font-black">${sym}</td>`;
                }).join('')}
                <td class="border border-slate-700 px-1.5 py-0.5 font-semibold">${escapeHtml(getShortStaffName(l.staffId) !== '-' ? getShortStaffName(l.staffId) : (l.staffName || '-'))} (${escapeHtml(l.time || '-')})</td>
                <td class="border border-slate-700 px-1.5 py-0.5">${escapeHtml(l.note || '-')}</td>
                <td class="border border-slate-700 px-1 py-0.5 text-center text-[9px] font-bold">✓ Digital</td>
              </tr>
            `);
          });
        }
      }

      const html = `
        ${buildOfficialKopSuratHTML()}
        <div class="text-center pt-1 space-y-0.5">
          <div class="text-sm font-black underline uppercase tracking-wide">LEMBAR KONTROL KEBERSIHAN HARIAN ${escapeHtml(gm.label.toUpperCase())}${isBlank ? ' (BLANKO)' : ''}</div>
          <div class="text-[11px] font-bold">Bulan: ${escapeHtml(monthName)} ${escapeHtml(yearStr)}</div>
        </div>

        <div class="grid grid-cols-3 gap-2 text-[10px] border border-slate-500 p-2 bg-slate-50">
          <div><strong>Unit Toilet:</strong> ${escapeHtml(unit.name)}</div>
          <div><strong>Kategori / Lokasi:</strong> ${escapeHtml(gm.label)}${unit.locationNote ? ` (${escapeHtml(unit.locationNote)})` : ''}</div>
          <div><strong>Petugas Penanggung Jawab:</strong> ${escapeHtml(pjPetugas)}</div>
        </div>

        <table class="w-full border-collapse border border-slate-700 text-[9.5px]">
          <thead>
            <tr class="bg-slate-100">
              <th class="border border-slate-700 p-1 text-center w-7">Tgl</th>
              <th class="border border-slate-700 p-1 text-center w-9">Hari</th>
              <th class="border border-slate-700 p-1 text-center w-12">Sesi</th>
              ${TOILET_INDICATORS.map(ind => `<th class="border border-slate-700 p-1 text-center">${escapeHtml(ind.short)}</th>`).join('')}
              <th class="border border-slate-700 p-1 text-left">Petugas Pelaksana & Jam</th>
              <th class="border border-slate-700 p-1 text-left">Catatan / Temuan</th>
              <th class="border border-slate-700 p-1 text-center w-14">Paraf</th>
            </tr>
          </thead>
          <tbody>${rows.join('')}</tbody>
        </table>

        <div class="text-[9.5px] flex flex-wrap justify-between gap-2 pt-0.5">
          <div><strong>Keterangan Simbol:</strong> <strong>✓</strong> = Bersih / Baik &nbsp;|&nbsp; <strong>~</strong> = Cukup &nbsp;|&nbsp; <strong>✗</strong> = Kotor / Perlu Tindakan &nbsp;|&nbsp; <strong>!</strong> = Rusak (Laporkan ke Buku Kerusakan)</div>
          <div>${isBlank ? 'Mode: Blanko Manual' : `Total Catatan Terisi: ${logs.length} sesi`}</div>
        </div>
        ${buildOfficialSignatureBlockHTML(todayIso)}
      `;
      triggerOfficialPrintContainer(html, 'landscape');
    }

    // 3. CETAK BUKU LAPORAN KERUSAKAN SARPRAS
    function printDamageLogBook(opts = null) {
      const todayIso = getTodayISO();
      const list = getFilteredDamageIssues(opts);
      const fromD = opts ? (opts.fromDate || '') : (document.getElementById('damage-filter-from')?.value || '');
      const toD = opts ? (opts.toDate || '') : (document.getElementById('damage-filter-to')?.value || '');
      const locFilter = opts ? (opts.locationType || 'ALL') : (document.getElementById('damage-filter-loc')?.value || 'ALL');
      const statusFilter = opts ? (opts.status || 'ALL') : (document.getElementById('damage-filter-status')?.value || 'ALL');
      const includePhotos = opts ? !!opts.includePhotos : !!document.getElementById('damage-print-include-photos')?.checked;
      const docNo = opts?.docNumber || '';

      const periodText = (fromD || toD)
        ? `Periode: ${fromD || 'Awal'} s.d. ${toD || 'Sekarang'}`
        : `Per Tanggal: ${formatIndonesianDateWithDay(todayIso)}`;
      const doneCnt = list.filter(i => i.resolved || i.status === 'Selesai Ditangani').length;
      const procCnt = list.filter(i => !i.resolved && i.status === 'Sedang Diproses').length;
      const waitCnt = list.length - doneCnt - procCnt;

      const photoList = includePhotos ? list.filter(i => i.photo || i.resolvedPhoto) : [];
      const photoAppendixHTML = photoList.length > 0 ? `
        <div class="print-page-break space-y-3 pt-2">
          ${buildOfficialKopSuratHTML()}
          <div class="text-center">
            <div class="text-sm font-black underline uppercase">LAMPIRAN DOKUMENTASI FOTO KERUSAKAN & PERBAIKAN SARPRAS</div>
            <div class="text-[10px] font-bold">${escapeHtml(periodText)}</div>
          </div>
          <div class="grid grid-cols-2 gap-3">
            ${photoList.map((i, idx) => `
              <div class="border border-slate-500 p-2 space-y-1.5 print-avoid-break">
                <div class="font-extrabold text-[10px]">${idx + 1}. ${escapeHtml(i.zoneName)} (${escapeHtml(i._locType)}) — ${escapeHtml(i._repDate || '-')}</div>
                <div class="text-[9.5px]">${escapeHtml(i.itemName ? i.itemName + ': ' : '')}${escapeHtml(i.desc)} • <strong>${escapeHtml(i.status)}</strong></div>
                <div class="grid grid-cols-2 gap-2">
                  <div>
                    <div class="text-[9px] font-bold text-rose-700 mb-0.5">Kondisi Awal (Rusak):</div>
                    ${i.photo ? `<img src="${escapeHtml(i.photo)}" class="w-full h-32 object-cover border border-slate-300" />` : '<div class="h-32 border border-dashed border-slate-300 flex items-center justify-center text-[9px] text-slate-400">Tidak ada foto</div>'}
                  </div>
                  <div>
                    <div class="text-[9px] font-bold text-emerald-700 mb-0.5">Sesudah Perbaikan${i._resDate ? ` (${escapeHtml(i._resDate)})` : ''}:</div>
                    ${i.resolvedPhoto ? `<img src="${escapeHtml(i.resolvedPhoto)}" class="w-full h-32 object-cover border border-slate-300" />` : '<div class="h-32 border border-dashed border-slate-300 flex items-center justify-center text-[9px] text-slate-400">Belum ada foto</div>'}
                  </div>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      ` : '';

      const html = `
        ${buildOfficialKopSuratHTML()}
        <div class="text-center pt-1 space-y-0.5">
          <div class="text-sm font-black underline uppercase tracking-wide">BUKU LAPORAN KERUSAKAN & PENANGANAN SARANA PRASARANA</div>
          <div class="text-[11px] font-bold">${escapeHtml(periodText)} • Lokasi: ${escapeHtml(locFilter === 'ALL' ? 'Semua Area' : locFilter)} • Status: ${escapeHtml(statusFilter === 'ALL' ? 'Semua' : statusFilter)}${docNo ? ` • No: ${escapeHtml(docNo)}` : ''}</div>
        </div>

        <div class="grid grid-cols-4 gap-2 text-center border border-slate-500 p-1.5 bg-slate-50 text-[10px]">
          <div>Total Laporan: <strong>${list.length}</strong></div>
          <div>Menunggu: <strong>${waitCnt}</strong></div>
          <div>Diproses: <strong>${procCnt}</strong></div>
          <div>Selesai Diperbaiki: <strong>${doneCnt}</strong></div>
        </div>

        <table class="w-full border-collapse border border-slate-700 text-[9.5px]">
          <thead>
            <tr class="bg-slate-100">
              <th class="border border-slate-700 p-1.5 text-center w-7">No</th>
              <th class="border border-slate-700 p-1.5 text-center w-20">Tgl Lapor</th>
              <th class="border border-slate-700 p-1.5 text-left">Lokasi & Kategori</th>
              <th class="border border-slate-700 p-1.5 text-left">Item & Uraian Kerusakan</th>
              <th class="border border-slate-700 p-1.5 text-left w-24">Pelapor & Urgensi</th>
              <th class="border border-slate-700 p-1.5 text-center w-20">Status</th>
              <th class="border border-slate-700 p-1.5 text-center w-20">Tgl Perbaikan</th>
              <th class="border border-slate-700 p-1.5 text-left">Tindakan & Teknisi</th>
            </tr>
          </thead>
          <tbody>
            ${list.length === 0
              ? `<tr><td colspan="8" class="border border-slate-700 p-4 text-center text-slate-500">Tidak terdapat catatan laporan kerusakan pada filter ini.</td></tr>`
              : list.map((i, idx) => `
                  <tr>
                    <td class="border border-slate-700 p-1.5 text-center font-bold">${idx + 1}</td>
                    <td class="border border-slate-700 p-1.5 text-center whitespace-nowrap">${escapeHtml(i._repDate || '-')}</td>
                    <td class="border border-slate-700 p-1.5">
                      <div class="font-bold">${escapeHtml(i.zoneName || '-')}</div>
                      <div class="text-[8.5px] text-slate-600">${escapeHtml(i._locType)}</div>
                    </td>
                    <td class="border border-slate-700 p-1.5">
                      <div class="font-bold">${escapeHtml(i.category || '-')}${i.itemName ? ` — ${escapeHtml(i.itemName)}` : ''}</div>
                      <div>${escapeHtml(i.desc || '-')}</div>
                    </td>
                    <td class="border border-slate-700 p-1.5">
                      <div class="font-semibold">${escapeHtml(i.staffName || '-')}</div>
                      <div class="text-[8.5px]">Urgensi: <strong>${escapeHtml(i.urgency || 'Sedang')}</strong></div>
                    </td>
                    <td class="border border-slate-700 p-1.5 text-center font-bold">${escapeHtml(i.status)}</td>
                    <td class="border border-slate-700 p-1.5 text-center whitespace-nowrap font-bold">${escapeHtml(i._resDate || '-')}</td>
                    <td class="border border-slate-700 p-1.5">
                      <div>${escapeHtml(i.handlerNote || '-')}</div>
                      ${i.handlerName ? `<div class="text-[8.5px] text-slate-600">PJ/Teknisi: ${escapeHtml(i.handlerName)}</div>` : ''}
                    </td>
                  </tr>
                `).join('')}
          </tbody>
        </table>

        ${buildOfficialSignatureBlockHTML(todayIso)}
        ${photoAppendixHTML}
      `;
      triggerOfficialPrintContainer(html, 'landscape');
    }


