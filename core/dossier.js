/* Final Project Dossier (prototipe v0.1, 19 Des 2026)
 * Satu model slide → dua keluaran:
 *   - PPT (PptxGenJS, dimuat hanya saat tombol ditekan): semua slide core, yang kosong diberi teks petunjuk abu-abu.
 *   - PDF (Print browser dari layout yang sama): hanya yang terisi.
 * Aturan (Fai, 19 Des): identitas hanya di cover; summary hanya memakai teks yang ditulis mahasiswa;
 * isi = hasil, bukan review (tanpa ✓/✗, skor, status Gate, penilai teman, Written Defence);
 * desain netral, satu warna aksen (theme accent1 di PPT, bisa diganti sekali);
 * font isi dihitung per slide supaya mengisi halaman, min 13 pt (tabel 11 pt, summary 11 pt); kalau tidak muat → slide lanjutan.
 */
(function () {
  "use strict";
  var CB = window.CB;
  var D = CB.dossier = {};

  /* ---------- konstanta layout (inci, slide 16:9 13.333 × 7.5) ---------- */
  var W = 13.333, H = 7.5, MX = 0.55, TOP = 1.45, BOTTOM = 0.45, GAP = 0.18;
  var CW = W - 2 * MX, CH = H - TOP - BOTTOM;
  var ACCENT = "1F4E5F", INK = "1E2328", MUTED = "6B7280", FILL = "F3F4F6", LINE = "D9DCE1";
  var FONT = "Arial";
  var MAX_PT = 24, MIN_PT = 13, MIN_TABLE_PT = 11, MIN_SUMMARY_PT = 11, LABEL_PT = 10.5, LH = 1.22;
  var PAD = 0.12; // padding dalam kotak

  /* ---------- isi dossier: halaman core (prototipe: S1–S3) ---------- */
  // rows: baris tata letak; tiap baris = daftar ID field yang berdampingan.
  D.PAGES = [
    { S: "S1", p: 7, title: "Main commercial problems", rows: [["s1.p7.problem1"], ["s1.p7.problem2"], ["s1.p7.problem3"]] },
    { S: "S2", p: 4, title: "Primary audience", rows: [["s2.p4.primary"], ["s2.p4.secondary"]] },
    { S: "S2", p: 5, title: "Value Proposition Canvas", rows: [["s2.p5.insight"], ["s2.p5.jobs", "s2.p5.pains", "s2.p5.gains"], ["s2.p5.products_services", "s2.p5.pain_relievers", "s2.p5.gain_creators"]] },
    { S: "S2", p: 6, title: "Competitor Benchmark Matrix", rows: [["s2.p6.matrix"]] },
    { S: "S3", p: 2, title: "Brand Positioning Statement", rows: [["s3.p2.final"]], hero: true },
    { S: "S3", p: 5, title: "Promise → Proof", rows: [["s3.p5.promise_proof"]] },
    { S: "S4", p: 8, title: "Touchpoint Consistency Matrix", rows: [["s4.p8.matrix"]] },
    { S: "S4", p: 6, title: "Brand Codes Inventory", rows: [["s4.p6.have", "s4.p6.need"], ["s4.p6.owners", "s4.p6.nologo"]] },
    { S: "S4", p: 5, title: "Creative Brand Brief", rows: [["s4.p5.objective", "s4.p5.audience"], ["s4.p5.positioning"], ["s4.p5.tone", "s4.p5.mandatory"], ["s4.p5.prohibited", "s4.p5.accessibility"]] },
    { S: "S5", p: 2, title: "Business Model Canvas", rows: [["s5.p2.kp", "s5.p2.ka", "s5.p2.kr"], ["s5.p2.vp", "s5.p2.cr", "s5.p2.ch", "s5.p2.cs"], ["s5.p2.cost", "s5.p2.rev"], ["s5.p2.sentence"]] },
    { S: "S5", p: 4, title: "Pricing and survival line", rows: [["s5.p4.rows"], ["s5.p4.line", "s5.p4.survival"]] },
    { S: "S5", p: 8, title: "Our three bets", rows: [["s5.p8.bets"]] },
    { S: "S6", p: 4, title: "Customer Journey Map", rows: [["s6.p4.person"], ["s6.p4.journey"], ["s6.p4.fix"]] },
    { S: "S6", p: 5, title: "Message and Content Matrix", rows: [["s6.p5.main", "s6.p5.ask"], ["s6.p5.reasons"], ["s6.p5.test"]] },
    { S: "S6", p: 9, title: "KPI Tree", rows: [["s6.p9.target"], ["s6.p9.breakdown", "s6.p9.drivers", "s6.p9.signal"], ["s6.p9.check"]] },
    { S: "S7", p: 2, title: "Test plan", rows: [["s7.p2.bet", "s7.p2.forwhom"], ["s7.p2.who", "s7.p2.action"], ["s7.p2.prediction", "s7.p2.result"]] },
    { S: "S7", p: 4, title: "Strategy Revision Log", rows: [["s7.p4.rows"]] },
    { S: "S7", p: 5, title: "Brand Governance", rows: [["s7.p5.decides", "s7.p5.ask_before"], ["s7.p5.master"], ["s7.p5.never", "s7.p5.adapt"]] }
  ];

  /* ---------- pembacaan field → blok ---------- */
  var FIELDS = null;
  function fieldIndex() {
    if (FIELDS) return FIELDS;
    FIELDS = {};
    Object.keys(CB.specs || {}).forEach(function (S) {
      (CB.specs[S].pages || []).forEach(function (pg) { (pg.fields || []).forEach(function (f) { FIELDS[f.id] = { S: S, f: f, page: pg }; }); });
    });
    return FIELDS;
  }
  function optLabel(opts, v) {
    var hit = (opts || []).filter(function (o) { return (typeof o === "string" ? o : o.v) === v; })[0];
    var l = en(hit ? (typeof hit === "string" ? hit : hit.label) : (v || ""));
    return String(l).split(" · ")[0].trim(); // "REAL · nyata (bisa dicek…)" → "REAL"
  }
  // Template berbahasa Inggris: label app yang berbahasa Indonesia diganti di sini (isi mahasiswa tidak diubah).
  var EN = {
    "Biaya": "Cost", "Ikut naik saat audiens bertambah?": "Grows with the audience?", "Sumber uang": "Revenue stream",
    "Deadline (kapan)": "Deadline", "Janji setelah dikecilkan (tempat, waktu, siapa, seberapa)": "Promise, shrunk until true",
    "Owner (siapa yang mengerjakan bukti)": "Owner", "Proof (nyata, bernama)": "Proof", "Status bukti": "Proof status",
    "Tetap": "Fixed", "Turunan / tambahan": "Secondary", "Short name (optional)": "Short name",
    "Yes: this row is about who owns our name (a check)": "Yes (name check)"
  };
  function en(l) { l = String(l || "").trim(); return EN[l] || l; }
  function cleanLabel(l) {
    return en(l).replace(/\s*\((tambahan app|YOUR VERSION[^)]*|highest total|runner-up[^)]*)\)\s*/gi, " ").replace(/\s*:\s*$/, "").replace(/\s+/g, " ").trim();
  }
  function norm(t) { return String(t || "").toLowerCase().replace(/[^a-z0-9]/g, ""); }
  function str(v) { return v == null ? "" : String(v).trim(); }

  // Hasil: {kind:"text"|"table"|"kv", label, text?, head?, rows?, items?, hint, empty}
  D.block = function (id) {
    var meta = fieldIndex()[id]; if (!meta) return null;
    var f = meta.f, v = CB.getField(meta.S, id), b = { id: id, label: cleanLabel(f.label), hint: str(f.hint || (f.show && f.show.hint)) };
    switch (f.type) {
      case "longtext": case "text": case "copytext":
        b.kind = "text"; b.text = str(v); break;
      case "trace":
        b.kind = "text"; b.text = str(v && v.text); break;
      case "parts":
        b.kind = "text";
        var vv = v || {}, any = (f.parts || []).some(function (p) { return str(vv[p.k]); });
        if (!any) b.text = "";
        else if (f.previewTpl) b.text = f.previewTpl.replace(/\{(\w+)\}/g, function (_, k) { return str(vv[k]) || "…"; });
        else b.text = (f.parts || []).filter(function (p) { return str(vv[p.k]); }).map(function (p) { return cleanLabel(p.label) + " " + str(vv[p.k]); }).join("\n");
        break;
      case "status":
        b.kind = "text"; var st = v || {};
        b.text = str(st.status) || str(st.note) ? [optLabel(f.options, st.status).toUpperCase(), str(st.note)].filter(Boolean).join(" · ") : "";
        break;
      case "table":
        b.kind = "table";
        var tv = (v && v.rows) || {};
        b.head = [f.rowLabel || ""].concat(f.columns.map(function (c) { return c.label; }));
        b.rows = f.rows.map(function (r) { var row = tv[r.k] || {}; return [r.label].concat(f.columns.map(function (c) { return str(row[c.k]); })); })
          .concat(((v && v.extra) || []).map(function (r) { return [str(r.label)].concat(f.columns.map(function (c) { return str(r[c.k]); })); }));
        b.isEmpty = !b.rows.some(function (r) { return r.slice(1).some(Boolean); });
        if (!b.isEmpty) b.rows = b.rows.filter(function (r) { return r.slice(1).some(Boolean); });
        break;
      case "list":
        b.kind = "table";
        var its = (v && v.items) || [], ifs = f.itemFields || [];
        b.head = ifs.map(function (x) { return cleanLabel(x.label).replace(/\s*\([^)]*\)/g, ""); });
        b.rows = its.map(function (it) { return ifs.map(function (x) { return x.type === "select" ? optLabel(x.options, it[x.k]) : str(it[x.k]); }); })
          .filter(function (r) { return r.some(Boolean); });
        // kolom yang kosong di semua baris dibuang (mis. owner/deadline bila tidak ada yang PLANNED)
        if (b.rows.length) {
          var keep = b.head.map(function (_, j) { return b.rows.some(function (r) { return r[j]; }); });
          b.head = b.head.filter(function (_, j) { return keep[j]; });
          b.rows = b.rows.map(function (r) { return r.filter(function (_, j) { return keep[j]; }); });
        }
        b.isEmpty = !b.rows.length;
        if (f.wbColumns || b.label.split(" · ").length >= 3) b.label = ""; // label = daftar judul kolom → dobel
        break;
      case "shown": // teks dari halaman lain milik mahasiswa sendiri + kotak tambahan
        b.kind = "text";
        b.text = ((f.from || []).map(function (src) { return CB.shownSource ? CB.shownSource(src) : ""; }).concat([str(v)])).filter(Boolean).join("\n");
        b.label = b.label.replace(/\s*·\s*(S\d|SESSION).*$/i, "");
        break;
      default:
        b.kind = "text"; b.text = typeof v === "string" ? v.trim() : "";
    }
    if (b.kind === "text") b.isEmpty = !b.text;
    return b;
  };

  /* ---------- pengukuran teks (sama untuk PPT dan PDF) ---------- */
  var ctx = null;
  function measure(t, pt, bold) {
    if (!ctx) ctx = document.createElement("canvas").getContext("2d");
    ctx.font = (bold ? "bold " : "") + "100px " + FONT + ", 'Liberation Sans', Helvetica, sans-serif";
    return ctx.measureText(t).width / 100 * pt / 72; // inci
  }
  var SAFETY = 0.93; // PowerPoint membungkus sedikit lebih awal daripada browser
  function linesFor(text, widthIn, pt, bold) {
    var w = widthIn * SAFETY, n = 0;
    String(text).split("\n").forEach(function (para) {
      var words = para.split(/\s+/).filter(Boolean), line = "";
      if (!words.length) { n++; return; }
      words.forEach(function (wd) {
        var tryL = line ? line + " " + wd : wd;
        if (measure(tryL, pt, bold) <= w || !line) line = tryL; else { n++; line = wd; }
        while (measure(line, pt, bold) > w && line.length > 1) { // kata terlalu panjang
          var k = line.length; while (k > 1 && measure(line.slice(0, k), pt, bold) > w) k--;
          n++; line = line.slice(k);
        }
      });
      n++;
    });
    return n;
  }
  function textH(text, widthIn, pt, bold) { return linesFor(text, widthIn, pt, bold) * pt * LH / 72; }
  var LABEL_H = (LABEL_PT * 1.3) / 72 + 0.06;

  // Lebar kolom tabel: sebanding dengan panjang isi (akar), dibatasi.
  function colWidths(b, totalW, pt) {
    pt = pt || 13;
    var n = b.head.length, wts = [];
    for (var j = 0; j < n; j++) {
      var mx = Math.max(str(b.head[j]).length * 0.6, 8);
      b.rows.forEach(function (r) { mx = Math.max(mx, Math.min(str(r[j]).length, 400)); });
      wts.push(Math.sqrt(mx));
    }
    // kolom tidak boleh lebih sempit dari kata terpanjangnya (supaya kata tidak terpotong)
    var minW = [];
    for (var q = 0; q < n; q++) {
      var longest = 0;
      [b.head].concat(b.rows).forEach(function (r) { String(r[q] || "").split(/\s+/).forEach(function (wd) { longest = Math.max(longest, measure(wd, pt, true)); }); });
      minW.push(Math.min(longest / TSAFE + 2 * CELL_PX + 0.05, totalW / n * 1.6));
    }
    var sum = wts.reduce(function (a, c) { return a + c; }, 0);
    var ws = wts.map(function (x, j) { return Math.max(0.9, minW[j], totalW * x / sum); });
    var s2 = ws.reduce(function (a, c) { return a + c; }, 0);
    return ws.map(function (x) { return x * totalW / s2; });
  }
  var CELL_PX = 0.07, CELL_PY = 0.05, TSAFE = 0.9;
  function tableRowH(cells, ws, pt, bold) {
    var h = 0;
    cells.forEach(function (c, j) { h = Math.max(h, textH(str(c) || " ", (ws[j] - 2 * CELL_PX - 0.02) * TSAFE / SAFETY, pt, bold && true)); });
    return h + 2 * CELL_PY + 0.02;
  }
  function tableH(b, w, pt) {
    var ws = colWidths(b, w, pt), h = tableRowH(b.head, ws, Math.max(pt - 2, 10), true);
    b.rows.forEach(function (r) { h += tableRowH(r, ws, pt); });
    return h;
  }
  // tinggi kotak yang dibutuhkan pada ukuran pt
  function needH(b, w, pt, hero) {
    var lab = b.label ? LABEL_H : 0;
    if (b.kind === "table") return lab + tableH(b, w, pt);
    return lab + textH(b.text, w - 2 * PAD, hero ? pt * 1.25 : pt, hero) + 2 * PAD;
  }

  /* ---------- tata letak satu slide: ukuran font seragam, tinggi baris sebanding kebutuhan ---------- */
  function layoutRows(rows, opts) {
    var hasTable = rows.some(function (r) { return r.some(function (b) { return b.kind === "table"; }); });
    var minPt = opts.minPt || (hasTable ? MIN_TABLE_PT : MIN_PT);
    var maxPt = hasTable ? 18 : (opts.hero ? 30 : MAX_PT);
    for (var pt = maxPt; pt >= minPt; pt -= 0.5) {
      var need = rows.map(function (r) {
        var w = (CW - GAP * (r.length - 1)) / r.length;
        return Math.max.apply(null, r.map(function (b) { return needH(b, w, pt, opts.hero); }));
      });
      var total = need.reduce(function (a, c) { return a + c; }, 0) + GAP * (rows.length - 1);
      if (total <= CH) {
        var extra = CH - total, y = TOP, out = [];
        // sisa ruang dibagi rata ke baris teks (tabel tidak direnggangkan)
        var grow = rows.map(function (r) { return r.every(function (b) { return b.kind !== "table"; }); });
        var ng = grow.filter(Boolean).length || 0;
        rows.forEach(function (r, i) {
          var h = need[i] + (ng && grow[i] ? extra / ng : 0), w = (CW - GAP * (r.length - 1)) / r.length;
          r.forEach(function (b, j) { out.push({ b: b, x: MX + j * (w + GAP), y: y, w: w, h: h }); });
          y += h + GAP;
        });
        return { pt: pt, boxes: out };
      }
    }
    return null;
  }

  // Pecah isi yang tidak muat: teks per kalimat, tabel per baris.
  function splitBlock(b) {
    if (b.kind === "table") {
      if (b.rows.length < 2) return null;
      var m = Math.ceil(b.rows.length / 2);
      return [Object.assign({}, b, { rows: b.rows.slice(0, m) }), Object.assign({}, b, { rows: b.rows.slice(m), label: b.label ? b.label + " (continued)" : "" })];
    }
    var parts = b.text.split(/(?<=[.!?;])\s+|\n+/).filter(Boolean);
    if (parts.length < 2) parts = b.text.split(/\s+/).filter(Boolean); // satu paragraf tanpa titik: pecah per kata
    if (parts.length < 2) return null;
    var half = Math.ceil(parts.length / 2);
    return [Object.assign({}, b, { text: parts.slice(0, half).join(" ") }), Object.assign({}, b, { text: parts.slice(half).join(" "), label: b.label ? b.label + " (continued)" : "" })];
  }

  // Satu halaman core → satu slide atau lebih.
  function paginate(rows, opts) {
    var L = layoutRows(rows, opts);
    if (L) return [L];
    if (rows.length > 1) { // isi slide sepenuh mungkin: ambil baris sebanyak yang muat, sisanya ke slide berikut
      var k = rows.length - 1;
      while (k > 0 && !layoutRows(rows.slice(0, k), opts)) k--;
      if (k > 0) return [layoutRows(rows.slice(0, k), opts)].concat(paginate(rows.slice(k), opts));
      return paginate([rows[0]], opts).concat(paginate(rows.slice(1), opts));
    }
    var r = rows[0];
    if (r.length > 1) { // baris berdampingan tidak muat: coba dua-dua dulu, baru satu per baris
      if (r.length > 2) { var pairs = []; for (var q = 0; q < r.length; q += 2) pairs.push(r.slice(q, q + 2)); if (layoutRows([pairs[0]], opts)) return paginate(pairs, opts); }
      return paginate(r.map(function (b) { return [b]; }), opts);
    }
    var sp = splitBlock(r[0]);
    if (!sp) { return [{ pt: opts.hero ? 30 : MIN_PT, boxes: [{ b: r[0], x: MX, y: TOP, w: CW, h: CH }], overflow: true }]; }
    return paginate([[sp[0]]], opts).concat(paginate([[sp[1]]], opts));
  }

  // Petunjuk pengganti untuk slot kosong yang petunjuk aslinya hanya bermakna di dalam app.
  var HINTS = {
    "s2.p4.primary": "The audience you design for, and why it scored highest.",
    "s2.p4.secondary": "The runner-up audience you activate later, and why.",
    "s3.p2.final": "For [segment] who [insight], [name] is the [category] that [benefit], because [proof].",
    "s7.p5.master": "One place for the master file of your brand codes, and one version rule.",
    "s6.p4.person": "A name and one line: who they are, and the moment they first meet you."
  };

  /* ---------- model deck ---------- */
  // mode "ppt": slide core kosong tetap ada (petunjuk abu-abu). mode "pdf": hanya yang terisi.
  D.build = function (mode) {
    var data = CB.data || {}, id = data.identifier || {}, slides = [];
    var withEmpty = mode === "ppt";
    function placeholder(b) {
      if (b.kind === "table") { // tabel kosong tetap berbentuk tabel, supaya bisa diisi langsung di PPT
        var meta = fieldIndex()[b.id], f = meta && meta.f, rows;
        if (f && f.type === "table") rows = f.rows.map(function (r) { return [r.label].concat(f.columns.map(function () { return ""; })); });
        else { var hd = ((f && f.itemFields) || []).map(function (x) { return cleanLabel(x.label).replace(/\s*\([^)]*\)/g, ""); });
          b = Object.assign({}, b, { head: hd }); rows = [0, 1, 2].map(function () { return hd.map(function () { return ""; }); }); }
        return Object.assign({}, b, { rows: rows, placeholder: true, label: (b.label ? b.label + " · " : "") + "NOT FILLED YET" });
      }
      var h = HINTS[b.id] || String(b.hint || "").replace(/^[\s—–-]+|[\s—–-]+$/g, "");
      h = h.charAt(0).toUpperCase() + h.slice(1);
      if (/sync|tambahan app|tombol|HTML tool|hlm\.|klik/i.test(h)) h = "";
      return Object.assign({}, b, { placeholder: true, kind: "text", text: "Not filled yet." + (h ? " " + h : "") });
    }
    function prep(ids, title) {
      return ids.map(function (x) { var b = D.block(x); if (b && title && norm(b.label) === norm(title)) b.label = ""; return b; }).filter(Boolean)
        .map(function (b) { return b.isEmpty ? (withEmpty ? placeholder(b) : null) : b; }).filter(Boolean);
    }

    slides.push({ type: "cover", project: id.project_name || "", name: id.full_name || "", nim: id.nim || "", group: id.group_id || "" });

    // Summary: hanya teks mahasiswa sendiri; slot kosong → petunjuk (PPT) atau hilang (PDF).
    var sum1 = [["s3.p2.final"], ["s2.p4.primary", "s2.p5.insight"], ["s6.p5.main", "s6.p5.ask", "s6.p9.target"]];
    var sum2 = [["s1.p7.problem1"], ["s5.p2.sentence", "s5.p4.survival"], ["s7.p2.action", "s7.p2.prediction"]];
    [["Summary", "The brand on one page", sum1], ["Summary", "The project in one story", sum2]].forEach(function (s) {
      var rows = s[2].map(prep).filter(function (r) { return r.length; });
      if (!rows.length) return;
      paginate(rows, { minPt: MIN_SUMMARY_PT }).forEach(function (L, i) { slides.push({ type: "content", section: s[0], title: s[1] + (i ? " (continued)" : ""), L: L }); });
    });

    D.PAGES.forEach(function (pg) {
      var spec = CB.specs[pg.S], sec = "0" + spec.n + " · " + spec.title;
      var rows = pg.rows.map(function (r) { return prep(r, pg.title); }).filter(function (r) { return r.length; });
      if (!rows.length) return;
      paginate(rows, { hero: pg.hero }).forEach(function (L, i) {
        slides.push({ type: "content", section: sec, title: pg.title + (i ? " (continued)" : ""), L: L, hero: pg.hero });
      });
    });

    // Penutup: hanya teks mahasiswa yang menyebut hal belum selesai.
    var next = [];
    var cant = D.block("s7.p9.cant"); if (cant && !cant.isEmpty) next.push([Object.assign(cant, { label: "What we couldn't fix yet" })]);
    var pp = CB.getField("S3", "s3.p5.promise_proof"), open = ((pp && pp.items) || []).filter(function (it) { return it.status === "planned" || it.status === "unknown"; });
    if (open.length) next.push([{ kind: "table", label: "Promises still to prove", head: ["PROMISE", "STATUS", "WHAT HAPPENS NEXT"],
      rows: open.map(function (it) { return [str(it.promise), it.status === "planned" ? "PLANNED" : "UNKNOWN", it.status === "planned" ? [str(it.owner), str(it.deadline)].filter(Boolean).join(" · ") : str(it.shrunk)]; }) }]);
    if (next.length) paginate(next, {}).forEach(function (L, i) { slides.push({ type: "content", section: "Next steps", title: "What happens next" + (i ? " (continued)" : ""), L: L }); });
    else if (withEmpty) slides.push({ type: "content", section: "Next steps", title: "What happens next", L: layoutRows([[{ kind: "text", label: "Next steps", text: "Not filled yet. What is still unproven, who works on it, and by when.", placeholder: true }]], {}) });
    return slides;
  };

  /* ---------- keluaran HTML (pratinjau + PDF) ---------- */
  function esc(s) { return CB.util.esc(s); }
  function hex(c) { return "#" + c; }
  D.renderHTML = function (host, slides) {
    host.innerHTML = "";
    slides.forEach(function (s, i) {
      var el = document.createElement("section"); el.className = "dz-slide";
      var html = "";
      if (s.type === "cover") {
        html += '<div class="dz-coverbar"></div>' +
          '<div class="dz-coverkick">CAPSTONE: COMMERCIAL BRANDING · FINAL PROJECT</div>' +
          '<div class="dz-covertitle">' + esc(s.project) + "</div>" +
          '<div class="dz-covermeta"><b>' + esc(s.name) + "</b><br>NIM " + esc(s.nim) + (s.group && s.group !== "LAIN" ? " · " + esc(s.group) : "") + "<br>Vokasi UI · Product Manager / Business Stream · 2026</div>";
      } else {
        html += '<div class="dz-sec">' + esc(s.section) + '</div><div class="dz-title">' + esc(s.title) + '</div><div class="dz-rule"></div>';
        s.L.boxes.forEach(function (bx) {
          var b = bx.b, st = "left:" + bx.x + "in;top:" + bx.y + "in;width:" + bx.w + "in;height:" + bx.h + "in;";
          var inner = b.label ? '<div class="dz-label">' + esc(b.label) + "</div>" : "";
          if (b.kind === "table") {
            var ws = colWidths(b, bx.w, s.L.pt), hpt = Math.max(s.L.pt - 2, 10);
            inner += '<table class="dz-table" style="font-size:' + s.L.pt + 'pt"><colgroup>' + ws.map(function (w) { return '<col style="width:' + w + 'in">'; }).join("") + "</colgroup>" +
              '<tr>' + b.head.map(function (h) { return '<th style="font-size:' + hpt + 'pt">' + esc(h) + "</th>"; }).join("") + "</tr>" +
              b.rows.map(function (r) { return "<tr>" + r.map(function (c, j) { return "<td" + (j === 0 && b.head[0] === "" ? ' class="dz-rowh"' : "") + ">" + esc(c) + "</td>"; }).join("") + "</tr>"; }).join("") + "</table>";
            html += '<div class="dz-box dz-tablebox" style="' + st + '">' + inner + "</div>";
          } else {
            var pt = s.hero ? s.L.pt * 1.25 : s.L.pt;
            inner += '<div class="dz-text' + (b.placeholder ? " dz-ph" : "") + (s.hero ? " dz-hero" : "") + '" style="font-size:' + pt + 'pt">' + esc(b.text).replace(/\n/g, "<br>") + "</div>";
            html += '<div class="dz-box" style="' + st + '">' + inner + "</div>";
          }
        });
      }
      html += '<div class="dz-num">' + (i + 1) + "</div>";
      el.innerHTML = html;
      host.appendChild(el);
    });
  };

  /* ---------- keluaran PPT ---------- */
  function loadPptx() {
    if (window.PptxGenJS) return Promise.resolve(window.PptxGenJS);
    return new Promise(function (res, rej) {
      var s = document.createElement("script"); s.src = "vendor/pptxgen.bundle.js?v=3.12.0";
      s.onload = function () { res(window.PptxGenJS); }; s.onerror = function () { rej(new Error("PptxGenJS gagal dimuat")); };
      document.head.appendChild(s);
    });
  }
  D.toPptx = function (slides, fileName) {
    return loadPptx().then(function (P) {
      var pres = new P(); pres.layout = "LAYOUT_WIDE";
      pres.title = "Final Project Dossier"; pres.theme = { headFontFace: FONT, bodyFontFace: FONT };
      var A = pres.SchemeColor ? pres.SchemeColor.accent1 : ACCENT; // warna aksen = theme, bisa diganti sekali
      slides.forEach(function (s, i) {
        var sl = pres.addSlide();
        if (s.type === "cover") {
          sl.addShape(pres.ShapeType.rect, { x: 0, y: 0, w: 0.35, h: H, fill: { color: A }, line: { type: "none" } });
          sl.addText("CAPSTONE: COMMERCIAL BRANDING · FINAL PROJECT", { x: 1.1, y: 1.6, w: 11, h: 0.4, fontFace: FONT, fontSize: 14, bold: true, color: A, charSpacing: 1, margin: 0 });
          sl.addText(s.project, { x: 1.1, y: 2.1, w: 11.2, h: 1.8, fontFace: FONT, fontSize: 48, bold: true, color: INK, valign: "top", margin: 0, fit: "shrink" });
          sl.addText([
            { text: s.name, options: { bold: true, breakLine: true } },
            { text: "NIM " + s.nim + (s.group && s.group !== "LAIN" ? " · " + s.group : ""), options: { breakLine: true } },
            { text: "Vokasi UI · Product Manager / Business Stream · 2026" }
          ], { x: 1.1, y: 4.6, w: 11, h: 1.4, fontFace: FONT, fontSize: 18, color: INK, valign: "top", margin: 0, lineSpacingMultiple: 1.15 });
        } else {
          sl.addText(s.section.toUpperCase(), { x: MX, y: 0.35, w: CW, h: 0.3, fontFace: FONT, fontSize: 11, bold: true, color: A, charSpacing: 1, margin: 0 });
          sl.addText(s.title, { x: MX, y: 0.62, w: CW, h: 0.6, fontFace: FONT, fontSize: 28, bold: true, color: INK, margin: 0, valign: "top" });
          sl.addShape(pres.ShapeType.line, { x: MX, y: 1.27, w: CW, h: 0, line: { color: LINE, width: 1 } });
          s.L.boxes.forEach(function (bx) {
            var b = bx.b, y = bx.y;
            if (b.kind !== "table") sl.addShape(pres.ShapeType.rect, { x: bx.x, y: bx.y, w: bx.w, h: bx.h, fill: { color: FILL }, line: { type: "none" } });
            if (b.label) {
              sl.addText(b.label.toUpperCase(), { x: bx.x + (b.kind === "table" ? 0 : PAD), y: y + (b.kind === "table" ? 0 : 0.06), w: bx.w - 2 * PAD, h: LABEL_H, fontFace: FONT, fontSize: LABEL_PT, bold: true, color: A, margin: 0, valign: "top" });
              y += LABEL_H;
            }
            if (b.kind === "table") {
              var ws = colWidths(b, bx.w, s.L.pt), hpt = Math.max(s.L.pt - 2, 10);
              var rows = [b.head.map(function (h) { return { text: h, options: { bold: true, fontSize: hpt, color: "FFFFFF", fill: { color: A } } }; })]
                .concat(b.rows.map(function (r) { return r.map(function (c, j) { return { text: str(c), options: j === 0 && b.head[0] === "" ? { bold: true } : {} }; }); }));
              sl.addTable(rows, { x: bx.x, y: y, w: bx.w, colW: ws, fontFace: FONT, fontSize: s.L.pt, color: INK, valign: "top",
                border: { type: "solid", pt: 0.75, color: LINE }, margin: [CELL_PY * 72, CELL_PX * 72, CELL_PY * 72, CELL_PX * 72], autoPage: false });
            } else {
              var pt = s.hero ? s.L.pt * 1.25 : s.L.pt;
              sl.addText(b.text, { x: bx.x, y: y + (b.label ? 0 : 0), w: bx.w, h: bx.h - (y - bx.y), fontFace: FONT, fontSize: pt, bold: !!s.hero,
                color: b.placeholder ? "9CA3AF" : INK, italic: !!b.placeholder, valign: "top", margin: [PAD * 72, PAD * 72, PAD * 72, PAD * 72], lineSpacingMultiple: 1.05, fit: "none" });
            }
          });
        }
        sl.addText(String(i + 1), { x: W - MX - 0.6, y: H - 0.38, w: 0.6, h: 0.25, fontFace: FONT, fontSize: 10, color: MUTED, align: "right", margin: 0 });
      });
      return pres.writeFile({ fileName: fileName });
    });
  };

  D.fileBase = function () {
    var id = (CB.data && CB.data.identifier) || {};
    return (id.nim || "dossier") + "_final-project-dossier";
  };
})();
