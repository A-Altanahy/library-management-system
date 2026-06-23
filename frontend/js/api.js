/**
 * API Client — Centralized HTTP client with JWT authentication
 */
const API = {
    baseUrl: window.location.hostname === 'localhost' && window.location.port !== '80' && window.location.port !== '' ? 'http://localhost:8000/api' : '/api',

    /**
     * Get the stored JWT token
     */
    getToken() {
        return localStorage.getItem('token');
    },

    /**
     * Set the JWT token
     */
    setToken(token) {
        localStorage.setItem('token', token);
    },

    /**
     * Remove the JWT token
     */
    removeToken() {
        localStorage.removeItem('token');
    },

    /**
     * Get stored user data
     */
    getUser() {
        const data = localStorage.getItem('user');
        return data ? JSON.parse(data) : null;
    },

    /**
     * Set user data
     */
    setUser(user) {
        localStorage.setItem('user', JSON.stringify(user));
    },

    /**
     * Remove user data
     */
    removeUser() {
        localStorage.removeItem('user');
    },

    /**
     * Build request headers
     */
    headers(includeAuth = true) {
        const h = { 'Content-Type': 'application/json' };
        if (includeAuth && this.getToken()) {
            h['Authorization'] = `Bearer ${this.getToken()}`;
        }
        return h;
    },

    /**
     * Generic fetch wrapper with error handling
     */
    async request(method, endpoint, body = null, includeAuth = true) {
        const url = `${this.baseUrl}${endpoint}`;
        const options = {
            method,
            headers: this.headers(includeAuth),
        };

        if (body && method !== 'GET') {
            options.body = JSON.stringify(body);
        }

        try {
            const response = await fetch(url, options);

            if (response.status === 401) {
                this.removeToken();
                this.removeUser();
                window.location.reload();
                throw new Error('Session expired. Please login again.');
            }

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.detail || `Request failed with status ${response.status}`);
            }

            return data;
        } catch (error) {
            if (error.message.includes('Failed to fetch')) {
                throw new Error('Unable to connect to the server. Please check if the backend is running.');
            }
            throw error;
        }
    },

    // Convenience methods
    get(endpoint, auth = true) { return this.request('GET', endpoint, null, auth); },
    post(endpoint, body, auth = true) { return this.request('POST', endpoint, body, auth); },
    put(endpoint, body, auth = true) { return this.request('PUT', endpoint, body, auth); },
    delete(endpoint, auth = true) { return this.request('DELETE', endpoint, null, auth); },
};
