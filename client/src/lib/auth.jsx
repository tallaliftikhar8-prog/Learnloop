import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api, getToken, setToken, clearToken } from './api';

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(!!getToken());

  useEffect(() => {
    if (!getToken()) return;
    api('/auth/me').then((d) => setUser(d.user)).catch(() => clearToken()).finally(() => setLoading(false));
  }, []);

  const login = useCallback(async (email, password, remember = true) => {
    const d = await api('/auth/login', { method: 'POST', body: { email, password, remember } });
    setToken(d.token, remember);
    setUser(d.user);
    return d.user;
  }, []);

  const register = useCallback(async (body) => {
    const d = await api('/auth/register', { method: 'POST', body });
    setToken(d.token, true);
    setUser(d.user);
    return d.user;
  }, []);

  const logout = useCallback(() => { clearToken(); setUser(null); }, []);

  return <Ctx.Provider value={{ user, loading, login, register, logout }}>{children}</Ctx.Provider>;
}
