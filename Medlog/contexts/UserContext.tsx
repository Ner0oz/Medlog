import React, { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { on } from '../services/events';
import * as session from '../services/session';

type UserContextType = {
  user: session.Profile | null;
  /** True until the last session has been restored. */
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  signUp: (account: session.NewAccount) => Promise<void>;
  startDemo: () => Promise<void>;
  logout: () => Promise<void>;
};

const UserContext = createContext<UserContextType | undefined>(undefined);

export function UserProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<session.Profile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    session.restoreSession().then(setUser).catch(() => setUser(null)).finally(() => setLoading(false));
    return on('session:expired', () => { void session.endSession().then(() => setUser(null)); });
  }, []);

  const value: UserContextType = {
    user,
    loading,
    login: async (email, password) => setUser(await session.login(email, password)),
    signUp: async (account) => setUser(await session.signUp(account)),
    startDemo: async () => setUser(await session.startDemo()),
    logout: async () => { await session.endSession(); setUser(null); },
  };
  return <UserContext.Provider value={value}>{children}</UserContext.Provider>;
}

export function useUser(): UserContextType {
  const context = useContext(UserContext);
  if (!context) throw new Error('useUser must be used within a UserProvider');
  return context;
}
