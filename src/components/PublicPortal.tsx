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
