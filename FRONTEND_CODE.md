# CivicCraft Commons — Complete Frontend Source Code

Includes HTML entry point, Tailwind CSS configuration, TypeScript types, API client, CSV/PDF report exporters, main app shell, and all UI components.

---

## `index.html`

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>CivicCraft Commons — Community Workshop & Attendance Tracker</title>
    <meta name="description" content="Community skill-building workshop registration, capacity management, and attendance tracking platform for administrators, trainers, and participants." />
    <meta property="og:title" content="CivicCraft Commons — Community Workshop & Attendance Tracker" />
    <meta property="og:description" content="Register participants, manage community workshops, mark attendance, and export verified analytics reports." />
    <meta property="og:type" content="website" />
    <meta name="twitter:card" content="summary_large_image" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link
      href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,400..700;1,9..40,400..700&family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@500;600;700&display=swap"
      rel="stylesheet"
    />
  </head>
  <body class="bg-slate-50 text-slate-900 antialiased selection:bg-blue-100 selection:text-blue-900">
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

---

## `src/index.css`

```css
@import "tailwindcss";

@layer base {
  :root {
    --font-display: "Plus Jakarta Sans", system-ui, -apple-system, sans-serif;
    --font-sans: "DM Sans", system-ui, -apple-system, sans-serif;
    --font-mono: "JetBrains Mono", ui-monospace, SFMono-Regular, monospace;
  }

  body {
    font-family: var(--font-sans);
    background-color: #f8fafc;
    color: #0f172a;
  }

  h1, h2, h3, h4, .font-display {
    font-family: var(--font-display);
  }

  .font-mono, .tabular-nums {
    font-variant-numeric: tabular-nums;
  }
}

@media (prefers-reduced-motion: reduce) {
  *, ::before, ::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```

---

## `src/main.tsx`

```tsx
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(<App />);
```

---

## `src/types.ts`

```ts
export type UserRole = 'admin' | 'trainer' | 'participant';

export type WorkshopCategory =
  | 'Tailoring'
  | 'Computer Usage'
  | 'First Aid'
  | 'Communication Skills'
  | 'Entrepreneurship'
  | 'Other';

export type WorkshopStatus = 'Active' | 'Upcoming' | 'Completed' | 'Cancelled';
export type AttendanceStatus = 'Present' | 'Absent' | 'Late';

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  trainerId?: number | null;
  participantId?: number | null;
}

export interface AuthStatus {
  adminClaimed: boolean;
  hasEnvAdminPasscode: boolean;
  adminEmail: string;
  demoTrainerEmail: string | null;
  demoParticipantEmail: string | null;
}

export interface Workshop {
  id: number;
  title: string;
  category: WorkshopCategory;
  description: string;
  trainerId: number | null;
  trainerName: string | null;
  trainerSpecialty: string | null;
  location: string;
  scheduleDate: string;
  startTime: string;
  endTime: string;
  totalSessions: number;
  capacity: number;
  status: WorkshopStatus;
  imageUrl: string;
  enrolledCount: number;
  attendanceRate: number | null;
  isEnrolled?: boolean;
}

export interface Trainer {
  id: number;
  userId: number;
  name: string;
  email: string;
  specialty: string;
  bio: string;
  phone: string;
  workshopCount: number;
  activeParticipants: number;
}

export interface Participant {
  id: number;
  userId: number;
  name: string;
  email: string;
  phone: string;
  neighborhood: string;
  skillInterest: string;
  emergencyContact: string;
  createdAt: string;
  enrolledCount: number;
  enrolledWorkshops: string | null;
  totalMarked: number;
  presentCount: number;
  lateCount: number;
  absentCount: number;
  attendanceRate: number;
}

export interface Registration {
  id: number;
  workshopId: number;
  participantId: number;
  status: 'Confirmed' | 'Cancelled';
  registeredAt: string;
  workshopTitle: string;
  category: WorkshopCategory;
  location: string;
  scheduleDate: string;
  startTime: string;
  endTime: string;
  workshopStatus: WorkshopStatus;
  capacity: number;
  trainerName: string | null;
  participantName: string;
  participantEmail: string;
  attendanceRate: number;
}

export interface AttendanceRecord {
  id: number;
  workshopId: number;
  workshopTitle: string;
  category: WorkshopCategory;
  participantId: number;
  participantName: string;
  participantEmail: string;
  sessionDate: string;
  status: AttendanceStatus;
  notes: string;
  markedAt: string;
}

export interface RosterMember {
  participantId: number;
  name: string;
  email: string;
  phone: string;
  neighborhood: string;
  currentStatus: AttendanceStatus | null;
  currentNotes: string | null;
  totalMarked: number;
  presentCount: number;
  lateCount: number;
  absentCount: number;
  attendanceRate: number;
}

export interface WorkshopReport {
  id: number;
  title: string;
  category: WorkshopCategory;
  location: string;
  scheduleDate: string;
  startTime: string;
  endTime: string;
  capacity: number;
  status: WorkshopStatus;
  trainerName: string | null;
  enrolledCount: number;
  fillRate: number;
  sessionsLogged: number;
  presentCount: number;
  lateCount: number;
  absentCount: number;
  totalMarked: number;
  attendanceRate: number;
  participants: Array<{
    participantId: number;
    name: string;
    email: string;
    phone: string;
    neighborhood: string;
    registeredAt: string;
    presentCount: number;
    lateCount: number;
    absentCount: number;
    totalMarked: number;
    attendanceRate: number;
  }>;
}

export interface DashboardStats {
  role: UserRole;
  kpis: {
    totalParticipants?: number;
    totalWorkshops?: number;
    activeWorkshops?: number;
    upcomingWorkshops?: number;
    totalAttendanceRecords?: number;
    overallAttendanceRate?: number;
    enrolledWorkshops?: number;
    sessionsAttended?: number;
    totalSessionsMarked?: number;
    attendanceRate?: number;
    presentCount: number;
    lateCount: number;
    absentCount: number;
  };
  recentRegistrations?: Array<{
    id: number;
    registeredAt: string;
    status: string;
    participantName: string;
    participantEmail: string;
    workshopId: number;
    workshopTitle: string;
    category: string;
  }>;
  upcomingWorkshops: Array<{
    id: number;
    title: string;
    category: string;
    location: string;
    scheduleDate: string;
    startTime: string;
    endTime: string;
    capacity?: number;
    enrolledCount?: number;
    status: string;
    trainerName: string | null;
  }>;
  workshopChartStats?: Array<{
    id: number;
    name: string;
    fullTitle: string;
    category: string;
    enrolled: number;
    capacity: number;
    attendanceRate: number;
  }>;
  attendanceTrend?: Array<{
    date: string;
    present: number;
    late: number;
    absent: number;
  }>;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  description?: string;
}
```

---

## `src/lib/api.ts`

```ts
export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
  token: string | null = null
): Promise<T> {
  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(path, {
    ...options,
    headers,
  });

  const text = await response.text();
  let data: unknown = {};
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { error: text };
    }
  }

  if (!response.ok) {
    const errMsg =
      typeof data === 'object' && data !== null && 'error' in data
        ? String((data as { error: unknown }).error)
        : `Request failed (${response.status})`;
    throw new ApiError(errMsg, response.status);
  }

  return data as T;
}
```

---

## `src/lib/exports.ts`

```ts
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { WorkshopReport } from '../types';

function escapeCsvCell(val: unknown): string {
  const str = val === null || val === undefined ? '' : String(val);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export function exportReportsCsv(reports: WorkshopReport[], filename = 'workshop-attendance-report.csv'): void {
  const headers = [
    'Workshop Title',
    'Category',
    'Trainer',
    'Schedule Date',
    'Location',
    'Status',
    'Participant Name',
    'Participant Email',
    'Neighborhood',
    'Present Sessions',
    'Late Sessions',
    'Absent Sessions',
    'Total Marked',
    'Attendance Rate (%)',
  ];

  const rows: string[][] = [];

  for (const w of reports) {
    if (w.participants.length === 0) {
      rows.push([
        w.title,
        w.category,
        w.trainerName || 'Unassigned',
        w.scheduleDate,
        w.location,
        w.status,
        'No participants enrolled',
        '',
        '',
        '0',
        '0',
        '0',
        '0',
        '0',
      ]);
      continue;
    }

    for (const p of w.participants) {
      rows.push([
        w.title,
        w.category,
        w.trainerName || 'Unassigned',
        w.scheduleDate,
        w.location,
        w.status,
        p.name,
        p.email,
        p.neighborhood || '-',
        String(p.presentCount),
        String(p.lateCount),
        String(p.absentCount),
        String(p.totalMarked),
        String(p.attendanceRate),
      ]);
    }
  }

  const csvLines = [headers.map(escapeCsvCell).join(','), ...rows.map((r) => r.map(escapeCsvCell).join(','))];
  const bom = '\uFEFF';
  const blob = new Blob([bom + csvLines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(blob, filename);
}

export function exportReportsPdf(reports: WorkshopReport[], filename = 'workshop-attendance-report.pdf'): void {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
  const generatedAt = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(15, 23, 42);
  doc.text('CivicCraft Commons — Workshop Participation & Attendance Report', 40, 42);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(71, 85, 105);
  doc.text(`Generated on ${generatedAt}  |  Total Workshops Included: ${reports.length}`, 40, 60);

  autoTable(doc, {
    startY: 76,
    head: [
      [
        'Workshop',
        'Category',
        'Trainer',
        'Date',
        'Enrolled / Cap',
        'Sessions',
        'Present',
        'Late',
        'Absent',
        'Attendance %',
      ],
    ],
    body: reports.map((r) => [
      r.title,
      r.category,
      r.trainerName || 'Unassigned',
      r.scheduleDate,
      `${r.enrolledCount} / ${r.capacity}`,
      String(r.sessionsLogged),
      String(r.presentCount),
      String(r.lateCount),
      String(r.absentCount),
      `${r.attendanceRate}%`,
    ]),
    styles: { fontSize: 8.5, cellPadding: 5 },
    headStyles: { fillColor: [29, 78, 216], textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [248, 250, 252] },
  });

  for (const w of reports) {
    if (w.participants.length === 0) continue;
    doc.addPage();
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(15, 23, 42);
    doc.text(`${w.title} (${w.category})`, 40, 42);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(71, 85, 105);
    doc.text(
      `Trainer: ${w.trainerName || 'Unassigned'}  |  Location: ${w.location}  |  Enrolled: ${w.enrolledCount}/${w.capacity}  |  Overall Attendance: ${w.attendanceRate}%`,
      40,
      58
    );

    autoTable(doc, {
      startY: 74,
      head: [['Participant', 'Email', 'Neighborhood', 'Present', 'Late', 'Absent', 'Marked', 'Rate']],
      body: w.participants.map((p) => [
        p.name,
        p.email,
        p.neighborhood || '-',
        String(p.presentCount),
        String(p.lateCount),
        String(p.absentCount),
        String(p.totalMarked),
        `${p.attendanceRate}%`,
      ]),
      styles: { fontSize: 8.5, cellPadding: 5 },
      headStyles: { fillColor: [30, 41, 59], textColor: 255, fontStyle: 'bold' },
      alternateRowStyles: { fillColor: [248, 250, 252] },
    });
  }

  doc.save(filename);
}
```

---

## `src/App.tsx`

```tsx
import { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  CalendarCheck,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  UserCircle,
  Users,
  X,
} from 'lucide-react';
import { AttendanceView } from './components/AttendanceView';
import { DashboardOverview } from './components/DashboardOverview';
import { ParticipantsView } from './components/ParticipantsView';
import { ProfileView } from './components/ProfileView';
import { PublicPortal } from './components/PublicPortal';
import { ReportsView } from './components/ReportsView';
import { ToastStack } from './components/ToastStack';
import { TrainersView } from './components/TrainersView';
import { WorkshopsView } from './components/WorkshopsView';
import { apiFetch } from './lib/api';
import type {
  AuthStatus,
  AuthUser,
  DashboardStats,
  Participant,
  ToastMessage,
  Trainer,
  Workshop,
} from './types';

type NavKey = 'overview' | 'workshops' | 'participants' | 'attendance' | 'reports' | 'trainers' | 'profile';

interface NavItem {
  key: NavKey;
  label: string;
  icon: typeof LayoutDashboard;
}

const ROLE_NAV: Record<AuthUser['role'], NavItem[]> = {
  admin: [
    { key: 'overview', label: 'Overview', icon: LayoutDashboard },
    { key: 'workshops', label: 'Workshops', icon: BookOpen },
    { key: 'participants', label: 'Participants', icon: Users },
    { key: 'attendance', label: 'Attendance', icon: CalendarCheck },
    { key: 'reports', label: 'Reports', icon: BarChart3 },
    { key: 'trainers', label: 'Trainers', icon: GraduationCap },
    { key: 'profile', label: 'Profile', icon: UserCircle },
  ],
  trainer: [
    { key: 'overview', label: 'Overview', icon: LayoutDashboard },
    { key: 'workshops', label: 'My Workshops', icon: BookOpen },
    { key: 'participants', label: 'Participants', icon: Users },
    { key: 'attendance', label: 'Attendance', icon: CalendarCheck },
    { key: 'reports', label: 'Reports', icon: BarChart3 },
    { key: 'profile', label: 'Profile', icon: UserCircle },
  ],
  participant: [
    { key: 'overview', label: 'Overview', icon: LayoutDashboard },
    { key: 'workshops', label: 'Browse Workshops', icon: BookOpen },
    { key: 'attendance', label: 'My Attendance', icon: CalendarCheck },
    { key: 'profile', label: 'My Profile', icon: UserCircle },
  ],
};

export default function App() {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authStatus, setAuthStatus] = useState<AuthStatus | null>(null);

  const [activeNav, setActiveNav] = useState<NavKey>('overview');
  const [attendanceWorkshopId, setAttendanceWorkshopId] = useState<number | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [workshops, setWorkshops] = useState<Workshop[]>([]);
  const [trainers, setTrainers] = useState<Trainer[]>([]);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loadingPublic, setLoadingPublic] = useState(true);
  const [loadingWorkspace, setLoadingWorkspace] = useState(false);

  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (type: ToastMessage['type'], title: string, description?: string) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, type, title, description }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4500);
    },
    []
  );

  const loadPublicData = useCallback(async () => {
    setLoadingPublic(true);
    try {
      const [statusRes, workshopsRes] = await Promise.all([
        apiFetch<AuthStatus>('/api/auth/status'),
        apiFetch<{ workshops: Workshop[] }>('/api/workshops'),
      ]);
      setAuthStatus(statusRes);
      setWorkshops(workshopsRes.workshops);
    } catch (err) {
      notify('error', 'Connection Error', err instanceof Error ? err.message : 'Unable to reach server.');
    } finally {
      setLoadingPublic(false);
    }
  }, [notify]);

  const loadWorkspaceData = useCallback(async () => {
    if (!token || !user) return;
    setLoadingWorkspace(true);
    try {
      const requests: Array<Promise<unknown>> = [
        apiFetch<{ workshops: Workshop[] }>('/api/workshops', {}, token),
        apiFetch<DashboardStats>('/api/dashboard/stats', {}, token),
      ];

      if (user.role === 'admin' || user.role === 'trainer') {
        requests.push(apiFetch<{ trainers: Trainer[] }>('/api/trainers', {}, token));
        requests.push(apiFetch<{ participants: Participant[] }>('/api/participants', {}, token));
      }

      const results = await Promise.all(requests);
      const wRes = results[0] as { workshops: Workshop[] };
      const sRes = results[1] as DashboardStats;
      setWorkshops(wRes.workshops);
      setStats(sRes);

      if (user.role === 'admin' || user.role === 'trainer') {
        const tRes = results[2] as { trainers: Trainer[] };
        const pRes = results[3] as { participants: Participant[] };
        setTrainers(tRes.trainers);
        setParticipants(pRes.participants);
      } else {
        setTrainers([]);
        setParticipants([]);
      }
    } catch (err) {
      notify('error', 'Sync Error', err instanceof Error ? err.message : 'Unable to refresh workspace.');
    } finally {
      setLoadingWorkspace(false);
    }
  }, [token, user, notify]);

  useEffect(() => {
    loadPublicData();
  }, [loadPublicData]);

  useEffect(() => {
    if (token && user) {
      loadWorkspaceData();
    }
  }, [token, user, loadWorkspaceData]);

  function handleAuthenticated(nextToken: string, nextUser: AuthUser, notice?: string) {
    setToken(nextToken);
    setUser(nextUser);
    setActiveNav('overview');
    setAttendanceWorkshopId(null);
    if (notice) {
      notify('success', 'Welcome to CivicCraft', notice);
    }
  }

  function handleSignOut() {
    setToken(null);
    setUser(null);
    setStats(null);
    setTrainers([]);
    setParticipants([]);
    setActiveNav('overview');
    setMobileMenuOpen(false);
    loadPublicData();
    notify('info', 'Signed Out', 'You have been signed out safely.');
  }

  function handleNavigateAttendance(workshopId: number) {
    setAttendanceWorkshopId(workshopId);
    setActiveNav('attendance');
    setMobileMenuOpen(false);
  }

  if (!token || !user) {
    return (
      <>
        <PublicPortal
          authStatus={authStatus}
          workshops={workshops}
          loadingWorkshops={loadingPublic}
          onAuthenticated={handleAuthenticated}
          onNotify={notify}
        />
        <ToastStack toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  const navItems = ROLE_NAV[user.role];
  const currentNavItem = navItems.find((n) => n.key === activeNav) || navItems[0];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-white border-r border-slate-200 z-30">
        <div className="h-16 px-5 border-b border-slate-200 flex items-center">
          <span className="text-base font-bold tracking-tight text-slate-900 font-display whitespace-nowrap">
            CivicCraft Commons
          </span>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Workspace navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeNav === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  setActiveNav(item.key);
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-blue-50 text-blue-800'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-blue-700' : 'text-slate-400'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200">
          <div className="mb-3">
            <p className="text-xs font-semibold text-slate-900 truncate">{user.name}</p>
            <p className="text-xs text-slate-500 truncate">{user.email}</p>
            <p className="text-xs font-medium text-blue-700 capitalize mt-0.5">{user.role} Portal</p>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            className="w-full px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg inline-flex items-center justify-center gap-2 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-64 max-w-[80vw] bg-white h-full flex flex-col border-r border-slate-200 z-10">
            <div className="h-16 px-5 border-b border-slate-200 flex items-center justify-between">
              <span className="text-base font-bold text-slate-900 font-display">CivicCraft Commons</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation"
                className="p-1.5 text-slate-500 hover:text-slate-900"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <nav className="flex-1 px-3 py-4 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeNav === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      setActiveNav(item.key);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg ${
                      isActive ? 'bg-blue-50 text-blue-800' : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-slate-200">
              <button
                type="button"
                onClick={handleSignOut}
                className="w-full px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg inline-flex items-center justify-center gap-2"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 h-16 bg-white/95 backdrop-blur border-b border-slate-200 px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 rounded-lg"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-400 hidden sm:inline">CivicCraft</span>
              <span className="text-slate-300 hidden sm:inline">/</span>
              <h1 className="font-semibold text-slate-900 truncate">{currentNavItem.label}</h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden sm:inline text-xs text-slate-500">
              {user.name} · <span className="capitalize">{user.role}</span>
            </span>
            <button
              type="button"
              onClick={handleSignOut}
              className="lg:hidden px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-300 rounded-lg"
            >
              Sign Out
            </button>
          </div>
        </header>

        <main className="flex-1 p-6 max-w-[1360px] w-full mx-auto">
          {activeNav === 'overview' && (
            <DashboardOverview
              user={user}
              stats={stats}
              loading={loadingWorkspace}
              onNavigate={(tab) => setActiveNav(tab as NavKey)}
            />
          )}

          {activeNav === 'workshops' && (
            <WorkshopsView
              token={token}
              user={user}
              workshops={workshops}
              trainers={trainers}
              participants={participants}
              loading={loadingWorkspace}
              onRefresh={loadWorkspaceData}
              onNavigateAttendance={handleNavigateAttendance}
              onNotify={notify}
            />
          )}

          {activeNav === 'participants' && (user.role === 'admin' || user.role === 'trainer') && (
            <ParticipantsView
              token={token}
              user={user}
              participants={participants}
              workshops={workshops}
              loading={loadingWorkspace}
              onRefresh={loadWorkspaceData}
              onNotify={notify}
            />
          )}

          {activeNav === 'attendance' && (
            <AttendanceView
              token={token}
              user={user}
              workshops={workshops}
              initialWorkshopId={attendanceWorkshopId}
              onRefreshParent={loadWorkspaceData}
              onNotify={notify}
            />
          )}

          {activeNav === 'reports' && (user.role === 'admin' || user.role === 'trainer') && (
            <ReportsView token={token} onNotify={notify} />
          )}

          {activeNav === 'trainers' && user.role === 'admin' && (
            <TrainersView
              token={token}
              trainers={trainers}
              loading={loadingWorkspace}
              onRefresh={loadWorkspaceData}
              onNotify={notify}
            />
          )}

          {activeNav === 'profile' && (
            <ProfileView
              token={token}
              user={user}
              onUserUpdated={(updated) => setUser(updated)}
              onNotify={notify}
            />
          )}
        </main>
      </div>

      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
```

---

## `src/components/ToastStack.tsx`

```tsx
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import type { ToastMessage } from '../types';

interface ToastStackProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export function ToastStack({ toasts, onDismiss }: ToastStackProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none"
    >
      {toasts.map((toast) => {
        const isSuccess = toast.type === 'success';
        const isError = toast.type === 'error';
        return (
          <div
            key={toast.id}
            role="status"
            className="pointer-events-auto bg-white border border-slate-200 rounded-lg shadow-md px-4 py-3 flex items-start gap-3 transition-all duration-150"
          >
            {isSuccess ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            ) : isError ? (
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            ) : (
              <Info className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
            )}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-slate-900">{toast.title}</p>
              {toast.description && (
                <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{toast.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss notification"
              className="text-slate-400 hover:text-slate-700 p-1 rounded transition-colors shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
```

---

## `src/components/WorkshopImage.tsx`

```tsx
import { useState } from 'react';
import { BookOpen } from 'lucide-react';
import type { WorkshopCategory } from '../types';

interface WorkshopImageProps {
  src: string;
  title: string;
  category: WorkshopCategory | string;
  className?: string;
}

export function WorkshopImage({ src, title, category, className = 'w-full h-44 object-cover' }: WorkshopImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`bg-slate-100 border-b border-slate-200 flex flex-col items-center justify-center px-4 text-center ${className}`}
      >
        <BookOpen className="w-6 h-6 text-slate-400 mb-1.5" />
        <span className="text-xs font-medium text-slate-600 line-clamp-1">{category}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={`${title} community workshop`}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
```

---

## `src/components/PublicPortal.tsx`

```tsx
import { useEffect, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  MapPin,
  Search,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import type { AuthStatus, AuthUser, Workshop, WorkshopCategory } from '../types';
import { WorkshopImage } from './WorkshopImage';

interface PublicPortalProps {
  authStatus: AuthStatus | null;
  workshops: Workshop[];
  loadingWorkshops: boolean;
  onAuthenticated: (token: string, user: AuthUser, notice?: string) => void;
  onNotify: (type: 'success' | 'error' | 'info', title: string, description?: string) => void;
}

type AuthTab = 'claim-admin' | 'login' | 'register';

const CATEGORIES: Array<'All' | WorkshopCategory> = [
  'All',
  'Tailoring',
  'Computer Usage',
  'First Aid',
  'Communication Skills',
  'Entrepreneurship',
  'Other',
];

export function PublicPortal({
  authStatus,
  workshops,
  loadingWorkshops,
  onAuthenticated,
  onNotify,
}: PublicPortalProps) {
  const needsAdminClaim = Boolean(authStatus && !authStatus.adminClaimed);
  const [activeTab, setActiveTab] = useState<AuthTab>(needsAdminClaim ? 'claim-admin' : 'login');

  useEffect(() => {
    if (authStatus && !authStatus.adminClaimed) {
      setActiveTab('claim-admin');
    } else if (authStatus && authStatus.adminClaimed && activeTab === 'claim-admin') {
      setActiveTab('login');
    }
  }, [authStatus, activeTab]);

  // Catalog filter state
  const [selectedCategory, setSelectedCategory] = useState<'All' | WorkshopCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');

  // Claim Admin form
  const [adminName, setAdminName] = useState('Community Admin');
  const [adminEmail, setAdminEmail] = useState('admin@civiccraft.org');
  const [adminPassword, setAdminPassword] = useState('');
  const [initDemoLogins, setInitDemoLogins] = useState(true);

  // Login form
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Register form
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regNeighborhood, setRegNeighborhood] = useState('');
  const [regSkillInterest, setRegSkillInterest] = useState('Tailoring');
  const [regEmergencyContact, setRegEmergencyContact] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [pendingWorkshopTitle, setPendingWorkshopTitle] = useState<string | null>(null);

  const filteredWorkshops = workshops.filter((w) => {
    const matchesCategory = selectedCategory === 'All' || w.category === selectedCategory;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      w.title.toLowerCase().includes(q) ||
      w.category.toLowerCase().includes(q) ||
      w.location.toLowerCase().includes(q);
    return matchesCategory && matchesSearch;
  });

  const totalSeats = workshops.reduce((acc, w) => acc + w.capacity, 0);
  const totalEnrolled = workshops.reduce((acc, w) => acc + w.enrolledCount, 0);
  const activeCount = workshops.filter((w) => w.status === 'Active' || w.status === 'Upcoming').length;

  async function handleClaimAdmin(e: FormEvent) {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);
    try {
      const res = await apiFetch<{ token: string; user: AuthUser }>('/api/auth/bootstrap-admin', {
        method: 'POST',
        body: JSON.stringify({
          name: adminName,
          email: adminEmail,
          password: adminPassword,
          initializeDemoLogins: initDemoLogins,
        }),
      });
      onAuthenticated(
        res.token,
        res.user,
        initDemoLogins
          ? 'Administrator account claimed. Demo trainer & participant logins are also active with your password.'
          : 'Administrator account claimed successfully.'
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to initialize administrator account.';
      setFormError(msg);
      onNotify('error', 'Setup Failed', msg);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);
    try {
      const res = await apiFetch<{ token: string; user: AuthUser }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          email: loginEmail,
          password: loginPassword,
        }),
      });
      onAuthenticated(res.token, res.user, `Signed in as ${res.user.name}.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign in failed.';
      setFormError(msg);
      onNotify('error', 'Sign In Failed', msg);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRegister(e: FormEvent) {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);
    try {
      const res = await apiFetch<{ token: string; user: AuthUser }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          name: regName,
          email: regEmail,
          password: regPassword,
          phone: regPhone,
          neighborhood: regNeighborhood,
          skillInterest: regSkillInterest,
          emergencyContact: regEmergencyContact,
        }),
      });
      onAuthenticated(
        res.token,
        res.user,
        'Participant profile created! You can now enroll in open workshops.'
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Registration failed.';
      setFormError(msg);
      onNotify('error', 'Registration Failed', msg);
    } finally {
      setSubmitting(false);
    }
  }

  function handleSelectWorkshopAction(workshopTitle: string) {
    setPendingWorkshopTitle(workshopTitle);
    setActiveTab(needsAdminClaim ? 'claim-admin' : 'register');
    setFormError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function fillQuickEmail(email: string) {
    setActiveTab('login');
    setLoginEmail(email);
    setFormError('');
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-[1320px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 font-display"
          >
            CivicCraft Commons
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <a
              href="#catalog"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Workshops
            </a>
            <a
              href="#programs"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Skill Tracks
            </a>
            <a
              href="#workflow"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              How It Works
            </a>
            <button
              type="button"
              onClick={() => {
                setActiveTab('login');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Sign In
            </button>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => {
                setActiveTab(needsAdminClaim ? 'claim-admin' : 'register');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              {needsAdminClaim ? 'Claim Admin' : 'Register Now'}
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Hero + Auth Split */}
        <section className="max-w-[1320px] mx-auto px-6 pt-10 pb-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            {/* Left Overview Column */}
            <div className="lg:col-span-7 flex flex-col justify-between bg-white border border-slate-200 rounded-xl p-8">
              <div>
                <p className="text-xs font-medium text-blue-700 tracking-wide mb-3">
                  Community Skill-Building Platform
                </p>
                <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 leading-tight [text-wrap:balance]">
                  Register participants, coordinate trainers, and track workshop attendance in one place.
                </h1>
                <p className="mt-4 text-base text-slate-600 leading-relaxed max-w-2xl">
                  Built for neighborhood training centers running hands-on programs in Tailoring, Computer Usage,
                  First Aid, Communication Skills, and Entrepreneurship. Prevent duplicate enrollments, enforce
                  seat capacities, and export verified CSV and PDF attendance reports.
                </p>
              </div>

              {/* Claim-to-Proof Adjacency: Live Program Metrics */}
              <div className="mt-8 pt-6 border-t border-slate-200 grid grid-cols-3 gap-6">
                <div>
                  <p className="text-xs text-slate-500">Active &amp; Upcoming</p>
                  <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums font-mono">
                    {activeCount}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">Live community cohorts</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Seats Filled</p>
                  <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums font-mono">
                    {totalEnrolled}/{totalSeats}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">Verified enrollments</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Role Portals</p>
                  <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums font-mono">3</p>
                  <p className="text-xs text-slate-500 mt-0.5">Admin · Trainer · Learner</p>
                </div>
              </div>
            </div>

            {/* Right Auth / First-Run Setup Panel */}
            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 sm:p-7 flex flex-col justify-between">
              <div>
                {/* Segmented Tabs */}
                <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg mb-5">
                  {needsAdminClaim && (
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('claim-admin');
                        setFormError('');
                      }}
                      className={`flex-1 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                        activeTab === 'claim-admin'
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Admin Setup
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('login');
                      setFormError('');
                    }}
                    className={`flex-1 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                      activeTab === 'login'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('register');
                      setFormError('');
                    }}
                    className={`flex-1 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                      activeTab === 'register'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Participant Sign Up
                  </button>
                </div>

                {pendingWorkshopTitle && (
                  <div className="mb-4 p-3 rounded-lg bg-blue-50 border border-blue-200 text-xs text-blue-900">
                    Sign in or register as a participant to enroll in{' '}
                    <span className="font-semibold">{pendingWorkshopTitle}</span>.
                  </div>
                )}

                {formError && (
                  <div
                    role="alert"
                    className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800"
                  >
                    {formError}
                  </div>
                )}

                {activeTab === 'claim-admin' && needsAdminClaim && (
                  <form onSubmit={handleClaimAdmin} className="space-y-3.5">
                    <div>
                      <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
                        <ShieldCheck className="w-4 h-4 text-blue-700" />
                        First-Run Administrator Setup
                      </h2>
                      <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                        Choose a secure password to claim the Administrator workspace and unlock full workshop,
                        trainer, and report management.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">Admin Name</label>
                        <input
                          type="text"
                          required
                          value={adminName}
                          onChange={(e) => setAdminName(e.target.value)}
                          className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">Admin Email</label>
                        <input
                          type="email"
                          required
                          value={adminEmail}
                          onChange={(e) => setAdminEmail(e.target.value)}
                          className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Choose Password (min. 8 characters)
                      </label>
                      <input
                        type="password"
                        required
                        minLength={8}
                        placeholder="Enter a strong password"
                        value={adminPassword}
                        onChange={(e) => setAdminPassword(e.target.value)}
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>

                    <label className="flex items-start gap-2.5 text-xs text-slate-600 cursor-pointer pt-1">
                      <input
                        type="checkbox"
                        checked={initDemoLogins}
                        onChange={(e) => setInitDemoLogins(e.target.checked)}
                        className="mt-0.5 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
                      />
                      <span>
                        Also activate sample Trainer (<code>meera.trainer@civiccraft.org</code>) and Participant (
                        <code>ananya.participant@civiccraft.org</code>) logins using this same password for role testing.
                      </span>
                    </label>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg transition-colors flex items-center justify-center gap-2"
                    >
                      {submitting ? 'Setting Up Workspace…' : 'Claim Admin & Launch Dashboard'}
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </form>
                )}

                {activeTab === 'login' && (
                  <form onSubmit={handleLogin} className="space-y-3.5">
                    <div>
                      <h2 className="text-lg font-semibold text-slate-900">Sign In to CivicCraft</h2>
                      <p className="text-xs text-slate-600 mt-1">
                        Access your Administrator, Workshop Trainer, or Participant workspace.
                      </p>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Email Address</label>
                      <input
                        type="email"
                        required
                        placeholder="you@civiccraft.org"
                        value={loginEmail}
                        onChange={(e) => setLoginEmail(e.target.value)}
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Password</label>
                      <input
                        type="password"
                        required
                        placeholder="Enter your password"
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg transition-colors"
                    >
                      {submitting ? 'Signing In…' : 'Sign In'}
                    </button>

                    {authStatus?.adminClaimed && (
                      <div className="pt-3 border-t border-slate-200 space-y-1.5">
                        <p className="text-xs font-medium text-slate-500">Quick-fill account email:</p>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => fillQuickEmail(authStatus.adminEmail)}
                            className="text-xs px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-50 text-slate-700"
                          >
                            Admin ({authStatus.adminEmail})
                          </button>
                          {authStatus.demoTrainerEmail && (
                            <button
                              type="button"
                              onClick={() => fillQuickEmail(authStatus.demoTrainerEmail!)}
                              className="text-xs px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-50 text-slate-700"
                            >
                              Trainer
                            </button>
                          )}
                          {authStatus.demoParticipantEmail && (
                            <button
                              type="button"
                              onClick={() => fillQuickEmail(authStatus.demoParticipantEmail!)}
                              className="text-xs px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-50 text-slate-700"
                            >
                              Participant
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </form>
                )}

                {activeTab === 'register' && (
                  <form onSubmit={handleRegister} className="space-y-3">
                    <div>
                      <h2 className="text-lg font-semibold text-slate-900">Participant Registration</h2>
                      <p className="text-xs text-slate-600 mt-1">
                        Create your learner profile to enroll in workshops and track your attendance.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. Priya Nair"
                          value={regName}
                          onChange={(e) => setRegName(e.target.value)}
                          className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">Email</label>
                        <input
                          type="email"
                          required
                          placeholder="priya@example.org"
                          value={regEmail}
                          onChange={(e) => setRegEmail(e.target.value)}
                          className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">Phone</label>
                        <input
                          type="tel"
                          placeholder="+91 98000 00000"
                          value={regPhone}
                          onChange={(e) => setRegPhone(e.target.value)}
                          className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">Neighborhood</label>
                        <input
                          type="text"
                          placeholder="Ward / Locality"
                          value={regNeighborhood}
                          onChange={(e) => setRegNeighborhood(e.target.value)}
                          className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">Skill Track Interest</label>
                        <select
                          value={regSkillInterest}
                          onChange={(e) => setRegSkillInterest(e.target.value)}
                          className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                        >
                          <option value="Tailoring">Tailoring</option>
                          <option value="Computer Usage">Computer Usage</option>
                          <option value="First Aid">First Aid</option>
                          <option value="Communication Skills">Communication Skills</option>
                          <option value="Entrepreneurship">Entrepreneurship</option>
                          <option value="Other">Other</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">Emergency Contact</label>
                        <input
                          type="text"
                          placeholder="Name &amp; phone"
                          value={regEmergencyContact}
                          onChange={(e) => setRegEmergencyContact(e.target.value)}
                          className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Password (min. 8 characters)
                      </label>
                      <input
                        type="password"
                        required
                        minLength={8}
                        placeholder="Create password"
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg transition-colors"
                    >
                      {submitting ? 'Creating Account…' : 'Create Participant Account'}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Public Live Workshop Catalog */}
        <section id="catalog" className="max-w-[1320px] mx-auto px-6 py-10 border-t border-slate-200">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
            <div>
              <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Community Workshop Catalog</h2>
              <p className="text-sm text-slate-600 mt-1">
                Live schedules, trainers, and real-time seat availability across neighborhood programs.
              </p>
            </div>

            <div className="relative w-full md:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search workshops or venues…"
                className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          {/* Interactive Filter Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-2 mb-6">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  selectedCategory === cat
                    ? 'bg-slate-900 text-white'
                    : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {loadingWorkshops ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((n) => (
                <div key={n} className="bg-white border border-slate-200 rounded-xl h-80 animate-pulse" />
              ))}
            </div>
          ) : filteredWorkshops.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
              <p className="text-sm font-medium text-slate-900">No workshops match your current filter.</p>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('All');
                  setSearchQuery('');
                }}
                className="mt-3 px-4 py-2 text-xs font-medium text-blue-700 hover:text-blue-800 border border-slate-200 rounded-lg"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredWorkshops.map((w) => {
                const isFull = w.enrolledCount >= w.capacity;
                const isClosed = w.status === 'Completed' || w.status === 'Cancelled';
                return (
                  <article
                    key={w.id}
                    className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col justify-between"
                  >
                    <div>
                      <WorkshopImage src={w.imageUrl} title={w.title} category={w.category} />
                      <div className="p-5">
                        {/* Zero-pill metadata */}
                        <div className="flex items-center gap-2 text-xs text-slate-500 mb-2">
                          <span className="font-medium text-slate-700">{w.category}</span>
                          <span aria-hidden="true">·</span>
                          <span
                            className={
                              w.status === 'Active'
                                ? 'text-emerald-700 font-medium'
                                : w.status === 'Upcoming'
                                  ? 'text-blue-700 font-medium'
                                  : 'text-slate-600 font-medium'
                            }
                          >
                            {w.status}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums font-mono">{w.totalSessions} sessions</span>
                        </div>

                        <h3 className="text-base font-semibold text-slate-900 leading-snug">{w.title}</h3>
                        <p className="text-xs text-slate-600 mt-2 line-clamp-2 leading-relaxed">
                          {w.description}
                        </p>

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
                            <span className="tabular-nums">
                              {w.enrolledCount} / {w.capacity} enrolled
                              {w.trainerName ? ` · Trainer: ${w.trainerName}` : ''}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="px-5 py-3.5 border-t border-slate-100 flex items-center justify-between gap-3">
                      <span
                        className={`text-xs font-medium tabular-nums ${
                          isFull ? 'text-red-700' : 'text-emerald-700'
                        }`}
                      >
                        {isClosed
                          ? `${w.status}`
                          : isFull
                            ? 'Workshop Full'
                            : `${w.capacity - w.enrolledCount} seats open`}
                      </span>
                      <button
                        type="button"
                        disabled={isFull || isClosed}
                        onClick={() => handleSelectWorkshopAction(w.title)}
                        className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-500 transition-colors whitespace-nowrap"
                      >
                        {isClosed ? w.status : isFull ? 'Full' : 'Enroll'}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Skill Tracks & Role Overview */}
        <section id="programs" className="max-w-[1320px] mx-auto px-6 py-12 border-t border-slate-200">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8" id="workflow">
            <div>
              <h3 className="text-base font-semibold text-slate-900">01. Administrator Console</h3>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                Create and schedule community workshops, assign trainers, register participants, monitor seat
                capacities, and export CSV or PDF participation reports.
              </p>
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900">02. Workshop Trainer Roster</h3>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                Access assigned cohorts, verify registered participant lists, mark session attendance as Present,
                Late, or Absent, and review completion percentages.
              </p>
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900">03. Participant Self-Service</h3>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                Create a learner profile, browse open skill tracks, enroll with instant duplicate and capacity
                checks, and inspect personal session attendance history.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-[1320px] mx-auto px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>CivicCraft Commons · Community Skill-Building Workshop &amp; Attendance Tracker</span>
          </div>
          <span>Tailoring · Computer Usage · First Aid · Communication · Entrepreneurship</span>
        </div>
      </footer>
    </div>
  );
}
```

---

## `src/components/DashboardOverview.tsx`

```tsx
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
```

---

## `src/components/WorkshopsView.tsx`

```tsx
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
```

---

## `src/components/ParticipantsView.tsx`

```tsx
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
```

---

## `src/components/AttendanceView.tsx`

```tsx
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
```

---

## `src/components/ReportsView.tsx`

```tsx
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
```

---

## `src/components/TrainersView.tsx`

```tsx
import { useState, type FormEvent } from 'react';
import { Mail, Phone, Plus, Trash2, Users, X } from 'lucide-react';
import { apiFetch } from '../lib/api';
import type { Trainer } from '../types';

interface TrainersViewProps {
  token: string;
  trainers: Trainer[];
  loading: boolean;
  onRefresh: () => Promise<void>;
  onNotify: (type: 'success' | 'error' | 'info', title: string, description?: string) => void;
}

export function TrainersView({ token, trainers, loading, onRefresh, onNotify }: TrainersViewProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [specialty, setSpecialty] = useState('');
  const [phone, setPhone] = useState('');
  const [bio, setBio] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleCreateTrainer(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch(
        '/api/trainers',
        {
          method: 'POST',
          body: JSON.stringify({ name, email, password, specialty, phone, bio }),
        },
        token
      );
      onNotify('success', 'Trainer Added', `${name} can now sign in and manage assigned workshops.`);
      setModalOpen(false);
      setName('');
      setEmail('');
      setPassword('');
      setSpecialty('');
      setPhone('');
      setBio('');
      await onRefresh();
    } catch (err) {
      onNotify('error', 'Failed to Add Trainer', err instanceof Error ? err.message : 'Unable to save trainer.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteTrainer(t: Trainer) {
    try {
      await apiFetch(`/api/trainers/${t.id}`, { method: 'DELETE' }, token);
      onNotify('info', 'Trainer Removed', `${t.name} has been removed.`);
      await onRefresh();
    } catch (err) {
      onNotify('error', 'Delete Failed', err instanceof Error ? err.message : 'Unable to remove trainer.');
    }
  }

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Workshop Trainers</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage instructors assigned to community skill-building cohorts.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg inline-flex items-center gap-2 whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          Add Trainer
        </button>
      </div>

      {loading ? (
        <div className="p-8 text-center text-xs text-slate-500">Loading trainers…</div>
      ) : trainers.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-xs text-slate-500">
          No trainers added yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {trainers.map((t) => (
            <div key={t.id} className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-base font-semibold text-slate-900">{t.name}</h3>
                    <p className="text-xs font-medium text-blue-700 mt-0.5">{t.specialty}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteTrainer(t)}
                    aria-label={`Remove ${t.name}`}
                    className="p-1.5 text-slate-400 hover:text-red-700 rounded-lg hover:bg-red-50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {t.bio && <p className="text-xs text-slate-600 mt-3 leading-relaxed">{t.bio}</p>}

                <div className="mt-4 space-y-1.5 text-xs text-slate-600">
                  <div className="flex items-center gap-2">
                    <Mail className="w-3.5 h-3.5 text-slate-400" />
                    <span>{t.email}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 text-slate-400" />
                    <span className="font-mono tabular-nums">{t.phone || '—'}</span>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
                <span className="inline-flex items-center gap-1.5 tabular-nums font-mono">
                  <Users className="w-3.5 h-3.5 text-slate-400" />
                  {t.activeParticipants} active learners
                </span>
                <span className="font-mono tabular-nums font-medium text-slate-800">
                  {t.workshopCount} assigned {t.workshopCount === 1 ? 'workshop' : 'workshops'}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200">
              <h2 className="text-lg font-semibold text-slate-900">Add Workshop Trainer</h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateTrainer} className="mt-4 space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Email</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Specialty</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Tailoring & Design"
                    value={specialty}
                    onChange={(e) => setSpecialty(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Phone</label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Bio / Experience</label>
                <textarea
                  rows={2}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Account Password (min. 8 characters)
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <div className="pt-3 border-t border-slate-200 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-300 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg"
                >
                  {saving ? 'Adding…' : 'Create Trainer Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
```

---

## `src/components/ProfileView.tsx`

```tsx
import { useEffect, useState, type FormEvent } from 'react';
import { Save } from 'lucide-react';
import { apiFetch } from '../lib/api';
import type { AuthUser } from '../types';

interface ProfileViewProps {
  token: string;
  user: AuthUser;
  onUserUpdated: (user: AuthUser) => void;
  onNotify: (type: 'success' | 'error' | 'info', title: string, description?: string) => void;
}

export function ProfileView({ token, user, onUserUpdated, onNotify }: ProfileViewProps) {
  const [name, setName] = useState(user.name);
  const [phone, setPhone] = useState('');
  const [neighborhood, setNeighborhood] = useState('');
  const [skillInterest, setSkillInterest] = useState('');
  const [emergencyContact, setEmergencyContact] = useState('');
  const [specialty, setSpecialty] = useState('');
  const [bio, setBio] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      try {
        const res = await apiFetch<{ user: AuthUser; profile: Record<string, string> | null }>(
          '/api/auth/me',
          {},
          token
        );
        if (!active) return;
        setName(res.user.name);
        if (res.profile) {
          setPhone(res.profile.phone || '');
          setNeighborhood(res.profile.neighborhood || '');
          setSkillInterest(res.profile.skillInterest || '');
          setEmergencyContact(res.profile.emergencyContact || '');
          setSpecialty(res.profile.specialty || '');
          setBio(res.profile.bio || '');
        }
      } catch (err) {
        if (active) {
          onNotify('error', 'Profile Error', err instanceof Error ? err.message : 'Unable to load profile.');
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [token, onNotify]);

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await apiFetch<{ user: AuthUser }>(
        '/api/auth/profile',
        {
          method: 'PUT',
          body: JSON.stringify({
            name,
            phone,
            neighborhood,
            skillInterest,
            emergencyContact,
            specialty,
            bio,
          }),
        },
        token
      );
      onUserUpdated(res.user);
      onNotify('success', 'Profile Saved', 'Your account details have been updated.');
    } catch (err) {
      onNotify('error', 'Save Failed', err instanceof Error ? err.message : 'Unable to update profile.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-2xl bg-white border border-slate-200 rounded-xl p-6">
      <div className="pb-4 border-b border-slate-200">
        <h2 className="text-lg font-semibold text-slate-900">Account &amp; Profile</h2>
        <p className="text-xs text-slate-500 mt-0.5">
          {user.email} · Role: <span className="capitalize font-medium text-slate-700">{user.role}</span>
        </p>
      </div>

      {loading ? (
        <div className="py-8 text-xs text-slate-500">Loading profile details…</div>
      ) : (
        <form onSubmit={handleSave} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            {user.role !== 'admin' && (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Phone Number</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            )}
          </div>

          {user.role === 'participant' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Neighborhood</label>
                  <input
                    type="text"
                    value={neighborhood}
                    onChange={(e) => setNeighborhood(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Skill Interest</label>
                  <input
                    type="text"
                    value={skillInterest}
                    onChange={(e) => setSkillInterest(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Emergency Contact</label>
                <input
                  type="text"
                  value={emergencyContact}
                  onChange={(e) => setEmergencyContact(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </>
          )}

          {user.role === 'trainer' && (
            <>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Training Specialty</label>
                <input
                  type="text"
                  value={specialty}
                  onChange={(e) => setSpecialty(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Trainer Bio</label>
                <textarea
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </>
          )}

          <div className="pt-4 border-t border-slate-200 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg inline-flex items-center gap-2"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? 'Saving…' : 'Save Profile'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
```

