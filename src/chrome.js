// Screenshots of a page through the installed Chrome (headless, DevTools protocol).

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

async function runCapture(chromePath, url, out, mobile, resolve, reject) {
  const profile = await mkdtemp(path.join(os.tmpdir(), 'dash-chrome-'));
  const [w, h] = mobile ? [390, 844] : [1280, 800];
  const child = spawn(chromePath, [...chromeArgs(profile, w, h), 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'], windowsHide: true });
  let done = false, connected = false, err = '';
  const finish = e => {
    if (done) return;
    done = true;
    clearTimeout(timer);
    try { child.kill('SIGKILL'); } catch { /* already stopped */ }
    setTimeout(() => rm(profile, { recursive: true, force: true }).catch(() => {}), 1000);
    e ? reject(e) : resolve();
  };
  const timer = setTimeout(() => finish(new Error('délai dépassé (45 s)')), 45_000);
  child.on('error', finish);
  child.on('exit', () => finish(new Error('Chrome s\'est arrêté avant la capture')));
  child.stderr.on('data', d => {
    err += d;
    const m = err.match(/DevTools listening on (ws:\/\/\S+)/);
    if (!m || connected) return;
    connected = true;
    cdpShot(m[1], url, w, h, mobile, out).then(() => finish(), finish);
  });
}

export function capture(chromePath, url, out, mobile) {
  return new Promise((resolve, reject) => {
    runCapture(chromePath, url, out, mobile, resolve, reject).catch(reject);
  });
}
