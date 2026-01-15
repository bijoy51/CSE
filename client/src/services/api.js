import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const api = axios.create({
    baseURL: API_BASE_URL,
    headers: {
        'Content-Type': 'application/json'
    }
});

// Request interceptor to add auth token
api.interceptors.request.use(
    (config) => {
        const adminToken = localStorage.getItem('adminToken');
        const teacherToken = localStorage.getItem('teacherToken');
        const studentToken = localStorage.getItem('studentToken');

        // Use admin token for admin routes
        if (config.url.includes('/admin') || config.url.includes('/sessions') ||
            config.url.includes('/courses') || config.url.includes('/teachers') ||
            (config.url.includes('/students') && !config.url.includes('/student-auth'))) {
            if (adminToken) {
                config.headers.Authorization = `Bearer ${adminToken}`;
            }
        }

        // Use teacher token for attendance/tutorials
        if (config.url.includes('/attendance') || config.url.includes('/tutorials')) {
            if (teacherToken) {
                config.headers.Authorization = `Bearer ${teacherToken}`;
            }
        }

        // Use student token for student-auth dashboard
        if (config.url.includes('/student-auth/dashboard') || config.url.includes('/student-auth/verify')) {
            if (studentToken) {
                config.headers.Authorization = `Bearer ${studentToken}`;
            }
        }

        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// Response interceptor for error handling
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            // Clear tokens on unauthorized
            localStorage.removeItem('adminToken');
            localStorage.removeItem('teacherToken');
            localStorage.removeItem('studentToken');
        }
        return Promise.reject(error);
    }
);

// Dashboard APIs
export const dashboardAPI = {
    getStats: () => api.get('/dashboard/stats'),
    getSessions: () => api.get('/dashboard/sessions')
};

// Admin APIs
export const adminAPI = {
    login: (password) => api.post('/admin/login', { password }),
    verify: () => api.post('/admin/verify'),
    changePassword: (currentPassword, newPassword) =>
        api.put('/admin/password', { currentPassword, newPassword })
};

// Session APIs
export const sessionAPI = {
    getAll: () => api.get('/sessions'),
    getDetails: (id) => api.get(`/sessions/${id}/details`),
    create: (data) => api.post('/sessions', data),
    update: (id, data) => api.put(`/sessions/${id}`, data),
    delete: (id) => api.delete(`/sessions/${id}`)
};

// Course APIs
export const courseAPI = {
    getAll: () => api.get('/courses'),
    getBySession: (sessionId) => api.get(`/courses/session/${sessionId}`),
    get: (id) => api.get(`/courses/${id}`),
    create: (data) => api.post('/courses', data),
    update: (id, data) => api.put(`/courses/${id}`, data),
    delete: (id) => api.delete(`/courses/${id}`)
};

// Teacher APIs
export const teacherAPI = {
    getAll: () => api.get('/teachers'),
    login: (user_id, password, course_id) =>
        api.post('/teachers/login', { user_id, password, course_id }),
    create: (data) => api.post('/teachers', data),
    update: (id, data) => api.put(`/teachers/${id}`, data),
    delete: (id) => api.delete(`/teachers/${id}`)
};

// Student APIs
export const studentAPI = {
    getBySession: (sessionId) => api.get(`/students/session/${sessionId}`),
    get: (id) => api.get(`/students/${id}`),
    getFaces: (sessionId) => api.get(`/students/${sessionId}/faces`),
    create: (data) => api.post('/students', data),
    import: (formData) => api.post('/students/import', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
    }),
    uploadPhoto: (id, formData) => api.post(`/students/${id}/photo`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
    }),
    updateFaceDescriptor: (id, face_descriptor) =>
        api.put(`/students/${id}/face-descriptor`, { face_descriptor }),
    update: (id, data) => api.put(`/students/${id}`, data),
    delete: (id) => api.delete(`/students/${id}`)
};

// Attendance APIs
export const attendanceAPI = {
    get: (courseId, date) => api.get(`/attendance/${courseId}/${date}`),
    getSummary: (courseId) => api.get(`/attendance/${courseId}/summary`),
    mark: (data) => api.post('/attendance', data),
    markBulk: (course_id, attendance_list) =>
        api.post('/attendance/bulk', { course_id, attendance_list }),
    update: (id, data) => api.put(`/attendance/${id}`, data)
};

// Tutorial APIs
export const tutorialAPI = {
    get: (courseId) => api.get(`/tutorials/${courseId}`),
    update: (data) => api.put('/tutorials', data),
    updateBulk: (course_id, marks_list) =>
        api.put('/tutorials/bulk', { course_id, marks_list }),
    updateMaxMarks: (course_id, tutorial_number, max_marks) =>
        api.put('/tutorials/max-marks', { course_id, tutorial_number, max_marks })
};

// Student Auth APIs
export const studentAuthAPI = {
    signup: (data) => api.post('/student-auth/signup', data),
    login: (email, password) => api.post('/student-auth/login', { email, password }),
    verify: () => api.post('/student-auth/verify'),
    getDashboard: () => api.get('/student-auth/dashboard')
};

export default api;
