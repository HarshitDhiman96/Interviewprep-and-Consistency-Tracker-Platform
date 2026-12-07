import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { fetchConsistency, fetchSkillProgress, fetchWeakAreas, fetchWeeklyProgress } from '../services/analyticsService';
import { addLog, fetchAllLogs, fetchDailyLog, fetchWeekLog, filterLogsBySkill } from '../services/logService';
import { fetchRevisions, recordRevisionReview } from '../services/revisionService';
import { addSkill, deleteSkill, fetchSkills } from '../services/skillsService';
import { fetchStreak } from '../services/streakService';
import { subscribeToSessionChanges } from '../services/sessionService';

const SkillContext = createContext();

const getCurrentWeekRange = () => {
  const now = new Date();
  const startDate = new Date(now);
  startDate.setDate(now.getDate() - 6);
  startDate.setHours(0, 0, 0, 0);

  const endDate = new Date(now);
  endDate.setHours(23, 59, 59, 999);

  return {
    startDate: startDate.toISOString(),
    endDate: endDate.toISOString(),
  };
};

const isEmptyStateError = (error) => error?.status === 400 || error?.status === 404;
const isUnauthorizedError = (error) => error?.status === 401;

export function SkillProvider({ children }) {
  const dashboardRequestRef = useRef(0);
  const [skills, setSkills] = useState([]);
  const [streak, setStreak] = useState(0);
  const [dailyLogs, setDailyLogs] = useState([]);
  const [todayLogs, setTodayLogs] = useState([]);
  const [weeklyLogs, setWeeklyLogs] = useState([]);
  const [filteredLogs, setFilteredLogs] = useState([]);
  const [activeSkillFilter, setActiveSkillFilter] = useState('');
  const [consistencyStats, setConsistencyStats] = useState({
    consistency: 0,
    activeDays: 0,
    totalDays: 0,
  });
  const [weakAreas, setWeakAreas] = useState([]);
  const [weeklyVelocity, setWeeklyVelocity] = useState([]);
  const [revisions, setRevisions] = useState([]);
  const [skillProgress, setSkillProgress] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [isHeatmapVisible, setIsHeatmapVisible] = useState(false);
  const [celebration, setCelebration] = useState(null);
  const [pageToast, setPageToast] = useState(null);

  const selectedSkills = useMemo(() => skills.map((skill) => skill.name), [skills]);
  const totalHours = useMemo(
    () => skillProgress.reduce((sum, item) => sum + (item.totalTime || 0), 0),
    [skillProgress],
  );

  const resetDashboardState = useCallback(() => {
    dashboardRequestRef.current += 1;
    setSkills([]);
    setStreak(0);
    setDailyLogs([]);
    setTodayLogs([]);
    setWeeklyLogs([]);
    setFilteredLogs([]);
    setActiveSkillFilter('');
    setConsistencyStats({ consistency: 0, activeDays: 0, totalDays: 0 });
    setWeakAreas([]);
    setWeeklyVelocity([]);
    setRevisions([]);
    setSkillProgress([]);
    setError('');
    setActionError('');
    setCelebration(null);
    setPageToast(null);
    setLoading(false);
  }, []);

  const refreshDashboard = useCallback(async () => {
    const requestId = dashboardRequestRef.current + 1;
    dashboardRequestRef.current = requestId;

    setLoading(true);
    setError('');
    setActionError('');

    const today = new Date().toISOString();
    const weekRange = getCurrentWeekRange();

    const [
      skillsResult,
      streakResult,
      consistencyResult,
      progressResult,
      logsResult,
      velocityResult,
      weakAreasResult,
      revisionsResult,
      todayResult,
      weekResult,
    ] = await Promise.allSettled([
      fetchSkills(),
      fetchStreak(),
      fetchConsistency(),
      fetchSkillProgress(),
      fetchAllLogs(),
      fetchWeeklyProgress(),
      fetchWeakAreas(),
      fetchRevisions(),
      fetchDailyLog(today),
      fetchWeekLog(weekRange),
    ]);

    const sessionChanged = dashboardRequestRef.current !== requestId;

    if (sessionChanged) {
      return;
    }

    const results = [
      skillsResult,
      streakResult,
      consistencyResult,
      progressResult,
      logsResult,
      velocityResult,
      weakAreasResult,
      revisionsResult,
      todayResult,
      weekResult,
    ];

    if (results.some((result) => result.status === 'rejected' && isUnauthorizedError(result.reason))) {
      resetDashboardState();
      return;
    }

    if (skillsResult.status === 'fulfilled') {
      const nextSkills = skillsResult.value.skills || [];
      setSkills(nextSkills);
      setActiveSkillFilter((current) => {
        if (current && nextSkills.some((skill) => skill.name === current)) {
          return current;
        }

        return nextSkills[0]?.name || '';
      });
    } else if (!isEmptyStateError(skillsResult.reason)) {
      setError(skillsResult.reason.message);
    }

    if (streakResult.status === 'fulfilled') {
      setStreak(streakResult.value.currentStreak ?? 0);
    } else if (!isEmptyStateError(streakResult.reason)) {
      setError(streakResult.reason.message);
    }

    if (consistencyResult.status === 'fulfilled') {
      setConsistencyStats({
        consistency: consistencyResult.value.consistency ?? 0,
        activeDays: consistencyResult.value.activeDays ?? 0,
        totalDays: consistencyResult.value.totalDays ?? 0,
      });
    } else if (!isEmptyStateError(consistencyResult.reason)) {
      setError(consistencyResult.reason.message);
    }

    if (progressResult.status === 'fulfilled') {
      setSkillProgress(progressResult.value.data || []);
    } else if (!isEmptyStateError(progressResult.reason)) {
      setError(progressResult.reason.message);
    }

    if (logsResult.status === 'fulfilled') {
      setDailyLogs(logsResult.value.data || []);
    } else if (!isEmptyStateError(logsResult.reason)) {
      setError(logsResult.reason.message);
    }

    if (velocityResult.status === 'fulfilled') {
      setWeeklyVelocity(velocityResult.value.data || []);
    } else if (!isEmptyStateError(velocityResult.reason)) {
      setError(velocityResult.reason.message);
    }

    if (weakAreasResult.status === 'fulfilled') {
      setWeakAreas(weakAreasResult.value.weakAreas || []);
    } else if (!isEmptyStateError(weakAreasResult.reason)) {
      setError(weakAreasResult.reason.message);
    }

    if (revisionsResult.status === 'fulfilled') {
      setRevisions(revisionsResult.value.data || []);
    } else if (!isEmptyStateError(revisionsResult.reason)) {
      setError(revisionsResult.reason.message);
    }

    if (todayResult.status === 'fulfilled') {
      setTodayLogs(todayResult.value.data || []);
    } else if (isEmptyStateError(todayResult.reason)) {
      setTodayLogs([]);
    } else {
      setError(todayResult.reason.message);
    }

    if (weekResult.status === 'fulfilled') {
      setWeeklyLogs(weekResult.value.data || []);
    } else if (isEmptyStateError(weekResult.reason)) {
      setWeeklyLogs([]);
    } else {
      setError(weekResult.reason.message);
    }

    setLoading(false);
  }, [resetDashboardState]);

  const refreshFilteredLogs = useCallback(async (skillName) => {
    if (!skillName) {
      setFilteredLogs([]);
      return;
    }

    try {
      const data = await filterLogsBySkill(skillName);
      setFilteredLogs(data.data || []);
    } catch (serviceError) {
      if (isUnauthorizedError(serviceError)) {
        setFilteredLogs([]);
        return;
      }

      if (isEmptyStateError(serviceError)) {
        setFilteredLogs([]);
        return;
      }

      setActionError(serviceError.message);
      setPageToast({ type: 'error', message: serviceError.message });
    }
  }, []);

  useEffect(() => {
    refreshDashboard();
  }, [refreshDashboard]);

  useEffect(() => subscribeToSessionChanges((isAuthenticated) => {
    if (isAuthenticated) {
      refreshDashboard();
      return;
    }

    resetDashboardState();
  }), [refreshDashboard, resetDashboardState]);

  useEffect(() => {
    refreshFilteredLogs(activeSkillFilter);
  }, [activeSkillFilter, refreshFilteredLogs]);

  const createSkill = async (skillName) => {
    try {
      setActionError('');
      const data = await addSkill(skillName.trim());

      if (data.success) {
        await refreshDashboard();
      }

      return data;
    } catch (serviceError) {
      setActionError(serviceError.message);
      setPageToast({ type: 'error', message: serviceError.message });
      throw serviceError;
    }
  };

  const removeSkill = async (skillId) => {
    try {
      setActionError('');
      const data = await deleteSkill(skillId);

      if (data.success) {
        await refreshDashboard();
      }

      return data;
    } catch (serviceError) {
      setActionError(serviceError.message);
      setPageToast({ type: 'error', message: serviceError.message });
      throw serviceError;
    }
  };

  const addDailyLog = async (log) => {
    try {
      setActionError('');

      const payload = {
        ...log,
        category: log.category || 'dsa',
        skill: log.skill || log.category?.toUpperCase() || 'DSA',
        status: log.status?.toLowerCase() || '',
        difficulty: log.difficulty?.toLowerCase() || '',
        timespent: Number(log.timespent),
        reflection: log.reflection || '',
        mood: log.mood || '',
      };

      const data = await addLog(payload);

      if (data.success && data.data) {
        const newLog = data.data;

        setDailyLogs((prev) => [newLog, ...prev]);
        setTodayLogs((prev) => [newLog, ...prev]);
        setWeeklyLogs((prev) => [newLog, ...prev]);
        setFilteredLogs((prev) =>
          activeSkillFilter && activeSkillFilter === newLog.skill ? [newLog, ...prev] : prev,
        );

        if (data.revision) {
          setRevisions((prev) => [
            data.revision,
            ...prev.filter((revision) => revision._id !== data.revision._id),
          ]);
        }
        refreshDashboard();
      }

      return data;
    } catch (serviceError) {
      setActionError(serviceError.message);
      setPageToast({ type: 'error', message: serviceError.message });
      throw serviceError;
    }
  };

  const markRevised = async (revisionId, topic, rating = 'good', timeSpentMinutes = 5) => {
    try {
      setActionError('');
      const data = await recordRevisionReview({ revisionId, rating, timeSpentMinutes });

      if (data.success && data.data) {
        setRevisions((prev) => prev.map((item) => item._id === revisionId ? data.data : item));
        setCelebration({
          title: 'Revision logged',
          message: `${topic} is scheduled again based on your recall.`,
        });
        setPageToast({
          type: 'success',
          message: `${topic} review saved.`,
        });
      }

      return data;
    } catch (serviceError) {
      setActionError(serviceError.message);
      setPageToast({ type: 'error', message: serviceError.message });
      throw serviceError;
    }
  };

  const value = {
    skills,
    selectedSkills,
    streak,
    totalHours,
    dailyLogs,
    todayLogs,
    weeklyLogs,
    filteredLogs,
    activeSkillFilter,
    setActiveSkillFilter,
    consistency: consistencyStats.consistency,
    consistencyStats,
    weakAreas,
    weeklyVelocity,
    revisions,
    skillProgress,
    celebration,
    setCelebration,
    pageToast,
    setPageToast,
    loading,
    error,
    actionError,
    addDailyLog,
    markRevised,
    refreshDashboard,
    createSkill,
    removeSkill,
    isHeatmapVisible,
    setIsHeatmapVisible,
  };

  return <SkillContext.Provider value={value}>{children}</SkillContext.Provider>;
}

export function useSkillContext() {
  return useContext(SkillContext);
}
