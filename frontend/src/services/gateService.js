import apiClient from './axiosConfig';
import { createServiceError } from './serviceUtils';

export const fetchGateProfile = async () => {
  try {
    const { data } = await apiClient.get('/api/gate/profile');
    return data;
  } catch (error) {
    throw createServiceError(error, 'Unable to load GATE exam details.');
  }
};

export const saveGateProfile = async (payload) => {
  try {
    const { data } = await apiClient.put('/api/gate/profile', payload);
    return data;
  } catch (error) {
    throw createServiceError(error, 'Unable to save GATE exam details.');
  }
};

export const fetchGateSubjects = async () => {
  try {
    const { data } = await apiClient.get('/api/gate/subjects');
    return data;
  } catch (error) {
    throw createServiceError(error, 'Unable to load GATE subjects.');
  }
};

export const addGateSubject = async (payload) => {
  try {
    const { data } = await apiClient.post('/api/gate/subjects', payload);
    return data;
  } catch (error) {
    throw createServiceError(error, 'Unable to add GATE subject.');
  }
};

export const toggleGateTopic = async ({ subjectId, topicName }) => {
  try {
    const { data } = await apiClient.patch('/api/gate/subjects/toggle-topic', { subjectId, topicName });
    return data;
  } catch (error) {
    throw createServiceError(error, 'Unable to toggle topic coverage.');
  }
};

export const logGatePractice = async ({ subjectId, timeSpentMinutes, notes }) => {
  try {
    const { data } = await apiClient.post('/api/gate/subjects/practice', { subjectId, timeSpentMinutes, notes });
    return data;
  } catch (error) {
    throw createServiceError(error, 'Unable to log practice session.');
  }
};

export const deleteGateSubject = async (subjectId) => {
  try {
    const { data } = await apiClient.delete(`/api/gate/subjects/${subjectId}`);
    return data;
  } catch (error) {
    throw createServiceError(error, 'Unable to delete subject.');
  }
};
