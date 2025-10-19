// app/init/useAvatarBoot.ts
import { useEffect, useState } from 'react';
import { getSelfSubject } from '../../services/subjects';
import { cacheAvatarFromApi, getLocalAvatarUri } from '../../services/avatarCache';
import { getAvatarViewUrl } from '../../services/avatars';

// TODO: replace with your real dependents fetch that returns [{subjectId: string}, ...]
async function listDependents(): Promise<string[]> {
  // e.g. const { data } = await api.get('/dependents'); return data.map(d => d.subjectId);
  return []; // safe default
}

export function useAvatarBoot() {
  const [ready, setReady] = useState(false);
  const [selfLocalUri, setSelfLocalUri] = useState<string | null>(null);
  const [dependentUris, setDependentUris] = useState<Record<string, string | null>>({});

  useEffect(() => {
    (async () => {
      try {
        const self = await getSelfSubject();
        if (self?.id) {
  let uri = await getLocalAvatarUri(self.id);
  if (!uri) {
    // try cache-to-disk
    uri = await cacheAvatarFromApi(self.id);
    if (!uri) {
      // 🔹 fallback: show remote https URL (no caching)
      try {
        const { url } = await getAvatarViewUrl(self.id);
        uri = (url); // if you have the helper; otherwise just use url
      } catch {}
    }
  }
  setSelfLocalUri(uri ?? null);
        }
        // dependents
        const ids = await listDependents();
        const map: Record<string, string | null> = {};
        for (const id of ids) {
          let uri = await getLocalAvatarUri(id);
          if (!uri) uri = await cacheAvatarFromApi(id);
          map[id] = uri ?? null;
        }
        setDependentUris(map);
      } finally {
        setReady(true);
      }
    })();
  }, []);

  return { ready, selfLocalUri, dependentUris };
}
