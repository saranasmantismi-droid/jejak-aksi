// =============================================================================
// js/08-excel-archive.js — Lazy-Load SheetJS Excel (.xlsx) Berformula & Pusat Arsip/Restore/Reset
// =============================================================================
    // =========================================================================
    // BAGIAN 4: LAZY-LOAD SHEETJS & EKSPOR EXCEL (.XLSX) DINAMIS BERFORMULA
    // =========================================================================
    let xlsxLoadPromise = null;
    function ensureXlsxLibrary() {
      if (window.XLSX) return Promise.resolve(window.XLSX);
      if (xlsxLoadPromise) return xlsxLoadPromise;
      xlsxLoadPromise = new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js';
        s.async = true;
        s.onload = () => window.XLSX ? resolve(window.XLSX) : reject(new Error('XLSX tidak tersedia'));
        s.onerror = () => { xlsxLoadPromise = null; reject(new Error('Gagal memuat pustaka Excel (cek koneksi internet).')); };
        document.head.appendChild(s);
      });
      return xlsxLoadPromise;
    }

    function autoFitCols(ws, rows) {
      const colWidths = [];
      rows.forEach(r => (r || []).forEach((val, idx) => {
        const len = String(val == null ? '' : (typeof val === 'object' && val.v != null ? val.v : val)).length;
        colWidths[idx] = Math.max(colWidths[idx] || 10, Math.min(48, len + 3));
      }));
      ws['!cols'] = colWidths.map(wch => ({ wch }));
    }

    function sanitizeFileSlug(s) {
      return String(s || '').replace(/[^a-zA-Z0-9_-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 48) || 'Export';
    }

    let isXlsxExporting = false;
    async function exportWorkbookXlsx(opts) {
      if (isXlsxExporting) { showToast('⏳ File Excel sedang disiapkan, mohon tunggu sebentar…', 'warning'); return; }
      isXlsxExporting = true;
      try {
        showToast('📗 Menyiapkan file Excel (.xlsx)…');
        const XLSX = await ensureXlsxLibrary();
        const staffList = opts.staffList || getManagedStaffList();
        const atts = (opts.attendanceLogs || []).filter(Boolean);
        const cleans = (opts.cleaningLogs || []).filter(Boolean);
        const issues = (opts.issues || []).filter(Boolean);
        const badals = (opts.badalLogs || []).filter(Boolean);
        const wb = XLSX.utils.book_new();

        // Sheet 2: Absensi
        const absHeader = ['No', 'Tanggal', 'Nama Petugas', 'Status', 'Jam Masuk', 'Jam Pulang', 'Keterlambatan/Keterangan', 'ID Catatan'];
        const absRows = [absHeader];
        atts.forEach((a, i) => {
          absRows.push([
            i + 1,
            normalizeISODate(a.date),
            a.staffName || getStaffById(a.staffId)?.name || '-',
            isHadirAttendance(a) ? 'Hadir' : (a.reason || a.status || 'Izin'),
            a.checkIn || '-',
            a.checkOut || '-',
            (a.note || a.lateLabel || '-').replace(/[\r\n]+/g, ' '),
            a.id || ''
          ]);
        });
        const absLastRow = Math.max(2, absRows.length);
        absRows.push(['', 'TOTAL', { t: 'n', f: `COUNTA(C2:C${absLastRow})`, v: atts.length }, { t: 'n', f: `COUNTIF(D2:D${absLastRow},"Hadir")`, v: atts.filter(isHadirAttendance).length }, '', '', '', '']);
        const wsAbs = XLSX.utils.aoa_to_sheet(absRows);
        autoFitCols(wsAbs, absRows);
        wsAbs['!autofilter'] = { ref: `A1:H${absLastRow}` };

        // Sheet 3: Laporan_Kebersihan
        const clHeader = ['No', 'Tanggal', 'Waktu', 'Area/Ruangan', 'Petugas', 'Status', 'Catatan', 'Link Foto Sebelum', 'Link Foto Sesudah'];
        const clRows = [clHeader];
        cleans.forEach((c, i) => {
          clRows.push([
            i + 1,
            normalizeISODate(c.date || c.dateTime),
            c.time || (String(c.dateTime || '').split(' ')[1] || ''),
            c.zoneName || '-',
            c.staffName || getStaffById(c.staffId)?.name || '-',
            'Bersih',
            (c.note || '-').replace(/[\r\n]+/g, ' '),
            c.beforePhoto && String(c.beforePhoto).startsWith('http') ? String(c.beforePhoto) : '',
            c.afterPhoto && String(c.afterPhoto).startsWith('http') ? String(c.afterPhoto) : ''
          ]);
        });
        const wsCl = XLSX.utils.aoa_to_sheet(clRows);
        cleans.forEach((c, i) => {
          const r = i + 2;
          if (c.beforePhoto && String(c.beforePhoto).startsWith('http')) {
            wsCl['H' + r].l = { Target: String(c.beforePhoto), Tooltip: 'Buka Foto Sebelum' };
          }
          if (c.afterPhoto && String(c.afterPhoto).startsWith('http')) {
            wsCl['I' + r].l = { Target: String(c.afterPhoto), Tooltip: 'Buka Foto Sesudah' };
          }
        });
        autoFitCols(wsCl, clRows);
        wsCl['!autofilter'] = { ref: `A1:I${Math.max(2, clRows.length)}` };

        // Sheet 4: Kendala_Sarpras
        const isHeader = ['No', 'Tgl Lapor', 'Area', 'Pelapor', 'Deskripsi', 'Status', 'Tgl Selesai', 'Link Foto Awal', 'Link Foto Selesai'];
        const isRows = [isHeader];
        issues.forEach((it, i) => {
          const p0 = (it.photo && String(it.photo).startsWith('http')) ? String(it.photo) : (Array.isArray(it.photos) && it.photos[0] && String(it.photos[0]).startsWith('http') ? String(it.photos[0]) : '');
          const p1 = (it.resolvedPhoto && String(it.resolvedPhoto).startsWith('http')) ? String(it.resolvedPhoto) : '';
          isRows.push([
            i + 1,
            normalizeISODate(it.reportedDate || it.createdAt),
            it.zoneName || '-',
            it.staffName || '-',
            (it.desc || '-').replace(/[\r\n]+/g, ' '),
            it.resolved ? 'Selesai' : (it.status || 'Terbuka'),
            normalizeISODate(it.resolvedDate || it.resolvedAt || ''),
            p0, p1
          ]);
        });
        const wsIs = XLSX.utils.aoa_to_sheet(isRows);
        issues.forEach((it, i) => {
          const r = i + 2;
          if (isRows[i + 1][7]) wsIs['H' + r].l = { Target: isRows[i + 1][7], Tooltip: 'Foto Awal' };
          if (isRows[i + 1][8]) wsIs['I' + r].l = { Target: isRows[i + 1][8], Tooltip: 'Foto Selesai' };
        });
        autoFitCols(wsIs, isRows);
        wsIs['!autofilter'] = { ref: `A1:I${Math.max(2, isRows.length)}` };

        // Sheet 5: Riwayat_Badal
        const bdHeader = ['No', 'Tanggal', 'Petugas Asli', 'Petugas Pengganti (Badal)', 'Area', 'Keterangan'];
        const bdRows = [bdHeader];
        badals.forEach((b, i) => {
          bdRows.push([
            i + 1,
            normalizeISODate(b.date),
            b.absentStaffName || getStaffById(b.absentStaffId)?.name || '-',
            b.substituteName || getStaffById(b.substituteId)?.name || '-',
            b.zoneNames || '-',
            b.reason || '-'
          ]);
        });
        const wsBd = XLSX.utils.aoa_to_sheet(bdRows);
        autoFitCols(wsBd, bdRows);
        wsBd['!autofilter'] = { ref: `A1:F${Math.max(2, bdRows.length)}` };

        // Sheet 1: Ringkasan (Rumus Excel Dinamis COUNTIF / COUNTIFS / SUM)
        const coordInfo = isCoordinatorScoped()
          ? ((appState.sarpras || []).find(sp => String(sp.id) === String(authState.sarprasId))?.name || authState.sarprasId)
          : 'Semua Koordinator (Waka Sarana)';
        const sumRows = [
          ['SIM SARPRAS SMAN 3 KOTA SUKABUMI'],
          ['Sumber Data', opts.sourceLabel || 'Data Aktif'],
          ['Periode / Filter', opts.periodLabel || '-'],
          ['Cakupan Koordinator', coordInfo],
          ['Diekspor Pada (WIB)', `${getTodayISO()} ${getCurrentTimeHMS()} WIB`],
          [],
          ['No', 'Nama Petugas', 'Hadir (Rumus)', 'Izin/Lain (Rumus)', 'Laporan Bersih (Rumus)', 'Kendala Dilaporkan (Rumus)']
        ];
        const dataStartRow = 8;
        staffList.forEach((st, idx) => {
          const r = dataStartRow + idx;
          const cntHadir = atts.filter(a => String(a.staffName || getStaffById(a.staffId)?.name) === st.name && isHadirAttendance(a)).length;
          const cntIzin = atts.filter(a => String(a.staffName || getStaffById(a.staffId)?.name) === st.name && !isHadirAttendance(a)).length;
          const cntCl = cleans.filter(c => String(c.staffName || getStaffById(c.staffId)?.name) === st.name).length;
          const cntIs = issues.filter(it => String(it.staffName) === st.name).length;
          sumRows.push([
            idx + 1,
            st.name,
            { t: 'n', f: `COUNTIFS(Absensi!$C$2:$C$${absLastRow},B${r},Absensi!$D$2:$D$${absLastRow},"Hadir")`, v: cntHadir },
            { t: 'n', f: `COUNTIFS(Absensi!$C$2:$C$${absLastRow},B${r},Absensi!$D$2:$D$${absLastRow},"<>Hadir")`, v: cntIzin },
            { t: 'n', f: `COUNTIF(Laporan_Kebersihan!$E$2:$E$${Math.max(2, clRows.length)},B${r})`, v: cntCl },
            { t: 'n', f: `COUNTIF(Kendala_Sarpras!$D$2:$D$${Math.max(2, isRows.length)},B${r})`, v: cntIs }
          ]);
        });
        const sumEnd = Math.max(dataStartRow, dataStartRow + staffList.length - 1);
        sumRows.push([
          '', 'TOTAL KESELURUHAN',
          { t: 'n', f: `SUM(C${dataStartRow}:C${sumEnd})` },
          { t: 'n', f: `SUM(D${dataStartRow}:D${sumEnd})` },
          { t: 'n', f: `SUM(E${dataStartRow}:E${sumEnd})` },
          { t: 'n', f: `SUM(F${dataStartRow}:F${sumEnd})` }
        ]);
        const wsSum = XLSX.utils.aoa_to_sheet(sumRows);
        autoFitCols(wsSum, sumRows);

        XLSX.utils.book_append_sheet(wb, wsSum, 'Ringkasan');
        XLSX.utils.book_append_sheet(wb, wsAbs, 'Absensi');
        XLSX.utils.book_append_sheet(wb, wsCl, 'Laporan_Kebersihan');
        XLSX.utils.book_append_sheet(wb, wsIs, 'Kendala_Sarpras');
        XLSX.utils.book_append_sheet(wb, wsBd, 'Riwayat_Badal');

        XLSX.writeFile(wb, opts.fileName || `SIM_SARPRAS_SMAN3_${getTodayISO()}.xlsx`);
        showToast('📗 File Excel (.xlsx) berhasil diunduh!');
      } catch (err) {
        showToast(`⚠️ ${err && err.message ? err.message : 'Gagal membuat file Excel.'}`, 'error');
      } finally {
        isXlsxExporting = false;
      }
    }

    function exportRecapExcel() {
      const targetDate = normalizeISODate(document.getElementById('recap-exec-date-filter')?.value || getTodayISO());
      const period = document.getElementById('recap-period-filter')?.value || uiState.recapPeriod || 'daily';
      const selStaff = document.getElementById('recap-exec-staff-filter')?.value || 'ALL';
      const dateKeys = getPeriodDateKeys(period, targetDate);
      const staffScope = selStaff === 'ALL' ? getManagedStaffList() : getManagedStaffList().filter(s => String(s.id) === String(selStaff));
      const allowedIds = new Set(staffScope.map(s => String(s.id)));
      const inScope = (arr, dateFn) => (arr || []).filter(x => x && !x._deleted && allowedIds.has(String(x.staffId)) && (!dateFn || dateKeys.has(normalizeISODate(dateFn(x)))));
      const coordSlug = isCoordinatorScoped() ? '_Koord_' + sanitizeFileSlug((appState.sarpras.find(sp => String(sp.id) === String(authState.sarprasId))?.name || authState.sarprasId).split(' ')[0]) : '';
      return exportWorkbookXlsx({
        sourceLabel: 'Data Aktif',
        periodLabel: `${period.toUpperCase()} (${targetDate})`,
        fileName: `SIM_SARPRAS_SMAN3_Rekap${coordSlug}_${period}_${targetDate}.xlsx`,
        staffList: staffScope,
        attendanceLogs: inScope(appState.attendanceLogs, a => a.date),
        cleaningLogs: inScope(appState.cleaningLogs, c => c.date || c.dateTime),
        issues: inScope(appState.issues, i => i.reportedDate || i.createdAt),
        badalLogs: (appState.badalLogs || []).filter(b => b && !b._deleted && (allowedIds.has(String(b.absentStaffId)) || allowedIds.has(String(b.substituteId))) && dateKeys.has(normalizeISODate(b.date)))
      });
    }

    async function exportAssetsExcel() {
      try {
        showToast('📗 Menyiapkan Excel Inventaris Aset…');
        const XLSX = await ensureXlsxLibrary();
        const wb = XLSX.utils.book_new();
        const stockRows = [['No', 'Kode', 'Nama Barang', 'Kategori', 'Stok', 'Min Stok', 'Satuan', 'Status']];
        (appState.assets || []).forEach((a, i) => {
          stockRows.push([i + 1, a.code || '', a.name || '', a.category || '', Number(a.stock || 0), Number(a.minStock || 0), a.unit || '', Number(a.stock) <= Number(a.minStock) ? 'MENIPIS' : 'AMAN']);
        });
        const ws1 = XLSX.utils.aoa_to_sheet(stockRows);
        autoFitCols(ws1, stockRows);
        ws1['!autofilter'] = { ref: `A1:H${Math.max(2, stockRows.length)}` };

        const logRows = [['No', 'Waktu', 'Area', 'Kode', 'Nama Barang', 'Jumlah', 'Satuan', 'Sisa Stok', 'Pelapor', 'Petugas Gudang', 'Catatan']];
        (appState.assetLogs || []).forEach((l, i) => {
          logRows.push([i + 1, l.time || '', l.zoneName || '', l.assetCode || '', l.assetName || '', Number(l.qty || 0), l.unit || '', Number(l.remainingStock || 0), l.reportedBy || '', l.handledBy || '', l.note || '']);
        });
        const ws2 = XLSX.utils.aoa_to_sheet(logRows);
        autoFitCols(ws2, logRows);
        ws2['!autofilter'] = { ref: `A1:K${Math.max(2, logRows.length)}` };

        XLSX.utils.book_append_sheet(wb, ws1, 'Stok_Gudang');
        XLSX.utils.book_append_sheet(wb, ws2, 'Log_Pemakaian');
        XLSX.writeFile(wb, `SIM_SARPRAS_SMAN3_Inventaris_Aset_${getTodayISO()}.xlsx`);
        showToast('📗 Excel Inventaris Aset berhasil diunduh!');
      } catch (err) {
        showToast(`⚠️ ${err && err.message ? err.message : 'Gagal ekspor aset.'}`, 'error');
      }
    }

    // =========================================================================
    // BAGIAN 3: PUSAT ARSIP (READ-ONLY SANDBOX), FILTER PERIODE/TANGGAL & RESTORE
    // =========================================================================
    const archiveDataCache = new Map();
    const archiveViewState = {
      catalog: [],
      activePeriodYear: new Date().getFullYear(),
      autoAnnualResetEnabled: false,
      filterMode: 'PERIOD', // 'PERIOD' | 'DATE'
      sourceId: 'LIVE',     // 'LIVE' | archiveId
      tab: 'att',           // 'att' | 'clean' | 'issues' | 'badal' | 'catalog'
      currentData: null,
      restoreTargetMeta: null,
      restoreTargetData: null
    };

    function updateRolloverBannerAndArchiveLabels() {
      const btnLbl = document.getElementById('btn-open-archive-recap-label');
      if (btnLbl) btnLbl.textContent = isCoordinatorScoped() ? 'Lihat Arsip Binaan' : 'Arsip & Reset Periode';
      const banner = document.getElementById('recap-rollover-banner');
      if (!banner) return;
      const nowYear = Number(getWibParts(new Date()).year || new Date().getFullYear());
      const activeYr = Number(appState.activePeriodYear || archiveViewState.activePeriodYear || nowYear);
      const show = authState.role === 'WAKA_SARANA' && activeYr < nowYear;
      banner.classList.toggle('hidden', !show);
      if (show) {
        const txt = document.getElementById('recap-rollover-banner-text');
        if (txt) txt.textContent = `⚠️ Tahun buku aktif masih ${activeYr} (sekarang ${nowYear}). Disarankan melakukan Tutup Buku & Arsip Tahunan ke Google Drive.`;
      }
    }

    async function refreshArchiveCatalog(notify = false) {
      if (!cloudConfig.webAppUrl || !authState.loggedIn) return;
      try {
        const tok = cloudConfig.apiToken ? `&token=${encodeURIComponent(cloudConfig.apiToken)}` : '';
        const res = await fetch(`${cloudConfig.webAppUrl}?action=listArchives${tok}&actorRole=${encodeURIComponent(authState.role)}&_=${Date.now()}`);
        const json = await res.json();
        if (json && json.ok) {
          archiveViewState.catalog = Array.isArray(json.archives) ? json.archives : [];
          if (json.activePeriodYear) {
            archiveViewState.activePeriodYear = Number(json.activePeriodYear);
            appState.activePeriodYear = Number(json.activePeriodYear);
          }
          archiveViewState.autoAnnualResetEnabled = Boolean(json.autoAnnualResetEnabled);
          populateArchiveSourceSelect();
          updateRolloverBannerAndArchiveLabels();
          if (notify) showToast(`🗂️ Katalog arsip dimuat (${archiveViewState.catalog.length} snapshot).`);
        }
      } catch (e) {
        if (notify) showToast('⚠️ Gagal memuat katalog arsip dari Drive.', 'warning');
      }
    }

    function populateArchiveSourceSelect() {
      const sel = document.getElementById('arch-source-select');
      if (!sel) return;
      const cur = archiveViewState.sourceId || 'LIVE';
      const yr = appState.activePeriodYear || archiveViewState.activePeriodYear || getWibParts(new Date()).year;
      sel.innerHTML = `<option value="LIVE">Data Aktif Tahun Berjalan (${yr})</option>` +
        archiveViewState.catalog.map(a => `<option value="${escapeHtml(a.id)}">${escapeHtml(a.label)} [${escapeHtml(a.jenis)}]</option>`).join('');
      sel.value = (cur === 'LIVE' || archiveViewState.catalog.some(a => a.id === cur)) ? cur : 'LIVE';
    }

    function openArchiveCenterModal(initialSourceId = 'LIVE') {
      if (authState.role !== 'WAKA_SARANA' && authState.role !== 'STAFF') {
        showToast('Akses arsip hanya untuk Waka Sarana & Staff Koordinator.', 'error');
        return;
      }
      const isWaka = authState.role === 'WAKA_SARANA';
      document.getElementById('arch-btn-snapshot')?.classList.toggle('hidden', !isWaka);
      document.getElementById('arch-btn-reset')?.classList.toggle('hidden', !isWaka);
      const badge = document.getElementById('arch-scope-badge');
      if (badge) badge.textContent = isCoordinatorScoped() ? `Tim Binaan: ${getManagedStaffList().length} Petugas` : 'Akses Penuh Waka Sarana';
      const title = document.getElementById('arch-modal-title');
      if (title) title.textContent = isWaka ? '🗄️ Pusat Arsip, Tutup Buku & Pemulihan' : '🗄️ Lihat Arsip Tim Binaan (Read-Only)';

      const staffSel = document.getElementById('arch-staff-filter');
      if (staffSel) {
        const list = getManagedStaffList();
        staffSel.innerHTML = `<option value="ALL">${isCoordinatorScoped() ? `Semua Binaan (${list.length})` : `Semua Petugas (${list.length})`}</option>` +
          list.map(s => `<option value="${escapeHtml(s.id)}">${escapeHtml(s.name)}</option>`).join('');
      }
      const df = document.getElementById('arch-date-from');
      const dt = document.getElementById('arch-date-to');
      const today = getTodayISO();
      if (df && !df.value) df.value = today.slice(0, 8) + '01';
      if (dt && !dt.value) dt.value = today;

      archiveViewState.sourceId = initialSourceId || 'LIVE';
      populateArchiveSourceSelect();
      window.UnifiedMapAPI?.engine?.setHidden?.(true);
      document.getElementById('archive-center-modal').classList.remove('hidden');
      renderArchiveContent();
      refreshArchiveCatalog(false);
    }

    function closeArchiveCenterModal() {
      document.getElementById('archive-center-modal').classList.add('hidden');
      if (document.documentElement.classList.contains('low-spec-device')) {
        archiveDataCache.clear();
      }
      if (uiState.activeTab === 'map') {
        window.UnifiedMapAPI?.engine?.setHidden?.(false);
      }
    }

    function setArchiveFilterMode(mode) {
      archiveViewState.filterMode = mode === 'DATE' ? 'DATE' : 'PERIOD';
      const isDate = archiveViewState.filterMode === 'DATE';
      document.getElementById('arch-mode-period').className = !isDate ? 'px-3 py-1.5 rounded-lg font-extrabold bg-white text-slate-900 shadow-2xs' : 'px-3 py-1.5 rounded-lg font-bold text-slate-600';
      document.getElementById('arch-mode-date').className = isDate ? 'px-3 py-1.5 rounded-lg font-extrabold bg-white text-slate-900 shadow-2xs' : 'px-3 py-1.5 rounded-lg font-bold text-slate-600';
      const pCtrl = document.getElementById('arch-period-controls');
      const dCtrl = document.getElementById('arch-date-controls');
      if (pCtrl) { pCtrl.classList.toggle('hidden', isDate); pCtrl.classList.toggle('grid', !isDate); }
      if (dCtrl) { dCtrl.classList.toggle('hidden', !isDate); dCtrl.classList.toggle('grid', isDate); }
      if (isDate) resolveArchivesByDate();
      else renderArchiveContent();
    }

    function setArchiveTab(tab) {
      archiveViewState.tab = tab;
      archiveViewState.pageLimitAtt = 20;
      archiveViewState.pageLimitClean = 12;
      archiveViewState.pageLimitIssues = 20;
      archiveViewState.pageLimitBadal = 20;
      document.querySelectorAll('.arch-tab-btn').forEach(b => {
        const active = b.dataset.atab === tab;
        b.className = active
          ? 'arch-tab-btn px-3 py-2 font-extrabold border-b-2 border-emerald-600 text-emerald-700 whitespace-nowrap'
          : 'arch-tab-btn px-3 py-2 font-bold border-b-2 border-transparent text-slate-500 whitespace-nowrap';
      });
      renderArchiveContent();
    }

    function getLiveOperationalSnapshot() {
      return {
        attendanceLogs: appState.attendanceLogs || [],
        cleaningLogs: appState.cleaningLogs || [],
        issues: appState.issues || [],
        badalLogs: appState.badalLogs || [],
        badalAssignments: appState.badalAssignments || {},
        extraTasks: appState.extraTasks || [],
        supplyRequests: appState.supplyRequests || [],
        assetLogs: appState.assetLogs || []
      };
    }

    async function loadArchiveDataById(archiveId) {
      if (!archiveId || archiveId === 'LIVE') return getLiveOperationalSnapshot();
      if (archiveDataCache.has(archiveId)) return archiveDataCache.get(archiveId);
      const body = document.getElementById('arch-content-body');
      if (body) body.innerHTML = '<div class="p-8 text-center text-slate-500 font-bold"><span class="sim-mini-spinner mr-2"></span>Memuat arsip dari Google Drive…</div>';
      const tok = cloudConfig.apiToken ? `&token=${encodeURIComponent(cloudConfig.apiToken)}` : '';
      const res = await fetch(`${cloudConfig.webAppUrl}?action=getArchive${tok}&actorRole=${encodeURIComponent(authState.role)}&archiveId=${encodeURIComponent(archiveId)}&_=${Date.now()}`);
      const json = await res.json();
      if (!json || !json.ok || !json.archive) throw new Error(json?.message || 'Gagal membaca file arsip.');
      const data = json.archive.data || json.archive;
      archiveDataCache.set(archiveId, data);
      return data;
    }

    async function onArchiveSourceChange(srcId) {
      archiveViewState.sourceId = srcId || 'LIVE';
      renderArchiveContent();
    }

    function mergeDedupById(aArr, bArr) {
      const m = new Map();
      [...(aArr || []), ...(bArr || [])].forEach(it => {
        if (!it || it._deleted) return;
        const k = String(it.id || Math.random());
        m.set(k, it);
      });
      return Array.from(m.values());
    }

    async function resolveArchivesByDate() {
      const dFrom = normalizeISODate(document.getElementById('arch-date-from')?.value || '');
      const dTo = normalizeISODate(document.getElementById('arch-date-to')?.value || dFrom);
      const snapSel = document.getElementById('arch-date-snapshot-select');
      const info = document.getElementById('arch-date-resolve-info');
      const matching = archiveViewState.catalog.filter(a => {
        if (!a.dateMin && !a.dateMax) return true;
        const lo = a.dateMin || '0000-01-01';
        const hi = a.dateMax || '9999-12-31';
        return (!dFrom || hi >= dFrom) && (!dTo || lo <= dTo);
      });
      if (snapSel) {
        snapSel.innerHTML = `<option value="MERGED_ALL">Gabung Otomatis (Aktif + ${matching.length} Arsip Cocok)</option><option value="LIVE">Hanya Data Aktif</option>` +
          matching.map(a => `<option value="${escapeHtml(a.id)}">${escapeHtml(a.label)}</option>`).join('');
      }
      if (info) info.textContent = matching.length > 0 ? `Cocok: ${matching.length} snapshot Drive + data aktif.` : 'Tidak ada snapshot Drive di rentang ini (menampilkan data aktif).';
      renderArchiveContent();
    }

    function getArchiveDateRangePredicate() {
      if (archiveViewState.filterMode === 'DATE') {
        const dFrom = normalizeISODate(document.getElementById('arch-date-from')?.value || '');
        const dTo = normalizeISODate(document.getElementById('arch-date-to')?.value || dFrom);
        return (iso) => {
          const d = normalizeISODate(iso);
          if (!d) return false;
          if (dFrom && d < dFrom) return false;
          if (dTo && d > dTo) return false;
          return true;
        };
      }
      const sub = document.getElementById('arch-subperiod-select')?.value || 'YEAR';
      return (iso) => {
        const d = normalizeISODate(iso);
        if (!d) return false;
        const mo = Number(d.slice(5, 7));
        if (sub === 'YEAR') return true;
        if (sub === 'S1') return mo >= 1 && mo <= 6;
        if (sub === 'S2') return mo >= 7 && mo <= 12;
        if (sub === 'Q1') return mo >= 1 && mo <= 3;
        if (sub === 'Q2') return mo >= 4 && mo <= 6;
        if (sub === 'Q3') return mo >= 7 && mo <= 9;
        if (sub === 'Q4') return mo >= 10 && mo <= 12;
        if (/^M\d{2}$/.test(sub)) return mo === Number(sub.slice(1));
        return true;
      };
    }

    async function getFilteredArchiveDataset() {
      let base;
      if (archiveViewState.filterMode === 'DATE') {
        const choice = document.getElementById('arch-date-snapshot-select')?.value || 'MERGED_ALL';
        if (choice === 'LIVE') {
          base = getLiveOperationalSnapshot();
        } else if (choice === 'MERGED_ALL') {
          base = getLiveOperationalSnapshot();
          const dFrom = normalizeISODate(document.getElementById('arch-date-from')?.value || '');
          const dTo = normalizeISODate(document.getElementById('arch-date-to')?.value || dFrom);
          const matches = archiveViewState.catalog.filter(a => (!dFrom || (a.dateMax || '9999-12-31') >= dFrom) && (!dTo || (a.dateMin || '0000-01-01') <= dTo));
          for (const m of matches.slice(0, 4)) {
            const loaded = await loadArchiveDataById(m.id);
            base = {
              attendanceLogs: mergeDedupById(base.attendanceLogs, loaded.attendanceLogs),
              cleaningLogs: mergeDedupById(base.cleaningLogs, loaded.cleaningLogs),
              issues: mergeDedupById(base.issues, loaded.issues),
              badalLogs: mergeDedupById(base.badalLogs, loaded.badalLogs),
              extraTasks: mergeDedupById(base.extraTasks, loaded.extraTasks)
            };
          }
        } else {
          base = await loadArchiveDataById(choice);
        }
      } else {
        base = await loadArchiveDataById(archiveViewState.sourceId);
      }

      const pred = getArchiveDateRangePredicate();
      const selStaff = document.getElementById('arch-staff-filter')?.value || 'ALL';
      const q = (document.getElementById('arch-search-input')?.value || '').trim().toLowerCase();
      const managedIds = getManagedStaffIdSet();

      const okStaff = (sid) => (!isCoordinatorScoped() || managedIds.has(String(sid))) && (selStaff === 'ALL' || String(sid) === String(selStaff));
      const okQ = (txt) => !q || String(txt || '').toLowerCase().includes(q);

      return {
        attendanceLogs: (base.attendanceLogs || []).filter(a => a && !a._deleted && pred(a.date) && okStaff(a.staffId) && okQ(`${a.staffName} ${a.note} ${a.reason}`)),
        cleaningLogs: (base.cleaningLogs || []).filter(c => c && !c._deleted && pred(c.date || c.dateTime) && okStaff(c.staffId) && okQ(`${c.zoneName} ${c.staffName} ${c.note}`)),
        issues: (base.issues || []).filter(i => i && !i._deleted && pred(i.reportedDate || i.createdAt) && okStaff(i.staffId) && okQ(`${i.zoneName} ${i.desc} ${i.staffName}`)),
        badalLogs: (base.badalLogs || []).filter(b => b && !b._deleted && pred(b.date) && (okStaff(b.absentStaffId) || okStaff(b.substituteId)) && okQ(`${b.absentStaffName} ${b.substituteName} ${b.zoneNames}`)),
        extraTasks: (base.extraTasks || []).filter(e => e && !e._deleted && pred(e.date) && okStaff(e.staffId) && okQ(`${e.title} ${e.location} ${e.staffName}`))
      };
    }

    async function renderArchiveContent() {
      const box = document.getElementById('arch-content-body');
      if (!box) return;
      const isWaka = authState.role === 'WAKA_SARANA';
      if (isCoordinatorScoped() && getManagedStaffList().length === 0) {
        box.innerHTML = getCoordinatorEmptyStateHtml('penampil arsip');
        return;
      }

      if (archiveViewState.tab === 'catalog') {
        const list = archiveViewState.catalog;
        box.innerHTML = list.length === 0
          ? '<div class="p-8 text-center text-slate-400">Belum ada snapshot arsip di Google Drive.</div>'
          : `<div class="space-y-2">${list.map(a => `
              <div class="p-3 rounded-2xl border border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div class="font-extrabold text-slate-900">${escapeHtml(a.label)} <span class="ml-1 px-2 py-0.5 rounded-full bg-slate-200 text-slate-700 text-[9.5px] font-bold">${escapeHtml(a.jenis)}</span></div>
                  <div class="text-[10.5px] text-slate-500">${escapeHtml(a.dateMin || '-')} s.d. ${escapeHtml(a.dateMax || '-')} • Absen: ${a.counts?.absensi || 0}, Foto: ${a.counts?.foto || 0}, Kendala: ${a.counts?.kendala || 0}, Badal: ${a.counts?.badal || 0}</div>
                </div>
                <div class="flex flex-wrap gap-1.5">
                  <button type="button" onclick="reviewSnapshotById('${escapeJsAttr(a.id)}')" class="px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 font-bold">👁️ Review</button>
                  <button type="button" onclick="downloadArchiveJson('${escapeJsAttr(a.id)}')" class="px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 font-bold">⬇️ Unduh JSON</button>
                  ${isWaka ? `<button type="button" onclick="openRestorePreviewModal('${escapeJsAttr(a.id)}')" class="px-2.5 py-1.5 rounded-lg bg-indigo-700 text-white font-extrabold">♻️ Pulihkan</button>` : ''}
                </div>
              </div>`).join('')}</div>`;
        return;
      }

      try {
        const ds = await getFilteredArchiveDataset();
        archiveViewState.currentData = ds;
        if (archiveViewState.tab === 'att') {
          const h = ds.attendanceLogs.filter(isHadirAttendance).length;
          const iz = ds.attendanceLogs.filter(a => !isHadirAttendance(a)).length;
          const tl = ds.attendanceLogs.filter(isLateAttendance).length;
          box.innerHTML = `
            <div class="grid grid-cols-3 gap-2">
              <div class="p-3 rounded-xl bg-emerald-50 border border-emerald-200"><div class="text-[10px] font-bold text-emerald-700">Hadir</div><div class="text-lg font-black text-emerald-900">${h}</div></div>
              <div class="p-3 rounded-xl bg-amber-50 border border-amber-200"><div class="text-[10px] font-bold text-amber-700">Terlambat</div><div class="text-lg font-black text-amber-900">${tl}</div></div>
              <div class="p-3 rounded-xl bg-sky-50 border border-sky-200"><div class="text-[10px] font-bold text-sky-700">Izin/Lain</div><div class="text-lg font-black text-sky-900">${iz}</div></div>
            </div>
            <div class="overflow-x-auto border border-slate-200 rounded-xl"><table class="w-full text-left border-collapse text-[11.5px]">
              <thead><tr class="bg-slate-100 border-b"><th class="p-2">Tanggal</th><th class="p-2">Petugas</th><th class="p-2">Status</th><th class="p-2">Masuk</th><th class="p-2">Pulang</th><th class="p-2">Keterangan</th></tr></thead>
              <tbody class="divide-y">${ds.attendanceLogs.length ? ds.attendanceLogs.slice(0, archiveViewState.pageLimitAtt || 20).map(a => `<tr><td class="p-2 font-mono">${escapeHtml(normalizeISODate(a.date))}</td><td class="p-2 font-bold">${escapeHtml(a.staffName || '-')}</td><td class="p-2">${isHadirAttendance(a) ? 'Hadir' : escapeHtml(a.reason || a.status || 'Izin')}</td><td class="p-2 font-mono">${escapeHtml(a.checkIn || '-')}</td><td class="p-2 font-mono">${escapeHtml(a.checkOut || '-')}</td><td class="p-2">${escapeHtml(a.note || a.lateLabel || '-')}</td></tr>`).join('') : '<tr><td colspan="6" class="p-4 text-center text-slate-400">Tidak ada data absensi pada filter ini.</td></tr>'}</tbody>
            </table></div>
            ${ds.attendanceLogs.length > (archiveViewState.pageLimitAtt || 20) ? `<div class="text-center pt-2"><button type="button" onclick="archiveViewState.pageLimitAtt=(archiveViewState.pageLimitAtt||20)+20;renderArchiveContent()" class="amb-tap px-4 py-2 rounded-xl bg-slate-900 text-white font-bold text-xs">Muat Lebih Banyak (${ds.attendanceLogs.length - (archiveViewState.pageLimitAtt || 20)} baris tersisa)</button></div>` : ''}`;
        } else if (archiveViewState.tab === 'clean') {
          const archCleanLim = archiveViewState.pageLimitClean || 12;
          box.innerHTML = ds.cleaningLogs.length === 0
            ? '<div class="p-6 text-center text-slate-400">Tidak ada laporan &amp; foto kebersihan pada filter ini.</div>'
            : `<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">${ds.cleaningLogs.slice(0, archCleanLim).map(l => `
                <div class="p-3 rounded-2xl border border-slate-200 bg-white space-y-2">
                  <div><div class="font-extrabold text-slate-900">${escapeHtml(l.zoneName)}</div><div class="text-[10px] text-slate-500">${escapeHtml(l.staffName)} • ${escapeHtml(normalizeISODate(l.date || l.dateTime))}</div></div>
                  <div class="grid grid-cols-2 gap-1.5">
                    ${l.beforePhoto ? `<img src="${escapeHtml(resolvePhotoUrl(l.beforePhoto))}" onclick="openPhotoLightbox('${escapeJsAttr(l.beforePhoto)}','Sebelum - ${escapeJsAttr(l.zoneName)}','${escapeJsAttr(l.staffName)}')" loading="lazy" decoding="async" class="w-full h-24 object-cover rounded-lg cursor-pointer border"/>` : '<div class="h-24 rounded-lg bg-slate-100 flex items-center justify-center text-[10px] text-slate-400">Tanpa Foto</div>'}
                    ${l.afterPhoto ? `<img src="${escapeHtml(resolvePhotoUrl(l.afterPhoto))}" onclick="openPhotoLightbox('${escapeJsAttr(l.afterPhoto)}','Sesudah - ${escapeJsAttr(l.zoneName)}','${escapeJsAttr(l.staffName)}')" loading="lazy" decoding="async" class="w-full h-24 object-cover rounded-lg cursor-pointer border border-emerald-200"/>` : '<div class="h-24 rounded-lg bg-emerald-50 flex items-center justify-center text-[10px] text-emerald-700">✓</div>'}
                  </div>
                </div>`).join('')}</div>
              ${ds.cleaningLogs.length > archCleanLim ? `<div class="text-center pt-2"><button type="button" onclick="archiveViewState.pageLimitClean=(archiveViewState.pageLimitClean||12)+12;renderArchiveContent()" class="amb-tap px-4 py-2 rounded-xl bg-slate-900 text-white font-bold text-xs">Muat Lebih Banyak (${ds.cleaningLogs.length - archCleanLim} foto tersisa)</button></div>` : ''}`;
        } else if (archiveViewState.tab === 'issues') {
          box.innerHTML = ds.issues.length === 0
            ? '<div class="p-6 text-center text-slate-400">Tidak ada data kendala &amp; kerusakan pada filter ini.</div>'
            : `<div class="overflow-x-auto border border-slate-200 rounded-xl"><table class="w-full text-left border-collapse text-[11.5px]">
              <thead><tr class="bg-slate-100 border-b"><th class="p-2">Tgl Lapor</th><th class="p-2">Area</th><th class="p-2">Pelapor</th><th class="p-2">Deskripsi</th><th class="p-2">Status</th><th class="p-2">Foto</th></tr></thead>
              <tbody class="divide-y">${ds.issues.slice(0, archiveViewState.pageLimitIssues || 20).map(i => `<tr><td class="p-2 font-mono">${escapeHtml(normalizeISODate(i.reportedDate || i.createdAt))}</td><td class="p-2 font-bold">${escapeHtml(i.zoneName)}</td><td class="p-2">${escapeHtml(i.staffName)}</td><td class="p-2">${escapeHtml(i.desc)}</td><td class="p-2">${i.resolved ? 'Selesai' : escapeHtml(i.status || 'Terbuka')}</td><td class="p-2">${i.photo ? `<button type="button" onclick="openPhotoLightbox('${escapeJsAttr(i.photo)}','Kendala - ${escapeJsAttr(i.zoneName)}','${escapeJsAttr(i.staffName)}')" class="underline text-sky-700 font-bold">Lihat</button>` : '-'}</td></tr>`).join('')}</tbody>
            </table></div>
            ${ds.issues.length > (archiveViewState.pageLimitIssues || 20) ? `<div class="text-center pt-2"><button type="button" onclick="archiveViewState.pageLimitIssues=(archiveViewState.pageLimitIssues||20)+20;renderArchiveContent()" class="amb-tap px-4 py-2 rounded-xl bg-slate-900 text-white font-bold text-xs">Muat Lebih Banyak (${ds.issues.length - (archiveViewState.pageLimitIssues || 20)} baris tersisa)</button></div>` : ''}`;
        } else if (archiveViewState.tab === 'badal') {
          const archBadalLim = archiveViewState.pageLimitBadal || 20;
          box.innerHTML = `
            <div class="space-y-3">
              <div><div class="font-extrabold text-slate-800 mb-1">Riwayat Badal (${ds.badalLogs.length})</div>
                ${ds.badalLogs.length ? `<div class="space-y-1.5">${ds.badalLogs.slice(0, archBadalLim).map(b => `<div class="p-2.5 rounded-xl bg-amber-50 border border-amber-200"><strong>${escapeHtml(normalizeISODate(b.date))}</strong> • ${escapeHtml(b.absentStaffName)} → <strong>${escapeHtml(b.substituteName)}</strong> (${escapeHtml(b.reason || '-')})<div class="text-[10.5px] text-slate-600">${escapeHtml(b.zoneNames || '-')}</div></div>`).join('')}</div>` : '<div class="p-3 rounded-xl bg-slate-50 text-slate-400">Tidak ada riwayat badal.</div>'}
              </div>
              <div><div class="font-extrabold text-slate-800 mb-1">Tugas Tambahan / Bantuan Acara (${ds.extraTasks.length})</div>
                ${ds.extraTasks.length ? `<div class="space-y-1.5">${ds.extraTasks.slice(0, archBadalLim).map(e => `<div class="p-2.5 rounded-xl bg-indigo-50 border border-indigo-200"><strong>${escapeHtml(normalizeISODate(e.date))}</strong> • ${escapeHtml(e.staffName)} — ${escapeHtml(e.title)} (${escapeHtml(e.location)})</div>`).join('')}</div>` : '<div class="p-3 rounded-xl bg-slate-50 text-slate-400">Tidak ada tugas tambahan.</div>'}
              </div>
              ${(ds.badalLogs.length > archBadalLim || ds.extraTasks.length > archBadalLim) ? `<div class="text-center pt-1"><button type="button" onclick="archiveViewState.pageLimitBadal=(archiveViewState.pageLimitBadal||20)+20;renderArchiveContent()" class="amb-tap px-4 py-2 rounded-xl bg-slate-900 text-white font-bold text-xs">Muat Lebih Banyak</button></div>` : ''}
            </div>`;
        }
      } catch (err) {
        box.innerHTML = `<div class="p-6 text-center text-rose-700 font-bold">⚠️ ${escapeHtml(err.message || 'Gagal memuat isi arsip.')}</div>`;
      }
    }

    function reviewSnapshotById(archiveId) {
      archiveViewState.sourceId = archiveId;
      setArchiveFilterMode('PERIOD');
      populateArchiveSourceSelect();
      setArchiveTab('att');
    }

    async function downloadArchiveJson(archiveId) {
      try {
        const data = await loadArchiveDataById(archiveId);
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `${sanitizeFileSlug(archiveId)}.json`;
        a.click();
      } catch (err) { showToast('⚠️ Gagal mengunduh JSON arsip.', 'error'); }
    }

    async function exportArchiveExcel() {
      const ds = archiveViewState.currentData || await getFilteredArchiveDataset();
      const srcMeta = archiveViewState.catalog.find(a => a.id === archiveViewState.sourceId);
      const subLbl = archiveViewState.filterMode === 'DATE'
        ? `${document.getElementById('arch-date-from')?.value || ''}_sd_${document.getElementById('arch-date-to')?.value || ''}`
        : (document.getElementById('arch-subperiod-select')?.value || 'YEAR');
      return exportWorkbookXlsx({
        sourceLabel: srcMeta ? `Arsip Read-Only: ${srcMeta.label}` : 'Arsip Read-Only (Data Aktif)',
        periodLabel: subLbl,
        fileName: `SIM_SARPRAS_SMAN3_Arsip_${sanitizeFileSlug(subLbl)}.xlsx`,
        staffList: getManagedStaffList(),
        ...ds
      });
    }

    async function exportArchiveCSV() {
      const ds = archiveViewState.currentData || await getFilteredArchiveDataset();
      const rows = [['Tanggal', 'Petugas', 'Status', 'Jam Masuk', 'Jam Pulang', 'Keterangan']];
      ds.attendanceLogs.forEach(a => rows.push([normalizeISODate(a.date), a.staffName || '', isHadirAttendance(a) ? 'Hadir' : (a.reason || a.status || 'Izin'), a.checkIn || '', a.checkOut || '', (a.note || a.lateLabel || '').replace(/[\r\n]+/g, ' ')]));
      const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' }));
      a.download = `SIM_SARPRAS_SMAN3_Arsip_Absensi_${getTodayISO()}.csv`;
      a.click();
    }

    async function printArchivePDF() {
      const ds = archiveViewState.currentData || await getFilteredArchiveDataset();
      const win = window.open('', '_blank', 'width=900,height=650');
      if (!win) { showToast('Pop-up diblokir browser. Izinkan pop-up untuk mencetak PDF arsip.', 'warning'); return; }
      win.document.write(`<html><head><title>Cetak Arsip SIM SARPRAS</title><style>body{font-family:Arial,sans-serif;font-size:11px;padding:18px}table{width:100%;border-collapse:collapse;margin-top:8px}th,td{border:1px solid #999;padding:5px;text-align:left}</style></head><body><h2>SIM SARPRAS SMAN 3 KOTA SUKABUMI — ARSIP (READ-ONLY)</h2><p>Absensi: ${ds.attendanceLogs.length} | Laporan Foto: ${ds.cleaningLogs.length} | Kendala: ${ds.issues.length} | Badal: ${ds.badalLogs.length}</p><table><thead><tr><th>Tanggal</th><th>Petugas</th><th>Status</th><th>Masuk</th><th>Pulang</th></tr></thead><tbody>${ds.attendanceLogs.map(a => `<tr><td>${escapeHtml(normalizeISODate(a.date))}</td><td>${escapeHtml(a.staffName || '-')}</td><td>${isHadirAttendance(a) ? 'Hadir' : escapeHtml(a.reason || 'Izin')}</td><td>${escapeHtml(a.checkIn || '-')}</td><td>${escapeHtml(a.checkOut || '-')}</td></tr>`).join('')}</tbody></table></body></html>`);
      win.document.close();
      win.print();
    }

    async function createManualArchiveSnapshotUI() {
      if (authState.role !== 'WAKA_SARANA') return;
      const lbl = prompt('Nama snapshot manual:', `Snapshot Manual ${getTodayISO()}`);
      if (!lbl) return;
      try {
        showToast('💾 Membuat snapshot arsip di Google Drive…');
        const res = await fetch(cloudConfig.webAppUrl, {
          method: 'POST',
          body: JSON.stringify({ action: 'createArchiveSnapshot', token: cloudConfig.apiToken || '', actorRole: authState.role, actorName: getActiveUserProfileInfo().name, label: lbl })
        });
        const json = await res.json();
        if (json && json.ok) {
          showToast(`✅ Snapshot "${lbl}" berhasil disimpan ke Drive!`);
          await refreshArchiveCatalog(false);
          setArchiveTab('catalog');
        } else showToast(`⚠️ Gagal: ${json?.error || 'error'}`, 'error');
      } catch (e) { showToast('⚠️ Gagal menghubungi server Apps Script.', 'error'); }
    }

    function openOperationalResetModal() {
      if (authState.role !== 'WAKA_SARANA') return;
      document.getElementById('opres-waka-pin').value = '';
      document.getElementById('opres-confirm-word').value = '';
      document.getElementById('operational-reset-modal').classList.remove('hidden');
    }

    async function executeOperationalReset() {
      if (authState.role !== 'WAKA_SARANA') return;
      const pin = document.getElementById('opres-waka-pin').value.trim();
      const word = document.getElementById('opres-confirm-word').value.trim().toUpperCase();
      if (word !== 'RESET') { showToast('Ketik kata RESET untuk konfirmasi.', 'error'); return; }
      if (!pin) { showToast('Masukkan PIN Waka Sarana.', 'error'); return; }
      const scopes = document.getElementById('opres-scope-all').checked
        ? ['semua']
        : Array.from(document.querySelectorAll('.opres-scope:checked')).map(c => c.value);
      if (scopes.length === 0) { showToast('Pilih minimal 1 cakupan reset.', 'warning'); return; }
      const btn = document.getElementById('opres-submit-btn');
      if (btn) btn.disabled = true;
      try {
        const res = await fetch(cloudConfig.webAppUrl, {
          method: 'POST',
          body: JSON.stringify({
            action: 'resetOperationalData',
            token: cloudConfig.apiToken || '',
            actorRole: authState.role,
            actorName: getActiveUserProfileInfo().name,
            pin, scopes,
            keepOpenIssues: document.getElementById('opres-keep-open-issues').checked,
            keepActiveLoans: document.getElementById('opres-keep-active-loans').checked
          })
        });
        const json = await res.json();
        if (json && json.ok && json.state) {
          appState = { ...appState, ...json.state };
          persistAppStateSafely(false);
          document.getElementById('operational-reset-modal').classList.add('hidden');
          refreshAllActiveViews();
          await refreshArchiveCatalog(false);
          showToast(`✅ Backup "${json.backup?.label || 'MANUAL_RESET'}" aman di Drive & data operasional berhasil direset ke 0!`);
        } else {
          showToast(`⚠️ ${json?.message || json?.error || 'Reset gagal'}`, 'error');
        }
      } catch (e) {
        showToast('⚠️ Gagal terhubung ke server Apps Script.', 'error');
      } finally {
        if (btn) btn.disabled = false;
      }
    }

    async function openRestorePreviewModal(archiveId) {
      if (authState.role !== 'WAKA_SARANA') return;
      const meta = archiveViewState.catalog.find(a => a.id === archiveId);
      if (!meta) return;
      const data = await loadArchiveDataById(archiveId);
      archiveViewState.restoreTargetMeta = meta;
      archiveViewState.restoreTargetData = data;
      document.getElementById('arp-archive-label').textContent = meta.label;
      document.getElementById('arp-waka-pin').value = '';
      renderRestoreDiffTable();
      document.getElementById('archive-restore-preview-modal').classList.remove('hidden');
    }

    function closeRestorePreviewModal() {
      document.getElementById('archive-restore-preview-modal').classList.add('hidden');
    }

    function renderRestoreDiffTable() {
      const tbody = document.getElementById('arp-diff-tbody');
      const bk = archiveViewState.restoreTargetData;
      if (!tbody || !bk) return;
      const mode = document.querySelector('input[name="arp-mode"]:checked')?.value || 'MERGE';
      const cols = [
        { k: 'attendanceLogs', label: 'Absensi Petugas' },
        { k: 'cleaningLogs', label: 'Laporan & Foto Kebersihan' },
        { k: 'issues', label: 'Kendala & Kerusakan' },
        { k: 'badalLogs', label: 'Riwayat Badal' },
        { k: 'extraTasks', label: 'Tugas Tambahan' }
      ];
      tbody.innerHTML = cols.map(c => {
        const liveArr = (appState[c.k] || []).filter(x => x && !x._deleted);
        const bkArr = (bk[c.k] || []).filter(x => x && !x._deleted);
        const est = mode === 'REPLACE_OPERATIONAL' ? bkArr.length : mergeDedupById(liveArr, bkArr).length;
        return `<tr>
          <td class="py-2 px-3"><label class="flex items-center gap-2 font-bold"><input type="checkbox" class="arp-col-chk" value="${c.k}" checked onchange="renderRestoreDiffTable()"/>${c.label}</label></td>
          <td class="py-2 px-2 text-center font-mono">${liveArr.length}</td>
          <td class="py-2 px-2 text-center font-mono text-indigo-700 font-bold">${bkArr.length}</td>
          <td class="py-2 px-2 text-center font-mono text-emerald-700 font-extrabold">${est}</td>
        </tr>`;
      }).join('');
    }

    async function executeRestoreFromArchive() {
      if (authState.role !== 'WAKA_SARANA' || !archiveViewState.restoreTargetMeta) return;
      const pin = document.getElementById('arp-waka-pin').value.trim();
      if (!pin) { showToast('Masukkan PIN Waka Sarana.', 'error'); return; }
      const collections = Array.from(document.querySelectorAll('.arp-col-chk:checked')).map(c => c.value);
      if (collections.length === 0) { showToast('Pilih minimal 1 koleksi untuk dipulihkan.', 'warning'); return; }
      const mode = document.querySelector('input[name="arp-mode"]:checked')?.value || 'MERGE';
      const btn = document.getElementById('arp-confirm-btn');
      if (btn) btn.disabled = true;
      try {
        const res = await fetch(cloudConfig.webAppUrl, {
          method: 'POST',
          body: JSON.stringify({
            action: 'restoreFromArchive',
            token: cloudConfig.apiToken || '',
            actorRole: authState.role,
            actorName: getActiveUserProfileInfo().name,
            pin, mode, collections,
            archiveId: archiveViewState.restoreTargetMeta.id
          })
        });
        const json = await res.json();
        if (json && json.ok && json.state) {
          appState = { ...appState, ...json.state };
          persistAppStateSafely(false);
          closeRestorePreviewModal();
          refreshAllActiveViews();
          await refreshArchiveCatalog(false);
          showToast(`✅ Berhasil dipulihkan (${mode})! Backup darurat PRE_RESTORE tersimpan.`);
        } else {
          showToast(`⚠️ ${json?.message || json?.error || 'Pemulihan gagal'}`, 'error');
        }
      } catch (e) {
        showToast('⚠️ Gagal terhubung ke server Apps Script.', 'error');
      } finally {
        if (btn) btn.disabled = false;
      }
    }


