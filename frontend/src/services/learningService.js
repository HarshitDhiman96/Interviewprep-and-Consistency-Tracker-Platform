import apiClient from './axiosConfig';
import { createServiceError } from './serviceUtils';

export const fetchLearningLibrary = async () => {
  try {
    const { data } = await apiClient.get('/api/learning/library');
    return data;
  } catch (error) {
    throw createServiceError(error, 'Unable to load your revision syllabus.');
  }
};

export const seedLearningLibrary = async (forceMissing = true) => {
  try {
    const { data } = await apiClient.post('/api/learning/seed', { forceMissing });
    return data;
  } catch (error) {
    throw createServiceError(error, 'Unable to seed default syllabus.');
  }
};

export const createCategory = async (payload) => {
  try {
    const { data } = await apiClient.post('/api/learning/categories', payload);
    return data;
  } catch (error) {
    throw createServiceError(error, 'Unable to create category.');
  }
};

export const updateCategory = async (categoryId, payload) => {
  try {
    const { data } = await apiClient.patch(`/api/learning/categories/${categoryId}`, payload);
    return data;
  } catch (error) {
    throw createServiceError(error, 'Unable to update category.');
  }
};

export const reorderCategories = async (orderedIds) => {
  try {
    const { data } = await apiClient.put('/api/learning/categories/reorder', { orderedIds });
    return data;
  } catch (error) {
    throw createServiceError(error, 'Unable to reorder categories.');
  }
};

export const deleteCategory = async (categoryId) => {
  try {
    const { data } = await apiClient.delete(`/api/learning/categories/${categoryId}`);
    return data;
  } catch (error) {
    throw createServiceError(error, 'Unable to delete category.');
  }
};

export const createTopic = async (payload) => {
  try {
    const { data } = await apiClient.post('/api/learning/topics', payload);
    return data;
  } catch (error) {
    throw createServiceError(error, 'Unable to create topic.');
  }
};

export const fetchTopicDetail = async (topicId) => {
  try {
    const { data } = await apiClient.get(`/api/learning/topics/${topicId}`);
    return data;
  } catch (error) {
    throw createServiceError(error, 'Unable to load topic details.');
  }
};

export const updateTopic = async (topicId, payload) => {
  try {
    const { data } = await apiClient.patch(`/api/learning/topics/${topicId}`, payload);
    return data;
  } catch (error) {
    throw createServiceError(error, 'Unable to update topic.');
  }
};

export const reorderTopics = async (orderedIds) => {
  try {
    const { data } = await apiClient.put('/api/learning/topics/reorder', { orderedIds });
    return data;
  } catch (error) {
    throw createServiceError(error, 'Unable to reorder topics.');
  }
};

export const deleteTopic = async (topicId) => {
  try {
    const { data } = await apiClient.delete(`/api/learning/topics/${topicId}`);
    return data;
  } catch (error) {
    throw createServiceError(error, 'Unable to delete topic.');
  }
};
