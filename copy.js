import { PLACEHOLDER_DATA } from './templates.js';

function clean(v) {
  return String(v || '').replace(/\r\n/g, '\n').trim();
}

function isPlaceholderData(v) {
  const t = clean(v).toLowerCase();
  return !t || t === PLACEHOLDER_DATA.toLowerCase();
}

function ensureSentence(s) {
  const t = clean(s);
  if (!t) return '';
  return /[.!?]$/.test(t) ? t : t + '.';
}

export function formatIndroLabeled(blocks) {
  const b = {
    instruction: clean(blocks.instruction),
    narrative: clean(blocks.narrative),
    data: clean(blocks.data),
    role: clean(blocks.role),
    output: clean(blocks.output),
  };
  return [
    '[Instruction]',
    b.instruction || '(isi perintah utama di sini)',
    '',
    '[Narrative]',
    b.narrative || '(isi konteks/audiens/tujuan di sini)',
    '',
    '[Data]',
    b.data || PLACEHOLDER_DATA,
    '',
    '[Role]',
    b.role || '(tentukan peran AI di sini)',
    '',
    '[Output]',
    b.output || '(tentukan format hasil yang diinginkan di sini)',
  ].join('\n');
}

export function formatIndroUtuh(blocks) {
  const instruction = clean(blocks.instruction);
  const narrative = clean(blocks.narrative);
  const data = clean(blocks.data);
  const role = clean(blocks.role);
  const output = clean(blocks.output);

  const parts = [];
  if (role) {
    let r = role;
    if (!/^bertindak sebagai/i.test(r)) r = `Bertindak sebagai ${r}`;
    parts.push(ensureSentence(r));
  }
  if (instruction) parts.push(ensureSentence(instruction));
  if (narrative) parts.push(`Konteks: ${ensureSentence(narrative)}`);
  if (data && !isPlaceholderData(data)) parts.push(`Gunakan data/batasan berikut: ${ensureSentence(data)}`);
  if (output) parts.push(`Format output yang diinginkan: ${ensureSentence(output)}`);

  if (!parts.length) return 'Tulis narasi kebutuhanmu terlebih dahulu untuk menghasilkan prompt.';
  return parts.join(' ').replace(/\s+/g, ' ').trim();
}

export function getPreviewText(blocks, mode) {
  return mode === 'utuh' ? formatIndroUtuh(blocks) : formatIndroLabeled(blocks);
}
