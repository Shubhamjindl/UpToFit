import { getPrimaryMuscleGroup } from '../data/exercises';

const CATEGORY_CONFIGS = {
  all: {
    badge: '7 Areas',
    areas: ['Chest', 'Back', 'Legs', 'Shoulders', 'Arms', 'Core', 'Full Body'],
  },
  Strength: {
    badge: '7 Areas',
    areas: ['Chest', 'Back', 'Legs', 'Shoulders', 'Arms', 'Core', 'Full Body'],
  },
  Bodyweight: {
    badge: '6 Areas',
    areas: ['Core', 'Arms', 'Chest', 'Back', 'Legs', 'Full Body'],
  },
  Yoga: {
    badge: '5 Focus Areas',
    areas: ['Spine & Mobility', 'Flexibility', 'Balance & Stability', 'Core & Alignment', 'Restoration & Recovery'],
  },
  Cardio: {
    badge: '3 Focus Areas',
    areas: ['Legs & Endurance', 'Core & Stamina', 'Full Body Conditioning'],
  },
  Sports: {
    badge: '5 Focus Areas',
    areas: ['Legs & Speed', 'Shoulders & Power', 'Core & Agility', 'Full Body Conditioning', 'Back & Stamina'],
  },
};

/**
 * Deterministic mapping from every category-specific focus tag
 * into one of the 7 universal body areas shown under "All Categories".
 */
const ALL_CATEGORIES_TAG_MAP = {
  Chest: 'Chest',
  Back: 'Back',
  Legs: 'Legs',
  Shoulders: 'Shoulders',
  Arms: 'Arms',
  Core: 'Core',
  'Full Body': 'Full Body',
  // Cardio focus tags
  'Legs & Endurance': 'Legs',
  'Core & Stamina': 'Core',
  'Full Body Conditioning': 'Full Body',
  // Sports focus tags
  'Legs & Speed': 'Legs',
  'Shoulders & Power': 'Shoulders',
  'Core & Agility': 'Core',
  'Back & Stamina': 'Back',
  // Yoga focus tags
  'Spine & Mobility': 'Back',
  Spine: 'Back',
  Flexibility: 'Full Body',
  'Core & Alignment': 'Core',
  'Balance & Stability': 'Core',
  'Restoration & Recovery': 'Full Body',
};

/**
 * Compute explicit tag-driven focus area session counts across workouts (no keyword guessing).
 */
export const computeMuscleFocusStats = (workouts, focusCategory = 'all', focusTimeframe = 'all') => {
  const config = CATEGORY_CONFIGS[focusCategory] || CATEGORY_CONFIGS.all;
  const targetAreas = config.areas;

  if (!workouts || workouts.length === 0) {
    return {
      focusList: targetAreas.map((name) => ({ name, sessions: 0, barPercent: 0 })),
      focusAreaCount: targetAreas.length,
      badgeLabel: config.badge,
      primaryFocus: 'None Yet',
      totalSessions: 0,
    };
  }

  let focusWorkouts = workouts;
  if (focusTimeframe !== 'all') {
    const days = focusTimeframe === '30days' ? 30 : 90;
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - days);
    cutoff.setHours(0, 0, 0, 0);
    focusWorkouts = workouts.filter((w) => new Date(w.date) >= cutoff);
  }

  const areaCounts = {};
  targetAreas.forEach((area) => {
    areaCounts[area] = 0;
  });

  let matchedWorkoutCount = 0;

  focusWorkouts.forEach((w) => {
    const wType = w.type || 'Strength';
    const isEligible = focusCategory === 'all' || wType === focusCategory;
    if (!isEligible) return;

    const matchedInWorkout = new Set();

    (w.exercises || []).forEach((ex) => {
      const rawPrimary = getPrimaryMuscleGroup(ex, wType);
      if (!rawPrimary) return;

      if (focusCategory === 'all') {
        const mapped = ALL_CATEGORIES_TAG_MAP[rawPrimary];
        if (mapped && areaCounts[mapped] !== undefined) {
          matchedInWorkout.add(mapped);
        }
      } else if (targetAreas.includes(rawPrimary)) {
        matchedInWorkout.add(rawPrimary);
      }
    });

    matchedWorkoutCount += 1;
    matchedInWorkout.forEach((area) => {
      if (areaCounts[area] !== undefined) {
        areaCounts[area] += 1;
      }
    });
  });

  const maxVal = Math.max(...Object.values(areaCounts), 1);
  const focusList = targetAreas.map((name) => {
    const count = areaCounts[name] || 0;
    return {
      name,
      sessions: count,
      barPercent: count === 0 ? 0 : Math.max(12, Math.round((count / maxVal) * 88)),
    };
  });

  focusList.sort((a, b) => {
    if (b.sessions !== a.sessions) return b.sessions - a.sessions;
    return targetAreas.indexOf(a.name) - targetAreas.indexOf(b.name);
  });

  const activeAreas = focusList.filter((m) => m.sessions > 0);
  const topTwo = activeAreas.slice(0, 2).map((m) => m.name);
  const primaryFocus = topTwo.length > 0 ? topTwo.join(' & ') : 'General Fitness';

  return {
    focusList,
    focusAreaCount: targetAreas.length,
    badgeLabel: config.badge,
    primaryFocus,
    totalSessions: matchedWorkoutCount,
  };
};
