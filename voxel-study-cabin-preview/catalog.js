import { findStudySubject, LEGACY_SUBJECTS, resourceUrl } from '../subjects.js?v=5';
import {
  SITE_CONFIG, LOCAL_STUDY_BASE, onlineTrainingUrl, savedPrivateStudyBase, spaceRoomUrl, spaceRelativePath, subjectCardUrl
} from '../site-config.js?v=dsa-online-1';

const space = new URL('../', import.meta.url);
const privateSpace = globalThis.SPACE_PUBLIC !== true;
const loopback = privateSpace && ['127.0.0.1', 'localhost', '[::1]'].includes(space.hostname);
const studyBase = privateSpace ? space.href : savedPrivateStudyBase() || LOCAL_STUDY_BASE;
const training = onlineTrainingUrl(new URL('cs-learning/', space));

const roomDecor = {
  'math-ode': ['数', 'b3c17f', '778057', '68784d', '方程书桌'],
  'physics-mech': ['理', 'e9ab70', '87624c', '8b513c', '力学工作台'],
  'physics-general': ['普', 'a3c4dc', '5d7b8d', '496d82', '实验书桌'],
  'cs-ics': ['ICS', '86c2a2', '63796b', '4c6b55', '计算机工作台'],
  'cs-dsa': ['数算', 'e9a579', '93634f', '945039', '图论书桌'],
  'ai-cv': ['CV', 'c5aceb', '786687', '77547b', '视觉工作台'],
  research: ['科研', 'd8adc7', '81657d', '744662', '研究书桌']
};

const localCourses = {
  'cs-ics': [['ICS 章节目录', 'cs-learning/#ics'], ['位思维 Lab', 'cs-learning/ics/chapter-02/bit-thinking-lab/']],
  'cs-dsa': [['数算训练', 'cs-learning/'], ['数算逐课目录', 'cs-learning/dsa/']]
};

export const ROOMS = LEGACY_SUBJECTS.map(({ id, name, category }, index) => {
  const [short, accent, paint, door, object] = roomDecor[id];
  return {
    id, name, category, short, accent, paint, door, object,
    side: index % 2 === 0 ? -1 : 1,
    z: -9.15 - Math.floor(index / 2) * 5.15,
    local: localCourses[id] || []
  };
});

export const PROJECTS = [
  { id: 'recite', title: '课程背诵', accent: 'c5ae83', door: '775344', match: /课程背诵|\/recite\/?(?:[?#]|$)/i, fallback: SITE_CONFIG.reciteUrl },
  { id: 'cs-learning', title: '数算训练', accent: '99b6a2', door: '4a6658', match: /cs[\s-]*learning|数算训练/i,
    fallback: training || new URL('cs-learning/', studyBase).href },
  { id: 'luogu', title: '洛谷学习计划', accent: '97bbc4', door: '4c6572', match: /洛谷学习计划|luogu-journey/i,
    fallback: new URL('../luogu-journey/', SITE_CONFIG.spaceUrl).href }
];

async function readCatalog() {
  // The standard library opener initializes and migrates catalogs. Here even opening an
  // empty origin must leave it empty. Only read the existing material catalog record.
  const name = 'kotori-seika-images';
  if (typeof indexedDB.databases !== 'function' ||
      !(await indexedDB.databases()).some(database => database.name === name)) return null;
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(name);
    request.onupgradeneeded = () => request.transaction.abort();
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      try {
        if (!db.objectStoreNames.contains('materials')) return resolve(null);
        const read = db.transaction('materials', 'readonly').objectStore('materials').get('catalog');
        read.onsuccess = () => resolve(read.result);
        read.onerror = () => reject(read.error);
      } catch (error) {
        reject(error);
      } finally {
        db.close();
      }
    };
  });
}

function configuredUrl(raw, localOnly = false) {
  const href = resourceUrl(raw);
  if (!href) return '';
  const url = new URL(href);
  const trainingUrl = onlineTrainingUrl(url);
  if (trainingUrl) return trainingUrl;
  const path = spaceRelativePath(url);
  const privatePage = /^(algorithm|cs-learning|ai-recite)(\/|$)/.test(path || '');
  if (localOnly || privatePage) {
    if (!loopback) return '';
    if (path !== null) return new URL('./' + path + url.search + url.hash, space).href;
    if (url.origin !== space.origin) return '';
  }
  return href;
}

async function availableLocal(title, path) {
  const trainingUrl = onlineTrainingUrl(new URL(path, space));
  if (trainingUrl) return [title, trainingUrl];
  if (!loopback) return null;
  const url = new URL(path, space);
  try {
    const response = await fetch(url, { method: 'HEAD', credentials: 'omit' });
    return response.ok && (response.headers.get('content-type') || '').includes('text/html') ? [title, url.href] : null;
  } catch {
    return null;
  }
}

export function loadResources() {
  return readCatalog().catch(() => null).then(async catalog => {
    const subjects = Array.isArray(catalog?.subjects) ? catalog.subjects : LEGACY_SUBJECTS;
    const projects = Array.isArray(catalog?.projectLinks) ? catalog.projectLinks : [];
    const roomLinks = await Promise.all(ROOMS.map(async room => {
      const subject = findStudySubject(subjects, room.id);
      const name = subject?.name || room.name;
      const own = subject ? [
        [name, subjectCardUrl(resourceUrl(subject.url), studyBase)],
        ...(subject.pages || []).map(page => [page.title, configuredUrl(page.url)])
      ] : [];
      const local = (await Promise.all(room.local.map(([title, path]) => availableLocal(title, path)))).filter(Boolean);
      const unique = new Map();
      for (const [title, url] of [...own, ...local, [`打开 Space 的「${name}」`, spaceRoomUrl(room.id)]]) {
        if (title && url && !unique.has(url)) unique.set(url, title);
      }
      return [room.id, { subject: name, links: [...unique].map(([url, title]) => ({ title, url })) }];
    }));
    const projectLinks = PROJECTS.map(project => {
      const urls = projects.filter(link => project.match.test(link.title + ' ' + link.url))
        .map(link => configuredUrl(link.url, link.localOnly));
      return [project.id, urls.find(Boolean) || project.fallback];
    });
    return { rooms: new Map(roomLinks), projects: new Map(projectLinks) };
  });
}
