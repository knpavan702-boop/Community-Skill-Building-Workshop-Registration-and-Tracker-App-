import { useState, type FormEvent } from 'react';
import {
  Calendar,
  Clock,
  Edit3,
  MapPin,
  Plus,
  Search,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import type { AuthUser, Participant, Trainer, Workshop, WorkshopCategory, WorkshopStatus } from '../types';
import { WorkshopImage } from './WorkshopImage';

interface WorkshopsViewProps {
  token: string;
  user: AuthUser;
  workshops: Workshop[];
  trainers: Trainer[];
  participants: Participant[];
  loading: boolean;
  onRefresh: () => Promise<void>;
  onNavigateAttendance: (workshopId: number) => void;
  onNotify: (type: 'success' | 'error' | 'info', title: string, description?: string) => void;
}

const CATEGORIES: Array<'All' | WorkshopCategory> = [
  'All',
  'Tailoring',
  'Computer Usage',
  'First Aid',
  'Communication Skills',
  'Entrepreneurship',
  'Other',
];

const STATUSES: Array<'All' | WorkshopStatus> = ['All', 'Active', 'Upcoming', 'Completed', 'Cancelled'];

interface RosterEntry {
  participantId: number;
  name: string;
  email: string;
  phone: string;
  neighborhood: string;
  registrationId: number;
  registeredAt: string;
  totalMarked: number;
  presentCount: number;
  lateCount: number;
  absentCount: number;
  attendanceRate: number;
}

export function WorkshopsView({
  token,
  user,
  workshops,
  trainers,
  participants,
  loading,
  onRefresh,
  onNavigateAttendance,
  onNotify,
}: WorkshopsViewProps) {
  const [categoryFilter, setCategoryFilter] = useState<'All' | WorkshopCategory>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | WorkshopStatus>('All');
  const [search, setSearch] = useState('');

  // Create/Edit Workshop Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingWorkshop, setEditingWorkshop] = useState<Workshop | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<WorkshopCategory>('Tailoring');
  const [description, setDescription] = useState('');
  const [trainerId, setTrainerId] = useState<string>('');
  const [location, setLocation] = useState('');
  const [scheduleDate, setScheduleDate] = useState('2026-12-22');
  const [startTime, setStartTime] = useState('10:00');
  const [endTime, setEndTime] = useState('13:00');
  const [totalSessions, setTotalSessions] = useState(6);
  const [capacity, setCapacity] = useState(20);
  const [status, setStatus] = useState<WorkshopStatus>('Upcoming');
  const [saving, setSaving] = useState(false);

  // Roster Modal
  const [rosterWorkshop, setRosterWorkshop] = useState<Workshop | null>(null);
  const [rosterList, setRosterList] = useState<RosterEntry[]>([]);
  const [loadingRoster, setLoadingRoster] = useState(false);
  const [selectedParticipantToAdd, setSelectedParticipantToAdd] = useState<string>('');
  const [enrolling, setEnrolling] = useState(false);

  const visibleWorkshops = workshops.filter((w) => {
    if (user.role === 'trainer' && w.trainerId !== user.trainerId) {
      return false;
    }
    const matchesCat = categoryFilter === 'All' || w.category === categoryFilter;
    const matchesStatus = statusFilter === 'All' || w.status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      w.title.toLowerCase().includes(q) ||
      w.location.toLowerCase().includes(q) ||
      (w.trainerName || '').toLowerCase().includes(q);
    return matchesCat && matchesStatus && matchesSearch;
  });

  function openCreateModal() {
    setEditingWorkshop(null);
    setTitle('');
    setCategory('Tailoring');
    setDescription('');
    setTrainerId(trainers[0] ? String(trainers[0].id) : '');
    setLocation('Community Training Hall · Room A1');
    setScheduleDate('2026-12-22');
    setStartTime('10:00');
    setEndTime('13:00');
    setTotalSessions(6);
    setCapacity(20);
    setStatus('Upcoming');
    setModalOpen(true);
  }

  function openEditModal(w: Workshop) {
    setEditingWorkshop(w);
    setTitle(w.title);
    setCategory(w.category);
    setDescription(w.description);
    setTrainerId(w.trainerId ? String(w.trainerId) : '');
    setLocation(w.location);
    setScheduleDate(w.scheduleDate);
    setStartTime(w.startTime);
    setEndTime(w.endTime);
    setTotalSessions(w.totalSessions);
    setCapacity(w.capacity);
    setStatus(w.status);
    setModalOpen(true);
  }

  async function handleSaveWorkshop(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        title,
        category,
        description,
        trainerId: trainerId ? Number(trainerId) : null,
        location,
        scheduleDate,
        startTime,
        endTime,
        totalSessions: Number(totalSessions),
        capacity: Number(capacity),
        status,
      };

      if (editingWorkshop) {
        await apiFetch(`/api/workshops/${editingWorkshop.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        }, token);
        onNotify('success', 'Workshop Updated', `"${title}" changes saved.`);
      } else {
        await apiFetch('/api/workshops', {
          method: 'POST',
          body: JSON.stringify(payload),
        }, token);
        onNotify('success', 'Workshop Created', `"${title}" added to the schedule.`);
      }

      setModalOpen(false);
      await onRefresh();
    } catch (err) {
      onNotify('error', 'Save Failed', err instanceof Error ? err.message : 'Unable to save workshop.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteWorkshop(w: Workshop) {
    try {
      await apiFetch(`/api/workshops/${w.id}`, { method: 'DELETE' }, token);
      onNotify('success', 'Workshop Deleted', `"${w.title}" has been removed.`);
      await onRefresh();
    } catch (err) {
      onNotify('error', 'Delete Failed', err instanceof Error ? err.message : 'Unable to delete workshop.');
    }
  }

  async function handleParticipantEnroll(w: Workshop) {
    setEnrolling(true);
    try {
      const res = await apiFetch<{ message: string }>(
        '/api/registrations',
        {
          method: 'POST',
          body: JSON.stringify({ workshopId: w.id }),
        },
        token
      );
      onNotify('success', 'Enrollment Confirmed', res.message);
      await onRefresh();
    } catch (err) {
      onNotify('error', 'Enrollment Blocked', err instanceof Error ? err.message : 'Could not enroll.');
    } finally {
      setEnrolling(false);
    }
  }

  async function openRosterModal(w: Workshop) {
    setRosterWorkshop(w);
    setSelectedParticipantToAdd('');
    setLoadingRoster(true);
    try {
      const data = await apiFetch<{ roster: RosterEntry[] }>(`/api/workshops/${w.id}`, {}, token);
      setRosterList(data.roster);
    } catch (err) {
      onNotify('error', 'Roster Error', err instanceof Error ? err.message : 'Could not load roster.');
    } finally {
      setLoadingRoster(false);
    }
  }

  async function handleAdminEnrollParticipant(e: FormEvent) {
    e.preventDefault();
    if (!rosterWorkshop || !selectedParticipantToAdd) return;
    setEnrolling(true);
    try {
      const res = await apiFetch<{ message: string }>(
        '/api/registrations',
        {
          method: 'POST',
          body: JSON.stringify({
            workshopId: rosterWorkshop.id,
            participantId: Number(selectedParticipantToAdd),
          }),
        },
        token
      );
      onNotify('success', 'Participant Enrolled', res.message);
      setSelectedParticipantToAdd('');
      await openRosterModal(rosterWorkshop);
      await onRefresh();
    } catch (err) {
      onNotify('error', 'Enrollment Blocked', err instanceof Error ? err.message : 'Unable to enroll.');
    } finally {
      setEnrolling(false);
    }
  }

  async function handleRemoveRegistration(regId: number) {
    if (!rosterWorkshop) return;
    try {
      await apiFetch(`/api/registrations/${regId}`, { method: 'DELETE' }, token);
      onNotify('info', 'Registration Removed', 'Participant removed from workshop.');
      await openRosterModal(rosterWorkshop);
      await onRefresh();
    } catch (err) {
      onNotify('error', 'Remove Failed', err instanceof Error ? err.message : 'Unable to remove.');
    }
  }

  const enrolledIdsInModal = new Set(rosterList.map((r) => r.participantId));
  const availableParticipantsForModal = participants.filter((p) => !enrolledIdsInModal.has(p.id));

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title, venue, trainer…"
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as 'All' | WorkshopCategory)}
            className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c === 'All' ? 'All Categories' : c}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'All' | WorkshopStatus)}
            className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s === 'All' ? 'All Statuses' : s}
              </option>
            ))}
          </select>
        </div>

        {user.role === 'admin' && (
          <button
            type="button"
            onClick={openCreateModal}
            className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg inline-flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            Create Workshop
          </button>
        )}
      </div>

      {/* Workshop Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-80 bg-white border border-slate-200 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : visibleWorkshops.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <p className="text-sm font-medium text-slate-900">No workshops found.</p>
          <p className="text-xs text-slate-500 mt-1">
            {user.role === 'trainer'
              ? 'No workshops are currently assigned to your trainer profile.'
              : 'Try adjusting your filters or create a new workshop.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {visibleWorkshops.map((w) => {
            const isFull = w.enrolledCount >= w.capacity;
            const isClosed = w.status === 'Completed' || w.status === 'Cancelled';
            const fillPct = Math.min(100, Math.round((w.enrolledCount / w.capacity) * 100));

            return (
              <article
                key={w.id}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <WorkshopImage src={w.imageUrl} title={w.title} category={w.category} className="w-full h-40 object-cover" />
                  <div className="p-5">
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500 mb-1.5">
                      <span className="font-medium text-slate-700">{w.category}</span>
                      <span
                        className={`font-medium ${
                          w.status === 'Active'
                            ? 'text-emerald-700'
                            : w.status === 'Upcoming'
                              ? 'text-blue-700'
                              : w.status === 'Cancelled'
                                ? 'text-red-700'
                                : 'text-slate-600'
                        }`}
                      >
                        {w.status}
                      </span>
                    </div>

                    <h3 className="text-base font-semibold text-slate-900 leading-snug">{w.title}</h3>
                    <p className="text-xs text-slate-600 mt-1.5 line-clamp-2 leading-relaxed">{w.description}</p>

                    <div className="mt-4 space-y-1.5 text-xs text-slate-600">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="tabular-nums font-mono">{w.scheduleDate}</span>
                        <span aria-hidden="true">·</span>
                        <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="tabular-nums font-mono">
                          {w.startTime}–{w.endTime}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">{w.location}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Users className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">
                          Trainer: <span className="font-medium text-slate-800">{w.trainerName || 'Unassigned'}</span>
                        </span>
                      </div>
                    </div>

                    {/* Capacity progress */}
                    <div className="mt-4">
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="text-slate-500">Capacity</span>
                        <span className="font-mono tabular-nums font-medium text-slate-800">
                          {w.enrolledCount} / {w.capacity} seats ({fillPct}%)
                        </span>
                      </div>
                      <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${isFull ? 'bg-red-600' : 'bg-blue-700'}`}
                          style={{ width: `${fillPct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="px-5 py-3.5 border-t border-slate-100 flex items-center justify-between gap-2">
                  {user.role === 'participant' ? (
                    <>
                      <span className="text-xs font-medium text-slate-600">
                        {w.isEnrolled
                          ? 'Registered'
                          : isClosed
                            ? w.status
                            : isFull
                              ? 'Workshop Full'
                              : `${w.capacity - w.enrolledCount} seats left`}
                      </span>
                      <button
                        type="button"
                        disabled={Boolean(w.isEnrolled) || isFull || isClosed || enrolling}
                        onClick={() => handleParticipantEnroll(w)}
                        className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                          w.isEnrolled
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 cursor-default'
                            : 'bg-blue-700 text-white hover:bg-blue-800 disabled:bg-slate-200 disabled:text-slate-500'
                        }`}
                      >
                        {w.isEnrolled ? 'Enrolled' : isFull ? 'Full' : isClosed ? 'Closed' : 'Enroll Now'}
                      </button>
                    </>
                  ) : (
                    <>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openRosterModal(w)}
                          className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
                        >
                          Roster ({w.enrolledCount})
                        </button>
                        <button
                          type="button"
                          onClick={() => onNavigateAttendance(w.id)}
                          className="px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors whitespace-nowrap"
                        >
                          Attendance
                        </button>
                      </div>
                      {user.role === 'admin' && (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditModal(w)}
                            aria-label={`Edit ${w.title}`}
                            className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteWorkshop(w)}
                            aria-label={`Delete ${w.title}`}
                            className="p-1.5 text-slate-500 hover:text-red-700 rounded-lg hover:bg-red-50"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Create / Edit Workshop Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200">
              <h2 className="text-lg font-semibold text-slate-900">
                {editingWorkshop ? 'Edit Workshop' : 'Create Community Workshop'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveWorkshop} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Workshop Title</label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Tailoring Level 1"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as WorkshopCategory)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  >
                    <option value="Tailoring">Tailoring</option>
                    <option value="Computer Usage">Computer Usage</option>
                    <option value="First Aid">First Aid</option>
                    <option value="Communication Skills">Communication Skills</option>
                    <option value="Entrepreneurship">Entrepreneurship</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Description</label>
                <textarea
                  required
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe curriculum, hands-on activities, and learning goals…"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Assigned Trainer</label>
                  <select
                    value={trainerId}
                    onChange={(e) => setTrainerId(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  >
                    <option value="">Unassigned</option>
                    {trainers.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({t.specialty})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Location / Venue</label>
                  <input
                    type="text"
                    required
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="col-span-2 sm:col-span-1">
                  <label className="block text-xs font-medium text-slate-700 mb-1">Start Date</label>
                  <input
                    type="date"
                    required
                    value={scheduleDate}
                    onChange={(e) => setScheduleDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Start Time</label>
                  <input
                    type="time"
                    required
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">End Time</label>
                  <input
                    type="time"
                    required
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Status</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as WorkshopStatus)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  >
                    <option value="Active">Active</option>
                    <option value="Upcoming">Upcoming</option>
                    <option value="Completed">Completed</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Seat Capacity</label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={500}
                    value={capacity}
                    onChange={(e) => setCapacity(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Planned Sessions</label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={100}
                    value={totalSessions}
                    onChange={(e) => setTotalSessions(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg disabled:opacity-60"
                >
                  {saving ? 'Saving…' : editingWorkshop ? 'Save Changes' : 'Create Workshop'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Roster Modal */}
      {rosterWorkshop && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">{rosterWorkshop.title}</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {rosterWorkshop.category} · {rosterList.length}/{rosterWorkshop.capacity} seats filled
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRosterWorkshop(null)}
                aria-label="Close roster"
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {user.role === 'admin' && (
              <form
                onSubmit={handleAdminEnrollParticipant}
                className="mt-4 p-3.5 bg-slate-50 border border-slate-200 rounded-lg flex flex-col sm:flex-row items-stretch sm:items-center gap-3"
              >
                <select
                  value={selectedParticipantToAdd}
                  onChange={(e) => setSelectedParticipantToAdd(e.target.value)}
                  className="flex-1 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  <option value="">Select a registered participant to enroll…</option>
                  {availableParticipantsForModal.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.email})
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  disabled={!selectedParticipantToAdd || enrolling || rosterList.length >= rosterWorkshop.capacity}
                  className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:bg-slate-300 rounded-lg inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  {rosterList.length >= rosterWorkshop.capacity ? 'Workshop Full' : 'Enroll Participant'}
                </button>
              </form>
            )}

            <div className="mt-4">
              {loadingRoster ? (
                <div className="py-10 text-center text-xs text-slate-500">Loading roster…</div>
              ) : rosterList.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-500">
                  No participants enrolled in this workshop yet.
                </div>
              ) : (
                <div className="overflow-x-auto border border-slate-200 rounded-lg">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
                        <th className="py-2.5 px-4">Participant</th>
                        <th className="py-2.5 px-4">Neighborhood</th>
                        <th className="py-2.5 px-4 text-right">Sessions (P/L/A)</th>
                        <th className="py-2.5 px-4 text-right">Attendance %</th>
                        {user.role === 'admin' && <th className="py-2.5 px-4 text-right">Action</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs">
                      {rosterList.map((r) => (
                        <tr key={r.participantId} className="hover:bg-slate-50">
                          <td className="py-2.5 px-4">
                            <p className="font-medium text-slate-900">{r.name}</p>
                            <p className="text-slate-500">{r.email}</p>
                          </td>
                          <td className="py-2.5 px-4 text-slate-600">{r.neighborhood || '-'}</td>
                          <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-700">
                            {r.presentCount}/{r.lateCount}/{r.absentCount}
                          </td>
                          <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                            {r.attendanceRate}%
                          </td>
                          {user.role === 'admin' && (
                            <td className="py-2.5 px-4 text-right">
                              <button
                                type="button"
                                onClick={() => handleRemoveRegistration(r.registrationId)}
                                className="text-red-700 hover:text-red-800 font-medium"
                              >
                                Remove
                              </button>
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
