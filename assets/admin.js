(function () {
  'use strict';
  var input = document.getElementById('jw-data'), app = document.getElementById('jw-app');
  if (!input || !app) return;

  var DAYS = ['ISN', 'SEL', 'RAB', 'KHA', 'JUM'], DAYL = ['Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat'];
  var FIELDS = ['s', 'x', 'g', 'm', 'k'];
  var S = null, drag = null;
  try { S = JSON.parse(input.value); } catch (e) {}
  if (!S || !S.cols) S = { cols: [], cells: [] };
  for (var d0 = 0; d0 < 5; d0++) S.cells[d0] = S.cells[d0] || [];

  function save() { input.value = JSON.stringify(S); }
  function change() { save(); render(); }
  function h(tag, cls, txt) { var n = document.createElement(tag); if (cls) n.className = cls; if (txt != null) n.textContent = txt; return n; }
  function btn(txt, fn, cls) { var b = h('button', cls || 'button', txt); b.type = 'button'; b.addEventListener('click', fn); return b; }
  function lum(hex) {
    var m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return 0;
    var n = parseInt(m[1], 16); return 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255);
  }
  function covering(d, i, except) {
    return S.cells[d].find(function (c) { return c !== except && i >= c.c && i < c.c + c.w; });
  }
  function freeSpan(d, i, except) {
    var k = 0;
    while (i + k < S.cols.length && !S.cols[i + k].b && !covering(d, i + k, except)) k++;
    return k;
  }
  function remove(d, ce) { var ix = S.cells[d].indexOf(ce); if (ix > -1) S.cells[d].splice(ix, 1); }
  function periods() { return S.cols.filter(function (c) { return !c.b; }).length; }

  /* ---------- Lajur ---------- */
  function moveCol(i, dir) {
    var j = i + dir; if (j < 0 || j >= S.cols.length) return;
    var hit = [];
    S.cells.forEach(function (row) { row.forEach(function (c) {
      if (c.w > 1 && c.c <= Math.max(i, j) && c.c + c.w - 1 >= Math.min(i, j)) hit.push(c);
    }); });
    if (hit.length && !confirm('Sel yang bergabung di lajur ini akan dipisahkan. Teruskan?')) return;
    hit.forEach(function (c) { c.w = 1; });
    var t = S.cols[i]; S.cols[i] = S.cols[j]; S.cols[j] = t;
    S.cells.forEach(function (row) { row.forEach(function (c) { if (c.c === i) c.c = j; else if (c.c === j) c.c = i; }); });
    change();
  }
  function delCol(i) {
    if (!confirm('Padam lajur ini beserta kandungannya?')) return;
    S.cols.splice(i, 1);
    S.cells.forEach(function (row, d) {
      for (var k = row.length - 1; k >= 0; k--) {
        var c = row[k];
        if (c.c > i) c.c--;
        else if (c.c === i) { if (c.w > 1) c.w--; else row.splice(k, 1); }
        else if (c.c + c.w > i) c.w--;
      }
    });
    change();
  }

  /* ---------- Drag & drop ---------- */
  function clearOver() { app.querySelectorAll('.is-over').forEach(function (n) { n.classList.remove('is-over'); }); }
  function dropTarget(el, get) {
    el.addEventListener('dragover', function (ev) {
      if (!drag) return; ev.preventDefault();
      ev.dataTransfer.dropEffect = (ev.ctrlKey || ev.altKey) ? 'copy' : 'move'; el.classList.add('is-over');
    });
    el.addEventListener('dragleave', function () { el.classList.remove('is-over'); });
    el.addEventListener('drop', function (ev) {
      ev.preventDefault(); el.classList.remove('is-over');
      if (!drag) return;
      var src = drag; drag = null;
      doDrop(src, get(), ev.ctrlKey || ev.altKey);
    });
  }
  function doDrop(src, tgt, copy) {
    var sc = src.cell;
    if (tgt.slot) {
      if (!copy) remove(src.d, sc);
      var fs = Math.max(1, freeSpan(tgt.d, tgt.i, null));
      var nc = {}; Object.keys(sc).forEach(function (k) { nc[k] = sc[k]; });
      nc.c = tgt.i; nc.w = Math.max(1, Math.min(sc.w, fs));
      S.cells[tgt.d].push(nc);
    } else {
      var tc = tgt.cell; if (tc === sc) return;
      FIELDS.forEach(function (f) {
        if (copy) tc[f] = sc[f]; else { var t = tc[f]; tc[f] = sc[f]; sc[f] = t; }
      });
    }
    change();
  }

  /* ---------- Modal sunting sel ---------- */
  function openModal(d, ce, isNew) {
    var ov = h('div', 'jwa-ov'), box = h('div', 'jwa-box'), f = {};
    box.appendChild(h('h3', '', DAYL[d] + ' — ' + (S.cols[ce.c].l ? 'Waktu ' + S.cols[ce.c].l : 'Sel')));
    function row(label, type, val, ph) {
      var l = h('label'); l.appendChild(h('span', '', label));
      var i = document.createElement('input'); i.type = type; i.value = val || ''; if (ph) i.placeholder = ph;
      l.appendChild(i); box.appendChild(l); return i;
    }
    f.s = row('Subjek / mata pelajaran', 'text', ce.s, 'cth. SEJ, BM, MAT');
    f.x = row('Nota kecil (pilihan)', 'text', ce.x, 'cth. MS 1');
    f.g = row('Guru (pilihan)', 'text', ce.g, 'cth. TING SY');
    f.m = row('Masa khas (pilihan, jika berbeza daripada lajur)', 'text', ce.m, 'cth. 13:30 - 14:30');
    var max = Math.max(1, freeSpan(d, ce.c, ce));
    f.w = row('Bilangan lajur (gabung) — maksimum ' + max, 'number', ce.w);
    f.w.min = 1; f.w.max = max;
    var cl = h('label', 'jwa-color'), chk = document.createElement('input'); chk.type = 'checkbox'; chk.checked = !!ce.k;
    var col = document.createElement('input'); col.type = 'color'; col.value = ce.k || '#ffe9a8';
    cl.appendChild(chk); cl.appendChild(h('span', '', 'Warna latar')); cl.appendChild(col); box.appendChild(cl);
    var bar = h('div', 'jwa-actions');
    function close() { document.removeEventListener('keydown', onKey); ov.remove(); }
    function cancel() { if (isNew) remove(d, ce); close(); }
    function commit() {
      ce.s = f.s.value.trim(); ce.x = f.x.value.trim(); ce.g = f.g.value.trim(); ce.m = f.m.value.trim();
      ce.w = Math.max(1, Math.min(max, parseInt(f.w.value, 10) || 1));
      ce.k = chk.checked ? col.value : '';
      if (!ce.s && !ce.x && !ce.g && !ce.m) remove(d, ce);
      close(); change();
    }
    function onKey(ev) { if (ev.key === 'Escape') cancel(); }
    bar.appendChild(btn('Simpan', commit, 'button button-primary'));
    if (!isNew) bar.appendChild(btn('Padam', function () { remove(d, ce); close(); change(); }, 'button jwa-del'));
    bar.appendChild(btn('Batal', cancel));
    box.appendChild(bar);
    box.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' && ev.target.tagName === 'INPUT' && ev.target.type !== 'checkbox') { ev.preventDefault(); commit(); } });
    ov.addEventListener('mousedown', function (ev) { if (ev.target === ov) cancel(); });
    document.addEventListener('keydown', onKey);
    ov.appendChild(box); document.body.appendChild(ov); f.s.focus();
  }

  /* ---------- Paparan ---------- */
  function inp(val, ph, fn) {
    var i = document.createElement('input'); i.type = 'text'; i.value = val || ''; i.placeholder = ph;
    i.addEventListener('input', function () { fn(i.value); });
    i.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') ev.preventDefault(); });
    return i;
  }
  function cellEl(d, ce) {
    var e = h('div', 'jwa-cell'); e.draggable = true; e.tabIndex = 0;
    e.style.gridRow = String(d + 2); e.style.gridColumn = (ce.c + 2) + ' / span ' + ce.w;
    if (ce.k) { e.style.background = ce.k; e.style.color = lum(ce.k) > 150 ? '#1b2438' : '#fff'; }
    if (ce.m) e.appendChild(h('small', 'jwa-m', ce.m));
    var line = h('div', 'jwa-line'); line.appendChild(h('strong', '', ce.s || '—'));
    if (ce.x) line.appendChild(h('em', '', ce.x)); e.appendChild(line);
    if (ce.g) e.appendChild(h('small', 'jwa-g', ce.g));
    e.addEventListener('click', function () { openModal(d, ce, false); });
    e.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); openModal(d, ce, false); } });
    e.addEventListener('dragstart', function (ev) { drag = { d: d, cell: ce }; ev.dataTransfer.effectAllowed = 'copyMove'; ev.dataTransfer.setData('text/plain', 'jw'); e.classList.add('is-drag'); });
    e.addEventListener('dragend', function () { drag = null; e.classList.remove('is-drag'); clearOver(); });
    dropTarget(e, function () { return { d: d, cell: ce }; });
    return e;
  }
  function slotEl(d, i) {
    var e = h('div', 'jwa-slot', '+'); e.tabIndex = 0; e.title = 'Tambah';
    e.style.gridRow = String(d + 2); e.style.gridColumn = String(i + 2);
    function add() { var ce = { c: i, w: 1, s: '', x: '', g: '', m: '', k: '' }; S.cells[d].push(ce); openModal(d, ce, true); }
    e.addEventListener('click', add);
    e.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); add(); } });
    dropTarget(e, function () { return { d: d, i: i, slot: true }; });
    return e;
  }

  function render() {
    app.innerHTML = '';
    var bar = h('div', 'jwa-bar');
    bar.appendChild(btn('+ Lajur waktu', function () { S.cols.push({ l: String(periods() + 1), t: '', b: 0 }); change(); }));
    bar.appendChild(btn('+ Lajur REHAT', function () { S.cols.push({ l: 'REHAT', t: '', b: 1 }); change(); }));
    bar.appendChild(h('span', 'jwa-hint', 'Klik petak “+” untuk tambah · klik sel untuk sunting · seret untuk alih · Ctrl/Alt + seret untuk salin · seret ke sel lain untuk tukar.'));
    app.appendChild(bar);
    if (!S.cols.length) { app.appendChild(h('p', '', 'Tambah lajur waktu dahulu.')); return; }

    var scroll = h('div', 'jwa-scroll'), grid = h('div', 'jwa-grid');
    grid.style.gridTemplateColumns = '56px ' + S.cols.map(function (c) { return c.b ? '60px' : 'minmax(112px,1fr)'; }).join(' ');

    S.cols.forEach(function (c, i) {
      var th = h('div', 'jwa-th' + (c.b ? ' is-break' : '')); th.style.gridRow = '1'; th.style.gridColumn = String(i + 2);
      th.appendChild(inp(c.l, c.b ? 'REHAT' : 'Bil.', function (v) { c.l = v; save(); }));
      th.appendChild(inp(c.t, '00:00 - 00:30', function (v) { c.t = v; save(); }));
      var ctl = h('div', 'jwa-ctl');
      ctl.appendChild(btn('‹', function () { moveCol(i, -1); }, 'button button-small')); ctl.lastChild.title = 'Alih ke kiri';
      ctl.appendChild(btn('›', function () { moveCol(i, 1); }, 'button button-small')); ctl.lastChild.title = 'Alih ke kanan';
      ctl.appendChild(btn('×', function () { delCol(i); }, 'button button-small jwa-del')); ctl.lastChild.title = 'Padam lajur';
      th.appendChild(ctl); grid.appendChild(th);
      if (c.b) {
        var br = h('div', 'jwa-break', c.l || 'REHAT'); br.style.gridRow = '2 / span 5'; br.style.gridColumn = String(i + 2); grid.appendChild(br);
      }
    });

    DAYS.forEach(function (dn, d) {
      var lab = h('div', 'jwa-day', dn); lab.title = DAYL[d]; lab.style.gridRow = String(d + 2); lab.style.gridColumn = '1'; grid.appendChild(lab);
      for (var i = 0; i < S.cols.length; i++) {
        if (S.cols[i].b) continue;
        var cv = covering(d, i, null);
        if (cv) { if (cv.c === i) grid.appendChild(cellEl(d, cv)); }
        else grid.appendChild(slotEl(d, i));
      }
    });
    scroll.appendChild(grid); app.appendChild(scroll);
  }

  var form = input.closest('form'); if (form) form.addEventListener('submit', save);
  save(); render();
})();
