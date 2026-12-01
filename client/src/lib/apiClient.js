import { appParams } from '@/lib/app-params';

export function apiUrl(path) {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return appParams.apiBaseUrl ? `${appParams.apiBaseUrl}${normalized}` : normalized;
}

export function extractApiError(error, fallback = 'Something went wrong. Please try again.') {
  if (!error) return fallback;

  const data = error.data || error.response?.data;
  const serverMessage =
    data?.error?.message ||
    data?.message ||
    data?.detail;

  if (typeof serverMessage === 'string' && serverMessage.trim()) {
    return serverMessage.trim();
  }

  if (error.message === 'Network Error' || error.code === 'ERR_NETWORK') {
    return 'Cannot reach the backend server. Make sure it is running and try again.';
  }

  if (typeof error.message === 'string' && error.message.trim()) {
    return error.message.trim();
  }

  return fallback;
}

export function isBackendUnavailableError(error) {
  if (!error) return false;
  if (error.status === 502 || error.status === 503 || error.status === 504) return true;
  if (error.response?.status >= 502) return true;
  if (error.status == null && error.response == null) {
    return error.code === 'ERR_NETWORK' || error.message === 'Network Error' || error.name === 'TypeError';
  }
  return false;
}
