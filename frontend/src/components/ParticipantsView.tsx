import { useState, type FormEvent } from 'react';
import { History, Plus, Search, Trash2, UserPlus, X } from 'lucide-react';
import { apiFetch } from '../lib/api';
import type { AuthUser, Participant, Workshop } from '../types';

interface ParticipantsViewProps {
  token: string;
  user: AuthUser;
  participants: Participant[];
  workshops: Workshop[];
  loading: boolean;
  onRefresh: () => Promise<void>;
  onNotify: (type: 'success' | 'error' | 'info', title: string, description?: string) => void;
}

interface ParticipantHistoryPayload {
  participant: {
    id: number;
    name: string;
    email: string;
    phone: string;
    neighborhood: string;
    skillInterest: string;
    emergencyContact: string;
  };
  enrollments: Array<{
    registrationId: number;
    workshopId: number;
    workshopTitle: string;
    category: string;
    scheduleDate: string;
    location: string;
    workshopStatus: string;
  }>;
  records: Array<{
    id: number;
    workshopTitle: string;
    sessionDate: string;
    status: 'Present' | 'Late' | 'Absent';
    notes: string;
  }>;
}

export function ParticipantsView({
  token,
  user,
  participants,
  workshops,
  loading,
  onRefresh,
  onNotify,
}: ParticipantsViewProps) {
  const [search, setSearch] = useState('');
  const [workshopFilter, setWorkshopFilter] = useState<string>('All');

  // Add Participant Modal
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newNeighborhood, setNewNeighborhood] = useState('');
  const [newSkillInterest, setNewSkillInterest] = useState('Tailoring');
  const [newEmergency, setNewEmergency] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Enroll Modal
  const [enrollTarget, setEnrollTarget] = useState<Participant | null>(null);
  const [enrollWorkshopId, setEnrollWorkshopId] = useState<string>('');

  // History Modal
  const [historyData, setHistoryData] = useState<ParticipantHistoryPayload | null>(null);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const filtered = participants.filter((p) => {
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      p.name.toLowerCase().includes(q) ||
      p.email.toLowerCase().includes(q) ||
      p.neighborhood.toLowerCase().includes(q) ||
      p.skillInterest.toLowerCase().includes(q);

    if (!matchesSearch) return false;
    if (workshopFilter === 'All') return true;
    const selectedW = workshops.find((w) => String(w.id) === workshopFilter);
    if (!selectedW) return true;
    return (p.enrolledWorkshops || '').includes(selectedW.title);
  });

  async function handleAddParticipant(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await apiFetch(
        '/api/participants',
        {
          method: 'POST',
          body: JSON.stringify({
            name: newName,
            email: newEmail,
            password: newPassword || undefined,
            phone: newPhone,
            neighborhood: newNeighborhood,
            skillInterest: newSkillInterest,
            emergencyContact: newEmergency,
          }),
        },
        token
      );
      onNotify('success', 'Participant Added', `${newName} has been registered.`);
      setAddModalOpen(false);
      setNewName('');
      setNewEmail('');
      setNewPassword('');
      setNewPhone('');
      setNewNeighborhood('');
      setNewEmergency('');
      await onRefresh();
    } catch (err) {
      onNotify('error', 'Registration Failed', err instanceof Error ? err.message : 'Unable to add participant.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleEnrollParticipant(e: FormEvent) {
    e.preventDefault();
    if (!enrollTarget || !enrollWorkshopId) return;
    setSubmitting(true);
    try {
      const res = await apiFetch<{ message: string }>(
        '/api/registrations',
        {
          method: 'POST',
          body: JSON.stringify({
            participantId: enrollTarget.id,
            workshopId: Number(enrollWorkshopId),
          }),
        },
        token
      );
      onNotify('success', 'Enrollment Confirmed', res.message);
      setEnrollTarget(null);
      setEnrollWorkshopId('');
      await onRefresh();
    } catch (err) {
      onNotify('error', 'Enrollment Blocked', err instanceof Error ? err.message : 'Could not enroll participant.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleViewHistory(participantId: number) {
    setLoadingHistory(true);
    try {
      const data = await apiFetch<ParticipantHistoryPayload>(`/api/participants/${participantId}/history`, {}, token);
      setHistoryData(data);
    } catch (err) {
      onNotify('error', 'History Error', err instanceof Error ? err.message : 'Unable to load history.');
    } finally {
      setLoadingHistory(false);
    }
  }

  async function handleDeleteParticipant(p: Participant) {
    try {
      await apiFetch(`/api/participants/${p.id}`, { method: 'DELETE' }, token);
      onNotify('info', 'Participant Removed', `${p.name} was deleted from the directory.`);
      await onRefresh();
    } catch (err) {
      onNotify('error', 'Delete Failed', err instanceof Error ? err.message : 'Unable to delete participant.');
    }
  }

  const openWorkshops = workshops.filter((w) => w.status === 'Active' || w.status === 'Upcoming');

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, neighborhood, skill…"
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <select
            aria-label="Filter by workshop"
            value={workshopFilter}
            onChange={(e) => setWorkshopFilter(e.target.value)}
            className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 max-w-xs"
          >
            <option value="All">All Workshops</option>
            {workshops.map((w) => (
              <option key={w.id} value={w.id}>
                {w.title}
              </option>
            ))}
          </select>
        </div>

        {user.role === 'admin' && (
          <button
            type="button"
            onClick={() => setAddModalOpen(true)}
            className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg inline-flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            Register Participant
          </button>
        )}
      </div>

      {/* Participants Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-xs text-slate-500">Loading participants…</div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-slate-900">No participants match your search.</p>
            <p className="text-xs text-slate-500 mt-1">Try clearing filters or register a new participant.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">Participant</th>
                  <th className="py-3 px-4">Neighborhood &amp; Contact</th>
                  <th className="py-3 px-4">Enrolled Workshops</th>
                  <th className="py-3 px-4 text-right">Sessions (P/L/A)</th>
                  <th className="py-3 px-4 text-right">Attendance %</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filtered.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4">
                      <p className="font-semibold text-slate-900">{p.name}</p>
                      <p className="text-slate-500">{p.email}</p>
                      {p.skillInterest && (
                        <p className="text-slate-500 mt-0.5">Interest: {p.skillInterest}</p>
                      )}
                    </td>
                    <td className="py-3 px-4 text-slate-700">
                      <p>{p.neighborhood || '-'}</p>
                      <p className="text-slate-500 font-mono tabular-nums">{p.phone || '-'}</p>
                    </td>
                    <td className="py-3 px-4 text-slate-700 max-w-xs">
                      <p className="font-medium text-slate-800 tabular-nums">
                        {p.enrolledCount} {p.enrolledCount === 1 ? 'workshop' : 'workshops'}
                      </p>
                      <p className="text-slate-500 line-clamp-2 mt-0.5">
                        {p.enrolledWorkshops || 'Not enrolled yet'}
                      </p>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                      {p.presentCount}/{p.lateCount}/{p.absentCount}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <span
                        className={`font-mono tabular-nums font-semibold ${
                          p.totalMarked === 0
                            ? 'text-slate-400'
                            : p.attendanceRate >= 80
                              ? 'text-emerald-700'
                              : p.attendanceRate >= 60
                                ? 'text-amber-700'
                                : 'text-red-700'
                        }`}
                      >
                        {p.totalMarked === 0 ? '—' : `${p.attendanceRate}%`}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleViewHistory(p.id)}
                          className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md inline-flex items-center gap-1"
                        >
                          <History className="w-3.5 h-3.5" />
                          History
                        </button>
                        {user.role === 'admin' && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setEnrollTarget(p);
                                setEnrollWorkshopId(openWorkshops[0] ? String(openWorkshops[0].id) : '');
                              }}
                              className="px-2.5 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-md inline-flex items-center gap-1"
                            >
                              <UserPlus className="w-3.5 h-3.5" />
                              Enroll
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteParticipant(p)}
                              aria-label={`Delete ${p.name}`}
                              className="p-1.5 text-slate-400 hover:text-red-700 rounded-md hover:bg-red-50"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Participant Modal */}
      {addModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200">
              <h2 className="text-lg font-semibold text-slate-900">Register New Participant</h2>
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAddParticipant} className="mt-4 space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Email</label>
                  <input
                    type="email"
                    required
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Phone</label>
                  <input
                    type="tel"
                    value={newPhone}
                    onChange={(e) => setNewPhone(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Neighborhood</label>
                  <input
                    type="text"
                    value={newNeighborhood}
                    onChange={(e) => setNewNeighborhood(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Skill Interest</label>
                  <input
                    type="text"
                    value={newSkillInterest}
                    onChange={(e) => setNewSkillInterest(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Emergency Contact</label>
                  <input
                    type="text"
                    value={newEmergency}
                    onChange={(e) => setNewEmergency(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Account Password (optional, min. 8 chars to allow self-login)
                </label>
                <input
                  type="password"
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Leave empty for walk-in registration"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <div className="pt-3 border-t border-slate-200 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setAddModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-300 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg"
                >
                  {submitting ? 'Registering…' : 'Register Participant'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Enroll in Workshop Modal */}
      {enrollTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200">
              <h2 className="text-base font-semibold text-slate-900">Enroll {enrollTarget.name}</h2>
              <button
                type="button"
                onClick={() => setEnrollTarget(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleEnrollParticipant} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Select Open Workshop</label>
                <select
                  required
                  value={enrollWorkshopId}
                  onChange={(e) => setEnrollWorkshopId(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  {openWorkshops.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.title} ({w.enrolledCount}/{w.capacity} seats)
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEnrollTarget(null)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-300 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting || !enrollWorkshopId}
                  className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg"
                >
                  {submitting ? 'Enrolling…' : 'Confirm Enrollment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Attendance History Modal */}
      {(historyData || loadingHistory) && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-2xl w-full max-h-[88vh] overflow-y-auto p-6">
            <div className="flex items-start justify-between pb-4 border-b border-slate-200">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">
                  {historyData ? historyData.participant.name : 'Loading History…'}
                </h2>
                {historyData && (
                  <p className="text-xs text-slate-500 mt-0.5">
                    {historyData.participant.email} · {historyData.participant.neighborhood || 'Community Learner'}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setHistoryData(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {loadingHistory || !historyData ? (
              <div className="py-10 text-center text-xs text-slate-500">Loading attendance logs…</div>
            ) : (
              <div className="mt-4 space-y-5">
                <div>
                  <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">
                    Active Enrollments ({historyData.enrollments.length})
                  </h3>
                  {historyData.enrollments.length === 0 ? (
                    <p className="text-xs text-slate-500">No active enrollments.</p>
                  ) : (
                    <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
                      {historyData.enrollments.map((en) => (
                        <div key={en.registrationId} className="px-3.5 py-2.5 flex items-center justify-between text-xs">
                          <div>
                            <p className="font-medium text-slate-900">{en.workshopTitle}</p>
                            <p className="text-slate-500">
                              {en.category} · {en.location}
                            </p>
                          </div>
                          <span className="font-mono tabular-nums text-slate-600">{en.scheduleDate}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">
                    Session Attendance Log ({historyData.records.length})
                  </h3>
                  {historyData.records.length === 0 ? (
                    <p className="text-xs text-slate-500">No session attendance recorded yet.</p>
                  ) : (
                    <div className="border border-slate-200 rounded-lg overflow-hidden">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-medium">
                            <th className="py-2 px-3">Date</th>
                            <th className="py-2 px-3">Workshop</th>
                            <th className="py-2 px-3">Status</th>
                            <th className="py-2 px-3">Notes</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {historyData.records.map((rec) => (
                            <tr key={rec.id}>
                              <td className="py-2 px-3 font-mono tabular-nums text-slate-600 whitespace-nowrap">
                                {rec.sessionDate}
                              </td>
                              <td className="py-2 px-3 font-medium text-slate-800">{rec.workshopTitle}</td>
                              <td className="py-2 px-3">
                                <span
                                  className={`font-semibold ${
                                    rec.status === 'Present'
                                      ? 'text-emerald-700'
                                      : rec.status === 'Late'
                                        ? 'text-amber-700'
                                        : 'text-red-700'
                                  }`}
                                >
                                  {rec.status}
                                </span>
                              </td>
                              <td className="py-2 px-3 text-slate-500">{rec.notes || '—'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
