import { uploadAsync } from 'expo-file-system/legacy';
import { Platform } from 'react-native';
import { api, authHeader } from './api';
import { emit } from './events';

// The server signs a link for an hour. Asking again after 15 minutes keeps every link on screen valid.
const LIFETIME = 15 * 60 * 1000;
const known = new Map<string, { uri: string | null; at: number }>();
const running = new Map<string, Promise<string | null>>();

/** A link to the person's picture, or null when they have none or it can't be loaded. */
export async function getAvatar(subjectId: string, options: { force?: boolean } = {}): Promise<string | null> {
  const stored = known.get(subjectId);
  if (stored && !options.force && Date.now() - stored.at < LIFETIME) return stored.uri;

  const current = running.get(subjectId);
  if (current && !options.force) return current;

  const request = api.get<{ url: string }>(`/avatars/${subjectId}/url`)
    .then(({ data }) => data.url, () => null)
    .then((uri) => {
      // After signing out, or when a newer request started, this answer is no longer wanted.
      if (running.get(subjectId) === request) {
        known.set(subjectId, { uri, at: Date.now() });
        running.delete(subjectId);
      }
      return uri;
    });
  running.set(subjectId, request);
  return request;
}

export async function getAvatars(subjectIds: string[]): Promise<Record<string, string | null>> {
  return Object.fromEntries(await Promise.all(subjectIds.map(async (id) => [id, await getAvatar(id)] as const)));
}

export function clearAvatars() {
  known.clear();
  running.clear();
}

export async function changeAvatar(subjectId: string, fileUri: string) {
  const { data } = await api.post<{ uploadUrl: string; path: string }>('/avatars/upload-url', { subjectId, fileName: 'avatar.jpg' });
  const headers = { 'Content-Type': 'image/jpeg', ...authHeader() };
  const status = Platform.OS === 'web'
    ? (await fetch(data.uploadUrl, { method: 'PUT', headers, body: await (await fetch(fileUri)).blob() })).status
    : (await uploadAsync(data.uploadUrl, fileUri, { httpMethod: 'PUT', headers })).status;
  if (status < 200 || status >= 300) throw new Error(`Upload failed with status ${status}`);
  await api.patch(`/avatars/${subjectId}`, { path: data.path });
  emit('avatar:changed', { subjectId });
}

export async function removeAvatar(subjectId: string) {
  await api.delete(`/avatars/${subjectId}`);
  emit('avatar:changed', { subjectId });
}
