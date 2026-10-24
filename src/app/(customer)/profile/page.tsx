'use client';

import { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { errorMessage } from '@/lib/helpers';
import { LogOut, User, Mail, Phone, Edit2, X, Check, Briefcase, FileText, Loader2 } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { motion, AnimatePresence } from 'motion/react';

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

export default function ProfilePage() {
  const { user, logout, updateProfile } = useAuth();
  
  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [role, setRole] = useState(() => readAdditionalDetails(user?.id).role);
  const [description, setDescription] = useState(() => readAdditionalDetails(user?.id).description);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);

  if (!user) return null;

  const initials = (user.name || user.email)
    .split(' ')
    .map((n) => n[0])
    .join('')
    .substring(0, 2)
    .toUpperCase();

  const handleLogout = async () => {
    setLoggingOut(true);
    await logout();
  };

  // Editing starts from the saved values (the API may normalise what was typed last time).
  const resetFields = () => {
    setName(user?.name || '');
    setPhone(user?.phone || '');
    const saved = readAdditionalDetails(user?.id);
    setRole(saved.role);
    setDescription(saved.description);
    setSaveError(null);
  };

  const handleEdit = () => {
    resetFields();
    setIsEditing(true);
  };

  const handleCancel = () => {
    resetFields();
    setIsEditing(false);
  };

  const handleSave = async () => {
    setSaving(true);
    setSaveError(null);
    try {
      await updateProfile({ name, phone });
      if (user?.id) {
        localStorage.setItem(
          `mg_profile_details_${user.id}`,
          JSON.stringify({ role, description }),
        );
      }
      setIsEditing(false);
    } catch (e) {
      console.error('Failed to update profile', e);
      setSaveError(errorMessage(e, 'Could not save your profile. Please try again.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto px-4 py-6 pb-24">
      <motion.div 
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col items-center mb-8"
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
      </motion.div>

      {/* Main Section */}
      <motion.div 
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="space-y-6 mb-8"
      >
        <div className="flex justify-between items-center">
          <h2 className="font-display text-lg font-semibold text-fg">Personal Details</h2>
          {!isEditing ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleEdit}
              className="text-accent-fg hover:text-accent-fg hover:bg-accent-soft"
            >
              <Edit2 className="w-4 h-4 mr-2" />
              Edit Profile
            </Button>
          ) : (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleCancel}
              className="text-fg-2 hover:text-fg"
            >
              <X className="w-4 h-4 mr-2" />
              Cancel
            </Button>
          )}
        </div>
        
        <AnimatePresence mode="wait">
          {!isEditing ? (
            <motion.div 
              key="view"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-6"
            >
              {/* Personal Details Cards */}
              <div className="space-y-3">
                <Card>
                  <CardContent className="p-4 flex items-center">
                    <User className="w-5 h-5 text-fg-3 mr-4 shrink-0" />
                    <div>
                      <div className="text-xs text-fg-3 mb-1">Name</div>
                      <div className="text-sm text-fg font-medium">
                        {user.name || <span className="text-fg-3 italic">Not set</span>}
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-4 flex items-center">
                    <Mail className="w-5 h-5 text-fg-3 mr-4 shrink-0" />
                    <div>
                      <div className="text-xs text-fg-3 mb-1">Email</div>
                      <div className="text-sm text-fg font-medium">{user.email}</div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-4 flex items-center">
                    <Phone className="w-5 h-5 text-fg-3 mr-4 shrink-0" />
                    <div>
                      <div className="text-xs text-fg-3 mb-1">Phone</div>
                      <div className="text-sm text-fg font-medium">
                        {user.phone || <span className="text-fg-3 italic">Not set</span>}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Additional Details Section */}
              <div className="space-y-3">
                <h3 className="text-[11px] font-semibold uppercase tracking-[0.06em] text-fg-3">
                  Additional Details
                </h3>

                <Card>
                  <CardContent className="p-4 flex items-center">
                    <Briefcase className="w-5 h-5 text-fg-3 mr-4 shrink-0" />
                    <div>
                      <div className="text-xs text-fg-3 mb-1">Role</div>
                      <div className="text-sm text-fg font-medium">
                        {role || <span className="text-fg-3 italic">Not specified (e.g. Developer, Founder)</span>}
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-4 flex items-start">
                    <FileText className="w-5 h-5 text-fg-3 mr-4 mt-0.5 shrink-0" />
                    <div className="flex-1">
                      <div className="text-xs text-fg-3 mb-1">Description</div>
                      <div className="text-sm text-fg whitespace-pre-wrap leading-relaxed">
                        {description || <span className="text-fg-3 italic">No description provided</span>}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </motion.div>
          ) : (
            <motion.div 
              key="edit"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-5 bg-surface border border-line rounded-2xl p-5"
            >
              <div className="space-y-2">
                <Label htmlFor="name">Name</Label>
                <Input 
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your full name"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Email (Read Only)</Label>
                <Input 
                  id="email"
                  value={user.email}
                  disabled
                  className="text-fg-3"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="phone">Phone Number</Label>
                <Input 
                  id="phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+234 800 000 0000"
                />
              </div>

              {/* Additional Details Fields */}
              <div className="pt-3 border-t border-line space-y-4">
                <h3 className="text-[11px] font-semibold uppercase tracking-[0.06em] text-fg-3">
                  Additional Details
                </h3>

                <div className="space-y-2">
                  <Label htmlFor="role">Role</Label>
                  <Input 
                    id="role"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    placeholder="e.g. Software Engineer, Designer, Founder"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea 
                    id="description"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Tell us about yourself, your background, or what you're building..."
                    rows={4}
                    className="resize-none"
                  />
                </div>
              </div>

              {saveError && <p className="text-sm text-danger">{saveError}</p>}

              <Button 
                onClick={handleSave} 
                disabled={saving}
                className="w-full mt-4"
              >
                {saving ? 'Saving...' : (
                  <>
                    <Check className="w-4 h-4 mr-2" />
                    Save Changes
                  </>
                )}
              </Button>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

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
