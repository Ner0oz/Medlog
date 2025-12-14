// services/avatars.ts
import { api } from './api';
import { uploadAsync as uploadAsyncLegacy } from 'expo-file-system/legacy';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system';
import { toAbsoluteUrl } from './http';
import { invalidateAndRefreshAvatar, removeLocalAvatar, cacheAvatarFromApi } from './avatarCache'; // <-- add this import

export async function createAvatarUploadUrl(subjectId: string, fileName: string) {
  const { data } = await api.post('/avatars/upload-url', { subjectId, fileName });
  return data as { uploadUrl: string; path: string };
}

export async function uploadAvatarFile(uploadUrl: string, fileUri: string, contentType: string) {
  const token = await AsyncStorage.getItem('auth_token');
  const abs = toAbsoluteUrl(uploadUrl);

  const uploadType: any =
    (FileSystem as any).FileSystemUploadType?.BINARY_CONTENT ?? 0;

  const res = await uploadAsyncLegacy(abs, fileUri, {
    httpMethod: 'PUT',
    headers: {
      'Content-Type': contentType,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    uploadType,
  });

  if (res.status < 200 || res.status >= 300) {
    throw new Error(`Upload failed: ${res.status} ${res.body ?? ''}`);
  }
}

export async function setAvatarPath(subjectId: string, path: string | null) {
  const body = { path: path ?? '' };
  const { data } = await api.patch(`/avatars/${subjectId}`, body, {
    headers: { 'Content-Type': 'application/json' },
  });
  return data;
}

export async function clearAvatarPath(subjectId: string): Promise<void> {
    await api.delete(`/avatars/${subjectId}`);
}

export async function getAvatarViewUrl(subjectId: string) {
  const { data } = await api.get(`/avatars/${subjectId}/url`);
  return data as { url: string }; // may be absolute or relative
}


export async function uploadAvatarAndRefresh(
  subjectId: string,
  fileUri: string,
  contentType: string,
  fileName: string
): Promise<string | null> {
  const { uploadUrl, path } = await createAvatarUploadUrl(subjectId, fileName);
  await uploadAvatarFile(uploadUrl, fileUri, contentType);
  await setAvatarPath(subjectId, path);

  // 🔁 Bust local cache then fetch fresh (force new signed URL / file)
  await removeLocalAvatar(subjectId);
  return await cacheAvatarFromApi(subjectId, { force: true });
}

export async function deleteAvatarAndRefresh(subjectId: string): Promise<string | null> {
  await clearAvatarPath(subjectId);      // server delete
  await removeLocalAvatar(subjectId);    // local file + meta entry removed
  return await cacheAvatarFromApi(subjectId, { force: true });
}