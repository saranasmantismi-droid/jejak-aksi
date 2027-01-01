// =============================================================================
// js/06-petugas-mobile.js — Aplikasi HP Petugas (GPS, Presensi WIB, Izin, Pulang Cepat, Kelola Akun)
// =============================================================================
    // =========================================================================
    // APLIKASI HP PETUGAS: GPS, LONCENG PRESENSI WIB, BADAL, REKAP & ALAT
    // =========================================================================
    function calculateDistanceMeters(lat1, lon1, lat2, lon2) {
      const R = 6371000;
      const toRad = deg => deg * Math.PI / 180;
      const dLat = toRad(lat2 - lat1);
      const dLon = toRad(lon2 - lon1);
      const a = Math.sin(dLat / 2) ** 2 +
        Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
      return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
    }

    function refreshPetugasGpsLocation(manualNotify = false) {
      if (!navigator.geolocation) {
        gpsState.status = 'UNSUPPORTED';
        gpsState.errorMessage = 'Browser tidak mendukung GPS.';
        updateMobileGpsUI();
        return;
      }
      gpsState.status = 'CHECKING';
      updateMobileGpsUI();

      navigator.geolocation.getCurrentPosition(
        pos => {
          gpsState.lat = pos.coords.latitude;
          gpsState.lng = pos.coords.longitude;
          gpsState.distanceMeters = calculateDistanceMeters(
            gpsState.lat, gpsState.lng,
            SCHOOL_COORDS.lat, SCHOOL_COORDS.lng
          );
          gpsState.withinRadius = gpsState.distanceMeters <= SCHOOL_COORDS.maxRadiusMeters;
          gpsState.status = 'READY';
          gpsState.errorMessage = '';
          updateMobileGpsUI();
          if (manualNotify) {
            showToast(`📍 Jarak ke SMAN 3 Sukabumi: ${gpsState.distanceMeters} meter.`);
          }
        },
        err => {
          gpsState.status = 'ERROR';
          gpsState.errorMessage = err.message || 'Izin lokasi GPS ditolak.';
          updateMobileGpsUI();
          if (manualNotify) showToast('⚠️ Gagal membaca GPS: ' + gpsState.errorMessage, 'warning');
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 15000 }
      );
    }

    function isStaffAllowedOutOfAreaToday(staffId, dateIso = getTodayISO()) {
      const att = (appState.attendanceLogs || []).find(a =>
        String(a.staffId) === String(staffId) &&
        normalizeISODate(a.date) === normalizeISODate(dateIso)
      );
      if (!att) return false;
      if (att.isOutOfAreaAllowed) return true;
      if (att.status === 'Izin' && att.approvalStatus === 'APPROVED') return true;
      return false;
    }

    function updateMobileGpsUI() {
      const st = getStaffById(authState.staffId);
      const distEl = document.getElementById('mob-gps-distance');
      const dotEl = document.getElementById('mob-gps-dot');
      const schemeEl = document.getElementById('mob-scheme-label');
      if (!distEl || !dotEl) return;

      const outAllowed = st ? isStaffAllowedOutOfAreaToday(st.id) : false;
      if (schemeEl) {
        schemeEl.textContent = outAllowed ? 'BEBAS LOKASI (IZIN / DINAS LUAR)' : 'PRESENSI DI KANTOR';
        schemeEl.className = outAllowed ? 'text-emerald-700 font-extrabold' : 'text-slate-900 font-extrabold';
      }

      if (gpsState.status === 'READY' && gpsState.distanceMeters !== null) {
        distEl.textContent = `${gpsState.distanceMeters} m`;
        const ok = gpsState.withinRadius || outAllowed;
        dotEl.className = `inline-block w-2.5 h-2.5 rounded-full ${ok ? 'bg-emerald-500' : 'bg-rose-500'}`;
      } else if (gpsState.status === 'CHECKING') {
        distEl.textContent = 'Mencari GPS...';
        dotEl.className = 'inline-block w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse';
      } else {
        distEl.textContent = outAllowed ? 'Bebas Lokasi' : 'GPS Nonaktif';
        dotEl.className = `inline-block w-2.5 h-2.5 rounded-full ${outAllowed ? 'bg-emerald-500' : 'bg-rose-500'}`;
      }
    }

    function setMobileBottomTab(tab) {
      uiState.mobileBottomTab = tab;
      ['beranda', 'tugas', 'denah', 'riwayat', 'akun'].forEach(t => {
        document.getElementById(`mob-page-${t}`)?.classList.toggle('hidden', t !== tab);
        const navBtn = document.getElementById(`mob-nav-${t}`);
        if (navBtn && t !== 'denah') {
          navBtn.className = t === tab
            ? 'relative flex flex-col items-center justify-center py-1 px-2 text-sky-600 font-extrabold text-[10px]'
            : 'relative flex flex-col items-center justify-center py-1 px-2 text-slate-400 font-bold text-[10px]';
        }
      });
      if (tab === 'tugas') renderMobileTaskList();
      if (tab === 'denah') renderMobileStaffMap();
      if (tab === 'riwayat') {
        renderMobileIssueTracking();
        renderMobilePersonalAttendanceHistory();
        renderMobileSelfRecap();
        renderMobileAllStaffRecap();
      }
    }

    function setMobileFreqTab(freq) {
      uiState.mobileFreqTab = freq;
      ['Harian', 'Mingguan', 'Bulanan', 'Tahunan'].forEach(f => {
        const b = document.getElementById(`mob-freq-${f}`);
        if (b) {
          b.className = f === freq
            ? 'py-1.5 rounded-xl font-extrabold bg-sky-600 text-white shadow-2xs'
            : 'py-1.5 rounded-xl font-bold text-slate-600';
        }
      });
      renderMobileTaskList();
    }

    function handleMobileTaskDateChange(val) {
      uiState.mobileTaskDate = normalizeISODate(val);
      renderMobileTaskList();
    }

    function resetMobileTaskDateToToday() {
      uiState.mobileTaskDate = getTodayISO();
      const picker = document.getElementById('mob-task-date-picker');
      if (picker) picker.value = uiState.mobileTaskDate;
      renderMobileTaskList();
    }

    function changeMobileMapZoom(delta) {
      const eng = window.UnifiedMapAPI?.engine;
      if (!eng || !eng.initialized || eng.viewMode !== '2D') return;
      eng.orthoCam.zoom = Math.max(0.5, Math.min(4, eng.orthoCam.zoom + delta * 2));
      eng.orthoCam.updateProjectionMatrix();
      eng.updateLabelDensity();
    }

    function renderMobileView() {
      const previewBar = document.getElementById('mob-manager-preview-bar');
      const switcher = document.getElementById('mob-manager-staff-switcher');
      const isManagerViewing = authState.role !== 'PETUGAS';

      if (previewBar && switcher) {
        if (isManagerViewing) {
          previewBar.classList.remove('hidden');
          switcher.innerHTML = (appState.staff || []).map(s => `<option value="${escapeHtml(s.id)}">${escapeHtml(s.name)}</option>`).join('');
          if (!authState.staffId || !getStaffById(authState.staffId)) {
            authState.staffId = appState.staff[0]?.id || '';
          }
          switcher.value = authState.staffId;
        } else {
          previewBar.classList.add('hidden');
        }
      }

      const st = getStaffById(authState.staffId);
      if (!st) return;

      const todayIso = getTodayISO();
      if (!uiState.mobileTaskDate) uiState.mobileTaskDate = todayIso;
      const datePicker = document.getElementById('mob-task-date-picker');
      if (datePicker) datePicker.value = uiState.mobileTaskDate;

      const coord = (appState.sarpras || []).find(sp => sp.id === st.coordinatorId);
      document.getElementById('mobile-staff-display-name').textContent = st.name;
      document.getElementById('mobile-coordinator-badge').textContent = coord ? `Koordinator: ${coord.name}` : 'Petugas Kebersihan Sarpras';
      document.getElementById('mobile-staff-avatar').innerHTML = renderAvatarHTML(st.avatar, st.name, st.color);
      document.getElementById('mob-akun-avatar').innerHTML = renderAvatarHTML(st.avatar, st.name, st.color);
      document.getElementById('mob-akun-name').textContent = st.name;
      document.getElementById('mob-akun-coord').textContent = st.roleNote || 'Petugas Kebersihan & Pemeliharaan';

      const roleNoteBox = document.getElementById('mob-special-role-note');
      if (roleNoteBox) {
        roleNoteBox.classList.toggle('hidden', !st.roleNote);
        roleNoteBox.textContent = st.roleNote ? `📌 Uraian Tugas: ${st.roleNote}` : '';
      }

      updateMobileGpsUI();
      renderMobileAttendanceCard();
      renderMobileBadalAlertCard();
      renderMobilePeriodProgress();
      renderMobileKpiGamificationCard();
      renderMobileSupplyStatusHome();
      renderMobileTaskList();
      renderMobileStaffMap();
      renderMobileIssueTracking();
      renderMobilePersonalAttendanceHistory();
      renderMobileSelfRecap();
      renderMobileAllStaffRecap();

      const openIssues = (appState.issues || []).filter(i => String(i.staffId) === String(st.id) && !i.resolved).length;
      const homeIssueBadge = document.getElementById('mob-home-issue-badge');
      const navIssueBadge = document.getElementById('mob-nav-issue-badge');
      const notifDot = document.getElementById('mob-notif-dot');
      if (homeIssueBadge) {
        homeIssueBadge.textContent = openIssues;
        homeIssueBadge.classList.toggle('hidden', openIssues === 0);
      }
      if (navIssueBadge) {
        navIssueBadge.textContent = openIssues;
        navIssueBadge.classList.toggle('hidden', openIssues === 0);
      }
      if (notifDot) notifDot.classList.toggle('hidden', openIssues === 0);
    }

    function switchManagerPreviewPetugas(staffId) {
      if (!staffId) return;
      authState.staffId = staffId;
      renderMobileView();
      const st = getStaffById(staffId);
      if (st) showToast(`📱 Menampilkan pratinjau HP: ${st.name}`);
    }

    function renderMobileAttendanceCard() {
      const st = getStaffById(authState.staffId);
      if (!st) return;
      if (typeof getMobileAttendanceRenderSignature === 'function') {
        window._lastMobileAttRenderSig = getMobileAttendanceRenderSignature();
      }

      const isAsn = isStaffExemptFromLocalAttendance(st);
      const todayIso = getTodayISO();
      const shift = getStaffWorkShift(st.id);
      const targetInEl = document.getElementById('mob-target-checkin');
      const targetOutEl = document.getElementById('mob-target-checkout');
      if (targetInEl) targetInEl.textContent = isAsn ? 'VIA JSA / BKN' : (shift.start || '06:30:00');
      if (targetOutEl) targetOutEl.textContent = isAsn ? 'VIA JSA / BKN' : (shift.end || '15:00:00');

      const att = (appState.attendanceLogs || []).find(a =>
        String(a.staffId) === String(st.id) && normalizeISODate(a.date) === todayIso
      );

      const inPill = document.getElementById('mob-checkin-pill');
      const outPill = document.getElementById('mob-checkout-pill');
      const statusText = document.getElementById('mob-att-status-text');
      const gpsPill = document.getElementById('mob-gps-status-pill');
      const subnote = document.getElementById('mob-att-subnote');
      const bellEmoji = document.getElementById('mob-bell-emoji');
      const bellAction = document.getElementById('mob-bell-action-text');
      const innerIcon = document.getElementById('mob-circle-inner-icon');
      const doneStamp = document.getElementById('mob-done-stamp');
      const cancelLeaveBtn = document.getElementById('mob-cancel-leave-btn');

      if (isAsn && (!att || !isIzinAttendance(att))) {
        if (cancelLeaveBtn) cancelLeaveBtn.classList.add('hidden');
        if (inPill) {
          inPill.textContent = 'ASN TERDAFTAR';
          inPill.className = 'mt-1 px-4 py-1 rounded-full bg-indigo-100 text-indigo-800 font-extrabold text-xs min-w-[96px]';
        }
        if (outPill) {
          outPill.textContent = 'BEBAS ABSEN LOKAL';
          outPill.className = 'mt-1 px-4 py-1 rounded-full bg-emerald-100 text-emerald-800 font-extrabold text-xs min-w-[96px]';
        }
        if (statusText) {
          statusText.textContent = 'STATUS KEPEGAWAIAN: ASN (PRESENSI VIA JSA JABAR)';
          statusText.className = 'text-xs font-extrabold text-indigo-700 tracking-wide uppercase';
        }
        if (gpsPill) gpsPill.textContent = 'Anda tidak perlu melakukan absen masuk/pulang di aplikasi ini. Silakan langsung laporkan tugas kebersihan.';
        if (subnote) subnote.classList.add('hidden');
        if (bellEmoji) bellEmoji.textContent = '🏛️';
        if (bellAction) bellAction.textContent = 'STATUS ASN';
        if (innerIcon) innerIcon.className = 'w-24 h-24 rounded-full bg-gradient-to-b from-indigo-500 to-blue-700 text-white flex flex-col items-center justify-center shadow-md transition';
        if (doneStamp) doneStamp.classList.add('hidden');
        return;
      }

      if (cancelLeaveBtn) {
        cancelLeaveBtn.classList.toggle('hidden', !(att && isIzinAttendance(att) && att.approvalStatus === 'PENDING'));
      }

      if (!att) {
        if (inPill) {
          inPill.textContent = '00:00:00';
          inPill.className = 'mt-1 px-4 py-1 rounded-full bg-rose-50 text-rose-600 font-mono font-extrabold text-xs min-w-[96px]';
        }
        if (outPill) {
          outPill.textContent = '00:00:00';
          outPill.className = 'mt-1 px-4 py-1 rounded-full bg-rose-50 text-rose-500 font-mono font-extrabold text-xs min-w-[96px]';
        }
        if (statusText) {
          statusText.textContent = 'BELUM PRESENSI MASUK';
          statusText.className = 'text-xs font-extrabold text-slate-500 tracking-wide uppercase';
        }
        if (gpsPill) gpsPill.textContent = `Ketuk lonceng di atas untuk absen masuk (Radius ≤ ${SCHOOL_COORDS.maxRadiusMeters} m)`;
        if (subnote) subnote.classList.add('hidden');
        if (bellEmoji) bellEmoji.textContent = '🔔';
        if (bellAction) bellAction.textContent = 'ABSEN MASUK';
        if (innerIcon) innerIcon.className = 'w-24 h-24 rounded-full bg-gradient-to-b from-sky-500 to-blue-600 text-white flex flex-col items-center justify-center shadow-md group-hover:from-sky-600 group-hover:to-blue-700 transition';
        if (doneStamp) doneStamp.classList.add('hidden');
        return;
      }

      if (isIzinAttendance(att)) {
        if (inPill) {
          inPill.textContent = att.reason || 'IZIN';
          inPill.className = 'mt-1 px-4 py-1 rounded-full bg-amber-100 text-amber-800 font-extrabold text-xs min-w-[96px]';
        }
        if (outPill) {
          outPill.textContent = att.approvalStatus || 'PENDING';
          outPill.className = 'mt-1 px-4 py-1 rounded-full bg-amber-50 text-amber-700 font-extrabold text-xs min-w-[96px]';
        }
        if (statusText) {
          statusText.textContent = `STATUS: ${String(att.reason || 'IZIN').toUpperCase()} (${att.approvalStatus || 'PENDING'})`;
          statusText.className = 'text-xs font-extrabold text-amber-700 tracking-wide uppercase';
        }
        if (subnote) {
          subnote.classList.remove('hidden');
          subnote.textContent = `📋 Keterangan: ${att.note || '-'}`;
        }
        if (bellEmoji) bellEmoji.textContent = '📋';
        if (bellAction) bellAction.textContent = att.reason || 'IZIN';
        if (innerIcon) innerIcon.className = 'w-24 h-24 rounded-full bg-gradient-to-b from-amber-500 to-orange-500 text-white flex flex-col items-center justify-center shadow-md transition';
        if (doneStamp) doneStamp.classList.toggle('hidden', att.approvalStatus !== 'APPROVED');
        return;
      }

      if (inPill) {
        inPill.textContent = att.checkIn || '00:00:00';
        inPill.className = 'mt-1 px-4 py-1 rounded-full bg-emerald-100 text-emerald-700 font-mono font-extrabold text-xs min-w-[96px]';
      }

      if (!att.checkOut) {
        const checkOutGate = checkCanCheckOut(att, st.id);
        const elStatus = String(att.earlyLeave?.approvalStatus || '').toUpperCase();

        if (outPill) {
          outPill.textContent = '00:00:00';
          outPill.className = 'mt-1 px-4 py-1 rounded-full bg-rose-50 text-rose-500 font-mono font-extrabold text-xs min-w-[96px]';
        }
        if (statusText) {
          if (elStatus === 'PENDING') {
            statusText.textContent = 'MENUNGGU ACC PULANG CEPAT WAKASEK';
            statusText.className = 'text-xs font-extrabold text-amber-700 tracking-wide uppercase';
          } else if (isEarlyLeaveApproved(att.earlyLeave)) {
            statusText.textContent = 'IZIN PULANG CEPAT DI-ACC — SILAKAN TAP PULANG';
            statusText.className = 'text-xs font-extrabold text-emerald-700 tracking-wide uppercase';
          } else {
            statusText.textContent = isLateAttendance(att)
              ? `SUDAH ABSEN MASUK (TERLAMBAT ${att.lateMinutes || 0} MENIT)`
              : 'SUDAH ABSEN MASUK (TEPAT WAKTU)';
            statusText.className = isLateAttendance(att)
              ? 'text-xs font-extrabold text-amber-700 tracking-wide uppercase'
              : 'text-xs font-extrabold text-emerald-700 tracking-wide uppercase';
          }
        }

        if (checkOutGate.allowed) {
          if (gpsPill) {
            gpsPill.textContent = isEarlyLeaveApproved(att.earlyLeave)
              ? 'Izin pulang cepat telah disetujui Wakasek. Ketuk lonceng untuk mencatat jam pulang.'
              : 'Sudah memasuki jam pulang. Ketuk lonceng untuk mencatat presensi pulang.';
          }
          if (subnote) subnote.classList.add('hidden');
          if (bellEmoji) bellEmoji.textContent = '🏠';
          if (bellAction) bellAction.textContent = 'ABSEN PULANG';
          if (innerIcon) innerIcon.className = 'w-24 h-24 rounded-full bg-gradient-to-b from-emerald-500 to-teal-600 text-white flex flex-col items-center justify-center shadow-md group-hover:from-emerald-600 group-hover:to-teal-700 transition';
        } else {
          if (gpsPill) gpsPill.textContent = checkOutGate.message;
          if (subnote) {
            subnote.classList.remove('hidden');
            subnote.textContent = checkOutGate.message;
          }
          if (bellEmoji) bellEmoji.textContent = elStatus === 'PENDING' ? '⏳' : '🔒';
          if (bellAction) {
            bellAction.textContent = elStatus === 'PENDING'
              ? 'TUNGGU ACC'
              : `BUKA ${checkOutGate.normalCheckoutHHMM}`;
          }
          if (innerIcon) {
            innerIcon.className = elStatus === 'PENDING'
              ? 'w-24 h-24 rounded-full bg-gradient-to-b from-amber-500 to-orange-500 text-white flex flex-col items-center justify-center shadow-md transition'
              : 'w-24 h-24 rounded-full bg-gradient-to-b from-slate-400 to-slate-500 text-white flex flex-col items-center justify-center shadow-md transition';
          }
        }
        if (doneStamp) doneStamp.classList.add('hidden');
      } else {
        if (outPill) {
          outPill.textContent = att.checkOut;
          outPill.className = 'mt-1 px-4 py-1 rounded-full bg-emerald-100 text-emerald-700 font-mono font-extrabold text-xs min-w-[96px]';
        }
        if (statusText) {
          statusText.textContent = 'PRESENSI MASUK & PULANG LENGKAP';
          statusText.className = 'text-xs font-extrabold text-emerald-700 tracking-wide uppercase';
        }
        if (gpsPill) gpsPill.textContent = `Terima kasih atas dedikasi Anda hari ini, ${st.name}!`;
        if (subnote) subnote.classList.add('hidden');
        if (bellEmoji) bellEmoji.textContent = '✅';
        if (bellAction) bellAction.textContent = 'SELESAI';
        if (innerIcon) innerIcon.className = 'w-24 h-24 rounded-full bg-gradient-to-b from-slate-500 to-slate-600 text-white flex flex-col items-center justify-center shadow-md transition';
        if (doneStamp) doneStamp.classList.remove('hidden');
      }

      if (typeof updatePetugasEarlyLeaveButtonState === 'function') {
        updatePetugasEarlyLeaveButtonState();
      }
    }

    let isAttendanceRequestInFlight = false;

    async function handleMobileCirclePresensiClick() {
      if (isAttendanceRequestInFlight) {
        showToast('⏳ Sedang memproses presensi, mohon tunggu...', 'warning');
        return;
      }

      const st = getStaffById(authState.staffId);
      if (!st) return;

      if (isStaffExemptFromLocalAttendance(st)) {
        showToast(`🏛️ ${st.name} berstatus ASN — Presensi harian dilakukan melalui aplikasi resmi JSA Jabar / BKN.`);
        return;
      }

      if (isClockTampered) {
        showToast('⚠️ Sinkronkan pengaturan tanggal & waktu otomatis (WIB) di HP Anda terlebih dahulu.', 'error');
        return;
      }

      const todayIso = getTodayISO();
      const nowHMS = getCurrentTimeHMS();
      const outAllowed = isStaffAllowedOutOfAreaToday(st.id, todayIso);
      const isManagerSimulating = authState.role !== 'PETUGAS';

      let att = (appState.attendanceLogs || []).find(a =>
        String(a.staffId) === String(st.id) && normalizeISODate(a.date) === todayIso
      );

      if (att && att.status === 'Izin') {
        showToast(`Status Anda hari ini tercatat ${att.reason} (${att.approvalStatus || 'PENDING'}).`, 'warning');
        return;
      }

      // 1. ABSEN MASUK
      if (!att || !att.checkIn) {
        if (!isManagerSimulating && cloudConfig.webAppUrl) {
          isAttendanceRequestInFlight = true;
          try {
            await submitStrictAttendance('CHECK_IN');
          } finally {
            isAttendanceRequestInFlight = false;
          }
          return;
        }

        if (!isManagerSimulating && !outAllowed && gpsState.status === 'READY' && !gpsState.withinRadius) {
          showToast(`📍 Posisi Anda ${gpsState.distanceMeters}m dari SMAN 3 Sukabumi (maksimal ${SCHOOL_COORDS.maxRadiusMeters}m).`, 'error');
          return;
        }

        const lateMins = calculateLateMinutes(nowHMS, st.id);
        att = {
          id: `att_${todayIso}_${st.id}`,
          date: todayIso,
          staffId: st.id,
          staffName: st.name,
          status: 'Hadir',
          checkIn: nowHMS,
          checkOut: '',
          isLate: lateMins > 0,
          lateMinutes: lateMins,
          lateLabel: lateMins > 0 ? `Terlambat ${lateMins} mnt` : 'Tepat Waktu',
          distanceMeters: gpsState.distanceMeters ?? 0,
          isOutOfAreaAllowed: outAllowed,
          reason: '',
          note: isManagerSimulating ? 'Simulasi Presensi oleh Pengelola' : '',
          approvalStatus: 'APPROVED',
          _updatedAt: Date.now(),
          _isLocalPending: true
        };
        appState.attendanceLogs.push(att);
        saveState();
        renderMobileAttendanceCard();
        renderMobileKpiGamificationCard();
        showToast(`🔔 Absen Masuk ${st.name} berhasil pukul ${nowHMS} WIB!`);
        return;
      }

      // 2. ABSEN PULANG — VALIDASI KETAT JAM PULANG & STATUS ACC PULANG CEPAT
      if (!att.checkOut) {
        const gate = checkCanCheckOut(att, st.id);
        if (!gate.allowed) {
          showToast(gate.message, 'warning');
          renderMobileAttendanceCard();
          return;
        }

        // Akun PETUGAS wajib divalidasi & disimpan langsung lewat server Apps Script
        if (!isManagerSimulating && cloudConfig.webAppUrl) {
          isAttendanceRequestInFlight = true;
          try {
            await submitStrictAttendance('CHECK_OUT');
          } finally {
            isAttendanceRequestInFlight = false;
          }
          return;
        }

        att.checkOut = nowHMS;
        att._updatedAt = Date.now();
        att._isLocalPending = true;
        saveState();
        renderMobileAttendanceCard();
        showToast(`🏠 Absen Pulang ${st.name} berhasil pukul ${nowHMS} WIB!`);
        return;
      }

      // 3. SUDAH LENGKAP
      showToast('✅ Presensi masuk & pulang Anda hari ini sudah lengkap.');
    }

    function openLeaveRequestModal() {
      const st = getStaffById(authState.staffId);
      if (!st) return;
      document.getElementById('leave-modal-staff-name').textContent = st.name;
      document.getElementById('leave-rule-info-box').innerHTML = 'Pengajuan <strong>Sakit, Izin, Cuti, atau Dinas Luar</strong> akan dikirim ke Waka Sarana untuk verifikasi & pengaturan petugas pengganti (Badal).';
      document.getElementById('leave-reason-select').innerHTML = `
        <option value="Sakit">🤒 Sakit</option>
        <option value="Izin Keperluan Keluarga">📋 Izin Keperluan Keluarga</option>
        <option value="Cuti">🗓️ Cuti</option>
        <option value="Dinas Luar">🧳 Dinas Luar / Tugas Sekolah</option>
      `;
      const todayIso = getTodayISO();
      document.getElementById('leave-start-date').value = todayIso;
      document.getElementById('leave-end-date').value = todayIso;
      document.getElementById('leave-note-input').value = '';
      updateLeaveDayPreview();
      document.getElementById('leave-request-modal').classList.remove('hidden');
    }

    function closeLeaveRequestModal() {
      document.getElementById('leave-request-modal').classList.add('hidden');
    }

    function updateLeaveDayPreview() {
      const s = document.getElementById('leave-start-date')?.value;
      const e = document.getElementById('leave-end-date')?.value;
      const lbl = document.getElementById('leave-day-preview-label');
      if (!s || !e || !lbl) return;
      const diff = Math.max(1, Math.round((new Date(e) - new Date(s)) / 86400000) + 1);
      lbl.textContent = `Durasi pengajuan: ${diff} hari (${s} s.d. ${e})`;
    }

    function submitPetugasLeaveRequest() {
      const st = getStaffById(authState.staffId);
      if (!st) return;
      const reason = document.getElementById('leave-reason-select').value;
      const startDate = normalizeISODate(document.getElementById('leave-start-date').value || getTodayISO());
      const endDate = normalizeISODate(document.getElementById('leave-end-date').value || startDate);
      const note = document.getElementById('leave-note-input').value.trim();

      let cur = new Date(startDate + 'T12:00:00+07:00');
      const endObj = new Date(endDate + 'T12:00:00+07:00');
      while (cur <= endObj) {
        const dIso = getWibParts(cur).isoDate;
        appState.attendanceLogs = (appState.attendanceLogs || []).filter(a =>
          !(String(a.staffId) === String(st.id) && normalizeISODate(a.date) === dIso)
        );
        appState.attendanceLogs.push({
          id: 'att_' + Date.now() + '_' + Math.floor(Math.random() * 100),
          date: dIso,
          staffId: st.id,
          staffName: st.name,
          status: 'Izin',
          checkIn: '',
          checkOut: '',
          isLate: false,
          lateMinutes: 0,
          lateLabel: reason,
          isOutOfAreaAllowed: reason === 'Dinas Luar',
          reason,
          note: note || reason,
          approvalStatus: 'PENDING',
          _updatedAt: Date.now(),
          _isLocalPending: true
        });
        cur.setDate(cur.getDate() + 1);
      }

      saveState();
      closeLeaveRequestModal();
      renderMobileView();
      showToast(`📤 Pengajuan ${reason} berhasil dikirim ke Waka Sarana!`);
    }

    function cancelPendingLeaveRequest() {
      const st = getStaffById(authState.staffId);
      if (!st) return;
      const todayIso = getTodayISO();
      appState.attendanceLogs = (appState.attendanceLogs || []).filter(a =>
        !(String(a.staffId) === String(st.id) && normalizeISODate(a.date) === todayIso && a.approvalStatus === 'PENDING')
      );
      saveState();
      renderMobileView();
      showToast('Pengajuan izin pending dibatalkan.');
    }

    function openAppealRequestModal() {
      document.getElementById('appeal-date-input').value = getTodayISO();
      document.getElementById('appeal-reason-input').value = '';
      document.getElementById('appeal-request-modal').classList.remove('hidden');
    }

    function submitAppealRequest() {
      const st = getStaffById(authState.staffId);
      if (!st) return;
      const dateIso = normalizeISODate(document.getElementById('appeal-date-input').value || getTodayISO());
      const checkIn = document.getElementById('appeal-checkin-input').value.trim() || '06:30:00';
      const checkOut = document.getElementById('appeal-checkout-input').value.trim() || '15:00:00';
      const reason = document.getElementById('appeal-reason-input').value.trim();
      if (!reason) {
        showToast('Alasan klaim banding wajib diisi.', 'error');
        return;
      }

      appState.attendanceLogs = (appState.attendanceLogs || []).filter(a =>
        !(String(a.staffId) === String(st.id) && normalizeISODate(a.date) === dateIso)
      );
      appState.attendanceLogs.push({
        id: 'att_' + Date.now(),
        date: dateIso,
        staffId: st.id,
        staffName: st.name,
        status: 'Hadir',
        checkIn,
        checkOut,
        isLate: false,
        lateMinutes: 0,
        lateLabel: 'Klaim Banding',
        isOutOfAreaAllowed: true,
        reason: 'Klaim Banding',
        note: reason,
        approvalStatus: 'PENDING',
        _updatedAt: Date.now(),
        _isLocalPending: true
      });

      saveState();
      document.getElementById('appeal-request-modal').classList.add('hidden');
      renderMobileView();
      showToast('💬 Klaim banding presensi terkirim ke Waka Sarana!');
    }

    function openSupplyRequestModal() {
      const st = getStaffById(authState.staffId);
      if (!st) return;
      document.getElementById('supply-modal-staff-name').textContent = st.name;
      document.getElementById('supply-note-input').value = '';
      const box = document.getElementById('supply-checklist-container');
      const items = (appState.assets || []).filter(a => a.category === 'Alat Kebersihan' || a.category === 'Sanitasi & Air');
      box.innerHTML = items.map(a => `
        <div class="flex items-center justify-between gap-2 p-2 rounded-xl bg-white border border-slate-200">
          <label class="flex items-center gap-2 cursor-pointer flex-1">
            <input type="checkbox" class="supply-item-chk" value="${escapeHtml(a.id)}" />
            <div>
              <div class="font-extrabold text-slate-900">${escapeHtml(a.name)}</div>
              <div class="text-[10px] text-slate-500">Tersedia di gudang: ${Number(a.stock || 0)} ${escapeHtml(a.unit)}</div>
            </div>
          </label>
          <input type="number" id="supply-qty-${escapeHtml(a.id)}" value="1" min="1" max="${Math.max(1, Number(a.stock || 0))}" class="w-14 px-2 py-1 rounded-lg border border-slate-300 text-center font-bold" />
        </div>
      `).join('');
      document.getElementById('supply-request-modal').classList.remove('hidden');
    }

    function submitPetugasSupplyRequest() {
      const st = getStaffById(authState.staffId);
      if (!st) return;
      const selected = Array.from(document.querySelectorAll('.supply-item-chk:checked')).map(chk => {
        const asset = (appState.assets || []).find(a => a.id === chk.value);
        const qty = Math.max(1, parseInt(document.getElementById(`supply-qty-${chk.value}`)?.value || '1', 10));
        return asset ? { assetId: asset.id, code: asset.code, name: asset.name, qty, unit: asset.unit } : null;
      }).filter(Boolean);

      if (selected.length === 0) {
        showToast('Pilih minimal 1 alat/bahan kebersihan.', 'warning');
        return;
      }

      appState.supplyRequests.push({
        id: 'sup_' + Date.now(),
        createdAt: `${getTodayISO()} ${getCurrentTimeHM()}`,
        staffId: st.id,
        staffName: st.name,
        items: selected,
        note: document.getElementById('supply-note-input').value.trim(),
        status: 'PENDING',
        handledBy: ''
      });

      saveState();
      document.getElementById('supply-request-modal').classList.add('hidden');
      renderMobileSupplyStatusHome();
      showToast('🧴 Permintaan alat kebersihan berhasil dikirim ke Gudang Sarpras!');
    }

    function approveOrRejectSupplyRequest(reqId, status) {
      const req = (appState.supplyRequests || []).find(r => r.id === reqId);
      if (!req) return;
      req.status = status;
      req.handledBy = getActiveUserProfileInfo().name;

      if (status === 'APPROVED') {
        (req.items || []).forEach(it => {
          const asset = (appState.assets || []).find(a => a.id === it.assetId);
          if (asset) {
            asset.stock = Math.max(0, Number(asset.stock) - Number(it.qty || 1));
            appState.assetLogs.push({
              id: 'alog_' + Date.now() + '_' + Math.floor(Math.random() * 100),
              time: `${getTodayISO()} ${getCurrentTimeHM()}`,
              zoneId: '',
              zoneName: 'Perlengkapan Kebersihan',
              assetId: asset.id,
              assetCode: asset.code,
              assetName: asset.name,
              qty: it.qty,
              unit: asset.unit,
              remainingStock: asset.stock,
              reportedBy: req.staffName,
              handledBy: req.handledBy,
              note: req.note || 'Permintaan alat kebersihan petugas'
            });
          }
        });
      }

      saveState();
      renderAssetsView();
      showToast(`Permintaan alat ${req.staffName} diubah menjadi ${status}.`);
    }

    function renderMobileSupplyStatusHome() {
      const st = getStaffById(authState.staffId);
      const box = document.getElementById('mob-home-supply-status-box');
      const list = document.getElementById('mob-home-supply-list');
      const badge = document.getElementById('mob-supply-pending-badge');
      if (!st || !box || !list) return;

      const mine = (appState.supplyRequests || []).filter(r => String(r.staffId) === String(st.id)).slice().reverse();
      const pendCount = mine.filter(r => r.status === 'PENDING').length;
      if (badge) {
        badge.textContent = pendCount;
        badge.classList.toggle('hidden', pendCount === 0);
      }

      if (mine.length === 0) {
        box.classList.add('hidden');
        return;
      }
      box.classList.remove('hidden');
      list.innerHTML = mine.slice(0, 3).map(r => `
        <div class="p-2 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
          <div class="truncate">
            <div class="font-bold text-slate-800 truncate">${escapeHtml((r.items || []).map(i => `${i.name} (${i.qty})`).join(', '))}</div>
            <div class="text-[10px] text-slate-400">${escapeHtml(r.createdAt || '')}</div>
          </div>
          <span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold shrink-0 ${r.status === 'APPROVED' ? 'bg-emerald-100 text-emerald-800' : r.status === 'REJECTED' ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-800'}">${escapeHtml(r.status)}</span>
        </div>
      `).join('');
    }

    function setMobileRecapSubTab(sub) {
      uiState.mobileRecapSubTab = sub;
      document.getElementById('mob-recap-panel-self')?.classList.toggle('hidden', sub !== 'self');
      document.getElementById('mob-recap-panel-all')?.classList.toggle('hidden', sub !== 'all');
      const btnSelf = document.getElementById('mob-recap-sub-self');
      const btnAll = document.getElementById('mob-recap-sub-all');
      if (btnSelf) {
        btnSelf.className = sub === 'self'
          ? 'py-2 rounded-xl font-extrabold bg-sky-600 text-white shadow-2xs transition'
          : 'py-2 rounded-xl font-bold text-slate-600 transition';
      }
      if (btnAll) {
        btnAll.className = sub === 'all'
          ? 'py-2 rounded-xl font-extrabold bg-sky-600 text-white shadow-2xs transition'
          : 'py-2 rounded-xl font-bold text-slate-600 transition';
      }
    }

    function setMobileRecapPeriod(per) {
      uiState.mobileRecapPeriod = per;
      ['daily', 'weekly', 'monthly', 'yearly'].forEach(k => {
        const b = document.getElementById(`mob-recap-per-${k}`);
        if (b) {
          b.className = k === per
            ? 'py-1.5 rounded-xl font-extrabold bg-white text-sky-700 shadow-2xs'
            : 'py-1.5 rounded-xl font-bold text-white/90 hover:bg-white/10';
        }
      });
      renderMobileSelfRecap();
    }

    function handleMobileRecapDateChange(val) {
      uiState.mobileRecapDate = normalizeISODate(val || getTodayISO());
      renderMobileSelfRecap();
    }

    function resetMobileRecapToToday() {
      uiState.mobileRecapDate = getTodayISO();
      const dp = document.getElementById('mob-recap-date-picker');
      if (dp) dp.value = uiState.mobileRecapDate;
      renderMobileSelfRecap();
    }

    function formatPeriodRangeLabel(period, anchorIso) {
      const ref = new Date(`${normalizeISODate(anchorIso)}T12:00:00`);
      if (Number.isNaN(ref.getTime())) return anchorIso;
      if (period === 'daily') return formatIndonesianDateWithDay(anchorIso);
      if (period === 'weekly') {
        const dayIdx = (ref.getDay() + 6) % 7;
        const start = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate() - dayIdx);
        const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6);
        const fmt = d => d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
        return `Minggu: ${fmt(start)} – ${fmt(end)}`;
      }
      if (period === 'monthly') {
        return `Bulan ${ref.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })}`;
      }
      return `Tahun ${ref.getFullYear()}`;
    }

    function renderMobileSelfRecap() {
      const st = getStaffById(authState.staffId);
      const grid = document.getElementById('mob-self-recap-grid');
      if (!st || !grid) return;

      const todayIso = getTodayISO();
      const anchorDate = normalizeISODate(uiState.mobileRecapDate || todayIso);
      const period = uiState.mobileRecapPeriod || 'daily';
      const datePicker = document.getElementById('mob-recap-date-picker');
      if (datePicker) datePicker.value = anchorDate;

      ['daily', 'weekly', 'monthly', 'yearly'].forEach(k => {
        const b = document.getElementById(`mob-recap-per-${k}`);
        if (b) {
          b.className = k === period
            ? 'py-1.5 rounded-xl font-extrabold bg-white text-sky-700 shadow-2xs'
            : 'py-1.5 rounded-xl font-bold text-white/90 hover:bg-white/10';
        }
      });

      const periodNames = { daily: 'Harian', weekly: 'Mingguan', monthly: 'Bulanan', yearly: 'Tahunan' };
      const yearEl = document.getElementById('mob-self-recap-year');
      if (yearEl) yearEl.textContent = `${periodNames[period] || 'Harian'}`;
      const rangeEl = document.getElementById('mob-self-recap-range-label');
      if (rangeEl) rangeEl.textContent = formatPeriodRangeLabel(period, anchorDate);

      const dateKeys = getPeriodDateKeys(period, anchorDate);

      const myAtts = (appState.attendanceLogs || []).filter(a =>
        a && !a._deleted && String(a.staffId) === String(st.id) && dateKeys.has(normalizeISODate(a.date))
      );
      const hadirCnt = myAtts.filter(isHadirAttendance).length;
      const lateLogs = myAtts.filter(a => isHadirAttendance(a) && isLateAttendance(a));
      const lateCnt = lateLogs.length;
      const lateMinTotal = lateLogs.reduce((s, a) => s + Number(a.lateMinutes || 0), 0);
      const izinCnt = myAtts.filter(isIzinAttendance).length;

      const myCleanLogs = (appState.cleaningLogs || []).filter(l =>
        l && !l._deleted && String(l.staffId) === String(st.id) && dateKeys.has(normalizeISODate(l.date))
      ).sort((a, b) => Number(b._updatedAt || 0) - Number(a._updatedAt || 0));

      const myBadalCleaningLogs = myCleanLogs.filter(l => Boolean(l.isBadal));
      const myBadalAssignLogs = (appState.badalLogs || []).filter(b =>
        b && !b._deleted && String(b.substituteId) === String(st.id) && dateKeys.has(normalizeISODate(b.date))
      );

      const myExtraTasks = (appState.extraTasks || []).filter(et =>
        et && !et._deleted && String(et.staffId) === String(st.id) && dateKeys.has(normalizeISODate(et.date))
      ).sort((a, b) => Number(b._updatedAt || 0) - Number(a._updatedAt || 0));
      const extraMinutes = myExtraTasks.reduce((s, e) => s + Number(e.durationMinutes || 0), 0);

      grid.innerHTML = `
        <div class="p-2.5 rounded-2xl bg-white/95">
          <div class="text-[9.5px] font-bold text-slate-500">TOTAL HADIR</div>
          <div class="text-base font-black text-emerald-700">${hadirCnt} Hari</div>
        </div>
        <div class="p-2.5 rounded-2xl bg-white/95">
          <div class="text-[9.5px] font-bold text-slate-500">TERLAMBAT</div>
          <div class="text-base font-black text-amber-600">${lateCnt}x <span class="text-[10px] font-bold text-slate-500">(${lateMinTotal} mnt)</span></div>
        </div>
        <div class="p-2.5 rounded-2xl bg-white/95">
          <div class="text-[9.5px] font-bold text-slate-500">IZIN / SAKIT / CUTI</div>
          <div class="text-base font-black text-sky-700">${izinCnt} Hari</div>
        </div>
        <div class="p-2.5 rounded-2xl bg-white/95">
          <div class="text-[9.5px] font-bold text-slate-500">TUGAS RUTIN</div>
          <div class="text-base font-black text-emerald-700">${myCleanLogs.length} Laporan</div>
        </div>
        <div class="p-2.5 rounded-2xl bg-amber-50 border border-amber-200">
          <div class="text-[9.5px] font-bold text-amber-800">🔄 MEMBADAL REKAN</div>
          <div class="text-base font-black text-amber-700">${myBadalCleaningLogs.length} <span class="text-[10px] font-bold text-amber-600">area</span></div>
        </div>
        <div class="p-2.5 rounded-2xl bg-indigo-50 border border-indigo-200">
          <div class="text-[9.5px] font-bold text-indigo-800">🤝 BANTU ACARA</div>
          <div class="text-base font-black text-indigo-700">${myExtraTasks.length} <span class="text-[10px] font-bold text-indigo-600">(${extraMinutes} mnt)</span></div>
        </div>
      `;

      // Ringkasan frekuensi Harian / Mingguan / Bulanan / Tahunan
      const freqSumEl = document.getElementById('mob-recap-freq-summary');
      if (freqSumEl) {
        const freqs = ['Harian', 'Mingguan', 'Bulanan', 'Tahunan'];
        freqSumEl.innerHTML = freqs.map(f => {
          const cnt = myCleanLogs.filter(l => (l.frequency || 'Harian') === f).length;
          return `<div class="p-2 rounded-xl bg-slate-50 border border-slate-200">
            <div class="text-[9.5px] font-bold text-slate-500">${f}</div>
            <div class="text-sm font-black text-slate-900">${cnt}</div>
          </div>`;
        }).join('');
      }

      // Daftar detail tugas kebersihan + Foto Before/After
      const cleanCntEl = document.getElementById('mob-recap-clean-count');
      if (cleanCntEl) cleanCntEl.textContent = `${myCleanLogs.length} laporan`;
      const cleanListEl = document.getElementById('mob-recap-clean-detail-list');
      if (cleanListEl) {
        cleanListEl.innerHTML = myCleanLogs.length === 0
          ? `<div class="p-3 rounded-2xl bg-slate-50 text-center text-slate-400">Tidak ada laporan kebersihan pada periode ini.</div>`
          : myCleanLogs.map(l => `
              <div class="p-2.5 rounded-2xl border ${l.isBadal ? 'bg-amber-50/70 border-amber-200' : 'bg-slate-50 border-slate-200'} flex items-start justify-between gap-2">
                <div class="min-w-0 flex-1">
                  <div class="font-extrabold text-slate-900 truncate">${escapeHtml(l.zoneName || '-')}</div>
                  <div class="text-[10px] text-slate-500">${formatIndonesianDateWithDay(l.date)} • ${escapeHtml(l.time || '')} WIB</div>
                  <div class="flex flex-wrap gap-1 mt-1">
                    <span class="px-1.5 py-0.5 rounded bg-sky-100 text-sky-800 font-bold text-[9px]">${escapeHtml(l.frequency || 'Harian')}</span>
                    ${l.isBadal ? `<span class="px-1.5 py-0.5 rounded bg-amber-200 text-amber-900 font-extrabold text-[9px]">🔄 Badal</span>` : ''}
                    ${l.totalTasks ? `<span class="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold text-[9px]">📋 ${Number(l.completedTasks?.length || 0)}/${Number(l.totalTasks)}</span>` : ''}
                  </div>
                  ${l.note ? `<div class="text-[10px] text-slate-600 mt-1">📝 ${escapeHtml(l.note)}</div>` : ''}
                </div>
                <div class="flex items-center gap-1 shrink-0">
                  ${renderThumbBadgeHTML(l.beforePhoto, 'Before', `Sebelum • ${l.zoneName || ''} (${l.date})`, 'border-amber-400', 'bg-amber-600')}
                  ${renderThumbBadgeHTML(l.afterPhoto, 'After', `Sesudah • ${l.zoneName || ''} (${l.date})`, 'border-emerald-400', 'bg-emerald-700')}
                </div>
              </div>
            `).join('');
      }

      // Daftar detail Membadal Rekan
      const badalCntEl = document.getElementById('mob-recap-badal-count');
      if (badalCntEl) badalCntEl.textContent = `${myBadalCleaningLogs.length + myBadalAssignLogs.length}`;
      const badalListEl = document.getElementById('mob-recap-badal-list');
      if (badalListEl) {
        const itemsHtml = [];
        myBadalAssignLogs.forEach(b => {
          itemsHtml.push(`
            <div class="p-2.5 rounded-2xl bg-amber-50 border border-amber-200">
              <div class="flex items-center justify-between gap-2">
                <div class="font-extrabold text-amber-950">🔄 Menggantikan ${escapeHtml(b.absentStaffName || 'Rekan')}</div>
                <span class="text-[10px] font-bold text-amber-800">${escapeHtml(b.date || '')}</span>
              </div>
              <div class="text-[10px] text-amber-900 mt-0.5">Alasan: ${escapeHtml(b.reason || '-')} • ${Number(b.zoneCount || 0)} area</div>
              ${b.zoneNames ? `<div class="text-[10px] text-slate-700 mt-0.5">${escapeHtml(b.zoneNames)}</div>` : ''}
            </div>
          `);
        });
        myBadalCleaningLogs.forEach(l => {
          itemsHtml.push(`
            <div class="p-2.5 rounded-2xl bg-white border border-amber-200 flex items-center justify-between gap-2">
              <div class="min-w-0">
                <div class="font-extrabold text-slate-900 truncate">✓ ${escapeHtml(l.zoneName || '-')}</div>
                <div class="text-[10px] text-slate-500">${formatIndonesianDateWithDay(l.date)} • ${escapeHtml(l.time || '')} WIB</div>
              </div>
              <span class="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-extrabold text-[9.5px] shrink-0">Badal Selesai</span>
            </div>
          `);
        });
        badalListEl.innerHTML = itemsHtml.length
          ? itemsHtml.join('')
          : `<div class="p-3 rounded-2xl bg-slate-50 text-center text-slate-400">Tidak ada riwayat membadal pada periode ini.</div>`;
      }

      // Daftar detail Membantu di Luar Tugas Utama
      const extraListEl = document.getElementById('mob-recap-extra-list');
      if (extraListEl) {
        extraListEl.innerHTML = myExtraTasks.length === 0
          ? `<div class="p-3 rounded-2xl bg-slate-50 text-center text-slate-400">Belum ada catatan membantu di luar tugas utama pada periode ini.</div>`
          : myExtraTasks.map(et => `
              <div class="p-2.5 rounded-2xl bg-indigo-50/60 border border-indigo-200 flex items-start justify-between gap-2">
                <div class="min-w-0 flex-1">
                  <div class="font-extrabold text-indigo-950">${escapeHtml(et.title)}</div>
                  <div class="text-[10px] text-indigo-800 font-bold">📍 ${escapeHtml(et.location)} • ${escapeHtml(et.category)} • ${Number(et.durationMinutes || 0)} mnt</div>
                  <div class="text-[10px] text-slate-500">${formatIndonesianDateWithDay(et.date)} • ${escapeHtml(et.time || '')} WIB</div>
                  ${et.note ? `<div class="text-[10px] text-slate-600 mt-0.5">${escapeHtml(et.note)}</div>` : ''}
                  <div class="mt-1 flex items-center gap-2">
                    <span class="px-1.5 py-0.5 rounded bg-white border border-indigo-200 text-[9px] font-bold text-slate-700">Tugas utama saat itu: ${Number(et.mainTasksDone || 0)}/${Number(et.mainTasksTotal || 0)}</span>
                    <button type="button" onclick="deleteExtraTaskRecord('${escapeJsAttr(et.id)}')" class="text-[9.5px] font-bold text-rose-600 underline">Hapus</button>
                  </div>
                </div>
                ${et.photo ? renderThumbBadgeHTML(et.photo, 'Foto', `${et.title} • ${et.location}`, 'border-indigo-300', 'bg-indigo-700') : ''}
              </div>
            `).join('');
      }
    }

    function renderMobileBadalAlertCard() {
      const st = getStaffById(authState.staffId);
      const card = document.getElementById('mob-badal-alert-card');
      if (!st || !card) return;

      const badalZones = appState.zones.filter(z => {
        const b = (appState.badalAssignments || {})[z.id];
        return b && String(b.substituteId) === String(st.id);
      });

      if (badalZones.length === 0) {
        card.classList.add('hidden');
        return;
      }

      card.classList.remove('hidden');
      const todayIso = getTodayISO();
      const firstInfo = (appState.badalAssignments || {})[badalZones[0].id] || {};
      const absentStaff = getStaffById(firstInfo.absentStaffId);
      const doneCount = badalZones.filter(z => isZoneCompletedOnDate(z, todayIso)).length;

      document.getElementById('mob-badal-alert-title').textContent =
        `Tugas Tambahan Badal Hari Ini: ${badalZones.length} Area milik ${absentStaff ? absentStaff.name : 'Rekan'}`;
      document.getElementById('mob-badal-alert-badge').textContent = `${doneCount}/${badalZones.length} Selesai`;

      document.getElementById('mob-badal-alert-details').innerHTML = `
        <div>Alasan pengalihan: <strong>${escapeHtml(firstInfo.reason || 'Berhalangan')}</strong>. Mohon bantu pembersihan area berikut:</div>
        <div class="flex flex-wrap gap-1 pt-1">
          ${badalZones.map(z => {
            const done = isZoneCompletedOnDate(z, todayIso);
            return `<span class="px-2 py-0.5 rounded-lg text-[10px] font-extrabold ${done ? 'bg-emerald-600 text-white line-through' : 'bg-white border border-amber-300 text-amber-950'}">${done ? '✓ ' : ''}${escapeHtml(z.name)}</span>`;
          }).join('')}
        </div>
      `;
    }

    function renderMobilePeriodProgress() {
      const st = getStaffById(authState.staffId);
      if (!st) return;
      const todayIso = getTodayISO();
      const myZones = appState.zones.filter(z => getEffectiveAssignee(z).staff?.id === st.id);
      const doneTotal = myZones.filter(z => isZoneCompletedOnDate(z, todayIso)).length;
      const pctTotal = myZones.length > 0 ? Math.round((doneTotal / myZones.length) * 100) : 0;

      const badge = document.getElementById('mob-overall-progress-badge');
      if (badge) badge.textContent = `${pctTotal}% (${doneTotal}/${myZones.length})`;

      const grid = document.getElementById('mob-period-progress-grid');
      if (!grid) return;
      const freqs = ['Harian', 'Mingguan', 'Bulanan', 'Tahunan'];
      grid.innerHTML = freqs.map(f => {
        const list = myZones.filter(z => (z.frequency || 'Harian') === f);
        const done = list.filter(z => isZoneCompletedOnDate(z, todayIso)).length;
        const pct = list.length > 0 ? Math.round((done / list.length) * 100) : 0;
        return `
          <div class="p-2.5 rounded-2xl bg-slate-50 border border-slate-100 text-xs">
            <div class="flex items-center justify-between font-bold text-slate-700">
              <span>${f}</span>
              <span class="text-sky-700 font-extrabold">${done}/${list.length}</span>
            </div>
            <div class="w-full h-1.5 rounded-full bg-slate-200 mt-1.5 overflow-hidden">
              <div class="h-full bg-sky-600" style="width:${pct}%"></div>
            </div>
          </div>
        `;
      }).join('');
    }

    function renderMobileKpiGamificationCard() {
      const st = getStaffById(authState.staffId);
      const card = document.getElementById('mob-kpi-gamification-card');
      if (!st || !card) return;

      // Sembunyikan kartu KPI di halaman petugas secara default, kecuali diaktifkan oleh Waka Sarana
      if (!appState.showKpiOnPetugasMobile) {
        card.classList.add('hidden');
        card.innerHTML = '';
        return;
      }

      card.classList.remove('hidden');
      const allMetrics = computeStaffKpiMetrics(getTodayISO());
      const mine = allMetrics.find(m => String(m.staff.id) === String(st.id));
      if (!mine) return;

      card.innerHTML = `
        <div class="flex items-center justify-between">
          <div>
            <div class="text-[10px] font-black uppercase tracking-wider text-amber-700">🏆 PENCAPAIAN & KPI PRIBADI</div>
            <div class="text-sm font-black text-slate-900">Peringkat #${mine.rank} dari ${allMetrics.length} Petugas</div>
          </div>
          <div class="px-3 py-1.5 rounded-2xl bg-slate-900 text-amber-300 font-black text-sm">
            ${mine.totalScore} <span class="text-[10px] text-slate-300">pts</span>
          </div>
        </div>
        <div class="grid grid-cols-3 gap-1.5 text-center text-[10px]">
          <div class="p-2 rounded-xl bg-white/90 border border-amber-200/70">
            <div class="text-slate-500 font-bold">Area Bersih</div>
            <div class="font-black text-emerald-700 text-xs">${mine.scoreClean}/40</div>
          </div>
          <div class="p-2 rounded-xl bg-white/90 border border-amber-200/70">
            <div class="text-slate-500 font-bold">Disiplin</div>
            <div class="font-black text-sky-700 text-xs">${mine.scoreDiscipline}/30</div>
          </div>
          <div class="p-2 rounded-xl bg-white/90 border border-amber-200/70">
            <div class="text-slate-500 font-bold">Badal & Foto</div>
            <div class="font-black text-indigo-700 text-xs">${mine.scoreBadal + mine.scorePhoto}/30</div>
          </div>
        </div>
        <div class="flex flex-wrap items-center justify-between gap-1.5 pt-0.5">
          <div class="flex flex-wrap gap-1">
            ${mine.badges.length > 0
              ? mine.badges.map(b => `<span class="px-2 py-0.5 rounded-full border text-[10px] font-extrabold ${b.cls}">${b.icon} ${b.label}</span>`).join('')
              : `<span class="px-2 py-0.5 rounded-full bg-white border border-amber-200 text-[10px] font-bold text-slate-600">🎯 Terus Tingkatkan Kinerja</span>`}
          </div>
          <span class="px-2 py-0.5 rounded-full font-extrabold text-[10px] ${mine.predicate.cls}">${mine.predicate.label}</span>
        </div>
      `;
    }

    function openStaffManagerModal() {
      if (authState.role !== 'WAKA_SARANA') {
        showToast('Kelola pengguna & penunjukan koordinator hanya tersedia untuk Waka Sarana.', 'warning');
        return;
      }
      const coordSel = document.getElementById('new-staff-coord');
      if (coordSel) {
        coordSel.innerHTML = (appState.sarpras || []).map(sp => `<option value="${sp.id}">${escapeHtml(sp.name)}</option>`).join('');
      }
      renderSarprasManagerList();
      renderCustomUserManagerList();
      renderStaffManagerList();
      document.getElementById('staff-manager-modal').classList.remove('hidden');
    }

    function toggleKpiVisibilityOnPetugasMobile() {
      if (authState.role !== 'WAKA_SARANA') {
        showToast('Hanya Waka Sarana yang dapat mengubah tampilan KPI di HP Petugas.', 'error');
        return;
      }
      appState.showKpiOnPetugasMobile = !Boolean(appState.showKpiOnPetugasMobile);
      saveState();
      renderRecapView();
      renderMobileKpiGamificationCard();
      showToast(appState.showKpiOnPetugasMobile
        ? '👁️ Kartu Peringkat & KPI kini DITAMPILKAN di beranda HP Petugas.'
        : '🙈 Kartu Peringkat & KPI sekarang DISEMBUNYIKAN dari beranda HP Petugas.');
    }

    function renderMobilePersonalAttendanceHistory() {
      const st = getStaffById(authState.staffId);
      const box = document.getElementById('mobile-personal-att-history');
      if (!st || !box) return;
      const logs = (appState.attendanceLogs || [])
        .filter(a => a && !a._deleted && String(a.staffId) === String(st.id))
        .slice()
        .reverse()
        .slice(0, 14);

      box.innerHTML = logs.length === 0
        ? `<div class="p-3 rounded-2xl bg-slate-50 text-slate-400 text-center">Belum ada riwayat presensi.</div>`
        : logs.map(a => {
            const isHadir = isHadirAttendance(a);
            const isLate = isLateAttendance(a);
            return `
            <div class="p-2.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between">
              <div>
                <div class="font-extrabold text-slate-900">${formatIndonesianDateWithDay(a.date)}</div>
                <div class="text-[10px] text-slate-500">${isHadir ? `Masuk: ${escapeHtml(a.checkIn || '-')} • Pulang: ${escapeHtml(a.checkOut || '-')}` : `${escapeHtml(a.reason || a.status || 'Izin')} (${escapeHtml(a.approvalStatus || 'APPROVED')})`}</div>
              </div>
              <span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold ${isHadir ? (isLate ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800') : 'bg-sky-100 text-sky-800'}">
                ${isHadir ? (isLate ? 'Terlambat' : 'Tepat Waktu') : escapeHtml(a.reason || a.status || 'Izin')}
              </span>
            </div>
          `;
          }).join('');
    }

    function setMobileAllStaffFilter(flt) {
      uiState.mobileAllStaffFilter = flt;
      ['ALL', 'HADIR', 'TERLAMBAT', 'IZIN', 'BELUM'].forEach(k => {
        const b = document.getElementById(`mob-flt-${k}`);
        if (b) {
          b.className = k === flt
            ? 'px-3 py-1.5 rounded-full bg-sky-600 text-white font-extrabold text-[11px] shrink-0'
            : 'px-3 py-1.5 rounded-full bg-slate-100 text-slate-700 font-bold text-[11px] shrink-0';
        }
      });
      renderMobileAllStaffRecap();
    }

    function renderMobileAllStaffRecap() {
      const todayIso = getTodayISO();
      const datePill = document.getElementById('mob-unit-date-pill');
      const totalPill = document.getElementById('mob-unit-total-pill');
      const donutGrid = document.getElementById('mob-unit-donut-grid');
      const listBox = document.getElementById('mob-all-staff-list');
      if (!listBox) return;

      if (datePill) datePill.textContent = formatIndonesianDateWithDay(todayIso);
      if (totalPill) totalPill.textContent = `Total: ${appState.staff.length} Petugas`;

      let hadir = 0, terlambat = 0, dl = 0, izin = 0, belum = 0;
      const rows = appState.staff.map(st => {
        const isAsn = isStaffExemptFromLocalAttendance(st);
        const a = (appState.attendanceLogs || []).find(item => item && !item._deleted && String(item.staffId) === String(st.id) && normalizeISODate(item.date) === todayIso);
        let cat = 'BELUM';
        if (a && isIzinAttendance(a) && a.reason === 'Dinas Luar') { dl++; cat = 'IZIN'; }
        else if (a && isIzinAttendance(a)) { izin++; cat = 'IZIN'; }
        else if (isAsn) { hadir++; cat = 'HADIR'; }
        else if (!a) { belum++; cat = 'BELUM'; }
        else if (isLateAttendance(a)) { hadir++; terlambat++; cat = 'TERLAMBAT'; }
        else { hadir++; cat = 'HADIR'; }
        return { st, a, cat, isAsn };
      });

      if (donutGrid) {
        donutGrid.innerHTML =
          renderRecapDonutCard('Hadir', hadir, appState.staff.length, '#10b981') +
          renderRecapDonutCard('Terlambat', terlambat, appState.staff.length, '#f43f5e') +
          renderRecapDonutCard('Izin/Cuti', izin + dl, appState.staff.length, '#f59e0b');
      }

      const search = (document.getElementById('mob-all-staff-search')?.value || '').trim().toLowerCase();
      const flt = uiState.mobileAllStaffFilter || 'ALL';
      const filtered = rows.filter(r => {
        if (search && !r.st.name.toLowerCase().includes(search)) return false;
        if (flt === 'HADIR' && r.cat !== 'HADIR' && r.cat !== 'TERLAMBAT') return false;
        if (flt === 'TERLAMBAT' && r.cat !== 'TERLAMBAT') return false;
        if (flt === 'IZIN' && r.cat !== 'IZIN') return false;
        if (flt === 'BELUM' && r.cat !== 'BELUM') return false;
        return true;
      });

      listBox.innerHTML = filtered.map(({ st, a, isAsn }) => {
        const badge = (a && isIzinAttendance(a))
          ? `<span class="px-2 py-0.5 rounded-full bg-sky-100 text-sky-800 font-extrabold text-[10px]">${escapeHtml(a.reason || a.status || 'Izin')}</span>`
          : isAsn
            ? `<span class="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800 font-extrabold text-[10px]">🏛️ ASN (JSA)</span>`
            : !a
              ? `<span class="px-2 py-0.5 rounded-full bg-slate-200 text-slate-700 font-bold text-[10px]">Belum Absen</span>`
              : `<span class="px-2 py-0.5 rounded-full ${isLateAttendance(a) ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'} font-extrabold text-[10px]">${escapeHtml(a.checkIn || '-')} - ${escapeHtml(a.checkOut || '...')}</span>`;
        return `
          <div class="p-2.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
            <div class="flex items-center gap-2.5 min-w-0">
              <div class="w-9 h-9 rounded-xl overflow-hidden shrink-0">${renderAvatarHTML(st.avatar, st.name, st.color)}</div>
              <div class="min-w-0">
                <div class="font-extrabold text-slate-900 truncate">${escapeHtml(st.name)}</div>
                <div class="text-[10px] text-slate-500 truncate">${escapeHtml(st.roleNote || 'Petugas Kebersihan')}</div>
              </div>
            </div>
            <div class="shrink-0">${badge}</div>
          </div>
        `;
      }).join('');
    }

    // KELOLA PENGGUNA (STAFF SARPRAS & PETUGAS KEBERSIHAN + COPY LINK HP)
    function renderSarprasManagerList() {
      const box = document.getElementById('sarpras-manager-list');
      if (!box) return;
      box.innerHTML = (appState.sarpras || []).map(sp => `
        <div class="flex items-center justify-between p-2 rounded-xl bg-white border border-sky-200">
          <div><strong>${escapeHtml(sp.name)}</strong> • PIN: <span class="font-mono">${sp.password ? escapeHtml(sp.password) : '•••• (Server)'}</span></div>
          <button type="button" onclick="deleteSarprasMember('${escapeJsAttr(sp.id)}')" class="px-2 py-0.5 rounded bg-rose-100 text-rose-700 font-bold text-[10px]">Hapus</button>
        </div>
      `).join('');
    }

    function addNewSarpras() {
      const name = document.getElementById('new-sarpras-name').value.trim();
      const password = document.getElementById('new-sarpras-pass').value.trim() || '2345';
      if (!name) return;
      appState.sarpras.push({ id: 'sp_' + Date.now(), name, password });
      document.getElementById('new-sarpras-name').value = '';
      saveState();
      pushStateToGoogleSheets(false);
      renderSarprasManagerList();
      populateCoordinatorFilterSelect();
      showToast('Staff Sarpras berhasil ditambahkan & disinkronkan ke Cloud!');
    }

    function deleteSarprasMember(id) {
      appState.sarpras = (appState.sarpras || []).filter(s => s.id !== id);
      saveState();
      pushStateToGoogleSheets(false);
      renderSarprasManagerList();
      populateCoordinatorFilterSelect();
    }
	function renderCustomUserManagerList() {
      const box = document.getElementById('custom-user-manager-list');
      if (!box) return;
      const list = Array.isArray(appState.customUsers) ? appState.customUsers : [];
      if (list.length === 0) {
        box.innerHTML = `<div class="text-[11px] text-indigo-800/80 italic">Belum ada akun khusus Pimpinan / TU (saat ini memakai PIN default Waka Sarana).</div>`;
        return;
      }
      box.innerHTML = list.map(cu => `
        <div class="flex items-center justify-between p-2 rounded-xl bg-white border border-indigo-200">
          <div>
            <strong>${escapeHtml(cu.name)}</strong>
            ${cu.roleLabel ? `<span class="ml-1 px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-800 font-bold text-[10px]">${escapeHtml(cu.roleLabel)}</span>` : ''}
            • PIN: <span class="font-mono">${cu.password ? escapeHtml(cu.password) : '•••• (Server)'}</span>
          </div>
          <button type="button" onclick="deleteCustomUserMember('${escapeJsAttr(cu.id)}')" class="px-2 py-0.5 rounded bg-rose-100 text-rose-700 font-bold text-[10px]">Hapus</button>
        </div>
      `).join('');
    }

    function addNewCustomUser() {
      const name = document.getElementById('new-custom-user-name').value.trim();
      const roleLabel = document.getElementById('new-custom-user-role').value.trim() || 'Pimpinan / TU';
      const password = document.getElementById('new-custom-user-pass').value.trim() || '1234';
      if (!name) {
        showToast('Masukkan nama Pimpinan / TU terlebih dahulu.', 'warning');
        return;
      }
      if (!Array.isArray(appState.customUsers)) appState.customUsers = [];
      appState.customUsers.push({
        id: 'cu_' + Date.now(),
        name,
        roleLabel,
        password
      });
      document.getElementById('new-custom-user-name').value = '';
      document.getElementById('new-custom-user-role').value = '';
      saveState();
      pushStateToGoogleSheets(false);
      renderCustomUserManagerList();
      showToast('Akun Pimpinan / TU berhasil ditambahkan & disinkronkan ke Cloud!');
    }

    function deleteCustomUserMember(id) {
      appState.customUsers = (appState.customUsers || []).filter(u => String(u.id) !== String(id));
      saveState();
      pushStateToGoogleSheets(false);
      renderCustomUserManagerList();
      showToast('Akun Pimpinan / TU dihapus.');
    }
    function toggleMaskedPasswordReveal(btn) {
      const span = btn?.parentElement?.querySelector('[data-masked-pass]');
      if (!span) return;
      const isRevealed = span.dataset.revealed === '1';
      if (isRevealed) {
        span.textContent = '••••••';
        span.dataset.revealed = '0';
        btn.textContent = '👁️';
        btn.title = 'Tampilkan password';
      } else {
        span.textContent = span.dataset.maskedPass || '•••• (Server)';
        span.dataset.revealed = '1';
        btn.textContent = '🙈';
        btn.title = 'Sembunyikan password';
      }
    }

    function renderStaffManagerList() {
      const box = document.getElementById('staff-manager-list');
      if (!box) return;
      box.innerHTML = appState.staff.map(st => {
        const coord = (appState.sarpras || []).find(sp => sp.id === st.coordinatorId);
        const isAsn = isStaffExemptFromLocalAttendance(st);
        const hasPass = Boolean(st.password);
        return `
          <div class="flex flex-wrap items-center justify-between gap-2 p-2 rounded-xl bg-slate-50 border border-slate-200">
            <div class="flex items-center gap-2">
              <span class="w-3 h-3 rounded-full" style="background:${escapeHtml(st.color || '#64748b')}"></span>
              <div>
                <div class="flex items-center gap-1.5 font-extrabold text-slate-900">
                  <span>${escapeHtml(st.name)}</span>
                  <span class="px-1.5 py-0.2 rounded-full text-[9px] font-extrabold ${isAsn ? 'bg-indigo-100 text-indigo-800' : 'bg-slate-200 text-slate-700'}">${isAsn ? '🏛️ ASN' : 'Non-ASN'}</span>
                </div>
                <div class="text-[10px] text-slate-500">Koord: ${escapeHtml(coord ? coord.name : '-')} • Pass: <span class="font-mono" data-masked-pass="${escapeHtml(st.password || '')}" data-revealed="0">${hasPass ? '••••••' : '•••• (Server)'}</span>${hasPass ? ` <button type="button" onclick="toggleMaskedPasswordReveal(this)" class="ml-0.5 text-[10px] hover:opacity-75" title="Tampilkan password">👁️</button>` : ''}</div>
              </div>
            </div>
            <div class="flex items-center gap-1">
              <button type="button" onclick="toggleStaffEmploymentStatus('${escapeJsAttr(st.id)}')" class="px-2 py-1 rounded ${isAsn ? 'bg-indigo-600 text-white' : 'bg-slate-200 text-slate-700'} font-extrabold text-[10px]" title="Ubah status ASN / Non-ASN">${isAsn ? '🏛️ ASN' : 'Set ASN'}</button>
              <button type="button" onclick="copyPetugasDirectLink('${escapeJsAttr(st.id)}')" class="px-2 py-1 rounded bg-sky-100 text-sky-900 font-extrabold text-[10px]">🔗 Link HP</button>
              <button type="button" onclick="openEditStaffModal('${escapeJsAttr(st.id)}')" class="px-2 py-1 rounded bg-amber-100 text-amber-900 font-bold text-[10px]">✏️ Edit</button>
              <button type="button" onclick="deleteStaffMember('${escapeJsAttr(st.id)}')" class="px-2 py-1 rounded bg-rose-100 text-rose-700 font-bold text-[10px]">Hapus</button>
            </div>
          </div>
        `;
      }).join('');
    }

    function toggleStaffEmploymentStatus(staffId) {
      const st = getStaffById(staffId);
      if (!st) return;
      st.employmentStatus = isStaffExemptFromLocalAttendance(st) ? 'NON_ASN' : 'ASN';
      saveState();
      renderStaffManagerList();
      if (uiState.activeTab === 'recap') renderRecapView();
      if (uiState.activeTab === 'mobile') renderMobileView();
      showToast(`${st.name} diubah menjadi ${st.employmentStatus === 'ASN' ? '🏛️ ASN (Bebas Presensi di Aplikasi)' : '🧹 Non-ASN (Wajib Presensi di Aplikasi)'}.`);
    }

    function addNewStaff() {
      const name = document.getElementById('new-staff-name').value.trim();
      const coordinatorId = document.getElementById('new-staff-coord').value;
      const employmentStatus = document.getElementById('new-staff-empstatus')?.value || 'NON_ASN';
      const password = document.getElementById('new-staff-pass').value.trim() || '1234';
      const color = document.getElementById('new-staff-color').value || '#10b981';
      if (!name) return;
      appState.staff.push({ id: 'st_' + Date.now(), name, color, password, coordinatorId, employmentStatus, roleNote: '' });
      document.getElementById('new-staff-name').value = '';
      saveState();
      renderStaffManagerList();
      renderMap();
      showToast(`Petugas ${name} ditambahkan!`);
    }
function openEditStaffModal(staffId) {
      const st = getStaffById(staffId);
      if (!st) return;
      editingStaffMemberId = st.id;
      document.getElementById('edit-staff-name').value = st.name;
      const coordSel = document.getElementById('edit-staff-coord');
      coordSel.innerHTML = (appState.sarpras || []).map(sp => `<option value="${sp.id}">${escapeHtml(sp.name)}</option>`).join('');
      coordSel.value = st.coordinatorId || '';
      const empSel = document.getElementById('edit-staff-empstatus');
      if (empSel) empSel.value = st.employmentStatus || 'NON_ASN';
      const passInput = document.getElementById('edit-staff-pass');
      passInput.value = '';
      passInput.placeholder = 'Kosongkan jika password tetap';
      document.getElementById('edit-staff-color').value = st.color || '#10b981';
      document.getElementById('edit-staff-modal').classList.remove('hidden');
    }

    function closeEditStaffModal() {
      document.getElementById('edit-staff-modal').classList.add('hidden');
    }

    function saveEditedStaffMember() {
      const st = getStaffById(editingStaffMemberId);
      if (!st) return;
      st.name = document.getElementById('edit-staff-name').value.trim() || st.name;
      st.coordinatorId = document.getElementById('edit-staff-coord').value;
      const empSel = document.getElementById('edit-staff-empstatus');
      if (empSel) st.employmentStatus = empSel.value || 'NON_ASN';
      const newPass = document.getElementById('edit-staff-pass').value.trim();
      if (newPass) {
        st.password = newPass;
      } else {
        delete st.password;
      }
      st.color = document.getElementById('edit-staff-color').value;
      saveState();
      closeEditStaffModal();
      renderStaffManagerList();
      renderMap();
      showToast('Data petugas berhasil diperbarui!');
    }

    function deleteStaffMember(staffId) {
      appState.staff = appState.staff.filter(s => s.id !== staffId);
      saveState();
      renderStaffManagerList();
      renderMap();
    }

    function copyPetugasDirectLink(staffId) {
      const url = new URL(window.location.href.split('?')[0]);
      url.searchParams.set('petugas', staffId);
      if (cloudConfig.webAppUrl) url.searchParams.set('api', cloudConfig.webAppUrl);
      if (cloudConfig.apiToken) url.searchParams.set('token', cloudConfig.apiToken);
      navigator.clipboard?.writeText(url.toString());
      showToast('🔗 Link HP khusus petugas (lengkap dengan token) berhasil disalin!');
    }

    function openSelfChangePasswordModal() {
      document.getElementById('self-old-pass').value = '';
      document.getElementById('self-new-pass').value = '';
      document.getElementById('self-password-modal').classList.remove('hidden');
    }

    function closeSelfChangePasswordModal() {
      document.getElementById('self-password-modal').classList.add('hidden');
    }

    async function submitSelfPasswordChange() {
      const oldP = document.getElementById('self-old-pass').value.trim();
      const newP = document.getElementById('self-new-pass').value.trim();
      if (!oldP) {
        showToast('Masukkan password lama Anda.', 'warning');
        return;
      }
      if (newP.length < 4) {
        showToast('Password baru minimal 4 karakter.', 'warning');
        return;
      }
      if (!cloudConfig.webAppUrl) {
        showToast('URL Server (Web App) belum diatur.', 'error');
        return;
      }

      const targetId =
        authState.role === 'PETUGAS' ? authState.staffId :
        authState.role === 'STAFF' ? authState.sarprasId :
        authState.role === 'CUSTOM_USER' ? authState.customUserId : '';

      try {
        const res = await fetch(cloudConfig.webAppUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({
            action: 'changePassword',
            token: cloudConfig.apiToken || '',
            role: authState.role,
            targetId: targetId || '',
            oldPassword: oldP,
            newPassword: newP
          })
        });
        const json = await res.json();
        if (!json || !json.ok) {
          showToast(json?.error || 'Password lama tidak cocok.', 'error');
          return;
        }
        closeSelfChangePasswordModal();
        showToast('🔑 Password login Anda berhasil diubah di server!');
      } catch (err) {
        showToast('Gagal terhubung ke server. Coba lagi saat sinyal stabil.', 'error');
      }
    }
function openPetugasPrintModal() {
      const today = getTodayISO();
      const startEl = document.getElementById('petugas-print-start');
      const endEl = document.getElementById('petugas-print-end');
      if (startEl) startEl.value = today;
      if (endEl) endEl.value = today;
      document.getElementById('petugas-print-period').value = 'TODAY';
      document.getElementById('petugas-print-custom-range')?.classList.add('hidden');
      document.getElementById('petugas-print-modal')?.classList.remove('hidden');
    }

    function closePetugasPrintModal() {
      document.getElementById('petugas-print-modal')?.classList.add('hidden');
    }

    function togglePetugasPrintCustomDates() {
      const mode = document.getElementById('petugas-print-period')?.value;
      const box = document.getElementById('petugas-print-custom-range');
      if (box) box.classList.toggle('hidden', mode !== 'CUSTOM');
    }

    function executePetugasSelfPrint() {
      const st = getStaffById(authState.staffId);
      if (!st) {
        showToast('Data akun petugas tidak ditemukan.', 'error');
        return;
      }

      const mode = document.getElementById('petugas-print-period')?.value || 'TODAY';
      const includePhotos = Boolean(document.getElementById('petugas-print-with-photos')?.checked);
      const todayIso = getTodayISO();

      let startDate = todayIso;
      let endDate = todayIso;
      let periodTitle = `Harian • Tanggal: ${formatIndonesianDateWithDay(todayIso)}`;

      if (mode === 'WEEK') {
        const d = new Date(Date.now() - 6 * 86400000);
        startDate = normalizeISODate(d);
        periodTitle = `Mingguan • Periode: ${formatIndonesianDateWithDay(startDate)} s/d ${formatIndonesianDateWithDay(endDate)}`;
      } else if (mode === 'MONTH') {
        startDate = todayIso.slice(0, 7) + '-01';
        periodTitle = `Bulanan • Periode: ${formatIndonesianDateWithDay(startDate)} s/d ${formatIndonesianDateWithDay(endDate)}`;
      } else if (mode === 'CUSTOM') {
        startDate = document.getElementById('petugas-print-start')?.value || todayIso;
        endDate = document.getElementById('petugas-print-end')?.value || todayIso;
        if (startDate > endDate) {
          const tmp = startDate; startDate = endDate; endDate = tmp;
        }
        periodTitle = startDate === endDate
          ? `Harian • Tanggal: ${formatIndonesianDateWithDay(startDate)}`
          : `Periode: ${formatIndonesianDateWithDay(startDate)} s/d ${formatIndonesianDateWithDay(endDate)}`;
      }

      const inRange = (rawDate) => {
        const iso = normalizeISODate(rawDate);
        return iso && iso >= startDate && iso <= endDate;
      };

      const coord = (appState.sarpras || []).find(sp => String(sp.id) === String(st.coordinatorId));
      const myZones = (appState.zones || []).filter(z => String(z.staffId) === String(st.id));
      const myLogs = (appState.cleaningLogs || [])
        .filter(l => String(l.staffId) === String(st.id) && inRange(l.date || l.createdAt))
        .sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')) || String(a.completedAt || a.startedAt || '').localeCompare(String(b.completedAt || b.startedAt || '')));

      const myAtts = (appState.attendanceLogs || [])
        .filter(a => String(a.staffId) === String(st.id) && inRange(a.date));

      const myIssues = (appState.issues || [])
        .filter(iss => (String(iss.staffId) === String(st.id) || myZones.some(z => String(z.id) === String(iss.zoneId))) && inRange(iss.date || iss.createdAt));

      const mySupplies = (appState.supplyRequests || [])
        .filter(req => String(req.staffId) === String(st.id) && inRange(req.date || req.createdAt));

      const completedLogs = myLogs.filter(l => {
        const s = String(l.status || '').toUpperCase();
        return s === 'CLEAN' || s === 'DONE' || s === 'SELESAI' || s === 'BERSIH' || Boolean(l.afterPhoto);
      });

      const totalTarget = mode === 'TODAY' ? Math.max(myZones.length, myLogs.length) : myLogs.length;
      const pct = totalTarget > 0 ? Math.min(100, Math.round((completedLogs.length / totalTarget) * 100)) : 0;

      const isAsn = isStaffExemptFromLocalAttendance(st);
      let attSummaryText = isAsn ? 'ASN / PPPK (Presensi Pusat)' : 'Belum Tercatat';
      if (!isAsn && myAtts.length > 0) {
        if (startDate === endDate) {
          const a = myAtts[0];
          const inT = a.checkIn || a.inTime || a.timeIn || '-';
          const outT = a.checkOut || a.outTime || a.timeOut || '-';
          attSummaryText = `${escapeHtml(a.status || 'HADIR')} (Masuk: ${escapeHtml(inT)} • Pulang: ${escapeHtml(outT)})`;
        } else {
          const hadirCount = myAtts.filter(a => String(a.status || 'HADIR').toUpperCase().includes('HADIR')).length;
          attSummaryText = `${hadirCount} Hari Hadir dari ${myAtts.length} Catatan`;
        }
      }

      const workStart = (appState.workSchedule?.defaultStart || '06:30:00').slice(0, 5);
      const workEnd = (appState.workSchedule?.defaultEnd || '15:00:00').slice(0, 5);
      const wakaName = appState.wakaProfile?.name || OFFICIAL_LEADERSHIP_2026.wakaName;
      const nowWib = typeof getWibParts === 'function' ? `${getWibParts().isoDate} ${getWibParts().hm} WIB` : todayIso;

      const rowsHtml = myLogs.length === 0
        ? `<tr><td colspan="${includePhotos ? 6 : 5}" style="padding:12px;text-align:center;color:#64748b;">Belum ada catatan log kebersihan pada periode ini.</td></tr>`
        : myLogs.map((log, idx) => {
            const zObj = (appState.zones || []).find(z => String(z.id) === String(log.zoneId));
            const zoneLabel = log.zoneName || zObj?.name || 'Area Tugas';
            const jamLabel = (log.completedAt || log.startedAt || log.time || '-').toString().slice(0, 5);
            const tglShort = normalizeISODate(log.date || '').slice(5);
            const timeCol = startDate === endDate ? jamLabel : `${tglShort}<br/><span style="color:#64748b;font-size:9px;">${jamLabel}</span>`;
            const uraian = log.note || log.notes || log.activity || 'Pembersihan rutin, sapu, pel & perapian area';
            const isDone = String(log.status || '').toUpperCase().match(/CLEAN|DONE|SELESAI|BERSIH/) || Boolean(log.afterPhoto);
            const beforeImg = log.beforePhoto
              ? `<img src="${escapeHtml(log.beforePhoto)}" style="width:58px;height:40px;object-fit:cover;border:1px solid #cbd5e1;border-radius:3px;" />`
              : `<span style="font-size:9px;color:#94a3b8;">-</span>`;
            const afterImg = log.afterPhoto
              ? `<img src="${escapeHtml(log.afterPhoto)}" style="width:58px;height:40px;object-fit:cover;border:1px solid #cbd5e1;border-radius:3px;" />`
              : `<span style="font-size:9px;color:#94a3b8;">-</span>`;

            return `
              <tr>
                <td style="border:1px solid #94a3b8;padding:5px;text-align:center;">${idx + 1}</td>
                <td style="border:1px solid #94a3b8;padding:5px;text-align:center;font-weight:700;">${timeCol}</td>
                <td style="border:1px solid #94a3b8;padding:5px;font-weight:700;">${escapeHtml(zoneLabel)}</td>
                <td style="border:1px solid #94a3b8;padding:5px;">${escapeHtml(uraian)}</td>
                ${includePhotos ? `<td style="border:1px solid #94a3b8;padding:4px;text-align:center;"><div style="display:flex;gap:4px;justify-content:center;">${beforeImg}${afterImg}</div></td>` : ''}
                <td style="border:1px solid #94a3b8;padding:5px;text-align:center;font-weight:800;color:${isDone ? '#065f46' : '#b45309'};">${isDone ? '✓ SELESAI' : 'PROSES'}</td>
              </tr>
            `;
          }).join('');

      const issuesAndSuppliesHtml = (myIssues.length === 0 && mySupplies.length === 0)
        ? `<div style="font-size:10px;color:#475569;">Tidak ada temuan kerusakan sarpras maupun pengajuan logistik pada periode ini.</div>`
        : [
            ...myIssues.map((iss, i) => `<div><strong>${i + 1}. Temuan Kendala:</strong> ${escapeHtml(iss.description || iss.title || iss.note || 'Kerusakan fasilitas')} — <em>(Status: ${escapeHtml(iss.status || 'Dilaporkan')})</em></div>`),
            ...mySupplies.map((req, i) => `<div><strong>${myIssues.length + i + 1}. Kebutuhan Bahan/Alat:</strong> ${escapeHtml(req.itemName || req.items || req.note || 'Perlengkapan kebersihan')} — <em>(Status: ${escapeHtml(req.status || 'Diajukan')})</em></div>`)
          ].join('');

      const dsPetugas = getDocSettings();
      const container = document.getElementById('print-petugas-container');
      container.innerHTML = `
        <style id="print-petugas-page-style">
          @page { size: A4 portrait; margin: 12mm; }
        </style>
        <div style="max-width:780px;margin:0 auto;padding:8px;font-family:'Times New Roman',Georgia,serif;color:#0f172a;font-size:11px;line-height:1.4;">
          <div style="display:flex;align-items:center;justify-content:center;gap:12px;border-bottom:3px double #0f172a;padding-bottom:8px;margin-bottom:10px;text-align:center;">
            ${(dsPetugas.showLogoInHeader && dsPetugas.schoolLogo) ? `<img src="${escapeHtml(dsPetugas.schoolLogo)}" alt="Logo" style="width:58px;height:58px;object-fit:contain;flex-shrink:0;" />` : ''}
            <div>
              <div style="font-size:11.5px;font-weight:700;letter-spacing:0.4px;">${escapeHtml(dsPetugas.govLine)}</div>
              <div style="font-size:11.5px;font-weight:700;">${escapeHtml(dsPetugas.deptLine)}</div>
              <div style="font-size:16px;font-weight:800;margin-top:2px;">${escapeHtml(dsPetugas.schoolName)}</div>
              <div style="font-size:9.5px;color:#334155;">${escapeHtml(dsPetugas.addressLine)}${dsPetugas.phone ? ` • Telp. ${escapeHtml(dsPetugas.phone)}` : ''}${dsPetugas.website ? ` • Website: ${escapeHtml(dsPetugas.website)}` : ''}</div>
            </div>
          </div>

          <div style="text-align:center;margin-bottom:10px;">
            <div style="font-size:13px;font-weight:800;text-transform:uppercase;">LAPORAN MANDIRI PELAKSANAAN TUGAS KEBERSIHAN & PEMELIHARAAN SARPRAS</div>
            <div style="font-size:11px;font-weight:700;">${escapeHtml(dsPetugas.footerNote)}</div>
            <div style="font-size:10.5px;margin-top:2px;">${periodTitle}</div>
          </div>

          <table style="width:100%;border-collapse:collapse;margin-bottom:10px;font-size:10.5px;">
            <tr>
              <td style="width:52%;vertical-align:top;padding-right:8px;">
                <div><strong>Nama Petugas:</strong> ${escapeHtml(st.name)}</div>
                <div><strong>Status Kepegawaian:</strong> ${isAsn ? 'ASN / PPPK' : 'Non-ASN'}</div>
                <div><strong>Area Utama:</strong> ${escapeHtml(st.roleNote || `${myZones.length} Zona Terdaftar`)}</div>
              </td>
              <td style="width:48%;vertical-align:top;">
                <div><strong>Koordinator Lapangan:</strong> ${escapeHtml(coord?.name || OFFICIAL_LEADERSHIP_2026.pjName)}</div>
                <div><strong>Jam Kerja:</strong> ${workStart} - ${workEnd} WIB</div>
                <div><strong>Status Presensi:</strong> ${attSummaryText}</div>
              </td>
            </tr>
          </table>

          <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:12px;text-align:center;font-family:sans-serif;">
            <div style="border:1px solid #94a3b8;border-radius:6px;padding:6px;">
              <div style="font-size:9px;color:#475569;">Total Zona Tugas</div>
              <div style="font-size:12px;font-weight:800;">${myZones.length} Area</div>
            </div>
            <div style="border:1px solid #94a3b8;border-radius:6px;padding:6px;">
              <div style="font-size:9px;color:#475569;">Selesai Bersih</div>
              <div style="font-size:12px;font-weight:800;">${completedLogs.length} / ${totalTarget} (${pct}%)</div>
            </div>
            <div style="border:1px solid #94a3b8;border-radius:6px;padding:6px;">
              <div style="font-size:9px;color:#475569;">Kondisi Umum</div>
              <div style="font-size:12px;font-weight:800;">${pct >= 80 ? 'Bersih & Terawat' : 'Dalam Pengerjaan'}</div>
            </div>
            <div style="border:1px solid #94a3b8;border-radius:6px;padding:6px;">
              <div style="font-size:9px;color:#475569;">Temuan Kendala</div>
              <div style="font-size:12px;font-weight:800;">${myIssues.length} Laporan</div>
            </div>
          </div>

          <div style="font-weight:800;font-size:11px;margin-bottom:4px;font-family:sans-serif;">TABEL CAPAIAN DAN BUKTI PELAKSANAAN TUGAS</div>
          <table style="width:100%;border-collapse:collapse;font-size:10px;margin-bottom:12px;">
            <thead>
              <tr style="background:#f1f5f9;">
                <th style="border:1px solid #94a3b8;padding:5px;width:28px;">No</th>
                <th style="border:1px solid #94a3b8;padding:5px;width:54px;">Jam</th>
                <th style="border:1px solid #94a3b8;padding:5px;width:24%;">Nama Ruangan / Zona</th>
                <th style="border:1px solid #94a3b8;padding:5px;">Uraian Pekerjaan</th>
                ${includePhotos ? `<th style="border:1px solid #94a3b8;padding:5px;width:132px;">Bukti Foto (Sebelum vs Sesudah)</th>` : ''}
                <th style="border:1px solid #94a3b8;padding:5px;width:68px;">Status</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>

          <div style="font-weight:800;font-size:11px;margin-bottom:4px;font-family:sans-serif;">TEMUAN KENDALA & KEBUTUHAN LOGISTIK</div>
          <div style="border:1px solid #94a3b8;border-radius:6px;padding:8px;font-size:10px;margin-bottom:14px;">
            ${issuesAndSuppliesHtml}
          </div>

          <table style="width:100%;text-align:center;font-size:10.5px;margin-top:8px;">
            <tr>
              <td style="width:33%;vertical-align:top;">
                <div>Mengetahui,<br/><strong>${escapeHtml(dsPetugas.kepsekTitle)}</strong></div>
                <div style="height:50px;display:flex;align-items:center;justify-content:center;">${(dsPetugas.showSignatureImages && dsPetugas.kepsekSignature) ? `<img src="${escapeHtml(dsPetugas.kepsekSignature)}" alt="TTD" style="max-height:48px;max-width:130px;object-fit:contain;" />` : ''}</div>
                <div><strong style="text-decoration:underline;">${escapeHtml(dsPetugas.kepsekName)}</strong><br/>NIP. ${escapeHtml(dsPetugas.kepsekNip)}</div>
              </td>
              <td style="width:34%;vertical-align:top;">
                <div>Pemeriksa / Koordinator,<br/><strong>${escapeHtml(dsPetugas.pjTitle)}</strong></div>
                <div style="height:50px;display:flex;align-items:center;justify-content:center;">${(dsPetugas.showSignatureImages && dsPetugas.pjSignature) ? `<img src="${escapeHtml(dsPetugas.pjSignature)}" alt="TTD" style="max-height:48px;max-width:130px;object-fit:contain;" />` : ''}</div>
                <div><strong style="text-decoration:underline;">${escapeHtml(dsPetugas.pjName)}</strong><br/>NIP. ${escapeHtml(dsPetugas.pjNip)}</div>
              </td>
              <td style="width:33%;vertical-align:top;">
                <div>${escapeHtml(dsPetugas.cityLabel)}, ${formatIndonesianDateWithDay(todayIso).split(', ')[1] || todayIso}<br/><strong>${escapeHtml(dsPetugas.wakaTitle)}</strong></div>
                <div style="height:50px;display:flex;align-items:center;justify-content:center;">${(dsPetugas.showSignatureImages && dsPetugas.wakaSignature) ? `<img src="${escapeHtml(dsPetugas.wakaSignature)}" alt="TTD" style="max-height:48px;max-width:130px;object-fit:contain;" />` : ''}</div>
                <div><strong style="text-decoration:underline;">${escapeHtml(dsPetugas.wakaName)}</strong><br/>NIP. ${escapeHtml(dsPetugas.wakaNip)}</div>
              </td>
            </tr>
            <tr>
              <td colspan="3" style="padding-top:14px;">
                <div>Pelapor / Petugas Kebersihan,</div>
                <div style="height:42px;"></div>
                <div><strong style="text-decoration:underline;">${escapeHtml(st.name)}</strong></div>
              </td>
            </tr>
          </table>

          <div style="text-align:center;font-size:9px;color:#64748b;margin-top:14px;border-top:1px solid #e2e8f0;padding-top:4px;">
            Dokumen hasil cetakan mandiri ${escapeHtml(dsPetugas.footerNote)} v${APP_VERSION} • Tanggal Cetak: ${nowWib}
          </div>
        </div>
      `;

      closePetugasPrintModal();
      document.getElementById('print-report-container')?.classList.add('hidden');
      document.getElementById('print-map-container')?.classList.add('hidden');
      container.classList.remove('hidden');

      let isPrintCleaned = false;
      const cleanupPrint = () => {
        if (isPrintCleaned) return;
        isPrintCleaned = true;
        container.classList.add('hidden');
        container.innerHTML = '';
        window.removeEventListener('afterprint', cleanupPrint);
      };
      window.addEventListener('afterprint', cleanupPrint);

      setTimeout(() => {
        window.print();
        setTimeout(cleanupPrint, 2000);
      }, 300);
    }
   // =========================================================================
    // JAM REAL-TIME WIB & INISIALISASI APLIKASI
    // =========================================================================
    function getMobileAttendanceRenderSignature() {
      if (typeof authState === 'undefined' || !authState.loggedIn || authState.role !== 'PETUGAS') return '';
      const st = getStaffById(authState.staffId);
      if (!st) return '';
      const todayIso = getTodayISO();
      const nowHm = typeof getSafeWibHM === 'function' ? getSafeWibHM() : getCurrentTimeHM();
      const shift = typeof getStaffWorkShift === 'function' ? getStaffWorkShift(st.id) : { start: '06:30:00', end: '15:00:00' };
      const isAsn = isStaffExemptFromLocalAttendance(st) ? '1' : '0';
      const att = (appState.attendanceLogs || []).find(a =>
        String(a.staffId) === String(st.id) && normalizeISODate(a.date) === todayIso
      );
      const el = att?.earlyLeave || null;
      const myEarlyKey = (appState.attendanceLogs || [])
        .filter(a => a && String(a.staffId) === String(st.id) && a.earlyLeave)
        .map(a => `${a.id}:${a.earlyLeave?.approvalStatus || ''}:${a.checkOut || ''}:${a._updatedAt || 0}`)
        .join(',');

      return [
        st.id,
        todayIso,
        nowHm,
        isAsn,
        shift?.start || '',
        shift?.end || '',
        att ? `${att.id}|${att.status}|${att.approvalStatus}|${att.checkIn}|${att.checkOut}|${att.isLate}|${att.lateMinutes}|${att.reason}|${att.note}|${att._updatedAt || 0}` : 'NONE',
        el ? `${el.approvalStatus}|${el.requestedAt || el.requestedTime || ''}|${el.reviewedAt || ''}|${el.reviewedBy || ''}` : 'NO_EL',
        myEarlyKey
      ].join('##');
    }

    function startLiveClock() {
      const update = () => {
        const el = document.getElementById('mob-live-datetime');
        const pubEl = document.getElementById('pub-live-datetime');
        const todayIso = getTodayISO();
        const label = formatIndonesianDateWithDay(todayIso);
        const hms = getCurrentTimeHMS();
        if (el) {
          el.textContent = `${label.toUpperCase()} | ${hms} WIB`;
        }
        if (pubEl) {
          pubEl.textContent = `${label} • ${hms} WIB`;
        }
        // Render ulang kartu presensi HP hanya jika menit WIB / status shift / data presensi berubah
        if (typeof authState !== 'undefined' && authState.loggedIn && authState.role === 'PETUGAS') {
          const sig = getMobileAttendanceRenderSignature();
          if (sig && sig !== window._lastMobileAttRenderSig) {
            window._lastMobileAttRenderSig = sig;
            if (typeof renderMobileAttendanceCard === 'function') {
              renderMobileAttendanceCard();
            } else if (typeof updatePetugasEarlyLeaveButtonState === 'function') {
              updatePetugasEarlyLeaveButtonState();
            }
          }
        }
      };
      update();
      setInterval(update, 1000);
      setInterval(() => syncTrustedServerTime(false), 180000);
    }

    function getStrictFreshGpsPosition() {
      return new Promise((resolve, reject) => {
        if (!navigator.geolocation) {
          reject(new Error('Perangkat ini tidak mendukung GPS.'));
          return;
        }
        navigator.geolocation.getCurrentPosition(
          pos => {
            resolve({
              lat: pos.coords.latitude,
              lng: pos.coords.longitude,
              accuracy: pos.coords.accuracy || 999
            });
          },
          err => {
            if (err.code === 1) reject(new Error('Izin lokasi/GPS ditolak! Aktifkan izin lokasi browser terlebih dahulu.'));
            else if (err.code === 2) reject(new Error('GPS tidak aktif atau sinyal lokasi tidak ditemukan. Nyalakan GPS HP Anda!'));
            else reject(new Error('Gagal membaca lokasi GPS (waktu habis). Pindah ke area terbuka dan coba lagi.'));
          },
          { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
        );
      });
    }

    function getSafeWibHM() {
      try {
        if (typeof getWibParts === 'function') {
          const p = getWibParts();
          if (p && p.hm) return String(p.hm).replace('.', ':').slice(0, 5);
        }
        if (typeof getCurrentTimeHM === 'function') {
          return String(getCurrentTimeHM()).replace('.', ':').slice(0, 5);
        }
      } catch (e) {}
      const offset = typeof serverTimeOffsetMs === 'number' ? serverTimeOffsetMs : 0;
      return new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Jakarta',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      }).format(new Date(Date.now() + offset)).replace('.', ':').slice(0, 5);
    }

    if (typeof window.getCurrentTimeHM !== 'function') {
      window.getCurrentTimeHM = () => getSafeWibHM();
    }
    if (typeof window.persistAppStateSafely !== 'function') {
      window.persistAppStateSafely = () => { if (typeof saveState === 'function') saveState(); };
    }

    function getTodayPetugasAttendanceRecord() {
      const todayIso = typeof getTodayISO === 'function'
        ? getTodayISO()
        : new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date());

      return (appState.attendanceLogs || []).find(a => {
        if (!a || String(a.staffId) !== String(authState.staffId)) return false;
        const d = typeof normalizeISODate === 'function'
          ? normalizeISODate(a.date)
          : String(a.date || '').slice(0, 10);
        return d === todayIso;
      }) || null;
    }

    function ensureEarlyLeaveButtonMounted() {
      let btn = document.getElementById('btn-petugas-early-leave');

      // Jika tombol sudah terpasang di kotak yang sedang tampil di layar, pakai langsung
      if (btn && btn.parentElement && btn.parentElement.offsetParent !== null) {
        return btn;
      }

      // Cari tombol Absen Masuk / Absen Pulang yang sedang tampil di layar HP Petugas
      const visibleButtons = Array.from(document.querySelectorAll('button')).filter(
        b => b.id !== 'btn-petugas-early-leave' && b.offsetParent !== null
      );
      const anchorBtn = visibleButtons.find(b => {
        const txt = (b.textContent || '').toLowerCase();
        const oc = (b.getAttribute('onclick') || '').toLowerCase();
        return txt.includes('absen pulang') || txt.includes('check-out') ||
               txt.includes('absen masuk') || txt.includes('check-in') ||
               oc.includes('check_out') || oc.includes('check_in') ||
               oc.includes('submitstrictattendance') || oc.includes('attendance');
      });

      if (!anchorBtn || !anchorBtn.parentElement) return btn || null;

      const parent = anchorBtn.parentElement;
      const targetAfter = (parent.className || '').includes('grid') ? parent : anchorBtn;

      if (!btn) {
        btn = document.createElement('button');
        btn.type = 'button';
        btn.id = 'btn-petugas-early-leave';
      }
      targetAfter.insertAdjacentElement('afterend', btn);
      return btn;
    }

    function formatWibStampShort(val) {
      if (!val) return '-';
      const s = String(val).trim();
      return s.length >= 16 ? `${s.slice(0, 10)} • ${s.slice(11, 16)} WIB` : `${s.slice(0, 5)} WIB`;
    }

    async function handleEarlyLeaveButtonClick() {
      if (authState.role !== 'PETUGAS') {
        showToast('Fitur ini hanya untuk akun Petugas.', 'warning');
        return;
      }
      if (isAttendanceRequestInFlight) {
        showToast('⏳ Sedang memproses presensi, mohon tunggu...', 'warning');
        return;
      }
      const rec = getTodayPetugasAttendanceRecord();
      const checkInVal = rec && (rec.checkIn || rec.inTime || rec.timeIn || rec.checkInTime);
      const checkOutVal = rec && (rec.checkOut || rec.outTime || rec.timeOut || rec.checkOutTime);
      const shift = typeof getStaffWorkShift === 'function'
        ? getStaffWorkShift(authState.staffId)
        : { end: appState.workSchedule?.defaultEnd || '15:00:00' };
      const endHm = String(shift?.end || appState.workSchedule?.defaultEnd || '15:00:00').slice(0, 5);
      const nowHm = getSafeWibHM();

      if (!checkInVal) {
        showToast('⚠️ Anda belum Absen Masuk hari ini. Lakukan Absen Masuk terlebih dahulu.', 'warning');
        return;
      }
      if (rec.earlyLeave && rec.earlyLeave.approvalStatus === 'DISETUJUI' && !checkOutVal) {
        // Izin sudah di-ACC -> langsung jalankan Absen Pulang untuk mencatat jam keluar aktual
        isAttendanceRequestInFlight = true;
        try {
          await submitStrictAttendance('CHECK_OUT');
        } finally {
          isAttendanceRequestInFlight = false;
        }
        return;
      }
      if (rec.earlyLeave && rec.earlyLeave.approvalStatus === 'PENDING') {
        showToast('⏳ Pengajuan pulang cepat Anda sedang menunggu persetujuan Wakasek / Koordinator.', 'warning');
        return;
      }
      if (checkOutVal) {
        showToast('✅ Kepulangan hari ini sudah tercatat.', 'success');
        return;
      }
      if (nowHm >= endHm) {
        showToast(`⏰ Sudah masuk jam pulang (${endHm} WIB). Gunakan tombol Absen Pulang biasa.`, 'warning');
        return;
      }
      if (typeof openEarlyLeaveModal === 'function') {
        openEarlyLeaveModal();
      }
    }

    function renderPetugasEarlyLeaveRecapCard(anchorBtn) {
      if (!anchorBtn || !anchorBtn.parentElement) return;
      let box = document.getElementById('petugas-early-leave-recap-card');
      if (!box) {
        box = document.createElement('div');
        box.id = 'petugas-early-leave-recap-card';
        box.className = 'mt-2.5';
        anchorBtn.insertAdjacentElement('afterend', box);
      }

      const myEarlyLogs = (appState.attendanceLogs || [])
        .filter(a => a && String(a.staffId) === String(authState.staffId) && a.earlyLeave)
        .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')))
        .slice(0, 5);

      if (myEarlyLogs.length === 0) {
        if (box._lastRenderedHtml !== '') {
          box.innerHTML = '';
          box._lastRenderedHtml = '';
        }
        return;
      }

      const nextHtml = `
        <div class="p-3 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-[11px]">
          <div class="flex items-center justify-between">
            <span class="font-extrabold text-slate-800">📋 Rekap Izin Pulang Cepat Saya</span>
            <span class="text-[10px] text-slate-500">${myEarlyLogs.length} catatan terbaru</span>
          </div>
          ${myEarlyLogs.map(a => {
            const el = a.earlyLeave || {};
            const stCode = el.approvalStatus || 'PENDING';
            const reasonLabel = (typeof EARLY_LEAVE_REASON_LABELS !== 'undefined' && EARLY_LEAVE_REASON_LABELS[el.reasonCode]) || el.reasonCode || 'Izin';
            const isCounted = a.attendanceCounted !== false && Boolean(a.checkIn);

            let badgeHtml = `<span class="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 font-extrabold text-[10px]">⏳ Menunggu ACC</span>`;
            if (stCode === 'DISETUJUI' && a.checkOut) {
              badgeHtml = `<span class="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-extrabold text-[10px]">✅ ACC • Selesai Pulang</span>`;
            } else if (stCode === 'DISETUJUI' && !a.checkOut) {
              badgeHtml = `<span class="px-2 py-0.5 rounded-full bg-sky-100 text-sky-800 font-extrabold text-[10px]">🔓 Di-ACC • Silakan Tap Pulang</span>`;
            } else if (stCode === 'DITOLAK') {
              badgeHtml = `<span class="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 font-extrabold text-[10px]">❌ Ditolak</span>`;
            }

            return `
              <div class="p-2.5 rounded-xl bg-white border border-slate-200 space-y-1">
                <div class="flex items-center justify-between gap-1">
                  <strong class="text-slate-900">${escapeHtml(normalizeISODate(a.date))} • ${escapeHtml(reasonLabel)}</strong>
                  ${badgeHtml}
                </div>
                <div class="grid grid-cols-2 gap-x-2 gap-y-0.5 text-[10px] text-slate-600 pt-1">
                  <div>🕒 <strong>Masuk:</strong> ${escapeHtml(a.checkIn || '-')} WIB</div>
                  <div>📤 <strong>Mengajukan:</strong> ${escapeHtml(formatWibStampShort(el.requestedAt || el.requestedTime))}</div>
                  <div>✔️ <strong>Di-ACC/Review:</strong> ${el.reviewedAt ? `${escapeHtml(formatWibStampShort(el.reviewedAt))} (${escapeHtml(el.reviewedBy || '-')})` : 'Belum diproses'}</div>
                  <div>🚪 <strong>Jam Pulang:</strong> ${a.checkOut ? `<strong class="text-emerald-700">${escapeHtml(a.checkOut)} WIB</strong>` : '<span class="text-amber-700 font-bold">Belum tap pulang</span>'}</div>
                </div>
                <div class="pt-1 border-t border-slate-100 flex items-center justify-between text-[10px]">
                  <span class="text-slate-500">Status Kehadiran:</span>
                  <strong class="${isCounted ? 'text-emerald-700' : 'text-rose-700'}">
                    ${stCode === 'DISETUJUI' && a.checkOut
                      ? '✅ Dihitung HADIR (Izin ACC)'
                      : (stCode === 'DITOLAK'
                        ? '📋 Lanjut Jam Kerja Reguler'
                        : '⏳ Menunggu Proses Selesai')}
                  </strong>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `;
      if (box._lastRenderedHtml !== nextHtml) {
        box.innerHTML = nextHtml;
        box._lastRenderedHtml = nextHtml;
      }
    }

    function updatePetugasEarlyLeaveButtonState() {
      const isPetugas = typeof authState !== 'undefined' && authState.loggedIn && authState.role === 'PETUGAS';
      const existing = document.getElementById('btn-petugas-early-leave');
      const existingRecap = document.getElementById('petugas-early-leave-recap-card');
      if (!isPetugas) {
        if (existing) existing.classList.add('hidden');
        if (existingRecap) existingRecap.innerHTML = '';
        return;
      }

      const btn = ensureEarlyLeaveButtonMounted();
      if (!btn) return;

      btn.onclick = () => handleEarlyLeaveButtonClick();

      const rec = getTodayPetugasAttendanceRecord();
      const checkInVal = rec && (rec.checkIn || rec.inTime || rec.timeIn || rec.checkInTime);
      const checkOutVal = rec && (rec.checkOut || rec.outTime || rec.timeOut || rec.checkOutTime);
      const shift = typeof getStaffWorkShift === 'function'
        ? getStaffWorkShift(authState.staffId)
        : { end: appState.workSchedule?.defaultEnd || '15:00:00' };
      const endHm = String(shift?.end || appState.workSchedule?.defaultEnd || '15:00:00').slice(0, 5);
      const nowHm = getSafeWibHM();
      const el = rec?.earlyLeave;

      btn.classList.remove('hidden');

      if (el && el.approvalStatus === 'PENDING') {
        btn.className = 'w-full mt-2 py-2.5 px-3 rounded-xl bg-amber-100 border border-amber-400 text-amber-950 font-extrabold text-xs';
        btn.textContent = `⏳ Menunggu ACC Wakasek (Diajukan ${formatWibStampShort(el.requestedAt || el.requestedTime)})`;
      } else if (el && el.approvalStatus === 'DISETUJUI' && !checkOutVal) {
        btn.className = 'w-full mt-2 py-3 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs shadow-md animate-pulse';
        btn.textContent = '🚪 Izin Di-ACC! Klik untuk Absen Pulang Sekarang';
      } else if (el && el.approvalStatus === 'DISETUJUI' && checkOutVal) {
        btn.className = 'w-full mt-2 py-2.5 px-3 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-800 font-extrabold text-xs';
        btn.textContent = `✅ Pulang Izin ACC (${checkOutVal} WIB) • Kehadiran Dihitung HADIR`;
      } else if (el && el.approvalStatus === 'DITOLAK' && !checkOutVal) {
        btn.className = 'w-full mt-2 py-2.5 px-3 rounded-xl bg-rose-50 border border-rose-300 text-rose-800 font-bold text-xs';
        btn.textContent = '❌ Ajuan Pulang Cepat Ditolak — Lanjutkan Kerja s/d Jam Pulang Reguler';
      } else if (checkInVal && !checkOutVal && nowHm < endHm) {
        btn.className = 'w-full mt-2 py-2.5 px-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-extrabold text-xs shadow-xs transition';
        btn.textContent = '📝 Ajukan Pulang Cepat (Sakit / Izin Keluarga / Dinas)';
      } else if (!checkInVal) {
        btn.className = 'w-full mt-2 py-2.5 px-3 rounded-xl bg-slate-100 border border-slate-300 text-slate-500 font-bold text-xs';
        btn.textContent = '🔒 Ajukan Pulang Cepat (Lakukan Absen Masuk Dulu)';
      } else {
        btn.className = 'hidden';
      }

      renderPetugasEarlyLeaveRecapCard(btn);
    }

    // =========================================================================
    // VALIDASI KETAT IZIN ABSEN PULANG (JAM SHIFT + STATUS ACC EARLY LEAVE)
    // =========================================================================
    function checkCanCheckOut(attToday, staffId = authState.staffId) {
      if (!attToday || !attToday.checkIn) {
        return {
          allowed: false,
          normalCheckoutHHMM: '15:00',
          message: '⛔ Anda belum melakukan absen masuk hari ini.'
        };
      }

      const shift = typeof getStaffWorkShift === 'function'
        ? getStaffWorkShift(staffId)
        : { end: appState.workSchedule?.defaultEnd || '15:00:00' };

      const endHms = String(shift?.end || appState.workSchedule?.defaultEnd || '15:00:00').trim();
      const normalCheckoutHHMM = endHms.slice(0, 5) || '15:00';

      const nowHms = getCurrentTimeHMS();
      const nowSec = timeToSeconds(nowHms);
      const endSec = timeToSeconds(endHms);

      // Hanya membaca objek khusus earlyLeave (JANGAN pernah fallback ke attToday.approvalStatus!)
      const earlyLeave = attToday.earlyLeave || null;
      const earlyStatus = String(earlyLeave?.approvalStatus || '').trim().toUpperCase();

      // 1. Sudah memasuki atau melewati jam pulang sesuai jadwal -> BOLEH pulang
      if (nowSec >= endSec) {
        return { allowed: true, normalCheckoutHHMM, mode: 'REGULER' };
      }

      // 2. Belum jam pulang, tetapi izin pulang cepat SUDAH di-ACC Wakasek/Staff -> BOLEH pulang
      if (isEarlyLeaveApproved(earlyLeave)) {
        return { allowed: true, normalCheckoutHHMM, mode: 'EARLY_LEAVE_APPROVED' };
      }

      const sisaMenit = Math.max(1, Math.ceil((endSec - nowSec) / 60));

      // 3. Izin pulang cepat masih PENDING -> TOLAK
      if (earlyStatus === 'PENDING') {
        return {
          allowed: false,
          normalCheckoutHHMM,
          message: `⏳ Belum bisa absen pulang: Pengajuan pulang cepat masih menunggu ACC Wakasek / Koordinator (jam pulang reguler ${normalCheckoutHHMM} WIB).`
        };
      }

      // 4. Izin pulang cepat DITOLAK -> TOLAK
      if (isEarlyLeaveRejected(earlyLeave)) {
        return {
          allowed: false,
          normalCheckoutHHMM,
          message: `⛔ Pengajuan pulang cepat DITOLAK. Absen pulang baru dibuka pukul ${normalCheckoutHHMM} WIB (sisa ${sisaMenit} menit).`
        };
      }

      // 5. Belum jam pulang & belum mengajukan pulang cepat -> TOLAK
      return {
        allowed: false,
        normalCheckoutHHMM,
        message: `🔒 Belum waktunya pulang! Absen pulang baru dibuka pukul ${normalCheckoutHHMM} WIB (sisa ${sisaMenit} menit). Ajukan Pulang Cepat jika mendesak.`
      };
    }

    async function submitStrictAttendance(mode) {
      if (!cloudConfig.webAppUrl) {
        showToast('URL Server belum diatur.', 'error');
        return;
      }

      const todayRec = typeof getTodayPetugasAttendanceRecord === 'function'
        ? getTodayPetugasAttendanceRecord()
        : null;

      if (mode === 'CHECK_OUT') {
        const gate = checkCanCheckOut(todayRec, authState.staffId);
        if (!gate.allowed) {
          showToast(gate.message, 'warning');
          renderMobileAttendanceCard();
          updatePetugasEarlyLeaveButtonState();
          return;
        }
      }

      showToast('🛰️ Memverifikasi GPS aktif & lokasi sekolah...', 'success');
      let gps;
      try {
        gps = await getStrictFreshGpsPosition();
      } catch (err) {
        showToast(`❌ ${err.message}`, 'error');
        return;
      }

      try {
        const res = await fetch(cloudConfig.webAppUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({
            action: 'submitAttendance',
            token: cloudConfig.apiToken || '',
            staffId: authState.staffId,
            mode: mode,
            lat: gps.lat,
            lng: gps.lng,
            accuracy: gps.accuracy
          })
        });
        const json = await res.json();
        if (!json || !json.ok) {
          showToast(`❌ ${json?.message || json?.error || 'Presensi ditolak oleh server.'}`, 'error');
          return;
        }
        if (json.schoolLocation) applyServerSchoolLocation(json.schoolLocation);
        appState.attendanceLogs = mergeArrayByIdClient(appState.attendanceLogs, [json.record]);
        persistAppStateSafely(false);
        renderMobileAttendanceCard();
        updatePetugasEarlyLeaveButtonState();
        refreshAllActiveViews();
        showToast(mode === 'CHECK_IN'
          ? `✅ Absen masuk tercatat pukul ${json.record.checkIn} WIB (${json.record.status})!`
          : `✅ Absen pulang tercatat pukul ${json.record.checkOut} WIB!`);
      } catch (e) {
        showToast('⚠️ Gagal terhubung ke server presensi. Cek koneksi internet Anda.', 'error');
      }
    }
    function openEarlyLeaveModal() {
      document.getElementById('early-leave-reason-code').value = 'SAKIT';
      document.getElementById('early-leave-reason-note').value = '';
      const f = document.getElementById('early-leave-proof-input');
      if (f) f.value = '';
      document.getElementById('early-leave-modal')?.classList.remove('hidden');
    }

    function closeEarlyLeaveModal() {
      document.getElementById('early-leave-modal')?.classList.add('hidden');
    }

    async function submitEarlyLeaveRequest() {
      const reasonCode = document.getElementById('early-leave-reason-code').value;
      const reasonNote = document.getElementById('early-leave-reason-note').value.trim();
      const fileInput = document.getElementById('early-leave-proof-input');

      if (reasonNote.length < 5) {
        showToast('Tuliskan keterangan alasan minimal 5 karakter.', 'warning');
        return;
      }

      let proofDataUrl = '';
      if (fileInput && fileInput.files && fileInput.files[0]) {
        try {
          const st = getStaffById(authState.staffId);
          proofDataUrl = await compressAndWatermarkPhoto(fileInput.files[0], {
            badgeText: 'BUKTI PULANG CEPAT',
            badgeColor: '#d97706',
            zoneName: reasonCode,
            staffName: st?.name || 'Petugas',
            dateTimeWIB: `${getTodayISO()} ${getCurrentTimeHM()}`
          });
        } catch (e) {}
      }

      // Coba baca GPS bila aktif (tetap lanjut jika darurat, namun status wajib ACC atasan)
      let gps = { lat: 0, lng: 0, accuracy: 0 };
      try {
        gps = await getStrictFreshGpsPosition();
      } catch (e) {}

      try {
        const res = await fetch(cloudConfig.webAppUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({
            action: 'submitAttendance',
            token: cloudConfig.apiToken || '',
            staffId: authState.staffId,
            mode: 'EARLY_LEAVE',
            reasonCode: reasonCode,
            reasonNote: reasonNote,
            proofPhoto: proofDataUrl,
            lat: gps.lat,
            lng: gps.lng,
            accuracy: gps.accuracy
          })
        });
        const json = await res.json();
        if (!json || !json.ok) {
          showToast(`❌ ${json?.message || json?.error || 'Pengajuan gagal dikirim.'}`, 'error');
          return;
        }
        if (json.schoolLocation) applyServerSchoolLocation(json.schoolLocation);
        appState.attendanceLogs = mergeArrayByIdClient(appState.attendanceLogs, [json.record]);
        persistAppStateSafely(false);
        closeEarlyLeaveModal();
        updatePetugasEarlyLeaveButtonState();
        refreshAllActiveViews();
        showToast('📤 Pengajuan pulang cepat terkirim & menunggu persetujuan Koordinator / Waka Sarana.');
      } catch (e) {
        showToast('⚠️ Gagal mengirim pengajuan. Cek koneksi internet.', 'error');
      }
    }

    const EARLY_LEAVE_REASON_LABELS = {
      SAKIT: '🤒 Sakit di Jam Kerja',
      IZIN_KELUARGA: '🏠 Izin Keperluan Keluarga',
      DINAS_LUAR: '🛵 Dinas Luar / Tugas Sekolah',
      LAINNYA: '📌 Alasan Khusus Lainnya'
    };

    function getPendingEarlyLeaveLogs() {
      return (appState.attendanceLogs || [])
        .filter(a => a && !a._deleted && isStaffManagedByCurrentUser(a.staffId) && a.earlyLeave && a.earlyLeave.approvalStatus === 'PENDING')
        .sort((a, b) => Number(b._updatedAt || 0) - Number(a._updatedAt || 0));
    }

    function getReviewedEarlyLeaveLogs(limit = 8) {
      return (appState.attendanceLogs || [])
        .filter(a => a && !a._deleted && isStaffManagedByCurrentUser(a.staffId) && a.earlyLeave && a.earlyLeave.approvalStatus && a.earlyLeave.approvalStatus !== 'PENDING')
        .sort((a, b) => Number(b._updatedAt || 0) - Number(a._updatedAt || 0))
        .slice(0, limit);
    }

    function openEarlyLeaveProofLightbox(imgUrl, titleText) {
      if (!imgUrl) return;
      let overlay = document.getElementById('early-leave-proof-lightbox');
      if (!overlay) {
        overlay = document.createElement('div');
        overlay.id = 'early-leave-proof-lightbox';
        overlay.className = 'fixed inset-0 z-[70] bg-slate-900/80 backdrop-blur-xs flex items-center justify-center p-4 no-print';
        overlay.onclick = (e) => { if (e.target === overlay) overlay.classList.add('hidden'); };
        document.body.appendChild(overlay);
      }
      overlay.innerHTML = `
        <div class="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-200">
          <div class="px-4 py-3 bg-slate-900 text-white flex items-center justify-between text-xs">
            <span class="font-extrabold truncate pr-2">📷 Bukti Pulang Cepat — ${escapeHtml(titleText || '')}</span>
            <button type="button" onclick="document.getElementById('early-leave-proof-lightbox').classList.add('hidden')" class="font-bold px-2 py-0.5 rounded bg-slate-700 hover:bg-slate-600">✕</button>
          </div>
          <div class="p-3 bg-slate-100 flex justify-center">
            <img src="${escapeHtml(imgUrl)}" alt="Bukti Pulang Cepat" class="max-h-[70vh] w-auto rounded-xl border border-slate-300 object-contain" />
          </div>
        </div>
      `;
      overlay.classList.remove('hidden');
    }

    function jumpToEarlyLeavePanel() {
      // Tutup panel dropdown lonceng jika sedang terbuka
      const notifWrap = document.getElementById('waka-notif-wrapper');
      if (notifWrap) {
        notifWrap.querySelectorAll('[id*="dropdown"], [id*="panel"], [id*="menu"]').forEach(el => {
          if (el.tagName === 'DIV') el.classList.add('hidden');
        });
      }
      if (typeof switchMainTab === 'function') switchMainTab('recap');
      setTimeout(() => {
        renderEarlyLeaveApprovalPanel();
        document.getElementById('early-leave-approval-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 120);
    }

    async function reviewEarlyLeaveByAdmin(logId, decision, triggerBtn) {
      if (authState.role !== 'WAKA_SARANA' && authState.role !== 'STAFF') {
        showToast('Hanya Waka Sarana atau Staff Sarpras yang dapat memproses persetujuan.', 'error');
        return;
      }

      const confirmMsg = decision === 'DISETUJUI'
        ? 'Setujui (ACC) pengajuan pulang cepat petugas ini?'
        : 'Tolak pengajuan ini? Status petugas akan tercatat sebagai PSW (Pulang Sebelum Waktunya).';
      if (!window.confirm(confirmMsg)) return;

      if (triggerBtn) {
        triggerBtn.disabled = true;
        triggerBtn.dataset.origText = triggerBtn.textContent;
        triggerBtn.textContent = 'Memproses...';
      }

      const info = getActiveUserProfileInfo();
      try {
        const res = await fetch(cloudConfig.webAppUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({
            action: 'reviewEarlyLeave',
            token: cloudConfig.apiToken || '',
            actorRole: authState.role,
            actorId: getActiveActorId(),
            reviewerName: info.name,
            logId: logId,
            decision: decision
          })
        });
        const json = await res.json();
        if (!json || !json.ok) {
          showToast(json?.error || 'Gagal memproses persetujuan di server.', 'error');
          if (triggerBtn) {
            triggerBtn.disabled = false;
            triggerBtn.textContent = triggerBtn.dataset.origText || (decision === 'DISETUJUI' ? '✅ ACC' : '❌ Tolak');
          }
          return;
        }
        if (json.schoolLocation) applyServerSchoolLocation(json.schoolLocation);
        appState.attendanceLogs = mergeArrayByIdClient(appState.attendanceLogs, [json.record]);
        persistAppStateSafely(false);
        renderEarlyLeaveApprovalPanel();
        renderWakaNotifications();
        refreshAllActiveViews();
        showToast(decision === 'DISETUJUI'
          ? '✅ Pengajuan pulang cepat DISETUJUI (ACC).'
          : '❌ Pengajuan ditolak — tercatat sebagai PSW.');
      } catch (e) {
        showToast('⚠️ Gagal terhubung ke server. Periksa koneksi internet.', 'error');
        if (triggerBtn) {
          triggerBtn.disabled = false;
          triggerBtn.textContent = triggerBtn.dataset.origText || (decision === 'DISETUJUI' ? '✅ ACC' : '❌ Tolak');
        }
      }
    }

function renderEarlyLeaveApprovalPanel() {
      const box = document.getElementById('early-leave-approval-panel');
      if (!box) return;

      const isApprover = authState.role === 'WAKA_SARANA' || authState.role === 'STAFF';
      if (!isApprover) {
        box.innerHTML = '';
        return;
      }

      const pending = getPendingEarlyLeaveLogs();
      const reviewed = getReviewedEarlyLeaveLogs(15);

      if (pending.length === 0 && reviewed.length === 0) {
        box.innerHTML = '';
        return;
      }

      const renderPendingCard = (a) => {
        const st = getStaffById(a.staffId);
        const staffName = st?.name || a.staffId;
        const coord = (appState.sarpras || []).find(sp => String(sp.id) === String(st?.coordinatorId));
        const isMyBinaan = authState.role === 'STAFF' && String(st?.coordinatorId) === String(authState.sarprasId);
        const el = a.earlyLeave || {};
        const reasonLabel = EARLY_LEAVE_REASON_LABELS[el.reasonCode] || '📌 Izin Pulang Cepat';
        const tglLabel = typeof formatIndonesianDateWithDay === 'function'
          ? formatIndonesianDateWithDay(normalizeISODate(a.date))
          : escapeHtml(normalizeISODate(a.date) || '-');
        const gpsInfo = el.gps && el.gps.distanceMeters != null
          ? `🛰️ Jarak GPS: ${el.gps.distanceMeters} m dari sekolah`
          : '🛰️ GPS tidak terekam saat pengajuan';
        const safeId = escapeHtml(String(a.id));
        const safePhoto = el.proofPhoto ? escapeHtml(String(el.proofPhoto)) : '';

        return `
          <div class="p-3.5 rounded-2xl bg-white border-2 border-amber-300 shadow-xs space-y-2.5">
            <div class="flex flex-wrap items-start justify-between gap-2">
              <div class="flex items-center gap-2.5">
                <div class="w-9 h-9 rounded-full overflow-hidden flex items-center justify-center font-extrabold text-xs text-white shrink-0" style="background:${escapeHtml(st?.color || '#d97706')}">
                  ${typeof renderAvatarHTML === 'function' ? renderAvatarHTML(st?.avatar, staffName, st?.color || '#d97706') : escapeHtml(staffName.slice(0, 2).toUpperCase())}
                </div>
                <div>
                  <div class="flex flex-wrap items-center gap-1.5">
                    <span class="font-extrabold text-slate-900 text-xs">${escapeHtml(staffName)}</span>
                    ${isMyBinaan ? `<span class="px-1.5 py-0.5 rounded-full bg-sky-100 text-sky-800 text-[10px] font-extrabold">⭐ Binaan Anda</span>` : ''}
                    <span class="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-extrabold">${escapeHtml(reasonLabel)}</span>
                  </div>
                  <div class="text-[11px] text-slate-500 mt-0.5">
                    📅 ${tglLabel} • Koord: <strong>${escapeHtml(coord?.name || '-')}</strong>
                  </div>
                </div>
              </div>
              <span class="px-2.5 py-1 rounded-full bg-amber-500 text-white text-[10px] font-extrabold animate-pulse">MENUNGGU ACC</span>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-3 gap-2 p-2.5 rounded-xl bg-amber-50/70 border border-amber-200 text-[11px]">
              <div><span class="text-slate-500">Jam Masuk:</span> <strong class="text-slate-900">${escapeHtml(a.checkIn || '-')} WIB</strong></div>
              <div><span class="text-slate-500">Waktu Mengajukan:</span> <strong class="text-amber-900">${escapeHtml(formatWibStampShort(el.requestedAt || el.requestedTime || a.checkOut))}</strong></div>
              <div><span class="text-slate-500">Lebih Awal:</span> <strong class="text-rose-700">${Number(el.earlyMinutes || 0)} menit</strong></div>
            </div>

            <div class="flex flex-col sm:flex-row items-start gap-3">
              <div class="flex-1 text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-xl p-2.5 w-full">
                <div class="text-[10px] font-extrabold uppercase text-slate-400 mb-0.5">Keterangan Petugas:</div>
                <div class="font-medium leading-relaxed">${escapeHtml(el.reasonNote || '-')}</div>
                <div class="text-[10px] text-slate-500 mt-1.5">${gpsInfo}</div>
              </div>
              ${safePhoto ? `
                <button type="button" onclick="openEarlyLeaveProofLightbox('${safePhoto}', '${escapeHtml(staffName)}')" class="shrink-0 group relative rounded-xl overflow-hidden border border-slate-300 w-24 h-20 bg-slate-100" title="Klik untuk perbesar foto bukti">
                  <img src="${safePhoto}" alt="Bukti" class="w-full h-full object-cover group-hover:scale-105 transition" />
                  <span class="absolute bottom-0 inset-x-0 bg-slate-900/70 text-white text-[9px] font-bold py-0.5 text-center">🔍 Perbesar</span>
                </button>
              ` : ''}
            </div>

            <div class="flex flex-wrap gap-2 pt-1">
              <button type="button" onclick="reviewEarlyLeaveByAdmin('${safeId}', 'DISETUJUI', this)" class="flex-1 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs shadow-xs transition">
                ✅ ACC (Buka Kunci Pulang Petugas)
              </button>
              <button type="button" onclick="reviewEarlyLeaveByAdmin('${safeId}', 'DITOLAK', this)" class="flex-1 py-2 px-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-xs shadow-xs transition">
                ❌ Tolak (Catat PSW / Kerja Reguler)
              </button>
            </div>
          </div>
        `;
      };

      const reviewedTableHtml = reviewed.length === 0 ? '' : `
        <div class="mt-3 pt-3 border-t border-slate-200">
          <div class="font-extrabold text-xs text-slate-800 mb-2">📊 Rekap Jejak Izin Pulang Cepat (Pengajuan → ACC → Jam Pulang → Kehadiran)</div>
          <div class="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table class="w-full text-left border-collapse text-[11px]">
              <thead class="bg-slate-100 text-slate-700">
                <tr>
                  <th class="p-2 border-b border-slate-200">Petugas & Alasan</th>
                  <th class="p-2 border-b border-slate-200">Jam Masuk</th>
                  <th class="p-2 border-b border-slate-200">Waktu Mengajukan</th>
                  <th class="p-2 border-b border-slate-200">Waktu Di-ACC / Review</th>
                  <th class="p-2 border-b border-slate-200">Jam Pulang Aktual</th>
                  <th class="p-2 border-b border-slate-200">Perhitungan Kehadiran</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                ${reviewed.map(a => {
                  const st = getStaffById(a.staffId);
                  const el = a.earlyLeave || {};
                  const isAcc = el.approvalStatus === 'DISETUJUI';
                  const safeId = escapeHtml(String(a.id));

                  let pulangCell = `<span class="text-slate-400">-</span>`;
                  if (a.checkOut) {
                    pulangCell = `
                      <div class="font-extrabold text-emerald-700">${escapeHtml(a.checkOut)} WIB</div>
                      <div class="text-[10px] text-slate-500">${el.checkedOutByAdmin ? `Dicatat darurat (${escapeHtml(el.checkedOutByAdmin)})` : 'Tap GPS Petugas'}</div>
                    `;
                  } else if (isAcc) {
                    pulangCell = `
                      <div class="text-amber-700 font-bold text-[10px] mb-1">⏳ Menunggu Petugas Tap Pulang</div>
                      <button type="button" onclick="reviewEarlyLeaveByAdmin('${safeId}', 'FORCE_CHECKOUT', this)" class="px-2 py-0.5 rounded bg-sky-600 hover:bg-sky-700 text-white font-bold text-[10px]">🚪 Catat Pulang (Darurat)</button>
                    `;
                  } else {
                    pulangCell = `<span class="text-[10px] text-slate-500">Ikut jam pulang reguler</span>`;
                  }

                  let hadirCell = `<span class="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-bold text-[10px]">Reguler</span>`;
                  if (isAcc && a.checkOut) {
                    hadirCell = `<span class="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-extrabold text-[10px]">✅ Dihitung HADIR (Izin ACC)</span>`;
                  } else if (isAcc && !a.checkOut) {
                    hadirCell = `<span class="px-2 py-0.5 rounded-full bg-sky-100 text-sky-800 font-extrabold text-[10px]">🔓 ACC (Belum Tap Pulang)</span>`;
                  } else if (el.approvalStatus === 'DITOLAK') {
                    hadirCell = `<span class="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 font-extrabold text-[10px]">❌ Ditolak (PSW / Normal)</span>`;
                  }

                  return `
                    <tr>
                      <td class="p-2 align-top">
                        <div class="font-extrabold text-slate-900">${escapeHtml(st?.name || a.staffId)}</div>
                        <div class="text-[10px] text-slate-500">📅 ${escapeHtml(normalizeISODate(a.date) || '-')}</div>
                        <div class="text-[10px] text-slate-600">${escapeHtml(EARLY_LEAVE_REASON_LABELS[el.reasonCode] || 'Izin')}: "${escapeHtml(el.reasonNote || '-')}"</div>
                      </td>
                      <td class="p-2 align-top font-bold text-slate-800">${escapeHtml(a.checkIn || '-')} WIB</td>
                      <td class="p-2 align-top text-slate-700">${escapeHtml(formatWibStampShort(el.requestedAt || el.requestedTime || a.checkOut))}</td>
                      <td class="p-2 align-top">
                        <div class="font-bold ${isAcc ? 'text-emerald-700' : 'text-rose-700'}">${isAcc ? '✅ DISETUJUI' : '❌ DITOLAK'}</div>
                        <div class="text-[10px] text-slate-600">${escapeHtml(formatWibStampShort(el.reviewedAt))}</div>
                        <div class="text-[10px] text-slate-500">Oleh: ${escapeHtml(el.reviewedBy || '-')}</div>
                      </td>
                      <td class="p-2 align-top">${pulangCell}</td>
                      <td class="p-2 align-top">${hadirCell}</td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;

      box.innerHTML = `
        <div class="p-4 rounded-2xl ${pending.length > 0 ? 'bg-amber-50 border-2 border-amber-300' : 'bg-slate-50 border border-slate-200'} shadow-xs no-print">
          <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div class="flex items-center gap-2">
              <span class="text-lg">📝</span>
              <div>
                <h3 class="text-sm font-extrabold text-slate-900">Persetujuan & Rekap Izin Pulang Cepat</h3>
                <p class="text-[11px] text-slate-600">Mencatat waktu ajuan, waktu ACC, jam pulang aktual, dan perhitungan kehadiran sah.</p>
              </div>
            </div>
            ${pending.length > 0
              ? `<span class="px-3 py-1 rounded-full bg-rose-600 text-white text-xs font-extrabold">${pending.length} Perlu Persetujuan</span>`
              : `<span class="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-extrabold">✓ Semua Pengajuan Diproses</span>`}
          </div>
          ${pending.length > 0 ? `<div class="space-y-2.5">${pending.map(renderPendingCard).join('')}</div>` : ''}
          ${reviewedTableHtml}
        </div>
      `;
    }

    function injectEarlyLeaveIntoWakaNotif() {
      const wrap = document.getElementById('waka-notif-wrapper');
      if (!wrap) return;
      const isApprover = authState.role === 'WAKA_SARANA' || authState.role === 'STAFF';
      if (!isApprover) return;

      const pending = getPendingEarlyLeaveLogs();

      // 1. Tambahkan jumlah pengajuan PENDING ke lencana angka merah pada ikon lonceng
      const badge = wrap.querySelector('[id*="badge"], [id*="count"], .bg-rose-500, .bg-rose-600, .bg-red-500, .bg-red-600');
      if (badge && pending.length > 0) {
        const baseCount = Number(badge.textContent.replace(/[^\d]/g, '') || 0);
        badge.textContent = String(baseCount + pending.length);
        badge.classList.remove('hidden');
      }

      // 2. Sisipkan daftar persetujuan cepat di bagian atas dropdown notifikasi
      const listContainer =
        wrap.querySelector('[id*="notif-list"]') ||
        wrap.querySelector('[id*="notif-items"]') ||
        wrap.querySelector('[id*="dropdown"] .space-y-2, [id*="dropdown"] .divide-y') ||
        wrap.querySelector('div[class*="absolute"]');

      if (!listContainer) return;
      const oldSec = listContainer.querySelector('#notif-early-leave-section');
      if (oldSec) oldSec.remove();

      if (pending.length === 0) return;

      const sec = document.createElement('div');
      sec.id = 'notif-early-leave-section';
      sec.className = 'p-2.5 mb-2 rounded-xl bg-amber-50 border border-amber-300 space-y-2';
      sec.innerHTML = `
        <div class="flex items-center justify-between">
          <span class="text-[11px] font-extrabold text-amber-950">📝 Ajuan Pulang Cepat (${pending.length})</span>
          <button type="button" onclick="jumpToEarlyLeavePanel()" class="text-[10px] font-extrabold text-sky-700 hover:underline">Buka di Rekap →</button>
        </div>
        ${pending.map(a => {
          const st = getStaffById(a.staffId);
          const el = a.earlyLeave || {};
          const safeId = escapeHtml(String(a.id));
          return `
            <div class="p-2 rounded-xl bg-white border border-amber-200 text-[11px] space-y-1.5">
              <div class="flex items-center justify-between gap-1">
                <strong class="text-slate-900 truncate">${escapeHtml(st?.name || a.staffId)}</strong>
                <span class="text-[10px] font-bold text-amber-800 shrink-0">${escapeHtml(el.requestedAt || a.checkOut || '-')} WIB</span>
              </div>
              <div class="text-[10px] text-slate-600 leading-snug">
                <strong>${escapeHtml(EARLY_LEAVE_REASON_LABELS[el.reasonCode] || 'Izin')}:</strong> ${escapeHtml(el.reasonNote || '-')}
              </div>
              <div class="flex gap-1.5 pt-0.5">
                <button type="button" onclick="reviewEarlyLeaveByAdmin('${safeId}', 'DISETUJUI', this)" class="flex-1 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-[10px]">✅ ACC</button>
                <button type="button" onclick="reviewEarlyLeaveByAdmin('${safeId}', 'DITOLAK', this)" class="flex-1 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-[10px]">❌ Tolak</button>
              </div>
            </div>
          `;
        }).join('')}
      `;

      // Hilangkan pesan "Tidak ada notifikasi" jika sebelumnya kosong
      if (listContainer.textContent.toLowerCase().includes('tidak ada notifikasi') || listContainer.textContent.toLowerCase().includes('belum ada notifikasi')) {
        listContainer.innerHTML = '';
      }
      listContainer.prepend(sec);
    }

