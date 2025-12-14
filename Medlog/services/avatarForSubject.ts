// services/avatarForSubject.ts
import { getSelfSubjectIdCached } from "./selfSubjectIdCache";
import { cacheMany } from "./avatarCache";

// Returns a local URI (string|null) for the subject's avatar
export async function getAvatarUriForSubject(subjectId: string): Promise<string | null> {
  const selfId = await getSelfSubjectIdCached();
  if (selfId && subjectId === selfId) {
    // For "me", AvatarBootGate already updates the <Home/Account> screens via context.
    // Here we only return null; the screen using this helper should show selfLocalUri for self.
    return null;
  }
  const map = await cacheMany([subjectId]);   // dependent(s)
  return map[subjectId] ?? null;
}
