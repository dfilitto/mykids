import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

const KEYS = {
  GUARDIAN_TOKEN: 'mykids_guardian_token',
  ACTIVE_TOKEN: 'mykids_active_token',
  MODE: 'mykids_session_mode', // guardian | child | shared_child
};

async function setItem(key, value) {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.localStorage) {
      if (value == null) {
        window.localStorage.removeItem(key);
      } else {
        window.localStorage.setItem(key, String(value));
      }
    }
    return;
  }

  if (value == null) {
    await SecureStore.deleteItemAsync(key);
  } else {
    await SecureStore.setItemAsync(key, String(value));
  }
}

async function getItem(key) {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage.getItem(key);
    }
    return null;
  }
  return SecureStore.getItemAsync(key);
}

export const sessionStorage = {
  KEYS,
  setItem,
  getItem,
  async saveSession({ activeToken, guardianToken, mode }) {
    await setItem(KEYS.ACTIVE_TOKEN, activeToken || null);
    await setItem(KEYS.GUARDIAN_TOKEN, guardianToken || null);
    await setItem(KEYS.MODE, mode || null);
  },
  async loadSession() {
    const [activeToken, guardianToken, mode] = await Promise.all([
      getItem(KEYS.ACTIVE_TOKEN),
      getItem(KEYS.GUARDIAN_TOKEN),
      getItem(KEYS.MODE),
    ]);
    return { activeToken, guardianToken, mode };
  },
  async clearAll() {
    await Promise.all([
      setItem(KEYS.ACTIVE_TOKEN, null),
      setItem(KEYS.GUARDIAN_TOKEN, null),
      setItem(KEYS.MODE, null),
    ]);
  },
};
