import { MAX_AGENT_REQUEST_BYTES, agentNoteError, validRequestId } from './agent-notes.js?v=2';

const INBOX = 'space-agent-inbox';
async function readRequest(handle, id) {
  const file = await handle.getFile();
  if (file.size > MAX_AGENT_REQUEST_BYTES) throw agentNoteError('INVALID_REQUEST', '笔记请求超过 12 MiB。');
  let request;
  try { request = JSON.parse(await file.text()); } catch {
    throw agentNoteError('INVALID_REQUEST', '笔记请求必须是 JSON。');
  }
  if (request?.id !== id || !Number.isSafeInteger(request.createdAt) ||
      !Number.isSafeInteger(request.expiresAt) || request.expiresAt <= Date.now() ||
      request.createdAt > Date.now() + 10000 || request.expiresAt - request.createdAt > 300000) {
    throw agentNoteError('INVALID_REQUEST', '请求无效或已过期。');
  }
  return request;
}

async function processRequest(request, handlers) {
  if (request.action === 'subjects') return { subjects:handlers.subjects() };
  if (request.action === 'status') {
    handlers.requireConnection();
    return { connected:true, protocol:2 };
  }
  const { subjectId, title, content, category = '', images = {} } = request;
  if (request.action !== 'append' || typeof subjectId !== 'string' || typeof title !== 'string' ||
      typeof content !== 'string' || !(title.trim() || content.trim()) || title.length > 240 ||
      content.length > 64000 || typeof category !== 'string' || category.length > 60 ||
      category.trim() === '未分类' || !images || typeof images !== 'object' || Array.isArray(images)) {
    throw agentNoteError('INVALID_REQUEST', '请提供有效的学科 ID、标题和 Markdown 正文。');
  }
  const refs = new Set([...content.matchAll(/\(idb:(agent-image-[a-f0-9]{64})\)/g)].map(match => match[1]));
  if (refs.size !== Object.keys(images).length || Object.entries(images).some(([key, value]) =>
    !refs.has(key) || typeof value !== 'string' ||
    !/^data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+={0,2}$/.test(value))) {
    throw agentNoteError('INVALID_IMAGES', '请提交正文引用的原图，支持 PNG、JPEG、WebP 和 GIF。');
  }
  return handlers.append({ ...request, title:title.trim(), category:category.trim(), images });
}

async function resultExists(directory, name) {
  try {
    await directory.getFileHandle(name);
    return true;
  } catch (error) {
    if (error.name === 'NotFoundError') return false;
    throw error;
  }
}

export function setupAgentNotes(handlers) {
  const button = document.getElementById('agent-notes-toggle');
  const status = document.getElementById('agent-notes-status');
  let directory, timer, reading = false;

  function stop(message) {
    clearTimeout(timer);
    directory = undefined;
    button.textContent = '选择 Agent 收件目录';
    status.textContent = message;
  }

  async function poll() {
    const current = directory;
    if (!current || reading) return;
    reading = true;
    try {
      await navigator.locks.request('space-agent-inbox', { ifAvailable:true }, async lock => {
        if (!lock) return;
        for await (const [name, handle] of current.entries()) {
          if (directory !== current) break;
          const id = name.startsWith('request-') && name.endsWith('.json') ? name.slice(8, -5) : '';
          if (!validRequestId(id) || handle.kind !== 'file') continue;
          const receiptName = 'result-' + id + '.json';
          if (await resultExists(current, receiptName)) continue;
          let result;
          try {
            const request = await readRequest(handle, id);
            if (directory !== current) break;
            result = { id, ok:true, ...await processRequest(request, handlers) };
          } catch (error) {
            result = { id, ok:false, code:error.code || 'DRIVE_FAILED', message:error.message };
          }
          const receipt = await current.getFileHandle(receiptName, { create:true });
          const stream = await receipt.createWritable();
          await stream.write(JSON.stringify(result) + '\n');
          await stream.close();
          status.textContent = result.ok ? 'Agent 收件已开启。' : result.message;
        }
      });
    } catch {
      if (directory === current) stop('收件目录已无法访问，请重新选择。');
    } finally {
      reading = false;
      if (directory) timer = setTimeout(poll, 1500);
    }
  }

  button.addEventListener('click', async () => {
    if (directory) { stop('Agent 收件已关闭。'); return; }
    if (!window.showDirectoryPicker || !navigator.locks) {
      status.textContent = '请用桌面版 Chrome 或 Edge 打开 Space。';
      return;
    }
    try {
      const selected = await window.showDirectoryPicker({ id:'space-agent-inbox', mode:'readwrite' });
      if (selected.name !== INBOX) {
        status.textContent = '请选择项目里的 space-agent-inbox 目录。';
        return;
      }
      directory = selected;
      button.textContent = '关闭 Agent 收件';
      status.textContent = 'Agent 收件已开启。';
      void poll();
    } catch (error) {
      if (error.name !== 'AbortError') status.textContent = '无法打开 Agent 收件目录。';
    }
  });
}
