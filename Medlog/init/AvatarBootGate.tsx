// src/init/AvatarBootGate.tsx
import React from 'react';
import { useAvatarBoot } from '../app/init/useAvatarBoot';
import { cacheAvatarFromApi, getLocalAvatarUri, removeLocalAvatar } from '../services/avatarCache';
import { getSelfSubject } from '../services/subjects';
import { getAvatarViewUrl } from '../services/avatars';
import { toAbsoluteUrl } from '../services/http';

type Ctx = {
  ready: boolean;
  selfLocalUri: string | null;
  dependentUris: Record<string, string | null>;
  refreshSelf: () => Promise<void>;
  clearSelf: () => Promise<void>;
};

export const AvatarCacheContext = React.createContext<Ctx>({
  ready: false, selfLocalUri: null, dependentUris: {},
  refreshSelf: async () => {},
  clearSelf: async () => {},
});

export const useAvatarCache = () => React.useContext(AvatarCacheContext);

export default function AvatarBootGate({ children }: { children: React.ReactNode }) {
  const [state, setState] = React.useState<{ready:boolean; selfLocalUri:string|null; dependentUris:Record<string,string|null>}>({ready:false,selfLocalUri:null,dependentUris:{}});
  const boot = useAvatarBoot(); // your existing hook (fills once on app open)

  React.useEffect(() => {
    setState({ ready: boot.ready, selfLocalUri: boot.selfLocalUri, dependentUris: boot.dependentUris });
  }, [boot.ready, boot.selfLocalUri, boot.dependentUris]);

  const refreshSelf = React.useCallback(async () => {
    const self = await getSelfSubject();
    if (!self?.id) return;
    // try local (if upload has finished, cacheAvatarFromApi will have re-written the file)
    let uri = await getLocalAvatarUri(self.id);
    if (!uri) uri = await cacheAvatarFromApi(self.id);
    if (!uri) {
      try {
        const { url } = await getAvatarViewUrl(self.id);
        uri = toAbsoluteUrl ? toAbsoluteUrl(url) : url; // remote fallback
      } catch {}
    }
    setState(s => ({ ...s, selfLocalUri: uri ?? null }));
  }, []);

  const clearSelf = React.useCallback(async () => {
    const self = await getSelfSubject();
    if (self?.id) await removeLocalAvatar(self.id);
    setState(s => ({ ...s, selfLocalUri: null }));
  }, []);

  return (
    <AvatarCacheContext.Provider value={{ ...state, refreshSelf, clearSelf }}>
      {children}
    </AvatarCacheContext.Provider>
  );
}
