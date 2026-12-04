import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import StatCard from '../components/StatCard';
import WorkoutModal from '../components/WorkoutModal';
import RecentWorkoutCard from '../components/RecentWorkoutCard';
import {
  SearchIcon,
  PlusIcon,
  DumbbellIcon,
  ClockIcon,
  CalendarIcon,
  LayersIcon,
  FlameIcon,
  TrashIcon,
} from '../components/Icons';

const API_URL = import.meta.env.VITE_API_URL || '/api';

const WORKOUT_TYPES = [
  { value: 'All', label: 'All Types' },
  { value: 'Strength', label: 'Strength & Weights' },
  { value: 'Bodyweight', label: 'Bodyweight & Calisthenics' },
  { value: 'Cardio', label: 'Cardio & Conditioning' },
  { value: 'Yoga', label: 'Yoga & Flexibility' },
  { value: 'Sports', label: 'Sports & Athletics' },
];

const formatDate = (dateString) => {
  if (!dateString) return '';
  const d = new Date(dateString);
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

const Workouts = () => {
  const { token, user, isDemo: authDemo } = useAuth();
  const isDemo = authDemo || user?.email?.toLowerCase() === 'alex.fit@example.com' || Boolean(user?.isDemo);
  const [workouts, setWorkouts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  // Filters & sorting
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedType, setSelectedType] = useState('All');
  const [sortBy, setSortBy] = useState('date-desc');
  const [timeRange, setTimeRange] = useState('all');

  // Modal state
  const [activeModalWorkout, setActiveModalWorkout] = useState(null);

  const fetchWorkouts = async () => {
    try {
      setLoading(true);
      setError(null);

      let sortField = 'date';
      let sortOrder = 'desc';

      if (sortBy === 'date-asc') {
        sortField = 'date';
        sortOrder = 'asc';
      } else if (sortBy === 'duration-desc') {
        sortField = 'duration';
        sortOrder = 'desc';
      } else if (sortBy === 'duration-asc') {
        sortField = 'duration';
        sortOrder = 'asc';
      } else if (sortBy === 'name-asc') {
        sortField = 'name';
        sortOrder = 'asc';
      }

      const params = new URLSearchParams();
      if (searchTerm.trim()) params.append('q', searchTerm.trim());
      if (selectedType !== 'All') params.append('type', selectedType);
      params.append('sortBy', sortField);
      params.append('order', sortOrder);

      if (timeRange === 'week') {
        const d = new Date();
        d.setDate(d.getDate() - 7);
        params.append('startDate', d.toISOString());
      } else if (timeRange === 'month') {
        const d = new Date();
        d.setMonth(d.getMonth() - 1);
        params.append('startDate', d.toISOString());
      } else if (timeRange === 'year') {
        const d = new Date();
        d.setFullYear(d.getFullYear() - 1);
        params.append('startDate', d.toISOString());
      }

      const res = await fetch(`${API_URL}/workouts?${params.toString()}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!res.ok) {
        throw new Error('Failed to retrieve workouts');
      }

      const json = await res.json();
      setWorkouts(json.data || []);
    } catch (err) {
      console.error('Workouts fetch error:', err);
      setError(err.message || 'Error fetching workouts');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWorkouts();
  }, [token, selectedType, sortBy, timeRange]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchWorkouts();
  };

  // Calculations for stats
  const totalWorkouts = workouts.length;
  const totalDuration = workouts.reduce((acc, w) => acc + (w.duration || 0), 0);
  const totalHours = (totalDuration / 60).toFixed(1);
  const totalExercises = workouts.reduce((acc, w) => acc + (w.exercises?.length || 0), 0);
  const totalVolume =
    Math.round(
      workouts.reduce((acc, w) => {
        const wVol = (w.exercises || []).reduce((eAcc, ex) => {
          return eAcc + (ex.sets || 0) * (ex.reps || 0) * (ex.weight || 0);
        }, 0);
        return acc + wVol;
      }, 0) * 100
    ) / 100;

  const getWorkoutVolume = (workout) => {
    return (
      Math.round(
        (workout.exercises || []).reduce((acc, ex) => {
          return acc + (ex.sets || 0) * (ex.reps || 0) * (ex.weight || 0);
        }, 0) * 100
      ) / 100
    );
  };

  const handleDeleteWorkout = async (workoutId) => {
    if (!workoutId || deletingId) return;
    try {
      setDeletingId(workoutId);
      const res = await fetch(`${API_URL}/workouts/${workoutId}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.message || 'Failed to delete workout');
      }
      setWorkouts((prev) => prev.filter((w) => w._id !== workoutId));
      setConfirmDeleteId(null);
    } catch (err) {
      console.error('Delete workout error:', err);
      setError(err.message || 'Error deleting workout');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="container py-3 py-md-4 animate-fade-in">
      {/* Title Header */}
      <div className="mb-3 mb-md-4">
        <h1 className="fw-bold text-primary-custom mb-1 h3">Workout History</h1>
        <p className="text-muted mb-0 small d-none d-md-block">
          Browse, search, and review all your logged workout sessions
        </p>
      </div>

      {/* Top 4 Stat Cards */}
      <div className="row g-2 g-md-4 mb-3 mb-md-4">
        <div className="col-6 col-lg-3">
          <StatCard
            title="Total Workouts"
            value={totalWorkouts}
            subtitle="All-time sessions"
            colorTheme="mint"
            icon={<DumbbellIcon size={22} />}
          />
        </div>

        <div className="col-6 col-lg-3">
          <StatCard
            title="Workout Time"
            value={totalHours}
            unit="h"
            subtitle={`${totalDuration} total active minutes`}
            colorTheme="amber"
            icon={<ClockIcon size={22} />}
          />
        </div>

        <div className="col-6 col-lg-3">
          <StatCard
            title="Total Exercises"
            value={totalExercises}
            subtitle="Completed across all sets"
            colorTheme="blue"
            icon={<LayersIcon size={22} />}
          />
        </div>

        <div className="col-6 col-lg-3">
          <StatCard
            title="Total Volume"
            value={totalVolume.toLocaleString()}
            unit="kg"
            subtitle="Total weight moved"
            colorTheme="purple"
            icon={<FlameIcon size={22} />}
          />
        </div>
      </div>

      {/* Filter & Search Bar Card */}
      <div className="card card-fittrack p-2 p-md-3 mb-3 mb-md-4">
        <div className="row g-2 align-items-center">
          {/* Search Input */}
          <div className="col-8 col-sm-9 col-lg">
            <form onSubmit={handleSearchSubmit}>
              <div className="input-group input-group-sm">
                <span className="input-group-text bg-light border-end-0 text-muted">
                  <SearchIcon size={15} />
                </span>
                <input
                  type="text"
                  className="form-control border-start-0 ps-0"
                  placeholder="Search workouts or exercises..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </form>
          </div>

          {/* Action: + Log Workout (sits on row 1 next to Search on mobile, last on lg+) */}
          <div className="col-4 col-sm-3 col-lg-auto order-lg-last">
            <Link
              to="/workouts/new"
              className="btn btn-primary-green btn-sm w-100 px-2 px-md-3 text-nowrap d-flex align-items-center justify-content-center"
              style={{ gap: '0.35rem' }}
            >
              <PlusIcon size={15} />
              <span className="d-none d-sm-inline">Log Workout</span>
              <span className="d-sm-none">Log</span>
            </Link>
          </div>

          {/* Type Dropdown */}
          <div className="col-4 col-lg-auto">
            <select
              className="form-select form-select-sm workouts-filter-select"
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              aria-label="Filter by type"
            >
              {WORKOUT_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>

          {/* Time Range Dropdown */}
          <div className="col-4 col-lg-auto">
            <select
              className="form-select form-select-sm workouts-filter-select"
              value={timeRange}
              onChange={(e) => setTimeRange(e.target.value)}
              aria-label="Filter by time"
            >
              <option value="all">All Time</option>
              <option value="week">Past 7 Days</option>
              <option value="month">Past 30 Days</option>
              <option value="year">Past Year</option>
            </select>
          </div>

          {/* Sort By Dropdown */}
          <div className="col-4 col-lg-auto">
            <select
              className="form-select form-select-sm workouts-filter-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort workouts"
            >
              <option value="date-desc">Newest First</option>
              <option value="date-asc">Oldest First</option>
              <option value="duration-desc">Duration (High-Low)</option>
              <option value="duration-asc">Duration (Low-High)</option>
              <option value="name-asc">Name (A-Z)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Workout Sessions Table (Full Width - Clean & Spacious) */}
      <div className="card card-fittrack p-3 p-md-4">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <div className="d-flex align-items-center gap-2">
            <div className="p-1.5 rounded-2 bg-emerald-subtle text-emerald d-flex align-items-center justify-content-center">
              <CalendarIcon size={18} />
            </div>
            <h5 className="fw-bold text-primary-custom mb-0" style={{ fontSize: '1rem' }}>
              Workout Sessions ({workouts.length})
            </h5>
          </div>
        </div>

        {loading ? (
          <div className="py-5 text-center">
            <div className="spinner-border text-success" role="status">
              <span className="visually-hidden">Loading workouts...</span>
            </div>
            <p className="text-muted mt-2 small">Loading workout sessions...</p>
          </div>
        ) : error ? (
          <div className="alert alert-danger rounded-3" role="alert">
            {error}
          </div>
        ) : workouts.length === 0 ? (
          !searchTerm.trim() && selectedType === 'All' && timeRange === 'all' ? (
            <div className="empty-banner-card">
              <div className="empty-banner-media">
                <img
                  src="/workouts-empty.jpg"
                  alt="Heavy battle ropes on gym floor"
                  className="empty-banner-img"
                />
                <div className="empty-banner-fade" />
              </div>
              <div className="empty-banner-body">
                <h5 className="empty-banner-title">
                  No <span className="text-emerald">workouts</span> yet!
                </h5>
                <p className="empty-banner-text">
                  Log your first workout — it could be strength, bodyweight, yoga, cardio, or sports.
                </p>
                {!isDemo && (
                  <Link to="/workouts/new" className="btn btn-primary-green empty-banner-cta">
                    <PlusIcon size={17} />
                    <span>Log Your First Workout</span>
                  </Link>
                )}
              </div>
            </div>
          ) : (
            <div className="p-4 text-center">
              <div
                className="d-inline-flex p-3 rounded-circle bg-light text-muted mx-auto mb-3"
                style={{ width: 56, height: 56, alignItems: 'center', justifyItems: 'center' }}
              >
                <DumbbellIcon size={28} />
              </div>
              <h6 className="fw-bold text-primary-custom mb-1">No workouts found</h6>
              <p className="text-muted smaller mb-3">
                No sessions match your search or filter criteria.
              </p>
              <button
                onClick={() => {
                  setSearchTerm('');
                  setSelectedType('All');
                  setTimeRange('all');
                }}
                className="btn btn-outline-green btn-sm px-3"
              >
                Reset Filters
              </button>
            </div>
          )
        ) : (
          <>
            {/* Desktop View: Full-Width Clean Table */}
            <div className="d-none d-md-block">
              <div className="workout-table-wrap table-responsive">
                <table className="table workout-sessions-table">
                  <thead>
                    <tr>
                      <th style={{ width: 45 }}>#</th>
                      <th>Workout Name</th>
                      <th>Type</th>
                      <th>Date</th>
                      <th>Duration</th>
                      <th>Exercises</th>
                      <th>Volume</th>
                      <th className="text-end">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {workouts.map((workout, index) => {
                      const volume = getWorkoutVolume(workout);
                      const exerciseCount = workout.exercises ? workout.exercises.length : 0;
                      return (
                        <tr key={workout._id}>
                          <td className="text-muted fw-semibold">{index + 1}.</td>
                          <td className="fw-bold text-dark">{workout.name}</td>
                          <td>
                            <span className={`pill-stat-badge type-pill-${workout.type || 'Strength'}`}>
                              {workout.type || 'Strength'}
                            </span>
                          </td>
                          <td className="text-muted smaller">
                            <span className="d-inline-flex align-items-center gap-1">
                              <CalendarIcon size={13} />
                              <span>{formatDate(workout.date)}</span>
                            </span>
                          </td>
                          <td className="text-muted smaller">
                            <span className="d-inline-flex align-items-center gap-1">
                              <ClockIcon size={13} />
                              <span>{workout.duration} min</span>
                            </span>
                          </td>
                          <td className="text-muted smaller">
                            <span className="d-inline-flex align-items-center gap-1">
                              <LayersIcon size={13} />
                              <span>{exerciseCount}</span>
                            </span>
                          </td>
                          <td className="fw-semibold text-secondary-custom smaller">
                            {volume > 0 ? `${volume.toLocaleString()} kg` : '—'}
                          </td>
                          <td className="text-end">
                            <div className="d-inline-flex align-items-center justify-content-end gap-1.5">
                              {confirmDeleteId === workout._id ? (
                                <>
                                  <button
                                    type="button"
                                    className="btn btn-danger btn-sm py-1 px-2"
                                    style={{ fontSize: '0.74rem' }}
                                    disabled={deletingId === workout._id}
                                    onClick={() => handleDeleteWorkout(workout._id)}
                                  >
                                    {deletingId === workout._id ? '...' : 'Confirm'}
                                  </button>
                                  <button
                                    type="button"
                                    className="btn btn-light border btn-sm py-1 px-2"
                                    style={{ fontSize: '0.74rem' }}
                                    disabled={deletingId === workout._id}
                                    onClick={() => setConfirmDeleteId(null)}
                                  >
                                    Cancel
                                  </button>
                                </>
                              ) : (
                                <>
                                  <button
                                    className="btn-table-view"
                                    onClick={() => setActiveModalWorkout(workout)}
                                  >
                                    View
                                  </button>
                                  {!isDemo && (
                                    <button
                                      type="button"
                                      className="btn btn-outline-danger btn-sm border-0 p-1.5"
                                      title="Delete Workout"
                                      aria-label={`Delete ${workout.name}`}
                                      onClick={() => setConfirmDeleteId(workout._id)}
                                    >
                                      <TrashIcon size={15} />
                                    </button>
                                  )}
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Mobile View: Touch-Friendly Compact Cards */}
            <div className="d-md-none d-flex flex-column" style={{ gap: '0.75rem' }}>
              {workouts.map((workout) => (
                <RecentWorkoutCard
                  key={workout._id}
                  workout={workout}
                  onClick={(w) => setActiveModalWorkout(w)}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {/* Detail Modal */}
      {activeModalWorkout && (
        <WorkoutModal
          workout={activeModalWorkout}
          onClose={() => setActiveModalWorkout(null)}
          onDelete={(deletedId) =>
            setWorkouts((prev) => prev.filter((w) => w._id !== deletedId))
          }
        />
      )}
    </div>
  );
};

export default Workouts;
