'use client';

import { useAuth } from '@/context/AuthContext';
import { MOCK_GOALS } from '@/lib/mock-data';
import { format } from 'date-fns';
import { LogOut, User, Mail, Phone, Briefcase, Target, Calendar } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { motion } from 'motion/react';
import { useRouter } from 'next/navigation';

export default function ProfilePage() {
  const { user, logout } = useAuth();
  const router = useRouter();

  if (!user) return null;

  const initials = user.fullName.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();

  const handleLogout = () => {
    logout();
    router.push('/login');
  };

  return (
    <div className="max-w-lg mx-auto px-4 py-6 pb-24">
      {/* Profile Header */}
      <motion.div 
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col items-center mb-8"
      >
        <div className="w-24 h-24 rounded-full bg-amber-500/10 border border-amber-500/20 flex items-center justify-center mb-4 text-amber-500 text-3xl font-bold">
          {initials}
        </div>
        <h1 className="text-xl font-bold text-zinc-100 mb-1">{user.fullName}</h1>
        <p className="text-zinc-400 text-sm mb-3">{user.email}</p>
        <Badge className="bg-zinc-800 text-zinc-300 hover:bg-zinc-700">
          {user.profession || 'Member'}
        </Badge>
      </motion.div>

      {/* Profile Fields */}
      <motion.div 
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="space-y-3 mb-8"
      >
        <h2 className="text-lg font-bold text-zinc-100 mb-4">Personal Details</h2>
        
        <Card className="bg-zinc-900 border-zinc-800">
          <CardContent className="p-4 flex items-center">
            <User className="w-5 h-5 text-zinc-500 mr-4" />
            <div>
              <div className="text-xs text-zinc-500 mb-1">Full Name</div>
              <div className="text-sm text-zinc-200 font-medium">{user.fullName}</div>
            </div>
          </CardContent>
        </Card>

        {user.preferredName && (
          <Card className="bg-zinc-900 border-zinc-800">
            <CardContent className="p-4 flex items-center">
              <User className="w-5 h-5 text-zinc-500 mr-4" />
              <div>
                <div className="text-xs text-zinc-500 mb-1">Preferred Name</div>
                <div className="text-sm text-zinc-200 font-medium">{user.preferredName}</div>
              </div>
            </CardContent>
          </Card>
        )}

        <Card className="bg-zinc-900 border-zinc-800">
          <CardContent className="p-4 flex items-center">
            <Mail className="w-5 h-5 text-zinc-500 mr-4" />
            <div>
              <div className="text-xs text-zinc-500 mb-1">Email</div>
              <div className="text-sm text-zinc-200 font-medium">{user.email}</div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-zinc-900 border-zinc-800">
          <CardContent className="p-4 flex items-center">
            <Phone className="w-5 h-5 text-zinc-500 mr-4" />
            <div>
              <div className="text-xs text-zinc-500 mb-1">Phone</div>
              <div className="text-sm text-zinc-200 font-medium">{user.phone}</div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-zinc-900 border-zinc-800">
          <CardContent className="p-4 flex items-center">
            <Briefcase className="w-5 h-5 text-zinc-500 mr-4" />
            <div>
              <div className="text-xs text-zinc-500 mb-1">Profession</div>
              <div className="text-sm text-zinc-200 font-medium">{user.profession}</div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Goal History */}
      <motion.div 
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="mb-8"
      >
        <h2 className="text-lg font-bold text-zinc-100 mb-4 flex items-center">
          <Target className="w-5 h-5 text-amber-500 mr-2" />
          Goal History
        </h2>
        <div className="space-y-4">
          {MOCK_GOALS.filter(g => g.userId === user.id).length > 0 ? (
            MOCK_GOALS.filter(g => g.userId === user.id).map(goal => (
              <Card key={goal.id} className="bg-zinc-900 border-zinc-800">
                <CardContent className="p-4">
                  <div className="flex justify-between items-start mb-2">
                    <div className="text-sm font-medium text-zinc-200 line-clamp-2 pr-4">
                      {goal.goalStatement}
                    </div>
                    <Badge variant="outline" className={
                      goal.followUpOptIn ? 'border-amber-500/50 text-amber-500' :
                      'border-zinc-500 text-zinc-400'
                    }>
                      {goal.followUpOptIn ? 'Follow-up Active' : 'No Follow-up'}
                    </Badge>
                  </div>
                  <div className="flex items-center text-xs text-zinc-500">
                    <Calendar className="w-3 h-3 mr-1" />
                    {format(new Date(goal.createdAt), 'MMM d, yyyy')}
                  </div>
                </CardContent>
              </Card>
            ))
          ) : (
            <div className="text-center py-6 text-zinc-500 text-sm bg-zinc-900 rounded-lg border border-zinc-800">
              No goals set yet
            </div>
          )}
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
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
