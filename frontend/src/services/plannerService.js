import apiClient from './axiosConfig';
import { createServiceError } from './serviceUtils';

export const getLocalDateString = (date = new Date()) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

export const fetchDailyTasks = async (localDate = getLocalDateString()) => {
  try {
    const { data } = await apiClient.get('/api/planner/tasks', {
      params: { date: localDate },
    });
    return data;
  } catch (error) {
    throw createServiceError(error, 'Unable to load daily tasks.');
  }
};

export const createStudyTask = async (payload) => {
  try {
    const { data } = await apiClient.post('/api/planner/tasks', payload);
    return data;
  } catch (error) {
    throw createServiceError(error, 'Unable to create task.');
  }
};

export const updateStudyTask = async (taskId, payload) => {
  try {
    const { data } = await apiClient.patch(`/api/planner/tasks/${taskId}`, payload);
    return data;
  } catch (error) {
    throw createServiceError(error, 'Unable to update task.');
  }
};

export const toggleStudyTask = async (taskId, payload = {}) => {
  try {
    const { data } = await apiClient.patch(`/api/planner/tasks/${taskId}/toggle`, payload);
    return data;
  } catch (error) {
    throw createServiceError(error, 'Unable to update task completion.');
  }
};

export const deleteStudyTask = async (taskId) => {
  try {
    const { data } = await apiClient.delete(`/api/planner/tasks/${taskId}`);
    return data;
  } catch (error) {
    throw createServiceError(error, 'Unable to delete task.');
  }
};

export const fetchWeeklyProgress = async (localDate = getLocalDateString()) => {
  try {
    const { data } = await apiClient.get('/api/planner/weekly', {
      params: { date: localDate },
    });
    return data;
  } catch (error) {
    throw createServiceError(error, 'Unable to load weekly progress.');
  }
};

export const fetchPlannerDashboardSummary = async (localDate = getLocalDateString()) => {
  try {
    const { data } = await apiClient.get('/api/planner/dashboard-summary', {
      params: { date: localDate },
    });
    return data;
  } catch (error) {
    throw createServiceError(error, 'Unable to load planner summary.');
  }
};
