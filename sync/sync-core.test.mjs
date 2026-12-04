import test from 'node:test';
import assert from 'node:assert/strict';
import { decideSync, snapshotHash, stableStringify } from './sync-core.js';
import { appendAgentNote, isAgentNote, mergeAgentEntry, mergeNotesByDay, resolveAgentCategory, selectNotesByDay } from './agent-notes.js';

test('stableStringify ignores object key order', () => {
  assert.equal(stableStringify({ b: 2, a: { d: 4, c: 3 } }), stableStringify({ a: { c: 3, d: 4 }, b: 2 }));
});

test('an Agent request is idempotent and preserves neighboring notes', () => {
  const date = '2026-12-03';
  const existing = { id:'existing', title:'旧笔记' };
  const note = { id:'agent-458ec6c3-cbff-48ba-99dd-8be801a89b6d', title:'新笔记', content:'Markdown' };
  const notes = { subject:{ [date]:[existing] } };
  assert.equal(appendAgentNote(notes, 'subject', date, note).added, true);
  assert.equal(appendAgentNote(notes, 'subject', '2026-12-04', note).date, date);
  assert.throws(() => appendAgentNote(notes, 'subject', date, { ...note, content:'其他内容' }),
    { code:'REQUEST_CONFLICT' });
  assert.deepEqual(notes.subject[date], [existing, note]);
});

test('Drive sync can transfer Agent notes without including local notes of a custom subject', () => {
  const date = '2026-12-03';
  const local = { id:'local', content:'本机笔记' };
  const agent = { id:'agent-458ec6c3-cbff-48ba-99dd-8be801a89b6d', content:'Agent 笔记' };
  const days = { [date]:[local, agent] };
  const cloud = selectNotesByDay(days, isAgentNote);
  assert.deepEqual(cloud, { [date]:[agent] });
  assert.deepEqual(mergeNotesByDay({ [date]:[local] }, cloud), days);
});

test('Agent import carries the category and original image into the Drive snapshot once', () => {
  const category = { id:'existing-category', name:'已有分类' };
  const previous = { id:'existing', title:'旧笔记', categoryId:category.id };
  const date = '2026-12-03';
  const snapshot = {
    data:{ notes:{ subject:{ [date]:[previous] } }, noteCategories:{ subject:[category] }, tasks:[{ id:'task' }] },
    images:{ old:'previous content' }, album:{ backgrounds:['old'] }
  };
  const image = 'data:image/png;base64,AAECAw==';
  const entry = {
    subjectId:'subject', date,
    category:resolveAgentCategory('分类', 'request', [], snapshot.data.noteCategories.subject),
    note:{ id:'agent-request', title:'新笔记', content:'\n![](idb:new)\n', categoryId:'agent-category-request' },
    images:{ new:image }
  };
  assert.equal(mergeAgentEntry(snapshot, entry).changed, true);
  assert.equal(mergeAgentEntry(snapshot, { ...entry, date:'2026-12-04' }).changed, false);
  assert.deepEqual(snapshot.data.notes.subject, { [date]:[previous, entry.note] });
  assert.deepEqual(snapshot.data.noteCategories.subject, [category, entry.category]);
  assert.deepEqual(snapshot.images, { old:'previous content', new:image });
  assert.deepEqual(snapshot.album.backgrounds, ['old']);
  assert.deepEqual(snapshot.data.tasks, [{ id:'task' }]);
  assert.throws(() => mergeAgentEntry(snapshot, { ...entry, images:{ new:'different' } }), { code:'IMAGE_CONFLICT' });
  assert.throws(() => resolveAgentCategory(category.name, 'request', [category], [{ ...category, id:'other' }]),
    { code:'CATEGORY_CONFLICT' });
});

test('snapshotHash is deterministic', async () => {
  assert.equal(await snapshotHash({ notes: { b: 2, a: 1 } }), await snapshotHash({ notes: { a: 1, b: 2 } }));
});

test('snapshotHash detects task and substep completion changes', async () => {
  const pending = { data: { tasks: [{ id: 'task-1', done: false, steps: [{ id: 'step-1', done: false }] }] } };
  const completedTask = { data: { tasks: [{ id: 'task-1', done: true, steps: [{ id: 'step-1', done: false }] }] } };
  const completedStep = { data: { tasks: [{ id: 'task-1', done: false, steps: [{ id: 'step-1', done: true }] }] } };
  assert.notEqual(await snapshotHash(pending), await snapshotHash(completedTask));
  assert.notEqual(await snapshotHash(pending), await snapshotHash(completedStep));
});

test('decideSync protects first connection and concurrent edits', () => {
  assert.equal(decideSync({ remoteEtag: '', lastEtag: '', localHash: 'a', lastLocalHash: '' }), 'upload');
  assert.equal(decideSync({ remoteEtag: 'r1', lastEtag: '', localHash: 'a', lastLocalHash: '' }), 'conflict');
  assert.equal(decideSync({ remoteEtag: 'r1', lastEtag: 'r1', localHash: 'b', lastLocalHash: 'a' }), 'upload');
  assert.equal(decideSync({ remoteEtag: 'r2', lastEtag: 'r1', localHash: 'a', lastLocalHash: 'a' }), 'pull');
  assert.equal(decideSync({ remoteEtag: 'r2', lastEtag: 'r1', localHash: 'b', lastLocalHash: 'a' }), 'conflict');
});
