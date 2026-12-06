const MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
const DOM = ["ilmu hayati (biologi, zoologi, botani)", "ilmu bumi dan antariksa", "sejarah dan ilmu sosial", "seni, sastra, dan musik", "teknologi, kedokteran, dan ekonomi"];
const SEED = [
  ["cara kelelawar bernavigasi", "jaringan jamur di akar hutan", "migrasi penyu laut", "asal-usul bulu pada burung", "serangga penyerbuk khusus", "adaptasi hewan gua"],
  ["pembentukan gua kapur", "cincin planet Saturnus", "lempeng tektonik dan gempa", "arus laut dan iklim", "pulau vulkanik", "cuaca antariksa"],
  ["perdagangan Jalur Sutra", "gerakan hak pilih perempuan", "kota kuno Mesopotamia", "pertumbuhan kota industri", "penemuan mesin cetak", "sistem pertanian suku asli Amerika"],
  ["perkembangan novel modern", "pelukis Impresionis", "asal-usul jazz", "arsitektur Gotik", "seni tekstil tradisional", "perkembangan teater"],
  ["sejarah vaksin", "energi surya", "pembuatan kertas dan tinta", "bank-bank awal", "penemuan telepon", "teknologi desalinasi air"]];
const ANG = ["proses bertahap", "perdebatan antar ahli", "perubahan dari waktu ke waktu", "sebab dan akibat", "perbandingan dua hal"];
const r = a => a[Math.random() * a.length | 0];

// Skema JSON: memaksa Gemini menghasilkan JSON yang valid
const S_READ = {
  type: "OBJECT",
  properties: {
    title: { type: "STRING" },
    text: { type: "STRING" },
    questions: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          q: { type: "STRING" },
          o: { type: "ARRAY", items: { type: "STRING" } },
          a: { type: "INTEGER" },
          e: { type: "STRING" },
          k: { type: "STRING" }
        },
        required: ["q", "o", "a", "e", "k"]
      }
    }
  },
  required: ["title", "text", "questions"]
};
const S_VER = {
  type: "ARRAY",
  items: { type: "OBJECT", properties: { i: { type: "INTEGER" }, a: { type: "INTEGER" } }, required: ["i", "a"] }
};

async function call(content, max, schema) {
  const x = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
    {
      method: "POST",
      headers: { "x-goog-api-key": process.env.GEMINI_API_KEY2, "content-type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: content }] }],
        generationConfig: Object.assign(
          { maxOutputTokens: max, responseMimeType: "application/json" },
          schema ? { responseSchema: schema } : {}
        )
      })
    }
  );
  const j = await x.json();
  const parts = j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts;
  if (!parts) throw new Error((j.error && j.error.message) || "API tidak mengembalikan hasil");
  return parts.map(p => p.text || "").join("");
}

function prompt(k) {
  return `Kamu penyusun soal TOEFL ITP Section 3 (Reading Comprehension) resmi (ETS). Tulis 1 bacaan akademik ORISINAL (bukan salinan) 300-350 kata, 4-5 paragraf (dipisah baris kosong), gaya buku kuliah/ensiklopedia, bidang: ${DOM[k]}, topik spesifik dan tidak klise, contoh arah: ${r(SEED[k])} (boleh diganti topik lain di bidang yang sama), pola penyajian: ${r(ANG)}.
Lalu buat TEPAT 10 soal pilihan ganda (4 opsi) dengan komposisi: 1 main idea/purpose (nomor 1), 3 stated detail, 1 NOT/EXCEPT (tulis NOT dengan huruf besar), 2 vocabulary in context (format: The word "X" in the passage is closest in meaning to ...), 1 reference (The word "it/they/this" in the passage refers to ...), 1 inference, 1 rhetorical purpose (The author mentions X in order to ...). Setelah nomor 1, urutkan soal sesuai urutan kemunculan di bacaan.
Kata target soal vocabulary dan reference harus muncul TEPAT sekali di bacaan dan ditandai {{kata}} (jangan beri tanda di teks soal). Jangan pakai nomor baris.
Pilihan salah harus jebakan yang meyakinkan: memuat kata dari bacaan tapi maknanya salah, terlalu ekstrem, atau benar di dunia nyata tapi tidak disebut di bacaan. Hanya SATU jawaban benar menurut bacaan; sebar posisi jawaban benar.
"e": penjelasan 1-2 kalimat bahasa Indonesia sederhana (parafrase kalimat kunci di bacaan dan kenapa opsi lain salah). "k": trik cepat bahasa Indonesia maksimal 30 kata tentang cara menemukan jawaban tanpa memahami semua kata (contoh: "soal NOT: cek tiap opsi ke bacaan, coret yang disebut"). "a" = indeks jawaban benar (0-3).
Di dalam teks soal dan opsi, pakai tanda kutip tunggal ('X') atau kutip melengkung, jangan kutip ganda.
Balas HANYA satu objek JSON: {"title":"...","text":"paragraf1\\n\\nparagraf2...","questions":[{"q":"...","o":["","","",""],"a":0,"e":"...","k":"..."}]}`;
}

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (!process.env.GEMINI_API_KEY2) return res.status(500).json({ error: "GEMINI_API_KEY2 belum diset" });
  try {
    const k = (+(req.query && req.query.k) || 0) % 5;

    // Buat bacaan, ulangi sekali kalau JSON-nya gagal dibaca
    let t, P;
    for (let tryN = 0; tryN < 2 && !P; tryN++) {
      try {
        t = await call(prompt(k), 8000, S_READ);
        P = JSON.parse(t.slice(t.indexOf("{"), t.lastIndexOf("}") + 1));
      } catch (e) { if (tryN === 1) throw e; }
    }

    let qs = (P.questions || []).filter(x => x && typeof x.q === "string" && Array.isArray(x.o) && x.o.length === 4 && new Set(x.o).size === 4 && x.a >= 0 && x.a <= 3 && x.e && x.k);
    if (typeof P.text !== "string" || P.text.length < 600 || qs.length < 6) throw new Error("bacaan atau soal tidak valid");

    // Verifikasi buta: soal dikerjakan ulang tanpa kunci, yang beda atau ragu dibuang
    try {
      const blind = qs.map((x, i) => `${i}. ${x.q}\n   ${x.o.map((o, m) => "ABCD"[m] + ". " + o).join("   ")}`).join("\n");
      const v = await call(`Baca bacaan lalu kerjakan soal tanpa kunci (0=A,1=B,2=C,3=D). Isi -1 kalau ragu atau lebih dari satu jawaban mungkin benar.\n\n${P.text}\n\n${blind}\n\nBalas HANYA JSON: [{"i":0,"a":1}]`, 3000, S_VER);
      const got = Object.fromEntries(JSON.parse(v.slice(v.indexOf("["), v.lastIndexOf("]") + 1)).map(s => [s.i, s.a]));
      const kept = qs.filter((x, i) => got[i] === x.a);
      if (kept.length >= 7) qs = kept;
    } catch (e) { /* verifikasi gagal: pakai soal apa adanya */ }

    res.status(200).json({ title: P.title || "Reading Passage", text: P.text, questions: qs.map(({ q, o, a, e, k }) => ({ q, o, a, e, k })) });
  } catch (e) { res.status(500).json({ error: String(e.message || e) }); }
};
