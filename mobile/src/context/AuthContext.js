import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, setApiToken } from '../services/api';
import { sessionStorage } from '../services/storage';
import { registerPushTokenSafe } from '../services/pushNotifications';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [initializing, setInitializing] = useState(true);
  const [mode, setMode] = useState('guest'); // guest | guardian | child | shared_child
  const [guardianToken, setGuardianToken] = useState(null);
  const [activeToken, setActiveToken] = useState(null);
  const [guardian, setGuardian] = useState(null);
  const [child, setChild] = useState(null);
  const [family, setFamily] = useState(null);
  const [serverClock, setServerClock] = useState(null);

  const hydrateFromToken = useCallback(async (token, savedGuardianToken, savedMode) => {
    setApiToken(token);
    const me = await api.me(token);
    setFamily(me.family || null);
    setServerClock(me.server_clock || null);
    setActiveToken(token);

    if (me.actor_type === 'guardian') {
      setGuardian(me.guardian);
      setChild(null);
      setGuardianToken(token);
      setMode('guardian');
      await sessionStorage.saveSession({
        activeToken: token,
        guardianToken: token,
        mode: 'guardian',
      });
    } else {
      setChild(me.child);
      const isShared = Boolean(me.shared_mode) && Boolean(savedGuardianToken);
      setGuardianToken(isShared ? savedGuardianToken : null);
      setMode(isShared ? 'shared_child' : 'child');
      await sessionStorage.saveSession({
        activeToken: token,
        guardianToken: isShared ? savedGuardianToken : null,
        mode: isShared ? 'shared_child' : 'child',
      });
    }

    registerPushTokenSafe();
    return me;
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const saved = await sessionStorage.loadSession();
        if (saved.activeToken) {
          await hydrateFromToken(saved.activeToken, saved.guardianToken, saved.mode);
        }
      } catch {
        await sessionStorage.clearAll();
        setApiToken(null);
        if (mounted) {
          setMode('guest');
          setGuardian(null);
          setChild(null);
          setFamily(null);
        }
      } finally {
        if (mounted) {
          setInitializing(false);
        }
      }
    })();

    return () => {
      mounted = false;
    };
  }, [hydrateFromToken]);

  const registerGuardian = useCallback(
    async ({ name, email, password, familyName, avatarKey, avatarPhoto }) => {
      const data = await api.register({
        name,
        email,
        password,
        family_name: familyName,
        avatar_key: avatarKey || 'person_mom',
        timezone: 'America/Sao_Paulo',
      });
      await hydrateFromToken(data.access_token, data.access_token, 'guardian');
      if (avatarPhoto?.uri) {
        try {
          await api.uploadGuardianAvatarPhoto(avatarPhoto);
          await hydrateFromToken(data.access_token, data.access_token, 'guardian');
        } catch {
          // Conta ja criada com sucesso; usuario pode reenviar a foto depois em Familia -> PIN/Conta
        }
      }
      return data;
    },
    [hydrateFromToken]
  );

  const loginGuardian = useCallback(
    async ({ email, password }) => {
      const data = await api.login({ email, password });
      await hydrateFromToken(data.access_token, data.access_token, 'guardian');
      return data;
    },
    [hydrateFromToken]
  );

  const loginChildByCode = useCallback(
    async (accessCode) => {
      const data = await api.childLogin(accessCode);
      await hydrateFromToken(data.access_token, null, 'child');
      return data;
    },
    [hydrateFromToken]
  );

  const enterSharedChildMode = useCallback(
    async (childId) => {
      const data = await api.switchToChild(childId);
      const currentGToken = guardianToken || activeToken;
      await hydrateFromToken(data.access_token, currentGToken, 'shared_child');
      return data;
    },
    [activeToken, guardianToken, hydrateFromToken]
  );

  const exitSharedChildMode = useCallback(
    async (pin) => {
      if (!guardianToken) {
        throw new Error('Sessão do responsável não encontrada.');
      }
      await api.verifyPin(pin, activeToken);
      await hydrateFromToken(guardianToken, guardianToken, 'guardian');
    },
    [activeToken, guardianToken, hydrateFromToken]
  );

  const refreshSession = useCallback(async () => {
    if (!activeToken) return null;
    return hydrateFromToken(activeToken, guardianToken, mode);
  }, [activeToken, guardianToken, hydrateFromToken, mode]);

  const logout = useCallback(async () => {
    await sessionStorage.clearAll();
    setApiToken(null);
    setActiveToken(null);
    setGuardianToken(null);
    setGuardian(null);
    setChild(null);
    setFamily(null);
    setServerClock(null);
    setMode('guest');
  }, []);

  return (
    <AuthContext.Provider
      value={{
        initializing,
        mode,
        isGuardian: mode === 'guardian',
        isChild: mode === 'child' || mode === 'shared_child',
        isSharedChild: mode === 'shared_child',
        guardian,
        child,
        family,
        serverClock,
        registerGuardian,
        loginGuardian,
        loginChildByCode,
        enterSharedChildMode,
        exitSharedChildMode,
        refreshSession,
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
    throw new Error('useAuth deve ser usado dentro de AuthProvider');
  }
  return ctx;
}
