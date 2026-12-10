import { createContext, useContext, useEffect, useState } from 'react';
import api from '../api/axios';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const raw = localStorage.getItem('user');
    return raw ? JSON.parse(raw) : null;
  });
  const [loading, setLoading] = useState(false);

  /* ============================================================
     LOGIN
     ============================================================ */
  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    localStorage.setItem('token', data.token);
    localStorage.setItem('user', JSON.stringify(data.user));
    setUser(data.user);
    return data.user;
  };

  /* ============================================================
     LOGOUT
     ============================================================ */
  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch (_) {
      // Ignore logout errors
    }
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
  };

  /* ============================================================
     UPDATE USER (Name / Photo / Phone)
     — Topbar ma turant update thay
     ============================================================ */
  const updateUser = (updates) => {
    setUser((prev) => {
      if (!prev) return prev;

      const updated = { ...prev, ...updates };

      // Preserve nested employee object
      if (prev.employee && !updates.employee) {
        updated.employee = prev.employee;
      }

      localStorage.setItem('user', JSON.stringify(updated));
      return updated;
    });
  };

  /* ============================================================
     ROLE HELPERS
     ============================================================ */
  const isAdmin = user?.role === 'admin';
  const isHR = user?.role === 'hr';
  const isEmployee = user?.role === 'employee';
  const isAdminOrHR = isAdmin || isHR;

  /* ============================================================
     AUTO REFRESH — Token check + user reload on mount
     ============================================================ */
  useEffect(() => {
    const token = localStorage.getItem('token');

    if (!token) return;

    setLoading(true);

    api
      .get('/auth/me')
      .then(({ data }) => {
        setUser(data.user);
        localStorage.setItem('user', JSON.stringify(data.user));
      })
      .catch((err) => {
        // Only clear on 401 (token invalid)
        if (err.response?.status === 401) {
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          setUser(null);
        }
        // Network error → keep user (backend down)
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        logout,
        updateUser,          // ✅ Topbar ma photo update mate
        isAdmin,
        isHR,
        isEmployee,
        isAdminOrHR,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);