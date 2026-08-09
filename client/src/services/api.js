let accessToken = null;
let refreshSubscribers = [];
let isRefreshing = false;

export const setAccessToken = (token) => {
  accessToken = token;
};

export const getAccessToken = () => {
  return accessToken;
};

// Queue callbacks to retry pending requests after token refresh
const subscribeTokenRefresh = (cb) => {
  refreshSubscribers.push(cb);
};

const onRefreshed = (token) => {
  refreshSubscribers.map((cb) => cb(token));
  refreshSubscribers = [];
};

/**
 * Custom request wrapper around fetch
 */
const request = async (url, options = {}) => {
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers
  };

  // Inject Access Token if present
  if (accessToken) {
    headers['Authorization'] = `Bearer ${accessToken}`;
  }

  const config = {
    ...options,
    headers
  };

  const response = await fetch(url, config);

  // If unauthorized, attempt silent refresh
  if (response.status === 401 && !options._retry) {
    if (isRefreshing) {
      return new Promise((resolve) => {
        subscribeTokenRefresh((token) => {
          options._retry = true;
          if (options.headers) {
            options.headers['Authorization'] = `Bearer ${token}`;
          }
          resolve(request(url, options));
        });
      });
    }

    options._retry = true;
    isRefreshing = true;

    try {
      const refreshResponse = await fetch('/api/auth/refresh', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });

      if (refreshResponse.ok) {
        const refreshData = await refreshResponse.json();
        const newAccessToken = refreshData.data.accessToken;
        
        setAccessToken(newAccessToken);
        isRefreshing = false;
        onRefreshed(newAccessToken);

        // Retry original request
        if (config.headers) {
          config.headers['Authorization'] = `Bearer ${newAccessToken}`;
        }
        return await fetch(url, config);
      }
    } catch (err) {
      console.error('Silent refresh failed:', err);
    } finally {
      isRefreshing = false;
    }

    // If refresh fails, clear token and bubble up error
    setAccessToken(null);
    window.dispatchEvent(new CustomEvent('auth-logout-event'));
  }

  return response;
};

export const api = {
  get: (url, options) => request(url, { ...options, method: 'GET' }),
  post: (url, body, options) => request(url, { ...options, method: 'POST', body: JSON.stringify(body) }),
  put: (url, body, options) => request(url, { ...options, method: 'PUT', body: JSON.stringify(body) }),
  patch: (url, body, options) => request(url, { ...options, method: 'PATCH', body: JSON.stringify(body) }),
  delete: (url, options) => request(url, { ...options, method: 'DELETE' })
};
