import axios from 'axios';

const API_URL = 'http://localhost:5000/api';

// Create axios instance
const api = axios.create({
    baseURL: API_URL,
    headers: {
        'Content-Type': 'application/json',
    },
});

// Add token to requests if it exists
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('token');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// Handle response errors
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            localStorage.removeItem('token');
            localStorage.removeItem('adminEmail');
            window.location.href = '/';
        }
        return Promise.reject(error);
    }
);

// Auth API
export const authAPI = {
    login: async (email, password) => {
        const response = await api.post('/auth/login', { email, password });
        if (response.data.token) {
            localStorage.setItem('token', response.data.token);
            localStorage.setItem('adminEmail', response.data.email);
        }
        return response.data;
    },

    changePassword: async (oldPassword, newPassword) => {
        const response = await api.post('/auth/change-password', {
            oldPassword,
            newPassword,
        });
        return response.data;
    },

    logout: () => {
        localStorage.removeItem('token');
        localStorage.removeItem('adminEmail');
    },

    isAuthenticated: () => {
        return !!localStorage.getItem('token');
    },

    getAdminEmail: () => {
        return localStorage.getItem('adminEmail') || 'admin@4you.com';
    },
};

// Users API
export const usersAPI = {
    getAll: async () => {
        const response = await api.get('/users');
        return response.data;
    },

    getById: async (id) => {
        const response = await api.get(`/users/${id}`);
        return response.data;
    },

    create: async (userData) => {
        const response = await api.post('/users', userData);
        return response.data;
    },

    update: async (id, userData) => {
        const response = await api.put(`/users/${id}`, userData);
        return response.data;
    },

    delete: async (id) => {
        const response = await api.delete(`/users/${id}`);
        return response.data;
    },
};

// Plans API
export const plansAPI = {
    getAll: async () => {
        const response = await api.get('/plans');
        return response.data;
    },

    getById: async (id) => {
        const response = await api.get(`/plans/${id}`);
        return response.data;
    },

    create: async (planData) => {
        const response = await api.post('/plans', planData);
        return response.data;
    },

    update: async (id, planData) => {
        const response = await api.put(`/plans/${id}`, planData);
        return response.data;
    },

    delete: async (id) => {
        const response = await api.delete(`/plans/${id}`);
        return response.data;
    },
};

export default api;
