import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { useAuth } from '../context/AuthContext';
import StatCard from '../components/StatCard';
import RecentWorkoutCard from '../components/RecentWorkoutCard';
import WorkoutModal from '../components/WorkoutModal';
import { computeMuscleFocusStats } from '../utils/workoutStats';
import {
  DumbbellIcon,
  ClockIcon,
  FlameIcon,
  PlusIcon,
  ChevronRightIcon,
  InfoIcon,
  LayersIcon,
  ClipboardIcon,
  CalendarIcon,
  BarChartIcon,
  TargetIcon,
  TrendingUpIcon,
  ActivityIcon,
  TrophyIcon,
  ZapIcon,
  CrosshairIcon,
} from '../components/Icons';

const API_URL = import.meta.env.VITE_API_URL || '/api';

const Dashboard = () => {
  const { user, token, isDemo: authDemo } = useAuth();
  const isDemo = authDemo || user?.email?.toLowerCase() === 'alex.fit@example.com' || Boolean(user?.isDemo);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Frequently Trained filters & mobile chip tab
  const [focusCategory, setFocusCategory] = useState('all');
  const [focusTimeframe, setFocusTimeframe] = useState('all');
  const [mobileTab, setMobileTab] = useState('activity'); // 'activity' | 'focus' | 'recent' | 'snapshot'

  // Modal state
  const [activeModalWorkout, setActiveModalWorkout] = useState(null);

  const muscleFocusStats = useMemo(
    () => computeMuscleFocusStats(stats?.focusWorkouts || [], focusCategory, focusTimeframe),
    [stats?.focusWorkouts, focusCategory, focusTimeframe]
  );

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch(`${API_URL}/dashboard`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!res.ok) {
        throw new Error('Failed to load dashboard metrics');
      }

      const json = await res.json();
      setStats(json.data);
    } catch (err) {
      console.error('Error fetching dashboard:', err);
      setError(err.message || 'Error loading dashboard data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [token]);

  // Custom Chart Tooltip
  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="card-fittrack p-2.5 shadow-md small rounded-3" style={{ minWidth: 150 }}>
          <div className="fw-bold text-primary-custom mb-1">{data.day} ({data.date})</div>
          <div className="text-emerald fw-semibold">
            Duration: {data.duration} mins
          </div>
          <div className="text-muted smaller">
            Workouts: {data.workouts}
          </div>
        </div>
      );
    }
    return null;
  };

  if (loading) {
    return (
      <div className="container py-5 text-center">
        <div className="spinner-border text-success" role="status">
          <span className="visually-hidden">Loading Dashboard...</span>
        </div>
        <p className="text-muted mt-2">Loading your fitness dashboard...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container py-5">
        <div className="alert alert-danger rounded-3" role="alert">
          <h5 className="alert-heading fw-bold">Unable to load dashboard</h5>
          <p className="mb-0">{error}</p>
        </div>
      </div>
    );
  }

  const durationHours = stats ? (stats.totalDuration / 60).toFixed(1) : 0;
  const avgDuration = stats?.totalWorkouts
    ? Math.round(stats.totalDuration / stats.totalWorkouts)
    : 0;
  const recentWorkoutsList = stats?.recentWorkouts?.slice(0, 3) || [];

  return (
    <>
      <div className="container py-3.5 animate-fade-in">
        {/* Welcome Header */}
      <div className="mb-3">
        <h1 className="fw-bold text-primary-custom mb-1 h3">
          Welcome back, {user?.name?.split(' ')[0] || 'Athlete'}! 👋
        </h1>
        <p className="text-muted mb-0 small d-none d-md-block">
          Track workouts, analyze progress, and stay consistent with your fitness goals.
        </p>
      </div>

      {/* Motivational Hero Banner */}
      <div className="hero-card-v2 p-4 mb-4">
        <div className="hero-content">
          <h2 className="hero-title fw-bold text-primary-custom mb-2">
            Stay Consistent. <span className="text-emerald">Get Stronger.</span>
          </h2>
          <p className="hero-subtitle mb-3">
            Log your workouts, track your progress, and build a healthier, stronger you.
          </p>
          <div className="hero-actions-row d-flex align-items-center" style={{ gap: '0.75rem' }}>
            <Link to="/workouts/new" className="btn-hero-primary d-inline-flex align-items-center justify-content-center" style={{ gap: '0.45rem' }}>
              <PlusIcon size={17} />
              <span>Log Workout</span>
            </Link>
            <Link to="/workouts" className="btn-hero-outline d-inline-flex align-items-center justify-content-center" style={{ gap: '0.45rem' }}>
              <CalendarIcon size={16} />
              <span>View History</span>
            </Link>
          </div>
        </div>
        <div className="hero-graphic-wrap">
          <img
            src="/hero-exercise.jpg"
            alt="Athlete performing barbell exercise"
            className="hero-exercise-photo"
          />
        </div>
      </div>

      {/* Demo Banner */}
      {isDemo && (
        <div className="demo-banner mb-4 d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
          <div className="d-flex align-items-center gap-3">
            <div className="demo-banner-icon">
              <InfoIcon size={20} />
            </div>
            <div>
              <div className="fw-semibold text-primary-custom mb-0.5">
                Exploring in Demo Mode (Alex Morgan)
              </div>
              <div className="small text-muted">
                All workout history and analytics are shared and read-only. Create your own personal account to track personal workouts!
              </div>
            </div>
          </div>
          <Link to="/register" className="btn btn-outline-green btn-sm px-3 text-nowrap">
            Create Free Account
          </Link>
        </div>
      )}

      {/* 4 Stat Cards - 2x2 Compact Grid on Mobile */}
      <div className="row g-2 g-md-3 mb-3 mb-md-4">
        <div className="col-6 col-lg-3">
          <StatCard
            title="Workouts"
            value={stats?.totalWorkouts || 0}
            subtitle="All-time sessions"
            colorTheme="mint"
            icon={<DumbbellIcon size={22} />}
          />
        </div>

        <div className="col-6 col-lg-3">
          <StatCard
            title="Exercises"
            value={stats?.totalExercises || 0}
            subtitle="Across all workouts"
            colorTheme="blue"
            icon={<LayersIcon size={22} />}
          />
        </div>

        <div className="col-6 col-lg-3">
          <StatCard
            title="Active Time"
            value={durationHours}
            unit="h"
            subtitle={`${stats?.totalDuration || 0} total active minutes`}
            colorTheme="amber"
            icon={<ClockIcon size={22} />}
          />
        </div>

        <div className="col-6 col-lg-3">
          <StatCard
            title="Training Volume"
            value={(stats?.totalVolume || 0).toLocaleString()}
            unit="kg"
            subtitle="Total weight moved"
            colorTheme="purple"
            icon={<FlameIcon size={22} />}
          />
        </div>
      </div>

      {/* Mobile Chip Tab Bar (< md only) */}
      <div className="d-flex d-md-none mobile-chip-tabs mb-3" role="tablist" aria-label="Dashboard sections">
        {[
          { key: 'activity', label: 'Activity', icon: <BarChartIcon size={14} /> },
          { key: 'focus', label: 'Focus', icon: <DumbbellIcon size={14} /> },
          { key: 'recent', label: 'Recent', icon: <ClipboardIcon size={14} /> },
          { key: 'snapshot', label: 'Snapshot', icon: <TargetIcon size={14} /> },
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

      {/* Row 1: Weekly Activity (Left) + Frequently Trained Vertical (Right) */}
      <div className={`row g-3 g-md-4 mb-0 mb-md-4 pb-0 pb-md-1 ${mobileTab === 'activity' || mobileTab === 'focus' ? '' : 'd-none d-md-flex'}`}>
        {/* Weekly Activity Bar Chart */}
        <div className={`col-12 col-lg-7 ${mobileTab === 'activity' ? 'mb-3 mb-md-0' : 'd-none d-md-block'}`}>
          <div className="card card-fittrack p-3 p-md-4 h-100 d-flex flex-column justify-content-between">
            <div>
              <div className="d-flex justify-content-between align-items-center mb-3">
                <div className="d-flex align-items-center gap-2">
                  <div className="p-1.5 rounded-2 bg-emerald-subtle text-emerald d-flex align-items-center justify-content-center">
                    <BarChartIcon size={18} />
                  </div>
                  <div>
                    <h5 className="fw-semibold text-primary-custom mb-0" style={{ fontSize: '1rem', fontWeight: 600 }}>
                      Weekly Activity
                    </h5>
                    <p className="text-muted smaller mb-0">
                      Daily workout duration (minutes) for the last 7 days
                    </p>
                  </div>
                </div>
              </div>

              {(stats?.totalWorkouts || 0) > 0 ? (
                <div style={{ width: '100%', height: 260 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={stats?.activityChart || []}
                      margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                      accessibilityLayer={false}
                    >
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(148, 163, 184, 0.15)" />
                      <XAxis
                        dataKey="day"
                        stroke="#94a3b8"
                        fontSize={12}
                        tickLine={false}
                        axisLine={{ stroke: 'rgba(148, 163, 184, 0.2)' }}
                      />
                      <YAxis
                        stroke="#94a3b8"
                        fontSize={12}
                        tickLine={false}
                        axisLine={{ stroke: 'rgba(148, 163, 184, 0.2)' }}
                      />
                      <Tooltip
                        content={<CustomTooltip />}
                        isAnimationActive={false}
                        animationDuration={0}
                        cursor={{ fill: 'rgba(16, 185, 129, 0.05)' }}
                        wrapperStyle={{ outline: 'none', pointerEvents: 'none' }}
                      />

                      <Bar
                        dataKey="duration"
                        fill="#10b981"
                        radius={[6, 6, 0, 0]}
                        maxBarSize={42}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="empty-banner-card">
                  <div className="empty-banner-media">
                    <img
                      src="/dashboard-empty.jpg"
                      alt="Barbell and UpToFit shaker bottle"
                      className="empty-banner-img"
                    />
                    <div className="empty-banner-fade" />
                  </div>
                  <div className="empty-banner-body">
                    <h5 className="empty-banner-title">
                      No <span className="text-emerald">activity</span> yet!
                    </h5>
                    <p className="empty-banner-text">
                      Your fitness journey is just getting started. Log your first workout to see your activity here.
                    </p>
                    {!isDemo && (
                      <Link to="/workouts/new" className="btn btn-primary-green empty-banner-cta">
                        <PlusIcon size={17} />
                        <span>Log Your First Workout</span>
                      </Link>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Frequently Trained Card (Vertical Design on Right) */}
        <div className={`col-12 col-lg-5 ${mobileTab === 'focus' ? 'mb-3 mb-md-0' : 'd-none d-md-block'}`}>
          <div className="card card-fittrack p-3 p-md-4 h-100 d-flex flex-column justify-content-between">
            <div>
              <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
                <div className="d-flex align-items-center gap-1.5 min-w-0">
                  <div
                    className="p-1 rounded-2 bg-emerald-subtle text-emerald d-flex align-items-center justify-content-center flex-shrink-0"
                    style={{ width: 28, height: 28 }}
                  >
                    {focusCategory === 'Yoga' ? (
                      <ActivityIcon size={15} />
                    ) : focusCategory === 'Cardio' ? (
                      <FlameIcon size={15} />
                    ) : focusCategory === 'Sports' ? (
                      <TrophyIcon size={15} />
                    ) : focusCategory === 'Bodyweight' ? (
                      <ZapIcon size={15} />
                    ) : (
                      <DumbbellIcon size={15} />
                    )}
                  </div>
                  <h5 className="fw-bold text-primary-custom mb-0 text-nowrap" style={{ fontSize: '0.94rem' }}>
                    Frequently Trained
                  </h5>
                </div>

                <div className="d-flex align-items-center gap-1.5 flex-shrink-0">
                  <select
                    value={focusCategory}
                    onChange={(e) => setFocusCategory(e.target.value)}
                    className="overview-timeframe-select"
                    aria-label="Frequently trained category filter"
                  >
                    <option value="all">All Categories</option>
                    <option value="Strength">Strength</option>
                    <option value="Bodyweight">Bodyweight</option>
                    <option value="Yoga">Yoga</option>
                    <option value="Cardio">Cardio</option>
                    <option value="Sports">Sports</option>
                  </select>
                  <select
                    value={focusTimeframe}
                    onChange={(e) => setFocusTimeframe(e.target.value)}
                    className="overview-timeframe-select"
                    aria-label="Frequently trained timeframe filter"
                  >
                    <option value="all">All Time</option>
                    <option value="30days">30 Days</option>
                    <option value="90days">90 Days</option>
                  </select>
                </div>
              </div>

              {/* Uniform Fixed-Spacing Vertical Focus Bars */}
              <div className="d-flex flex-column gap-3 pt-1">
                {muscleFocusStats.focusList.map((m) => (
                  <div key={m.name} className="d-flex align-items-center justify-content-between gap-2.5">
                    <span
                      className="fw-semibold text-primary-custom smaller text-truncate"
                      style={{ minWidth: 88, maxWidth: 130, fontSize: '0.82rem' }}
                      title={m.name}
                    >
                      {m.name}
                    </span>
                    <div
                      className="flex-grow-1 mx-2"
                      style={{
                        height: 7,
                        backgroundColor: 'var(--border-color)',
                        borderRadius: 9999,
                        overflow: 'hidden',
                      }}
                    >
                      <div
                        style={{
                          width: `${m.barPercent}%`,
                          height: '100%',
                          backgroundColor: '#10b981',
                          borderRadius: 9999,
                          transition: 'width 0.4s ease',
                        }}
                      />
                    </div>
                    <span className="text-muted smaller fw-medium text-end flex-shrink-0" style={{ minWidth: 68, fontSize: '0.82rem' }}>
                      <strong className="text-primary-custom">{m.sessions}</strong> {m.sessions === 1 ? 'session' : 'sessions'}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div
              className="smaller text-muted pt-3 mt-3 border-top d-flex align-items-center"
              style={{ fontSize: '0.8rem', borderColor: 'var(--border-color)' }}
            >
              <span className="d-inline-flex align-items-center text-nowrap" style={{ gap: '0.5rem' }}>
                <CrosshairIcon size={14} className="text-muted flex-shrink-0" />
                <span>
                  <span className="text-muted">Primary Focus:&nbsp;</span>
                  <strong className="text-primary-custom fw-bold">{muscleFocusStats.primaryFocus}</strong>
                </span>
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Row 2: Recent Workouts (Left) + Fitness Snapshot Vertical (Right) */}
      <div className={`row g-3 g-md-4 mb-3 mb-md-4 ${mobileTab === 'recent' || mobileTab === 'snapshot' ? '' : 'd-none d-md-flex'}`}>
        {/* Recent Workouts Section */}
        <div className={`col-12 col-lg-8 ${mobileTab === 'recent' ? '' : 'd-none d-md-block'}`}>
          <div className="d-flex justify-content-between align-items-center mb-3">
            <div className="d-flex align-items-center gap-2">
              <div className="p-1.5 rounded-2 bg-emerald-subtle text-emerald d-flex align-items-center justify-content-center">
                <ClipboardIcon size={18} />
              </div>
              <div>
                <h5 className="fw-semibold text-primary-custom mb-0" style={{ fontSize: '1rem', fontWeight: 600 }}>
                  Recent Workouts
                </h5>
                <p className="text-muted smaller mb-0">
                  Your latest logged fitness sessions
                </p>
              </div>
            </div>
            <Link
              to="/workouts"
              className="text-decoration-none fw-semibold text-emerald d-inline-flex align-items-center gap-1 smaller"
            >
              <span>View All</span>
              <ChevronRightIcon size={15} />
            </Link>
          </div>

          {recentWorkoutsList.length > 0 ? (
            <div className="row g-3">
              {recentWorkoutsList.map((workout) => (
                <div key={workout._id} className="col-12 col-md-6">
                  <RecentWorkoutCard
                    workout={workout}
                    onClick={(w) => setActiveModalWorkout(w)}
                  />
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-banner-card">
              <div className="empty-banner-media">
                <img
                  src="/dashboard-empty.jpg"
                  alt="Barbell and UpToFit shaker bottle"
                  className="empty-banner-img"
                />
                <div className="empty-banner-fade" />
              </div>
              <div className="empty-banner-body">
                <h5 className="empty-banner-title">
                  No <span className="text-emerald">workouts</span> yet!
                </h5>
                <p className="empty-banner-text">
                  Start your fitness journey by recording your first workout session!
                </p>
                {!isDemo && (
                  <Link to="/workouts/new" className="btn btn-primary-green empty-banner-cta">
                    <PlusIcon size={17} />
                    <span>Log Your First Workout</span>
                  </Link>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Fitness Snapshot Vertical Card (Right) */}
        <div className={`col-12 col-lg-4 ${mobileTab === 'snapshot' ? '' : 'd-none d-md-block'}`}>
          <div className="card card-fittrack fitness-snapshot-card p-3 p-md-4 h-100 d-flex flex-column justify-content-between">
            {/* Decorative Sparkline Wave */}
            <svg className="snapshot-sparkline-bg" viewBox="0 0 140 80" fill="none">
              <path
                d="M0 60 Q 35 20, 70 45 T 140 10"
                stroke="#10b981"
                strokeWidth="2.5"
                strokeOpacity="0.45"
                fill="none"
              />
              <path
                d="M0 60 Q 35 20, 70 45 T 140 10 L 140 80 L 0 80 Z"
                fill="#10b981"
                fillOpacity="0.06"
              />
            </svg>

            <div className="position-relative" style={{ zIndex: 2 }}>
              <div className="d-flex align-items-center justify-content-between gap-2 mb-3">
                <div className="d-flex align-items-center gap-2 min-w-0">
                  <div className="p-1.5 rounded-2 bg-emerald-subtle text-emerald d-flex align-items-center justify-content-center flex-shrink-0">
                    <TargetIcon size={18} />
                  </div>
                  <h5 className="fw-semibold text-primary-custom mb-0 text-nowrap" style={{ fontSize: '1rem', fontWeight: 600 }}>
                    Fitness Snapshot
                  </h5>
                </div>

                {stats?.streak && (
                  <span
                    className={`streak-header-pill ${
                      stats.streak.isActive ? 'streak-header-pill-active' : 'streak-header-pill-idle'
                    }`}
                    title={`Current Streak: ${stats.streak.currentStreak} days · Best: ${stats.streak.bestStreak} days`}
                  >
                    <FlameIcon size={13} />
                    <span>{stats.streak.currentStreak}d · Best {stats.streak.bestStreak}d</span>
                  </span>
                )}
              </div>

              {/* Metric 1: Total Volume */}
              <div className="snapshot-metric-item">
                <div className="snapshot-icon-circle">
                  <LayersIcon size={20} />
                </div>
                <div>
                  <div className="fw-semibold text-primary-custom mb-0" style={{ fontSize: '1.2rem', lineHeight: 1.15, fontWeight: 600 }}>
                    {(stats?.totalVolume || 0).toLocaleString()} <span className="smaller fw-normal text-muted">kg</span>
                  </div>
                  <div className="smaller text-muted">Total Volume Moved</div>
                </div>
              </div>

              {/* Metric 2: Average Session */}
              <div className="snapshot-metric-item">
                <div className="snapshot-icon-circle">
                  <ClockIcon size={20} />
                </div>
                <div>
                  <div className="fw-semibold text-primary-custom mb-0" style={{ fontSize: '1.2rem', lineHeight: 1.15, fontWeight: 600 }}>
                    {avgDuration} <span className="smaller fw-normal text-muted">min / workout</span>
                  </div>
                  <div className="smaller text-muted">Average Session</div>
                </div>
              </div>

              {/* Metric 3: Volume Trend */}
              <div className="snapshot-metric-item">
                <div className="snapshot-icon-circle">
                  <TrendingUpIcon size={20} />
                </div>
                <div>
                  <div
                    className={`fw-bold mb-0 ${
                      (stats?.volumeTrendDirection || 'neutral') === 'down'
                        ? 'text-danger'
                        : (stats?.volumeTrendDirection || 'neutral') === 'up'
                        ? 'text-emerald'
                        : 'text-muted'
                    }`}
                    style={{ fontSize: '1.2rem', lineHeight: 1.15 }}
                  >
                    {stats?.volumeTrend || '0%'}
                  </div>
                  <div className="smaller text-muted">Volume vs. last 4 weeks</div>
                </div>
              </div>
            </div>

            <div className="pt-2 position-relative" style={{ zIndex: 2 }}>
              <Link
                to="/analytics"
                className="btn btn-subtle-green w-100 justify-content-center d-flex align-items-center"
                style={{ gap: '0.5rem' }}
              >
                <span>View Full Analytics</span>
                <ChevronRightIcon size={16} />
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Workout Detail Modal */}
      {activeModalWorkout && (
        <WorkoutModal
          workout={activeModalWorkout}
          onClose={() => setActiveModalWorkout(null)}
          onDelete={() => fetchDashboardData()}
        />
      )}
      </div>

      {/* Full-Bleed Desktop Barbell Footer Banner */}
      {(stats?.totalWorkouts || 0) > 0 && (
        <div className="d-none d-md-block dashboard-bottom-banner">
          <img
            src="/dashboard-empty.jpg"
            alt="Barbell plates and UpToFit bottle in gym"
          />
        </div>
      )}
    </>
  );
};

export default Dashboard;
