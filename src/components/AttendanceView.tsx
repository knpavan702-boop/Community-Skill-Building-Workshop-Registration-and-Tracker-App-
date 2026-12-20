import { useCallback, useEffect, useState } from 'react';
import { Calendar, Check, CheckCheck, Clock, Save, XCircle } from 'lucide-react';
import { apiFetch } from '../lib/api';
import type { AttendanceRecord, AttendanceStatus, AuthUser, Registration, RosterMember, Workshop } from '../types';

interface AttendanceViewProps {
  token: string;
  user: AuthUser;
  workshops: Workshop[];
  initialWorkshopId?: number | null;
  onRefreshParent: () => Promise<void>;
  onNotify: (type: 'success' | 'error' | 'info', title: string, description?: string) => void;
}

export function AttendanceView({
  token,
  user,
  workshops,
  initialWorkshopId,
  onRefreshParent,
  onNotify,
}: AttendanceViewProps) {
  // Participant state
  const [myRecords, setMyRecords] = useState<AttendanceRecord[]>([]);
  const [myRegistrations, setMyRegistrations] = useState<Registration[]>([]);
  const [loadingParticipant, setLoadingParticipant] = useState(false);
  const [participantWorkshopFilter, setParticipantWorkshopFilter] = useState<string>('All');

  // Admin/Trainer state
  const eligibleWorkshops = workshops.filter((w) =>
    user.role === 'trainer' ? w.trainerId === user.trainerId : true
  );

  const [selectedWorkshopId, setSelectedWorkshopId] = useState<number>(() => {
    if (initialWorkshopId && eligibleWorkshops.some((w) => w.id === initialWorkshopId)) {
      return initialWorkshopId;
    }
    return eligibleWorkshops[0]?.id ?? 0;
  });

  useEffect(() => {
    if (initialWorkshopId && eligibleWorkshops.some((w) => w.id === initialWorkshopId)) {
      setSelectedWorkshopId(initialWorkshopId);
    } else if (
      eligibleWorkshops.length > 0 &&
      !eligibleWorkshops.some((w) => w.id === selectedWorkshopId)
    ) {
      setSelectedWorkshopId(eligibleWorkshops[0].id);
    }
  }, [initialWorkshopId, eligibleWorkshops, selectedWorkshopId]);

  const [sessionDate, setSessionDate] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [roster, setRoster] = useState<RosterMember[]>([]);
  const [loggedDates, setLoggedDates] = useState<string[]>([]);
  const [draftStatuses, setDraftStatuses] = useState<Record<number, AttendanceStatus>>({});
  const [draftNotes, setDraftNotes] = useState<Record<number, string>>({});
  const [loadingRoster, setLoadingRoster] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadParticipantData = useCallback(async () => {
    setLoadingParticipant(true);
    try {
      const [attRes, regRes] = await Promise.all([
        apiFetch<{ records: AttendanceRecord[] }>('/api/attendance', {}, token),
        apiFetch<{ registrations: Registration[] }>('/api/registrations', {}, token),
      ]);
      setMyRecords(attRes.records);
      setMyRegistrations(regRes.registrations);
    } catch (err) {
      onNotify('error', 'Load Error', err instanceof Error ? err.message : 'Unable to load attendance.');
    } finally {
      setLoadingParticipant(false);
    }
  }, [token, onNotify]);

  const loadRoster = useCallback(async () => {
    if (!selectedWorkshopId) return;
    setLoadingRoster(true);
    try {
      const data = await apiFetch<{
        roster: RosterMember[];
        loggedDates: string[];
      }>(`/api/attendance/roster?workshopId=${selectedWorkshopId}&sessionDate=${sessionDate}`, {}, token);
      setRoster(data.roster);
      setLoggedDates(data.loggedDates);

      const statusMap: Record<number, AttendanceStatus> = {};
      const notesMap: Record<number, string> = {};
      for (const m of data.roster) {
        statusMap[m.participantId] = m.currentStatus || 'Present';
        notesMap[m.participantId] = m.currentNotes || '';
      }
      setDraftStatuses(statusMap);
      setDraftNotes(notesMap);
    } catch (err) {
      onNotify('error', 'Roster Error', err instanceof Error ? err.message : 'Unable to load roster.');
    } finally {
      setLoadingRoster(false);
    }
  }, [selectedWorkshopId, sessionDate, token, onNotify]);

  useEffect(() => {
    if (user.role === 'participant') {
      loadParticipantData();
    } else if (selectedWorkshopId) {
      loadRoster();
    }
  }, [user.role, selectedWorkshopId, loadParticipantData, loadRoster]);

  async function handleCancelRegistration(regId: number, workshopTitle: string) {
    try {
      await apiFetch(`/api/registrations/${regId}`, { method: 'DELETE' }, token);
      onNotify('info', 'Enrollment Cancelled', `You withdrew from ${workshopTitle}.`);
      await loadParticipantData();
      await onRefreshParent();
    } catch (err) {
      onNotify('error', 'Cancel Failed', err instanceof Error ? err.message : 'Unable to cancel enrollment.');
    }
  }

  function handleMarkAll(status: AttendanceStatus) {
    const next: Record<number, AttendanceStatus> = {};
    for (const m of roster) {
      next[m.participantId] = status;
    }
    setDraftStatuses(next);
  }

  async function handleSaveAttendance() {
    if (!selectedWorkshopId || roster.length === 0) return;
    setSaving(true);
    try {
      const records = roster.map((m) => ({
        participantId: m.participantId,
        status: draftStatuses[m.participantId] || 'Present',
        notes: draftNotes[m.participantId] || '',
      }));

      const res = await apiFetch<{ message: string }>(
        '/api/attendance/mark',
        {
          method: 'POST',
          body: JSON.stringify({
            workshopId: selectedWorkshopId,
            sessionDate,
            records,
          }),
        },
        token
      );
      onNotify('success', 'Attendance Saved', res.message);
      await loadRoster();
      await onRefreshParent();
    } catch (err) {
      onNotify('error', 'Save Failed', err instanceof Error ? err.message : 'Could not save attendance.');
    } finally {
      setSaving(false);
    }
  }

  // ---------------- PARTICIPANT VIEW ----------------
  if (user.role === 'participant') {
    const filteredRecords = myRecords.filter(
      (r) => participantWorkshopFilter === 'All' || String(r.workshopId) === participantWorkshopFilter
    );

    const presentCount = filteredRecords.filter((r) => r.status === 'Present').length;
    const lateCount = filteredRecords.filter((r) => r.status === 'Late').length;
    const absentCount = filteredRecords.filter((r) => r.status === 'Absent').length;
    const total = filteredRecords.length;
    const rate = total > 0 ? Math.round(((presentCount + lateCount) / total) * 100) : 0;

    return (
      <div className="space-y-6">
        {/* My Enrollments */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">My Workshop Enrollments</h2>
              <p className="text-xs text-slate-500 mt-0.5">Active registrations and workshop-wise attendance rates</p>
            </div>
          </div>
          {loadingParticipant ? (
            <div className="p-8 text-center text-xs text-slate-500">Loading enrollments…</div>
          ) : myRegistrations.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              You have no workshop enrollments yet. Browse open workshops to enroll.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-medium">
                    <th className="py-2.5 px-4">Workshop</th>
                    <th className="py-2.5 px-4">Schedule &amp; Venue</th>
                    <th className="py-2.5 px-4">Status</th>
                    <th className="py-2.5 px-4 text-right">Attendance %</th>
                    <th className="py-2.5 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {myRegistrations.map((reg) => (
                    <tr key={reg.id} className="hover:bg-slate-50">
                      <td className="py-3 px-4">
                        <p className="font-semibold text-slate-900">{reg.workshopTitle}</p>
                        <p className="text-slate-500">{reg.category} · Trainer: {reg.trainerName || 'TBA'}</p>
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        <p className="font-mono tabular-nums">{reg.scheduleDate} · {reg.startTime}–{reg.endTime}</p>
                        <p>{reg.location}</p>
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-medium text-emerald-700">{reg.status}</span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                        {reg.attendanceRate}%
                      </td>
                      <td className="py-3 px-4 text-right">
                        {reg.workshopStatus !== 'Completed' && (
                          <button
                            type="button"
                            onClick={() => handleCancelRegistration(reg.id, reg.workshopTitle)}
                            className="text-red-700 hover:text-red-800 font-medium"
                          >
                            Withdraw
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* My Attendance Log */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Session Attendance History</h2>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                Overall Rate: <span className="font-semibold text-slate-900">{rate}%</span> ({presentCount} Present · {lateCount} Late · {absentCount} Absent)
              </p>
            </div>
            <select
              value={participantWorkshopFilter}
              onChange={(e) => setParticipantWorkshopFilter(e.target.value)}
              className="px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="All">All Workshops</option>
              {myRegistrations.map((r) => (
                <option key={r.workshopId} value={r.workshopId}>
                  {r.workshopTitle}
                </option>
              ))}
            </select>
          </div>

          {filteredRecords.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              No attendance sessions recorded yet for the selected workshop.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-medium">
                    <th className="py-2.5 px-4">Session Date</th>
                    <th className="py-2.5 px-4">Workshop</th>
                    <th className="py-2.5 px-4">Attendance</th>
                    <th className="py-2.5 px-4">Trainer Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredRecords.map((rec) => (
                    <tr key={rec.id} className="hover:bg-slate-50">
                      <td className="py-2.5 px-4 font-mono tabular-nums text-slate-700 whitespace-nowrap">
                        {rec.sessionDate}
                      </td>
                      <td className="py-2.5 px-4">
                        <p className="font-medium text-slate-900">{rec.workshopTitle}</p>
                        <p className="text-slate-500">{rec.category}</p>
                      </td>
                      <td className="py-2.5 px-4">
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
                      <td className="py-2.5 px-4 text-slate-600">{rec.notes || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ---------------- ADMIN / TRAINER VIEW ----------------
  const draftPresent = roster.filter((m) => (draftStatuses[m.participantId] || 'Present') === 'Present').length;
  const draftLate = roster.filter((m) => draftStatuses[m.participantId] === 'Late').length;
  const draftAbsent = roster.filter((m) => draftStatuses[m.participantId] === 'Absent').length;

  return (
    <div className="space-y-6">
      {/* Controls Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
          <div className="md:col-span-6">
            <label className="block text-xs font-medium text-slate-700 mb-1">Select Workshop</label>
            <select
              value={selectedWorkshopId || ''}
              onChange={(e) => setSelectedWorkshopId(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              {eligibleWorkshops.length === 0 ? (
                <option value="">No workshops assigned</option>
              ) : (
                eligibleWorkshops.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.title} ({w.enrolledCount} enrolled · {w.status})
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="md:col-span-3">
            <label className="block text-xs font-medium text-slate-700 mb-1">Session Date</label>
            <div className="relative">
              <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="date"
                value={sessionDate}
                onChange={(e) => setSessionDate(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 font-mono tabular-nums"
              />
            </div>
          </div>

          <div className="md:col-span-3 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => handleMarkAll('Present')}
              disabled={roster.length === 0}
              className="px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-50 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              Mark All Present
            </button>
            <button
              type="button"
              onClick={handleSaveAttendance}
              disabled={saving || roster.length === 0}
              className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? 'Saving…' : 'Save Attendance'}
            </button>
          </div>
        </div>

        {/* Previously Logged Session Dates */}
        {loggedDates.length > 0 && (
          <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2 text-xs">
            <span className="text-slate-500 font-medium">Logged sessions:</span>
            {loggedDates.map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setSessionDate(d)}
                className={`px-2.5 py-1 rounded-md font-mono tabular-nums transition-colors ${
                  sessionDate === d
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {d}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Live Roster Attendance Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4 bg-slate-50/60">
          <div className="text-xs text-slate-600">
            Showing <span className="font-semibold text-slate-900 tabular-nums">{roster.length}</span> registered participants for{' '}
            <span className="font-mono font-semibold text-slate-900">{sessionDate}</span>
          </div>
          <div className="flex items-center gap-4 text-xs font-mono tabular-nums">
            <span className="text-emerald-700 font-medium">Present: {draftPresent}</span>
            <span className="text-amber-700 font-medium">Late: {draftLate}</span>
            <span className="text-red-700 font-medium">Absent: {draftAbsent}</span>
          </div>
        </div>

        {loadingRoster ? (
          <div className="p-10 text-center text-xs text-slate-500">Loading registered participant roster…</div>
        ) : roster.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-slate-900">No participants registered for this workshop.</p>
            <p className="text-xs text-slate-500 mt-1">
              Attendance can only be marked for actively enrolled participants.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">Registered Participant</th>
                  <th className="py-3 px-4">Cumulative Rate</th>
                  <th className="py-3 px-4">Session Status</th>
                  <th className="py-3 px-4">Session Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {roster.map((m) => {
                  const status = draftStatuses[m.participantId] || 'Present';
                  return (
                    <tr key={m.participantId} className="hover:bg-slate-50">
                      <td className="py-3 px-4">
                        <p className="font-semibold text-slate-900">{m.name}</p>
                        <p className="text-slate-500">{m.email} · {m.neighborhood || 'Local'}</p>
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-mono tabular-nums font-semibold text-slate-900">
                          {m.totalMarked > 0 ? `${m.attendanceRate}%` : '—'}
                        </p>
                        <p className="text-slate-500 font-mono tabular-nums">
                          {m.presentCount}P / {m.lateCount}L / {m.absentCount}A
                        </p>
                      </td>
                      <td className="py-3 px-4">
                        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                          <button
                            type="button"
                            onClick={() =>
                              setDraftStatuses((prev) => ({ ...prev, [m.participantId]: 'Present' }))
                            }
                            className={`px-2.5 py-1 rounded-md text-xs font-medium inline-flex items-center gap-1 transition-colors ${
                              status === 'Present'
                                ? 'bg-emerald-600 text-white shadow-sm'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            <Check className="w-3 h-3" />
                            Present
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setDraftStatuses((prev) => ({ ...prev, [m.participantId]: 'Late' }))
                            }
                            className={`px-2.5 py-1 rounded-md text-xs font-medium inline-flex items-center gap-1 transition-colors ${
                              status === 'Late'
                                ? 'bg-amber-600 text-white shadow-sm'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            <Clock className="w-3 h-3" />
                            Late
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setDraftStatuses((prev) => ({ ...prev, [m.participantId]: 'Absent' }))
                            }
                            className={`px-2.5 py-1 rounded-md text-xs font-medium inline-flex items-center gap-1 transition-colors ${
                              status === 'Absent'
                                ? 'bg-red-600 text-white shadow-sm'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            <XCircle className="w-3 h-3" />
                            Absent
                          </button>
                        </div>
                      </td>
                      <td className="py-3 px-4 min-w-[200px]">
                        <input
                          type="text"
                          value={draftNotes[m.participantId] ?? ''}
                          onChange={(e) =>
                            setDraftNotes((prev) => ({ ...prev, [m.participantId]: e.target.value }))
                          }
                          placeholder="Optional note…"
                          className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
