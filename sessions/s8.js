/* sessions/s8.js — SPEC Sesi 8: Written Defence (dibangun 12 Des 2026, permintaan Fai: jawaban defence diisi di app
 * dan ikut file JSON, satu halaman sesudah Sesi 7).
 * Tidak ada workbook PPT untuk sesi ini, jadi label = teks app. Pertanyaan per mahasiswa ada di dokumen umpan balik 2
 * (tidak pernah di repo: data mahasiswa tidak masuk repo); mahasiswa menyalin pertanyaannya ke kotak QUESTION.
 * Hal inti: hlm. 2 (n 20). Tiga blok P1 · P2 · P3 = pertanyaan, jawaban (±250 kata), halaman rujukan.
 * ID FIELD DIKUNCI SETELAH S8 DIRILIS: boleh menambah, tidak boleh mengganti nama/menghapus/mengganti tipe.
 */
window.CB = window.CB || {}; CB.specs = CB.specs || {};
(function () {
  var NAMES = { 1: "P1 · THE CHAIN", 2: "P2 · A DECISION", 3: "P3 · WHAT IS NOT FINISHED" };
  function block(n) {
    return [
      { id: "s8.p2.q" + n, type: "longtext", label: NAMES[n] + " · THE QUESTION",
        hint: "— copy question " + n + " from your feedback 2, word for word —" },
      { id: "s8.p2.a" + n, type: "longtext", label: NAMES[n] + " · YOUR ANSWER (ABOUT 250 WORDS)",
        hint: "— your own words. \"We don't know yet\" is fine, with what you will do and by when —" },
      { id: "s8.p2.r" + n, type: "text", label: NAMES[n] + " · PAGE YOU POINT TO",
        hint: "— at least one, e.g. Session 5 page 4 —" }
    ];
  }
  CB.specs.S8 = {
    id: "S8", n: 8,
    title: "Written Defence",
    wbCover: "SESSION 8 · WRITTEN DEFENCE",
    coverNote: "Three questions, written for you from your own pages. Answer each one here, in your own words, and send your file. One core page: page 2.",
    hideDue: true,
    coverExtra: "Your three questions are in your feedback 2: P1 about your story chain, P2 about one of your decisions, P3 about what is not finished. Copy each question into its box, answer it in about 250 words, and name at least one page you point to. Your answers are saved in your file, together with Sessions 1–7. Fix your pitch view (Session 7, page 9) first if feedback 2 asks you to: your answers should match your pages.",
    importPrompt: true,
    fillOrder: [2],
    core: {
      intro: "This session has 1 must-do: page 2 (written defence), three questions, three answers.",
      items: [
        { n: 20, k: "i20", chain: "Written defence", label: "Page 2 (written defence)", page: 2, where: "hlm. 2" }
      ]
    },
    pages: [
      {
        p: 2, title: "Written Defence", short: "page 2 (written defence)",
        answers: "why your plan holds, in your own words, for the three questions written from your pages.",
        sub: "Three blocks. Each: the question, your answer (about 250 words), and the page you point to.",
        footer: "Common mistake: an answer that repeats the page without saying why. A \"yes\" with no page. A promise with no name and no date.",
        strip: { head: "THE RULE", text: "Your own words. Point to a page. \"We don't know yet\" is a valid answer when it says what you will do, who, and by when." },
        layout: "groups",
        groups: [
          { appOnly: true, head: NAMES[1], cols: 1, ids: ["s8.p2.q1", "s8.p2.a1", "s8.p2.r1"] },
          { appOnly: true, head: NAMES[2], cols: 1, ids: ["s8.p2.q2", "s8.p2.a2", "s8.p2.r2"] },
          { appOnly: true, head: NAMES[3], cols: 1, ids: ["s8.p2.q3", "s8.p2.a3", "s8.p2.r3"] }
        ],
        fields: block(1).concat(block(2), block(3))
      }
    ]
  };
})();
