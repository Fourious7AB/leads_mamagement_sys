import React, { createContext, useState, useContext, useEffect, useCallback } from 'react';
import { base44 } from '@/api/base44Client';
import { appParams } from '@/lib/app-params';
import { extractApiError, isBackendUnavailableError } from '@/lib/apiClient';

const AuthContext = createContext();

function getStoredToken() {
  if (typeof window === 'undefined') return appParams.token || null;
  try {
    return (
      window.localStorage.getItem('base44_access_token') ||
      window.localStorage.getItem('token') ||
      appParams.token ||
      null
    );
  } catch {
    return appParams.token || null;
  }
}

function clearStoredTokens() {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem('base44_access_token');
    window.localStorage.removeItem('token');
  } catch {
    // ignore storage errors
  }
}

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoadingAuth, setIsLoadingAuth] = useState(true);
  const [isLoadingPublicSettings, setIsLoadingPublicSettings] = useState(true);
  const [authError, setAuthError] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [appPublicSettings, setAppPublicSettings] = useState(null); // Contains only { id, public_settings }

  const checkUserAuth = useCallback(async () => {
    try {
      setIsLoadingAuth(true);
      setAuthError(null);
      const currentUser = await base44.auth.me();
      setUser(currentUser);
      setIsAuthenticated(true);
      setIsLoadingAuth(false);
      setAuthChecked(true);
      return currentUser;
    } catch (error) {
      console.error('User auth check failed:', error);
      setIsLoadingAuth(false);
      setIsAuthenticated(false);
      setUser(null);
      setAuthChecked(true);

      if (isBackendUnavailableError(error)) {
        setAuthError({
          type: 'backend_unavailable',
          message: extractApiError(error, 'Cannot reach the CRM backend server.'),
        });
      } else if (error.status === 401 || error.status === 403) {
        clearStoredTokens();
        setAuthError({
          type: 'auth_required',
          message: 'Authentication required',
        });
      } else {
        setAuthError({
          type: 'unknown',
          message: extractApiError(error, 'Could not verify your session.'),
        });
      }
      return null;
    }
  }, []);

  const checkAppState = useCallback(async () => {
    try {
      setIsLoadingPublicSettings(true);
      setIsLoadingAuth(true);
      setAuthError(null);

      try {
        const publicSettings = await base44.app.getPublicSettings();
        setAppPublicSettings(publicSettings);

        const activeToken = getStoredToken();
        if (activeToken) {
          base44.setToken(activeToken);
          await checkUserAuth();
        } else {
          setUser(null);
          setIsLoadingAuth(false);
          setIsAuthenticated(false);
          setAuthChecked(true);
        }
        setIsLoadingPublicSettings(false);
      } catch (appError) {
        console.error('App state check failed:', appError);

        if (isBackendUnavailableError(appError)) {
          setAuthError({
            type: 'backend_unavailable',
            message: extractApiError(appError, 'Cannot connect to the CRM backend server. Ensure it is running on port 8080.'),
          });
        } else if (appError.status === 403 && appError.data?.extra_data?.reason) {
          const reason = appError.data.extra_data.reason;
          if (reason === 'auth_required') {
            setAuthError({
              type: 'auth_required',
              message: 'Authentication required',
            });
          } else if (reason === 'user_not_registered') {
            setAuthError({
              type: 'user_not_registered',
              message: 'User not registered for this app',
            });
          } else {
            setAuthError({
              type: reason,
              message: extractApiError(appError, 'Failed to load app'),
            });
          }
        } else {
          setAuthError({
            type: 'unknown',
            message: extractApiError(appError, 'Failed to load app'),
          });
        }
        setIsLoadingPublicSettings(false);
        setIsLoadingAuth(false);
        setAuthChecked(true);
      }
    } catch (error) {
      console.error('Unexpected error:', error);
      setAuthError({
        type: 'unknown',
        message: extractApiError(error, 'An unexpected error occurred'),
      });
      setIsLoadingPublicSettings(false);
      setIsLoadingAuth(false);
      setAuthChecked(true);
    }
  }, [checkUserAuth]);

  useEffect(() => {
    checkAppState();
  }, [checkAppState]);

  const setSession = useCallback((accessToken, nextUser = null) => {
    if (accessToken) {
      base44.setToken(accessToken);
    }
    if (nextUser) {
      setUser(nextUser);
      setIsAuthenticated(true);
      setAuthError(null);
      setAuthChecked(true);
      setIsLoadingAuth(false);
    }
  }, []);

  const logout = useCallback((shouldRedirect = true) => {
    clearStoredTokens();
    setUser(null);
    setIsAuthenticated(false);
    setAuthError({ type: 'auth_required', message: 'Signed out' });
    base44.cleanup?.();

    if (typeof window !== 'undefined') {
      const target = shouldRedirect ? '/login' : '/login';
      window.location.assign(target);
    }
  }, []);

  const navigateToLogin = useCallback(() => {
    if (typeof window !== 'undefined') {
      window.location.assign('/login');
    }
  }, []);

  return (
    <AuthContext.Provider value={{
      user,
      isAuthenticated,
      isLoadingAuth,
      isLoadingPublicSettings,
      authError,
      appPublicSettings,
      authChecked,
      setSession,
      logout,
      navigateToLogin,
      checkUserAuth,
      checkAppState
    }}>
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
