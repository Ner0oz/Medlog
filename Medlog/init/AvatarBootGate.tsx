// app/init/AvatarBootGate.tsx
import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { useAvatarBoot } from '../app/init/useAvatarBoot';

// Optional: export the cached URIs via context for easy consumption
const AvatarCacheContext = React.createContext<{
  selfLocalUri: string | null;
  dependentUris: Record<string, string | null>;
}>({ selfLocalUri: null, dependentUris: {} });

export const useAvatarCache = () => React.useContext(AvatarCacheContext);

export default function AvatarBootGate({ children }: { children: React.ReactNode }) {
  const { ready, selfLocalUri, dependentUris } = useAvatarBoot();

  if (!ready) {
    // Simple splash/loader while we warm the cache
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F4F7F9' }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <AvatarCacheContext.Provider value={{ selfLocalUri, dependentUris }}>
      {children}
    </AvatarCacheContext.Provider>
  );
}
