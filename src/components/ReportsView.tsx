import { useCallback, useEffect, useState } from 'react';
import { Download, FileSpreadsheet, FileText } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { exportReportsCsv, exportReportsPdf } from '../lib/exports';
import type { WorkshopReport } from '../types';

interface ReportsViewProps {
  token: string;
  onNotify: (type: 'success' | 'error' | 'info', title: string, description?: string) => void;
}

export function ReportsView({ token, onNotify }: ReportsViewProps) {
  const [reports, setReports] = useState<WorkshopReport[]>([]);
  const [selectedWorkshopId, setSelectedWorkshopId] = useState<string>('All');
  const [loading, setLoading] = useState(true);

  const loadReports = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiFetch<{ reports: WorkshopReport[] }>('/api/reports/workshops', {}, token);
      setReports(data.reports);
    } catch (err) {
      onNotify('error', 'Reports Error', err instanceof Error ? err.message : 'Unable to load reports.');
    } finally {
      setLoading(false);
    }
  }, [token, onNotify]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const filteredReports =
    selectedWorkshopId === 'All'
      ? reports
      : reports.filter((r) => String(r.id) === selectedWorkshopId);

  function handleDownloadCsv() {
    if (filteredReports.length === 0) return;
    exportReportsCsv(
      filteredReports,
      selectedWorkshopId === 'All'
        ? 'civiccraft-all-workshops-report.csv'
        : `civiccraft-workshop-${selectedWorkshopId}-report.csv`
    );
    onNotify('success', 'CSV Report Downloaded', 'Spreadsheet saved with workshop-wise participant attendance.');
  }

  function handleDownloadPdf() {
    if (filteredReports.length === 0) return;
    exportReportsPdf(
      filteredReports,
      selectedWorkshopId === 'All'
        ? 'civiccraft-all-workshops-report.pdf'
        : `civiccraft-workshop-${selectedWorkshopId}-report.pdf`
    );
    onNotify('success', 'PDF Report Downloaded', 'Formatted attendance summary and rosters exported.');
  }

  const totalEnrolled = filteredReports.reduce((sum, r) => sum + r.enrolledCount, 0);
  const totalMarked = filteredReports.reduce((sum, r) => sum + r.totalMarked, 0);
  const totalPresentLate = filteredReports.reduce((sum, r) => sum + r.presentCount + r.lateCount, 0);
  const overallRate = totalMarked > 0 ? Math.round((totalPresentLate / totalMarked) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Report Controls & Export Actions */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <label className="text-xs font-medium text-slate-600">Scope:</label>
          <select
            value={selectedWorkshopId}
            onChange={(e) => setSelectedWorkshopId(e.target.value)}
            className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            <option value="All">All Workshops ({reports.length})</option>
            {reports.map((r) => (
              <option key={r.id} value={r.id}>
                {r.title}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleDownloadCsv}
            disabled={filteredReports.length === 0}
            className="px-4 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-50 rounded-lg inline-flex items-center gap-2 whitespace-nowrap"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
            Download CSV
          </button>
          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={filteredReports.length === 0}
            className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 rounded-lg inline-flex items-center gap-2 whitespace-nowrap"
          >
            <FileText className="w-4 h-4" />
            Download PDF
          </button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Workshops in Report</p>
          <p className="text-2xl font-bold text-slate-900 mt-1.5 font-mono tabular-nums">
            {filteredReports.length}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Total Confirmed Enrollments</p>
          <p className="text-2xl font-bold text-slate-900 mt-1.5 font-mono tabular-nums">
            {totalEnrolled}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Aggregate Attendance Rate</p>
          <p className="text-2xl font-bold text-emerald-700 mt-1.5 font-mono tabular-nums">
            {overallRate}%
          </p>
        </div>
      </div>

      {/* Workshop-Wise Reports */}
      {loading ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-xs text-slate-500">
          Compiling workshop reports…
        </div>
      ) : filteredReports.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-xs text-slate-500">
          No workshop data available for export.
        </div>
      ) : (
        <div className="space-y-6">
          {filteredReports.map((w) => (
            <section key={w.id} className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/70">
                <div>
                  <div className="flex items-center gap-2 text-xs text-slate-500 mb-0.5">
                    <span className="font-medium text-slate-700">{w.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{w.scheduleDate}</span>
                    <span aria-hidden="true">·</span>
                    <span>Trainer: {w.trainerName || 'Unassigned'}</span>
                  </div>
                  <h3 className="text-base font-semibold text-slate-900">{w.title}</h3>
                </div>

                <div className="flex items-center gap-5 text-xs">
                  <div>
                    <span className="text-slate-500">Seats: </span>
                    <span className="font-mono tabular-nums font-semibold text-slate-900">
                      {w.enrolledCount}/{w.capacity} ({w.fillRate}%)
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500">Sessions Logged: </span>
                    <span className="font-mono tabular-nums font-semibold text-slate-900">
                      {w.sessionsLogged}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500">Attendance: </span>
                    <span className="font-mono tabular-nums font-semibold text-emerald-700">
                      {w.attendanceRate}%
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => exportReportsCsv([w], `workshop-${w.id}-roster.csv`)}
                    className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md inline-flex items-center gap-1"
                  >
                    <Download className="w-3.5 h-3.5" />
                    CSV
                  </button>
                </div>
              </div>

              {w.participants.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500">
                  No participants enrolled in this workshop.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500 font-medium">
                        <th className="py-2.5 px-4">Participant</th>
                        <th className="py-2.5 px-4">Neighborhood</th>
                        <th className="py-2.5 px-4 text-right">Present</th>
                        <th className="py-2.5 px-4 text-right">Late</th>
                        <th className="py-2.5 px-4 text-right">Absent</th>
                        <th className="py-2.5 px-4 text-right">Total Marked</th>
                        <th className="py-2.5 px-4 text-right">Attendance %</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {w.participants.map((p) => (
                        <tr key={p.participantId} className="hover:bg-slate-50">
                          <td className="py-2.5 px-4">
                            <p className="font-medium text-slate-900">{p.name}</p>
                            <p className="text-slate-500">{p.email}</p>
                          </td>
                          <td className="py-2.5 px-4 text-slate-600">{p.neighborhood || '—'}</td>
                          <td className="py-2.5 px-4 text-right font-mono tabular-nums text-emerald-700">
                            {p.presentCount}
                          </td>
                          <td className="py-2.5 px-4 text-right font-mono tabular-nums text-amber-700">
                            {p.lateCount}
                          </td>
                          <td className="py-2.5 px-4 text-right font-mono tabular-nums text-red-700">
                            {p.absentCount}
                          </td>
                          <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-700">
                            {p.totalMarked}
                          </td>
                          <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                            {p.totalMarked > 0 ? `${p.attendanceRate}%` : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
