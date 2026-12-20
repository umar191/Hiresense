import axios from 'axios';

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api',
});

// Add a request interceptor to include the JWT token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

/** Turn any thrown value (Axios error, Error, string) into a user-facing message. */
export const getErrorMessage = (err: unknown, fallback = 'Something went wrong. Please try again.'): string => {
  if (axios.isAxiosError(err)) {
    const apiError = (err.response?.data as { error?: unknown } | undefined)?.error;
    if (typeof apiError === 'string') return apiError;
    if (err.response?.status === 429) return 'Too many requests. Please wait and try again.';
    if (!err.response) return 'Cannot reach the server. Is the backend running?';
    return fallback;
  }
  if (err instanceof Error && err.message) return err.message;
  return fallback;
};

export default api;
