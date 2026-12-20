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
