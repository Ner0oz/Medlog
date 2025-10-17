// services/avatarCache.ts
import * as FileSystem from 'expo-file-system';
import { downloadAsync, getInfoAsync, makeDirectoryAsync, deleteAsync, readAsStringAsync, EncodingType } from 'expo-file-system/legacy';
import { getAvatarViewUrl } from './avatars';
import { toAbsoluteUrl } from './http';
import { Platform } from 'react-native';

const DOC = (FileSystem as any).documentDirectory ?? (FileSystem as any).cacheDirectory ?? null;
const FS_AVAILABLE = !!DOC && typeof DOC === 'string';
const AV_DIR = FS_AVAILABLE ? `${DOC}avatars` : null;

async function ensureDir() {
  if (!FS_AVAILABLE || !AV_DIR) return;
  const info = await getInfoAsync(AV_DIR);
  if (!info.exists) await makeDirectoryAsync(AV_DIR, { intermediates: true });
}

function guard<T>(val: T | null): asserts val is T {
  if (val == null) throw new Error('FileSystem not available in this environment');
}

export function localPathFor(subjectId: string) {
  guard(AV_DIR);
  return `${AV_DIR}/${subjectId}.jpg`;
}

export async function getLocalAvatarUri(subjectId: string): Promise<string | null> {
  if (!FS_AVAILABLE) return null;
  const p = localPathFor(subjectId);
  const info = await getInfoAsync(p);
  return info.exists ? p : null;
}

export async function removeLocalAvatar(subjectId: string): Promise<void> {
  if (!FS_AVAILABLE) return;
  try { await deleteAsync(localPathFor(subjectId), { idempotent: true }); } catch {}
}

const inflight: Record<string, Promise<string | null> | undefined> = {};

export async function cacheAvatarFromApi(subjectId: string): Promise<string | null> {
  if (!FS_AVAILABLE) return null; // gracefully skip on web
  if (!inflight[subjectId]) {
    inflight[subjectId] = (async () => {
      await ensureDir();
      try {
        const { url } = await getAvatarViewUrl(subjectId);
        const abs = toAbsoluteUrl(url);
        const to = localPathFor(subjectId);
        await downloadAsync(abs, to);

        const info = await getInfoAsync(to);
        if (!info.exists || (info.size ?? 0) < 800) return null;

        // cheap JPEG header check
        try {
          const head = await readAsStringAsync(to, { encoding: EncodingType.Base64 });
          if (!head?.startsWith?.('/9')) return null; // /9 == 0xFFD8
        } catch {}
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

export async function cacheMany(subjectIds: string[]): Promise<Record<string, string | null>> {
  if (!FS_AVAILABLE) return Object.fromEntries(subjectIds.map(id => [id, null]));
  await ensureDir();
  const out: Record<string, string | null> = {};
  for (const id of subjectIds) {
    out[id] = (await getLocalAvatarUri(id)) ?? (await cacheAvatarFromApi(id));
  }
  return out;
}
