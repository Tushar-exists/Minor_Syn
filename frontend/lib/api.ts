import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

const api = axios.create({
  baseURL: `${API_URL}/api`,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Unauthorized - clear token and redirect to login
      if (typeof window !== 'undefined') {
        localStorage.removeItem('token');
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// Auth endpoints
export const authApi = {
  login: (email: string, password: string) =>
    api.post('/auth/login', { email, password }),
  signup: (name: string, email: string, password: string) =>
    api.post('/auth/users', { name, email, password }),
};

// Messages endpoints
export const messagesApi = {
  send: (receiverId: number, message: string) =>
    api.post('/messages', { receiverId, message }),
  getConversation: (otherUserId: number) =>
    api.get('/messages/conversation', { params: { otherUserId } }),
  getUsers: () => api.get('/auth/users'),
  search: (query: string) =>
    api.get('/messages/search', { params: { q: query } }),
};

// Analytics endpoints - extract .data from response
export const analyticsApi = {
  getProductivityHealthCheck: (weekStart?: string, userId?: number) =>
    api.get('/analytics/productivity-health-check', {
      params: { week_start: weekStart, user_id: userId },
    }).then(res => res.data),
  getCollaborationGraph: (weekStart?: string) =>
    api.get('/analytics/collaboration-graph', {
      params: { week_start: weekStart },
    }).then(res => res.data),
  getSentimentTrends: (days = 30, userId?: number) =>
    api.get('/analytics/sentiment-trends', {
      params: { days, user_id: userId },
    }).then(res => res.data),
  getActionItems: (status?: string, assigneeId?: number, limit = 50) =>
    api.get('/analytics/action-items', {
      params: { status, assignee_id: assigneeId, limit },
    }).then(res => res.data),
  getDecisions: (limit = 50) =>
    api.get('/analytics/decisions', { params: { limit } }).then(res => res.data),
};

// Scheduler endpoints
export const schedulerApi = {
  getAuthUrl: () => api.get('/scheduler/calendar/auth'),
  book: (request: string) => api.post('/scheduler/book', { request }),
  confirm: (data: {
    startDateTime: string;
    endDateTime: string;
    title: string;
    description?: string;
    attendees?: number[];
  }) => api.post('/scheduler/confirm', data),
  getAvailability: (date: string, userIds?: number[], duration?: number) =>
    api.get('/scheduler/availability', {
      params: { date, userIds: userIds?.join(','), duration },
    }),
};

// Meetings endpoints
export const meetingsApi = {
  summarize: (data: {
    transcript: string;
    participants?: number[];
    meetingDate?: string;
    sendEmail?: boolean;
  }) => api.post('/meetings/summarize', data),
  getSummary: (id: number) => api.get(`/meetings/${id}/summary`),
  getAll: (limit?: number) =>
    api.get('/meetings', { params: { limit } }),
};

export default api;
