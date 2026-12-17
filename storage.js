const STORAGE_KEY = 'indro_prompt_builder_v1';
const MAX_HISTORY = 30;

function safeParse(json, fallback) {
  try { return JSON.parse(json); } catch { return fallback; }
}

function uid() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  return 'id_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
}

export function loadState() {
  if (typeof localStorage === 'undefined') return { drafts: [], activeId: null };
  const raw = localStorage.getItem(STORAGE_KEY);
  const parsed = safeParse(raw, null);
  if (!parsed || typeof parsed !== 'object') return { drafts: [], activeId: null };
  return {
    drafts: Array.isArray(parsed.drafts) ? parsed.drafts : [],
    activeId: parsed.activeId || null,
  };
}

function persist(state) {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify({
    drafts: (state.drafts || []).slice(0, MAX_HISTORY),
    activeId: state.activeId || null,
  }));
}

export function saveDraft(state, draft) {
  const now = new Date().toISOString();
  const drafts = Array.isArray(state.drafts) ? [...state.drafts] : [];
  const id = draft.id || uid();
  const existingIdx = drafts.findIndex((d) => d.id === id);
  const entry = {
    id,
    createdAt: draft.createdAt || (existingIdx >= 0 ? drafts[existingIdx].createdAt : now) || now,
    updatedAt: now,
    templateId: draft.templateId || 'umum',
    templateName: draft.templateName || 'Umum',
    sourceNarrative: draft.sourceNarrative || '',
    blocks: {
      instruction: draft.blocks?.instruction || '',
      narrative: draft.blocks?.narrative || '',
      data: draft.blocks?.data || '',
      role: draft.blocks?.role || '',
      output: draft.blocks?.output || '',
    },
    status: draft.status || {},
    chat: Array.isArray(draft.chat) ? draft.chat.slice(-30) : [],
    pendingQuestions: Array.isArray(draft.pendingQuestions) ? draft.pendingQuestions : [],
    copyMode: draft.copyMode === 'utuh' ? 'utuh' : 'indro',
    title: makeTitle(draft),
  };
  if (existingIdx >= 0) drafts[existingIdx] = entry;
  else drafts.unshift(entry);
  drafts.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
  const next = { drafts: drafts.slice(0, MAX_HISTORY), activeId: id };
  persist(next);
  return { state: next, draft: entry };
}

export function deleteDraft(state, id) {
  const drafts = (state.drafts || []).filter((d) => d.id !== id);
  const activeId = state.activeId === id ? (drafts[0]?.id || null) : state.activeId;
  const next = { drafts, activeId };
  persist(next);
  return next;
}

export function clearHistory() {
  const next = { drafts: [], activeId: null };
  persist(next);
  return next;
}

export function replaceState(state) {
  const next = {
    drafts: (state?.drafts || []).slice(0, MAX_HISTORY),
    activeId: state?.activeId || null,
  };
  persist(next);
  return next;
}

export function getDraft(state, id) {
  return (state.drafts || []).find((d) => d.id === id) || null;
}

export function setActive(state, id) {
  const next = { ...state, activeId: id };
  persist(next);
  return next;
}

export function makeTitle(draft) {
  const base = cleanOneLine(draft?.blocks?.instruction || draft?.sourceNarrative || 'Draft INDRO');
  const short = base.length > 48 ? base.slice(0, 48).trim() + '…' : base;
  return short || 'Draft INDRO';
}

function cleanOneLine(s) {
  return String(s || '').replace(/\s+/g, ' ').trim();
}

export function formatTime(iso) {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleString('id-ID', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}
