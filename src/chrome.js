// Screenshots and PDF of a page through the installed Chrome (headless, DevTools protocol).

import os from 'node:os';
import path from 'node:path';
import { mkdtemp, writeFile, rename, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { spawn } from 'node:child_process';

const CHROME_CANDIDATES = {
  darwin: [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  ],
  linux: ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'],
  win32: [
    `${process.env.PROGRAMFILES}\\Google\\Chrome\\Application\\chrome.exe`,
    `${process.env['PROGRAMFILES(X86)']}\\Google\\Chrome\\Application\\chrome.exe`,
    `${process.env['PROGRAMFILES(X86)']}\\Microsoft\\Edge\\Application\\msedge.exe`,
  ],
};

export function findChrome(cfg) {
  const list = cfg.chromePath ? [cfg.chromePath] : CHROME_CANDIDATES[process.platform] ?? [];
  return list.find(p => p && existsSync(p)) ?? null;
}

// Minimal DevTools protocol client over a WebSocket.
async function connectCdp(wsUrl) {
  const ws = new WebSocket(wsUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = () => rej(new Error('connexion DevTools impossible')); });
  let seq = 0;
  const pending = new Map(), listeners = [];
  ws.onmessage = ev => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { res, rej } = pending.get(msg.id);
      pending.delete(msg.id);
      msg.error ? rej(new Error(msg.error.message)) : res(msg.result);
    } else for (const l of listeners) l(msg);
  };
  const cmd = (method, params = {}, sessionId) => new Promise((res, rej) => {
    const id = ++seq;
    pending.set(id, { res, rej });
    ws.send(JSON.stringify({ id, method, params, sessionId }));
  });
  return { ws, cmd, listeners };
}

// Capture through DevTools (Chrome's --screenshot mode is unreliable across versions).
async function cdpShot(wsUrl, url, w, h, mobile, out) {
  const { ws, cmd, listeners } = await connectCdp(wsUrl);
  try {
    const { targetId } = await cmd('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await cmd('Target.attachToTarget', { targetId, flatten: true });
    await cmd('Page.enable', {}, sessionId);
    await cmd('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile }, sessionId);
    const loaded = new Promise(res => {
      listeners.push(m => { if (m.sessionId === sessionId && m.method === 'Page.loadEventFired') res(); });
      setTimeout(res, 20_000); // slow dev server: capture anyway
    });
    const nav = await cmd('Page.navigate', { url }, sessionId);
    if (nav.errorText) throw new Error(`page inaccessible (${nav.errorText})`);
    await loaded;
    await new Promise(r => setTimeout(r, 1500)); // let the JS finish rendering
    const { data } = await cmd('Page.captureScreenshot', { format: 'png' }, sessionId);
    const tmp = `${out}.tmp`;
    await writeFile(tmp, Buffer.from(data, 'base64'));
    await rename(tmp, out);
  } finally {
    try { ws.close(); } catch { /* already closed */ }
  }
}

function chromeArgs(profile, w, h) {
  const args = ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--mute-audio', '--no-first-run',
    '--no-default-browser-check', '--disable-background-networking', '--disable-component-update', '--disable-sync',
    '--disable-default-apps', '--metrics-recording-only', `--user-data-dir=${profile}`, '--remote-debugging-port=0', `--window-size=${w},${h}`];
  if (process.getuid?.() === 0) args.push('--no-sandbox'); // Chrome refuses its sandbox as root (containers)
  return args;
}

// Starts a headless Chrome, runs job(wsUrl) against it, then stops it and removes its profile.
async function runChrome(chromePath, [w, h], job, resolve, reject) {
  const profile = await mkdtemp(path.join(os.tmpdir(), 'dash-chrome-'));
  const child = spawn(chromePath, [...chromeArgs(profile, w, h), 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'], windowsHide: true });
  let done = false, connected = false, err = '';
  const finish = (e, value) => {
    if (done) return;
    done = true;
    clearTimeout(timer);
    try { child.kill('SIGKILL'); } catch { /* already stopped */ }
    setTimeout(() => rm(profile, { recursive: true, force: true }).catch(() => {}), 1000);
    e ? reject(e) : resolve(value);
  };
  const timer = setTimeout(() => finish(new Error('délai dépassé (45 s)')), 45_000);
  child.on('error', finish);
  child.on('exit', () => finish(new Error('Chrome s\'est arrêté avant la fin')));
  child.stderr.on('data', d => {
    err += d;
    const m = err.match(/DevTools listening on (ws:\/\/\S+)/);
    if (!m || connected) return;
    connected = true;
    job(m[1]).then(v => finish(null, v), finish);
  });
}

const withChrome = (chromePath, size, job) =>
  new Promise((resolve, reject) => { runChrome(chromePath, size, job, resolve, reject).catch(reject); });

export function capture(chromePath, url, out, mobile) {
  const size = mobile ? [390, 844] : [1280, 800];
  return withChrome(chromePath, size, ws => cdpShot(ws, url, size[0], size[1], mobile, out));
}

// PDF of a page that sets <body data-ready="1"> once rendered (A4, light theme, backgrounds kept).
async function cdpPdf(wsUrl, url) {
  const { ws, cmd } = await connectCdp(wsUrl);
  try {
    const { targetId } = await cmd('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await cmd('Target.attachToTarget', { targetId, flatten: true });
    await cmd('Emulation.setEmulatedMedia', { media: 'print', features: [{ name: 'prefers-color-scheme', value: 'light' }] }, sessionId);
    const nav = await cmd('Page.navigate', { url }, sessionId);
    if (nav.errorText) throw new Error(`page inaccessible (${nav.errorText})`);
    for (let i = 0; i < 100; i++) {
      const { result } = await cmd('Runtime.evaluate', { expression: 'document.body?.dataset.ready', returnByValue: true }, sessionId);
      if (result.value === '1') break;
      if (result.value === 'error') throw new Error('document illisible');
      await new Promise(r => setTimeout(r, 200));
    }
    const { data } = await cmd('Page.printToPDF', {
      printBackground: true, preferCSSPageSize: true, paperWidth: 8.27, paperHeight: 11.69,
      marginTop: 0.6, marginBottom: 0.6, marginLeft: 0.6, marginRight: 0.6,
    }, sessionId);
    return Buffer.from(data, 'base64');
  } finally {
    try { ws.close(); } catch { /* already closed */ }
  }
}

export const printPdf = (chromePath, url) => withChrome(chromePath, [1000, 1400], ws => cdpPdf(ws, url));
