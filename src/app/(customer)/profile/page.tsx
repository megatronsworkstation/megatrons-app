'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { LogOut, User, Mail, Phone, Edit2, X, Check, Briefcase, FileText } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { motion, AnimatePresence } from 'motion/react';
import { useRouter } from 'next/navigation';

export default function ProfilePage() {
  const { user, logout, updateProfile } = useAuth();
  const router = useRouter();
  
  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [role, setRole] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);

  // Load additional details from localStorage keyed by user id
  useEffect(() => {
    if (user?.id) {
      setName(user.name || '');
      setPhone(user.phone || '');
      const saved = localStorage.getItem(`mg_profile_details_${user.id}`);
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          setRole(parsed.role || '');
          setDescription(parsed.description || '');
        } catch (e) {
          console.error('Failed to parse additional details', e);
        }
      }
    }
  }, [user]);

  if (!user) return null;

  const initials = (user.name || user.email)
    .split(' ')
    .map((n) => n[0])
    .join('')
    .substring(0, 2)
    .toUpperCase();

  const handleLogout = async () => {
    await logout();
  };

  const handleCancel = () => {
    setName(user?.name || '');
    setPhone(user?.phone || '');
    if (user?.id) {
      const saved = localStorage.getItem(`mg_profile_details_${user.id}`);
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          setRole(parsed.role || '');
          setDescription(parsed.description || '');
        } catch {
          // ignore
        }
      } else {
        setRole('');
        setDescription('');
      }
    }
    setIsEditing(false);
  };

  const handleSave = async () => {
    setSaving(true);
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
        <div className="w-24 h-24 rounded-full bg-amber-500/10 border border-amber-500/20 flex items-center justify-center mb-4 text-amber-500 text-3xl font-bold">
          {initials}
        </div>
        <h1 className="text-xl font-bold text-zinc-100 mb-1">{user.name || 'Set your name'}</h1>
        <p className="text-zinc-400 text-sm mb-3">{user.email}</p>
        <div className="flex gap-2">
          <Badge className="bg-zinc-800 text-zinc-300 hover:bg-zinc-700">
            {user.role}
          </Badge>
          {!user.profileComplete && (
            <Badge variant="destructive" className="bg-red-500/20 text-red-400 hover:bg-red-500/30">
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
          <h2 className="text-lg font-bold text-zinc-100">Personal Details</h2>
          {!isEditing ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsEditing(true)}
              className="text-amber-500 hover:text-amber-400 hover:bg-amber-500/10"
            >
              <Edit2 className="w-4 h-4 mr-2" />
              Edit Profile
            </Button>
          ) : (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleCancel}
              className="text-zinc-400 hover:text-zinc-300"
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
                <Card className="bg-zinc-900 border-zinc-800">
                  <CardContent className="p-4 flex items-center">
                    <User className="w-5 h-5 text-zinc-500 mr-4 shrink-0" />
                    <div>
                      <div className="text-xs text-zinc-500 mb-1">Name</div>
                      <div className="text-sm text-zinc-200 font-medium">
                        {user.name || <span className="text-zinc-600 italic">Not set</span>}
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-zinc-900 border-zinc-800">
                  <CardContent className="p-4 flex items-center">
                    <Mail className="w-5 h-5 text-zinc-500 mr-4 shrink-0" />
                    <div>
                      <div className="text-xs text-zinc-500 mb-1">Email</div>
                      <div className="text-sm text-zinc-200 font-medium">{user.email}</div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-zinc-900 border-zinc-800">
                  <CardContent className="p-4 flex items-center">
                    <Phone className="w-5 h-5 text-zinc-500 mr-4 shrink-0" />
                    <div>
                      <div className="text-xs text-zinc-500 mb-1">Phone</div>
                      <div className="text-sm text-zinc-200 font-medium">
                        {user.phone || <span className="text-zinc-600 italic">Not set</span>}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Additional Details Section */}
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-zinc-200 uppercase tracking-wider text-xs">
                  Additional Details
                </h3>

                <Card className="bg-zinc-900 border-zinc-800">
                  <CardContent className="p-4 flex items-center">
                    <Briefcase className="w-5 h-5 text-zinc-500 mr-4 shrink-0" />
                    <div>
                      <div className="text-xs text-zinc-500 mb-1">Role</div>
                      <div className="text-sm text-zinc-200 font-medium">
                        {role || <span className="text-zinc-600 italic">Not specified (e.g. Developer, Founder)</span>}
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-zinc-900 border-zinc-800">
                  <CardContent className="p-4 flex items-start">
                    <FileText className="w-5 h-5 text-zinc-500 mr-4 mt-0.5 shrink-0" />
                    <div className="flex-1">
                      <div className="text-xs text-zinc-500 mb-1">Description</div>
                      <div className="text-sm text-zinc-200 whitespace-pre-wrap leading-relaxed">
                        {description || <span className="text-zinc-600 italic">No description provided</span>}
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
              className="space-y-5 bg-zinc-900 border border-zinc-800 rounded-xl p-5"
            >
              <div className="space-y-2">
                <Label htmlFor="name" className="text-zinc-300">Name</Label>
                <Input 
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your full name"
                  className="bg-zinc-950 border-zinc-800 text-zinc-100"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="email" className="text-zinc-300">Email (Read Only)</Label>
                <Input 
                  id="email"
                  value={user.email}
                  disabled
                  className="bg-zinc-950 border-zinc-800 text-zinc-500 opacity-70 cursor-not-allowed"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="phone" className="text-zinc-300">Phone Number</Label>
                <Input 
                  id="phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+234 800 000 0000"
                  className="bg-zinc-950 border-zinc-800 text-zinc-100"
                />
              </div>

              {/* Additional Details Fields */}
              <div className="pt-3 border-t border-zinc-800/80 space-y-4">
                <h3 className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
                  Additional Details
                </h3>

                <div className="space-y-2">
                  <Label htmlFor="role" className="text-zinc-300">Role</Label>
                  <Input 
                    id="role"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    placeholder="e.g. Software Engineer, Designer, Founder"
                    className="bg-zinc-950 border-zinc-800 text-zinc-100"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description" className="text-zinc-300">Description</Label>
                  <Textarea 
                    id="description"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Tell us about yourself, your background, or what you're building..."
                    rows={4}
                    className="bg-zinc-950 border-zinc-800 text-zinc-100 resize-none"
                  />
                </div>
              </div>

              <Button 
                onClick={handleSave} 
                disabled={saving}
                className="w-full bg-amber-500 hover:bg-amber-600 text-zinc-950 font-medium mt-4"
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
          className="w-full bg-red-500/10 text-red-500 hover:bg-red-500/20 border border-red-500/20 font-bold"
          onClick={handleLogout}
        >
          <LogOut className="w-4 h-4 mr-2" />
          Log Out
        </Button>
      </motion.div>
    </div>
  );
}
