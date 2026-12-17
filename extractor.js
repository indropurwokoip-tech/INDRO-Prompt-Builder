export function cleanText(s) {
  return String(s || '').replace(/\s+/g, ' ').trim();
}

function splitSentences(text) {
  const normalized = String(text || '')
    .replace(/\r\n/g, '\n')
    .replace(/[•\-]\s+/g, '\n')
    .replace(/\n+/g, '. ')
    .trim();
  if (!normalized) return [];
  return normalized
    .split(/(?<=[.!?])\s+|;\s+/)
    .map((s) => cleanText(s.replace(/^[.\-:\s]+|[.\-:\s]+$/g, '')))
    .filter(Boolean);
}

const INSTRUCTION_VERBS = [
  'buatkan', 'buat', 'tolong buatkan', 'tolong buat', 'tuliskan', 'tulis', 'tolong tulis',
  'rangkum', 'ringkas', 'analisis', 'analisa', 'jelaskan', 'susun', 'bandingkan',
  'idekan', 'berikan ide', 'berikan', 'kembangkan', 'perbaiki', 'bantu', 'rekomendasikan',
  'sarankan', 'carikan', 'cari', 'review', 'tinjau', 'ubah', 'konversi', 'terjemahkan'
];

function hasInstructionSignal(text) {
  const t = (text || '').toLowerCase();
  return INSTRUCTION_VERBS.some((v) => t.includes(v));
}

function detectAudienceOrContext(text) {
  const t = (text || '').toLowerCase();
  const cues = ['untuk', 'target', 'audiens', 'siswa', 'mahasiswa', 'umkm', 'pemilik', 'pelanggan', 'customer', 'tim', 'karyawan', 'anak', 'pemula', 'supaya', 'agar', 'tujuan', 'karena', 'dalam rangka'];
  return cues.some((c) => t.includes(c));
}

function hasStrongDataSignal(s) {
  return /(\brp\.?\s?\d|\d+\s?(%|persen|rb|ribu|juta|k|pcs|buah|orang|kg|km|jam|hari|minggu|bulan|tahun|x)\b|\b\d{2,}\b|https?:\/\/|@|\b\d{1,2}[\/\-]\d{1,2}([\/\-]\d{2,4})?\b)/i.test(s);
}

function hasDataCue(s) {
  const lower = s.toLowerCase();
  const cues = ['harga', 'idr', 'persen', 'stok', 'jadwal', 'tanggal', 'link', 'whatsapp', 'email', 'nomor', 'telp', 'telepon', 'alamat', 'budget', 'anggaran', 'maksimal', 'minimal', 'contoh', 'misal', 'usia', 'umur', 'deadline', 'diskon', 'promo', 'bonus'];
  if (cues.some((c) => lower.includes(c))) return true;
  // short/ambiguous cues need word boundaries
  if (/\b(rp|wa|no|hp|ig|fb)\b/i.test(s)) return true;
  if (/\b(nama|jam)\b/i.test(s)) return true;
  if (/\b(harus|jangan|hindari|tanpa|wajib|boleh|tidak boleh|sertakan|gunakan)\b/i.test(s)) return true;
  return false;
}

function looksLikeMainInstruction(s) {
  return /^(buatkan|buat|tuliskan|tulis|rangkum|ringkas|analisis|analisa|jelaskan|susun|bandingkan|idekan|berikan|kembangkan|perbaiki|bantu|rekomendasikan|sarankan|carikan|cari|review|tinjau|ubah|konversi|terjemahkan|saya mau|saya ingin|aku mau|aku ingin|kami mau|kita mau)\b/i.test(cleanText(s));
}

function extractDataPieces(text) {
  const pieces = [];
  const t = text || '';
  const sentences = splitSentences(t);

  for (const s of sentences) {
    const strong = hasStrongDataSignal(s);
    const cue = hasDataCue(s);
    const constraint = /\b(harus|jangan|hindari|tanpa|maksimal|minimal|wajib|boleh|tidak boleh|sertakan|gunakan)\b/i.test(s);
    const instructionLike = looksLikeMainInstruction(s);

    if (!(strong || cue || constraint)) continue;
    // Skip instruction-like sentence unless it contains explicit key:value or strong concrete data (url/email/rp/date/number+unit)
    if (instructionLike && !strong && !/\b(nama|harga|promo|jadwal|lokasi|link|cta|kontak|email|wa|whatsapp|budget|deadline|alamat|nomor|telp)\s*[:=-]/i.test(s)) continue;
    // Skip generic "buatkan 5 caption..." style count unless there is concrete data
    const onlyCount = /\b\d+\s*(caption|ide|poin|point|butir|opsi|alternatif|paragraf|contoh|soal|variasi|slide|kata|kalimat)\b/i.test(s);
    if (onlyCount && instructionLike && !strong && !/\b(harga|rp|budget|jadwal|tanggal|link|wa|email|nomor|telp|promo|diskon|nama\s*:)/i.test(s)) continue;

    pieces.push(s);
  }

  // capture explicit key:value like chunks
  const kv = t.match(/(?:nama|harga|promo|jadwal|lokasi|link|cta|kontak|email|wa|whatsapp|budget|target|platform|topik|tema|bahasa|gaya|durasi|jumlah|deadline|audien?s|produk|layanan)\s*[:=-]\s*[^,;\n]+/gi);
  if (kv) {
    for (const item of kv) {
      const cleaned = cleanText(item);
      if (cleaned && !pieces.some((p) => p.toLowerCase() === cleaned.toLowerCase())) pieces.push(cleaned);
    }
  }
  return Array.from(new Set(pieces)).slice(0, 8);
}

function extractInstruction(text, template) {
  const sentences = splitSentences(text);
  const verbRe = /\b(buatkan|buat|tuliskan|tulis|rangkum|ringkas|analisis|analisa|jelaskan|susun|bandingkan|idekan|berikan|kembangkan|perbaiki|bantu|rekomendasikan|sarankan|carikan|cari|review|tinjau|ubah|konversi|terjemahkan)\b/i;
  const found = sentences.find((s) => verbRe.test(s));
  if (found) {
    let s = found;
    const idx = s.toLowerCase().search(verbRe);
    if (idx > 40) s = s.slice(idx);
    s = s.replace(/^(saya mau|saya ingin|aku mau|aku ingin|mau|ingin|tolong|coba|please)\s+/i, '');
    s = s.charAt(0).toUpperCase() + s.slice(1);
    return cleanText(s);
  }

  const raw = cleanText(text);
  if (!raw) return '';

  // Convert intent-style narrative ("Saya mau/ingin ...") into a clear instruction.
  const intent = raw.match(/^(?:saya|aku|kami|kita)\s+(?:mau|ingin|pengen|butuh|perlu)\s+(.+)$/i);
  if (intent) {
    let goal = cleanText(intent[1]).replace(/[.?!]+$/, '');
    const lowerGoal = goal.toLowerCase();
    if (/^bikin\b/i.test(goal)) {
      goal = 'Buatkan ' + goal.replace(/^bikin\b\s*/i, '');
    } else if (/^buat\b/i.test(goal) && !/^buatkan\b/i.test(goal)) {
      goal = 'Buatkan ' + goal.replace(/^buat\b\s*/i, '');
    } else if (verbRe.test(lowerGoal.split(/\s+/).slice(0, 2).join(' '))) {
      return goal.charAt(0).toUpperCase() + goal.slice(1);
    } else {
      let usePrefix = template?.defaults?.instructionPrefix || 'Buatkan';
      if (/^(konten|caption|postingan|naskah|skrip|materi|prompt|rencana|draft|ide|daftar|teks)/i.test(goal)) usePrefix = 'Buatkan';
      if (/^(analisis|ringkasan|rangkuman|evaluasi)/i.test(goal)) usePrefix = 'Lakukan';
      if (/^penjelasan\b/i.test(goal)) usePrefix = 'Buatkan';
      goal = `${usePrefix} ${goal}`;
    }
    const instruction = goal.replace(/\s+/g, ' ').trim();
    return instruction.charAt(0).toUpperCase() + instruction.slice(1);
  }

  const short = raw.length > 160 ? raw.slice(0, 160).trim() + '...' : raw;
  const prefix = template?.defaults?.instructionPrefix || 'Bantu saya';
  if (/^(bantu saya|buatkan|jelaskan|analisis|rangkum|tuliskan|berikan ide)/i.test(short)) return short;
  return `${prefix} ${short.charAt(0).toLowerCase()}${short.slice(1)}`.replace(/\s+\.\.\.$/, '...');
}

function extractNarrative(text) {
  const sentences = splitSentences(text);
  if (!sentences.length) return '';
  // keep context-like sentences, but if none flagged keep the original (trimmed)
  const contextCues = ['untuk', 'target', 'audiens', 'supaya', 'agar', 'tujuan', 'karena', 'karna', 'saat', 'lagi', 'sedang', 'dalam rangka', 'buat', 'bagi', 'ke ', 'kepada', 'saya', 'aku', 'kami', 'usaha', 'bisnis', 'kelas', 'sekolah', 'perusahaan'];
  const picked = sentences.filter((s) => contextCues.some((c) => s.toLowerCase().includes(c)));
  const chosen = (picked.length ? picked : sentences).slice(0, 4);
  return cleanText(chosen.join(' '));
}

function suggestRole(template, text) {
  const t = (text || '').toLowerCase();
  // light specialization on top of template default
  if (template?.id === 'coding') {
    if (t.includes('python')) return 'Bertindak sebagai software engineer Python berpengalaman yang menulis kode bersih dan mudah dipahami.';
    if (t.includes('javascript') || t.includes('js') || t.includes('node') || t.includes('react')) return 'Bertindak sebagai software engineer JavaScript berpengalaman yang menulis kode bersih dan mudah dipahami.';
    if (t.includes('sql') || t.includes('database')) return 'Bertindak sebagai software engineer/database engineer yang berpengalaman dalam SQL dan perancangan data.';
  }
  if (template?.id === 'edukasi') {
    if (t.includes('sma')) return 'Bertindak sebagai guru SMA yang komunikatif, sabar, dan mampu menjelaskan konsep dengan sederhana.';
    if (t.includes('sd')) return 'Bertindak sebagai guru SD yang ramah, sabar, dan mampu menjelaskan dengan bahasa sangat sederhana.';
    if (t.includes('mahasiswa') || t.includes('kuliah')) return 'Bertindak sebagai dosen/pengajar yang komunikatif dan mampu menjelaskan konsep secara terstruktur.';
  }
  if (template?.id === 'analisis-bisnis') {
    if (t.includes('kopi') || t.includes('resto') || t.includes('makanan') || t.includes('f&b') || t.includes('warung')) return 'Bertindak sebagai analis bisnis F&B yang praktis dan berorientasi pada solusi.';
  }
  return template?.defaults?.role || 'Bertindak sebagai asisten ahli yang relevan dengan kebutuhan saya.';
}

function suggestOutput(template, text) {
  const t = (text || '').toLowerCase();
  const parts = [];
  // detect explicit format/quantity hints
  const countMatch = t.match(/\b(\d{1,2})\s*(caption|ide|poin|point|butir|opsi|alternatif|paragraf|contoh|soal|vari(?:asi|an)|slide)\b/);
  if (countMatch) parts.push(`Berikan ${countMatch[1]} ${countMatch[2]}.`);
  if (t.includes('instagram') || /\big\b/.test(t)) parts.push('Sesuaikan untuk platform Instagram.');
  if (t.includes('tiktok')) parts.push('Sesuaikan untuk platform TikTok.');
  if (t.includes('whatsapp') || /\bwa\b/.test(t)) parts.push('Sesuaikan untuk WhatsApp.');
  if (t.includes('tabel')) parts.push('Sajikan dalam bentuk tabel yang mudah dibaca.');
  if (t.includes('poin') || t.includes('bullet')) parts.push('Sajikan dalam poin-poin.');
  if (t.includes('singkat') || t.includes('ringkas')) parts.push('Gunakan bahasa singkat dan jelas.');
  if (t.includes('bahasa sederhana') || t.includes('mudah dipahami')) parts.push('Gunakan bahasa sederhana dan mudah dipahami.');
  if (t.includes('formal')) parts.push('Gunakan nada formal.');
  if (t.includes('santai')) parts.push('Gunakan nada santai.');
  if (t.includes('persuasif') || t.includes('mengajak')) parts.push('Gunakan gaya persuasif dan sertakan CTA.');
  if (t.includes('json')) parts.push('Berikan output dalam format JSON yang valid.');
  if (/\b(16:9|9:16|1:1|4:5)\b/.test(t)) {
    const ratio = t.match(/\b(16:9|9:16|1:1|4:5)\b/)[1];
    parts.push(`Sertakan saran untuk rasio ${ratio}.`);
  }
  if (parts.length) return Array.from(new Set(parts)).join(' ');
  return template?.defaults?.output || 'Berikan jawaban yang jelas, terstruktur, praktis, dan langsung bisa digunakan.';
}

function isMeaningful(value, field) {
  const v = cleanText(value);
  if (!v) return false;
  if (field === 'data') {
    if (v === '(tambahkan data/batasan penting jika ada)') return false;
    if (/^tidak ada( data)?( khusus)?\.?$/i.test(v)) return true; // explicit no-data is acceptable
    return v.length >= 8;
  }
  if (field === 'instruction') return v.length >= 10 && hasInstructionSignal(v) || v.length >= 15;
  if (field === 'narrative') return v.length >= 15;
  if (field === 'role') return v.length >= 8;
  if (field === 'output') return v.length >= 12;
  return v.length >= 8;
}

export function computeStatus(blocks) {
  return {
    instruction: isMeaningful(blocks.instruction, 'instruction') ? 'cukup' : 'perlu_detail',
    narrative: isMeaningful(blocks.narrative, 'narrative') ? 'cukup' : 'perlu_detail',
    data: isMeaningful(blocks.data, 'data') ? 'cukup' : 'perlu_detail',
    role: isMeaningful(blocks.role, 'role') ? 'cukup' : 'perlu_detail',
    output: isMeaningful(blocks.output, 'output') ? 'cukup' : 'perlu_detail',
  };
}

export function buildDraftFromNarrative(narrativeText, template) {
  const text = cleanText(narrativeText);
  const instruction = extractInstruction(text, template);
  const narrative = extractNarrative(text);
  const dataPieces = extractDataPieces(text);
  const data = dataPieces.length ? dataPieces.join('; ') : '(tambahkan data/batasan penting jika ada)';
  const role = suggestRole(template, text);
  const output = suggestOutput(template, text);

  const blocks = { instruction, narrative, data, role, output };
  const status = computeStatus(blocks);
  return { blocks, status };
}

export function mergeAnswerIntoBlocks(blocks, field, answer) {
  const a = cleanText(answer);
  if (!a) return { ...blocks };
  const next = { ...blocks };
  if (field === 'data') {
    const current = cleanText(next.data);
    if (!current || current === '(tambahkan data/batasan penting jika ada)') next.data = a;
    else if (!current.toLowerCase().includes(a.toLowerCase())) next.data = current + '; ' + a;
  } else if (field === 'instruction') {
    next.instruction = a;
  } else if (field === 'output') {
    // append if user adds constraints, else replace
    const current = cleanText(next.output);
    if (!current) next.output = a;
    else if (current.toLowerCase().includes(a.toLowerCase())) next.output = current;
    else if (a.length < 60 && current.length > 40) next.output = current + ' ' + a;
    else next.output = a;
  } else if (field === 'narrative') {
    const current = cleanText(next.narrative);
    if (!current) next.narrative = a;
    else if (current.toLowerCase().includes(a.toLowerCase())) next.narrative = current;
    else next.narrative = current + ' ' + a;
  } else if (field === 'role') {
    next.role = /^bertindak sebagai/i.test(a) ? a : `Bertindak sebagai ${a}.`;
  } else {
    next[field] = a;
  }
  return next;
}
