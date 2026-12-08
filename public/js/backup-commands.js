// Backup commands the dashboard may run itself in Terminal. Shared by the backup guide (to show them)
// and the server (which recomputes them from the project's git state: the browser never sends a command).
// Only commands with nothing to decide are here: a commit needs a message and a look at what goes in.

const folderName = dir => dir.replace(/\/+$/, '').split('/').pop();

// GitHub accepts letters, digits, dot, dash and underscore in a repository name.
export const repoName = dir => folderName(dir).replace(/[^A-Za-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '') || 'projet';

// { kind, cmd } or null. kind: 'remote' (create a private GitHub repo and push) or 'push'.
export function runnableBackup(p, git) {
  if (!p?.dir || !git) return null;
  if (!git.sync?.hasRemote) {
    if (p.backup === 'local' || !git.lastCommit) return null;
    return { kind: 'remote', cmd: `gh repo create ${repoName(p.dir)} --private --source . --push` };
  }
  // Every local branch, so that nothing stays only on this Mac; never forced.
  if (git.sync.unpushed > 0 && git.remote) return { kind: 'push', cmd: 'git push --all -u origin' };
  return null;
}
