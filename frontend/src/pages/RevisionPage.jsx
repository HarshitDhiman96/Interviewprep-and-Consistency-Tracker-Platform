import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  BarChart3,
  BookOpen,
  CalendarCheck2,
  CheckCircle2,
  FileText,
  Info,
  Layers,
  LayoutGrid,
  StickyNote,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import DashboardSidebar from '../components/DashboardSidebar';
import { useAuth } from '../context/AuthContext';
import { useSkillContext } from '../context/SkillContext';
import {
  createCategory,
  createTopic,
  deleteCategory,
  deleteTopic,
  fetchLearningLibrary,
  reorderCategories,
  reorderTopics,
  seedLearningLibrary,
  updateCategory,
  updateTopic,
} from '../services/learningService';
import RevisionOverviewView from '../components/revision/RevisionOverviewView';
import TopicLibraryView from '../components/revision/TopicLibraryView';
import TopicDetailModal from '../components/revision/TopicDetailModal';
import CategoryModal from '../components/revision/CategoryModal';
import TopicCreateModal from '../components/revision/TopicCreateModal';
import ConfirmDialog from '../components/revision/ConfirmDialog';
import DailyPlannerView from '../components/planner/DailyPlannerView';
import WeeklyProgressView from '../components/planner/WeeklyProgressView';
import TaskModal from '../components/planner/TaskModal';
import {
  createStudyTask,
  deleteStudyTask,
  fetchDailyTasks,
  fetchWeeklyProgress,
  getLocalDateString,
  toggleStudyTask,
  updateStudyTask,
} from '../services/plannerService';

const TABS = [
  { id: 'overview', label: 'Overview', icon: LayoutGrid },
  { id: 'topics', label: 'All Topics', icon: Layers },
  { id: 'daily', label: 'Daily Revision', icon: CalendarCheck2 },
  { id: 'weekly', label: 'Weekly Progress', icon: BarChart3 },
  { id: 'materials', label: 'My Materials', icon: FileText },
];

function LibrarySkeleton() {
  return (
    <div className="space-y-4 animate-pulse">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {Array.from({ length: 5 }).map((_, idx) => (
          <div key={idx} className="h-24 rounded-2xl bg-zinc-200/70 dark:bg-white/5" />
        ))}
      </div>
      <div className="h-24 rounded-2xl bg-zinc-200/70 dark:bg-white/5" />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="h-64 rounded-2xl bg-zinc-200/70 dark:bg-white/5" />
        <div className="h-64 rounded-2xl bg-zinc-200/70 dark:bg-white/5" />
      </div>
    </div>
  );
}

export default function RevisionPage() {
  const navigate = useNavigate();
  const { isAuthenticated, authLoading } = useAuth();
  const { revisions: dsaRevisions, markRevised: markDsaRevised } = useSkillContext();

  const [activeTab, setActiveTab] = useState('overview');
  const [categories, setCategories] = useState([]);
  const [topics, setTopics] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState('');
  const [toast, setToast] = useState(null);

  // Modals
  const [selectedTopic, setSelectedTopic] = useState(null);
  const [categoryModalState, setCategoryModalState] = useState({ open: false, category: null });
  const [topicCreateState, setTopicCreateState] = useState({
    open: false,
    categoryId: '',
    parentTopicId: '',
  });
  const [confirmState, setConfirmState] = useState({
    open: false,
    title: '',
    message: '',
    loading: false,
    onConfirm: null,
  });

  // Planner state (Phase 3)
  const [selectedDate, setSelectedDate] = useState(() => getLocalDateString());
  const [dailySummary, setDailySummary] = useState(null);
  const [weeklyData, setWeeklyData] = useState(null);
  const [taskModalState, setTaskModalState] = useState({ open: false, task: null });

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      navigate('/login');
    }
  }, [authLoading, isAuthenticated, navigate]);

  const showToast = useCallback((type, message) => {
    setToast({ type, message });
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const id = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(id);
  }, [toast]);

  const loadLibrary = useCallback(async () => {
    setLoading(true);
    setPageError('');
    try {
      const res = await fetchLearningLibrary();
      const data = res?.data || {};
      setCategories(data.categories || []);
      setTopics(data.topics || []);
      setSummary(data.summary || null);
    } catch (error) {
      setPageError(error.message || 'Unable to load revision syllabus.');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadPlannerData = useCallback(async (targetDate = selectedDate) => {
    try {
      const [dailyRes, weeklyRes] = await Promise.all([
        fetchDailyTasks(targetDate),
        fetchWeeklyProgress(targetDate),
      ]);
      setDailySummary(dailyRes?.data || null);
      setWeeklyData(weeklyRes?.data || null);
    } catch (error) {
      showToast('error', error.message || 'Unable to load planner data.');
    }
  }, [selectedDate, showToast]);

  useEffect(() => {
    if (isAuthenticated) {
      loadLibrary();
      loadPlannerData(selectedDate);
    }
  }, [isAuthenticated, loadLibrary, loadPlannerData, selectedDate]);

  // Keep summary consistent by refreshing lightly after mutations
  const refreshLibrarySilent = useCallback(async () => {
    try {
      const res = await fetchLearningLibrary();
      const data = res?.data || {};
      setCategories(data.categories || []);
      setTopics(data.topics || []);
      setSummary(data.summary || null);
    } catch {
      // ignore silent refresh error; primary action already succeeded or reported
    }
  }, []);

  const handleSaveCategory = async (payload) => {
    if (categoryModalState.category) {
      const res = await updateCategory(categoryModalState.category._id, payload);
      setCategories((prev) =>
        prev.map((c) => (c._id === res.data._id ? res.data : c))
      );
      showToast('success', 'Category updated.');
    } else {
      const res = await createCategory(payload);
      setCategories((prev) => [...prev, res.data]);
      showToast('success', 'Category created.');
    }
    refreshLibrarySilent();
  };

  const handleDeleteCategoryRequest = (category) => {
    setConfirmState({
      open: true,
      title: `Delete "${category.name}"?`,
      message: 'This removes the category and all topics inside it. This cannot be undone.',
      loading: false,
      onConfirm: async () => {
        setConfirmState((prev) => ({ ...prev, loading: true }));
        try {
          await deleteCategory(category._id);
          setCategories((prev) => prev.filter((c) => c._id !== category._id));
          setTopics((prev) => prev.filter((t) => String(t.categoryId) !== String(category._id)));
          showToast('success', `Deleted "${category.name}".`);
          setConfirmState((prev) => ({ ...prev, open: false, loading: false }));
          refreshLibrarySilent();
        } catch (error) {
          showToast('error', error.message);
          setConfirmState((prev) => ({ ...prev, loading: false }));
        }
      },
    });
  };

  const handleReorderCategories = async (orderedIds) => {
    const orderMap = new Map(orderedIds.map((id, idx) => [String(id), idx]));
    setCategories((prev) =>
      [...prev]
        .map((c) => ({ ...c, order: orderMap.get(String(c._id)) ?? c.order }))
        .sort((a, b) => a.order - b.order)
    );
    try {
      await reorderCategories(orderedIds);
      refreshLibrarySilent();
    } catch (error) {
      showToast('error', error.message);
      refreshLibrarySilent();
    }
  };

  const handleCreateTopic = async (payload) => {
    const res = await createTopic(payload);
    setTopics((prev) => [...prev, res.data]);
    showToast('success', `Added "${res.data.title}".`);
    refreshLibrarySilent();
  };

  const handleSaveTopicDetail = async (topicId, payload) => {
    const res = await updateTopic(topicId, payload);
    setTopics((prev) => prev.map((t) => (t._id === topicId ? res.data : t)));
    showToast('success', 'Topic updated.');
    refreshLibrarySilent();
  };

  const handleQuickStatusChange = async (topicId, newStatus) => {
    const previous = topics;
    setTopics((prev) =>
      prev.map((t) => (t._id === topicId ? { ...t, status: newStatus } : t))
    );
    try {
      const res = await updateTopic(topicId, { status: newStatus });
      setTopics((prev) => prev.map((t) => (t._id === topicId ? res.data : t)));
      showToast('success', `Marked as ${newStatus}.`);
      refreshLibrarySilent();
    } catch (error) {
      setTopics(previous);
      showToast('error', error.message);
    }
  };

  const handleReorderTopics = async (orderedIds) => {
    const orderMap = new Map(orderedIds.map((id, idx) => [String(id), idx]));
    setTopics((prev) =>
      prev.map((t) =>
        orderMap.has(String(t._id)) ? { ...t, order: orderMap.get(String(t._id)) } : t
      )
    );
    try {
      await reorderTopics(orderedIds);
      refreshLibrarySilent();
    } catch (error) {
      showToast('error', error.message);
      refreshLibrarySilent();
    }
  };

  const handleDeleteTopicRequest = (topic) => {
    setConfirmState({
      open: true,
      title: `Delete "${topic.title}"?`,
      message:
        'Deleting this topic will also remove any nested subtopics inside it. Continue?',
      loading: false,
      onConfirm: async () => {
        setConfirmState((prev) => ({ ...prev, loading: true }));
        try {
          const res = await deleteTopic(topic._id);
          const deletedSet = new Set((res.deletedIds || [topic._id]).map(String));
          setTopics((prev) => prev.filter((t) => !deletedSet.has(String(t._id))));
          setSelectedTopic(null);
          showToast('success', `Deleted "${topic.title}".`);
          setConfirmState((prev) => ({ ...prev, open: false, loading: false }));
          refreshLibrarySilent();
        } catch (error) {
          showToast('error', error.message);
          setConfirmState((prev) => ({ ...prev, loading: false }));
        }
      },
    });
  };

  const handleRestoreDefaults = async () => {
    try {
      const res = await seedLearningLibrary(true);
      const data = res?.data || {};
      setCategories(data.categories || []);
      setTopics(data.topics || []);
      setSummary(data.summary || null);
      showToast('success', res.message || 'Default syllabus loaded.');
    } catch (error) {
      showToast('error', error.message);
    }
  };

  const handleSaveTask = async (payload) => {
    if (taskModalState.task) {
      await updateStudyTask(taskModalState.task._id, payload);
      showToast('success', 'Task updated.');
    } else {
      await createStudyTask(payload);
      showToast('success', 'Task added to your daily plan.');
    }
    setTaskModalState({ open: false, task: null });
    await loadPlannerData(selectedDate);
  };

  const handleToggleTask = async (task, completed) => {
    try {
      await toggleStudyTask(task._id, {
        completed,
        localDate: selectedDate,
      });
      await Promise.all([loadPlannerData(selectedDate), refreshLibrarySilent()]);
      showToast(
        'success',
        completed ? `Completed "${task.title}".` : `Reopened "${task.title}".`
      );
    } catch (error) {
      showToast('error', error.message);
    }
  };

  const handleUpdateTaskActualMinutes = async (taskId, actualDuration) => {
    try {
      await updateStudyTask(taskId, { actualDuration });
      await Promise.all([loadPlannerData(selectedDate), refreshLibrarySilent()]);
      showToast('success', 'Actual time updated.');
    } catch (error) {
      showToast('error', error.message);
    }
  };

  const handleDeleteTaskRequest = (task) => {
    setConfirmState({
      open: true,
      title: `Delete "${task.title}"?`,
      message: 'This removes the task from your planner and reverses any completion log tied to it.',
      loading: false,
      onConfirm: async () => {
        setConfirmState((prev) => ({ ...prev, loading: true }));
        try {
          await deleteStudyTask(task._id);
          showToast('success', 'Task deleted.');
          setConfirmState((prev) => ({ ...prev, open: false, loading: false }));
          await Promise.all([loadPlannerData(selectedDate), refreshLibrarySilent()]);
        } catch (error) {
          showToast('error', error.message);
          setConfirmState((prev) => ({ ...prev, loading: false }));
        }
      },
    });
  };

  const topicsWithNotes = useMemo(
    () => topics.filter((t) => Boolean(t.notes?.trim())),
    [topics]
  );

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [String(c._id), c.name])),
    [categories]
  );

  return (
    <div className="min-h-screen bg-[var(--surface)] text-zinc-900 dark:text-white">
      <div className="flex min-h-screen">
        <DashboardSidebar />

        <div className="flex-1 min-w-0 px-4 py-6 md:px-8 md:py-8">
          <div className="mx-auto max-w-6xl space-y-6">
            {/* Top Header */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <button
                  type="button"
                  onClick={() => navigate('/dashboard')}
                  className="mb-2.5 inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 transition hover:border-blue-300 hover:text-blue-600 dark:border-white/10 dark:bg-white/5 dark:text-zinc-300"
                >
                  <ArrowLeft size={13} />
                  Back to Dashboard
                </button>
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
                    <BookOpen size={20} />
                  </div>
                  <div>
                    <h1
                      className="text-2xl font-black tracking-tight text-zinc-950 dark:text-white sm:text-3xl"
                      style={{ fontFamily: 'Manrope, sans-serif' }}
                    >
                      Revision &amp; Learning Hub
                    </h1>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 sm:text-sm">
                      Manage your complete engineering preparation syllabus, confidence, notes, and daily revision.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Section Sub-navigation */}
            <div className="flex flex-wrap gap-2 border-b border-zinc-200 pb-3 dark:border-white/10">
              {TABS.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                      active
                        ? 'border-blue-300 bg-blue-50 text-blue-700 dark:border-blue-500/40 dark:bg-blue-500/15 dark:text-blue-300'
                        : 'border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300 hover:text-zinc-900 dark:border-white/10 dark:bg-white/[0.03] dark:text-zinc-300 dark:hover:text-white'
                    }`}
                  >
                    <Icon size={14} />
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {pageError && (
              <div
                role="alert"
                className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-300"
              >
                <span>{pageError}</span>
                <button type="button" onClick={loadLibrary} className="font-bold underline">
                  Retry
                </button>
              </div>
            )}

            {/* Main Content */}
            {loading ? (
              <LibrarySkeleton />
            ) : (
              <>
                {activeTab === 'overview' && (
                  <RevisionOverviewView
                    summary={summary}
                    categories={categories}
                    topics={topics}
                    dsaRevisions={dsaRevisions}
                    onMarkDsaRevised={markDsaRevised}
                    onOpenTopic={setSelectedTopic}
                    onSwitchTab={setActiveTab}
                  />
                )}

                {activeTab === 'topics' && (
                  <TopicLibraryView
                    categories={categories}
                    topics={topics}
                    summary={summary}
                    onOpenTopic={setSelectedTopic}
                    onQuickStatusChange={handleQuickStatusChange}
                    onAddCategory={() => setCategoryModalState({ open: true, category: null })}
                    onEditCategory={(cat) => setCategoryModalState({ open: true, category: cat })}
                    onDeleteCategory={handleDeleteCategoryRequest}
                    onReorderCategories={handleReorderCategories}
                    onAddTopic={(categoryId, parentTopicId = '') =>
                      setTopicCreateState({ open: true, categoryId, parentTopicId })
                    }
                    onReorderTopics={handleReorderTopics}
                    onRestoreDefaults={handleRestoreDefaults}
                  />
                )}

                {activeTab === 'daily' && (
                  <DailyPlannerView
                    dailySummary={dailySummary}
                    selectedDate={selectedDate}
                    onChangeDate={setSelectedDate}
                    onAddTask={() => setTaskModalState({ open: true, task: null })}
                    onEditTask={(task) => setTaskModalState({ open: true, task })}
                    onDeleteTask={handleDeleteTaskRequest}
                    onToggleTask={handleToggleTask}
                    onUpdateActualMinutes={handleUpdateTaskActualMinutes}
                    dsaRevisions={dsaRevisions}
                    onMarkDsaRevised={markDsaRevised}
                  />
                )}

                {activeTab === 'weekly' && (
                  <WeeklyProgressView
                    weeklyData={weeklyData}
                    onOpenTopicById={(tid) => {
                      const found = topics.find((t) => String(t._id) === String(tid));
                      if (found) setSelectedTopic(found);
                    }}
                  />
                )}

                {activeTab === 'materials' && (
                  <div className="space-y-5">
                    <div className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-white/10 dark:bg-[#161616]">
                      <h2 className="text-lg font-black text-zinc-900 dark:text-white" style={{ fontFamily: 'Manrope, sans-serif' }}>
                        My Materials (PDFs &amp; Notes)
                      </h2>
                      <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                        PDF upload &amp; AI structured topic extraction arrives in Phase 5. Below are all topics where you&apos;ve saved personal notes right now.
                      </p>
                    </div>

                    <div className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-white/10 dark:bg-[#161616]">
                      <h3 className="mb-3 flex items-center gap-2 text-sm font-black text-zinc-900 dark:text-white">
                        <StickyNote size={15} className="text-blue-500" />
                        Saved Topic Notes ({topicsWithNotes.length})
                      </h3>
                      {topicsWithNotes.length === 0 ? (
                        <p className="text-sm text-zinc-500 dark:text-zinc-400">
                          Open any topic in All Topics and add personal notes to see them collected here.
                        </p>
                      ) : (
                        <div className="grid gap-3 md:grid-cols-2">
                          {topicsWithNotes.map((t) => (
                            <button
                              key={t._id}
                              type="button"
                              onClick={() => setSelectedTopic(t)}
                              className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 text-left transition hover:border-blue-400 dark:border-white/10 dark:bg-white/[0.03]"
                            >
                              <p className="text-xs font-bold text-blue-600 dark:text-blue-400">
                                {categoryMap.get(String(t.categoryId)) || 'Category'}
                              </p>
                              <p className="mt-0.5 text-sm font-bold text-zinc-900 dark:text-white">{t.title}</p>
                              <p className="mt-1.5 line-clamp-3 text-xs text-zinc-600 dark:text-zinc-300">
                                {t.notes}
                              </p>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Modals */}
      <TopicDetailModal
        topic={selectedTopic}
        categories={categories}
        topics={topics}
        onClose={() => setSelectedTopic(null)}
        onSave={handleSaveTopicDetail}
        onDeleteRequest={handleDeleteTopicRequest}
        onAddSubtopic={(parentTopic) =>
          setTopicCreateState({
            open: true,
            categoryId: parentTopic.categoryId,
            parentTopicId: parentTopic._id,
          })
        }
      />

      <CategoryModal
        isOpen={categoryModalState.open}
        initialCategory={categoryModalState.category}
        onClose={() => setCategoryModalState({ open: false, category: null })}
        onSave={handleSaveCategory}
      />

      <TopicCreateModal
        isOpen={topicCreateState.open}
        categories={categories}
        topics={topics}
        defaultCategoryId={topicCreateState.categoryId}
        defaultParentTopicId={topicCreateState.parentTopicId}
        onClose={() =>
          setTopicCreateState({ open: false, categoryId: '', parentTopicId: '' })
        }
        onCreate={handleCreateTopic}
      />

      <ConfirmDialog
        isOpen={confirmState.open}
        title={confirmState.title}
        message={confirmState.message}
        loading={confirmState.loading}
        onConfirm={confirmState.onConfirm}
        onCancel={() => setConfirmState((prev) => ({ ...prev, open: false }))}
      />

      <TaskModal
        isOpen={taskModalState.open}
        initialTask={taskModalState.task}
        categories={categories}
        topics={topics}
        defaultDate={selectedDate}
        onClose={() => setTaskModalState({ open: false, task: null })}
        onSave={handleSaveTask}
      />

      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            className="fixed bottom-6 left-1/2 z-[90] w-[min(92vw,420px)] -translate-x-1/2"
          >
            <div
              className={`flex items-center gap-3 rounded-2xl border px-4 py-3 text-sm font-semibold shadow-xl backdrop-blur-md ${
                toast.type === 'error'
                  ? 'border-red-200 bg-red-50/95 text-red-700 dark:border-red-500/30 dark:bg-red-950/90 dark:text-red-300'
                  : 'border-zinc-200 bg-white/95 text-zinc-800 dark:border-white/10 dark:bg-[#1a1a1a]/95 dark:text-white'
              }`}
            >
              {toast.type === 'error' ? <Info size={16} /> : <CheckCircle2 size={16} className="text-emerald-500" />}
              <span>{toast.message}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
