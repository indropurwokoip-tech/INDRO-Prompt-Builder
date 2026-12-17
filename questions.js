import { BLOCK_FIELDS } from './templates.js';

const PRIORITY = ['instruction', 'output', 'data', 'narrative', 'role'];

export function getClarifyingQuestions(template, status, blocks, max = 3) {
  const questions = [];
  for (const field of PRIORITY) {
    if (status[field] !== 'perlu_detail') continue;
    const qText = template?.questions?.[field];
    if (!qText) continue;
    // skip if block already has meaningful manual-ish content (defensive)
    const val = (blocks?.[field] || '').trim();
    if (field === 'data' && val && val !== '(tambahkan data/batasan penting jika ada)') continue;
    questions.push({ field, question: qText });
    if (questions.length >= max) break;
  }
  // if nothing flagged but instruction is very short, still ask instruction
  if (!questions.length && (!blocks?.instruction || blocks.instruction.trim().length < 8)) {
    const qText = template?.questions?.instruction || 'Hasil akhir apa yang kamu inginkan dari AI?';
    questions.push({ field: 'instruction', question: qText });
  }
  return questions.slice(0, max);
}

export function questionsToChatText(questions) {
  if (!questions.length) return 'Semua blok utama sudah cukup. Prompt siap disalin.';
  const lines = questions.map((q, i) => `${i + 1}. **${labelFor(q.field)}:** ${q.question}`);
  return `Supaya lebih pas, saya butuh ${questions.length} info ini:\n${lines.join('\n')}`;
}

export function labelFor(field) {
  const map = { instruction: 'Instruction', narrative: 'Narrative', data: 'Data', role: 'Role', output: 'Output' };
  return map[field] || field;
}

export function parseUserAnswers(answerText, questions) {
  const text = (answerText || '').trim();
  if (!text || !questions.length) return [];
  // try to split by numbered lines
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const numbered = [];
  for (const line of lines) {
    const m = line.match(/^(?:\(?([1-9])\)?[).:\-]\s*)(.+)$/);
    if (m) numbered.push({ idx: parseInt(m[1], 10) - 1, text: m[2].trim() });
  }
  if (numbered.length > 0) {
    return numbered
      .filter((n) => n.idx >= 0 && n.idx < questions.length)
      .map((n) => ({ field: questions[n.idx].field, answer: n.text }));
  }
  // if single question, whole text is answer
  if (questions.length === 1) {
    return [{ field: questions[0].field, answer: text }];
  }
  // try split by ';' or '|' when counts match
  const parts = text.split(/\s*[;|]\s*/).map((s) => s.trim()).filter(Boolean);
  if (parts.length === questions.length) {
    return questions.map((q, i) => ({ field: q.field, answer: parts[i] }));
  }
  // fallback: assign whole answer to first question, but also try to detect field hints
  // If user wrote "Output: ..." style
  const labeled = [];
  for (const q of questions) {
    const lab = labelFor(q.field);
    const re = new RegExp(`(?:^|\\n)\\s*(?:${lab}|${q.field})\\s*[:=-]\\s*(.+?)(?=\\n\\s*(?:instruction|narrative|data|role|output)\\s*[:=-]|$)`, 'is');
    const m = text.match(re);
    if (m) labeled.push({ field: q.field, answer: m[1].trim() });
  }
  if (labeled.length) return labeled;

  // last fallback: put whole answer into first pending question's field
  return [{ field: questions[0].field, answer: text }];
}
