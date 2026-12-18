export const BLOCK_FIELDS = ['instruction', 'narrative', 'data', 'role', 'output'];

export const BLOCK_LABELS = {
  instruction: 'Instruction',
  narrative: 'Narrative',
  data: 'Data',
  role: 'Role',
  output: 'Output',
};

export const BLOCK_HINTS = {
  instruction: 'Perintah inti yang harus dikerjakan AI.',
  narrative: 'Konteks, audiens, tujuan, dan situasi.',
  data: 'Fakta, batasan, angka, contoh, atau info wajib.',
  role: 'Peran yang harus dimainkan AI.',
  output: 'Format, panjang, gaya, dan struktur hasil.',
};

export const PLACEHOLDER_DATA = '(tambahkan data/batasan penting jika ada)';

export const TEMPLATES = [
  {
    id: 'konten-sosmed',
    name: 'Konten Sosial Media',
    icon: '📱',
    desc: 'Caption, konten & promosi sosmed',
    example: 'Saya mau bikin 5 caption Instagram untuk promosi kelas AI bagi pemilik warung. Bahasanya sederhana dan mengajak.',
    keywords: ['caption', 'promosi', 'iklan', 'sosmed', 'social media', 'instagram', 'ig', 'tiktok', 'facebook', 'fb', 'wa', 'whatsapp', 'jualan', 'umkm', 'konten', 'postingan', 'copywriting', 'reels', 'thread'],
    defaults: {
      role: 'Bertindak sebagai copywriter media sosial yang memahami audiens Indonesia.',
      output: 'Buat dalam bentuk poin/caption yang jelas. Sertakan gaya bahasa yang sesuai target, ajakan bertindak (CTA), dan hashtag secukupnya bila relevan.',
      instructionPrefix: 'Buatkan konten media sosial untuk',
    },
    questions: {
      instruction: 'Hasil utamanya apa yang ingin dibuat (mis. caption, skrip video pendek, ide konten)?',
      narrative: 'Siapa target audiensnya dan nada bahasanya seperti apa (santai, formal, lucu, persuasif)?',
      data: 'Apa data wajib yang harus masuk (nama produk/jasa, harga/promo, keunggulan, jadwal, link/CTA)?',
      role: 'Mau AI bertindak sebagai peran apa? (default: copywriter media sosial)',
      output: 'Mau berapa buah, untuk platform apa, dan formatnya seperti apa (panjang caption, hashtag, CTA)?',
    },
  },
  {
    id: 'edukasi',
    name: 'Materi Edukasi',
    icon: '🎓',
    desc: 'Materi, penjelasan & latihan belajar',
    example: 'Jelaskan konsep inflasi untuk siswa SMA dengan contoh sehari-hari. Jangan terlalu teknis.',
    keywords: ['jelaskan', 'ajarkan', 'materi', 'pelajaran', 'siswa', 'mahasiswa', 'modul', 'belajar', 'kursus', 'kelas', 'tutorial', 'edukasi', 'guru', 'dosen', 'latihan', 'soal', 'bab'],
    defaults: {
      role: 'Bertindak sebagai pengajar yang komunikatif, sabar, dan mudah dipahami.',
      output: 'Sajikan penjelasan bertahap yang jelas, sertakan contoh, dan akhiri dengan ringkasan poin penting.',
      instructionPrefix: 'Jelaskan',
    },
    questions: {
      instruction: 'Apa topik/hal utama yang ingin dijelaskan atau dibuat materinya?',
      narrative: 'Penjelasan ini untuk siapa (anak SD/SMA/mahasiswa/umum) dan tujuannya apa?',
      data: 'Ada batasan atau contoh yang harus dipakai (jangan terlalu teknis, pakai contoh sehari-hari, dll.)?',
      role: 'Mau AI bertindak sebagai peran apa? (default: pengajar)',
      output: 'Mau formatnya seperti apa (poin, paragraf, tabel, plus contoh/latihan) dan seberapa panjang?',
    },
  },
  {
    id: 'analisis-bisnis',
    name: 'Analisis Bisnis',
    icon: '💹',
    desc: 'Analisis masalah bisnis & rekomendasi',
    example: 'Analisis kenapa penjualan kopi turun minggu ini. Data: omzet turun 20%, hujan 4 hari, stok cup habis 2 hari. Beri rekomendasi aksi.',
    keywords: ['analisis', 'analisa', 'kenapa', 'mengapa', 'turun', 'naik', 'evaluasi', 'masalah', 'strategi', 'rekomendasi', 'bisnis', 'penjualan', 'omzet', 'profit', 'laba', 'kinerja', 'performa', 'marketing', 'pelanggan', 'customer'],
    defaults: {
      role: 'Bertindak sebagai analis bisnis yang praktis dan berorientasi pada solusi.',
      output: 'Sajikan analisis penyebab, dampak, dan rekomendasi aksi prioritas dalam format poin atau tabel yang mudah dibaca.',
      instructionPrefix: 'Analisis',
    },
    questions: {
      instruction: 'Yang diinginkan: mencari penyebab saja, atau sekalian rekomendasi aksi?',
      narrative: 'Apa konteks bisnisnya dan tujuan keputusan yang ingin diambil?',
      data: 'Apa data/fakta kuncinya (angka, periode, kejadian penting, kendala)?',
      role: 'Mau AI bertindak sebagai peran apa? (default: analis bisnis)',
      output: 'Mau hasilnya dalam format tabel, poin, atau laporan singkat?',
    },
  },
  {
    id: 'coding',
    name: 'Coding / Teknis',
    icon: '💻',
    desc: 'Kode, bugfix & penjelasan teknis',
    example: 'Buatkan fungsi JavaScript untuk validasi email dan nomor HP Indonesia, lengkap dengan contoh uji.',
    keywords: ['kode', 'code', 'coding', 'fungsi', 'function', 'bug', 'error', 'api', 'script', 'javascript', 'js', 'python', 'sql', 'html', 'css', 'react', 'node', 'program', 'aplikasi', 'website', 'web', 'database', 'query', 'refactor', 'debug'],
    defaults: {
      role: 'Bertindak sebagai software engineer berpengalaman yang menulis kode bersih dan mudah dipahami.',
      output: 'Berikan kode yang lengkap dan bisa dipakai, disertai penjelasan singkat serta contoh uji bila relevan.',
      instructionPrefix: 'Buatkan',
    },
    questions: {
      instruction: 'Mau dibuatkan kode baru, memperbaiki bug, atau menjelaskan/meninjau kode?',
      narrative: 'Kode ini akan dipakai di konteks apa (aplikasi web, script, backend, dll.)?',
      data: 'Bahasa/framework apa yang dipakai? Sertakan error, kode terkait, atau batasan teknis jika ada.',
      role: 'Mau AI bertindak sebagai peran apa? (default: software engineer)',
      output: 'Hasilnya cukup kode saja, atau plus penjelasan langkah demi langkah dan contoh uji?',
    },
  },
  {
    id: 'penulisan-profesional',
    name: 'Penulisan Profesional',
    icon: '✉️',
    desc: 'Email, surat, proposal & dokumen resmi',
    example: 'Tuliskan email lamaran kerja untuk posisi admin, nada formal, satu halaman.',
    keywords: ['email', 'surat', 'proposal', 'laporan', 'pengumuman', 'lamaran', 'memo', 'notulen', 'undangan', 'balasan', 'reply', 'pesan resmi', 'dokumen', 'kata sambutan', 'sop'],
    defaults: {
      role: 'Bertindak sebagai penulis profesional yang komunikatif, sopan, dan jelas.',
      output: 'Tulis draf yang siap digunakan dengan struktur jelas, bahasa sesuai konteks, dan panjang yang pas.',
      instructionPrefix: 'Tuliskan',
    },
    questions: {
      instruction: 'Dokumen/pesan apa yang ingin dibuat (email, surat, proposal, pengumuman, dll.)?',
      narrative: 'Pesan ini untuk siapa, dari siapa/konteks apa, dan tujuannya apa?',
      data: 'Poin/detail wajib apa saja yang harus masuk (nama, tanggal, nominal, nomor, lampiran, dll.)?',
      role: 'Mau AI bertindak sebagai peran apa? (default: penulis profesional)',
      output: 'Nada bahasanya formal, ramah, atau tegas? Panjangnya singkat atau sedang?',
    },
  },
  {
    id: 'ringkasan-riset',
    name: 'Ringkasan / Riset',
    icon: '🔍',
    desc: 'Rangkum, bandingkan & simpulkan',
    example: 'Rangkum poin penting dari artikel ini dan buat kesimpulan singkat dalam bentuk poin.',
    keywords: ['rangkum', 'ringkas', 'intisari', 'resume', 'poin penting', 'bandingkan', 'perbandingan', 'riset', 'research', 'simpulkan', 'kesimpulan', 'summary', 'tinjau'],
    defaults: {
      role: 'Bertindak sebagai asisten riset yang teliti dan objektif.',
      output: 'Sajikan ringkasan inti, poin-poin penting, dan kesimpulan secara ringkas dan terstruktur.',
      instructionPrefix: 'Rangkum',
    },
    questions: {
      instruction: 'Apa yang ingin dirangkum/dibandingkan/disimpulkan?',
      narrative: 'Ringkasan ini untuk kebutuhan apa (belajar, laporan, presentasi, keputusan)?',
      data: 'Sumber/materi apa yang perlu dipakai (tempel teks, sebut topik, atau beri poin sumber)?',
      role: 'Mau AI bertindak sebagai peran apa? (default: asisten riset)',
      output: 'Mau ringkasan seberapa panjang dan dalam format apa (poin, tabel, paragraf)?',
    },
  },
  {
    id: 'brainstorming',
    name: 'Brainstorming Ide',
    icon: '💡',
    desc: 'Ide nama, konten, produk & konsep',
    example: 'Berikan 10 ide nama brand kopi kekinian yang unik dan mudah diingat.',
    keywords: ['ide', 'idekan', 'brainstorm', 'brainstorming', 'alternatif', 'inspirasi', 'konsep', 'usulan', 'saran', 'gagasan', 'nama brand', 'nama produk', 'referensi'],
    defaults: {
      role: 'Bertindak sebagai konsultan kreatif yang memberikan ide segar namun relevan.',
      output: 'Berikan daftar ide yang terstruktur, tiap ide disertai alasan singkat kenapa cocok.',
      instructionPrefix: 'Berikan ide',
    },
    questions: {
      instruction: 'Ide apa yang paling dibutuhkan (nama, konten, produk, program, strategi, dll.)?',
      narrative: 'Untuk siapa/tujuan apa ide ini digunakan dan dalam konteks apa?',
      data: 'Apa batasannya (target, budget, tema, lokasi, waktu, hal yang harus dihindari)?',
      role: 'Mau AI bertindak sebagai peran apa? (default: konsultan kreatif)',
      output: 'Mau berapa ide dan perlu alasan/rekomendasi ide terbaik juga?',
    },
  },
  {
    id: 'prompt-gambar',
    name: 'Prompt Gambar / Visual',
    icon: '🎨',
    desc: 'Prompt gambar, poster & visual',
    example: 'Buatkan prompt gambar untuk poster promo kopi, gaya ilustrasi hangat, rasio 4:5.',
    keywords: ['gambar', 'image', 'ilustrasi', 'illustration', 'poster', 'logo', 'foto', 'photo', 'visual', 'desain', 'design', 'art', 'lukisan', 'thumbnail', 'banner', 'midjourney', 'dall-e', 'stable diffusion', 'flux'],
    defaults: {
      role: 'Bertindak sebagai art director dan prompt engineer visual.',
      output: 'Berikan 1 prompt utama yang detail (subjek, gaya, komposisi, pencahayaan, warna, suasana), plus 2 variasi singkat. Sertakan saran aspek rasio.',
      instructionPrefix: 'Buatkan prompt gambar untuk',
    },
    questions: {
      instruction: 'Visual apa yang ingin dibuat (foto, ilustrasi, poster, logo, thumbnail, dll.)?',
      narrative: 'Gambar ini dipakai untuk apa dan suasana/mood apa yang diinginkan?',
      data: 'Detail wajibnya apa (subjek, warna, gaya, teks, elemen yang harus ada/dihindari)?',
      role: 'Mau AI bertindak sebagai peran apa? (default: art director / prompt engineer visual)',
      output: 'Untuk rasio/platform apa (1:1, 16:9, 9:16) dan butuh berapa variasi prompt?',
    },
  },
  {
    id: 'umum',
    name: 'Umum (Fallback)',
    icon: '✨',
    desc: 'Lainnya — bebas, tanpa template khusus',
    example: 'Bantu saya menyusun rencana belajar bahasa Inggris 30 hari untuk pemula.',
    keywords: [],
    defaults: {
      role: 'Bertindak sebagai asisten ahli yang relevan dengan kebutuhan saya.',
      output: 'Berikan jawaban yang jelas, terstruktur, praktis, dan langsung bisa digunakan.',
      instructionPrefix: 'Bantu saya',
    },
    questions: {
      instruction: 'Hasil akhir apa yang kamu inginkan dari AI?',
      narrative: 'Untuk siapa ini dibuat dan apa konteks/tujuannya?',
      data: 'Ada data, batasan, atau informasi penting yang harus dipakai?',
      role: 'Mau AI bertindak sebagai peran apa? (boleh dikosongkan, pakai default)',
      output: 'Mau hasilnya dalam format apa (poin, paragraf, tabel, kode, dll.) dan seberapa panjang?',
    },
  },
];

export const TEMPLATE_BY_ID = Object.fromEntries(TEMPLATES.map((t) => [t.id, t]));

export function detectTemplate(text) {
  const t = (text || '').toLowerCase();
  let best = { id: 'umum', score: 0 };
  for (const tpl of TEMPLATES) {
    if (tpl.id === 'umum') continue;
    let score = 0;
    for (const kw of tpl.keywords) {
      if (t.includes(kw.toLowerCase())) score += kw.includes(' ') ? 2 : 1;
    }
    if (score > best.score) best = { id: tpl.id, score };
  }
  return best.score > 0 ? best.id : 'umum';
}
