import { createHash, randomUUID } from 'node:crypto';
import { mkdir, readFile, realpath, rename, rm, stat, writeFile } from 'node:fs/promises';
import { basename, dirname, extname, join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { AGENT_IMAGE_TYPES, MAX_AGENT_REQUEST_BYTES, agentNoteError, validRequestId } from '../sync/agent-notes.js';

const inbox = new URL('../space-agent-inbox/', import.meta.url);
const waitMs = 90000;
const obsidianImage = /!\[\[([^\[\]\r\n|]+)\]\]/g;

async function attachOriginalImages(content, folder) {
  const directory = await realpath(folder);
  const images = {};
  const substitutions = new Map();
  let total = 0;
  for (const [, filename] of content.matchAll(obsidianImage)) {
    if (substitutions.has(filename)) continue;
    const extension = extname(filename).slice(1).toLowerCase();
    if (filename !== basename(filename) || filename.includes(':') || !Object.hasOwn(AGENT_IMAGE_TYPES, extension)) {
      throw agentNoteError('INVALID_IMAGES', `需要受支持的图片文件名：${filename}`);
    }
    const path = await realpath(join(directory, filename));
    const info = await stat(path);
    if (dirname(path) !== directory || !info.isFile() || (total += info.size) > 8 * 1024 * 1024) {
      throw agentNoteError('INVALID_IMAGES', '原图必须位于指定的目录中，单篇原图合计最多 8 MiB。');
    }
    const bytes = await readFile(path);
    const key = 'agent-image-' + createHash('sha256').update(bytes).digest('hex');
    images[key] = `data:image/${AGENT_IMAGE_TYPES[extension]};base64,${bytes.toString('base64')}`;
    substitutions.set(filename, `![](idb:${key})`);
  }
  return { content:content.replace(obsidianImage, (_, filename) => substitutions.get(filename)), images };
}

async function readReceipt(path, id) {
  let result;
  try { result = JSON.parse(await readFile(path, 'utf8')); } catch (error) {
    // Chromium can create a zero-byte placeholder before closing the writer.
    if (error.code === 'ENOENT' || error instanceof SyntaxError) return null;
    throw error;
  }
  if (result?.id !== id || typeof result.ok !== 'boolean') {
    throw agentNoteError('INVALID_RECEIPT', '回执格式不正确。');
  }
  return result;
}

async function run() {
  const { positionals, values } = parseArgs({ allowPositionals:true, options:{
    subject:{ type:'string' }, title:{ type:'string' }, file:{ type:'string' }, id:{ type:'string' },
    category:{ type:'string' }, 'image-dir':{ type:'string' }
  } });
  const [action] = positionals;
  const id = values.id ?? randomUUID();
  if (positionals.length !== 1 || !['setup', 'status', 'subjects', 'append'].includes(action) || !validRequestId(id)) {
    throw agentNoteError('USAGE', '用法：node scripts/agent-notes.mjs setup | status | subjects | append --subject ID --title 标题 --file 路径 [--category 分类] [--image-dir 原图目录] [--id 请求UUID]');
  }
  await mkdir(inbox, { recursive:true });
  if (action === 'setup') return { ok:true, directory:fileURLToPath(inbox) };
  const createdAt = Date.now();
  const request = { id, action, createdAt, expiresAt:createdAt + waitMs };
  if (action === 'append') {
    if (!values.subject || !values.file) throw agentNoteError('USAGE', 'append 需要 --subject 和 --file。');
    const original = (await readFile(values.file, 'utf8')).replace(/^\uFEFF/, '');
    const withImages = values['image-dir'] ? await attachOriginalImages(original, values['image-dir']) : { content:original };
    Object.assign(request, { subjectId:values.subject, title:values.title ?? '', category:values.category, ...withImages });
    if (values.category === undefined && !values['image-dir']) request.content = original.trim();
    if (!(request.title.trim() || request.content.trim()) || request.title.length > 240 || request.content.length > 64000) {
      throw agentNoteError('INVALID_REQUEST', '笔记不能为空，标题最多 240 字符，正文最多 64000 字符。');
    }
  }
  const json = JSON.stringify(request);
  if (Buffer.byteLength(json) > MAX_AGENT_REQUEST_BYTES) throw agentNoteError('INVALID_REQUEST', '笔记请求超过 12 MiB。');
  const pending = new URL(`request-${id}.json`, inbox);
  const receipt = new URL(`result-${id}.json`, inbox);
  const previous = await readReceipt(receipt, id);
  if (previous) {
    await rm(pending, { force:true });
    await rm(receipt, { force:true });
    return previous;
  }
  const draft = new URL(`${randomUUID()}.tmp`, inbox);
  try {
    await writeFile(draft, json, { flag:'wx' });
    await rename(draft, pending);
  } finally { await rm(draft, { force:true }); }
  try {
    while (Date.now() < request.expiresAt) {
      const result = await readReceipt(receipt, id);
      if (result) {
        await rm(pending, { force:true });
        await rm(receipt, { force:true });
        return result;
      }
      await delay(500);
    }
    return {
      id, ok:false, code:'NO_RECEIPT',
      message:'未收到保存回执。检查 Space 是否已开启收件。同一份笔记重试时请使用本请求 ID。'
    };
  } finally { await rm(pending, { force:true }); }
}

try {
  const result = await run();
  console.log(JSON.stringify(result));
  if (!result.ok) process.exitCode = 1;
} catch (error) {
  console.log(JSON.stringify({ ok:false, code:error.code || 'LOCAL_ERROR', message:error.message }));
  process.exitCode = 1;
}
