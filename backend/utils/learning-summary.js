const STATUS_WEIGHTS = {
  'Not Started': 0,
  Learning: 0.25,
  'Needs Revision': 0.35,
  'In Progress': 0.5,
  Comfortable: 0.85,
  Mastered: 1,
};

function computeLibrarySummary(categories, topics) {
  const parentIdsWithChildren = new Set(
    topics.filter((t) => t.parentTopicId).map((t) => String(t.parentTopicId))
  );

  // Leaf topics represent actionable study items; group headers aggregate their children.
  const leafTopics = topics.filter((t) => !parentIdsWithChildren.has(String(t._id)));

  const buildStatusBreakdown = (items) => {
    const counts = {
      'Not Started': 0,
      Learning: 0,
      'Needs Revision': 0,
      'In Progress': 0,
      Comfortable: 0,
      Mastered: 0,
    };
    let weightedSum = 0;
    let totalMinutes = 0;

    for (const item of items) {
      if (counts[item.status] !== undefined) {
        counts[item.status] += 1;
      }
      weightedSum += STATUS_WEIGHTS[item.status] ?? 0;
      totalMinutes += Number(item.totalTimeSpentMinutes) || 0;
    }

    const total = items.length;
    const completionPct = total > 0 ? Math.round((weightedSum / total) * 100) : 0;
    const masteredPct = total > 0 ? Math.round((counts.Mastered / total) * 100) : 0;

    return {
      totalTopics: total,
      masteredCount: counts.Mastered,
      comfortableCount: counts.Comfortable,
      inProgressCount: counts['In Progress'],
      learningCount: counts.Learning,
      needsRevisionCount: counts['Needs Revision'],
      notStartedCount: counts['Not Started'],
      completionPct,
      masteredPct,
      totalTimeSpentMinutes: totalMinutes,
    };
  };

  const overall = buildStatusBreakdown(leafTopics);
  const categoryBreakdown = categories.map((category) => {
    const catLeafTopics = leafTopics.filter(
      (t) => String(t.categoryId) === String(category._id)
    );
    return {
      categoryId: category._id,
      name: category.name,
      ...buildStatusBreakdown(catLeafTopics),
    };
  });

  return { overall, categoryBreakdown, leafTopics };
}

module.exports = {
  STATUS_WEIGHTS,
  computeLibrarySummary,
};
