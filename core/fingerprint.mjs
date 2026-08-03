import { createHash } from 'node:crypto';

export function fingerprintEntries(entries) {
  if (!Array.isArray(entries)) throw new TypeError('entries must be an array');

  const canonical = entries
    .filter((entry) => !isRuntimePath(entry.path))
    .map((entry) => ({
      path: normalizePath(entry.path),
      content: normalizeText(entry.content),
    }))
    .sort((left, right) => left.path.localeCompare(right.path));

  const hash = createHash('sha256');
  for (const entry of canonical) {
    hash.update(entry.path);
    hash.update('\0');
    hash.update(entry.content);
    hash.update('\0');
  }
  return hash.digest('hex');
}

export function normalizeText(value) {
  return String(value ?? '').replace(/\r\n?/g, '\n');
}

function normalizePath(value) {
  if (typeof value !== 'string' || value.length === 0) {
    throw new TypeError('each fingerprint entry needs a path');
  }
  return value.replaceAll('\\', '/').replace(/^\.\//, '');
}

function isRuntimePath(value) {
  return normalizePath(value) === '.ohmydiff' || normalizePath(value).startsWith('.ohmydiff/');
}
