import axios from 'axios';

const baseURL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api').replace(/\/+$/, '');

const apiClient = axios.create({
  baseURL,
  timeout: 60000,
});

/**
 * Normalizes Axios/network/API errors into a consistent shape:
 * { code, message, details, status }
 */
export function normalizeApiError(error) {
  if (
    axios.isCancel(error) ||
    error?.code === 'ERR_CANCELED' ||
    error?.name === 'CanceledError'
  ) {
    return {
      status: 0,
      code: 'ERR_CANCELED',
      message: 'Request was canceled.',
      details: null,
      isCanceled: true,
    };
  }

  if (error?.response) {
    const { status, data } = error.response;
    if (data && data.error) {
      return {
        status,
        code: data.error.code || 'API_ERROR',
        message: data.error.message || 'Request failed.',
        details: data.error.details || null,
      };
    }
    return {
      status,
      code: 'HTTP_ERROR',
      message: `Server responded with status ${status}.`,
      details: data instanceof Blob ? data : null,
    };
  }

  if (error?.code === 'ECONNABORTED') {
    return {
      status: 0,
      code: 'TIMEOUT',
      message: 'The request timed out. Please try again.',
      details: null,
    };
  }

  return {
    status: 0,
    code: 'NETWORK_ERROR',
    message:
      'Unable to reach the backend API. Confirm the Node.js server is running on ' +
      baseURL,
    details: null,
  };
}

apiClient.interceptors.response.use(
  (response) => response,
  (error) => Promise.reject(normalizeApiError(error))
);

export default apiClient;
