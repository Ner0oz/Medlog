// services/subjects.ts
import { api } from './api';

export type SelfSubjectResponse = { id: string };

export async function getSelfSubject(): Promise<SelfSubjectResponse> {
  const { data } = await api.get('/subjects/self'); // -> { id: "<guid>" }
  return data;
}
