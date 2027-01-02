import { Platform } from 'react-native';

export const API_BASE_URL = (
  process.env.EXPO_PUBLIC_API_URL || 'https://mykids.dfilitto.com.br/api/v1'
).replace(/\/$/, '');

let currentToken = null;
const imageCache = new Map();

export function setApiToken(token) {
  if (currentToken !== (token || null)) {
    imageCache.clear();
  }
  currentToken = token || null;
}

export function getApiToken() {
  return currentToken;
}

export class ApiError extends Error {
  constructor(message, { status = 0, code = 'UNKNOWN_ERROR', details = null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

async function request(path, { method = 'GET', body = null, token = undefined, isFormData = false } = {}) {
  const authToken = token !== undefined ? token : currentToken;
  const headers = {
    Accept: 'application/json',
  };

  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  let payload = undefined;
  if (body !== null && body !== undefined) {
    if (isFormData) {
      payload = body;
    } else {
      headers['Content-Type'] = 'application/json';
      payload = JSON.stringify(body);
    }
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: payload,
    });
  } catch (networkErr) {
    const detail = networkErr?.message ? ` (${networkErr.message})` : '';
    throw new ApiError(
      `Não foi possível conectar ao servidor MyKids. Verifique sua internet.${detail}`,
      {
        status: 0,
        code: 'NETWORK_ERROR',
      }
    );
  }

  const text = await response.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }

  if (!response.ok || (json && json.success === false)) {
    const errObj = json?.error || {};
    throw new ApiError(errObj.message || `Erro na requisição (${response.status}).`, {
      status: response.status,
      code: errObj.code || 'HTTP_ERROR',
      details: errObj.details || null,
    });
  }

  return json?.data ?? json;
}

function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  let result = '';
  let i = 0;

  while (i < bytes.length) {
    const a = bytes[i++];
    const b = i < bytes.length ? bytes[i++] : 0;
    const c = i < bytes.length ? bytes[i++] : 0;
    const padB = i - 1 > bytes.length;
    const padC = i > bytes.length;

    const triple = (a << 16) | (b << 8) | c;
    result += chars[(triple >> 18) & 63];
    result += chars[(triple >> 12) & 63];
    result += padB ? '=' : chars[(triple >> 6) & 63];
    result += padC ? '=' : chars[triple & 63];
  }

  return result;
}

export const api = {
  // Health
  health: () => request('/health'),

  // Auth
  register: (payload) => request('/auth/register', { method: 'POST', body: payload, token: null }),
  login: (payload) => request('/auth/login', { method: 'POST', body: payload, token: null }),
  childLogin: (accessCode) =>
    request('/auth/child-login', { method: 'POST', body: { access_code: accessCode }, token: null }),
  me: (tokenOverride) => request('/auth/me', { token: tokenOverride }),
  updateGuardianProfile: (payload) => request('/auth/profile', { method: 'PATCH', body: payload }),
  async uploadGuardianAvatarPhoto(photo) {
    if (photo?.base64) {
      const res = await request('/auth/avatar-photo', {
        method: 'POST',
        body: { photo_base64: photo.base64 },
      });
      imageCache.clear();
      return res;
    }
    const formData = new FormData();
    if (Platform.OS === 'web') {
      const res = await fetch(photo.uri);
      const blob = await res.blob();
      formData.append('photo', blob, photo.name || 'avatar.jpg');
    } else {
      formData.append('photo', {
        uri: photo.uri,
        name: photo.name || 'avatar.jpg',
        type: photo.type || 'image/jpeg',
      });
    }
    return request('/auth/avatar-photo', { method: 'POST', body: formData, isFormData: true });
  },
  setPin: (pin, password) => request('/auth/pin', { method: 'POST', body: { pin, password } }),
  verifyPin: (pin, tokenOverride) =>
    request('/auth/verify-pin', { method: 'POST', body: { pin }, token: tokenOverride }),
  switchToChild: (childId) => request(`/auth/switch-to-child/${childId}`, { method: 'POST' }),

  // Family
  getFamily: () => request('/family'),
  updateFamily: (payload) => request('/family', { method: 'PATCH', body: payload }),

  // Children
  listChildren: () => request('/children'),
  createChild: (payload) => request('/children', { method: 'POST', body: payload }),
  updateChild: (childId, payload) => request(`/children/${childId}`, { method: 'PATCH', body: payload }),
  updateChildProfile: (childId, payload) =>
    request(`/children/${childId}/profile`, { method: 'PATCH', body: payload }),
  regenerateChildCode: (childId) =>
    request(`/children/${childId}/regenerate-code`, { method: 'POST' }),
  async uploadChildAvatarPhoto(childId, photo) {
    if (photo?.base64) {
      const res = await request(`/children/${childId}/avatar-photo`, {
        method: 'POST',
        body: { photo_base64: photo.base64 },
      });
      imageCache.clear();
      return res;
    }
    const formData = new FormData();
    if (Platform.OS === 'web') {
      const res = await fetch(photo.uri);
      const blob = await res.blob();
      formData.append('photo', blob, photo.name || 'avatar.jpg');
    } else {
      formData.append('photo', {
        uri: photo.uri,
        name: photo.name || 'avatar.jpg',
        type: photo.type || 'image/jpeg',
      });
    }
    return request(`/children/${childId}/avatar-photo`, {
      method: 'POST',
      body: formData,
      isFormData: true,
    });
  },
  async fetchProtectedImage(relativeUrl) {
    if (!relativeUrl) return null;
    if (imageCache.has(relativeUrl)) {
      return imageCache.get(relativeUrl);
    }

    const origin = API_BASE_URL.replace(/\/api\/v1$/, '');
    const fullUrl = relativeUrl.startsWith('http') ? relativeUrl : `${origin}${relativeUrl}`;
    const headers = {};
    if (currentToken) {
      headers.Authorization = `Bearer ${currentToken}`;
    }

    const res = await fetch(fullUrl, { headers });
    if (!res.ok) return null;

    const mime = res.headers.get('content-type') || 'image/jpeg';
    const buffer = await res.arrayBuffer();
    const dataUri = `data:${mime};base64,${arrayBufferToBase64(buffer)}`;
    imageCache.set(relativeUrl, dataUri);
    return dataUri;
  },
  getChildDashboard: (childId) => request(`/children/${childId}/dashboard`),

  // Tasks & Schedule
  listTaskPresets: () => request('/task-presets'),
  createTasksFromPresets: (payload) =>
    request('/tasks/from-presets', { method: 'POST', body: payload }),
  listTasks: () => request('/tasks'),
  createTask: (payload) => request('/tasks', { method: 'POST', body: payload }),
  updateTask: (taskId, payload) => request(`/tasks/${taskId}`, { method: 'PATCH', body: payload }),
  deleteTask: (taskId) => request(`/tasks/${taskId}`, { method: 'DELETE' }),
  getChildSchedule: (childId, query = '') =>
    request(`/children/${childId}/schedule${query ? `?${query}` : ''}`),

  async submitTask(taskId, { photo, childNote }) {
    // Envia via JSON base64 comprimido (evita bug de FormData + fetch no React Native Android)
    if (!photo || photo.base64) {
      return request(`/tasks/${taskId}/submit`, {
        method: 'POST',
        body: {
          child_note: childNote && childNote.trim() ? childNote.trim() : null,
          photo_base64: photo?.base64 || null,
        },
      });
    }

    const formData = new FormData();
    if (childNote && childNote.trim()) {
      formData.append('child_note', childNote.trim());
    }

    if (photo && photo.uri) {
      if (Platform.OS === 'web') {
        const res = await fetch(photo.uri);
        const blob = await res.blob();
        formData.append('photo', blob, photo.name || 'tarefa.jpg');
      } else {
        formData.append('photo', {
          uri: photo.uri,
          name: photo.name || 'tarefa.jpg',
          type: photo.type || 'image/jpeg',
        });
      }
    }

    return request(`/tasks/${taskId}/submit`, {
      method: 'POST',
      body: formData,
      isFormData: true,
    });
  },

  // Executions & Photos
  getPendingReviews: () => request('/executions/pending-review'),
  reviewExecution: (executionId, payload) =>
    request(`/executions/${executionId}/review`, { method: 'POST', body: payload }),

  async fetchExecutionPhoto(executionId) {
    const headers = {};
    if (currentToken) {
      headers.Authorization = `Bearer ${currentToken}`;
    }

    const res = await fetch(`${API_BASE_URL}/executions/${executionId}/photo`, { headers });

    if (res.status === 410) {
      let details = {};
      try {
        const json = await res.json();
        details = json?.error?.details || {};
      } catch {}
      return { removed: true, photoStatus: details.photo_status || 'deleted_on_review', dataUri: null };
    }

    if (!res.ok) {
      return { removed: true, photoStatus: 'unavailable', dataUri: null };
    }

    const mime = res.headers.get('content-type') || 'image/jpeg';
    const buffer = await res.arrayBuffer();
    const base64 = arrayBufferToBase64(buffer);
    return {
      removed: false,
      photoStatus: 'stored',
      dataUri: `data:${mime};base64,${base64}`,
    };
  },

  // Rewards
  listRewardPresets: () => request('/reward-presets'),
  createRewardsFromPresets: (payload) =>
    request('/rewards/from-presets', { method: 'POST', body: payload }),
  listRewards: () => request('/rewards'),
  createReward: (payload) => request('/rewards', { method: 'POST', body: payload }),
  updateReward: (rewardId, payload) =>
    request(`/rewards/${rewardId}`, { method: 'PATCH', body: payload }),
  deliverUnlockedReward: (unlockedId) =>
    request(`/unlocked-rewards/${unlockedId}/deliver`, { method: 'POST' }),

  // Finance
  getTransactions: (childId, page = 1) =>
    request(`/children/${childId}/transactions?page=${page}&limit=30`),
  grantBonus: (childId, payload) =>
    request(`/children/${childId}/bonus`, { method: 'POST', body: payload }),
  listRedemptions: (status = '') =>
    request(`/redemptions${status ? `?status=${status}` : ''}`),
  requestRedemption: (payload) => request('/redemptions', { method: 'POST', body: payload }),
  reviewRedemption: (redemptionId, payload) =>
    request(`/redemptions/${redemptionId}/review`, { method: 'POST', body: payload }),
  listGoals: (childId) => request(`/children/${childId}/goals`),
  createGoal: (childId, payload) =>
    request(`/children/${childId}/goals`, { method: 'POST', body: payload }),
  depositGoal: (goalId, coinsAmount) =>
    request(`/goals/${goalId}/deposit`, { method: 'POST', body: { coins_amount: coinsAmount } }),
  withdrawGoal: (goalId, coinsAmount) =>
    request(`/goals/${goalId}/withdraw`, { method: 'POST', body: { coins_amount: coinsAmount } }),
  completeGoal: (goalId) => request(`/goals/${goalId}/complete`, { method: 'POST' }),

  // Devices (Expo Push)
  registerDevice: (expoPushToken, platform) =>
    request('/devices/register', {
      method: 'POST',
      body: { expo_push_token: expoPushToken, platform },
    }),
  unregisterDevice: (expoPushToken) =>
    request('/devices/unregister', {
      method: 'DELETE',
      body: { expo_push_token: expoPushToken },
    }),
};
