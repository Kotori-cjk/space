const UUID = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/;
export const validRequestId = id => typeof id === 'string' && UUID.test(id);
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
      if (id === subjectId && existing.title === note.title && existing.content === note.content) {
        return { date:day, added:false, note:existing };
      }
      throw agentNoteError('REQUEST_CONFLICT', '这个请求 ID 已用于另一份笔记。');
    }
  }
  const days = notes[subjectId] ||= {};
  (days[date] ||= []).push(note);
  return { date, added:true, note };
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
