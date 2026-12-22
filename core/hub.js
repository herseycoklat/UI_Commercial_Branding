/* core/hub.js — halaman utama: identitas, status sesi, Leadership Log, impor file. */
(function () {
  "use strict";
  var CB = window.CB, U = CB.util;
  var SESSION_IDS = ["S1", "S2", "S3", "S4", "S5", "S6", "S7", "S8"];
  // Sesi yang halamannya sudah ada di repo. Ditambah oleh chat pembangun saat sesi baru di-deploy.
  var LIVE_PAGES = ["S1", "S2", "S3", "S4", "S5", "S6", "S7", "S8"];

  function fld(id, label, input, help) {
    var d = U.el("div", { class: "fld" });
    d.appendChild(U.el("label", { for: id, text: label }));
    d.appendChild(input);
    if (help) d.appendChild(U.el("div", { class: "help", text: help }));
    d.appendChild(U.el("div", { class: "err", id: "err_" + id }));
    return d;
  }
  function inp(id, type, extra) {
    var i = U.el("input", Object.assign({ id: id, name: id, type: type || "text", autocomplete: "off" }, extra || {}));
    return i;
  }
  function projectSelect(id, value) {
    var s = U.el("select", { id: id, name: id });
    s.appendChild(U.el("option", { value: "", text: "— pilih proyekmu —" }));
    var groups = { group: "Proyek grup", individual: "Proyek individu" };
    Object.keys(groups).forEach(function (t) {
      var og = U.el("optgroup", { label: groups[t] });
      CB.projects.filter(function (p) { return p.type === t; }).forEach(function (p) {
        og.appendChild(U.el("option", { value: p.group_id, text: p.group_id + " · " + p.project_name }));
      });
      s.appendChild(og);
    });
    var og2 = U.el("optgroup", { label: "Lainnya" });
    og2.appendChild(U.el("option", { value: CB.CUSTOM_PROJECT, text: "+ Proyek lain (tidak ada di daftar)" }));
    s.appendChild(og2);
    if (value) s.value = value;
    return s;
  }
  /* Kotak nama proyek sendiri: tampil hanya bila "Proyek lain" dipilih. */
  function customProjectField(sel, initial) {
    var i = inp("project_custom", "text", { placeholder: "Nama proyek, mis. Kampanye peluncuran produk X", maxlength: "160" });
    i.value = initial || "";
    var f = fld("project_custom", "Nama proyekmu", i, "Dipakai bila proyekmu belum ada di daftar. Beri tahu dosen supaya anggota timmu bisa digabung.");
    f.classList.add("full");
    function sync() { f.style.display = sel.value === CB.CUSTOM_PROJECT ? "" : "none"; }
    sel.addEventListener("change", sync); sync();
    return { el: f, input: i };
  }
  function showErrs(errs, ids) {
    ids.forEach(function (k) { var e = document.getElementById("err_" + k); if (e) e.textContent = errs[k] || ""; });
  }

  function importButton(label) {
    var wrap = U.el("span");
    var file = U.el("input", { type: "file", accept: ".json,application/json", class: "hidden", id: "importFile" });
    var b = U.el("button", { class: "btn", type: "button", text: label || "Lanjutkan dari file (.json)" });
    b.onclick = function () { file.click(); };
    file.onchange = function () {
      var f = file.files[0]; file.value = ""; if (!f) return;
      CB.importFile(f).then(function (d) {
        var nim = d.identifier.nim, local = CB.loadLocal(nim);
        var cur = CB.data && CB.data.identifier.nim;
        var paras = ["File milik <b>" + U.esc(d.identifier.full_name) + "</b> · NIM " + U.esc(nim) + " · " + U.esc(d.identifier.group_id) + ".",
          "Disimpan terakhir: " + U.esc(U.fmtDate(d.saved_at)) + "."];
        if (cur && cur !== nim) paras.push("Kamu sedang masuk sebagai NIM " + U.esc(cur) + ". Setelah impor, kamu masuk sebagai NIM " + U.esc(nim) + ".");
        if (local) paras.push("Browser ini sudah menyimpan data untuk NIM " + U.esc(nim) + " (terakhir " + U.esc(U.fmtDate(local.saved_at)) + "). <b>Data browser itu akan ditimpa isi file.</b>");
        return CB.modal({ title: "Lanjutkan dari file?", paras: paras, buttons: [{ label: "Batal", value: false, cls: "ghost" }, { label: "Ya, pakai file ini", value: true, cls: "primary" }] })
          .then(function (ok) { if (ok) { CB.acceptImport(d); render(); } });
      }).catch(function (e) {
        CB.modal({ title: "File tidak bisa dibuka", paras: [U.esc(e.message), "Pastikan kamu memilih file .json yang diunduh dari app ini."] });
      });
    };
    wrap.appendChild(b); wrap.appendChild(file);
    return wrap;
  }

  /* v0.9.5 kunci final: tanpa data di browser, satu-satunya jalan masuk = buka file JSON. */
  function finalEntry(main) {
    var card = U.el("section", { class: "card", id: "impor" });
    card.appendChild(U.el("h2", { text: "Buka file kerjamu" }));
    card.appendChild(U.el("p", { class: "lead", text: "Kelas sudah selesai. Pilih file .json terakhir yang kamu unduh dari app ini. Isinya bisa kamu baca dan unduh sebagai PDF. Kalau dosen sudah membuka aksesmu, isian bisa kamu ubah lagi setelah file dibuka." }));
    var row = U.el("div"); row.style.marginTop = "12px";
    row.appendChild(importButton("Buka file (.json)"));
    card.appendChild(row);
    main.appendChild(card);
  }

  function identityForm(main) {
    var card = U.el("section", { class: "card" });
    card.appendChild(U.el("h2", { text: "Masuk ke workbook" }));
    card.appendChild(U.el("p", { class: "lead", text: "Isi sekali di perangkat ini. NIM menjadi pengenal file kerjamu dan tidak bisa diubah setelah disimpan." }));
    var g = U.el("div", { class: "formgrid" });
    var n1 = inp("nim1", "text", { inputmode: "numeric", pattern: "[0-9]*" });
    var n2 = inp("nim2", "text", { inputmode: "numeric", pattern: "[0-9]*" });
    var nm = inp("full_name", "text", { autocomplete: "name" });
    var em = inp("email", "email", { autocomplete: "email" });
    var gp = projectSelect("group_id");
    g.appendChild(fld("nim1", "NIM", n1, "Angka saja, sesuai NIM UI."));
    g.appendChild(fld("nim2", "Ketik NIM sekali lagi", n2));
    var fn = fld("full_name", "Nama lengkap", nm); g.appendChild(fn);
    g.appendChild(fld("email", "Email", em, "Pakai email yang sama dengan akun Google untuk Form pengumpulan."));
    var gpf = fld("group_id", "Proyek", gp, "Proyek grup dan individu ada di daftar ini. Kalau proyekmu belum ada, pilih \"+ Proyek lain\" di bagian bawah daftar."); gpf.classList.add("full"); g.appendChild(gpf);
    var cp = customProjectField(gp, "");
    g.appendChild(cp.el);
    card.appendChild(g);
    var row = U.el("div"); row.style.cssText = "display:flex;gap:10px;flex-wrap:wrap;margin-top:16px;align-items:center";
    var go = U.el("button", { class: "btn primary", type: "button", text: "Simpan dan mulai" });
    var goMsg = U.el("span", { class: "small", role: "alert" }); goMsg.style.color = "#a33";
    go.onclick = function () {
      var f = { nim1: n1.value, nim2: n2.value, full_name: nm.value, email: em.value, group_id: gp.value, project_custom: cp.input.value };
      var errs = CB.validateIdentity(f);
      var order = ["nim1", "nim2", "full_name", "email", "group_id", "project_custom"];
      showErrs(errs, order);
      var bad = order.filter(function (k) { return errs[k]; });
      goMsg.textContent = bad.length ? "Belum bisa disimpan: " + bad.length + " isian perlu diperbaiki (lihat teks merah)." : "";
      if (bad.length) { var t = document.getElementById(bad[0]); if (t) { t.focus(); if (t.scrollIntoView) t.scrollIntoView({ block: "center" }); } return; }
      var r = CB.startStudent(f);
      render(r.resumed ? "Data lama untuk NIM ini ditemukan di browser dan dilanjutkan." : null);
    };
    row.appendChild(go);
    row.appendChild(goMsg);
    row.appendChild(U.el("span", { class: "muted small", text: "atau" }));
    row.appendChild(importButton());
    card.appendChild(row);
    main.appendChild(card);
  }

  function sessionStatus(id) {
    var s = CB.data.sessions[id];
    if (!s || !s.versions.length) {
      var any = s && Object.keys(s.current || {}).some(function (k) { var v = s.current[k]; return v && (typeof v !== "string" || v.trim()); });
      return { pill: any ? "draf" : "belum", cls: "", text: any ? "Ada isian, belum di-submit" : "Belum ada isian" };
    }
    var last = s.versions[s.versions.length - 1];
    return {
      pill: "submitted", cls: s.changed_since_submit ? "changed" : "done",
      text: "Submitted " + U.fmtDate(last.submitted_at) + (s.versions.length > 1 ? " · versi " + s.versions.length : "") + (s.changed_since_submit ? " · ada perubahan belum di-submit" : "")
    };
  }

  function dashboard(main, notice) {
    var id = CB.data.identifier;
    if (notice) main.appendChild(U.el("div", { class: "banner info", text: notice }));

    // Identitas
    var card = U.el("section", { class: "card" });
    card.appendChild(U.el("h2", { text: "Identitas" }));
    var g = U.el("div", { class: "formgrid" }); g.style.marginTop = "12px";
    var lockd = U.el("div", { class: "locked", text: id.nim + " · terkunci" });
    g.appendChild(fld("nimlock", "NIM", lockd, "NIM tidak bisa diubah. Kalau salah, minta dosen membantu."));
    var nm = inp("full_name", "text"); nm.value = id.full_name;
    var em = inp("email", "email"); em.value = id.email;
    var gp = projectSelect("group_id", id.group_id);
    g.appendChild(fld("full_name", "Nama lengkap", nm));
    g.appendChild(fld("email", "Email", em));
    var gpf = fld("group_id", "Proyek", gp); gpf.classList.add("full"); g.appendChild(gpf);
    var cp = customProjectField(gp, id.group_id === CB.CUSTOM_PROJECT ? id.project_name : "");
    g.appendChild(cp.el);
    card.appendChild(g);
    var row = U.el("div"); row.style.cssText = "display:flex;gap:10px;flex-wrap:wrap;margin-top:14px;align-items:center";
    var sv = U.el("button", { class: "btn", type: "button", text: "Simpan perubahan identitas" });
    var msg = U.el("span", { class: "small muted" });
    sv.onclick = function () {
      var f = { nim1: id.nim, nim2: id.nim, full_name: nm.value, email: em.value, group_id: gp.value, project_custom: cp.input.value };
      var errs = CB.validateIdentity(f);
      var order = ["full_name", "email", "group_id", "project_custom"];
      showErrs(errs, order);
      var bad = order.filter(function (k) { return errs[k]; });
      if (bad.length || errs.nim1 || errs.nim2) {
        msg.style.color = "#a33";
        msg.textContent = bad.length ? "Belum tersimpan: periksa teks merah di bawah isian." : "Belum tersimpan: " + (errs.nim1 || errs.nim2) + " Minta dosen membantu.";
        if (bad.length) { var t = document.getElementById(bad[0]); if (t) t.focus(); }
        return;
      }
      msg.style.color = "";
      CB.updateIdentity(f); msg.textContent = "Tersimpan."; CB.renderTopbar(document.getElementById("topbar"), "Halaman utama");
    };
    var out = U.el("button", { class: "btn ghost", type: "button", text: "Bukan kamu? Masuk sebagai mahasiswa lain" });
    out.onclick = function () {
      var warn = CB.hasUnexported() ? ["Ada perubahan yang belum kamu unduh. Data tetap tersimpan di browser ini untuk NIM " + U.esc(id.nim) + "."] : [];
      CB.modal({ title: "Keluar dari NIM " + id.nim + "?", paras: warn.concat(["Mahasiswa lain bisa masuk dengan NIM-nya sendiri di perangkat ini."]), buttons: [{ label: "Batal", value: false, cls: "ghost" }, { label: "Keluar", value: true, cls: "primary" }] })
        .then(function (ok) { if (ok) { CB.signOut(); render(); } });
    };
    if (CB.finalLocked) { sv.style.display = "none"; out.textContent = "Buka file mahasiswa lain"; }
    row.appendChild(sv); row.appendChild(msg); row.appendChild(out);
    card.appendChild(row);
    main.appendChild(card);

    // Disclaimer AI + cara kerja
    var how = U.el("section", { class: "card", id: "impor" });
    how.appendChild(U.el("h2", { text: "Cara kerja" }));
    var ol = U.el("ol", { class: "steps" });
    (CB.finalLocked ? ["Kelas sudah selesai. Isian di semua sesi <b>tidak bisa diubah lagi</b>, dan tidak ada pengumpulan baru.",
      "Untuk membuka file terakhirmu (mis. di browser atau laptop lain), tekan <b>Lanjutkan dari file</b> dan pilih file .json-nya.",
      "Buka sesi, lalu tekan <b>Cetak / Simpan PDF</b> untuk menyimpan workbook sesi itu sebagai PDF."
    ] : ["Buka sesi, isi halaman workbook-nya. Isianmu tersimpan otomatis di browser ini.",
      "Tekan <b>Submit</b> di halaman sesi. App mengunduh satu file .json berisi semua sesimu.",
      "Kumpulkan file TERBARU lewat Google Form" + (CB.config.form_url ? " (<a href='" + U.esc(CB.config.form_url) + "' target='_blank' rel='noopener'>buka Form</a>)" : "") + ", pilih minggunya.",
      "Minggu berikutnya, kalau pindah perangkat atau browser, tekan <b>Lanjutkan dari file</b> dan pilih file terakhirmu."
    ]).forEach(function (t) { ol.appendChild(U.el("li", null, t)); });
    how.appendChild(ol);
    how.appendChild(U.el("div", { class: "banner info" }, "Hasil kerjamu dibaca dan dinilai dengan bantuan AI. Dosen membaca ulang bila kamu meminta atau bila sistem menandai."));
    var ir = U.el("div"); ir.style.marginTop = "6px"; ir.appendChild(importButton("Lanjutkan dari file (.json)"));
    how.appendChild(ir);
    main.appendChild(how);

    chainMap(main);

    // Final Project Dossier (v0.10.0): semua hasil inti dalam satu deck, PPT + PDF
    var dz = U.el("section", { class: "card" });
    dz.appendChild(U.el("h2", { text: "Final Project Dossier" }));
    dz.appendChild(U.el("p", { class: "lead", text: "Hasil halaman inti workbook-mu dalam satu deck: ringkasan di depan, lalu hasil tiap halaman inti. Unduh sebagai PDF (yang sudah terisi saja) atau PPT (bisa kamu edit dan lanjutkan sendiri)." }));
    var dzr = U.el("div"); dzr.style.marginTop = "10px";
    dzr.appendChild(U.el("a", { class: "btn primary", href: "dossier.html", text: "Buka Final Project Dossier" }));
    dz.appendChild(dzr);
    main.appendChild(dz);

    // Sesi
    var sc = U.el("section", { class: "card" });
    sc.appendChild(U.el("h2", { text: "Sesi" }));
    var list = U.el("div", { class: "sesslist" }); list.style.marginTop = "12px";
    var shown = 0;
    SESSION_IDS.forEach(function (sid) {
      if (LIVE_PAGES.indexOf(sid) < 0) return;
      if (!CB.isReleased(sid)) { // halaman sudah ada di repo tapi belum waktunya: tampil, terkunci
        shown++;
        var lc = CB.sessionCfg(sid) || {};
        var lr = U.el("div", { class: "sessrow" });
        var ll = U.el("div");
        ll.appendChild(U.el("div", { class: "name", text: "Sesi " + sid.slice(1) + (lc.title ? " · " + lc.title : "") }));
        var lm = U.el("div", { class: "meta" });
        lm.innerHTML = '<span class="status-pill">terkunci</span>' + (lc.hide_release_date ? "" : "Dibuka " + U.esc(U.fmtDate(lc.release)) + " · ") + "Minggu " + U.esc(lc.week) + ", " + U.esc(CB.deadlineText(lc));
        ll.appendChild(lm); lr.appendChild(ll);
        var lb = U.el("button", { class: "btn", type: "button", text: "Terkunci" }); lb.disabled = true;
        lr.appendChild(lb);
        list.appendChild(lr);
        return;
      }
      shown++;
      var cfg = CB.sessionCfg(sid), st = sessionStatus(sid);
      var r = U.el("div", { class: "sessrow" });
      var l = U.el("div");
      l.appendChild(U.el("div", { class: "name", text: "Sesi " + sid.slice(1) + (cfg.title ? " · " + cfg.title : "") }));
      var meta = U.el("div", { class: "meta" });
      meta.innerHTML = '<span class="status-pill ' + st.cls + '">' + U.esc(st.pill) + "</span>" + U.esc(st.text) + " · Minggu " + U.esc(cfg.week) + ", " + U.esc(CB.deadlineText(cfg));
      l.appendChild(meta); r.appendChild(l);
      r.appendChild(U.el("a", { class: "btn", href: sid.toLowerCase() + ".html", text: "Buka" }));
      list.appendChild(r);
    });
    if (!shown) list.appendChild(U.el("p", { class: "muted", text: "Belum ada sesi yang dibuka. Sesi pertama dibuka sesuai jadwal kelas." }));
    sc.appendChild(list);
    main.appendChild(sc);

    // Leadership Log (halaman sendiri, kontrak v3.3)
    var lg = U.el("section", { class: "card" });
    lg.appendChild(U.el("h2", { text: "Leadership Log" }));
    var ents = CB.data.leadership_log.entries.filter(function (e) { return (e.text || "").trim(); });
    var last = ents.length ? ents.slice().sort(function (x, y) { return (y.updated_at || y.created_at || "").localeCompare(x.updated_at || x.created_at || ""); })[0] : null;
    /* v0.9.2 (Fai 26 Nov, butir 112): tidak ditulis terpisah lagi. Entri lama tetap tersimpan dan bisa dibuka. */
    lg.appendChild(U.el("p", { class: "lead", text: "Leadership Log (nilai individual 10%) tidak perlu ditulis terpisah. Ia dibaca dari pekerjaan yang sudah kamu lakukan: perubahan yang kamu catat di Strategy Revision Log (Sesi 7, page 4) dan Decision Log (Sesi 1, hlm. 8), pengumpulan tepat waktu dan umpan balik yang benar-benar kamu perbaiki, serta vote-mu di Kelas Live." }));
    if (ents.length) {
      lg.appendChild(U.el("p", { class: "small muted" }, "Kamu sudah menulis <b>" + ents.length + "</b> entri" + (last ? " (terakhir " + U.esc(U.fmtDate(last.updated_at || last.created_at)) + ")" : "") + ". Entri itu tetap tersimpan di filemu."));
      lg.appendChild(U.el("a", { class: "btn ghost", href: "leadership.html", text: "Lihat entri lama" }));
    }
    main.appendChild(lg);
  }

  /* Peta rantai 9 hal inti S1–S4 (v0.6.0, doc 74 butir 1; urutan = doc 73 §2). Sesi yang belum dirilis tidak tampil. */
  function chainMap(main) {
    if (!CB.coreChain) return;
    var items = CB.coreChain(CB.data);
    if (!items.length) return;
    var card = U.el("section", { class: "card chaincard", id: "rantai" });
    var lastS = items.reduce(function (m, it) { return Math.max(m, +it.sid.slice(1)); }, 1);
    card.appendChild(U.el("h2", { text: items.length + " must-dos, Sessions 1–" + lastS }));
    card.appendChild(U.el("p", { class: "lead", text: lastS <= 4
      ? "Sembilan hal inti ini satu rantai: tiap halaman memakai kalimat dari halaman sebelumnya, dan rantai ini dipakai lagi di Sesi 5–8. Halaman lain di Sesi 1–4 boleh dilewati."
      : "Hal inti ini satu rantai: tiap halaman memakai kalimat dari halaman sebelumnya. Sesi 5 menampilkan masalah, audiens, dan positioning-mu tanpa diketik ulang. Halaman lain boleh dilewati." }));
    var ol = U.el("ol", { class: "chain" });
    var done = 0;
    items.forEach(function (it) {
      if (it.done) done++;
      var li = U.el("li", { class: "chainitem" + (it.done ? " done" : "") });
      var a = U.el("a", { href: it.sid.toLowerCase() + ".html#p" + it.page });
      a.appendChild(U.el("span", { class: "chainic", text: it.done ? "✔" : String(it.n) }));
      var tx = U.el("span", { class: "chaintx" });
      tx.appendChild(U.el("b", { text: it.chain }));
      tx.appendChild(U.el("span", { class: "chainwhere", text: "Sesi " + it.sid.slice(1) + " · " + it.where }));
      a.appendChild(tx);
      a.appendChild(U.el("span", { class: "chainst", text: it.done ? "terisi" : "belum" }));
      li.appendChild(a); ol.appendChild(li);
    });
    card.appendChild(ol);
    card.appendChild(U.el("p", { class: "small muted", text: done + " dari " + items.length + " terisi" + (lastS < 8 ? " · hal inti sesi berikutnya muncul saat sesinya dibuka." : ".") }));
    main.appendChild(card);
  }

  function render(notice) {
    var top = document.getElementById("topbar"), main = document.getElementById("main");
    main.innerHTML = "";
    var nim = CB.activeNim();
    CB.data = nim ? CB.loadLocal(nim) : null;
    CB.renderTopbar(top, "Halaman utama");
    if (!CB.storageOK) main.appendChild(U.el("div", { class: "banner err" }, "Browser ini memblokir penyimpanan lokal (mis. mode privat). Isianmu hilang saat tab ditutup. Pakai browser biasa, atau unduh file sesering mungkin."));
    if (/perlu=identitas/.test(location.search) && !CB.data) main.appendChild(U.el("div", { class: "banner info", text: "Isi identitas dulu sebelum membuka halaman sesi." }));
    if (CB.data) dashboard(main, notice); else if (CB.finalLocked) finalEntry(main); else identityForm(main);
  }

  CB.bootHub = function () {
    var main = document.getElementById("main");
    CB.loadConfig().then(function () {
      render();
      if (location.hash) { var t = null; try { t = document.querySelector(location.hash); } catch (e) { } if (t) setTimeout(function () { t.scrollIntoView(); }, 50); }
    }).catch(function (e) { CB.showError(main, e.message); });
  };
})();
