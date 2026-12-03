import React, { useEffect, useState } from 'react';
import ReactDOM from 'react-dom';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getExerciseUnit, UNIT_META } from '../data/exercises';
import {
  CloseIcon,
  CalendarIcon,
  ClockIcon,
  DumbbellIcon,
  EditIcon,
  TrashIcon,
} from './Icons';

const API_URL = import.meta.env.VITE_API_URL || '/api';

const getExerciseDisplay = (ex, workoutType = 'Strength') => {
  const wType = workoutType || 'Strength';
  const hasWeight = (Number(ex?.weight) || 0) > 0;
  const unitKey = getExerciseUnit(ex, wType);
  const unit = UNIT_META[unitKey]?.display || unitKey;
  const isTimed = ['sec', 'min'].includes(unitKey);
  const isNonWeightedMode =
    isTimed ||
    ['m', 'km', 'laps', 'm / laps', 'cycles'].includes(unitKey) ||
    ['Yoga', 'Cardio'].includes(wType);
  const setsLabel = Number(ex?.sets) === 1 ? 'set' : 'sets';

  let weightLabel = 'Bodyweight';
  let hideWeightOnMobile = false;
  if (hasWeight) {
    weightLabel = `${ex.weight} kg`;
  } else if (isNonWeightedMode) {
    weightLabel = '—';
    hideWeightOnMobile = true;
  }

  return {
    isTimed,
    unit,
    setsUnit: setsLabel,
    weightLabel,
    hideWeightOnMobile,
  };
};

const WorkoutModal = ({ workout, onClose, onDelete }) => {
  const { user, token, isDemo: authDemo } = useAuth();
  const isDemo = authDemo || user?.email?.toLowerCase() === 'alex.fit@example.com' || Boolean(user?.isDemo);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const handleConfirmDelete = async () => {
    if (!workout?._id || deleting) return;
    try {
      setDeleting(true);
      setDeleteError('');
      const res = await fetch(`${API_URL}/workouts/${workout._id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.message || 'Failed to delete workout');
      }
      if (onDelete) {
        onDelete(workout._id);
      }
      onClose();
    } catch (err) {
      console.error('Delete workout error:', err);
      setDeleteError(err.message || 'Failed to delete workout');
    } finally {
      setDeleting(false);
    }
  };

  useEffect(() => {
    if (!workout) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'auto';
    };
  }, [workout, onClose]);

  if (!workout) return null;

  const formattedDate = new Date(workout.date).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  const exercises = workout.exercises || [];

  const totalVolume = exercises.reduce((acc, ex) => {
    return acc + (ex.sets || 0) * (ex.reps || 0) * (ex.weight || 0);
  }, 0);

  const modalContent = (
    <div
      className="fittrack-modal-overlay"
      onClick={onClose}
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        width: '100vw',
        height: '100vh',
        backgroundColor: 'rgba(0, 0, 0, 0.75)',
        backdropFilter: 'blur(5px)',
        WebkitBackdropFilter: 'blur(5px)',
        zIndex: 999999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '0.85rem',
        margin: 0,
      }}
    >
      <div
        className="card-fittrack border-0 shadow-lg position-relative w-100"
        style={{
          maxWidth: '800px',
          maxHeight: '88vh',
          overflowY: 'auto',
          borderRadius: '18px',
          margin: 'auto',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="modal-header border-bottom px-3 py-3 px-md-4 bg-light-section position-relative d-flex align-items-center pe-5">
          <div className="d-flex align-items-center gap-2 pe-3 me-auto min-w-0">
            <span className={`badge-type badge-type-${workout.type || 'Strength'} flex-shrink-0`}>
              {workout.type || 'Strength'}
            </span>
            <h5 className="modal-title fw-bold text-primary-custom mb-0 text-truncate">{workout.name}</h5>
          </div>

          {/* Top Right Close (X) Button */}
          <button
            type="button"
            className="btn-close-custom"
            onClick={onClose}
            aria-label="Close"
            title="Close Modal"
          >
            <CloseIcon size={18} />
          </button>
        </div>

        {/* Modal Body */}
        <div className="modal-body p-3 p-md-4">
          {/* Quick Metrics */}
          <div className="row g-2.5 g-md-3 mb-3 mb-md-4">
            <div className="col-12 col-sm-4">
              <div className="p-3 bg-light-section rounded-3 d-flex align-items-center gap-3 h-100">
                <div className="p-2 rounded bg-card-custom text-muted shadow-sm d-flex align-items-center justify-content-center flex-shrink-0" style={{ width: 42, height: 42 }}>
                  <CalendarIcon size={20} />
                </div>
                <div className="min-w-0">
                  <div className="small text-muted fw-semibold">Date</div>
                  <div className="fw-bold text-primary-custom" style={{ fontSize: '1.02rem' }}>{formattedDate}</div>
                </div>
              </div>
            </div>

            <div className="col-6 col-sm-4">
              <div className="p-3 bg-light-section rounded-3 d-flex align-items-center gap-2.5 gap-md-3 h-100">
                <div className="p-2 rounded bg-card-custom text-emerald shadow-sm d-flex align-items-center justify-content-center flex-shrink-0" style={{ width: 42, height: 42 }}>
                  <ClockIcon size={20} />
                </div>
                <div className="min-w-0">
                  <div className="small text-muted fw-semibold">Duration</div>
                  <div className="fw-bold text-primary-custom" style={{ fontSize: '1.02rem' }}>{workout.duration} min</div>
                </div>
              </div>
            </div>

            <div className="col-6 col-sm-4">
              <div className="p-3 bg-light-section rounded-3 d-flex align-items-center gap-2.5 gap-md-3 h-100">
                <div className="p-2 rounded bg-card-custom text-sky shadow-sm d-flex align-items-center justify-content-center flex-shrink-0" style={{ width: 42, height: 42 }}>
                  <DumbbellIcon size={20} />
                </div>
                <div className="min-w-0">
                  <div className="small text-muted fw-semibold">Total Volume</div>
                  <div className="fw-bold text-primary-custom" style={{ fontSize: '1.02rem' }}>{totalVolume.toLocaleString()} kg</div>
                </div>
              </div>
            </div>
          </div>

          {/* Exercises Table (Desktop) & Clean Cards (Mobile) */}
          <div className="mb-3 mb-md-4">
            <h6 className="fw-bold text-primary-custom mb-2.5 mb-md-3 d-flex align-items-center gap-2">
              <span>Exercises & Sets</span>
              <span className="badge bg-light-section text-secondary border fw-normal">
                {exercises.length} total
              </span>
            </h6>

            {exercises.length > 0 ? (() => {
              const displayItems = exercises.map((ex) => ({
                ex,
                meta: getExerciseDisplay(ex, workout.type),
                setVolume: (ex.sets || 0) * (ex.reps || 0) * (ex.weight || 0),
              }));
              const hasNonDefaultUnit = displayItems.some((item) => item.meta.unit !== 'reps');
              const allDistance = displayItems.every((item) => ['m', 'km', 'laps', 'm / laps'].includes(item.meta.unit));
              const allTimed = displayItems.every((item) => item.meta.isTimed);
              const metricColumnLabel = allTimed
                ? 'Duration'
                : allDistance
                ? 'Distance'
                : hasNonDefaultUnit
                ? 'Metric'
                : 'Reps';

              return (
                <>
                  {/* Mobile Stacked Cards */}
                  <div className="d-md-none d-flex flex-column gap-2">
                    {displayItems.map(({ ex, meta, setVolume }, idx) => (
                      <div key={idx} className="p-3 bg-light-section rounded-3 border">
                        <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
                          <div className="d-flex align-items-center gap-2 min-w-0">
                            <span className="badge bg-card-custom text-muted border font-monospace flex-shrink-0">
                              #{idx + 1}
                            </span>
                            <span className="fw-bold text-primary-custom text-truncate" style={{ fontSize: '0.92rem' }}>
                              {ex.name}
                            </span>
                          </div>
                          {setVolume > 0 && (
                            <span className="badge bg-emerald-subtle text-emerald font-monospace fw-semibold flex-shrink-0">
                              {setVolume.toLocaleString()} kg
                            </span>
                          )}
                        </div>
                        <div className="d-flex flex-wrap align-items-center gap-1.5 smaller text-muted">
                          <span className="pill-stat-badge">
                            <strong className="text-primary-custom">{ex.sets}</strong> {meta.setsUnit}
                          </span>
                          <span className="pill-stat-badge">
                            <strong className="text-primary-custom">{ex.reps}</strong> {meta.unit}
                          </span>
                          {!meta.hideWeightOnMobile && (
                            <span className="pill-stat-badge font-monospace">
                              {meta.weightLabel}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Desktop Table */}
                  <div className="d-none d-md-block table-responsive border rounded-3">
                    <table className="table table-hover align-middle mb-0">
                      <thead className="bg-light-section">
                        <tr className="small text-uppercase text-muted">
                          <th className="ps-3 py-3">Exercise</th>
                          <th className="text-center py-3">Sets</th>
                          <th className="text-center py-3">{metricColumnLabel}</th>
                          <th className="text-center py-3">Weight</th>
                          <th className="text-end pe-3 py-3">Subtotal Volume</th>
                        </tr>
                      </thead>
                      <tbody>
                        {displayItems.map(({ ex, meta, setVolume }, idx) => (
                          <tr key={idx}>
                            <td className="ps-3 fw-semibold text-primary-custom">
                              <span className="badge bg-light-section text-muted me-2 font-monospace">
                                #{idx + 1}
                              </span>
                              {ex.name}
                            </td>
                            <td className="text-center font-monospace">{ex.sets}</td>
                            <td className="text-center font-monospace">
                              {meta.unit !== 'reps' || hasNonDefaultUnit ? `${ex.reps} ${meta.unit}` : ex.reps}
                            </td>
                            <td className="text-center font-monospace">
                              {meta.weightLabel}
                            </td>
                            <td className="text-end pe-3 font-monospace fw-semibold text-secondary">
                              {setVolume > 0 ? `${setVolume.toLocaleString()} kg` : '-'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              );
            })() : (
              <div className="p-4 bg-light-section text-center rounded-3 text-muted">
                No individual sets recorded for this workout.
              </div>
            )}
          </div>

          {/* Notes */}
          {workout.notes && (
            <div>
              <h6 className="fw-bold text-primary-custom mb-2">Workout Notes</h6>
              <div className="p-3 bg-light-section rounded-3 text-secondary small" style={{ whiteSpace: 'pre-wrap' }}>
                {workout.notes}
              </div>
            </div>
          )}

          {/* Edit & Delete Actions */}
          {!isDemo && (
            <div className="mt-3 mt-md-4 pt-2 border-top">
              {deleteError && (
                <div className="alert alert-danger py-2 px-3 small rounded-3 mb-2" role="alert">
                  {deleteError}
                </div>
              )}
              <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
                <Link
                  to={`/workouts/edit/${workout._id}`}
                  className="btn btn-outline-green btn-sm d-inline-flex align-items-center gap-1.5"
                  onClick={onClose}
                >
                  <EditIcon size={16} />
                  <span>Edit Workout</span>
                </Link>

                {!confirmDelete ? (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="btn btn-outline-danger btn-sm d-inline-flex align-items-center gap-1.5"
                  >
                    <TrashIcon size={16} />
                    <span>Delete Workout</span>
                  </button>
                ) : (
                  <div className="d-flex align-items-center gap-2">
                    <span className="small text-danger fw-medium">Delete this session?</span>
                    <button
                      type="button"
                      onClick={handleConfirmDelete}
                      disabled={deleting}
                      className="btn btn-danger btn-sm"
                    >
                      {deleting ? 'Deleting...' : 'Confirm Delete'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      disabled={deleting}
                      className="btn btn-light border btn-sm"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return ReactDOM.createPortal(modalContent, document.body);
};

export default WorkoutModal;
