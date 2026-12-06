const MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

const GS = ["subject-verb agreement dengan inversi (There/Here, Only then)", "noun clause (what/that/whether/why/how) sebagai subjek atau objek", "reduced adjective clause (participial phrase: 'a bird living in...', 'a book written by...')",
"parallel structure dalam daftar atau pasangan (both...and, either...or)", "comparative bertingkat atau 'the + comparative, the + comparative'", "negative inversion (hardly, no sooner, rarely, only when, not until)",
"conditional inversion (Had..., Should..., Were...)", "subjunctive setelah demand/insist/suggest/essential", "causative dan passive (have something done, get something done)", "gerund vs infinitive setelah kata kerja/adjektiva tertentu",
"appositive (kalimat butuh frasa nominal di antara koma)", "so...that / such...that", "reduced adverb clause (While walking..., Having finished...)", "relative pronoun dengan preposisi (in which, to whom, of which)",
"kalimat butuh subjek atau kata kerja utama (sentence completion, bukan fragment)", "cleft sentence (It was ... that ...)", "quantifier (the majority of, a number of, the amount of, a great deal of)", "wish / as if / as though",
"used to vs be used to vs get used to", "not only...but also dengan inversi", "word order di embedded question", "although / despite / however / nevertheless", "too / enough / so dalam struktur kalimat", "as...as, twice as...as, the same...as, like vs alike",
"relative clause: whose, where, when, whom", "preposition + gerund (by, without, instead of)", "superlative dengan one of the + plural noun"];
const GW = ["subject-verb agreement dengan jarak jauh dari subjek (frasa di antara)", "pronoun agreement dan reference yang salah", "countable vs uncountable (many/much, few/little, number/amount)", "word form: adjective vs adverb vs noun vs verb",
"tense dan aspect yang tidak cocok dengan penanda waktu", "parallelism yang rusak dalam daftar", "bentuk comparative/superlative yang salah (more + -er, most + -est)", "article a/an/the yang salah atau tidak perlu", "preposition collocation yang salah",
"kata berlebihan atau pengulangan (double subject, redundant pronoun, double negative)", "relative pronoun yang salah (who/which/whose/whom/that)", "gerund vs infinitive yang salah", "active vs passive yang salah", "dangling modifier / participial phrase yang subjeknya tidak cocok",
"conjunction salah (because of vs because, despite vs although, so vs such)", "word order salah (adjective order, adverb placement, enough, inversi)", "other / another / others / the other", "rise/raise, lie/lay, affect/effect, then/than, loose/lose",
"singular/plural noun setelah one of the / each / every / both", "subjunctive (suggest/demand that + V1)", "negative: hardly ever, scarcely, no sooner...than", "kata yang tidak perlu setelah 'such', 'so', 'the same'", "modal + have + V3 yang salah", "conditional (if + will, would have + V2)", "possessive dan plural noun (its/it's, whose/who's)", "inversion yang tidak perlu atau lupa dibalik", "pasangan korelatif salah (both...or, neither...or)"];
const THEMES = ["biologi", "geologi", "astronomi", "sejarah Amerika", "sejarah dunia", "ekonomi", "musik", "arsitektur", "psikologi", "lingkungan", "teknologi", "sastra", "geografi", "kedokteran", "seni rupa", "linguistik", "olahraga", "pendidikan", "antropologi", "kimia"];
const pick = (a, n) => [...a].sort(() => Math.random() - 0.5).slice(0, n);

const LV = { 1: "level 1 (setara nomor awal ujian: satu aturan jelas, kalimat lebih pendek tapi tetap akademik)", 2: "level 2 (menengah: dua klausa, jebakan umum)", 3: "level 3 (setara nomor akhir ujian: kalimat panjang, struktur bertingkat, jebakan kuat, kesalahan halus)" };

// Skema JSON: memaksa Gemini menghasilkan JSON yang valid
const S_S = {
  type: "ARRAY",
  items: {
    type: "OBJECT",
    properties: {
      q: { type: "STRING" },
      o: { type: "ARRAY", items: { type: "STRING" } },
      a: { type: "INTEGER" },
      l: { type: "INTEGER" },
      e: { type: "STRING" },
      k: { type: "STRING" }
    },
    required: ["q", "o", "a", "l", "e", "k"]
  }
};
const S_W = {
  type: "ARRAY",
  items: {
    type: "OBJECT",
    properties: {
      q: { type: "STRING" },
      a: { type: "INTEGER" },
      l: { type: "INTEGER" },
      e: { type: "STRING" },
      k: { type: "STRING" }
    },
    required: ["q", "a", "l", "e", "k"]
  }
};
const S_VER = {
  type: "ARRAY",
  items: { type: "OBJECT", properties: { i: { type: "INTEGER" }, a: { type: "INTEGER" } }, required: ["i", "a"] }
};

function prompt(kind, n) {
  const pts = pick(kind === "S" ? GS : GW, n), th = pick(THEMES, n), off = Math.random() * 3 | 0;
  const list = pts.map((p, i) => `${i + 1}. poin: ${p} | tema kalimat: ${th[i]} | ${LV[(i + off) % 3 + 1]}`).join("\n");
  const common = `Kamu penyusun soal TOEFL ITP resmi (ETS), Section 2. Buat ${n} soal BARU, satu soal per baris daftar di bawah (poin grammar berbeda tiap soal):\n${list}\n
Gaya ETS: kalimat bergaya buku kuliah atau ensiklopedia (bukan cerita sehari-hari tentang orang fiktif), 12-30 kata sesuai level. Jangan buat soal dasar seperti 'He go to school'. Semua pilihan harus terdengar natural; jebakan harus yang memang sering menjebak peserta. Pastikan HANYA SATU jawaban benar menurut grammar baku dan sebar posisi jawaban benar. Periksa ulang kunci jawaban.\n
"l" = nomor level (1-3) sesuai baris daftar. "e": penjelasan 1-2 kalimat bahasa Indonesia sederhana (sebut aturan dan kenapa pilihan lain salah). "k": trik cepat bahasa Indonesia, maksimal 30 kata, berupa pola yang bisa dikenali di soal walaupun tidak paham artinya (contoh: "ada koma sebelum titik kosong, coret that"). "a" = indeks jawaban benar (0-3).
Di dalam teks soal dan opsi, pakai tanda kutip tunggal ('X') atau kutip melengkung, jangan kutip ganda.\n`;
  const fmt = kind === "S"
    ? `Tipe Structure: kalimat dengan SATU bagian kosong ditulis ______ (6 garis bawah). "o" = 4 pilihan (teks saja, tanpa huruf A-D).\nBalas HANYA array JSON: [{"q":"...","o":["","","",""],"a":0,"l":1,"e":"...","k":"..."}]`
    : `Tipe Written Expression: kalimat lengkap dengan TEPAT 4 bagian bergaris bawah ditulis [[A|teks]], [[B|teks]], [[C|teks]], [[D|teks]] di dalam kalimat (bagian lain tanpa penanda). TEPAT SATU bagian mengandung kesalahan yang harus diganti; kesalahan harus halus, bukan yang kasat mata. Jangan taruh karakter | atau ]] di dalam teks.\nBalas HANYA array JSON: [{"q":"... [[A|..]] ... [[B|..]] ...","a":1,"l":2,"e":"...","k":"..."}]`;
  return common + fmt;
}

async function call(content, max, schema) {
  const r = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
    {
      method: "POST",
      headers: { "x-goog-api-key": process.env.GEMINI_API_KEY, "content-type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: content }] }],
        generationConfig: Object.assign(
          { maxOutputTokens: max, responseMimeType: "application/json" },
          schema ? { responseSchema: schema } : {}
        )
      })
    }
  );
  const j = await r.json();
  const parts = j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts;
  if (!parts) throw new Error((j.error && j.error.message) || "API tidak mengembalikan soal");
  const txt = parts.map(p => p.text || "").join("");
  return JSON.parse(txt.slice(txt.indexOf("["), txt.lastIndexOf("]") + 1));
}

// Panggil API, ulangi sekali kalau gagal (JSON rusak, kuota sesaat, dll.)
async function callRetry(content, max, schema) {
  try { return await call(content, max, schema); }
  catch (e) { return await call(content, max, schema); }
}

async function ask(kind, n) {
  const arr = (await callRetry(prompt(kind, n), 8000, kind === "S" ? S_S : S_W)).filter(x => x && typeof x.q === "string" && x.a >= 0 && x.a <= 3 && x.e && x.k &&
    (kind === "S" ? Array.isArray(x.o) && x.o.length === 4 && new Set(x.o).size === 4 && x.q.includes("____")
                  : (x.q.match(/\[\[[A-D]\|/g) || []).length === 4)).map(x => ({ ...x, t: kind, l: [1, 2, 3].includes(x.l) ? x.l : 2 }));
  // Verifikasi buta: soal dikerjakan ulang TANPA kunci.
  try {
    const blind = arr.map((x, i) => kind === "S" ? `${i}. ${x.q}\n   ${x.o.map((o, m) => "ABCD"[m] + ". " + o).join("   ")}` : `${i}. ${x.q}`).join("\n");
    const ask2 = `Kerjakan soal TOEFL ITP berikut sendiri, tanpa kunci. ${kind === "S" ? "Pilih jawaban terbaik: 0=A, 1=B, 2=C, 3=D." : "Tentukan bagian bergaris bawah (dalam [[huruf|teks]]) yang SALAH: 0=A, 1=B, 2=C, 3=D."} Kalau ragu atau ada lebih dari satu jawaban yang mungkin benar, isi -1.\n${blind}\nBalas HANYA JSON: [{"i":0,"a":1}]`;
    const sol = await call(ask2, 3000, S_VER);
    const got = Object.fromEntries(sol.map(s => [s.i, s.a]));
    // v=2: verifikator setuju, v=1: verifikator ragu atau tidak menjawab, v=0: verifikator yakin jawabannya beda (dibuang)
    return arr
      .map((x, i) => ({ ...x, v: got[i] === x.a ? 2 : (got[i] >= 0 && got[i] <= 3 ? 0 : 1) }))
      .filter(x => x.v > 0);
  } catch (e) { return arr.map(x => ({ ...x, v: 1 })); }
}

// Pilih jatah per level (nomor awal mudah, akhir sulit), lalu urutkan dari mudah ke sulit
function choose(items, q) {
  items = [...items].sort((a, b) => (b.v || 0) - (a.v || 0)); // yang disetujui verifikator dipilih lebih dulu
  const total = q.reduce((a, b) => a + b, 0);
  let out = [1, 2, 3].flatMap((l, i) => items.filter(x => x.l === l).slice(0, q[i]));
  if (out.length < total) out = out.concat(items.filter(x => !out.includes(x)).slice(0, total - out.length));
  return out.sort((a, b) => a.l - b.l);
}

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (!process.env.GEMINI_API_KEY) return res.status(500).json({ error: "GEMINI_API_KEY belum diset" });
  const jobs = [["S", 10], ["S", 10], ["W", 11], ["W", 11], ["W", 11]]; // 20 S dan 33 W, butuh 15 dan 25
  const out = await Promise.allSettled(jobs.map(([k, n]) => ask(k, n)));
  const ok = out.filter(o => o.status === "fulfilled").flatMap(o => o.value);
  const err = out.filter(o => o.status === "rejected").map(o => String(o.reason && o.reason.message || o.reason));
  res.status(200).json({ s: choose(ok.filter(x => x.t === "S"), [5, 5, 5]), w: choose(ok.filter(x => x.t === "W"), [8, 9, 8]), err });
};
