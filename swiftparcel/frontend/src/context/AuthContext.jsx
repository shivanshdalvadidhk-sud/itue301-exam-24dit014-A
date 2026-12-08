import { createContext, useContext, useState } from 'react';

const AuthContext = createContext(null);

const STORAGE_KEY = 'swiftparcel_auth';

const readStoredAuth = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { customer: null, token: null, role: null };
    }
    const parsed = JSON.parse(raw);
    return {
      customer: parsed.customer || null,
      token: parsed.token || null,
      role: parsed.role || parsed.customer?.role || null,
    };
  } catch {
    return { customer: null, token: null, role: null };
  }
};

export function AuthProvider({ children }) {
  const [authState, setAuthState] = useState(readStoredAuth);

  const login = (customer, token) => {
    const nextState = {
      customer,
      token,
      role: customer?.role || null,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
    setAuthState(nextState);
  };

  const logout = () => {
    localStorage.removeItem(STORAGE_KEY);
    setAuthState({ customer: null, token: null, role: null });
  };

  return (
    <AuthContext.Provider
      value={{
        customer: authState.customer,
        token: authState.token,
        role: authState.role,
        login,
        logout,
      }}
    >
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
