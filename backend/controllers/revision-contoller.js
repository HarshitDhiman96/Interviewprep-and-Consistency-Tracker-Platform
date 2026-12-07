// Ye controller revision queue manage karta hai.
// Jab user kisi skill/topic ko revise karta hai, addRevision pehle check karta hai
// ki same skill aur topic already exist karta hai ya nahi.
// Agar exist karta hai to revisionCount badhta hai aur lastRevisedAt update hota hai.
// Agar pehli baar hai to naya revision record create hota hai.
// getRevisions user ke revisions count ke hisaab se sorted laata hai,
// aur deleteRevision sirf logged-in user ka selected revision remove karta hai.

const Revision =require("../models/revision-model");
const mongoose=require("mongoose");


 const addRevision = async (req, res) => {
  try {
    const userId = req.user.id;
    const { skill, topic } = req.body;

    let revision = await Revision.findOne({
      user: userId,
      skill,
      topic
    });

    // If already exists → increment
    if (revision) {
      revision.revisionCount += 1;
      revision.lastRevisedAt = new Date();
      await revision.save();
    } 
    // First revision
    else {
      revision = await Revision.create({
        user: userId,
        skill,
        topic
      });
    }

    return res.status(200).json({
      success: true,
      message: "Revision updated",
      revision
    });

  } catch (error) {
    console.error("Error in revision:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update revision"
    });
  }
};
 const getRevisions = async (req, res) => {
  try {
    const userId = req.user.id;

    const revisions = await Revision.find({ user: userId })
      .sort({ revisionCount: -1 });

    return res.status(200).json({
      success: true,
      data: revisions
    });

  } catch (error) {
    console.error("Error fetching revisions:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch revisions"
    });
  }
};

const deleteRevision = async (req, res) => {
  try {
    const userId = req.user.id;
    const { revisionId } = req.params;

    const deletedRevision = await Revision.findOneAndDelete({
      _id: revisionId,
      user: userId,
    });

    if (!deletedRevision) {
      return res.status(404).json({
        success: false,
        message: 'Revision topic not found',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Revision removed from the queue',
      revision: deletedRevision,
    });
  } catch (error) {
    console.error('Error deleting revision:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to remove revision',
    });
  }
};

const recordRevisionReview = async (req, res) => {
  try {
    const userId = req.user.id;
    const { revisionId } = req.params;
    const { rating, timeSpentMinutes } = req.body;
    const allowedRatings = ['again', 'hard', 'good', 'easy'];
    const minutes = Number(timeSpentMinutes);

    if (!allowedRatings.includes(rating) || !Number.isInteger(minutes) || minutes < 1 || minutes > 1440) {
      return res.status(400).json({
        success: false,
        message: 'Choose a recall rating and enter review time between 1 and 1440 minutes.',
      });
    }
    if (!mongoose.Types.ObjectId.isValid(revisionId)) {
      return res.status(400).json({ success: false, message: 'Revision topic ID is invalid.' });
    }

    const revision = await Revision.findOne({ _id: revisionId, user: userId });
    if (!revision) {
      return res.status(404).json({ success: false, message: 'Revision topic not found.' });
    }

    const now = new Date();
    const interval = Math.max(1, Number(revision.currentInterval) || 1);
    const intervalByRating = {
      again: 1,
      hard: Math.max(2, Math.ceil(interval * 1.5)),
      good: Math.max(3, Math.ceil(interval * 2)),
      easy: Math.max(7, Math.ceil(interval * 2.5)),
    };
    const nextInterval = Math.min(90, intervalByRating[rating]);
    const scheduledFor = revision.nextReviewAt;

    if (scheduledFor && scheduledFor < now) {
      revision.missedCount += 1;
    }

    revision.reviewHistory.push({
      reviewedAt: now,
      scheduledFor,
      rating,
      timeSpentMinutes: minutes,
    });
    revision.reviewCount += 1;
    revision.revisionCount += 1;
    revision.lastRevisedAt = now;
    revision.currentInterval = nextInterval;
    revision.nextReviewAt = new Date(now.getTime() + nextInterval * 24 * 60 * 60 * 1000);
    revision.status = rating === 'again' ? 'needs_revision' : 'active';
    await revision.save();

    return res.status(200).json({ success: true, data: revision });
  } catch (error) {
    console.error('Error recording revision review:', error);
    return res.status(500).json({ success: false, message: 'Failed to save revision review.' });
  }
};

module.exports = { addRevision, getRevisions, deleteRevision, recordRevisionReview };
