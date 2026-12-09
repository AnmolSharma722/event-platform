import { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [organization, setOrganization] = useState(null);
  const [loading, setLoading] = useState(true);

  // The token is in an httpOnly cookie, so we ask the server who we are.
  useEffect(() => {
    api.get('/auth/me')
      .then((data) => setOrganization(data.organization))
      .catch(() => setOrganization(null))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const signOut = () => setOrganization(null);
    window.addEventListener('session-expired', signOut);
    return () => window.removeEventListener('session-expired', signOut);
  }, []);

  const login = async (credentials) => {
    const data = await api.post('/auth/login', credentials);
    setOrganization(data.organization);
  };
  const register = async (formData) => {
    const data = await api.post('/auth/register', formData);
    setOrganization(data.organization);
  };
  const logout = async () => {
    await api.post('/auth/logout');
    setOrganization(null);
  };

  return (
    <AuthContext.Provider value={{ organization, loading, login, register, logout }}>{children}</AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
