#!/usr/bin/env node
/**
 * Sınav Radarı tarayıcısı.
 * Resmi sayfaları çeker, metin özetini hash'ler, önceki önbellekle karşılaştırır.
 *
 *   node scripts/check-radar.mjs
 *   node scripts/check-radar.mjs --write-cache
 *   node scripts/check-radar.mjs --timeout 20000
 *
 * Cloudflare Worker veya GitHub Actions cron ile aynı JSON raporu üretilebilir.
 */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const sourcesPath = join(root, 'data', 'radar-sources.json');
const cachePath = join(root, 'data', 'radar-cache.json');

const args = new Set(process.argv.slice(2));
const writeCache = args.has('--write-cache');
const timeoutMs = (() => {
  const i = process.argv.indexOf('--timeout');
  return i >= 0 ? Number(process.argv[i + 1]) || 15000 : 15000;
})();

function normalize(html) {
  return String(html)
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

function hashText(text) {
  return createHash('sha256').update(text, 'utf8').digest('hex');
}

async function fetchSource(src) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  const started = Date.now();
  try {
    const res = await fetch(src.url, {
      signal: ctrl.signal,
      redirect: 'follow',
      headers: {
        'User-Agent': 'SelimStudyoRadar/0.1 (+https://localhost; official-page-change-watch)',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'tr,en;q=0.8',
      },
    });
    const buf = Buffer.from(await res.arrayBuffer());
    const text = normalize(buf.toString('utf8'));
    return {
      id: src.id,
      name: src.name,
      url: src.url,
      kind: src.kind,
      schoolId: src.schoolId ?? null,
      ok: res.ok,
      status: res.status,
      finalUrl: res.url,
      bytes: buf.length,
      textLength: text.length,
      hash: hashText(text),
      excerpt: text.slice(0, 280),
      ms: Date.now() - started,
      error: null,
    };
  } catch (err) {
    return {
      id: src.id,
      name: src.name,
      url: src.url,
      kind: src.kind,
      schoolId: src.schoolId ?? null,
      ok: false,
      status: 0,
      finalUrl: src.url,
      bytes: 0,
      textLength: 0,
      hash: null,
      excerpt: '',
      ms: Date.now() - started,
      error: err.name === 'AbortError' ? 'timeout' : String(err.message || err),
    };
  } finally {
    clearTimeout(timer);
  }
}

function compare(result, prev) {
  if (!prev) return 'new';
  if (!result.ok) return 'error';
  if (!prev.hash) return 'new';
  if (result.hash !== prev.hash) return 'changed';
  return 'unchanged';
}

const file = await readFile(sourcesPath, 'utf8');
const catalog = JSON.parse(file);
const sources = catalog.sources || [];

let cache = { generatedAt: null, entries: {} };
try {
  cache = JSON.parse(await readFile(cachePath, 'utf8'));
} catch {
  cache = { generatedAt: null, entries: {} };
}

const results = [];
for (const src of sources) {
  const result = await fetchSource(src);
  const prev = cache.entries?.[src.id];
  result.change = compare(result, prev);
  if (prev?.hash && result.hash && result.change === 'changed') {
    result.previousHash = prev.hash;
    result.previousFetchedAt = prev.fetchedAt || null;
  }
  results.push(result);
  process.stderr.write(`${result.change.padEnd(10)} ${result.status || '—'}  ${src.id}  ${result.error || ''}\n`);
}

const summary = {
  generatedAt: new Date().toISOString(),
  sourceFile: 'data/radar-sources.json',
  total: results.length,
  changed: results.filter((r) => r.change === 'changed').length,
  unchanged: results.filter((r) => r.change === 'unchanged').length,
  errors: results.filter((r) => r.change === 'error' || !r.ok).length,
  new: results.filter((r) => r.change === 'new').length,
};

const report = { summary, results };

if (writeCache) {
  const entries = { ...(cache.entries || {}) };
  for (const r of results) {
    if (r.hash) {
      entries[r.id] = {
        hash: r.hash,
        status: r.status,
        fetchedAt: summary.generatedAt,
        url: r.url,
        textLength: r.textLength,
      };
    }
  }
  await mkdir(join(root, 'data'), { recursive: true });
  await writeFile(cachePath, JSON.stringify({ generatedAt: summary.generatedAt, entries }, null, 2) + '\n');
  process.stderr.write(`Önbellek yazıldı: data/radar-cache.json\n`);
}

process.stdout.write(JSON.stringify(report, null, 2) + '\n');
process.exit(summary.errors === results.length && results.length ? 2 : 0);
