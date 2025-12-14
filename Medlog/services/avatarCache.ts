// services/avatarCache.ts
import * as FileSystem from 'expo-file-system';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getAvatarViewUrl } from './avatars';
import { toAbsoluteUrl } from './http';

/** ====== CONFIG ====== */
const TTL_MS = 15 * 60 * 1000;          // 15 minutes – signed URLs usually expire hourly
const META_KEY = 'avatar_meta_v1';      // { [subjectId]: { uri, mtime } }

/** ====== FS helpers (NEW API) ====== */
const DOC =
  (FileSystem as any).documentDirectory ??
  (FileSystem as any).cacheDirectory ??
  null;

const FS_AVAILABLE = !!DOC && Platform.OS !== 'web';
const AV_DIR = FS_AVAILABLE ? `${DOC}avatars` : null;

async function ensureDir() {
  if (!FS_AVAILABLE || !AV_DIR) return;
  const Dir = (FileSystem as any).Directory;
  const dir = new Dir(AV_DIR);
  const info = await dir.info();
  if (!info.exists) await dir.create({ intermediates: true });
}

function localPathFor(subjectId: string) {
  if (!AV_DIR) throw new Error('FS not available');
  return `${AV_DIR}/${subjectId}.jpg`;
}

async function fileInfo(uri: string) {
  const File = (FileSystem as any).File;
  const f = new File(uri);
  return f.info();
}

async function fileExists(uri: string) {
  const info = await fileInfo(uri);
  return !!info.exists;
}

async function fileSize(uri: string): Promise<number> {
  const info = await fileInfo(uri);
  return (info.size as number) ?? 0;
}

async function fileDelete(uri: string) {
  const File = (FileSystem as any).File;
  const f = new File(uri);
  await f.delete({ idempotent: true, recursive: true });
}

async function downloadToFile(url: string, dst: string): Promise<boolean> {
  const File = (FileSystem as any).File;

  if (File?.downloadFileAsync) {
    await File.downloadFileAsync(url, dst);
    return true;
  }
  if (File) {
    const f = new File(dst);
    if (typeof f.downloadFileAsync === 'function') {
      await f.downloadFileAsync(url);
      return true;
    }
    if (typeof f.downloadAsync === 'function') {
      await f.downloadAsync(url);
      return true;
    }
  }
  return false;
}

/** ====== META (TTL) ====== */
type MetaRow = { uri: string; mtime: number };
type MetaMap = Record<string, MetaRow>;

async function loadMeta(): Promise<MetaMap> {
  try {
    const raw = await AsyncStorage.getItem(META_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

async function saveMeta(meta: MetaMap) {
  try { await AsyncStorage.setItem(META_KEY, JSON.stringify(meta)); } catch {}
}

async function getFreshMeta(subjectId: string): Promise<MetaRow | null> {
  const meta = await loadMeta();
  const row = meta[subjectId];
  if (!row) return null;
  if (Date.now() - row.mtime > TTL_MS) return null; // expired
  return row;
}

async function setMeta(subjectId: string, uri: string) {
  const meta = await loadMeta();
  meta[subjectId] = { uri, mtime: Date.now() };
  await saveMeta(meta);
}

async function deleteMeta(subjectId: string) {
  const meta = await loadMeta();
  delete meta[subjectId];
  await saveMeta(meta);
}

/** ====== PUBLIC API ====== */

/** Local file:// if present, else null (doesn’t hit network) */
export async function getLocalAvatarUri(subjectId: string): Promise<string | null> {
  if (!FS_AVAILABLE) return null;
  try {
    const p = localPathFor(subjectId);
    return (await fileExists(p)) ? p : null;
  } catch { return null; }
}

export async function removeLocalAvatar(subjectId: string): Promise<boolean> {
  if (!FS_AVAILABLE) return false;
  try {
    const p = localPathFor(subjectId);
    if (!(await fileExists(p))) {
      await deleteMeta(subjectId);
      return false;
    }
    await fileDelete(p);
    await deleteMeta(subjectId);
    return true;
  } catch {
    return false;
  }
}

/** In-flight guard so we don’t double-fetch same subject concurrently */
const inflight: Record<string, Promise<string | null> | undefined> = {};

/**
 * Ensures we have a usable URI for the subject’s avatar.
 * - If FS available: returns file:// (cached) and refreshes only when TTL expires or `force` is true.
 * - If FS not available (web): returns the signed remote URL (still TTL-guarded via meta).
 */
export async function cacheAvatarFromApi(subjectId: string, opts?: { force?: boolean }): Promise<string | null> {
  const { force = false } = opts ?? {};

  if (!inflight[subjectId]) {
    inflight[subjectId] = (async () => {
      try {
        // 1) TTL/meta short-circuit (works for both local & remote URIs)
        if (!force) {
          const meta = await getFreshMeta(subjectId);
          if (meta?.uri) {
            // If meta points to a file, verify it still exists
            if (meta.uri.startsWith('file://')) {
              if (FS_AVAILABLE && (await fileExists(meta.uri))) return meta.uri;
            } else {
              // Remote URL – still fresh under TTL
              return meta.uri;
            }
          }
        }

        // 2) (Re)fetch signed URL
        const { url } = await getAvatarViewUrl(subjectId);
        const abs = toAbsoluteUrl ? toAbsoluteUrl(url) : url;

        // 3) If FS not available, cache remote in meta (TTL) and return it
        if (!FS_AVAILABLE) {
          await setMeta(subjectId, abs);
          return abs;
        }

        // 4) Ensure dir & download to disk
        await ensureDir();
        const to = localPathFor(subjectId);

        const ok = await downloadToFile(abs, to);
        if (!ok) {
          // No download API? fall back to remote
          await setMeta(subjectId, abs);
          return abs;
        }

        // 5) Sanity check
        if (!(await fileExists(to)) || (await fileSize(to)) < 200) {
          await setMeta(subjectId, abs);
          return abs;
        }

        // 6) Persist meta (points to local file)
        await setMeta(subjectId, to);
        return to;
      } catch {
        return null;
      } finally {
        delete inflight[subjectId];
      }
    })();
  }
  return inflight[subjectId]!;
}

/**
 * Caches many subjects at once:
 * - Returns a map of id → uri (file:// if cached; otherwise remote if FS missing; null if error)
 * - Uses TTL/meta so it won’t refetch on each HomeScreen mount.
 */
export async function cacheMany(ids: string[]): Promise<Record<string, string | null>> {
  const out: Record<string, string | null> = {};
  if (!ids?.length) return out;

  // 1) Try meta (TTL) first
  const meta = await loadMeta();
  const now = Date.now();

  for (const id of ids) {
    const row = meta[id];
    if (row && now - row.mtime <= TTL_MS) {
      if (!row.uri.startsWith('file://')) {
        out[id] = row.uri; // fresh remote
        continue;
      }
      // For local URIs – verify exists
      if (FS_AVAILABLE && (await fileExists(row.uri))) {
        out[id] = row.uri;
        continue;
      }
    }
    out[id] = null; // will fill as miss
  }

  // 2) Fetch misses (guarded by per-id inflight)
  const misses = ids.filter((id) => !out[id]);
  if (misses.length) {
    const fetched = await Promise.all(misses.map((id) => cacheAvatarFromApi(id)));
    misses.forEach((id, i) => { out[id] = fetched[i]; });
  }

  return out;
}

/** Clears ALL avatar cache (disk + meta). Call on logout. */
export async function clearAllAvatarCache(): Promise<void> {
  if (FS_AVAILABLE && AV_DIR) {
    const Dir = (FileSystem as any).Directory;
    const dir = new Dir(AV_DIR);
    const info = await dir.info();
    if (info.exists) await dir.delete({ recursive: true, idempotent: true });
    await dir.create({ intermediates: true });
  }
  await AsyncStorage.removeItem(META_KEY);
}

// ⬇️ add this near the other exports
export async function invalidateAndRefreshAvatar(subjectId: string): Promise<string | null> {
  try {
    // removes local file + meta entry for this subject
    await removeLocalAvatar(subjectId);
  } catch { /* ignore */ }

  // force a fresh fetch (new signed URL and/or re-download)
  try {
    return await cacheAvatarFromApi(subjectId, { force: true });
  } catch {
    return null;
  }
}


