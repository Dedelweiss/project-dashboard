// Project previews: when to capture, capture queue, cached images and their state.

import path from 'node:path';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { ROOT } from './config.js';
import { statsCache } from './stats.js';
import { MOBILE_STACKS } from './stack.js';
import { findChrome, capture } from './chrome.js';

export const PREVIEW_DIR = path.join(ROOT, '.previews');
const PREVIEW_LOCAL_TTL = 6 * 3600_000;
const PREVIEW_RETRY = 10 * 60_000;

const previewMeta = new Map(); // id -> { at, source, url, mobile, error, failedAt }
const openSince = new Map();   // id -> when the port opened (give the dev server time to start)
const captureQueue = [];
let capturing = null;
let chromePath = null;

export const chromeFound = () => chromePath;

export async function initPreviews(cfg) {
  chromePath = cfg.previews && typeof WebSocket !== 'undefined' ? findChrome(cfg) : null;
  try {
    const m = JSON.parse(await readFile(path.join(PREVIEW_DIR, 'index.json'), 'utf8'));
    for (const [k, v] of Object.entries(m)) previewMeta.set(k, v);
  } catch { /* no previews yet */ }
}

async function savePreviewMeta() {
  await mkdir(PREVIEW_DIR, { recursive: true });
  await writeFile(path.join(PREVIEW_DIR, 'index.json'), JSON.stringify(Object.fromEntries(previewMeta), null, 1));
}

const isMobile = p => (statsCache.get(p.dir)?.value?.stack ?? p.stack).some(t => MOBILE_STACKS.has(t));
// claude.ai artifacts need a login: the capture would show the login page.
const capturableOnline = url => { try { return !/(^|\.)claude\.ai$/.test(new URL(url).hostname); } catch { return false; } };

export function previewSource(p, portIsOpen) {
  if (p.preview === false || typeof p.preview === 'string') return null;
  if (portIsOpen && /^https?:\/\//.test(p.localUrl ?? '')) return { url: p.localUrl, source: 'local' };
  if (/^https?:\/\//.test(p.online ?? '') && capturableOnline(p.online)) return { url: p.online, source: 'en ligne' };
  return null;
}

export function requestCapture(p, src) {
  if (!chromePath || !src) return false;
  if (capturing === p.id || captureQueue.some(j => j.p.id === p.id)) return true;
  captureQueue.push({ p, ...src });
  runQueue();
  return true;
}

// One capture at a time: no burst of Chrome instances.
async function runQueue() {
  if (capturing || !captureQueue.length) return;
  const { p, url, source } = captureQueue.shift();
  capturing = p.id;
  const mobile = isMobile(p);
  try {
    await mkdir(PREVIEW_DIR, { recursive: true });
    await capture(chromePath, url, path.join(PREVIEW_DIR, `${p.id}.png`), mobile);
    previewMeta.set(p.id, { at: Date.now(), source, url, mobile });
  } catch (e) {
    previewMeta.set(p.id, { ...previewMeta.get(p.id), error: e.message, failedAt: Date.now() });
  }
  await savePreviewMeta().catch(() => {});
  capturing = null;
  runQueue();
}

// Automatic capture: when the port opens (after 5 s), or once for the online version.
export function autoPreview(cfg, p, portIsOpen) {
  if (!cfg.previews || !chromePath) return;
  if (portIsOpen) { if (!openSince.has(p.id)) openSince.set(p.id, Date.now()); } else openSince.delete(p.id);
  const meta = previewMeta.get(p.id);
  if (meta?.failedAt && Date.now() - meta.failedAt < PREVIEW_RETRY) return;
  if (portIsOpen && Date.now() - openSince.get(p.id) > 5000) {
    if (!meta?.at || meta.source !== 'local' || Date.now() - meta.at > PREVIEW_LOCAL_TTL) requestCapture(p, previewSource(p, true));
  } else if (!meta?.at) {
    requestCapture(p, previewSource(p, false));
  }
}

// A manual capture request clears the last failure so it runs right away.
export function retryCapture(p, src) {
  const meta = previewMeta.get(p.id);
  if (meta) delete meta.failedAt;
  requestCapture(p, src);
}

export function previewState(p, portIsOpen) {
  const meta = previewMeta.get(p.id);
  if (typeof p.preview === 'string') return { at: 1, source: 'fichier', custom: true };
  return {
    at: meta?.at ?? null,
    source: meta?.source ?? null,
    mobile: meta?.mobile ?? isMobile(p),
    capturing: capturing === p.id || captureQueue.some(j => j.p.id === p.id),
    possible: !!chromePath && !!previewSource(p, portIsOpen),
    disabled: p.preview === false,
    error: meta?.failedAt && (!meta.at || meta.failedAt > meta.at) ? meta.error : null,
  };
}
