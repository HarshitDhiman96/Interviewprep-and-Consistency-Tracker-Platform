import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  Edit3,
  FolderPlus,
  Layers,
  Plus,
  Search,
  StickyNote,
  Trash2,
  X,
} from 'lucide-react';
import {
  STATUS_META,
  TOPIC_STATUSES,
  formatShortDate,
} from './revisionConstants';

export default function TopicLibraryView({
  categories = [],
  topics = [],
  summary,
  onOpenTopic,
  onQuickStatusChange,
  onAddCategory,
  onEditCategory,
  onDeleteCategory,
  onReorderCategories,
  onAddTopic,
  onReorderTopics,
  onRestoreDefaults,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('order');

  // Track expanded categories and expanded parent topics
  const [expandedCategories, setExpandedCategories] = useState(() => new Set());
  const [expandedParents, setExpandedParents] = useState(() => new Set());

  const categoryStatsMap = useMemo(() => {
    const map = new Map();
    (summary?.categoryBreakdown || []).forEach((item) => {
      map.set(String(item.categoryId), item);
    });
    return map;
  }, [summary]);

  const toggleCategory = (catId) => {
    setExpandedCategories((prev) => {
      const next = new Set(prev);
      if (next.has(catId)) next.delete(catId);
      else next.add(catId);
      return next;
    });
  };

  const toggleParent = (topicId) => {
    setExpandedParents((prev) => {
      const next = new Set(prev);
      if (next.has(topicId)) next.delete(topicId);
      else next.add(topicId);
      return next;
    });
  };

  const expandAll = () => {
    setExpandedCategories(new Set(categories.map((c) => String(c._id))));
    setExpandedParents(
      new Set(topics.filter((t) => !t.parentTopicId).map((t) => String(t._id)))
    );
  };

  const collapseAll = () => {
    setExpandedCategories(new Set());
    setExpandedParents(new Set());
  };

  const sortTopicsList = useMemo(() => {
    return (list) => {
      const copy = [...list];
      if (sortBy === 'order') {
        return copy.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
      }
      if (sortBy === 'confidence_asc') {
        return copy.sort((a, b) => (a.confidence || 1) - (b.confidence || 1));
      }
      if (sortBy === 'confidence_desc') {
        return copy.sort((a, b) => (b.confidence || 1) - (a.confidence || 1));
      }
      if (sortBy === 'last_revised_oldest') {
        return copy.sort((a, b) => {
          const at = a.lastRevisedAt ? new Date(a.lastRevisedAt).getTime() : 0;
          const bt = b.lastRevisedAt ? new Date(b.lastRevisedAt).getTime() : 0;
          return at - bt;
        });
      }
      if (sortBy === 'last_revised_newest') {
        return copy.sort((a, b) => {
          const at = a.lastRevisedAt ? new Date(a.lastRevisedAt).getTime() : 0;
          const bt = b.lastRevisedAt ? new Date(b.lastRevisedAt).getTime() : 0;
          return bt - at;
        });
      }
      if (sortBy === 'progress') {
        return copy.sort(
          (a, b) =>
            (STATUS_META[b.status]?.rank ?? 0) - (STATUS_META[a.status]?.rank ?? 0)
        );
      }
      return copy;
    };
  }, [sortBy]);

  const queryNorm = searchQuery.trim().toLowerCase();
  const isFiltering = Boolean(queryNorm || statusFilter !== 'ALL' || categoryFilter !== 'ALL');

  const matchesTopic = (topic, categoryName) => {
    const statusOk = statusFilter === 'ALL' || topic.status === statusFilter;
    const textOk =
      !queryNorm ||
      topic.title?.toLowerCase().includes(queryNorm) ||
      topic.description?.toLowerCase().includes(queryNorm) ||
      topic.notes?.toLowerCase().includes(queryNorm) ||
      categoryName?.toLowerCase().includes(queryNorm);
    return statusOk && textOk;
  };

  const visibleCategories = useMemo(() => {
    const filtered = categoryFilter === 'ALL'
      ? categories
      : categories.filter((c) => String(c._id) === String(categoryFilter));

    return [...filtered].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  }, [categories, categoryFilter]);

  const moveCategory = (catId, direction) => {
    const sorted = [...categories].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    const index = sorted.findIndex((c) => String(c._id) === String(catId));
    const targetIndex = index + direction;
    if (index < 0 || targetIndex < 0 || targetIndex >= sorted.length) return;
    const next = [...sorted];
    [next[index], next[targetIndex]] = [next[targetIndex], next[index]];
    onReorderCategories(next.map((c) => c._id));
  };

  const moveSiblingTopic = (siblings, topicId, direction) => {
    const sorted = [...siblings].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    const index = sorted.findIndex((t) => String(t._id) === String(topicId));
    const targetIndex = index + direction;
    if (index < 0 || targetIndex < 0 || targetIndex >= sorted.length) return;
    const next = [...sorted];
    [next[index], next[targetIndex]] = [next[targetIndex], next[index]];
    onReorderTopics(next.map((t) => t._id));
  };

  const renderTopicRow = (topic, siblings, depth = 0, childrenMap, categoryName) => {
    const children = sortTopicsList(childrenMap.get(String(topic._id)) || []);
    const hasChildren = children.length > 0;
    const isExpanded = isFiltering || expandedParents.has(String(topic._id));
    const statusStyle = STATUS_META[topic.status] || STATUS_META['Not Started'];
    const canReorder = sortBy === 'order' && !isFiltering && siblings.length > 1;
    const siblingIdx = siblings.findIndex((s) => String(s._id) === String(topic._id));

    return (
      <div key={topic._id} className={depth > 0 ? 'ml-4 border-l border-zinc-200 pl-3 dark:border-white/10 sm:ml-6 sm:pl-4' : ''}>
        <div
          className="group flex flex-wrap items-center justify-between gap-2 rounded-xl border border-transparent px-3 py-2 transition hover:border-zinc-200 hover:bg-zinc-50 dark:hover:border-white/10 dark:hover:bg-white/[0.03]"
        >
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            {hasChildren ? (
              <button
                type="button"
                onClick={() => toggleParent(String(topic._id))}
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-200/70 dark:text-zinc-400 dark:hover:bg-white/10"
                aria-label={isExpanded ? 'Collapse section' : 'Expand section'}
              >
                {isExpanded ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
              </button>
            ) : (
              <span
                className="ml-2 h-2 w-2 shrink-0 rounded-full"
                style={{ background: statusStyle.dotColor }}
              />
            )}

            <button
              type="button"
              onClick={() => onOpenTopic(topic)}
              className="min-w-0 flex-1 text-left"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className={`truncate text-sm ${hasChildren ? 'font-bold text-zinc-900 dark:text-white' : 'font-medium text-zinc-800 dark:text-zinc-200'}`}>
                  {topic.title}
                </span>
                {hasChildren && (
                  <span className="rounded-md bg-zinc-200/70 px-1.5 py-0.5 text-[10px] font-bold text-zinc-600 dark:bg-white/10 dark:text-zinc-400">
                    {children.filter((c) => c.status === 'Mastered').length}/{children.length}
                  </span>
                )}
                {topic.notes?.trim() && (
                  <span
                    title="Has personal notes"
                    className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-1.5 py-0.5 text-[10px] font-semibold text-blue-600 dark:bg-blue-500/15 dark:text-blue-300"
                  >
                    <StickyNote size={10} /> Note
                  </span>
                )}
              </div>
              {topic.lastRevisedAt && (
                <p className="mt-0.5 text-[11px] text-zinc-400 dark:text-zinc-500">
                  Last revised {formatShortDate(topic.lastRevisedAt)}
                </p>
              )}
            </button>
          </div>

          <div className="flex items-center gap-2">
            {/* Confidence dots (for leaf topics or any topic) */}
            <div className="hidden items-center gap-0.5 sm:flex" title={`Confidence ${topic.confidence || 1}/5`}>
              {[1, 2, 3, 4, 5].map((lvl) => (
                <span
                  key={lvl}
                  className={`h-1.5 w-1.5 rounded-full ${
                    lvl <= (topic.confidence || 1)
                      ? 'bg-blue-500 dark:bg-blue-400'
                      : 'bg-zinc-200 dark:bg-white/15'
                  }`}
                />
              ))}
            </div>

            {/* Inline status selector */}
            {!hasChildren && (
              <select
                value={topic.status}
                onChange={(e) => onQuickStatusChange(topic._id, e.target.value)}
                onClick={(e) => e.stopPropagation()}
                aria-label={`Status for ${topic.title}`}
                className={`cursor-pointer rounded-lg border px-2 py-1 text-[11px] font-bold outline-none transition ${statusStyle.badgeClass}`}
              >
                {TOPIC_STATUSES.map((st) => (
                  <option key={st} value={st} className="bg-white text-zinc-900 dark:bg-[#1a1a1a] dark:text-white">
                    {st}
                  </option>
                ))}
              </select>
            )}

            {/* Add subtopic if top-level */}
            {!topic.parentTopicId && (
              <button
                type="button"
                onClick={() => onAddTopic(topic.categoryId, topic._id)}
                title="Add subtopic"
                className="rounded-lg p-1.5 text-zinc-400 opacity-0 transition hover:bg-zinc-200/70 hover:text-zinc-800 group-hover:opacity-100 dark:hover:bg-white/10 dark:hover:text-white"
              >
                <Plus size={14} />
              </button>
            )}

            {/* Reorder buttons */}
            {canReorder && (
              <div className="hidden items-center gap-0.5 opacity-0 transition group-hover:opacity-100 md:flex">
                <button
                  type="button"
                  disabled={siblingIdx === 0}
                  onClick={() => moveSiblingTopic(siblings, topic._id, -1)}
                  title="Move up"
                  className="rounded p-1 text-zinc-400 hover:bg-zinc-200/70 hover:text-zinc-700 disabled:opacity-30 dark:hover:bg-white/10"
                >
                  <ArrowUp size={12} />
                </button>
                <button
                  type="button"
                  disabled={siblingIdx === siblings.length - 1}
                  onClick={() => moveSiblingTopic(siblings, topic._id, 1)}
                  title="Move down"
                  className="rounded p-1 text-zinc-400 hover:bg-zinc-200/70 hover:text-zinc-700 disabled:opacity-30 dark:hover:bg-white/10"
                >
                  <ArrowDown size={12} />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Nested Children */}
        <AnimatePresence initial={false}>
          {hasChildren && isExpanded && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mt-1 space-y-1 overflow-hidden"
            >
              {children.map((child) =>
                renderTopicRow(child, children, depth + 1, childrenMap, categoryName)
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* Toolbar: Search, Filter, Sort, Actions */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-white/10 dark:bg-[#161616]">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1">
            <Search size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search topics, notes, or concepts..."
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50 py-2.5 pl-10 pr-9 text-sm text-zinc-900 outline-none focus:border-blue-500 dark:border-white/10 dark:bg-white/[0.04] dark:text-white"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700 dark:hover:text-white"
              >
                <X size={14} />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-semibold text-zinc-800 outline-none dark:border-white/10 dark:bg-[#1e1e1e] dark:text-white"
            >
              <option value="ALL">All Categories</option>
              {categories.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-semibold text-zinc-800 outline-none dark:border-white/10 dark:bg-[#1e1e1e] dark:text-white"
            >
              <option value="ALL">All Statuses</option>
              {TOPIC_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-semibold text-zinc-800 outline-none dark:border-white/10 dark:bg-[#1e1e1e] dark:text-white"
            >
              <option value="order">Syllabus Order</option>
              <option value="last_revised_oldest">Oldest / Unrevised First</option>
              <option value="last_revised_newest">Recently Revised First</option>
              <option value="confidence_asc">Confidence: Low → High</option>
              <option value="confidence_desc">Confidence: High → Low</option>
              <option value="progress">Progress: Highest First</option>
            </select>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 pt-3 dark:border-white/5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={expandAll}
              className="rounded-lg border border-zinc-200 px-2.5 py-1 text-[11px] font-bold text-zinc-600 hover:border-blue-400 hover:text-blue-600 dark:border-white/10 dark:text-zinc-300"
            >
              Expand All
            </button>
            <button
              type="button"
              onClick={collapseAll}
              className="rounded-lg border border-zinc-200 px-2.5 py-1 text-[11px] font-bold text-zinc-600 hover:border-blue-400 hover:text-blue-600 dark:border-white/10 dark:text-zinc-300"
            >
              Collapse All
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onAddCategory}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-xs font-bold text-zinc-800 hover:border-blue-400 dark:border-white/10 dark:bg-white/5 dark:text-white"
            >
              <FolderPlus size={14} /> Add Category
            </button>
            <button
              type="button"
              onClick={() => onAddTopic(categories[0]?._id || '', '')}
              disabled={categories.length === 0}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              <Plus size={14} /> Add Topic
            </button>
          </div>
        </div>
      </div>

      {/* Category Tree */}
      {categories.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-10 text-center dark:border-white/10 dark:bg-[#161616]">
          <Layers size={34} className="mx-auto mb-3 text-zinc-400" />
          <h3 className="text-base font-black text-zinc-900 dark:text-white">No revision categories yet</h3>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Create a category or restore the default engineering preparation syllabus.
          </p>
          <div className="mt-4 flex justify-center gap-2">
            <button
              type="button"
              onClick={onRestoreDefaults}
              className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700"
            >
              Load Default Syllabus
            </button>
            <button
              type="button"
              onClick={onAddCategory}
              className="rounded-xl border border-zinc-200 px-4 py-2 text-xs font-bold text-zinc-700 dark:border-white/10 dark:text-zinc-200"
            >
              Create Custom Category
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {visibleCategories.map((category, catIdx) => {
            const catId = String(category._id);
            const catTopics = topics.filter((t) => String(t.categoryId) === catId);

            // Build parent->children map & filter tree cleanly
            const allChildrenMap = new Map();
            const topLevelAll = [];
            catTopics.forEach((t) => {
              if (t.parentTopicId) {
                const pid = String(t.parentTopicId);
                if (!allChildrenMap.has(pid)) allChildrenMap.set(pid, []);
                allChildrenMap.get(pid).push(t);
              } else {
                topLevelAll.push(t);
              }
            });

            const filteredChildrenMap = new Map();
            const visibleTopLevel = [];

            topLevelAll.forEach((parent) => {
              const children = allChildrenMap.get(String(parent._id)) || [];
              if (children.length > 0) {
                const matchingChildren = children.filter((ch) => matchesTopic(ch, category.name));
                if (!isFiltering || matchingChildren.length > 0 || matchesTopic(parent, category.name)) {
                  const listToUse = isFiltering && matchingChildren.length > 0 ? matchingChildren : children;
                  filteredChildrenMap.set(String(parent._id), listToUse);
                  visibleTopLevel.push(parent);
                }
              } else if (matchesTopic(parent, category.name)) {
                visibleTopLevel.push(parent);
              }
            });

            if (isFiltering && visibleTopLevel.length === 0) {
              return null;
            }

            const sortedTopLevel = sortTopicsList(visibleTopLevel);
            const catStat = categoryStatsMap.get(catId) || {
              totalTopics: 0,
              masteredCount: 0,
              completionPct: 0,
            };
            const isExpanded = isFiltering || expandedCategories.has(catId);

            return (
              <div
                key={catId}
                className="overflow-hidden rounded-2xl border border-zinc-200 bg-white dark:border-white/10 dark:bg-[#161616]"
              >
                {/* Category Header */}
                <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-5">
                  <button
                    type="button"
                    onClick={() => toggleCategory(catId)}
                    className="flex min-w-0 flex-1 items-center gap-3 text-left"
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-zinc-100 text-zinc-600 dark:bg-white/5 dark:text-zinc-300">
                      {isExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-black text-zinc-900 dark:text-white" style={{ fontFamily: 'Manrope, sans-serif' }}>
                          {category.name}
                        </h3>
                        <span className="rounded-md bg-zinc-100 px-2 py-0.5 text-[11px] font-bold text-zinc-600 dark:bg-white/10 dark:text-zinc-300">
                          {catStat.masteredCount}/{catStat.totalTopics} mastered
                        </span>
                      </div>
                      {category.description && (
                        <p className="mt-0.5 truncate text-xs text-zinc-500 dark:text-zinc-400">
                          {category.description}
                        </p>
                      )}
                    </div>
                  </button>

                  <div className="flex items-center gap-3">
                    {/* Category completion progress bar */}
                    <div className="hidden items-center gap-2 sm:flex">
                      <div className="h-2 w-24 overflow-hidden rounded-full bg-zinc-100 dark:bg-white/10">
                        <div
                          className="h-full rounded-full bg-blue-500 transition-all duration-300"
                          style={{ width: `${catStat.completionPct}%` }}
                        />
                      </div>
                      <span className="w-9 text-right text-xs font-extrabold text-zinc-700 dark:text-zinc-300">
                        {catStat.completionPct}%
                      </span>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onAddTopic(catId, '')}
                        title="Add topic to category"
                        className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-blue-600 dark:text-zinc-400 dark:hover:bg-white/5"
                      >
                        <Plus size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onEditCategory(category)}
                        title="Edit category"
                        className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/5 dark:hover:text-white"
                      >
                        <Edit3 size={14} />
                      </button>
                      {!isFiltering && categories.length > 1 && (
                        <>
                          <button
                            type="button"
                            disabled={catIdx === 0}
                            onClick={() => moveCategory(catId, -1)}
                            title="Move category up"
                            className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 disabled:opacity-30 dark:text-zinc-400 dark:hover:bg-white/5"
                          >
                            <ArrowUp size={13} />
                          </button>
                          <button
                            type="button"
                            disabled={catIdx === visibleCategories.length - 1}
                            onClick={() => moveCategory(catId, 1)}
                            title="Move category down"
                            className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 disabled:opacity-30 dark:text-zinc-400 dark:hover:bg-white/5"
                          >
                            <ArrowDown size={13} />
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => onDeleteCategory(category)}
                        title="Delete category"
                        className="rounded-lg p-1.5 text-zinc-400 hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-500/10"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Topic list */}
                <AnimatePresence initial={false}>
                  {isExpanded && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="border-t border-zinc-100 px-3 py-3 dark:border-white/5 sm:px-4"
                    >
                      {sortedTopLevel.length === 0 ? (
                        <p className="py-4 text-center text-xs text-zinc-500 dark:text-zinc-400">
                          No topics in this category yet.
                        </p>
                      ) : (
                        <div className="space-y-1">
                          {sortedTopLevel.map((topic) =>
                            renderTopicRow(
                              topic,
                              topLevelAll,
                              0,
                              filteredChildrenMap,
                              category.name
                            )
                          )}
                        </div>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
