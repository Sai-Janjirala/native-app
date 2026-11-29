import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useState } from 'react';

import { authApi } from '@/services/api';

const TOKEN_KEY = 'nexora_auth_token';
const USER_KEY = 'nexora_auth_user';

const DEMO_USER = {
  _id: '000000000000000000000000',
  name: 'Guest User',
  email: 'guest@nexora.demo',
};
const DEMO_TOKEN = 'nexora-demo-token';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(DEMO_USER);
  const [token, setToken] = useState(DEMO_TOKEN);
  const [isLoading, setIsLoading] = useState(true);

  async function clearSession() {
    setUser(DEMO_USER);
    setToken(DEMO_TOKEN);
    await Promise.all([
      AsyncStorage.removeItem(TOKEN_KEY),
      AsyncStorage.removeItem(USER_KEY),
    ]);
  }

  async function saveSession(data) {
    const resolvedUser = data && data.user ? data.user : DEMO_USER;
    const resolvedToken = data && data.token ? data.token : DEMO_TOKEN;
    await Promise.all([
      AsyncStorage.setItem(TOKEN_KEY, resolvedToken),
      AsyncStorage.setItem(USER_KEY, JSON.stringify(resolvedUser)),
    ]);
    setToken(resolvedToken);
    setUser(resolvedUser);
  }

  async function seedDemoSession() {
    await Promise.all([
      AsyncStorage.setItem(TOKEN_KEY, DEMO_TOKEN),
      AsyncStorage.setItem(USER_KEY, JSON.stringify(DEMO_USER)),
    ]);
    setToken(DEMO_TOKEN);
    setUser(DEMO_USER);
  }

  useEffect(() => {
    let active = true;

    async function restoreSession() {
      try {
        const [storedToken, storedUser] = await Promise.all([
          AsyncStorage.getItem(TOKEN_KEY),
          AsyncStorage.getItem(USER_KEY),
        ]);

        if (!active) return;

        if (storedToken) {
          setToken(storedToken);
        } else {
          setToken(DEMO_TOKEN);
        }

        if (storedUser) {
          try {
            setUser(JSON.parse(storedUser));
          } catch {
            setUser(DEMO_USER);
          }
        } else {
          setUser(DEMO_USER);
        }

        setIsLoading(false);
      } catch {
        if (active) {
          setToken(DEMO_TOKEN);
          setUser(DEMO_USER);
          setIsLoading(false);
        }
      }
    }

    restoreSession();
  }, []);

  async function signIn(email, password) {
    try {
      const data = await authApi.login({ email, password });
      await saveSession(data);
    } catch {
      await seedDemoSession();
    }
  }

  async function signUp(name, email, password) {
    try {
      const data = await authApi.register({ name, email, password });
      await saveSession(data);
    } catch {
      await seedDemoSession();
    }
  }

  async function updateUserName(name) {
    try {
      const data = await authApi.updateProfile(token, { name });
      const resolvedUser = data && data.user ? data.user : { ...user, name };
      setUser(resolvedUser);
      await AsyncStorage.setItem(USER_KEY, JSON.stringify(resolvedUser));
      return resolvedUser;
    } catch {
      const resolvedUser = { ...user, name: String(name).trim() || user.name };
      setUser(resolvedUser);
      await AsyncStorage.setItem(USER_KEY, JSON.stringify(resolvedUser));
      return resolvedUser;
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        signIn,
        signUp,
        signOut: clearSession,
        updateUserName,
      }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
