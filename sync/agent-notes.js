const UUID = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/;
export const validRequestId = id => typeof id === 'string' && UUID.test(id);
export const MAX_AGENT_REQUEST_BYTES = 12 * 1024 * 1024;
export const AGENT_IMAGE_TYPES = Object.freeze({
  png:'png', jpg:'jpeg', jpeg:'jpeg', webp:'webp', gif:'gif'
});
export const isAgentNote = note => typeof note?.id === 'string' &&
  note.id.startsWith('agent-') && validRequestId(note.id.slice(6));

export function agentNoteError(code, message) {
  return Object.assign(new Error(message), { code });
}

export function appendAgentNote(notes, subjectId, date, note) {
  for (const [id, days] of Object.entries(notes)) {
    for (const [day, entries] of Object.entries(days)) {
      const existing = entries.find(entry => entry.id === note.id);
      if (!existing) continue;
      if (id === subjectId && existing.title === note.title && existing.content === note.content &&
          (existing.categoryId || '') === (note.categoryId || '')) {
        return { date:day, added:false, note:existing };
      }
      throw agentNoteError('REQUEST_CONFLICT', '这个请求 ID 已用于另一份笔记。');
    }
  }
  const days = notes[subjectId] ||= {};
  (days[date] ||= []).push(note);
  return { date, added:true, note };
}

export function resolveAgentCategory(name, id, local, remote) {
  if (!name) return undefined;
  const localMatch = local.find(category => category.name === name);
  const remoteMatch = remote.find(category => category.name === name);
  const category = remoteMatch || localMatch || { id:'agent-category-' + id, name };
  if ([localMatch, remoteMatch].some(match => match && match.id !== category.id) ||
      [...local, ...remote].some(item => item.id === category.id && item.name !== name)) {
    throw agentNoteError('CATEGORY_CONFLICT', '本机和 Drive 的同名分类不一致，请先核对分类同步。');
  }
  return category;
}

export function mergeAgentEntry(snapshot, { subjectId, date, note, category, images }) {
  for (const [key, value] of Object.entries(images)) {
    if (Object.hasOwn(snapshot.images || {}, key) && snapshot.images[key] !== value) {
      throw agentNoteError('IMAGE_CONFLICT', '已有图片和请求中的图片使用了同一个 ID。');
    }
  }
  const list = snapshot.data.noteCategories?.[subjectId] || [];
  if (category && list.some(item => item.id === category.id && item.name !== category.name)) {
    throw agentNoteError('CATEGORY_CONFLICT', '笔记分类在保存期间已被更改。');
  }
  const saved = appendAgentNote(snapshot.data.notes ||= {}, subjectId, date, note);
  const categoryAdded = category && !list.some(item => item.id === category.id);
  const imagesAdded = Object.keys(images).some(key => !Object.hasOwn(snapshot.images || {}, key));
  if (categoryAdded) (snapshot.data.noteCategories ||= {})[subjectId] = [...list, category];
  if (imagesAdded) Object.assign(snapshot.images ||= {}, images);
  return { ...saved, changed:saved.added || categoryAdded || imagesAdded };
}

export function selectNotesByDay(days, predicate) {
  return Object.fromEntries(Object.entries(days || {}).map(([date, notes]) => [date, notes.filter(predicate)])
    .filter(([, notes]) => notes.length));
}

export function mergeNotesByDay(existing, incoming) {
  const result = { ...existing };
  for (const [date, notes] of Object.entries(incoming || {})) {
    const entries = new Map((result[date] || []).map(note => [note.id, note]));
    for (const note of notes) entries.set(note.id, note);
    result[date] = Array.from(entries.values());
  }
  return result;
}
