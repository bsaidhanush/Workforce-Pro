import React, { useState } from 'react';
import { User, Mail, Phone, Shield, Lock, Save, LogOut, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { cn } from '../lib/utils';
import { useNavigate } from 'react-router-dom';

export default function Profile() {
  const { user, token, logout } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);
  
  const [formData, setFormData] = useState({
    email: user?.email || '',
    phone: '', // Phone is not in current user object, but we can add it to the form
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.newPassword && formData.newPassword !== formData.confirmPassword) {
      setMessage({ type: 'error', text: 'New passwords do not match' });
      return;
    }

    setLoading(true);
    setMessage(null);

    try {
      const res = await fetch('/api/profile/update', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      });

      const data = await res.json();
      if (res.ok) {
        setMessage({ type: 'success', text: 'Profile updated successfully' });
        setFormData(prev => ({ ...prev, currentPassword: '', newPassword: '', confirmPassword: '' }));
      } else {
        setMessage({ type: 'error', text: data.message || 'Failed to update profile' });
      }
    } catch (err) {
      setMessage({ type: 'error', text: 'An error occurred. Please try again.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-12">
      <div>
        <h2 className="text-3xl font-bold text-[#111827] tracking-tight">User Profile</h2>
        <p className="text-[#6B7280] mt-1 font-medium">Manage your account information and security settings.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Profile Summary */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-white p-8 rounded-2xl border border-[#E5E7EB] shadow-sm text-center">
            <div className="w-24 h-24 rounded-3xl bg-[#FFC107] flex items-center justify-center text-white text-3xl font-bold mx-auto mb-4 shadow-lg shadow-yellow-400/20">
              {user?.username[0].toUpperCase()}
            </div>
            <h3 className="text-xl font-bold text-[#1E293B]">{user?.username}</h3>
            <p className="text-sm font-bold text-[#FFC107] uppercase tracking-wider mt-1">{user?.role}</p>
            
            <div className="mt-8 pt-8 border-t border-gray-100 space-y-4">
              <div className="flex items-center gap-3 text-sm text-[#6B7280]">
                <Shield size={16} className="text-[#9CA3AF]" />
                <span>Role: {user?.role}</span>
              </div>
              <div className="flex items-center gap-3 text-sm text-[#6B7280]">
                <CheckCircle2 size={16} className="text-green-500" />
                <span>Account Active</span>
              </div>
            </div>

            <button 
              onClick={handleLogout}
              className="mt-8 w-full flex items-center justify-center gap-2 px-4 py-3 text-red-500 font-bold hover:bg-red-50 rounded-xl transition-all border border-transparent hover:border-red-100"
            >
              <LogOut size={18} />
              Logout Session
            </button>
          </div>
        </div>

        {/* Right Column: Edit Form */}
        <div className="lg:col-span-2">
          <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-[#E5E7EB] shadow-sm overflow-hidden">
            <div className="p-8 space-y-8">
              {message && (
                <div className={cn(
                  "p-4 rounded-xl flex items-center gap-3 text-sm font-medium",
                  message.type === 'success' ? "bg-green-50 text-green-700 border border-green-100" : "bg-red-50 text-red-700 border border-red-100"
                )}>
                  {message.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
                  {message.text}
                </div>
              )}

              <div className="space-y-6">
                <h4 className="text-sm font-bold text-[#1E293B] uppercase tracking-widest flex items-center gap-2">
                  <User size={16} className="text-[#FFC107]" />
                  Personal Information
                </h4>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-[#6B7280] uppercase tracking-wider">Username</label>
                    <div className="relative">
                      <User size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#9CA3AF]" />
                      <input 
                        type="text" 
                        value={user?.username} 
                        disabled 
                        className="w-full pl-11 pr-4 py-3 bg-gray-50 border border-[#E5E7EB] rounded-xl text-sm text-[#9CA3AF] cursor-not-allowed"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-[#6B7280] uppercase tracking-wider">Email Address</label>
                    <div className="relative">
                      <Mail size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#9CA3AF]" />
                      <input 
                        type="email" 
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        className="w-full pl-11 pr-4 py-3 bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl text-sm outline-none focus:border-[#FFC107] focus:ring-4 focus:ring-[#FFC107]/5 transition-all"
                        placeholder="your@email.com"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-6 pt-8 border-t border-gray-100">
                <h4 className="text-sm font-bold text-[#1E293B] uppercase tracking-widest flex items-center gap-2">
                  <Lock size={16} className="text-[#FFC107]" />
                  Security & Password
                </h4>
                
                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-[#6B7280] uppercase tracking-wider">Current Password</label>
                    <div className="relative">
                      <Lock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#9CA3AF]" />
                      <input 
                        type="password" 
                        value={formData.currentPassword}
                        onChange={(e) => setFormData({ ...formData, currentPassword: e.target.value })}
                        className="w-full pl-11 pr-4 py-3 bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl text-sm outline-none focus:border-[#FFC107] focus:ring-4 focus:ring-[#FFC107]/5 transition-all"
                        placeholder="Required to change password"
                      />
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-[#6B7280] uppercase tracking-wider">New Password</label>
                      <div className="relative">
                        <Lock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#9CA3AF]" />
                        <input 
                          type="password" 
                          value={formData.newPassword}
                          onChange={(e) => setFormData({ ...formData, newPassword: e.target.value })}
                          className="w-full pl-11 pr-4 py-3 bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl text-sm outline-none focus:border-[#FFC107] focus:ring-4 focus:ring-[#FFC107]/5 transition-all"
                          placeholder="Min. 8 characters"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-[#6B7280] uppercase tracking-wider">Confirm New Password</label>
                      <div className="relative">
                        <Lock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#9CA3AF]" />
                        <input 
                          type="password" 
                          value={formData.confirmPassword}
                          onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                          className="w-full pl-11 pr-4 py-3 bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl text-sm outline-none focus:border-[#FFC107] focus:ring-4 focus:ring-[#FFC107]/5 transition-all"
                          placeholder="Repeat new password"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-6 bg-gray-50 border-t border-[#E5E7EB] flex justify-end">
              <button 
                type="submit"
                disabled={loading}
                className="flex items-center gap-2 bg-[#FFC107] text-white px-8 py-3 rounded-xl font-bold hover:bg-[#FFB300] transition-all shadow-lg shadow-yellow-400/30 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-white/20 border-t-white rounded-full animate-spin"></div>
                ) : (
                  <Save size={18} />
                )}
                Save Changes
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
