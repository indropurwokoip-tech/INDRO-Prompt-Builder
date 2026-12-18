import { TEMPLATES, TEMPLATE_BY_ID, detectTemplate, BLOCK_FIELDS, PLACEHOLDER_DATA } from './templates.js';
import { buildDraftFromNarrative, computeStatus, mergeAnswerIntoBlocks } from './extractor.js';
import { getClarifyingQuestions, questionsToChatText, parseUserAnswers, labelFor } from './questions.js';
import { formatIndroLabeled, formatIndroUtuh, getPreviewText } from './copy.js';
import { loadState, saveDraft, deleteDraft, clearHistory, replaceState, getDraft, setActive, formatTime } from './storage.js';

// ---------- State ----------
let appState = loadState(); // {drafts, activeId}
let draft = createEmptyDraft();
let autoSaveTimer = null;

// ---------- Elements ----------
const els = {
  templateSelect: document.getElementById('templateSelect'),
  templateCards: document.getElementById('templateCards'),
  templateBadge: document.getElementById('templateBadge'),
  chatLog: document.getElementById('chatLog'),
  clearChatBtn: document.getElementById('clearChatBtn'),
  narrativeInput: document.getElementById('narrativeInput'),
  generateBtn: document.getElementById('generateBtn'),
  skipQuestionsBtn: document.getElementById('skipQuestionsBtn'),
  exampleAnswerBtn: document.getElementById('exampleAnswerBtn'),
  newDraftBtn: document.getElementById('newDraftBtn'),
  saveBtn: document.getElementById('saveBtn'),
  copyBtn: document.getElementById('copyBtn'),
  clearHistoryBtn: document.getElementById('clearHistoryBtn'),
  resetBlocksBtn: document.getElementById('resetBlocksBtn'),
  exportHistoryBtn: document.getElementById('exportHistoryBtn'),
  importHistoryBtn: document.getElementById('importHistoryBtn'),
  importHistoryInput: document.getElementById('importHistoryInput'),
  historyList: document.getElementById('historyList'),
  historyCount: document.getElementById('historyCount'),
  historyDetails: document.getElementById('historyDetails'),
  previewOutput: document.getElementById('previewOutput'),
  previewNote: document.getElementById('previewNote'),
  previewWrap: document.getElementById('previewWrap'),
  saveState: document.getElementById('saveState'),
  composerLabel: document.getElementById('composerLabel'),
  composerHint: document.getElementById('composerHint'),
  toast: document.getElementById('toast'),
  aboutIndroBtn: document.getElementById('aboutIndroBtn'),
  aboutIndro: document.getElementById('aboutIndro'),
  themeToggle: document.getElementById('themeToggle'),
  clarifyBanner: document.getElementById('clarifyBanner'),
  clarifyBannerTitle: document.getElementById('clarifyBannerTitle'),
  clarifyBannerText: document.getElementById('clarifyBannerText'),
  expandBlocksBtn: document.getElementById('expandBlocksBtn'),
  collapseBlocksBtn: document.getElementById('collapseBlocksBtn'),
  draftPanel: document.getElementById('draftPanel'),
  completenessPill: document.getElementById('completenessPill'),
  mobileCopyBar: document.getElementById('mobileCopyBar'),
  copyBtnMobile: document.getElementById('copyBtnMobile'),
  fields: {
    instruction: document.getElementById('field-instruction'),
    narrative: document.getElementById('field-narrative'),
    data: document.getElementById('field-data'),
    role: document.getElementById('field-role'),
    output: document.getElementById('field-output'),
  },
  statuses: {
    instruction: document.getElementById('status-instruction'),
    narrative: document.getElementById('status-narrative'),
    data: document.getElementById('status-data'),
    role: document.getElementById('status-role'),
    output: document.getElementById('status-output'),
  },
  toggles: {
    instruction: document.getElementById('toggle-instruction'),
    narrative: document.getElementById('toggle-narrative'),
    data: document.getElementById('toggle-data'),
    role: document.getElementById('toggle-role'),
    output: document.getElementById('toggle-output'),
  },
  bodies: {
    instruction: document.getElementById('body-instruction'),
    narrative: document.getElementById('body-narrative'),
    data: document.getElementById('body-data'),
    role: document.getElementById('body-role'),
    output: document.getElementById('body-output'),
  },
};

function createEmptyDraft() {
  return {
    id: null,
    createdAt: null,
    updatedAt: null,
    templateId: 'umum',
    templateName: 'Umum',
    sourceNarrative: '',
    blocks: { instruction: '', narrative: '', data: '', role: '', output: '' },
    status: { instruction: 'perlu_detail', narrative: 'perlu_detail', data: 'perlu_detail', role: 'perlu_detail', output: 'perlu_detail' },
    chat: [],
    pendingQuestions: [],
    copyMode: 'indro',
    phase: 'idle', // idle | clarify | ready
  };
}

const UI = {
  THEME_KEY: 'indro_ui_theme',
  MODE_KEY: 'indro_ui_mode',
};

// The chat always keeps one example exchange (1 user question + 1 bot answer)
// as a guide: on first load, after Clear Bot, and on a new draft.
function exampleChat() {
  const at = new Date().toISOString();
  return [
    { role: 'user', content: 'Bantu saya buatkan caption promosi kelas AI untuk pemilik warung, bahasanya sederhana, targetnya agar mau daftar.', at },
    { role: 'bot', content: 'Siap! Contoh alurnya begini: saya susun draft **INDRO** dari narasimu, lalu tanya satu per satu bila ada info yang kurang. Setelah itu tinggal periksa/edit draftnya, lalu salin prompt-nya untuk ditempel ke ChatGPT, Claude, Gemini, atau AI lainnya. Yuk, tulis kebutuhanmu di kolom bawah untuk mulai — sebutkan tujuan, audiens, data/batasan, dan format hasil yang kamu mau.', at },
  ];
}
function seedExampleChat() {
  draft.chat = exampleChat();
}

// ---------- Init ----------
function init() {
  populateTemplateSelect();
  populateTemplateCards();
  bindEvents();
  applySavedTheme();
  applySavedMode();
  loadInitialDraft();
  renderAll();
  syncStepState();
  if (!draft.chat.length) {
    seedExampleChat();
    renderChat();
  }
  // On first access the chat slider starts at the top, not the bottom.
  if (els.chatLog) els.chatLog.scrollTop = 0;
}

function populateTemplateSelect() {
  const frag = document.createDocumentFragment();
  // Auto option
  const auto = document.createElement('option');
  auto.value = '__auto__';
  auto.textContent = 'Auto (deteksi dari narasi)';
  frag.appendChild(auto);
  for (const t of TEMPLATES) {
    const opt = document.createElement('option');
    opt.value = t.id;
    opt.textContent = t.name;
    frag.appendChild(opt);
  }
  els.templateSelect.innerHTML = '';
  els.templateSelect.appendChild(frag);
  els.templateSelect.value = '__auto__';
}

function populateTemplateCards() {
  if (!els.templateCards) return;
  els.templateCards.innerHTML = '';
  const autoBtn = document.createElement('button');
  autoBtn.type = 'button';
  autoBtn.className = 'template-card';
  autoBtn.dataset.templateId = '__auto__';
  autoBtn.setAttribute('aria-pressed', 'false');
  autoBtn.title = 'Template dipilih otomatis dari narasimu';
  const aIcon = document.createElement('span'); aIcon.className = 'tc-icon'; aIcon.textContent = '\uD83E\uDD16'; aIcon.setAttribute('aria-hidden', 'true');
  const aName = document.createElement('span'); aName.className = 'tc-name'; aName.textContent = 'Auto';
  const aDesc = document.createElement('span'); aDesc.className = 'tc-desc'; aDesc.textContent = 'Deteksi otomatis dari narasi';
  autoBtn.append(aIcon, aName, aDesc);
  autoBtn.addEventListener('click', () => onTemplateCardClick('__auto__', autoBtn));
  els.templateCards.appendChild(autoBtn);

  for (const t of TEMPLATES) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'template-card';
    btn.dataset.templateId = t.id;
    btn.setAttribute('aria-pressed', 'false');
    btn.title = t.example ? `Contoh: ${t.example}` : t.name;
    const icon = document.createElement('span'); icon.className = 'tc-icon'; icon.textContent = t.icon || '\u2728'; icon.setAttribute('aria-hidden', 'true');
    const name = document.createElement('span'); name.className = 'tc-name'; name.textContent = t.name.replace(' (Fallback)', '');
    const desc = document.createElement('span'); desc.className = 'tc-desc'; desc.textContent = t.desc || '';
    btn.append(icon, name, desc);
    btn.addEventListener('click', () => onTemplateCardClick(t.id, btn));
    els.templateCards.appendChild(btn);
  }
}

function currentTemplateCardId() {
  // The card highlight follows only the user's explicit choice.
  // It defaults to Auto and stays Auto until the user picks another card.
  const sel = els.templateSelect ? els.templateSelect.value : '__auto__';
  return sel && TEMPLATE_BY_ID[sel] ? sel : '__auto__';
}

function syncTemplateCards() {
  if (!els.templateCards) return;
  const active = currentTemplateCardId();
  els.templateCards.querySelectorAll('[data-template-id]').forEach((btn) => {
    const selected = btn.dataset.templateId === active;
    btn.classList.toggle('selected', selected);
    btn.setAttribute('aria-pressed', String(selected));
  });
}

function onTemplateCardClick(id) {
  if (id === '__auto__') {
    els.templateSelect.value = '__auto__';
    syncTemplateCards();
    showToast('Mode auto: template dipilih dari narasi berikutnya.');
    els.narrativeInput.focus();
    return;
  }
  const template = TEMPLATE_BY_ID[id];
  if (!template) return;
  const already = els.templateSelect.value === id;
  if (!already) {
    els.templateSelect.value = id;
    onTemplateChange();
  } else {
    syncTemplateCards();
  }
  // Onboarding: offer a concrete example the first time a card is picked.
  if (!els.narrativeInput.value.trim() && template.example) {
    els.narrativeInput.value = template.example;
  }
  els.narrativeInput.focus();
}

function bindEvents() {
  els.generateBtn.addEventListener('click', onGenerateOrAnswer);
  els.skipQuestionsBtn.addEventListener('click', onSkipQuestions);
  els.exampleAnswerBtn.addEventListener('click', onFillExampleAnswers);
  els.newDraftBtn.addEventListener('click', onNewDraft);
  els.saveBtn.addEventListener('click', onManualSave);
  els.copyBtn.addEventListener('click', onCopy);
  if (els.copyBtnMobile) els.copyBtnMobile.addEventListener('click', onCopy);
  els.clearHistoryBtn.addEventListener('click', onClearHistory);
  if (els.clearChatBtn) els.clearChatBtn.addEventListener('click', onClearChat);
  els.resetBlocksBtn.addEventListener('click', onResetBlocks);
  els.exportHistoryBtn.addEventListener('click', onExportHistory);
  els.importHistoryBtn.addEventListener('click', () => els.importHistoryInput.click());
  els.importHistoryInput.addEventListener('change', onImportHistoryFile);

  // per-block reset buttons
  document.querySelectorAll('[data-reset-field]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      onResetField(btn.getAttribute('data-reset-field'));
    });
  });

  // block accordion toggles
  for (const field of BLOCK_FIELDS) {
    const t = els.toggles[field];
    if (t) t.addEventListener('click', () => toggleBlock(field));
  }
  if (els.expandBlocksBtn) els.expandBlocksBtn.addEventListener('click', () => setAllBlocksOpen(true));
  if (els.collapseBlocksBtn) els.collapseBlocksBtn.addEventListener('click', () => setAllBlocksOpen(false));

  // about / theme / mode
  if (els.aboutIndroBtn) {
    els.aboutIndroBtn.addEventListener('click', () => {
      const hidden = els.aboutIndro.hasAttribute('hidden');
      if (hidden) els.aboutIndro.removeAttribute('hidden'); else els.aboutIndro.setAttribute('hidden', '');
      els.aboutIndroBtn.setAttribute('aria-expanded', String(hidden));
    });
  }
  if (els.themeToggle) els.themeToggle.addEventListener('click', toggleTheme);
  // No mode switcher anymore: Cak IP (wizard) is the only mode.

  els.templateSelect.addEventListener('change', onTemplateChange);

  els.narrativeInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      onGenerateOrAnswer();
    }
  });

  // block inputs -> live update
  for (const field of BLOCK_FIELDS) {
    const el = els.fields[field];
    el.addEventListener('input', () => {
      draft.blocks[field] = el.value;
      draft.status = computeStatus(draft.blocks);
      renderStatuses();
      renderPreview();
      markUnsaved();
      scheduleAutoSave();
      syncStepState();
      syncClarifyBanner();
    });
  }

  // copy mode radios
  document.querySelectorAll('input[name="copyMode"]').forEach((r) => {
    r.addEventListener('change', () => {
      draft.copyMode = r.value;
      renderPreview();
      scheduleAutoSave();
    });
  });

  // example chips
  document.querySelectorAll('[data-example]').forEach((btn) => {
    btn.addEventListener('click', () => {
      els.narrativeInput.value = btn.getAttribute('data-example') || '';
      els.narrativeInput.focus();
    });
  });
}

function loadInitialDraft() {
  if (appState.activeId) {
    const found = getDraft(appState, appState.activeId);
    if (found) {
      draft = hydrateDraft(found);
      return;
    }
  }
  // if there is any draft, load most recent
  if (appState.drafts.length) {
    const found = appState.drafts[0];
    draft = hydrateDraft(found);
    appState = setActive(appState, found.id);
  }
}

function hydrateDraft(saved) {
  const base = createEmptyDraft();
  return {
    ...base,
    ...saved,
    blocks: { ...base.blocks, ...(saved.blocks || {}) },
    status: { ...base.status, ...(saved.status || {}) },
    chat: Array.isArray(saved.chat) ? saved.chat : [],
    pendingQuestions: Array.isArray(saved.pendingQuestions) ? saved.pendingQuestions : [],
    phase: saved.pendingQuestions && saved.pendingQuestions.length ? 'clarify' : (saved.sourceNarrative ? 'ready' : 'idle'),
  };
}

// ---------- Core actions ----------
function onGenerateOrAnswer() {
  const text = els.narrativeInput.value.trim();
  if (!text) {
    showToast('Tulis narasi atau jawaban dulu.');
    els.narrativeInput.focus();
    return;
  }

  if (draft.phase === 'clarify' && draft.pendingQuestions.length) {
    handleClarificationAnswer(text);
  } else {
    handleNewNarrative(text);
  }
}

function handleNewNarrative(narrativeText) {
  // resolve template
  let templateId = els.templateSelect.value;
  let detected = false;
  if (templateId === '__auto__') {
    templateId = detectTemplate(narrativeText);
    detected = true;
  }
  const template = TEMPLATE_BY_ID[templateId] || TEMPLATE_BY_ID['umum'];

  // build draft blocks
  const { blocks, status } = buildDraftFromNarrative(narrativeText, template);
  draft.templateId = template.id;
  draft.templateName = template.name;
  draft.sourceNarrative = narrativeText;
  draft.blocks = blocks;
  draft.status = status;
  draft.pendingQuestions = getClarifyingQuestions(template, status, blocks, maxQuestions());
  draft.phase = draft.pendingQuestions.length ? 'clarify' : 'ready';
  if (!draft.createdAt) draft.createdAt = new Date().toISOString();
  draft.updatedAt = new Date().toISOString();

  // chat
  pushUserMessage(narrativeText);
  const detectNote = detected ? ` (terdeteksi: ${template.name})` : '';
  if (draft.pendingQuestions.length) {
    const qText = questionsToChatText(draft.pendingQuestions);
    pushBotMessage(`Draft INDRO sudah saya susun${detectNote}.`, qText);
  } else {
    pushBotMessage(`Draft INDRO sudah saya susun${detectNote}. Semua blok utama sudah cukup — prompt siap disalin.`);
  }

  els.narrativeInput.value = '';
  syncTemplateUI();
  renderAll();
  persistDraft(true);
  showToast('Draft INDRO berhasil dibuat.');
  if (getCurrentMode() === 'wizard' && els.draftPanel) {
    els.draftPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

function handleClarificationAnswer(answerText) {
  const questions = [...draft.pendingQuestions];
  pushUserMessage(answerText);

  const mappings = parseUserAnswers(answerText, questions);
  if (!mappings.length) {
    // fallback: append to narrative
    draft.blocks.narrative = (draft.blocks.narrative ? draft.blocks.narrative + ' ' : '') + answerText;
  } else {
    for (const m of mappings) {
      draft.blocks = mergeAnswerIntoBlocks(draft.blocks, m.field, m.answer);
    }
  }

  draft.status = computeStatus(draft.blocks);
  const template = TEMPLATE_BY_ID[draft.templateId] || TEMPLATE_BY_ID['umum'];
  const nextQuestions = getClarifyingQuestions(template, draft.status, draft.blocks, maxQuestions());

  // avoid infinite loop on same question set
  const same = nextQuestions.length === questions.length && nextQuestions.every((q, i) => q.field === questions[i].field);
  draft.pendingQuestions = same ? [] : nextQuestions;
  draft.phase = draft.pendingQuestions.length ? 'clarify' : 'ready';
  draft.updatedAt = new Date().toISOString();

  if (draft.pendingQuestions.length) {
    pushBotMessage('Baik, draft diperbarui.', questionsToChatText(draft.pendingQuestions));
  } else {
    pushBotMessage('Siap. Draft INDRO sudah diperbarui dan siap disalin. Kamu masih bisa edit bloknya sebelum copy.');
  }

  els.narrativeInput.value = '';
  renderAll();
  persistDraft(true);
}

function onSkipQuestions() {
  if (!draft.pendingQuestions.length) return;
  pushBotMessage('Oke, kita pakai draft yang ada dulu. Kamu bisa edit blok mana saja sebelum menyalin.');
  draft.pendingQuestions = [];
  draft.phase = draft.sourceNarrative ? 'ready' : 'idle';
  renderComposerState();
  persistDraft(true);
  renderAll();
}

function onFillExampleAnswers() {
  if (!draft.pendingQuestions.length) return;
  const exampleByField = {
    instruction: 'Buatkan materi promosi yang jelas dan persuasif sesuai kebutuhan saya.',
    narrative: 'Target audiens saya pemula/UMKM. Tujuannya agar mereka paham dan tertarik mengambil tindakan.',
    data: 'Nama produk/jasa: [isi], keunggulan: [isi], harga/promo: [isi], CTA/link/kontak: [isi].',
    role: 'Bertindak sebagai praktisi yang komunikatif dan memahami kebutuhan audiens.',
    output: 'Format poin-poin, bahasa sederhana, ringkas, dan siap dipakai.',
  };
  const lines = draft.pendingQuestions.map((q, i) => {
    const v = exampleByField[q.field] || 'Isi sesuai kebutuhanmu.';
    return `${i + 1}. ${v}`;
  });
  els.narrativeInput.value = lines.join('\n');
  els.narrativeInput.focus();
  els.narrativeInput.setSelectionRange(els.narrativeInput.value.length, els.narrativeInput.value.length);
  showToast('Contoh jawaban dimasukkan. Silakan edit dulu.');
}

function onTemplateChange() {
  const val = els.templateSelect.value;
  if (val === '__auto__') {
    syncTemplateCards();
    showToast('Mode auto: template akan dipilih dari narasi berikutnya.');
    return;
  }
  const template = TEMPLATE_BY_ID[val];
  if (!template) return;
  draft.templateId = template.id;
  draft.templateName = template.name;

  // if no narrative yet, just set defaults for role/output placeholders
  if (!draft.sourceNarrative) {
    if (!draft.blocks.role) draft.blocks.role = template.defaults.role;
    if (!draft.blocks.output) draft.blocks.output = template.defaults.output;
    draft.status = computeStatus(draft.blocks);
  } else {
    // re-evaluate questions for new template but keep blocks
    if (!draft.blocks.role || draft.blocks.role.length < 8) draft.blocks.role = template.defaults.role;
    if (!draft.blocks.output || draft.blocks.output.length < 8) draft.blocks.output = template.defaults.output;
    draft.status = computeStatus(draft.blocks);
    draft.pendingQuestions = getClarifyingQuestions(template, draft.status, draft.blocks, maxQuestions());
    draft.phase = draft.pendingQuestions.length ? 'clarify' : 'ready';
    pushBotMessage(`Template diubah ke **${template.name}**. Draft tetap dipertahankan, tapi saran/pertanyaan menyesuaikan template.`);
  }
  syncTemplateUI();
  renderAll();
  // Prefilling template defaults (e.g. a card click) is not a draft yet:
  // only persist once the user has actually written something.
  if (hasMeaningfulDraft()) persistDraft(true);
}

function onNewDraft() {
  if (hasContent(draft) && !confirm('Mulai draft baru? Draft aktif yang belum disimpan akan tetap ada di riwayat jika sudah pernah disimpan/tersimpan otomatis.')) {
    return;
  }
  draft = createEmptyDraft();
  els.templateSelect.value = '__auto__';
  els.narrativeInput.value = '';
  seedExampleChat();
  renderAll();
  if (els.chatLog) els.chatLog.scrollTop = 0;
  showToast('Draft baru dibuat.');
}

function onManualSave() {
  if (!hasContent(draft)) {
    showToast('Belum ada isi draft untuk disimpan.');
    return;
  }
  persistDraft(true);
  showToast('Draft disimpan ke riwayat lokal.');
}

function onResetBlocks() {
  if (!hasContent(draft)) { showToast('Draft masih kosong.'); return; }
  if (!confirm('Reset semua blok INDRO pada draft aktif? Narasi/chat tetap ada.')) return;
  const template = TEMPLATE_BY_ID[draft.templateId] || TEMPLATE_BY_ID['umum'];
  draft.blocks = {
    instruction: '',
    narrative: '',
    data: '',
    role: template?.defaults?.role || '',
    output: template?.defaults?.output || '',
  };
  draft.status = computeStatus(draft.blocks);
  draft.pendingQuestions = getClarifyingQuestions(template, draft.status, draft.blocks, maxQuestions());
  draft.phase = draft.pendingQuestions.length ? 'clarify' : (draft.sourceNarrative ? 'ready' : 'idle');
  renderAll();
  persistDraft(true);
  showToast('Blok INDRO direset.');
}

function onResetField(field) {
  if (!field || !(field in draft.blocks)) return;
  const template = TEMPLATE_BY_ID[draft.templateId] || TEMPLATE_BY_ID['umum'];
  if (field === 'role') draft.blocks.role = template?.defaults?.role || '';
  else if (field === 'output') draft.blocks.output = template?.defaults?.output || '';
  else draft.blocks[field] = '';
  draft.status = computeStatus(draft.blocks);
  draft.pendingQuestions = getClarifyingQuestions(template, draft.status, draft.blocks, maxQuestions());
  draft.phase = draft.pendingQuestions.length ? 'clarify' : (draft.sourceNarrative ? 'ready' : 'idle');
  renderAll();
  persistDraft(true);
  showToast(`Blok ${labelFor(field)} direset.`);
}

function onExportHistory() {
  const payload = {
    exportedAt: new Date().toISOString(),
    app: 'indro-prompt-builder',
    version: 1,
    activeId: appState.activeId || null,
    drafts: appState.drafts || [],
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
  a.href = url;
  a.download = `indro-prompt-history-${stamp}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  showToast('Riwayat diekspor ke file JSON.');
}

async function onImportHistoryFile(e) {
  const file = e.target.files && e.target.files[0];
  e.target.value = '';
  if (!file) return;
  try {
    const text = await file.text();
    const parsed = JSON.parse(text);
    const incoming = Array.isArray(parsed) ? parsed : (Array.isArray(parsed?.drafts) ? parsed.drafts : null);
    if (!incoming) throw new Error('Format JSON tidak dikenali (harus array draft atau object {drafts: [...]})');

    const map = new Map((appState.drafts || []).map((d) => [d.id, d]));
    let imported = 0;
    for (const item of incoming) {
      if (!item || typeof item !== 'object') continue;
      const id = item.id || ('imp_' + Math.random().toString(36).slice(2, 10));
      const normalized = {
        id,
        createdAt: item.createdAt || new Date().toISOString(),
        updatedAt: item.updatedAt || item.createdAt || new Date().toISOString(),
        templateId: item.templateId || 'umum',
        templateName: item.templateName || (TEMPLATE_BY_ID[item.templateId]?.name) || 'Umum',
        sourceNarrative: item.sourceNarrative || '',
        blocks: {
          instruction: item.blocks?.instruction || '',
          narrative: item.blocks?.narrative || '',
          data: item.blocks?.data || '',
          role: item.blocks?.role || '',
          output: item.blocks?.output || '',
        },
        status: item.status || {},
        chat: Array.isArray(item.chat) ? item.chat.slice(-30) : [],
        pendingQuestions: Array.isArray(item.pendingQuestions) ? item.pendingQuestions : [],
        copyMode: item.copyMode === 'utuh' ? 'utuh' : 'indro',
        title: item.title || (item.blocks?.instruction || item.sourceNarrative || 'Draft INDRO').toString().slice(0, 60),
      };
      const existing = map.get(id);
      if (!existing || (normalized.updatedAt || '') >= (existing.updatedAt || '')) {
        map.set(id, { ...existing, ...normalized });
      }
      imported++;
    }

    const merged = Array.from(map.values()).sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || '')).slice(0, 50);
    appState = replaceState({ drafts: merged, activeId: appState.activeId || merged[0]?.id || null });
    renderHistory();
    showToast(`Impor selesai. ${imported} draft diproses.`);
  } catch (err) {
    console.error(err);
    showToast('Gagal impor JSON: ' + (err?.message || 'format tidak valid'));
  }
}

// Clear Bot only cleans the conversation view (and always leaves the one
// example exchange). The INDRO draft, template, and pending questions stay.
function onClearChat() {
  seedExampleChat();
  renderChat();
  if (els.chatLog) els.chatLog.scrollTop = 0;
  if (hasContent(draft)) persistDraft(true);
  showToast('Percakapan dibersihkan. Ini contoh percakapannya.');
}

function onClearHistory() {
  if (!appState.drafts.length) { showToast('Riwayat sudah kosong.'); return; }
  if (!confirm('Hapus semua riwayat draft di browser ini?')) return;
  appState = clearHistory();
  draft.id = null;
  renderHistory();
  markUnsaved();
  showToast('Riwayat dihapus.');
}

async function onCopy() {
  const mode = getSelectedCopyMode();
  draft.copyMode = mode;
  const text = mode === 'utuh' ? formatIndroUtuh(draft.blocks) : formatIndroLabeled(draft.blocks);
  if (!text || !hasContent(draft)) {
    showToast('Belum ada isi prompt untuk disalin.');
    return;
  }
  try {
    await navigator.clipboard.writeText(text);
    showToast(mode === 'utuh' ? 'Prompt utuh tersalin.' : 'Prompt INDRO tersalin.');
  } catch {
    // fallback
    els.previewOutput.focus();
    els.previewOutput.select();
    const ok = document.execCommand('copy');
    showToast(ok ? (mode === 'utuh' ? 'Prompt utuh tersalin.' : 'Prompt INDRO tersalin.') : 'Gagal menyalin. Salin manual dari preview.');
  }
  persistDraft(true);
}

// ---------- Render ----------
function renderAll() {
  syncTemplateUI();
  renderFields();
  renderStatuses();
  renderPreview();
  renderChat();
  renderComposerState();
  renderHistory();
  syncClarifyBanner();
  syncStepState();
  applyMode(getCurrentMode(), false);
}

function syncTemplateUI() {
  const name = draft.templateName || (TEMPLATE_BY_ID[draft.templateId]?.name) || 'Umum';
  els.templateBadge.textContent = `Template: ${name}`;
  // Deliberately do NOT overwrite the Jenis Kebutuhan selector from the draft:
  // it defaults to Auto and only changes when the user picks a card/dropdown.
  // An auto-detected draft template still shows in the badge above.
  // update copy mode radios
  document.querySelectorAll('input[name="copyMode"]').forEach((r) => {
    r.checked = r.value === (draft.copyMode || 'indro');
  });
  syncTemplateCards();
}

function renderFields() {
  for (const field of BLOCK_FIELDS) {
    const el = els.fields[field];
    const val = draft.blocks[field] || '';
    if (el.value !== val) el.value = val;
  }
}

function renderStatuses() {
  let okCount = 0;
  for (const field of BLOCK_FIELDS) {
    const st = draft.status[field] || 'perlu_detail';
    const el = els.statuses[field];
    el.textContent = st === 'cukup' ? 'Cukup' : 'Perlu detail';
    el.className = 'status-badge ' + (st === 'cukup' ? 'ok' : 'needs');
    if (st === 'cukup') okCount += 1;
  }
  if (els.completenessPill) {
    els.completenessPill.textContent = `${okCount}/${BLOCK_FIELDS.length} blok cukup`;
    els.completenessPill.classList.toggle('is-complete', okCount === BLOCK_FIELDS.length);
  }
}

function renderPreview() {
  const mode = getSelectedCopyMode();
  els.previewOutput.value = getPreviewText(draft.blocks, mode);
  els.previewNote.textContent = mode === 'utuh' ? 'Mode: Prompt Utuh' : 'Mode: Berlabel INDRO';
}

function renderChat() {
  els.chatLog.innerHTML = '';
  for (const msg of draft.chat) {
    const div = document.createElement('div');
    div.className = `msg ${msg.role === 'user' ? 'user' : 'bot'}`;
    const label = document.createElement('span');
    label.className = 'msg-label';
    label.textContent = msg.role === 'user' ? 'Kamu' : 'INDRO Bot';
    div.appendChild(label);
    const body = document.createElement('div');
    body.className = 'msg-body';
    body.appendChild(renderMessageContent(msg.content));
    div.appendChild(body);
    els.chatLog.appendChild(div);
  }
  els.chatLog.scrollTop = els.chatLog.scrollHeight;
}

function renderMessageContent(text) {
  const frag = document.createDocumentFragment();
  const lines = String(text || '').split('\n');
  let listEl = null;
  const flushList = () => { if (listEl) { frag.appendChild(listEl); listEl = null; } };
  for (const raw of lines) {
    const line = raw.trimEnd();
    const m = line.match(/^\s*(?:\d+[).]|-)\s+(.*)$/);
    if (m) {
      if (!listEl) { listEl = document.createElement('ul'); listEl.style.margin = '6px 0 0 18px'; listEl.style.padding = '0'; }
      const li = document.createElement('li');
      li.innerHTML = inlineMd(m[1]);
      listEl.appendChild(li);
      continue;
    }
    flushList();
    if (!line.trim()) continue;
    const p = document.createElement('p');
    p.innerHTML = inlineMd(line);
    frag.appendChild(p);
  }
  flushList();
  if (!frag.childNodes.length) {
    const p = document.createElement('p');
    p.textContent = String(text || '');
    frag.appendChild(p);
  }
  return frag;
}

function inlineMd(s) {
  // escape first
  let out = escapeHtml(s);
  // bold **text**
  out = out.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  // inline code `x`
  out = out.replace(/`([^`]+)`/g, '<code>$1</code>');
  return out;
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderComposerState() {
  const clarifying = draft.phase === 'clarify' && draft.pendingQuestions.length > 0;
  els.composerLabel.textContent = clarifying ? 'Jawaban untuk ' + (labelFor(draft.pendingQuestions[0].field) || 'klarifikasi') : 'NARASI / KEBUTUHAN';
  els.generateBtn.innerHTML = clarifying ? 'Kirim Jawaban' : '<span aria-hidden="true">&#10022;</span> Buat Draft INDRO';
  els.skipQuestionsBtn.style.display = clarifying ? 'inline-flex' : 'none';
  els.exampleAnswerBtn.style.display = clarifying ? 'inline-flex' : 'none';
  els.narrativeInput.placeholder = clarifying
    ? 'Jawab singkat di sini. Bisa nomor (1. ..., 2. ...) atau langsung jawab bebas.'
    : 'Contoh: Saya mau bikin caption promosi kelas AI untuk UMKM pemilik warung, bahasanya sederhana, targetnya biar mau daftar.';
  els.composerHint.textContent = clarifying
    ? 'Tips: jawab singkat saja. Bisa format "1. ... 2. ..." atau klik "Isi contoh jawaban" lalu edit. Ctrl+Enter untuk mengirim.'
    : 'Tips: sebutkan tujuan, audiens, data/batasan, dan bentuk hasil yang diinginkan. Ctrl+Enter untuk membuat draft.';
  syncClarifyBanner();
}

function renderHistory() {
  const list = els.historyList;
  if (els.historyCount) els.historyCount.textContent = String(appState.drafts.length);
  list.innerHTML = '';
  if (!appState.drafts.length) {
    const empty = document.createElement('div');
    empty.className = 'history-empty';
    empty.textContent = 'Belum ada draft tersimpan. Draft akan tersimpan otomatis saat kamu membuat/memperbarui prompt.';
    list.appendChild(empty);
    return;
  }
  for (const item of appState.drafts) {
    const card = document.createElement('div');
    card.className = 'history-item' + (item.id === draft.id ? ' active' : '');

    const top = document.createElement('div');
    top.className = 'history-top';
    const titleWrap = document.createElement('div');
    const title = document.createElement('p');
    title.className = 'history-title';
    title.textContent = item.title || 'Draft INDRO';
    titleWrap.appendChild(title);
    const meta = document.createElement('p');
    meta.className = 'history-meta';
    meta.textContent = formatTime(item.updatedAt || item.createdAt);
    titleWrap.appendChild(meta);
    top.appendChild(titleWrap);
    card.appendChild(top);

    const badge = document.createElement('span');
    badge.className = 'history-template';
    badge.textContent = item.templateName || 'Umum';
    card.appendChild(badge);

    const actions = document.createElement('div');
    actions.className = 'history-actions';
    const loadBtn = document.createElement('button');
    loadBtn.type = 'button';
    loadBtn.className = 'btn btn-ghost btn-mini';
    loadBtn.textContent = 'Muat';
    loadBtn.addEventListener('click', () => loadDraftById(item.id));

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'btn btn-ghost btn-mini btn-danger-text';
    delBtn.textContent = 'Hapus';
    delBtn.addEventListener('click', () => onDeleteDraft(item.id));

    actions.appendChild(loadBtn);
    actions.appendChild(delBtn);
    card.appendChild(actions);
    list.appendChild(card);
  }
}

function loadDraftById(id) {
  const found = getDraft(appState, id);
  if (!found) return;
  draft = hydrateDraft(found);
  appState = setActive(appState, id);
  renderAll();
  showToast('Draft dimuat dari riwayat.');
}

function onDeleteDraft(id) {
  if (!confirm('Hapus draft ini dari riwayat?')) return;
  appState = deleteDraft(appState, id);
  if (draft.id === id) {
    draft.id = null;
    markUnsaved();
  }
  renderHistory();
  showToast('Draft dihapus.');
}

// ---------- UI helpers ----------
function getCurrentMode() {
  return 'wizard';
}

function applySavedTheme() {
  const saved = localStorage.getItem(UI.THEME_KEY);
  // Dark is the default for new users (no saved choice yet). The inline
  // bootstrap in index.html already applied it pre-paint; applying again
  // here (without persisting) keeps the toggle icon/aria-label in sync.
  // The choice is only written to storage once the user toggles.
  applyTheme(saved === 'light' ? 'light' : 'dark', false);
}

function applyTheme(theme, persist = true) {
  document.documentElement.setAttribute('data-theme', theme);
  const icon = els.themeToggle ? els.themeToggle.querySelector('.theme-icon') : null;
  if (icon) icon.textContent = theme === 'dark' ? String.fromCodePoint(0x2600) : String.fromCodePoint(0x263E);
  if (els.themeToggle) els.themeToggle.setAttribute('aria-label', theme === 'dark' ? 'Ganti tema terang' : 'Ganti tema gelap');
  if (persist) {
    try { localStorage.setItem(UI.THEME_KEY, theme); } catch { /* storage may be disabled */ }
  }
}

function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  applyTheme(current === 'dark' ? 'light' : 'dark', true);
}

function applySavedMode() {
  // Any previously saved lengkap/cepat choice is intentionally discarded.
  applyMode('wizard', false);
}

function maxQuestions() {
  return 1;
}

function setBlockOpen(field, open) {
  const t = els.toggles[field];
  const b = els.bodies[field];
  if (!t || !b) return;
  t.setAttribute('aria-expanded', String(open));
  b.hidden = !open;
}

function syncWizardPanel() {
  if (!els.draftPanel) return;
  els.draftPanel.setAttribute('hidden-panel', String(!hasMeaningfulDraft()));
}

function applyMode() {
  document.body.classList.remove('mode-cepat');
  document.body.classList.add('mode-wizard');
  try { localStorage.setItem(UI.MODE_KEY, 'wizard'); } catch { /* ignore */ }
  syncWizardPanel();
  syncStepState();
}

function toggleBlock(field) {
  const t = els.toggles[field];
  const b = els.bodies[field];
  if (!t || !b) return;
  const willOpen = t.getAttribute('aria-expanded') !== 'true';
  t.setAttribute('aria-expanded', String(willOpen));
  b.hidden = !willOpen;
}

function setAllBlocksOpen(open) {
  for (const field of BLOCK_FIELDS) {
    const t = els.toggles[field];
    const b = els.bodies[field];
    if (!t || !b) continue;
    t.setAttribute('aria-expanded', String(open));
    b.hidden = !open;
  }
}

function syncClarifyBanner() {
  if (!els.clarifyBanner) return;
  const clarifying = draft.phase === 'clarify' && draft.pendingQuestions.length > 0;
  els.clarifyBanner.style.display = clarifying ? 'flex' : 'none';
  if (!clarifying) return;
  const fields = draft.pendingQuestions.map((q) => labelFor(q.field)).filter(Boolean);
  const focus = fields.slice(0, 2).join(' dan ');
  const wizardPrefix = 'Cak IP \u2014 ';
  els.clarifyBannerTitle.textContent = wizardPrefix + 'Butuh ' + draft.pendingQuestions.length + ' info singkat' + (focus ? ' (' + focus + ')' : '');
  els.clarifyBannerText.textContent = draft.pendingQuestions[0]?.question || 'Jawab singkat pertanyaan di bawah supaya prompt lebih pas.';
}

function syncStepState() {
  const hasDraft = hasMeaningfulDraft();
  if (els.mobileCopyBar) els.mobileCopyBar.classList.toggle('show', hasDraft);
  document.body.classList.toggle('has-mobile-copy', hasDraft);
  const ready = hasDraft && draft.phase !== 'clarify';
  const items = document.querySelectorAll('.step-item');
  items.forEach((el) => {
    const step = Number(el.getAttribute('data-step'));
    el.classList.remove('active', 'done');
    if (step === 1) {
      if (!hasDraft) el.classList.add('active');
      else el.classList.add('done');
    } else if (step === 2) {
      if (hasDraft && draft.phase === 'clarify') el.classList.add('active');
      else if (ready) el.classList.add('done');
    } else if (step === 3) {
      if (ready) el.classList.add('active');
    }
  });
}

// ---------- Helpers ----------
function pushBotMessage(...parts) {
  const content = parts.filter(Boolean).join('\n\n');
  draft.chat.push({ role: 'bot', content, at: new Date().toISOString() });
  trimChat();
}
function pushUserMessage(content) {
  draft.chat.push({ role: 'user', content, at: new Date().toISOString() });
  trimChat();
}
function trimChat() {
  if (draft.chat.length > 40) draft.chat = draft.chat.slice(-40);
}

function getSelectedCopyMode() {
  const checked = document.querySelector('input[name="copyMode"]:checked');
  return checked ? checked.value : (draft.copyMode || 'indro');
}

function hasContent(d) {
  return Boolean((d.sourceNarrative && d.sourceNarrative.trim()) || BLOCK_FIELDS.some((f) => (d.blocks[f] || '').trim()));
}

// A draft counts as "started" only once the user wrote something real.
// Template defaults alone (role/output prefilled on card click) must not
// create history entries, advance the step bar, or reveal the wizard panel.
function hasMeaningfulDraft() {
  return Boolean(
    (draft.sourceNarrative && draft.sourceNarrative.trim()) ||
    (draft.blocks.instruction || '').trim() ||
    (draft.blocks.narrative || '').trim() ||
    (draft.blocks.data || '').trim()
  );
}

function markUnsaved() {
  els.saveState.textContent = 'Perubahan belum disimpan';
  els.saveState.classList.remove('saved');
}

function markSaved() {
  els.saveState.textContent = 'Tersimpan lokal';
  els.saveState.classList.add('saved');
}

function scheduleAutoSave() {
  clearTimeout(autoSaveTimer);
  autoSaveTimer = setTimeout(() => {
    if (hasContent(draft)) persistDraft(false);
  }, 700);
}

function persistDraft(showState) {
  if (!hasContent(draft)) return;
  draft.updatedAt = new Date().toISOString();
  if (!draft.createdAt) draft.createdAt = draft.updatedAt;
  const res = saveDraft(appState, {
    id: draft.id,
    createdAt: draft.createdAt,
    updatedAt: draft.updatedAt,
    templateId: draft.templateId,
    templateName: draft.templateName,
    sourceNarrative: draft.sourceNarrative,
    blocks: draft.blocks,
    status: draft.status,
    chat: draft.chat,
    pendingQuestions: draft.pendingQuestions,
    copyMode: getSelectedCopyMode(),
  });
  appState = res.state;
  draft.id = res.draft.id;
  draft.createdAt = res.draft.createdAt;
  markSaved();
  renderHistory();
}

let toastTimer = null;
function showToast(message) {
  els.toast.textContent = message;
  els.toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => els.toast.classList.remove('show'), 1800);
}

// ---------- Start ----------
init();
