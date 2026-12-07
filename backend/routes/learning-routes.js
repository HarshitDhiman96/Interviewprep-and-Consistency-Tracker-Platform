const express = require('express');
const authMiddleware = require('../middleware/auth-middleware');
const inconsistencyGateMiddleware = require('../middleware/inconsistency-gate-middleware');
const {
  getLibrary,
  seedLibrary,
  createCategory,
  updateCategory,
  reorderCategories,
  deleteCategory,
  createTopic,
  getTopicDetail,
  updateTopic,
  reorderTopics,
  deleteTopic,
} = require('../controllers/learning-controller');
const {
  getTopicSessions,
  createTopicSession,
  deleteSession,
  getLearningAnalytics,
} = require('../controllers/revision-session-controller');

const learningRouter = express.Router();

learningRouter.use(authMiddleware, inconsistencyGateMiddleware);

learningRouter.get('/library', getLibrary);
learningRouter.get('/analytics', getLearningAnalytics);
learningRouter.post('/seed', seedLibrary);

learningRouter.post('/categories', createCategory);
learningRouter.put('/categories/reorder', reorderCategories);
learningRouter.patch('/categories/:categoryId', updateCategory);
learningRouter.delete('/categories/:categoryId', deleteCategory);

learningRouter.post('/topics', createTopic);
learningRouter.put('/topics/reorder', reorderTopics);
learningRouter.get('/topics/:topicId', getTopicDetail);
learningRouter.patch('/topics/:topicId', updateTopic);
learningRouter.delete('/topics/:topicId', deleteTopic);
learningRouter.get('/topics/:topicId/sessions', getTopicSessions);
learningRouter.post('/topics/:topicId/sessions', createTopicSession);
learningRouter.delete('/sessions/:sessionId', deleteSession);

module.exports = learningRouter;
