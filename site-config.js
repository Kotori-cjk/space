export const SITE_CONFIG = Object.freeze({
  homepageUrl: 'https://kotori-cjk.github.io/',
  spaceUrl: 'https://kotori-cjk.github.io/space/',
  reciteUrl: 'https://kotori-cjk.github.io/recite/',
  trainingUrl: 'https://seika-dsa-training.workspace-730541.chatgpt.site/'
});

export const LOCAL_STUDY_BASE = 'http://127.0.0.1:8000/';
export const PRIVATE_STUDY_URL_KEY = 'kotori-seika-private-study-url';
const spaceRoot = new URL('./', import.meta.url);
const spaceRoots = [spaceRoot, new URL(SITE_CONFIG.spaceUrl)];

export function spaceRoomUrl(room) {
  const url = new URL(spaceRoot);
  if (room) url.searchParams.set('room', room);
  return url.href;
}

export function spaceRelativePath(url) {
  const root = spaceRoots.find(base => url.origin === base.origin &&
    (url.pathname.startsWith(base.pathname) || url.pathname === base.pathname.slice(0, -1)));
  return root ? url.pathname.slice(root.pathname.length) : null;
}

export function onlineTrainingUrl(url) {
  if (globalThis.SPACE_PUBLIC !== true || url.hash) return '';
  const localPath = url.origin === new URL(LOCAL_STUDY_BASE).origin ? url.pathname.slice(1) : null;
  const path = spaceRelativePath(url) ?? localPath;
  return /^(cs-learning\/?|cs-learning\/index\.html)$/.test(path || '')
    ? new URL(url.search || './', SITE_CONFIG.trainingUrl).href : '';
}

export function subjectCardUrl(href, privateBase) {
  if (!href) return '';
  const url = new URL(href);
  const training = onlineTrainingUrl(url);
  if (training) return training;
  const path = spaceRelativePath(url);
  if (path === '' || path === 'index.html') return '';
  const privateDirectory = /^(algorithm|cs-learning|ai-recite)(\/|$)/.exec(path || '');
  if (!privateDirectory) return href;
  const target = privateDirectory[2] ? path : path + '/';
  return new URL(target + url.search + url.hash, privateBase).href;
}

export function parsePrivateStudyBase(value) {
  try {
    const url = new URL(value);
    const loopback = ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname);
    if (url.protocol !== 'https:' && !(url.protocol === 'http:' && loopback)) return '';
    if (url.username || url.password || url.search || url.hash || url.origin === spaceRoot.origin) return '';
    if (!url.pathname.endsWith('/')) url.pathname += '/';
    return url.href;
  } catch {
    return '';
  }
}

export function savedPrivateStudyBase() {
  try { return parsePrivateStudyBase(localStorage.getItem(PRIVATE_STUDY_URL_KEY)); }
  catch { return ''; }
}
