const mongoose = require('mongoose');
const Workout = require('../models/Workout');
const {
  escapeRegExp,
  sanitizeExercises,
  parseWorkoutDate,
  parseDateRangeFilter,
} = require('../utils/workoutHelpers');

const handleControllerError = (res, error, fallbackMsg) => {
  if (error.name === 'ValidationError') {
    const firstMsg = Object.values(error.errors || {})[0]?.message || 'Validation error';
    return res.status(400).json({ success: false, message: firstMsg });
  }
  if (error.name === 'CastError') {
    return res.status(400).json({ success: false, message: 'Invalid workout ID format' });
  }
  return res.status(500).json({
    success: false,
    message: error.message || fallbackMsg,
  });
};

// @desc    Get all workouts for the authenticated user with search, filter, and sorting
// @route   GET /api/workouts
// @access  Private
const getWorkouts = async (req, res) => {
  try {
    const { q, type, startDate, endDate, sortBy = 'date', order = 'desc' } = req.query;

    const query = { user: req.user._id };

    // Search query by workout name, notes, or exercise name (escaped safely for literal search)
    if (q && q.trim()) {
      const searchRegex = new RegExp(escapeRegExp(q.trim()), 'i');
      query.$or = [
        { name: searchRegex },
        { notes: searchRegex },
        { 'exercises.name': searchRegex },
      ];
    }

    // Filter by workout category (Strength, Bodyweight, Yoga, Cardio, Sports)
    if (type && type !== 'All') {
      query.type = type;
    }

    // Filter by date range
    if (startDate || endDate) {
      query.date = parseDateRangeFilter(startDate, endDate);
    }

    // Build sort object
    const sortField = ['date', 'duration', 'name', 'createdAt'].includes(sortBy)
      ? sortBy
      : 'date';
    const sortDirection = order === 'asc' ? 1 : -1;
    const sort = { [sortField]: sortDirection };

    const workouts = await Workout.find(query).sort(sort);

    return res.json({
      success: true,
      count: workouts.length,
      data: workouts,
    });
  } catch (error) {
    console.error('[Get Workouts Error]', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Server error retrieving workouts',
    });
  }
};

// @desc    Get single workout by ID
// @route   GET /api/workouts/:id
// @access  Private
const getWorkoutById = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid workout ID format',
      });
    }

    const workout = await Workout.findOne({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!workout) {
      return res.status(404).json({
        success: false,
        message: 'Workout not found or you do not have permission to view it',
      });
    }

    return res.json({
      success: true,
      data: workout,
    });
  } catch (error) {
    console.error('[Get Workout By ID Error]', error);
    return handleControllerError(res, error, 'Server error retrieving workout');
  }
};

// @desc    Create a new workout
// @route   POST /api/workouts
// @access  Private
const createWorkout = async (req, res) => {
  try {
    const { name, date, type, duration, notes, exercises } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Workout name is required',
      });
    }

    if (!duration || Number(duration) <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Duration must be greater than 0 minutes',
      });
    }

    // Sanitize exercises and require at least one exercise
    const sanitizedExercises = sanitizeExercises(exercises);

    if (sanitizedExercises.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'At least one exercise is required to log a workout',
      });
    }

    const workout = await Workout.create({
      user: req.user._id,
      name: name.trim(),
      date: parseWorkoutDate(date),
      type: type || 'Strength',
      duration: Number(duration),
      notes: notes ? notes.trim() : '',
      exercises: sanitizedExercises,
    });

    return res.status(201).json({
      success: true,
      message: 'Workout logged successfully',
      data: workout,
    });
  } catch (error) {
    console.error('[Create Workout Error]', error);
    return handleControllerError(res, error, 'Server error creating workout');
  }
};

// @desc    Update a workout
// @route   PUT /api/workouts/:id
// @access  Private
const updateWorkout = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid workout ID format',
      });
    }

    const workout = await Workout.findOne({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!workout) {
      return res.status(404).json({
        success: false,
        message: 'Workout not found or you do not have permission to edit it',
      });
    }

    const { name, date, type, duration, notes, exercises } = req.body;

    if (name !== undefined) {
      if (!String(name).trim()) {
        return res.status(400).json({
          success: false,
          message: 'Workout name cannot be empty',
        });
      }
      workout.name = String(name).trim();
    }
    if (date !== undefined) workout.date = parseWorkoutDate(date);
    if (type !== undefined) workout.type = type;
    if (duration !== undefined) {
      if (isNaN(Number(duration)) || Number(duration) <= 0) {
        return res.status(400).json({
          success: false,
          message: 'Duration must be greater than 0 minutes',
        });
      }
      workout.duration = Number(duration);
    }
    if (notes !== undefined) workout.notes = String(notes).trim();

    if (exercises !== undefined) {
      const sanitizedExercises = sanitizeExercises(exercises);

      if (sanitizedExercises.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'At least one exercise is required in a workout',
        });
      }

      workout.exercises = sanitizedExercises;
    }

    const updatedWorkout = await workout.save();

    return res.json({
      success: true,
      message: 'Workout updated successfully',
      data: updatedWorkout,
    });
  } catch (error) {
    console.error('[Update Workout Error]', error);
    return handleControllerError(res, error, 'Server error updating workout');
  }
};

// @desc    Delete a workout
// @route   DELETE /api/workouts/:id
// @access  Private
const deleteWorkout = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid workout ID format',
      });
    }

    const workout = await Workout.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!workout) {
      return res.status(404).json({
        success: false,
        message: 'Workout not found or you do not have permission to delete it',
      });
    }

    return res.json({
      success: true,
      message: 'Workout deleted successfully',
      data: { id: req.params.id },
    });
  } catch (error) {
    console.error('[Delete Workout Error]', error);
    return handleControllerError(res, error, 'Server error deleting workout');
  }
};

module.exports = {
  getWorkouts,
  getWorkoutById,
  createWorkout,
  updateWorkout,
  deleteWorkout,
};
