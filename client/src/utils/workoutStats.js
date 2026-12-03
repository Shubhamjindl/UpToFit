import { findPresetExercise, getPrimaryMuscleGroup } from '../data/exercises';

const MUSCLE_RULES = {
  Legs: [/squat/i, /leg/i, /lunge/i, /deadlift/i, /calf/i, /hamstring/i, /quad/i, /glute/i],
  Chest: [/chest/i, /bench/i, /fly/i, /push[\s-]?up/i, /pec/i, /dip/i],
  Back: [/pull[\s-]?up/i, /lat/i, /row/i, /back/i, /chin[\s-]?up/i],
  Shoulders: [/shoulder/i, /overhead/i, /military/i, /lateral raise/i, /deltoid/i, /arnold/i],
  Arms: [/bicep/i, /tricep/i, /curl/i, /pushdown/i, /skull/i, /arm/i],
  Core: [/core/i, /ab/i, /plank/i, /crunch/i, /climber/i],
};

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

const matchRegexFocusArea = (text, matchedSet) => {
  for (const [muscle, regexes] of Object.entries(MUSCLE_RULES)) {
    if (regexes.some((r) => r.test(text || ''))) {
      matchedSet.add(muscle);
      return true;
    }
  }
  return false;
};

/**
 * Compute dynamic category-aware focus area session counts across a list of workouts.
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
    const matchedInWorkout = new Set();
    const wType = w.type || 'Strength';

    let isEligible = false;
    if (focusCategory === 'all') {
      isEligible = true;
    } else if (focusCategory === 'Cardio') {
      isEligible = ['Cardio', 'Running', 'Cycling', 'HIIT'].includes(wType) || wType === 'Hybrid';
    } else {
      isEligible = wType === focusCategory || wType === 'Hybrid';
    }

    if (!isEligible) return;

    (w.exercises || []).forEach((ex) => {
      const rawPrimary = getPrimaryMuscleGroup(ex) || (ex.muscleGroup ? ex.muscleGroup.trim() : '');
      const preset = findPresetExercise(ex.name || '');

      if (focusCategory === 'all') {
        if (targetAreas.includes(rawPrimary)) matchedInWorkout.add(rawPrimary);
        else if (rawPrimary.includes('Legs') || wType === 'Running' || wType === 'Cycling') matchedInWorkout.add('Legs');
        else if (rawPrimary.includes('Shoulders')) matchedInWorkout.add('Shoulders');
        else if (rawPrimary.includes('Core')) matchedInWorkout.add('Core');
        else if (rawPrimary.includes('Spine') || rawPrimary.includes('Back')) matchedInWorkout.add('Back');
        else if (rawPrimary.includes('Flexibility') || rawPrimary.includes('Full Body')) matchedInWorkout.add('Full Body');
        else matchRegexFocusArea(ex.name, matchedInWorkout);
      } else if (focusCategory === 'Strength' || focusCategory === 'Bodyweight') {
        const matchesCat =
          wType === focusCategory ||
          (preset &&
            (preset.category === focusCategory ||
              (Array.isArray(preset.category) && preset.category.includes(focusCategory)))) ||
          targetAreas.includes(rawPrimary);
        if (matchesCat) {
          if (targetAreas.includes(rawPrimary)) matchedInWorkout.add(rawPrimary);
          else matchRegexFocusArea(ex.name, matchedInWorkout);
        }
      } else if (focusCategory === 'Yoga') {
        const isYogaEx =
          wType === 'Yoga' ||
          (preset && (preset.category === 'Yoga' || (Array.isArray(preset.category) && preset.category.includes('Yoga'))));
        if (isYogaEx) {
          if (targetAreas.includes(rawPrimary)) matchedInWorkout.add(rawPrimary);
          else {
            const lower = (ex.name || '').toLowerCase();
            if (lower.includes('downward') || lower.includes('dog') || lower.includes('stretch')) matchedInWorkout.add('Flexibility');
            else if (lower.includes('warrior') || lower.includes('balance')) matchedInWorkout.add('Balance & Stability');
            else if (lower.includes('child') || lower.includes('rest')) matchedInWorkout.add('Restoration & Recovery');
            else matchedInWorkout.add('Spine & Mobility');
          }
        }
      } else if (focusCategory === 'Cardio') {
        const isCardioEx =
          ['Cardio', 'Running', 'Cycling', 'HIIT'].includes(wType) ||
          (preset && (preset.category === 'Cardio' || (Array.isArray(preset.category) && preset.category.includes('Cardio'))));
        if (isCardioEx) {
          if (targetAreas.includes(rawPrimary)) matchedInWorkout.add(rawPrimary);
          else {
            const lower = (ex.name || '').toLowerCase();
            if (lower.includes('burpee') || lower.includes('circuit') || lower.includes('hiit')) matchedInWorkout.add('Full Body Conditioning');
            else if (lower.includes('climber') || lower.includes('sprint')) matchedInWorkout.add('Core & Stamina');
            else matchedInWorkout.add('Legs & Endurance');
          }
        }
      } else if (focusCategory === 'Sports') {
        const isSportsEx =
          wType === 'Sports' ||
          (preset && (preset.category === 'Sports' || (Array.isArray(preset.category) && preset.category.includes('Sports'))));
        if (isSportsEx) {
          if (targetAreas.includes(rawPrimary)) matchedInWorkout.add(rawPrimary);
          else {
            const lower = (ex.name || '').toLowerCase();
            if (lower.includes('boxing')) matchedInWorkout.add('Shoulders & Power');
            else if (lower.includes('swimming') || lower.includes('cricket')) matchedInWorkout.add('Full Body Conditioning');
            else matchedInWorkout.add('Legs & Speed');
          }
        }
      }
    });

    if (matchedInWorkout.size === 0) {
      if (focusCategory === 'Cardio' && ['Running', 'Cycling', 'Cardio'].includes(wType)) matchedInWorkout.add('Legs & Endurance');
      else if (focusCategory === 'Sports' && wType === 'Sports') matchedInWorkout.add('Legs & Speed');
      else if (focusCategory === 'Yoga' && wType === 'Yoga') matchedInWorkout.add('Spine & Mobility');
      else if ((focusCategory === 'Strength' && wType === 'Strength') || focusCategory === 'all') {
        for (const [muscle, regexes] of Object.entries(MUSCLE_RULES)) {
          if (regexes.some((r) => r.test(w.name || ''))) {
            matchedInWorkout.add(muscle);
          }
        }
      }
    }

    if (matchedInWorkout.size > 0 || isEligible) {
      matchedWorkoutCount += 1;
      matchedInWorkout.forEach((area) => {
        if (areaCounts[area] !== undefined) {
          areaCounts[area] += 1;
        }
      });
    }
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
