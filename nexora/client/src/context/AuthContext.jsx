import { createContext, useContext, useState } from 'react';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  // Always initialize user as null on app launch so the demo Sign Up screen is shown every time
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const isLoading = false;

  async function clearSession() {
    setUser(null);
    setToken(null);
  }

  async function signIn(email, password) {
    const localUser = {
      _id: 'demo_user_1',
      name: email ? email.split('@')[0] : 'Demo User',
      email: email || 'demo@nexora.local',
      token: 'local-demo-token',
    };
    setUser(localUser);
    setToken('local-demo-token');
  }

  async function signUp(name, email, password) {
    const localUser = {
      _id: 'demo_user_1',
      name: name || 'Demo User',
      email: email || 'demo@nexora.local',
      token: 'local-demo-token',
    };
    setUser(localUser);
    setToken('local-demo-token');
  }

  async function updateUserName(name) {
    const updated = { ...user, name: String(name).trim() || user?.name || 'Demo User' };
    setUser(updated);
    return updated;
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
