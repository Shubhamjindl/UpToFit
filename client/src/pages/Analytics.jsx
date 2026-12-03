import React, { useState, useEffect, useRef, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  LabelList,
} from 'recharts';
import { useAuth } from '../context/AuthContext';
import StatCard from '../components/StatCard';
import { getExerciseUnit, UNIT_META } from '../data/exercises';
import {
  BarChartIcon,
  ClockIcon,
  DumbbellIcon,
  FlameIcon,
  TrophyIcon,
  ActivityIcon,
  TrendingUpIcon,
  CalendarIcon,
  ZapIcon,
  PlusIcon,
} from '../components/Icons';

const formatChartDate = (dateVal) => {
  if (!dateVal) return '';
  const d = new Date(dateVal);
  if (isNaN(d.getTime())) return String(dateVal);
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
};

const API_URL = import.meta.env.VITE_API_URL || '/api';

const TYPE_COLORS = {
  Strength: '#10b981',
  Bodyweight: '#0ea5e9',
  Cardio: '#f59e0b',
  Yoga: '#8b5cf6',
  Sports: '#6366f1',
};

const DEFAULT_COLORS = ['#0284c7', '#ef4444', '#f59e0b', '#10b981', '#8b5cf6', '#06b6d4'];

const Analytics = () => {
  const { token, user, isDemo: authDemo } = useAuth();
  const isDemo = authDemo || user?.email?.toLowerCase() === 'alex.fit@example.com' || Boolean(user?.isDemo);
  const [data, setData] = useState(null);
  const [selectedExercise, setSelectedExercise] = useState('');
  const [freqTab, setFreqTab] = useState('active'); // 'active' | '4weeks' | '4months'
  const [mobileTab, setMobileTab] = useState('progress'); // 'progress' | 'distribution' | 'frequency' | 'trends'
  const [hoveredPieIndex, setHoveredPieIndex] = useState(null);
  const [selectedPieIndex, setSelectedPieIndex] = useState(null);
  const [lastSelectedPieIndex, setLastSelectedPieIndex] = useState(0);
  const [pieCursor, setPieCursor] = useState({ x: 0, y: 0 });

  const handlePieSelect = (idx) => {
    setLastSelectedPieIndex(idx);
    setSelectedPieIndex((prev) => (prev === idx ? null : idx));
  };
  const [exerciseProgress, setExerciseProgress] = useState([]);
  const [exDropdownOpen, setExDropdownOpen] = useState(false);
  const exDropdownRef = useRef(null);
  const [loading, setLoading] = useState(true);
  const [loadingEx, setLoadingEx] = useState(false);
  const [error, setError] = useState(null);

  const rawDurationTrends = data?.durationTrends || [];

  const durationTrends = useMemo(() => {
    return rawDurationTrends.map((item) => ({
      ...item,
      date: formatChartDate(item.rawDate || item.date),
    }));
  }, [rawDurationTrends]);

  const formattedExerciseProgress = useMemo(() => {
    return (exerciseProgress || []).map((item) => ({
      ...item,
      date: formatChartDate(item.rawDate || item.date),
    }));
  }, [exerciseProgress]);

  // Click outside to dismiss exercise dropdown
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (exDropdownRef.current && !exDropdownRef.current.contains(e.target)) {
        setExDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch(`${API_URL}/analytics`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!res.ok) {
        throw new Error('Failed to load analytics data');
      }

      const json = await res.json();
      setData(json.data);

      if (json.data?.selectedExercise) {
        setSelectedExercise(json.data.selectedExercise);
        setExerciseProgress(json.data.exerciseProgress || []);
      }
    } catch (err) {
      console.error('Analytics error:', err);
      setError(err.message || 'Error loading analytics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, [token]);

  const handleExerciseChange = async (exerciseName) => {
    setSelectedExercise(exerciseName);
    try {
      setLoadingEx(true);
      const res = await fetch(
        `${API_URL}/analytics?exercise=${encodeURIComponent(exerciseName)}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (res.ok) {
        const json = await res.json();
        setExerciseProgress(json.data?.exerciseProgress || []);
      }
    } catch (err) {
      console.error('Error fetching exercise progress:', err);
    } finally {
      setLoadingEx(false);
    }
  };

  if (loading) {
    return (
      <div className="container py-5 text-center">
        <div className="spinner-border text-success" role="status">
          <span className="visually-hidden">Loading Analytics...</span>
        </div>
        <p className="text-muted mt-2 small">Computing workout metrics & trends...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container py-5">
        <div className="alert alert-danger rounded-3" role="alert">
          {error}
        </div>
      </div>
    );
  }

  const summary = data?.summary || {};
  const frequencyByPeriod = data?.frequencyByPeriod || {};
  const typeDistribution = data?.typeDistribution || [];
  const distinctExercises = data?.distinctExercises || [];

  const FREQ_TABS = {
    active: {
      label: 'Active Period',
      subtitle: 'Sessions per week (Last Active Period)',
      avgLabel: 'Weekly Avg:',
      data: frequencyByPeriod.activePeriod || [],
    },
    '4weeks': {
      label: '4 Weeks',
      subtitle: 'Sessions per week (Last 4 Weeks)',
      avgLabel: 'Weekly Avg:',
      data: frequencyByPeriod.last4Weeks || [],
    },
    '4months': {
      label: '4 Months',
      subtitle: 'Monthly workout sessions (Last 4 Months)',
      avgLabel: 'Monthly Avg:',
      data: frequencyByPeriod.last4Months || [],
    },
  };

  const currentFreq = FREQ_TABS[freqTab] || FREQ_TABS.active;
  const freqChartData = currentFreq.data;
  const freqAvg =
    freqChartData.length > 0
      ? (freqChartData.reduce((sum, item) => sum + (item.workouts || 0), 0) / freqChartData.length).toFixed(1)
      : '0.0';

  return (
    <div className="container py-4 animate-fade-in">
      {/* Title Header */}
      <div className="mb-3 mb-md-4">
        <h1 className="fw-semibold text-primary-custom mb-1 h3" style={{ fontWeight: 600 }}>Progress Analytics</h1>
        <p className="text-muted mb-0 small">
          Visualize workout frequency, duration trends, exercise strength progress, and category distribution
        </p>
      </div>

      {/* Top 4 Metric Cards (2x2 Compact Grid on Mobile) */}
      <div className="row g-2 g-md-4 mb-3 mb-md-4">
        {/* Card 1: AVG DURATION */}
        <div className="col-6 col-lg-3">
          <StatCard
            title="Avg Duration"
            value={summary.totalWorkouts > 0 ? `${summary.averageDuration || 0} min` : '0 min'}
            subtitle={summary.totalWorkouts > 0 ? 'Average session length' : 'No workouts logged yet'}
            colorTheme="mint"
            icon={<ClockIcon size={22} />}
          />
        </div>

        {/* Card 2: TOP CATEGORY */}
        <div className="col-6 col-lg-3">
          <StatCard
            title="Top Category"
            value={summary.favoriteType && summary.favoriteType !== 'None' ? summary.favoriteType : 'None'}
            subtitle={summary.favoriteType && summary.favoriteType !== 'None' ? 'Most frequent workout type' : 'No workouts logged yet'}
            colorTheme="blue"
            icon={<ActivityIcon size={22} />}
          />
        </div>

        {/* Card 3: HEAVIEST LIFT */}
        <div className="col-6 col-lg-3">
          <StatCard
            title="Heaviest Lift"
            value={summary.heaviestLift?.weight ? `${summary.heaviestLift.weight} kg` : '0 kg'}
            subtitle={summary.heaviestLift?.exercise || 'No lifts recorded yet'}
            colorTheme="purple"
            icon={<TrophyIcon size={22} />}
          />
        </div>

        {/* Card 4: TOTAL VOLUME */}
        <div className="col-6 col-lg-3">
          <StatCard
            title="Total Volume"
            value={`${(summary.totalVolume || 0).toLocaleString()} kg`}
            subtitle="Weight moved all-time"
            colorTheme="amber"
            icon={<FlameIcon size={22} />}
          />
        </div>
      </div>

      {/* Mobile Chip Tab Bar (< md only) */}
      <div className="d-flex d-md-none mobile-chip-tabs mb-3" role="tablist" aria-label="Analytics chart sections">
        {[
          { key: 'progress', label: 'Progress', icon: <TrendingUpIcon size={14} /> },
          { key: 'distribution', label: 'Distribution', icon: <ActivityIcon size={14} /> },
          { key: 'frequency', label: 'Frequency', icon: <BarChartIcon size={14} /> },
          { key: 'trends', label: 'Trends', icon: <CalendarIcon size={14} /> },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setMobileTab(tab.key)}
            className={`mobile-chip-btn ${mobileTab === tab.key ? 'active' : ''}`}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Row 1: 2 Big Charts Side by Side (50% / 50%) with generous spacing */}
      <div className={`row g-3 g-md-4 mb-0 mb-md-4 pb-0 pb-md-2 ${mobileTab === 'frequency' || mobileTab === 'trends' ? '' : 'd-none d-md-flex'}`}>
        {/* Chart 1: Workout Frequency (Active Period / 4 Weeks / 4 Months) */}
        <div className={`col-12 col-lg-6 ${mobileTab === 'frequency' ? 'mb-3 mb-md-0' : 'd-none d-md-block'}`}>
          <div className="card card-fittrack p-3 p-md-4 h-100 d-flex flex-column justify-content-between">
            <div>
              <div className="d-flex flex-wrap align-items-start justify-content-between gap-2 mb-3">
                <div className="d-flex align-items-center" style={{ gap: '0.65rem' }}>
                  <div className="p-1.5 rounded-2 bg-emerald-subtle text-emerald d-flex align-items-center justify-content-center flex-shrink-0" style={{ width: 32, height: 32 }}>
                    <BarChartIcon size={16} />
                  </div>
                  <div>
                    <h5 className="fw-semibold text-primary-custom mb-0" style={{ fontSize: '0.98rem', fontWeight: 600 }}>
                      Workout Frequency
                    </h5>
                    <p className="text-muted smaller mb-0">
                      {currentFreq.subtitle}
                    </p>
                  </div>
                </div>

                {/* Dropdown Selector */}
                <select
                  value={freqTab}
                  onChange={(e) => setFreqTab(e.target.value)}
                  className="overview-timeframe-select flex-shrink-0"
                  aria-label="Workout frequency timeframe filter"
                >
                  <option value="active">Last Active Period</option>
                  <option value="4weeks">Last 4 Weeks</option>
                  <option value="4months">Last 4 Months</option>
                </select>
              </div>

              <div style={{ width: '100%', minHeight: 240, height: (summary.totalWorkouts || 0) > 0 && freqChartData.some((item) => (item.workouts || 0) > 0) ? 240 : 'auto' }}>
                {(summary.totalWorkouts || 0) > 0 && freqChartData.some((item) => (item.workouts || 0) > 0) ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={freqChartData}
                      margin={{ top: 20, right: 15, left: -5, bottom: 0 }}
                      accessibilityLayer={false}
                    >
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(148, 163, 184, 0.15)" />
                      <XAxis dataKey="label" stroke="#94a3b8" fontSize={11} tickLine={false} />
                      <YAxis
                        stroke="#94a3b8"
                        fontSize={11}
                        tickLine={false}
                        allowDecimals={false}
                        domain={[0, (dataMax) => Math.max(8, Math.ceil((dataMax + 1) / 2) * 2)]}
                      />
                      <Tooltip
                        isAnimationActive={false}
                        animationDuration={0}
                        cursor={{ fill: 'rgba(16, 185, 129, 0.08)' }}
                        wrapperStyle={{ outline: 'none', pointerEvents: 'none' }}
                        content={({ active, payload }) => {
                          if (active && payload && payload.length) {
                            const item = payload[0].payload;
                            return (
                              <div
                                className="card-fittrack shadow-md small rounded-3"
                                style={{ minWidth: 165, padding: '10px 14px' }}
                              >
                                <div className="fw-bold text-primary-custom mb-1">{item.tooltipTitle || item.label}</div>
                                <div className="text-emerald fw-semibold">
                                  Workouts: {item.workouts}
                                </div>
                                {typeof item.totalDuration === 'number' && (
                                  <div className="text-muted smaller">
                                    Duration: {item.totalDuration} mins
                                  </div>
                                )}
                              </div>
                            );
                          }
                          return null;
                        }}
                      />
                      <Bar
                        dataKey="workouts"
                        fill="#10b981"
                        radius={[4, 4, 0, 0]}
                        maxBarSize={42}
                        activeBar={{ fill: '#34d399', stroke: '#6ee7b7', strokeWidth: 1.5 }}
                      >
                        <LabelList
                          dataKey="workouts"
                          position="top"
                          fill="var(--text-primary)"
                          fontSize={11}
                          fontWeight={700}
                          offset={5}
                        />
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="empty-banner-card">
                    <div className="empty-banner-media">
                      <img
                        src="/empty-frequency.jpg"
                        alt="Yoga mat, cork block, bottle and towel"
                        className="empty-banner-img"
                      />
                      <div className="empty-banner-fade" />
                    </div>
                    <div className="empty-banner-body">
                      <h5 className="empty-banner-title">No workout frequency yet!</h5>
                      <p className="empty-banner-text">
                        Log sessions across the week to track your consistency and workout cadence.
                      </p>
                      {!isDemo && (
                        <Link to="/workouts/new" className="btn btn-primary-green empty-banner-cta">
                          <PlusIcon size={17} />
                          <span>Log a Workout</span>
                        </Link>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {(summary.totalWorkouts || 0) > 0 && freqChartData.some((item) => (item.workouts || 0) > 0) && (
              <div
                className="smaller text-muted pt-3 mt-3 border-top d-flex align-items-center"
                style={{ fontSize: '0.8rem', borderColor: 'var(--border-color)' }}
              >
                <span className="d-inline-flex align-items-center text-nowrap" style={{ gap: '0.5rem' }}>
                  <TrendingUpIcon size={13} className="text-muted flex-shrink-0" />
                  <span>
                    <span className="text-muted">{currentFreq.avgLabel}&nbsp;</span>
                    <strong className="text-primary-custom fw-bold">{freqAvg} workouts</strong>
                  </span>
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Chart 2: Session Duration Trend */}
        <div className={`col-12 col-lg-6 ${mobileTab === 'trends' ? 'mb-3 mb-md-0' : 'd-none d-md-block'}`}>
          <div className="card card-fittrack p-3 p-md-4 h-100">
            <div className="d-flex align-items-center mb-3" style={{ gap: '0.65rem' }}>
              <div className="p-1.5 rounded-2 bg-emerald-subtle text-emerald d-flex align-items-center justify-content-center flex-shrink-0" style={{ width: 32, height: 32 }}>
                <ClockIcon size={16} />
              </div>
              <div>
                <h5 className="fw-semibold text-primary-custom mb-0" style={{ fontSize: '0.98rem', fontWeight: 600 }}>
                  Session Duration Trend
                </h5>
                <p className="text-muted smaller mb-0">
                  Active workout time (minutes) chronologically
                </p>
              </div>
            </div>

            <div style={{ width: '100%', minHeight: 260, height: durationTrends.length > 0 ? 260 : 'auto' }}>
              {durationTrends.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={durationTrends}
                    margin={{ top: 15, right: 15, left: -5, bottom: 0 }}
                    accessibilityLayer={false}
                  >
                    <defs>
                      <linearGradient id="durationGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.25} />
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(148, 163, 184, 0.15)" />
                    <XAxis dataKey="date" stroke="#94a3b8" fontSize={10} tickLine={false} interval="preserveStartEnd" minTickGap={26} />
                    <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} />
                    <Tooltip
                      isAnimationActive={false}
                      animationDuration={0}
                      cursor={{ stroke: '#10b981', strokeWidth: 1 }}
                      wrapperStyle={{ outline: 'none', pointerEvents: 'none' }}
                      content={({ active, payload }) => {
                        if (active && payload && payload.length) {
                          const item = payload[0].payload;
                          return (
                            <div
                              className="card-fittrack shadow-md small rounded-3"
                              style={{ minWidth: 150, padding: '10px 14px' }}
                            >
                              <div className="fw-bold text-primary-custom mb-1">{item.date}</div>
                              <div className="text-emerald fw-semibold">
                                Duration: {payload[0].value} min
                              </div>
                            </div>
                          );
                        }
                        return null;
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="duration"
                      stroke="#10b981"
                      strokeWidth={2.5}
                      fill="url(#durationGrad)"
                      dot={{ r: 3.5, fill: '#10b981', strokeWidth: 1.5, stroke: '#fff' }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="empty-banner-card">
                  <div className="empty-banner-media">
                    <img
                      src="/empty-trends.jpg"
                      alt="Runner silhouetted against mountain sunrise"
                      className="empty-banner-img"
                    />
                    <div className="empty-banner-fade" />
                  </div>
                  <div className="empty-banner-body">
                    <h5 className="empty-banner-title">No duration trends yet!</h5>
                    <p className="empty-banner-text">
                      Log workout sessions with active duration to visualize session trends over time.
                    </p>
                    {!isDemo && (
                      <Link to="/workouts/new" className="btn btn-primary-green empty-banner-cta">
                        <PlusIcon size={17} />
                        <span>Log a Workout</span>
                      </Link>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Row 2: 2 Big Charts Side by Side (50% / 50%) */}
      <div className={`row g-3 g-md-4 mb-4 ${mobileTab === 'progress' || mobileTab === 'distribution' ? '' : 'd-none d-md-flex'}`}>
        {/* Chart 3: Adaptive Exercise Progression (Weight / Reps / Hold / Duration / Cycles / Laps) */}
        {(() => {
          const hasWeight = exerciseProgress.some((p) => (Number(p.weight) || 0) > 0);
          const latestPoint = [...exerciseProgress].reverse().find((p) => p.unit) ||
            exerciseProgress[exerciseProgress.length - 1];
          const resolvedUnit = getExerciseUnit(
            { name: selectedExercise, unit: latestPoint?.unit || '' },
            latestPoint?.workoutType || 'Strength'
          );
          const unitMeta = UNIT_META[resolvedUnit] || UNIT_META.reps;
          const isTimedUnit = resolvedUnit === 'sec' || resolvedUnit === 'min';

          let chartTitle = 'Exercise Progression';
          let chartSubtitle = 'Track progressive overload & max weight over time';
          let chartUnit = 'kg';
          let chartColor = '#0284c7';
          let dataKey = 'weight';
          let tooltipLabel = 'Max Weight';
          let domain = ['dataMin - 5', 'dataMax + 5'];

          if (hasWeight) {
            chartTitle = 'Exercise Progression';
            chartSubtitle = 'Track progressive overload & max weight over time';
            chartUnit = 'kg';
            chartColor = '#0284c7';
            dataKey = 'weight';
            tooltipLabel = 'Max Weight';
            domain = ['dataMin - 5', 'dataMax + 5'];
          } else {
            chartTitle = 'Exercise Progression';
            chartSubtitle = unitMeta.chartSubtitle;
            chartUnit = unitMeta.chartUnit;
            chartColor = isTimedUnit ? '#8b5cf6' : '#10b981';
            dataKey = 'reps';
            tooltipLabel = unitMeta.chartTitle;
            domain = isTimedUnit ? [0, 'dataMax + 10'] : [0, 'dataMax + 5'];
          }

          // Filter out 0-weight entries when tracking weight progression so empty sets do not drag down the curve
          const displayProgress = hasWeight
            ? formattedExerciseProgress.filter((p) => (Number(p.weight) || 0) > 0)
            : formattedExerciseProgress;

          // Build concise Key Insight text for mobile Progress view
          let insightText = '';
          if (displayProgress.length >= 2) {
            const firstVal = Number(displayProgress[0][dataKey]) || 0;
            const lastVal = Number(displayProgress[displayProgress.length - 1][dataKey]) || 0;
            const diff = lastVal - firstVal;
            const pct = firstVal > 0 ? Math.round((diff / firstVal) * 100) : 0;
            if (diff > 0) {
              insightText = `Your ${selectedExercise} improved by +${diff}${chartUnit} (+${pct}%) across ${displayProgress.length} sessions.`;
            } else if (diff < 0) {
              insightText = `Your ${selectedExercise} shifted by ${diff}${chartUnit} (${pct}%) across ${displayProgress.length} sessions.`;
            } else {
              insightText = `Your ${selectedExercise} held steady at ${lastVal}${chartUnit} over ${displayProgress.length} sessions.`;
            }
          } else if (displayProgress.length === 1) {
            insightText = `Latest ${selectedExercise} record: ${displayProgress[0][dataKey]}${chartUnit} on ${displayProgress[0].date}.`;
          }

          return (
            <div className={`col-12 col-lg-6 ${mobileTab === 'progress' ? 'mb-3 mb-md-0' : 'd-none d-md-block'}`}>
              <div className="card card-fittrack p-3 p-md-4 h-100 d-flex flex-column justify-content-between">
                <div>
                  <div className="d-flex justify-content-between align-items-start gap-2 mb-3">
                    <div className="d-flex align-items-center min-w-0" style={{ gap: '0.65rem' }}>
                      <div
                        className="p-1.5 rounded-2 d-flex align-items-center justify-content-center flex-shrink-0"
                        style={{ width: 32, height: 32, backgroundColor: `${chartColor}20`, color: chartColor }}
                      >
                        {hasWeight ? (
                          <DumbbellIcon size={16} />
                        ) : isTimedUnit ? (
                          <ClockIcon size={16} />
                        ) : (
                          <ActivityIcon size={16} />
                        )}
                      </div>
                      <div>
                        <h5 className="fw-semibold text-primary-custom mb-0" style={{ fontSize: '0.98rem', fontWeight: 600 }}>
                          {chartTitle}
                        </h5>
                        <p className="text-muted smaller mb-0">
                          {chartSubtitle}
                        </p>
                      </div>
                    </div>

                    {distinctExercises.length > 0 && (
                      <div className="position-relative" ref={exDropdownRef}>
                        <button
                          type="button"
                          onClick={() => setExDropdownOpen((prev) => !prev)}
                          className="btn btn-sm btn-outline-secondary d-flex align-items-center justify-content-between gap-2 px-3 py-1.5 rounded-3 text-truncate"
                          style={{ maxWidth: 200, fontSize: '0.85rem', minHeight: 34 }}
                          disabled={loadingEx}
                          title={selectedExercise}
                        >
                          <span className="text-truncate fw-medium">{selectedExercise || 'Select Exercise'}</span>
                          <span className="smaller text-muted">▾</span>
                        </button>

                        {exDropdownOpen && (
                          <div
                            className="analytics-exercise-dropdown shadow-lg animate-fade-in"
                            style={{
                              position: 'absolute',
                              top: 'calc(100% + 4px)',
                              right: 0,
                              width: 235,
                              maxHeight: 200,
                              overflowY: 'auto',
                              overflowX: 'hidden',
                              backgroundColor: 'var(--bg-card)',
                              border: '1px solid var(--border-color)',
                              borderRadius: 12,
                              zIndex: 1050,
                              padding: '6px',
                              boxShadow: '0 12px 30px -5px rgba(0,0,0,0.25)',
                            }}
                          >
                            {distinctExercises.map((ex) => (
                              <div
                                key={ex}
                                onClick={() => {
                                  handleExerciseChange(ex);
                                  setExDropdownOpen(false);
                                }}
                                className={`px-3 py-2 d-flex align-items-center justify-content-between rounded-2 mb-0.5 ${
                                  selectedExercise === ex
                                    ? 'bg-emerald-subtle text-emerald fw-semibold'
                                    : 'text-primary-custom hover-bg-subtle'
                                }`}
                                style={{
                                  cursor: 'pointer',
                                  fontSize: '0.86rem',
                                  lineHeight: '1.35',
                                  transition: 'background-color 0.15s ease',
                                }}
                              >
                                <span className="text-truncate">{ex}</span>
                                {selectedExercise === ex && <span className="ms-2 flex-shrink-0">✓</span>}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  <div style={{ width: '100%', minHeight: 260, height: displayProgress.length > 0 ? 260 : 'auto' }}>
                    {displayProgress.length > 0 ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart
                          data={displayProgress}
                          margin={{ top: 15, right: 15, left: -5, bottom: 0 }}
                          accessibilityLayer={false}
                        >
                          <defs>
                            <linearGradient id="exProgGrad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor={chartColor} stopOpacity={0.25} />
                              <stop offset="95%" stopColor={chartColor} stopOpacity={0} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(148, 163, 184, 0.15)" />
                          <XAxis dataKey="date" stroke="#94a3b8" fontSize={10} tickLine={false} interval="preserveStartEnd" minTickGap={26} />
                          <YAxis
                            stroke="#94a3b8"
                            fontSize={11}
                            tickLine={false}
                            domain={domain}
                            unit={chartUnit}
                          />
                          <Tooltip
                            isAnimationActive={false}
                            animationDuration={0}
                            cursor={{ stroke: chartColor, strokeWidth: 1 }}
                            wrapperStyle={{ outline: 'none', pointerEvents: 'none' }}
                            content={({ active, payload }) => {
                              if (active && payload && payload.length) {
                                const item = payload[0].payload;
                                return (
                                  <div
                                    className="card-fittrack shadow-md small rounded-3"
                                    style={{ minWidth: 155, padding: '10px 14px' }}
                                  >
                                    <div className="fw-bold text-primary-custom mb-1">{item.date}</div>
                                    <div className="fw-semibold" style={{ color: chartColor }}>
                                      {tooltipLabel}: {payload[0].value}
                                      {chartUnit.startsWith(' ') ? chartUnit : ` ${chartUnit}`}
                                    </div>
                                  </div>
                                );
                              }
                              return null;
                            }}
                          />
                          <Area
                            type="monotone"
                            dataKey={dataKey}
                            stroke={chartColor}
                            strokeWidth={2.5}
                            fill="url(#exProgGrad)"
                            dot={{ r: 4, fill: chartColor, strokeWidth: 2, stroke: '#fff' }}
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="empty-banner-card">
                        <div className="empty-banner-media">
                          <img
                            src="/empty-progression.jpg"
                            alt="Runner silhouetted against mountain sunrise"
                            className="empty-banner-img"
                          />
                          <div className="empty-banner-fade" />
                        </div>
                        <div className="empty-banner-body">
                          <h5 className="empty-banner-title">No progression data yet!</h5>
                          <p className="empty-banner-text">
                            Log a few workouts to see your performance, consistency, and improvements over time.
                          </p>
                          {!isDemo && (
                            <Link to="/workouts/new" className="btn btn-primary-green empty-banner-cta">
                              <PlusIcon size={17} />
                              <span>Log a Workout</span>
                            </Link>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Mobile Key Insight Box */}
                {insightText && (
                  <div className="d-md-none analytics-insight-box mt-3 d-flex align-items-start gap-2">
                    <span className="text-emerald flex-shrink-0 mt-0.5">
                      <ZapIcon size={16} />
                    </span>
                    <div>
                      <div className="fw-bold text-primary-custom" style={{ fontSize: '0.8rem' }}>
                        Key Insight
                      </div>
                      <div className="text-muted" style={{ fontSize: '0.76rem', lineHeight: 1.4 }}>
                        {insightText}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })()}

        {/* Chart 4: Workout Type Distribution Donut Chart */}
        <div className={`col-12 col-lg-6 ${mobileTab === 'distribution' ? 'mb-3 mb-md-0' : 'd-none d-md-block'}`}>
          <div className="card card-fittrack p-3 p-md-4 h-100 d-flex flex-column justify-content-between">
            <div>
              <div className="d-flex align-items-center mb-3" style={{ gap: '0.65rem' }}>
                <div className="p-1.5 rounded-2 bg-emerald-subtle text-emerald d-flex align-items-center justify-content-center flex-shrink-0" style={{ width: 32, height: 32 }}>
                  <BarChartIcon size={16} />
                </div>
                <div>
                  <h5 className="fw-semibold text-primary-custom mb-0" style={{ fontSize: '0.98rem', fontWeight: 600 }}>
                    Workout Type Distribution
                  </h5>
                  <p className="text-muted smaller mb-0">
                    Percentage breakdown by fitness category
                  </p>
                </div>
              </div>

              <div
                style={{ width: '100%', minHeight: 210, height: typeDistribution.length > 0 ? 210 : 'auto', position: 'relative' }}
                onMouseMove={(e) => setPieCursor({ x: e.clientX, y: e.clientY })}
                onMouseLeave={() => setHoveredPieIndex(null)}
              >
                {typeDistribution.length > 0 ? (
                  <>
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart accessibilityLayer={false}>
                        <Pie
                          data={typeDistribution}
                          dataKey="value"
                          nameKey="name"
                          innerRadius={55}
                          outerRadius={80}
                          paddingAngle={3}
                          onMouseEnter={(_, idx) => setHoveredPieIndex(idx)}
                          onMouseLeave={() => setHoveredPieIndex(null)}
                          onClick={(_, idx) => handlePieSelect(idx)}
                        >
                          {typeDistribution.map((entry, idx) => {
                            const sliceColor = TYPE_COLORS[entry.name] || DEFAULT_COLORS[idx % DEFAULT_COLORS.length];
                            const activeIdx = hoveredPieIndex !== null ? hoveredPieIndex : selectedPieIndex;
                            const isHovered = activeIdx === idx;
                            const isDimmed = activeIdx !== null && !isHovered;
                            return (
                              <Cell
                                key={`cell-${idx}`}
                                fill={sliceColor}
                                opacity={isDimmed ? 0.48 : 1}
                                style={{
                                  cursor: 'pointer',
                                  outline: 'none',
                                  transition: 'opacity 0.18s ease, filter 0.18s ease',
                                  filter: isHovered ? `brightness(1.16) drop-shadow(0 0 8px ${sliceColor}80)` : 'none',
                                }}
                              />
                            );
                          })}
                        </Pie>
                      </PieChart>
                    </ResponsiveContainer>

                    {hoveredPieIndex !== null && typeDistribution[hoveredPieIndex] && createPortal((() => {
                      const slice = typeDistribution[hoveredPieIndex];
                      const sliceColor = TYPE_COLORS[slice.name] || DEFAULT_COLORS[hoveredPieIndex % DEFAULT_COLORS.length];
                      const placeAbove = pieCursor.y > 220;
                      const flipLeft = typeof window !== 'undefined' && pieCursor.x + 330 > window.innerWidth;
                      const transformParts = [
                        flipLeft ? 'translateX(-100%)' : '',
                        placeAbove ? 'translateY(-100%)' : '',
                      ]
                        .filter(Boolean)
                        .join(' ');
                      return (
                        <div
                          className="d-none d-md-block card-fittrack shadow-lg rounded-3"
                          style={{
                            position: 'fixed',
                            left: flipLeft ? Math.max(12, pieCursor.x - 14) : pieCursor.x + 14,
                            top: placeAbove ? pieCursor.y - 14 : pieCursor.y + 18,
                            transform: transformParts || 'none',
                            zIndex: 99999,
                            pointerEvents: 'none',
                            minWidth: 255,
                            maxWidth: 320,
                            padding: '13px 16px',
                            fontSize: '0.84rem',
                          }}
                        >
                          <div
                            className="d-flex align-items-center justify-content-between mb-2"
                            style={{ gap: '14px' }}
                          >
                            <span
                              className="d-inline-flex align-items-center fw-bold text-primary-custom"
                              style={{ gap: '8px' }}
                            >
                              <span
                                className="rounded-circle d-inline-block flex-shrink-0"
                                style={{ width: 9, height: 9, backgroundColor: sliceColor }}
                              />
                              <span>{slice.name}</span>
                            </span>
                            <span className="fw-semibold text-nowrap" style={{ color: sliceColor, fontSize: '0.82rem' }}>
                              {slice.value} {slice.value === 1 ? 'workout' : 'workouts'} ({slice.percentage || 0}%)
                            </span>
                          </div>
                          <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '8px' }}>
                            {slice.exercises && slice.exercises.length > 0 ? (
                              <ul
                                className="list-unstyled mb-0 d-flex flex-column"
                                style={{ fontSize: '0.82rem', gap: '5px' }}
                              >
                                {slice.exercises.slice(0, 6).map((exItem) => {
                                  const exName = typeof exItem === 'string' ? exItem : exItem.name;
                                  const exCount = typeof exItem === 'string' ? null : exItem.count;
                                  return (
                                    <li
                                      key={exName}
                                      className="d-flex align-items-center justify-content-between"
                                      style={{ gap: '16px' }}
                                    >
                                      <span className="text-primary-custom text-truncate">• {exName}</span>
                                      {exCount !== null && (
                                        <span className="text-muted fw-semibold flex-shrink-0">{exCount}×</span>
                                      )}
                                    </li>
                                  );
                                })}
                                {slice.exercises.length > 6 && (
                                  <li className="text-muted" style={{ fontSize: '0.78rem' }}>
                                    +{slice.exercises.length - 6} more
                                  </li>
                                )}
                              </ul>
                            ) : (
                              <div className="text-muted" style={{ fontSize: '0.8rem' }}>
                                No specific exercises logged
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })(), document.body)}
                  </>
                ) : (
                  <div className="empty-banner-card">
                    <div className="empty-banner-media">
                      <img
                        src="/empty-distribution.jpg"
                        alt="Meditation silhouette facing mountain sunrise"
                        className="empty-banner-img"
                      />
                      <div className="empty-banner-fade" />
                    </div>
                    <div className="empty-banner-body">
                      <h5 className="empty-banner-title">No workout categories yet!</h5>
                      <p className="empty-banner-text">
                        Log different workout types to view your balanced category distribution.
                      </p>
                      {!isDemo && (
                        <Link to="/workouts/new" className="btn btn-primary-green empty-banner-cta">
                          <PlusIcon size={17} />
                          <span>Log a Workout</span>
                        </Link>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Bottom Horizontal Legend with Colored Dots (tappable on mobile/touch) */}
              {typeDistribution.length > 0 && (
                <div className="d-flex flex-wrap justify-content-center align-items-center gap-2 gap-md-3 pt-2">
                  {typeDistribution.map((t, idx) => {
                    const color = TYPE_COLORS[t.name] || DEFAULT_COLORS[idx % DEFAULT_COLORS.length];
                    const isSelected = selectedPieIndex === idx;
                    return (
                      <button
                        key={t.name}
                        type="button"
                        onClick={() => handlePieSelect(idx)}
                        className="btn btn-sm d-inline-flex align-items-center smaller border-0 rounded-pill px-2 py-1"
                        style={{
                          gap: '0.45rem',
                          backgroundColor: isSelected ? `${color}1f` : 'transparent',
                          outline: isSelected ? `1px solid ${color}66` : 'none',
                          cursor: 'pointer',
                        }}
                      >
                        <span
                          className="rounded-circle d-inline-block flex-shrink-0"
                          style={{
                            width: 9,
                            height: 9,
                            backgroundColor: color,
                          }}
                        />
                        <span className={isSelected ? 'text-primary-custom fw-semibold' : 'text-muted'}>
                          {t.name}{' '}
                          <strong className="d-md-none text-primary-custom">{t.percentage || 0}%</strong>
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Mobile Info Box (displays active or last selected category exercises) */}
              {typeDistribution.length > 0 && (() => {
                const mobileIdx =
                  selectedPieIndex !== null
                    ? selectedPieIndex
                    : typeDistribution[lastSelectedPieIndex]
                    ? lastSelectedPieIndex
                    : 0;
                const slice = typeDistribution[mobileIdx];
                if (!slice) return null;
                const sliceColor = TYPE_COLORS[slice.name] || DEFAULT_COLORS[mobileIdx % DEFAULT_COLORS.length];
                return (
                  <div
                    className="d-md-none mt-3 rounded-3 p-3"
                    style={{
                      backgroundColor: 'var(--bg-section)',
                      border: `1px solid ${sliceColor}40`,
                    }}
                  >
                    <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
                      <span className="d-inline-flex align-items-center fw-bold text-primary-custom" style={{ gap: '8px', fontSize: '0.86rem' }}>
                        <span
                          className="rounded-circle d-inline-block flex-shrink-0"
                          style={{ width: 9, height: 9, backgroundColor: sliceColor }}
                        />
                        <span>{slice.name}</span>
                      </span>
                      <span className="fw-semibold text-nowrap" style={{ color: sliceColor, fontSize: '0.8rem' }}>
                        {slice.value} {slice.value === 1 ? 'workout' : 'workouts'} ({slice.percentage || 0}%)
                      </span>
                    </div>
                    <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '8px' }}>
                      {slice.exercises && slice.exercises.length > 0 ? (
                        <ul className="list-unstyled mb-0 d-flex flex-column" style={{ fontSize: '0.8rem', gap: '4px' }}>
                          {slice.exercises.slice(0, 6).map((exItem) => {
                            const exName = typeof exItem === 'string' ? exItem : exItem.name;
                            const exCount = typeof exItem === 'string' ? null : exItem.count;
                            return (
                              <li key={exName} className="d-flex align-items-center justify-content-between gap-2">
                                <span className="text-primary-custom text-truncate">• {exName}</span>
                                {exCount !== null && (
                                  <span className="text-muted fw-semibold flex-shrink-0">{exCount}×</span>
                                )}
                              </li>
                            );
                          })}
                          {slice.exercises.length > 6 && (
                            <li className="text-muted smaller">+{slice.exercises.length - 6} more</li>
                          )}
                        </ul>
                      ) : (
                        <div className="text-muted smaller">No specific exercises logged</div>
                      )}
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Analytics;
