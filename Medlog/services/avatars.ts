// services/avatars.ts
import { api } from './api';

export async function createAvatarUploadUrl(subjectId: string, fileName: string) {
  const { data } = await api.post('/avatars/upload-url', { subjectId, fileName });
  // { uploadUrl, path }
  return data as { uploadUrl: string; path: string };
}

export async function setAvatarPath(subjectId: string, path: string | null) {
  // if path === null, we’re removing the avatar
  await api.patch(`/avatars/${subjectId}`, { path });
}

export async function getAvatarViewUrl(subjectId: string) {
  const { data } = await api.get(`/avatars/${subjectId}/url`);
  return data as { url: string };
}
