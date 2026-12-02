(function () {
  'use strict';
  var dow = new Date().getDay(); /* 1=Isnin ... 5=Jumaat */

  /* ---------------- Muat turun PNG / PDF (dilukis di pelayar, tanpa pustaka luar) ---------------- */
  function txt(root, sel) { var n = root.querySelector(sel); return n ? n.innerText.trim() : ''; }
  function ctext(root, sel) { var n = root.querySelector(sel); return n ? n.textContent.trim() : ''; } /* textContent: innerText kosong pada elemen tersembunyi */
  function slug(s) { return (s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'jadual-waktu'; }
  function wrap(ctx, text, maxW) {
    var words = text.split(/\s+/), out = [], cur = '';
    words.forEach(function (w) {
      var t = cur ? cur + ' ' + w : w;
      if (ctx.measureText(t).width > maxW && cur) { out.push(cur); cur = w; } else { cur = t; }
    });
    if (cur) out.push(cur);
    return out;
  }

  function buildCanvas(jw) {
    var table = jw.querySelector('.jw-table');
    var host = document.createElement('div');
    host.className = 'jw';
    host.style.cssText = 'position:absolute;left:-10000px;top:0;width:1400px;margin:0;visibility:hidden';
    var clone = table.cloneNode(true);
    clone.style.width = '1400px'; clone.style.minWidth = '1400px';
    clone.querySelectorAll('.is-today').forEach(function (n) { n.classList.remove('is-today'); });
    clone.querySelectorAll('.jw-day').forEach(function (n) { n.style.position = 'static'; }); /* sticky menggeser sel ke luar kanvas */
    host.appendChild(clone); document.body.appendChild(host);

    var ff = getComputedStyle(document.body).fontFamily;
    var tr = clone.getBoundingClientRect();
    var PAD = 28, SC = 2;
    var title = txt(jw, '.jw-title').toUpperCase(), sub = txt(jw, '.jw-sub'), foot = txt(jw, '.jw-foot');
    var footLines = foot ? foot.split(/\n+/) : [];
    var tw = Math.ceil(tr.width), th = Math.ceil(tr.height);
    var head = (title ? 44 : 0) + (sub ? 26 : 0) + (title || sub ? 14 : 0);
    var footH = footLines.length ? footLines.length * 20 + 12 : 0;
    var W = tw + PAD * 2, H = PAD + head + th + footH + PAD;

    var cv = document.createElement('canvas'); cv.width = W * SC; cv.height = H * SC;
    var ctx = cv.getContext('2d'); ctx.scale(SC, SC);
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';

    var y0 = PAD;
    if (title) { ctx.fillStyle = '#082a66'; ctx.font = '700 28px ' + ff; ctx.fillText(title, W / 2, y0 + 20); y0 += 44; }
    if (sub) { ctx.fillStyle = '#5a6580'; ctx.font = '400 16px ' + ff; ctx.fillText(sub, W / 2, y0 + 8); y0 += 26; }
    if (title || sub) y0 += 14;

    clone.querySelectorAll('th,td').forEach(function (c) {
      var r = c.getBoundingClientRect(), x = PAD + r.left - tr.left, y = y0 + r.top - tr.top, w = r.width, h = r.height;
      var cs = getComputedStyle(c), bg = cs.backgroundColor;
      if (!bg || bg === 'transparent' || bg === 'rgba(0, 0, 0, 0)') bg = '#fff';
      ctx.fillStyle = '#fff'; ctx.fillStyle = bg; ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = '#222'; ctx.lineWidth = 1.5; ctx.strokeRect(x + 0.75, y + 0.75, w - 1.5, h - 1.5);
      ctx.fillStyle = '#1b2438'; ctx.fillStyle = cs.color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      var maxW = w - 12, cls = c.classList, list = [];

      function line(text, weight, size, upper, alpha) {
        if (!text) return;
        ctx.font = weight + ' ' + size + 'px ' + ff;
        if (upper) text = text.toUpperCase();
        var ls = wrap(ctx, text, maxW);
        ls.forEach(function (t) { list.push({ t: t, f: weight + ' ' + size + 'px ' + ff, h: size + 5, a: alpha || 1 }); });
      }

      if (cls.contains('jw-break')) {
        ctx.save(); ctx.translate(x + w / 2, y + h / 2); ctx.rotate(Math.PI / 2);
        ctx.font = '500 22px ' + ff; if ('letterSpacing' in ctx) ctx.letterSpacing = '4px';
        ctx.fillText(c.textContent.trim(), 0, 0); ctx.restore();
        if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
        return;
      }
      if (cls.contains('jw-corner')) return;
      if (cls.contains('jw-col')) {
        line(ctext(c, 'strong'), 700, 15); line(ctext(c, 'small'), 400, 11, false, 0.8);
      } else if (cls.contains('jw-day')) {
        line(c.textContent.trim(), 500, 21);
      } else if (cls.contains('jw-cell')) {
        line(ctext(c, '.jw-m'), 400, 11, false, 0.85);
        var s = ctext(c, '.jw-s'), x2 = ctext(c, '.jw-x'), size = 19, sw, xw = 0;
        if (s) {
          if (x2) { ctx.font = '400 11px ' + ff; xw = ctx.measureText(x2).width + 6; }
          do { ctx.font = '600 ' + size + 'px ' + ff; sw = ctx.measureText(s).width; size--; } while (sw + xw > maxW && size >= 11);
          size++;
          if (sw + xw > maxW) {
            ctx.font = '600 13px ' + ff;
            wrap(ctx, s, maxW).forEach(function (t) { list.push({ t: t, f: '600 13px ' + ff, h: 18, a: 1 }); });
            if (x2) line(x2, 400, 11, false, 0.8);
          } else {
            list.push({ t: s, x: x2, sw: sw, xw: xw, f: '600 ' + size + 'px ' + ff, h: size + 6, a: 1 });
          }
        }
        line(ctext(c, '.jw-g'), 400, 11, true, 0.85);
      }
      var total = list.reduce(function (a, i) { return a + i.h; }, 0), cy = y + (h - total) / 2;
      list.forEach(function (i) {
        ctx.globalAlpha = i.a; ctx.font = i.f;
        if (i.x) {
          var startX = x + w / 2 - (i.sw + i.xw) / 2;
          ctx.textAlign = 'left'; ctx.fillText(i.t, startX, cy + i.h / 2);
          ctx.font = '400 11px ' + ff; ctx.globalAlpha = 0.75; ctx.fillText(i.x, startX + i.sw + 6, cy + i.h / 2);
          ctx.textAlign = 'center';
        } else {
          ctx.fillText(i.t, x + w / 2, cy + i.h / 2);
        }
        ctx.globalAlpha = 1; cy += i.h;
      });
    });

    ctx.textAlign = 'center'; ctx.fillStyle = '#5a6580'; ctx.font = '400 13px ' + ff;
    footLines.forEach(function (t, i) { ctx.fillText(t, W / 2, y0 + th + 18 + i * 20); });
    host.remove();
    return cv;
  }

  function buildPDF(jpg, iw, ih) {
    var land = iw >= ih, pw = land ? 841.89 : 595.28, ph = land ? 595.28 : 841.89, m = 24;
    var s = Math.min((pw - 2 * m) / iw, (ph - 2 * m) / ih), w = iw * s, hh = ih * s, x = (pw - w) / 2, y = (ph - hh) / 2;
    var chunks = [], len = 0, offs = [];
    function push(a) {
      if (typeof a === 'string') { var u = new Uint8Array(a.length); for (var i = 0; i < a.length; i++) u[i] = a.charCodeAt(i) & 255; a = u; }
      chunks.push(a); len += a.length;
    }
    function obj(n, body) { offs[n] = len; push(n + ' 0 obj\n' + body + '\nendobj\n'); }
    push('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
    obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
    obj(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
    obj(3, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + pw.toFixed(2) + ' ' + ph.toFixed(2) + '] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>');
    offs[4] = len;
    push('4 0 obj\n<< /Type /XObject /Subtype /Image /Width ' + iw + ' /Height ' + ih + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + jpg.length + ' >>\nstream\n');
    push(jpg); push('\nendstream\nendobj\n');
    var cs = 'q ' + w.toFixed(2) + ' 0 0 ' + hh.toFixed(2) + ' ' + x.toFixed(2) + ' ' + y.toFixed(2) + ' cm /Im0 Do Q';
    obj(5, '<< /Length ' + cs.length + ' >>\nstream\n' + cs + '\nendstream');
    var xo = len, xr = 'xref\n0 6\n0000000000 65535 f \n';
    for (var i = 1; i <= 5; i++) xr += ('0000000000' + offs[i]).slice(-10) + ' 00000 n \n';
    push(xr + 'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n' + xo + '\n%%EOF');
    return new Blob(chunks, { type: 'application/pdf' });
  }

  function download(blob, name) {
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  }

  function exportAs(jw, kind, btn) {
    btn.disabled = true;
    var fonts = (document.fonts && document.fonts.ready) ? document.fonts.ready : Promise.resolve();
    fonts.then(function () {
      var cv = buildCanvas(jw), name = slug(txt(jw, '.jw-title'));
      if (kind === 'png') {
        cv.toBlob(function (b) { download(b, name + '.png'); btn.disabled = false; }, 'image/png');
      } else {
        var bin = atob(cv.toDataURL('image/jpeg', 0.92).split(',')[1]), arr = new Uint8Array(bin.length);
        for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
        download(buildPDF(arr, cv.width, cv.height), name + '.pdf'); btn.disabled = false;
      }
    }).catch(function () { btn.disabled = false; alert('Maaf, muat turun gagal. Cuba gunakan butang Cetak > Save as PDF.'); });
  }

  /* ---------------- Paparan ---------------- */
  document.querySelectorAll('.jw').forEach(function (jw) {
    if (dow >= 1 && dow <= 5) {
      jw.querySelectorAll('[data-day="' + dow + '"]').forEach(function (n) { n.classList.add('is-today'); });
    }
    jw.querySelectorAll('[data-jw-view]').forEach(function (b) {
      b.addEventListener('click', function () { jw.setAttribute('data-view', b.getAttribute('data-jw-view')); });
    });
    var p = jw.querySelector('[data-jw-print]');
    if (p) p.addEventListener('click', function () {
      jw.classList.add('jw-print-target'); document.body.classList.add('jw-printing');
      var done = function () { jw.classList.remove('jw-print-target'); document.body.classList.remove('jw-printing'); window.removeEventListener('afterprint', done); };
      window.addEventListener('afterprint', done);
      window.print();
    });
    var png = jw.querySelector('[data-jw-png]'), pdf = jw.querySelector('[data-jw-pdf]');
    if (png) png.addEventListener('click', function () { exportAs(jw, 'png', png); });
    if (pdf) pdf.addEventListener('click', function () { exportAs(jw, 'pdf', pdf); });
  });
})();
