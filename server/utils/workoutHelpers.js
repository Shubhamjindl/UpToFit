const DAY_MS = 86400000;
const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Escape all JS regular-expression metacharacters for safe literal search matching.
 */
const escapeRegExp = (str = '') =>
  String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Normalize and sanitize incoming exercise items for workout create/update operations.
 */
const sanitizeExercises = (exercises) => {
  if (!Array.isArray(exercises)) return [];
  return exercises
    .filter((ex) => ex && ex.name && String(ex.name).trim() !== '')
    .map((ex) => ({
      name: String(ex.name).trim(),
      sets: Number(ex.sets) > 0 ? Number(ex.sets) : 1,
      reps: Number(ex.reps) > 0 ? Number(ex.reps) : 1,
      weight: Number(ex.weight) >= 0 ? Number(ex.weight) : 0,
      muscleGroup: ex.muscleGroup ? String(ex.muscleGroup).trim() : '',
      unit: ex.unit ? String(ex.unit).trim() : '',
    }));
};

/**
 * Parse a workout calendar date, normalizing date-only strings (YYYY-MM-DD)
 * to UTC noon so calendar dates never drift across global timezones.
 */
const parseWorkoutDate = (dateVal) => {
  if (!dateVal) return new Date();
  if (typeof dateVal === 'string' && DATE_ONLY_REGEX.test(dateVal.trim())) {
    return new Date(`${dateVal.trim()}T12:00:00.000Z`);
  }
  return new Date(dateVal);
};

/**
 * Build MongoDB query date bounds while handling both date-only strings (YYYY-MM-DD)
 * and full ISO timestamp strings safely.
 */
const parseDateRangeFilter = (startDate, endDate) => {
  const filter = {};
  if (startDate) {
    const cleanStart = String(startDate).trim();
    filter.$gte = DATE_ONLY_REGEX.test(cleanStart)
      ? new Date(`${cleanStart}T00:00:00.000Z`)
      : new Date(cleanStart);
  }
  if (endDate) {
    const cleanEnd = String(endDate).trim();
    if (DATE_ONLY_REGEX.test(cleanEnd)) {
      filter.$lte = new Date(`${cleanEnd}T23:59:59.999Z`);
    } else {
      const end = new Date(cleanEnd);
      end.setHours(23, 59, 59, 999);
      filter.$lte = end;
    }
  }
  return filter;
};

/**
 * Format a Date instance into YYYY-MM-DD using server local calendar components.
 */
const formatLocalYYYYMMDD = (dateInput) => {
  const d = new Date(dateInput);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

/**
 * Convert a Date or YYYY-MM-DD string into an integer day index (days since epoch)
 * using calendar components without UTC/local or DST boundary drift.
 */
const toDayIndex = (dateOrKey) => {
  if (typeof dateOrKey === 'string' && DATE_ONLY_REGEX.test(dateOrKey.trim())) {
    const [y, m, d] = dateOrKey.trim().split('-').map(Number);
    return Math.floor(Date.UTC(y, m - 1, d) / DAY_MS);
  }
  const d = new Date(dateOrKey);
  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY_MS);
};

/**
 * Round training volume to 2 decimal places to remove IEEE-754 floating-point noise
 * while preserving fractional weights (e.g., 1.25 kg or 2.5 kg plates).
 */
const roundVolume = (val) => Math.round((Number(val) || 0) * 100) / 100;

module.exports = {
  escapeRegExp,
  sanitizeExercises,
  parseWorkoutDate,
  parseDateRangeFilter,
  formatLocalYYYYMMDD,
  toDayIndex,
  roundVolume,
};
