// Reads project.yaml.
// Deliberately minimal parser (no dependency) for the YAML subset in use:
//   key: value | key: [a, b] | key:\n  - item | "quoted strings" | # comments

function stripComment(line) {
  let quote = null;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (quote) { if (c === quote) quote = null; }
    else if (c === '"' || c === "'") quote = c;
    else if (c === '#' && (i === 0 || /\s/.test(line[i - 1]))) return line.slice(0, i);
  }
  return line;
}

function parseScalar(raw) {
  const v = raw.trim();
  if (!v) return null;
  if (v.length > 1 && ((v[0] === '"' && v.at(-1) === '"') || (v[0] === "'" && v.at(-1) === "'"))) return v.slice(1, -1);
  if (v.startsWith('[')) {
    if (!v.endsWith(']')) throw new Error('liste [ ] non fermée');
    return v.slice(1, -1).split(',').map(parseScalar).filter(x => x !== null && x !== '');
  }
  if (/^-?\d+(\.\d+)?$/.test(v)) return Number(v);
  if (v === 'true' || v === 'false') return v === 'true';
  return v;
}

export function parseManifest(text) {
  const out = {};
  let listKey = null;
  text.split(/\r?\n/).forEach((raw, i) => {
    const line = stripComment(raw).replace(/\s+$/, '');
    if (!line.trim()) return;
    const item = line.match(/^\s*-\s+(.*)$/);
    if (item) {
      if (!listKey) throw new Error(`ligne ${i + 1} : élément de liste sans clé`);
      out[listKey].push(parseScalar(item[1]));
      return;
    }
    const kv = line.match(/^([A-Za-z_][\w-]*)\s*:(?:\s+(.*))?$/);
    if (!kv) throw new Error(`ligne ${i + 1} : format non reconnu`);
    const [, key, value = ''] = kv;
    if (value.trim() === '') { out[key] = []; listKey = key; }
    else { out[key] = parseScalar(value); listKey = null; }
  });
  for (const k of Object.keys(out)) if (Array.isArray(out[k]) && !out[k].length) out[k] = null;
  return out;
}

