const Workout = require('../models/Workout');

// @desc    Get dashboard metrics, statistics, weekly activity, and recent workouts
// @route   GET /api/dashboard
// @access  Private
const getDashboardStats = async (req, res) => {
  try {
    const userId = req.user._id;

    // Fetch all workouts of this user for aggregations
    const allWorkouts = await Workout.find({ user: userId }).sort({ date: -1 });

    const totalWorkouts = allWorkouts.length;

    let totalExercises = 0;
    let totalDuration = 0;
    let totalVolume = 0;

    allWorkouts.forEach((w) => {
      totalDuration += w.duration || 0;
      if (Array.isArray(w.exercises)) {
        totalExercises += w.exercises.length;
        w.exercises.forEach((ex) => {
          totalVolume += (ex.sets || 0) * (ex.reps || 0) * (ex.weight || 0);
        });
      }
    });

    // Start of current week (Monday)
    const now = new Date();
    const dayOfWeek = now.getDay(); // 0 is Sunday, 1 is Monday...
    const distanceToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - distanceToMonday);
    startOfWeek.setHours(0, 0, 0, 0);

    const weekWorkouts = allWorkouts.filter(
      (w) => new Date(w.date) >= startOfWeek
    );
    const thisWeekCount = weekWorkouts.length;
    const thisWeekDuration = weekWorkouts.reduce(
      (acc, w) => acc + (w.duration || 0),
      0
    );

    // Build last 7 days activity chart data (from 6 days ago up to today)
    const activityChart = [];
    const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dayStr = daysOfWeek[d.getDay()];
      const dateStr = d.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      });

      // Target day boundaries in local time
      const dayStart = new Date(d);
      dayStart.setHours(0, 0, 0, 0);
      const dayEnd = new Date(d);
      dayEnd.setHours(23, 59, 59, 999);

      const dayMatches = allWorkouts.filter((w) => {
        const wDate = new Date(w.date);
        return wDate >= dayStart && wDate <= dayEnd;
      });

      const dayDuration = dayMatches.reduce(
        (acc, w) => acc + (w.duration || 0),
        0
      );

      activityChart.push({
        day: dayStr,
        date: dateStr,
        fullDate: dayStart.toISOString().split('T')[0],
        duration: dayDuration,
        workouts: dayMatches.length,
      });
    }

    // Recent 5 workouts
    const recentWorkouts = allWorkouts.slice(0, 5).map((w) => ({
      _id: w._id,
      name: w.name,
      date: w.date,
      type: w.type,
      duration: w.duration,
      notes: w.notes,
      exerciseCount: w.exercises ? w.exercises.length : 0,
      exercises: w.exercises ? w.exercises.slice(0, 3) : [], // snippet
    }));

    // Calculate 4-week volume trend (last 28 days vs prior 28 days)
    const twentyEightDaysAgo = new Date(now);
    twentyEightDaysAgo.setDate(now.getDate() - 28);
    twentyEightDaysAgo.setHours(0, 0, 0, 0);

    const fiftySixDaysAgo = new Date(now);
    fiftySixDaysAgo.setDate(now.getDate() - 56);
    fiftySixDaysAgo.setHours(0, 0, 0, 0);

    let recent4WeeksVolume = 0;
    let prior4WeeksVolume = 0;

    allWorkouts.forEach((w) => {
      const wDate = new Date(w.date);
      let wVol = 0;
      if (Array.isArray(w.exercises)) {
        w.exercises.forEach((ex) => {
          wVol += (ex.sets || 0) * (ex.reps || 0) * (ex.weight || 0);
        });
      }

      if (wDate >= twentyEightDaysAgo && wDate <= now) {
        recent4WeeksVolume += wVol;
      } else if (wDate >= fiftySixDaysAgo && wDate < twentyEightDaysAgo) {
        prior4WeeksVolume += wVol;
      }
    });

    // Calculate Training Streak (real-time relative to today, allowing 1 rest day)
    let streak = { currentStreak: 0, bestStreak: 0, isActive: false };
    if (allWorkouts.length > 0) {
      const dateSet = new Set(
        allWorkouts.map((w) => {
          const d = new Date(w.date);
          return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        })
      );
      const sortedDates = Array.from(dateSet).sort();

      if (sortedDates.length > 0) {
        let best = 1;
        let currentRun = 1;
        for (let i = 1; i < sortedDates.length; i++) {
          const prev = new Date(sortedDates[i - 1]);
          const curr = new Date(sortedDates[i]);
          const diff = Math.round((curr - prev) / (1000 * 60 * 60 * 24));
          if (diff <= 2) {
            currentRun += diff;
          } else {
            currentRun = 1;
          }
          if (currentRun > best) best = currentRun;
        }

        const todayMidnight = new Date(now);
        todayMidnight.setHours(0, 0, 0, 0);
        const latestDate = new Date(sortedDates[sortedDates.length - 1]);
        latestDate.setHours(0, 0, 0, 0);
        const daysSinceLatest = Math.max(0, Math.round((todayMidnight - latestDate) / (1000 * 60 * 60 * 24)));

        let currentStreak = 0;
        let isActive = false;
        if (daysSinceLatest <= 2) {
          isActive = true;
          currentStreak = 1;
          for (let i = sortedDates.length - 1; i > 0; i--) {
            const curr = new Date(sortedDates[i]);
            const prev = new Date(sortedDates[i - 1]);
            const diff = Math.round((curr - prev) / (1000 * 60 * 60 * 24));
            if (diff <= 2) {
              currentStreak += diff;
            } else {
              break;
            }
          }
        }

        streak = {
          currentStreak,
          bestStreak: Math.max(best, currentStreak),
          isActive,
        };
      }
    }

    // Lightweight workout entries for Dashboard Frequently Trained calculations
    const focusWorkouts = allWorkouts.map((w) => ({
      date: w.date,
      type: w.type,
      name: w.name,
      exercises: Array.isArray(w.exercises)
        ? w.exercises.map((ex) => ({
            name: ex.name,
            muscleGroup: ex.muscleGroup,
          }))
        : [],
    }));

    let volumeTrend = '0%';
    let volumeTrendDirection = 'neutral';

    if (recent4WeeksVolume === 0 && prior4WeeksVolume === 0) {
      volumeTrend = '0%';
      volumeTrendDirection = 'neutral';
    } else if (prior4WeeksVolume === 0 && recent4WeeksVolume > 0) {
      volumeTrend = '+100%';
      volumeTrendDirection = 'up';
    } else if (prior4WeeksVolume > 0) {
      const diffPercent = Math.round(((recent4WeeksVolume - prior4WeeksVolume) / prior4WeeksVolume) * 100);
      volumeTrend = diffPercent >= 0 ? `+${diffPercent}%` : `${diffPercent}%`;
      volumeTrendDirection = diffPercent > 0 ? 'up' : (diffPercent < 0 ? 'down' : 'neutral');
    }

    return res.json({
      success: true,
      data: {
        totalWorkouts,
        totalExercises,
        totalDuration, // in minutes
        totalVolume, // in kg/lbs
        volumeTrend,
        volumeTrendDirection,
        thisWeekWorkouts: thisWeekCount,
        thisWeekDuration,
        activityChart,
        recentWorkouts,
        streak,
        focusWorkouts,
      },
    });
  } catch (error) {
    console.error('[Dashboard Stats Error]', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Server error calculating dashboard statistics',
    });
  }
};

module.exports = {
  getDashboardStats,
};
