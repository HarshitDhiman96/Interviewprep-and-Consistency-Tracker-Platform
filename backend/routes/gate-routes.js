const express = require('express');
const authMiddleware = require('../middleware/auth-middleware');
const {
  getGateProfile,
  saveGateProfile,
  getGateSubjects,
  addGateSubject,
  toggleTopicCoverage,
  logGatePractice,
  deleteGateSubject,
} = require('../controllers/gate-controller');

const gateRouter = express.Router();

gateRouter.get('/profile', authMiddleware, getGateProfile);
gateRouter.put('/profile', authMiddleware, saveGateProfile);
gateRouter.get('/subjects', authMiddleware, getGateSubjects);
gateRouter.post('/subjects', authMiddleware, addGateSubject);
gateRouter.patch('/subjects/toggle-topic', authMiddleware, toggleTopicCoverage);
gateRouter.post('/subjects/practice', authMiddleware, logGatePractice);
gateRouter.delete('/subjects/:subjectId', authMiddleware, deleteGateSubject);

module.exports = gateRouter;
