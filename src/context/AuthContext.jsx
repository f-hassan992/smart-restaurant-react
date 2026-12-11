// Login state. The backend checks the password and returns a JWT token;
// the token is kept in localStorage so the user stays logged in after a refresh.
import { createContext, useContext, useEffect, useState } from 'react';
import { apiRequest, getToken, saveToken, clearToken } from '../api/client.js';
import { tagFromApi, tagToApi } from '../api/dietary.js';

const AuthContext = createContext(null);

// The user object the rest of the app uses (the API never sends the password).
function formatUser(apiUser) {
  return {
    id: apiUser.id,
    name: apiUser.name,
    email: apiUser.email,
    phone: apiUser.phone || '',
    dietary: tagFromApi(apiUser.dietary),
    role: apiUser.role,
  };
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // true while we check a saved token with the backend
  const [loading, setLoading] = useState(Boolean(getToken()));

  // Session restore: if a token was saved, ask the backend who it belongs to.
  useEffect(() => {
    if (!getToken()) return;

    apiRequest('/auth/me')
      .then((data) => setUser(formatUser(data.user)))
      .catch(() => clearToken()) // expired or invalid token
      .finally(() => setLoading(false));
  }, []);

  const role = user ? user.role : null;

  // Saves the token and the user after login or register.
  const startSession = (data) => {
    saveToken(data.token);
    const loggedInUser = formatUser(data.user);
    setUser(loggedInUser);
    return loggedInUser;
  };

  // POST /api/auth/register. Returns { ok } or { ok, error }.
  const register = async ({ name, email, phone, dietary, password }) => {
    try {
      const data = await apiRequest('/auth/register', {
        method: 'POST',
        body: {
          name: name.trim(),
          email: email.trim().toLowerCase(),
          phone: phone.trim(),
          dietary: tagToApi(dietary),
          password,
        },
      });
      startSession(data);
      return { ok: true };
    } catch (error) {
      return { ok: false, error: error.message };
    }
  };

  // POST /api/auth/login. Returns { ok, role } or { ok, error }.
  const login = async (email, password) => {
    try {
      const data = await apiRequest('/auth/login', {
        method: 'POST',
        body: { email: email.trim().toLowerCase(), password },
      });
      const loggedInUser = startSession(data);
      return { ok: true, role: loggedInUser.role };
    } catch (error) {
      return { ok: false, error: error.message };
    }
  };

  // JWT is stateless: logging out means deleting the token.
  const logout = () => {
    apiRequest('/auth/logout', { method: 'POST' }).catch(() => {});
    clearToken();
    setUser(null);
  };

  // PUT /api/users/profile (name, phone, dietary preference).
  const updateProfile = async (changes) => {
    try {
      const data = await apiRequest('/users/profile', {
        method: 'PUT',
        body: { ...changes, dietary: tagToApi(changes.dietary) },
      });
      setUser(formatUser(data.user));
      return { ok: true };
    } catch (error) {
      return { ok: false, error: error.message };
    }
  };

  return (
    <AuthContext.Provider
      value={{ user, role, loading, register, login, logout, updateProfile }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  return useContext(AuthContext);
}