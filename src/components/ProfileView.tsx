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
