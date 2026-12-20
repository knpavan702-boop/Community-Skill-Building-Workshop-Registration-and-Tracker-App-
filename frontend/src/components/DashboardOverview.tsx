import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Calendar, ArrowRight, Clock, MapPin } from 'lucide-react';
import type { AuthUser, DashboardStats } from '../types';

interface DashboardOverviewProps {
  user: AuthUser;
  stats: DashboardStats | null;
  loading: boolean;
  onNavigate: (tab: string) => void;
}

export function DashboardOverview({ user, stats, loading, onNavigate }: DashboardOverviewProps) {
  if (loading || !stats) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-28 bg-white border border-slate-200 rounded-xl animate-pulse" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-80 bg-white border border-slate-200 rounded-xl animate-pulse" />
          <div className="h-80 bg-white border border-slate-200 rounded-xl animate-pulse" />
        </div>
      </div>
    );
  }

  if (user.role === 'participant') {
    const k = stats.kpis;
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">Enrolled Workshops</p>
            <p className="text-2xl font-bold text-slate-900 mt-2 tabular-nums font-mono">
              {k.enrolledWorkshops ?? 0}
            </p>
            <p className="text-xs text-slate-500 mt-1">Active registrations</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">Sessions Attended</p>
            <p className="text-2xl font-bold text-slate-900 mt-2 tabular-nums font-mono">
              {k.sessionsAttended ?? 0}
              <span className="text-sm font-normal text-slate-500">/{k.totalSessionsMarked ?? 0}</span>
            </p>
            <p className="text-xs text-slate-500 mt-1">Present + Late combined</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">Attendance Rate</p>
            <p className="text-2xl font-bold text-emerald-700 mt-2 tabular-nums font-mono">
              {k.attendanceRate ?? 0}%
            </p>
            <p className="text-xs text-slate-500 mt-1">
              {k.presentCount} Present · {k.lateCount} Late · {k.absentCount} Absent
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">Explore Programs</p>
              <p className="text-sm font-semibold text-slate-900 mt-1.5">Find your next skill cohort</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('workshops')}
              className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:text-blue-800"
            >
              Browse Workshops <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Your Upcoming Enrolled Workshops</h2>
              <p className="text-xs text-slate-500 mt-0.5">Scheduled sessions and venue details</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('attendance')}
              className="text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap"
            >
              View Attendance History
            </button>
          </div>
          {stats.upcomingWorkshops.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm text-slate-600">You are not enrolled in any active or upcoming workshops yet.</p>
              <button
                type="button"
                onClick={() => onNavigate('workshops')}
                className="mt-3 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg"
              >
                Browse Open Workshops
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {stats.upcomingWorkshops.map((w) => (
                <div key={w.id} className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
                      <span className="font-medium text-slate-700">{w.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-emerald-700 font-medium">{w.status}</span>
                    </div>
                    <p className="text-sm font-semibold text-slate-900">{w.title}</p>
                    <div className="flex flex-wrap items-center gap-3 mt-1 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1 tabular-nums font-mono">
                        <Calendar className="w-3.5 h-3.5" /> {w.scheduleDate}
                      </span>
                      <span className="inline-flex items-center gap-1 tabular-nums font-mono">
                        <Clock className="w-3.5 h-3.5" /> {w.startTime}–{w.endTime}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5" /> {w.location}
                      </span>
                    </div>
                  </div>
                  <span className="text-xs text-slate-600 shrink-0">
                    Trainer: <span className="font-medium text-slate-900">{w.trainerName || 'TBA'}</span>
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  const k = stats.kpis;
  const chartWorkshops = stats.workshopChartStats || [];
  const trendData = stats.attendanceTrend || [];
  const recentRegs = stats.recentRegistrations || [];

  return (
    <div className="space-y-6">
      {/* 4-column KPI strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Total Participants</p>
          <p className="text-2xl font-bold text-slate-900 mt-2 tabular-nums font-mono">
            {k.totalParticipants ?? 0}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {user.role === 'trainer' ? 'Enrolled in your cohorts' : 'Registered community learners'}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Total Workshops</p>
          <p className="text-2xl font-bold text-slate-900 mt-2 tabular-nums font-mono">
            {k.totalWorkshops ?? 0}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            <span className="tabular-nums font-mono">{k.upcomingWorkshops ?? 0}</span> upcoming scheduled
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Active Workshops</p>
          <p className="text-2xl font-bold text-blue-700 mt-2 tabular-nums font-mono">
            {k.activeWorkshops ?? 0}
          </p>
          <p className="text-xs text-slate-500 mt-1">Currently running sessions</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Total Attendance Rate</p>
          <p className="text-2xl font-bold text-emerald-700 mt-2 tabular-nums font-mono">
            {k.overallAttendanceRate ?? 0}%
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {k.totalAttendanceRecords ?? 0} logs · {k.presentCount}P / {k.lateCount}L / {k.absentCount}A
          </p>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Workshop Enrollment vs. Capacity</h2>
              <p className="text-xs text-slate-500 mt-0.5">Confirmed seats filled per program</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('workshops')}
              className="text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap"
            >
              Manage Workshops
            </button>
          </div>
          <div className="h-64 w-full">
            {chartWorkshops.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-500">
                No workshop enrollment data yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartWorkshops} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} interval={0} angle={-12} textAnchor="end" height={48} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      borderColor: '#e2e8f0',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="enrolled" name="Enrolled" fill="#1d4ed8" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="capacity" name="Capacity" fill="#cbd5e1" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Session Attendance Trends</h2>
              <p className="text-xs text-slate-500 mt-0.5">Present, Late, and Absent counts by date</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('attendance')}
              className="text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap"
            >
              Mark Attendance
            </button>
          </div>
          <div className="h-64 w-full">
            {trendData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-500">
                No session attendance logs recorded yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748b' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      borderColor: '#e2e8f0',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Area type="monotone" dataKey="present" name="Present" stackId="1" stroke="#16a34a" fill="#dcfce7" />
                  <Area type="monotone" dataKey="late" name="Late" stackId="1" stroke="#d97706" fill="#fef3c7" />
                  <Area type="monotone" dataKey="absent" name="Absent" stackId="1" stroke="#dc2626" fill="#fee2e2" />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Row: Upcoming Workshops & Recent Registrations */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Upcoming &amp; Active Workshops</h2>
            <button
              type="button"
              onClick={() => onNavigate('workshops')}
              className="text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap"
            >
              View All
            </button>
          </div>
          {stats.upcomingWorkshops.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">No upcoming workshops scheduled.</div>
          ) : (
            <div className="divide-y divide-slate-100">
              {stats.upcomingWorkshops.map((w) => (
                <div key={w.id} className="px-5 py-3.5 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">{w.title}</p>
                    <p className="text-xs text-slate-500 mt-0.5 truncate">
                      {w.category} · <span className="font-mono tabular-nums">{w.scheduleDate}</span> · {w.location}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs font-semibold text-slate-900 tabular-nums font-mono">
                      {w.enrolledCount ?? 0}/{w.capacity ?? 0}
                    </p>
                    <p className="text-xs text-slate-500">{w.status}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Recent Registrations</h2>
            <button
              type="button"
              onClick={() => onNavigate('participants')}
              className="text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap"
            >
              Participant Directory
            </button>
          </div>
          {recentRegs.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">No registrations recorded yet.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-medium text-slate-500 bg-slate-50/70">
                    <th className="py-2.5 px-4">Participant</th>
                    <th className="py-2.5 px-4">Workshop</th>
                    <th className="py-2.5 px-4 text-right">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {recentRegs.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50">
                      <td className="py-2.5 px-4">
                        <p className="font-medium text-slate-900">{r.participantName}</p>
                        <p className="text-slate-500">{r.participantEmail}</p>
                      </td>
                      <td className="py-2.5 px-4 text-slate-700">
                        <p className="font-medium text-slate-800 line-clamp-1">{r.workshopTitle}</p>
                        <p className="text-slate-500">{r.category}</p>
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-500 whitespace-nowrap">
                        {r.registeredAt.slice(0, 10)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
