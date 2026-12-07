// System notification (macOS): tells that a project stopped on its own, even when the dashboard page is not in view.

import { execFile } from 'node:child_process';

const quoted = s => `"${String(s).replace(/[\\"]/g, '\\$&').replace(/\s+/g, ' ').slice(0, 180)}"`;

export function notify(title, message) {
  if (process.platform !== 'darwin') return;
  execFile('osascript', ['-e', `display notification ${quoted(message)} with title ${quoted(title)}`], () => { /* best effort */ });
}
