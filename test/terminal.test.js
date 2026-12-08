// Claude Code terminal: the folder is quoted for the shell and for AppleScript, the API key is removed.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { shellQuote, claudeCommand, terminalScript, inFolder } from '../src/terminal.js';

const tricky = `/tmp/l'atelier "projets" $(rm -rf x) é`;

test('the shell gets the folder back unchanged, with no expansion', () => {
  assert.equal(execFileSync('sh', ['-c', `printf %s ${shellQuote(tricky)}`]).toString(), tricky);
});

test('the command removes the API keys so the subscription is used', () => {
  assert.match(claudeCommand('/p'), /^cd '\/p' && env -u ANTHROPIC_API_KEY -u ANTHROPIC_AUTH_TOKEN claude$/);
});

test('the AppleScript compiles and carries the exact command', { skip: process.platform !== 'darwin' }, () => {
  const script = terminalScript(claudeCommand(tricky));
  execFileSync('osacompile', ['-e', script, '-o', '/dev/null']);
  const back = execFileSync('osascript', ['-e', `return ${script.match(/do script (".*")/)[1]}`]).toString().trimEnd();
  assert.equal(back, claudeCommand(tricky));
});

test('a backup command runs in the quoted project folder', () => {
  assert.equal(inFolder(tricky, 'git push --all -u origin'), `cd ${shellQuote(tricky)} && git push --all -u origin`);
});
