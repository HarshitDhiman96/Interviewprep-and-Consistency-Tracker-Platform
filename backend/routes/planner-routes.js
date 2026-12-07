const express = require('express');
const authMiddleware = require('../middleware/auth-middleware');
const inconsistencyGateMiddleware = require('../middleware/inconsistency-gate-middleware');
const {
  getDailyTasks,
  createTask,
  updateTask,
  toggleTaskCompletion,
  deleteTask,
  getWeeklyProgress,
  getDashboardSummary,
} = require('../controllers/planner-controller');

const plannerRouter = express.Router();

plannerRouter.use(authMiddleware, inconsistencyGateMiddleware);

plannerRouter.get('/tasks', getDailyTasks);
plannerRouter.post('/tasks', createTask);
plannerRouter.patch('/tasks/:taskId', updateTask);
plannerRouter.patch('/tasks/:taskId/toggle', toggleTaskCompletion);
plannerRouter.delete('/tasks/:taskId', deleteTask);

plannerRouter.get('/weekly', getWeeklyProgress);
plannerRouter.get('/dashboard-summary', getDashboardSummary);

module.exports = plannerRouter;
