import { User } from '../../types';
import { apiService } from '../../services/apiService';
import type { AppSlice } from '../types';

const USER_SESSION_KEY = 'wangik_user_session';

const getInitialUser = (): User | null => {
  try {
    const saved = localStorage.getItem(USER_SESSION_KEY);
    return saved ? JSON.parse(saved) : null;
  } catch {
    return null;
  }
};

export interface AuthSlice {
  user: User | null;
  setUser: (user: User | null) => void;
  login: (email: string, password?: string, role?: 'customer' | 'admin') => Promise<User>;
  register: (name: string, email: string, password?: string, role?: 'customer' | 'admin') => Promise<User>;
  logout: () => void;
}

export const createAuthSlice: AppSlice<AuthSlice> = (set) => ({
  user: getInitialUser(),

  setUser: (user) => {
    if (user) {
      localStorage.setItem(USER_SESSION_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(USER_SESSION_KEY);
    }
    set({ user });
  },

  login: async (email, password, role = 'customer') => {
    const loggedInUser = await apiService.auth.login(email, password, role);
    localStorage.setItem(USER_SESSION_KEY, JSON.stringify(loggedInUser));
    set({ user: loggedInUser, isAdminView: loggedInUser.role === 'admin' });
    return loggedInUser;
  },

  register: async (name, email, password, role = 'customer') => {
    const registeredUser = await apiService.auth.register(name, email, password, role);
    localStorage.setItem(USER_SESSION_KEY, JSON.stringify(registeredUser));
    set({ user: registeredUser, isAdminView: registeredUser.role === 'admin' });
    return registeredUser;
  },

  logout: () => {
    localStorage.removeItem(USER_SESSION_KEY);
    set({ user: null, isAdminView: false, cart: [] });
  },
});
