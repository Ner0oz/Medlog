// contexts/UserContext.tsx
import React, { createContext, useState, useContext, useEffect, ReactNode } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { getSelfSubject } from "../services/subjects";

type User = {
  id?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  // ...anything else you store after login
};

type UserContextType = {
  user: User | null;
  setUser: (user: User | null) => void;
  login: (user: User) => Promise<void>;
  logout: () => Promise<void>;
  loading: boolean;

  // NEW: memory-only subject id
  selfSubjectId: string | null;
  ensureSelfSubjectId: () => Promise<string | null>;
  clearSelfSubjectId: () => void;
};

const UserContext = createContext<UserContextType | undefined>(undefined);

export const UserProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // NEW: keep subject id ONLY in memory (no AsyncStorage)
  const [selfSubjectId, setSelfSubjectId] = useState<string | null>(null);

  useEffect(() => {
    const loadUser = async () => {
      try {
        const storedUser = await AsyncStorage.getItem("user_data");
        if (storedUser) setUser(JSON.parse(storedUser));
      } catch (err) {
        console.warn("Failed to load user from storage", err);
      } finally {
        setLoading(false);
      }
    };
    loadUser();
  }, []);

  const login = async (userData: User) => {
    setUser(userData);
    try {
      await AsyncStorage.setItem("user_data", JSON.stringify(userData));
    } catch (err) {
      console.warn("Failed to save user to storage", err);
    }
    // optional: reset cached subject id; will be fetched lazily
    setSelfSubjectId(null);
  };

  const logout = async () => {
    setUser(null);
    try { await AsyncStorage.removeItem("user_data"); } catch (err) {
      console.warn("Failed to remove user from storage", err);
    }
    setSelfSubjectId(null);
  };

  // NEW: lazily fetch from API and keep only in memory
  const ensureSelfSubjectId = async (): Promise<string | null> => {
    try {
      if (selfSubjectId) return selfSubjectId;
      if (!user) return null;
      const res = await getSelfSubject();
      setSelfSubjectId(res.id);
      return res.id;
    } catch (e) {
      console.warn("Failed to get self subject id", e);
      return null;
    }
  };

  const clearSelfSubjectId = () => setSelfSubjectId(null);

  return (
    <UserContext.Provider
      value={{
        user, setUser, login, logout, loading,
        selfSubjectId, ensureSelfSubjectId, clearSelfSubjectId
      }}
    >
      {children}
    </UserContext.Provider>
  );
};

export const useUser = (): UserContextType => {
  const ctx = useContext(UserContext);
  if (!ctx) throw new Error("useUser must be used within a UserProvider");
  return ctx;
};
