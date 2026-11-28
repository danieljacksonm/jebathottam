import fs from 'fs';
import path from 'path';

const DATA_DIR = path.join(process.cwd(), 'data');
const STORE_FILE = path.join(DATA_DIR, 'store.json');

function sleepSync(ms: number) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

/**
 * Load data/store.json. Returns `fallback` ONLY when the file does not exist.
 * If the file exists but cannot be read/parsed (e.g. caught mid-write), retry and then throw:
 * falling back to mock data here once let a process save mocks over the real store
 * (9 Oct 2026: portfolio, services, testimonials, inquiries and the admin hash were reset).
 */
export function loadStore<T>(fallback: T): T {
  if (!fs.existsSync(STORE_FILE)) return fallback;
  let lastError: unknown;
  for (let attempt = 0; attempt < 6; attempt++) {
    try {
      return JSON.parse(fs.readFileSync(STORE_FILE, 'utf-8')) as T;
    } catch (error) {
      lastError = error;
      sleepSync(150 * (attempt + 1));
    }
  }
  console.error('Failed to load store (refusing to fall back to mock data):', lastError);
  throw new Error('data/store.json exists but could not be parsed');
}

/** Atomic write: temp file + rename, so readers never see a half-written store. */
export function saveStore<T>(data: T): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmp = `${STORE_FILE}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(tmp, STORE_FILE);
}
