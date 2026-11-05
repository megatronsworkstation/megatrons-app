'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { errorMessage } from '@/lib/helpers';
import {
  Briefcase,
  Check,
  FileText,
  Leaf,
  Loader2,
  LogOut,
  Mail,
  Moon,
  Phone,
  Sun,
  User,
  type LucideIcon,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useTheme, type ThemeChoice } from '@/lib/theme';
import { cn } from '@/lib/utils';
import { motion } from 'motion/react';

/** Role and description are kept on this device only, keyed by user id. */
function readAdditionalDetails(userId: string | undefined): { role: string; description: string } {
  if (!userId || typeof window === 'undefined') return { role: '', description: '' };
  const saved = localStorage.getItem(`mg_profile_details_${userId}`);
  if (!saved) return { role: '', description: '' };
  try {
    const parsed = JSON.parse(saved);
    return { role: parsed.role || '', description: parsed.description || '' };
  } catch (e) {
    console.error('Failed to parse additional details', e);
    return { role: '', description: '' };
  }
}

const THEMES: { id: Exclude<ThemeChoice, 'device'>; label: string; icon: LucideIcon }[] = [
  { id: 'light', label: 'Light', icon: Sun },
  { id: 'dark', label: 'Dark', icon: Moon },
  { id: 'brand', label: 'Brand', icon: Leaf },
];

function ThemeSelector() {
  const { theme, setTheme } = useTheme();
  return (
    <div className="inline-flex items-center gap-1 rounded-xl border border-line bg-surface-2/60 p-1 shadow-sm">
      {THEMES.map((t) => {
        const Icon = t.icon;
        const active = theme === t.id;
        return (
          <button
            key={t.id}
            type="button"
            onClick={() => setTheme(t.id)}
            className={cn(
              'flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all duration-200',
              active
                ? 'bg-surface text-fg font-semibold shadow-sm'
                : 'text-fg-3 hover:text-fg hover:bg-surface/50',
            )}
          >
            <Icon className="h-3.5 w-3.5" aria-hidden />
            <span>{t.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export default function ProfilePage() {
  const router = useRouter();
  const { user, logout, updateProfile } = useAuth();

  const savedAdditional = readAdditionalDetails(user?.id);
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [role, setRole] = useState(savedAdditional.role);
  const [description, setDescription] = useState(savedAdditional.description);
  const [initialRole, setInitialRole] = useState(savedAdditional.role);
  const [initialDescription, setInitialDescription] = useState(savedAdditional.description);

  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);

  if (!user) return null;

  const initials = (user.name || user.email)
    .split(' ')
    .map((n) => n[0])
    .join('')
    .substring(0, 2)
    .toUpperCase();

  const hasChanges =
    name.trim() !== (user.name || '').trim() ||
    phone.trim() !== (user.phone || '').trim() ||
    role.trim() !== initialRole.trim() ||
    description.trim() !== initialDescription.trim();

  const handleLogout = async () => {
    setLoggingOut(true);
    await logout();
  };

  const handleSave = async () => {
    if (!hasChanges || saving) return;
    setSaving(true);
    setSaveError(null);
    try {
      await updateProfile({ name: name.trim(), phone: phone.trim() || null });
      if (user?.id) {
        localStorage.setItem(
          `mg_profile_details_${user.id}`,
          JSON.stringify({ role: role.trim(), description: description.trim() }),
        );
      }
      setInitialRole(role.trim());
      setInitialDescription(description.trim());
      setSavedSuccess(true);
      if (typeof window !== 'undefined' && localStorage.getItem('mg_open_cart_after_login') === 'true') {
        setTimeout(() => router.push('/dashboard'), 600);
      } else {
        setTimeout(() => setSavedSuccess(false), 2500);
      }
    } catch (e) {
      console.error('Failed to update profile', e);
      setSaveError(errorMessage(e, 'Could not save your profile. Please try again.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto px-4 py-6 pb-24">
      {/* User Header & Badges */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col items-center mb-6"
      >
        <div className="w-24 h-24 rounded-full bg-accent text-on-accent flex items-center justify-center mb-4 font-display text-3xl font-semibold">
          {initials}
        </div>
        <h1 className="font-display text-xl font-semibold text-fg mb-1">{user.name || 'Set your name'}</h1>
        <p className="text-fg-2 text-sm mb-3">{user.email}</p>
        <div className="flex gap-2">
          <Badge variant="secondary">
            {user.role}
          </Badge>
          {!user.profileComplete && (
            <Badge variant="destructive">
              Incomplete Profile
            </Badge>
          )}
        </div>

        {/* Theme Changer just under user tag */}
        <div className="mt-4">
          <ThemeSelector />
        </div>
      </motion.div>

      {/* Main Form Section */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="space-y-6 mb-8"
      >
        {/* Personal Details Header with Save Button in place of Edit Profile */}
        <div className="flex justify-between items-center">
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.06em] text-fg-3">
            Personal Details
          </h3>
          <Button
            size="sm"
            onClick={handleSave}
            disabled={!hasChanges || saving}
            className={cn(
              'transition-all',
              hasChanges
                ? 'bg-accent text-on-accent hover:brightness-105 shadow-sm'
                : 'text-fg-3 bg-surface-2/60 cursor-not-allowed opacity-50',
            )}
          >
            {saving ? (
              <>
                <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                Saving...
              </>
            ) : savedSuccess ? (
              <>
                <Check className="w-3.5 h-3.5 mr-1.5 text-success" />
                Saved
              </>
            ) : (
              <>
                <Check className="w-3.5 h-3.5 mr-1.5" />
                Save Changes
              </>
            )}
          </Button>
        </div>

        {/* Directly Editable Personal Details Cards */}
        <div className="space-y-3">
          <Card className="transition-colors focus-within:border-accent">
            <CardContent className="p-4 flex items-center">
              <User className="w-5 h-5 text-fg-3 mr-4 shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="text-xs text-fg-3 mb-1">Name</div>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your full name"
                  className="w-full bg-transparent text-sm font-medium text-fg outline-none placeholder:text-fg-3 placeholder:italic"
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4 flex items-center">
              <Mail className="w-5 h-5 text-fg-3 mr-4 shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="text-xs text-fg-3 mb-1">Email (Read Only)</div>
                <div className="text-sm text-fg-3 font-medium">{user.email}</div>
              </div>
            </CardContent>
          </Card>

          <Card className="transition-colors focus-within:border-accent">
            <CardContent className="p-4 flex items-center">
              <Phone className="w-5 h-5 text-fg-3 mr-4 shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="text-xs text-fg-3 mb-1">Phone</div>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+234 800 000 0000"
                  className="w-full bg-transparent text-sm font-medium text-fg outline-none placeholder:text-fg-3 placeholder:italic"
                />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Additional Details Section */}
        <div className="space-y-3 pt-2">
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.06em] text-fg-3">
            Additional Details
          </h3>

          <Card className="transition-colors focus-within:border-accent">
            <CardContent className="p-4 flex items-center">
              <Briefcase className="w-5 h-5 text-fg-3 mr-4 shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="text-xs text-fg-3 mb-1">Role</div>
                <input
                  type="text"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  placeholder="e.g. Developer, Founder, Designer"
                  className="w-full bg-transparent text-sm font-medium text-fg outline-none placeholder:text-fg-3 placeholder:italic"
                />
              </div>
            </CardContent>
          </Card>

          <Card className="transition-colors focus-within:border-accent">
            <CardContent className="p-4 flex items-start">
              <FileText className="w-5 h-5 text-fg-3 mr-4 mt-1 shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="text-xs text-fg-3 mb-1">Description</div>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Tell us about yourself, your background, or what you're building..."
                  rows={3}
                  className="w-full bg-transparent text-sm text-fg outline-none placeholder:text-fg-3 placeholder:italic resize-none leading-relaxed"
                />
              </div>
            </CardContent>
          </Card>
        </div>

        {saveError && (
          <p role="alert" className="text-sm text-danger rounded-lg bg-danger-soft p-3">
            {saveError}
          </p>
        )}
      </motion.div>

      {/* Log Out Button */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
      >
        <Button
          variant="destructive"
          className="w-full"
          onClick={handleLogout}
          disabled={loggingOut}
        >
          {loggingOut ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <LogOut className="w-4 h-4 mr-2" />}
          {loggingOut ? 'Logging Out...' : 'Log Out'}
        </Button>
      </motion.div>
    </div>
  );
}
