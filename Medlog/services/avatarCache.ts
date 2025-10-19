// services/avatarCache.ts  (add/adjust)
import * as FileSystem from 'expo-file-system';
import { downloadAsync, getInfoAsync, makeDirectoryAsync, deleteAsync } from 'expo-file-system/legacy';
import { getAvatarViewUrl } from './avatars';
import { toAbsoluteUrl } from './http';

const DOC = (FileSystem as any).documentDirectory ?? (FileSystem as any).cacheDirectory ?? null;
const FS_AVAILABLE = !!DOC && typeof DOC === 'string';
const AV_DIR = FS_AVAILABLE ? `${DOC}avatars` : null;

async function ensureDir() {
  if (!FS_AVAILABLE || !AV_DIR) return;
  const info = await getInfoAsync(AV_DIR);
  if (!info.exists) {
    console.log('[AVATAR] mkdir', AV_DIR);
    await makeDirectoryAsync(AV_DIR, { intermediates: true });
  }
}

export function localPathFor(subjectId: string) {
  if (!AV_DIR) throw new Error('FS not available');
  return `${AV_DIR}/${subjectId}.jpg`;
}

/** Returns local file:// if exists, else null */
export async function getLocalAvatarUri(subjectId: string): Promise<string | null> {
  if (!FS_AVAILABLE) {
    console.log('[AVATAR] FS not available; skip local check');
    return null;
  }
  try {
    const p = localPathFor(subjectId);
    const info = await getInfoAsync(p);
    console.log('[AVATAR] check local', { p, exists: info.exists});
    return info.exists ? p : null;
  } catch (e) {
    console.log('[AVATAR] getLocalAvatarUri error', e);
    return null;
  }
}

export async function removeLocalAvatar(subjectId: string): Promise<boolean> {
  // if your file has FS_AVAILABLE guard:
  const DOC = (FileSystem as any).documentDirectory ?? (FileSystem as any).cacheDirectory ?? null;
  const fsAvailable = !!DOC && typeof DOC === 'string';
  if (!fsAvailable) return false;

  try {
    const path = localPathFor(subjectId); // e.g. <doc>/avatars/<id>.jpg
    const info = await getInfoAsync(path);
    if (!info.exists) return false;

    await deleteAsync(path, { idempotent: true });
    return true;
  } catch (e) {
    // optional: console.log('[AVATAR] removeLocalAvatar error', e);
    return false;
  }
}

const inflight: Record<string, Promise<string | null> | undefined> = {};

/** Download the latest avatar; returns local file:// or null */
export async function cacheAvatarFromApi(subjectId: string): Promise<string | null> {
  if (!inflight[subjectId]) {
    inflight[subjectId] = (async () => {
      try {
        // Always fetch a signed URL so you can see the API hit
        const { url } = await getAvatarViewUrl(subjectId);
        const abs = toAbsoluteUrl ? toAbsoluteUrl(url) : url;
        console.log('[AVATAR] signed url', subjectId, abs);

        if (!FS_AVAILABLE) {
          console.log('[AVATAR] FS not available; cannot cache to disk');
          return null; // (You can also cache this remote URL in AsyncStorage if you want)
        }

        await ensureDir();
        const to = localPathFor(subjectId);
        console.log('[AVATAR] downloading →', to);

        await downloadAsync(abs, to);

        const info = await getInfoAsync(to);
        console.log('[AVATAR] after download', { to, exists: info.exists});

        // size guard: keep it conservative (200 bytes) + we can tighten later
        if (!info.exists || (info.size ?? 0) < 200) {
          console.log('[AVATAR] file too small or missing; treat as failed');
          return null;
        }
        return to;
      } catch (e) {
        console.log('[AVATAR] cacheAvatarFromApi error', e);
        return null;
      } finally {
        delete inflight[subjectId];
      }
    })();
  }
  return inflight[subjectId]!;
}
