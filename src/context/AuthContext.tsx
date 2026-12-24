import React, { createContext, useContext, useState, useEffect } from 'react';
import { AuthUser, UserProfile, WardrobeItem, OutfitRecommendation } from '../types';
import { apiFetch, clearCsrfToken, setCsrfToken } from '../utils/apiClient';

interface UserData {
  profile: UserProfile | null;
  wardrobe: WardrobeItem[];
  savedLooks: OutfitRecommendation[];
  historyLooks: OutfitRecommendation[];
}

interface AuthContextType {
  user: AuthUser | null;
  isLoadingAuth: boolean;
  showAuthModal: boolean;
  authModalTab: 'login' | 'signup' | 'forgot' | 'onboarding';
  modalPrompt: string | null;
  openAuthModal: (tab?: 'login' | 'signup' | 'forgot' | 'onboarding' | 'register', prompt?: string) => void;
  closeAuthModal: () => void;
  setAuthModalTab: (tab: 'login' | 'signup' | 'forgot' | 'onboarding' | 'register') => void;
  login: (email: string, password: string, rememberMe?: boolean) => Promise<{ success: boolean; error?: string }>;
  register: (
    name: string,
    email: string,
    password: string,
    confirmPassword: string,
    termsAccepted: boolean
  ) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  requestPasswordReset: (
    email: string
  ) => Promise<{ success: boolean; message?: string; error?: string; emailConfigured?: boolean }>;
  resetPassword: (
    token: string,
    newPassword: string
  ) => Promise<{ success: boolean; message?: string; error?: string }>;
  loadUserData: () => Promise<UserData | null>;
  saveUserDataToServer: (data: UserData) => Promise<boolean>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoadingAuth, setIsLoadingAuth] = useState<boolean>(true);

  // Auth Modal State
  const [showAuthModal, setShowAuthModal] = useState<boolean>(false);
  const [authModalTab, setAuthModalTab] = useState<'login' | 'signup' | 'forgot' | 'onboarding'>('login');
  const [modalPrompt, setModalPrompt] = useState<string | null>(null);

  const handleSetAuthModalTab = (tab: 'login' | 'signup' | 'forgot' | 'onboarding' | 'register') => {
    const targetTab = tab === 'register' ? 'signup' : tab;
    setAuthModalTab(targetTab);
  };

  const openAuthModal = (
    tab: 'login' | 'signup' | 'forgot' | 'onboarding' | 'register' = 'login',
    prompt?: string
  ) => {
    const targetTab = tab === 'register' ? 'signup' : tab;
    setAuthModalTab(targetTab);
    setModalPrompt(prompt || null);
    setShowAuthModal(true);
  };

  const closeAuthModal = () => {
    setShowAuthModal(false);
    setModalPrompt(null);
  };

  // Restore session from server-managed HttpOnly cookie on mount and scrub any legacy localStorage auth tokens
  useEffect(() => {
    try {
      localStorage.removeItem('styleai_auth_token');
      localStorage.removeItem('styleai_token');
    } catch {
      // Ignore storage restrictions
    }

    const checkSession = async () => {
      try {
        const res = await apiFetch('/api/auth/me');
        const data = await res.json();
        if (res.ok && data.success && data.user) {
          setCsrfToken(typeof data.csrfToken === 'string' ? data.csrfToken : null);
          setUser(data.user);
        } else {
          clearCsrfToken();
          setUser(null);
        }
      } catch (err) {
        console.error('Failed to verify authentication session:', err);
        clearCsrfToken();
        setUser(null);
      } finally {
        setIsLoadingAuth(false);
      }
    };

    checkSession();
  }, []);

  const login = async (email: string, password: string, rememberMe = true) => {
    try {
      const res = await apiFetch('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password, rememberMe }),
      });
      const data = await res.json();

      if (res.ok && data.success && data.user) {
        setCsrfToken(typeof data.csrfToken === 'string' ? data.csrfToken : null);
        setUser(data.user);
        closeAuthModal();
        return { success: true };
      } else {
        return { success: false, error: data.error || 'Incorrect email or password.' };
      }
    } catch {
      return { success: false, error: 'Something went wrong. Please try again.' };
    }
  };

  const register = async (
    name: string,
    email: string,
    password: string,
    confirmPassword: string,
    termsAccepted: boolean
  ) => {
    try {
      const res = await apiFetch('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ name, email, password, confirmPassword, termsAccepted }),
      });
      const data = await res.json();

      if (res.ok && data.success && data.user) {
        setCsrfToken(typeof data.csrfToken === 'string' ? data.csrfToken : null);
        setUser(data.user);
        setAuthModalTab('onboarding');
        setShowAuthModal(true);
        return { success: true };
      } else {
        return { success: false, error: data.error || 'Registration failed.' };
      }
    } catch {
      return { success: false, error: 'Something went wrong. Please try again.' };
    }
  };

  const logout = async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } catch (err) {
      console.error('Logout error:', err);
    } finally {
      try {
        localStorage.removeItem('styleai_auth_token');
        localStorage.removeItem('styleai_token');
      } catch {
        // Ignore storage errors
      }
      clearCsrfToken();
      setUser(null);
    }
  };

  const requestPasswordReset = async (email: string) => {
    try {
      const res = await apiFetch('/api/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      return {
        success: Boolean(res.ok && data.success),
        message: data.message,
        error: data.error,
        emailConfigured: data.emailConfigured,
      };
    } catch {
      return { success: false, error: 'Something went wrong. Please try again.' };
    }
  };

  const resetPassword = async (resetToken: string, newPassword: string) => {
    try {
      const res = await apiFetch('/api/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token: resetToken, newPassword }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        clearCsrfToken();
        setUser(null);
      }
      return { success: Boolean(res.ok && data.success), message: data.message, error: data.error };
    } catch {
      return { success: false, error: 'Something went wrong. Please try again.' };
    }
  };

  const loadUserData = async (): Promise<UserData | null> => {
    try {
      const res = await apiFetch('/api/user/data');
      if (res.status === 401) {
        clearCsrfToken();
        setUser(null);
        return null;
      }
      const data = await res.json();
      if (res.ok && data.success) {
        return {
          profile: data.profile || null,
          wardrobe: data.wardrobe || [],
          savedLooks: data.savedLooks || [],
          historyLooks: data.historyLooks || [],
        };
      }
    } catch (err) {
      console.error('Error fetching user data from server:', err);
    }
    return null;
  };

  const saveUserDataToServer = async (dataPayload: UserData): Promise<boolean> => {
    try {
      const res = await apiFetch('/api/user/data', {
        method: 'POST',
        body: JSON.stringify(dataPayload),
      });
      if (res.status === 401) {
        clearCsrfToken();
        setUser(null);
        return false;
      }
      const resData = await res.json();
      return res.ok && resData.success === true;
    } catch (err) {
      console.error('Error saving user data to server:', err);
      return false;
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoadingAuth,
        showAuthModal,
        authModalTab,
        modalPrompt,
        openAuthModal,
        closeAuthModal,
        setAuthModalTab: handleSetAuthModalTab,
        login,
        register,
        logout,
        requestPasswordReset,
        resetPassword,
        loadUserData,
        saveUserDataToServer,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
