import axios from 'axios';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

export const api = {
  // Assessment
  getAssessmentQuestions: () => axios.get(`${API_URL}/assessment/questions`),
  submitAssessment: (answers) => axios.post(`${API_URL}/assessment/submit`, { answers }),
  
  // Preferences
  getPreferences: () => axios.get(`${API_URL}/preferences`),
  updatePreferences: (updates) => axios.patch(`${API_URL}/preferences`, updates),
  
  // Progress
  getProgress: () => axios.get(`${API_URL}/progress`),
  getDashboardStats: () => axios.get(`${API_URL}/stats/dashboard`),
  
  // Sessions
  startSession: (data) => axios.post(`${API_URL}/sessions/start`, data),
  endSession: (data) => axios.post(`${API_URL}/sessions/end`, data),
  
  // Content
  processTextContent: (data) => axios.post(`${API_URL}/content/process/text`, data),
  processPdfContent: (formData) => axios.post(`${API_URL}/content/process/pdf`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  getContent: () => axios.get(`${API_URL}/content`),
  getContentById: (id) => axios.get(`${API_URL}/content/${id}`),
  deleteContent: (id) => axios.delete(`${API_URL}/content/${id}`),
};
