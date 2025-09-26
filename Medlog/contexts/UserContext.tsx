// contexts/UserContext.tsx
import React, { createContext, useState, useContext, useEffect, ReactNode } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

// Define your user type (adjust fields as needed)
type User = {
  id?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  // add any other fields your profile has
};

// Context type
type UserContextType = {
  user: User | null;
  setUser: (user: User | null) => void;
  login: (user: User) => Promise<void>;
  logout: () => Promise<void>;
  loading: boolean;
};

// Create context with undefined to enforce usage inside provider
const UserContext = createContext<UserContextType | undefined>(undefined);

// Provider component
export const UserProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // Load user from AsyncStorage on app start
  useEffect(() => {
    const loadUser = async () => {
      try {
        const storedUser = await AsyncStorage.getItem("user_data");
        if (storedUser) {
          setUser(JSON.parse(storedUser));
        }
      } catch (err) {
        console.warn("Failed to load user from storage", err);
      } finally {
        setLoading(false);
      }
    };
    loadUser();
  }, []);

  // Login helper: store user and persist
  const login = async (userData: User) => {
    setUser(userData);
    try {
      await AsyncStorage.setItem("user_data", JSON.stringify(userData));
    } catch (err) {
      console.warn("Failed to save user to storage", err);
    }
  };

  // Logout helper: clear user and storage
  const logout = async () => {
    setUser(null);
    try {
      await AsyncStorage.removeItem("user_data");
    } catch (err) {
      console.warn("Failed to remove user from storage", err);
    }
  };

  return (
    <UserContext.Provider value={{ user, setUser, login, logout, loading }}>
      {children}
    </UserContext.Provider>
  );
};

// Custom hook to use the context
export const useUser = (): UserContextType => {
  const context = useContext(UserContext);
  if (!context) {
    throw new Error("useUser must be used within a UserProvider");
  }
  return context;
};
