// services/avatars.ts
import { api } from './api';
import { uploadAsync as uploadAsyncLegacy }from 'expo-file-system/legacy';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import * as FileSystem from 'expo-file-system';

// If you have services/api.local.js, we'll try to use it for the absolute base
let LOCAL_BASE: string | null = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  ({ API_BASE_URL: LOCAL_BASE } = require('./api.local'));
} catch { /* optional */ }

const DEFAULT_DEV =
  Platform?.OS === 'android' ? 'http://10.0.2.2:5033' : 'http://localhost:5033';
const API_BASE = LOCAL_BASE ?? DEFAULT_DEV; // e.g. your ngrok or localhost

export async function createAvatarUploadUrl(subjectId: string, fileName: string) {
  // POST /api/v1/avatars/upload-url
  const { data } = await api.post('/avatars/upload-url', { subjectId, fileName });
  return data as { uploadUrl: string; path: string }; // uploadUrl can be relative (/avatars/upload?...) or absolute
}

/**
 * Upload the picked file to the (relative or absolute) uploadUrl using binary stream.
 * - fileUri: the local "file://..." from ImagePicker
 * - contentType: e.g. "image/jpeg"
 */
export async function uploadAvatarFile(uploadUrl: string, fileUri: string, contentType: string) {
  const token = await AsyncStorage.getItem('auth_token');

  // Build an absolute URL if the server returned a relative path like "/avatars/upload?..."
  const uploadType: any =
    (FileSystem as any).FileSystemUploadType?.BINARY_CONTENT ??
    // fallback for TS in some SDKs:
    0;

  const res = await uploadAsyncLegacy(uploadUrl, fileUri, {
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
  // PATCH /api/v1/avatars/{subjectId}
  await api.patch(`/avatars/${subjectId}`, { path });
}

export async function getAvatarViewUrl(subjectId: string) {
  // GET /api/v1/avatars/{subjectId}/url
  const { data } = await api.get(`/avatars/${subjectId}/url`);
  return data as { url: string };
}
