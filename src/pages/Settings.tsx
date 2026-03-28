import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { 
  Settings as SettingsIcon, 
  Bell, 
  Shield, 
  Database, 
  Globe, 
  Mail, 
  Lock, 
  Smartphone, 
  Cpu, 
  Save, 
  RefreshCw, 
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  User,
  LogOut,
  Clock
} from 'lucide-react';
import { cn } from '../lib/utils';

export default function Settings() {
  const { user, token, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('general');
  const [isSaving, setIsSaving] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [settings, setSettings] = useState<any>({
    system_name: '',
    timezone: 'Asia/Kolkata',
    language: 'en-US',
    date_format: 'DD/MM/YYYY',
    auto_checkout: 'true',
    mobile_checkin: 'false'
  });

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const res = await fetch('/api/settings', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await res.json();
        setSettings(data);
      } catch (err) {
        console.error('Error fetching settings:', err);
      }
    };
    fetchSettings();
  }, [token]);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(settings)
      });
      if (res.ok) {
        setShowSuccess(true);
        setTimeout(() => setShowSuccess(false), 3000);
      }
    } catch (err) {
      console.error('Error saving settings:', err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleChange = (key: string, value: string) => {
    setSettings((prev: any) => ({ ...prev, [key]: value }));
  };

  const tabs = [
    { id: 'general', label: 'General', icon: SettingsIcon },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'security', label: 'Security', icon: Shield },
    { id: 'biometric', label: 'Biometric Config', icon: Cpu },
    { id: 'database', label: 'Database', icon: Database },
  ];

  return (
    <div className="space-y-8 pb-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-[#111827] tracking-tight">Settings</h2>
          <p className="text-[#6B7280] mt-1 font-medium">Configure system preferences and administrative controls.</p>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={handleSave}
            disabled={isSaving}
            className="bg-[#FFC107] hover:bg-[#FFB300] text-slate-900 font-bold px-6 py-3 rounded-2xl flex items-center gap-2 transition-all shadow-lg shadow-yellow-100 disabled:opacity-50"
          >
            {isSaving ? <RefreshCw size={20} className="animate-spin" /> : <Save size={20} />}
            <span>{isSaving ? 'Saving...' : 'Save Changes'}</span>
          </button>
        </div>
      </div>

      {showSuccess && (
        <div className="bg-green-50 border border-green-100 p-4 rounded-2xl flex items-center gap-3 text-green-600 font-bold text-sm animate-in fade-in slide-in-from-top-4 duration-300">
          <CheckCircle2 size={20} />
          <span>Settings updated successfully!</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Sidebar Navigation */}
        <div className="lg:col-span-1 space-y-4">
          <div className="bg-white border border-[#E5E7EB] rounded-[32px] p-4 shadow-sm">
            <div className="space-y-1">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    "w-full flex items-center justify-between p-4 rounded-2xl transition-all group",
                    activeTab === tab.id 
                      ? "bg-[#FFC107] text-slate-900 shadow-lg shadow-yellow-100" 
                      : "text-[#6B7280] hover:bg-gray-50 hover:text-[#111827]"
                  )}
                >
                  <div className="flex items-center gap-3">
                    <tab.icon size={20} className={cn(activeTab === tab.id ? "text-slate-900" : "text-[#94A3B8] group-hover:text-[#FFC107]")} />
                    <span className="font-bold text-sm">{tab.label}</span>
                  </div>
                  <ChevronRight size={16} className={cn(activeTab === tab.id ? "opacity-100" : "opacity-0 group-hover:opacity-100")} />
                </button>
              ))}
            </div>
          </div>

          {/* User Profile Summary */}
          <div className="bg-[#1E293B] text-white p-8 rounded-[32px] shadow-xl relative overflow-hidden group">
            <div className="absolute -right-8 -top-8 w-32 h-32 bg-white/5 rounded-full blur-2xl group-hover:bg-white/10 transition-all"></div>
            <div className="w-16 h-16 rounded-2xl bg-[#FFC107] flex items-center justify-center text-slate-900 font-bold text-2xl mb-6 border-4 border-white/10">
              {user?.username?.[0]?.toUpperCase()}
            </div>
            <h3 className="text-xl font-bold mb-1">{user?.username}</h3>
            <p className="text-slate-400 text-xs font-bold uppercase tracking-widest mb-6">{user?.role}</p>
            <button 
              onClick={logout}
              className="w-full py-4 bg-white/5 hover:bg-red-500/10 hover:text-red-400 text-slate-400 font-bold rounded-2xl border border-white/10 transition-all text-sm flex items-center justify-center gap-2"
            >
              <LogOut size={18} />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {/* Settings Content */}
        <div className="lg:col-span-3 space-y-8">
          {activeTab === 'general' && (
            <div className="bg-white border border-[#E5E7EB] rounded-[32px] p-8 shadow-sm space-y-8">
              <div>
                <h3 className="text-xl font-bold text-[#111827] mb-2">General Settings</h3>
                <p className="text-sm text-[#6B7280] font-medium">Basic system configuration and localization.</p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-2">
                  <label className="text-sm font-bold text-[#1E293B] ml-1">System Name</label>
                  <input 
                    type="text" 
                    value={settings.system_name}
                    onChange={(e) => handleChange('system_name', e.target.value)}
                    className="w-full bg-gray-50 border border-gray-200 rounded-2xl py-3.5 px-4 text-sm focus:ring-4 focus:ring-[#FFC107]/10 focus:border-[#FFC107] outline-none transition-all"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-[#1E293B] ml-1">Timezone</label>
                  <select 
                    value={settings.timezone}
                    onChange={(e) => handleChange('timezone', e.target.value)}
                    className="w-full bg-gray-50 border border-gray-200 rounded-2xl py-3.5 px-4 text-sm focus:ring-4 focus:ring-[#FFC107]/10 focus:border-[#FFC107] outline-none transition-all appearance-none"
                  >
                    <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                    <option value="UTC">UTC</option>
                    <option value="America/New_York">America/New_York</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-[#1E293B] ml-1">Language</label>
                  <div className="relative">
                    <Globe className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                    <select 
                      value={settings.language}
                      onChange={(e) => handleChange('language', e.target.value)}
                      className="w-full bg-gray-50 border border-gray-200 rounded-2xl py-3.5 pl-12 pr-4 text-sm focus:ring-4 focus:ring-[#FFC107]/10 focus:border-[#FFC107] outline-none transition-all appearance-none"
                    >
                      <option value="en-US">English (US)</option>
                      <option value="hi-IN">Hindi</option>
                      <option value="te-IN">Telugu</option>
                    </select>
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-[#1E293B] ml-1">Date Format</label>
                  <select 
                    value={settings.date_format}
                    onChange={(e) => handleChange('date_format', e.target.value)}
                    className="w-full bg-gray-50 border border-gray-200 rounded-2xl py-3.5 px-4 text-sm focus:ring-4 focus:ring-[#FFC107]/10 focus:border-[#FFC107] outline-none transition-all appearance-none"
                  >
                    <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                    <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                    <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'biometric' && (
            <div className="bg-white border border-[#E5E7EB] rounded-[32px] p-8 shadow-sm space-y-8">
              <div>
                <h3 className="text-xl font-bold text-[#111827] mb-2">Biometric Configuration</h3>
                <p className="text-sm text-[#6B7280] font-medium">Hardware integration and attendance rules.</p>
              </div>
              <div className="space-y-6">
                <div className="flex items-center justify-between p-6 bg-slate-50 rounded-3xl border border-slate-100">
                  <div className="flex items-center gap-4">
                    <div className="p-3 bg-white rounded-2xl text-[#FFC107] shadow-sm">
                      <Clock size={24} />
                    </div>
                    <div>
                      <h4 className="font-bold text-[#1E293B]">Auto-Checkout</h4>
                      <p className="text-xs text-[#6B7280] font-medium">Automatically checkout workers after shift end.</p>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input 
                      type="checkbox" 
                      className="sr-only peer" 
                      checked={settings.auto_checkout === 'true'}
                      onChange={(e) => handleChange('auto_checkout', String(e.target.checked))}
                    />
                    <div className="w-14 h-7 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[4px] after:left-[4px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#FFC107]"></div>
                  </label>
                </div>

                <div className="flex items-center justify-between p-6 bg-slate-50 rounded-3xl border border-slate-100">
                  <div className="flex items-center gap-4">
                    <div className="p-3 bg-white rounded-2xl text-[#FFC107] shadow-sm">
                      <Smartphone size={24} />
                    </div>
                    <div>
                      <h4 className="font-bold text-[#1E293B]">Mobile Check-in</h4>
                      <p className="text-xs text-[#6B7280] font-medium">Allow workers to check-in via mobile app.</p>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input 
                      type="checkbox" 
                      className="sr-only peer" 
                      checked={settings.mobile_checkin === 'true'}
                      onChange={(e) => handleChange('mobile_checkin', String(e.target.checked))}
                    />
                    <div className="w-14 h-7 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[4px] after:left-[4px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#FFC107]"></div>
                  </label>
                </div>
                
                <div className="flex items-center justify-between p-6 bg-slate-50 rounded-3xl border border-slate-100">
                  <div className="flex items-center gap-4">
                    <div className="p-3 bg-white rounded-2xl text-[#FFC107] shadow-sm">
                      <RefreshCw size={24} />
                    </div>
                    <div>
                      <h4 className="font-bold text-[#1E293B]">Simulated Mode (Mock)</h4>
                      <p className="text-xs text-[#6B7280] font-medium">Simulate device connections for cloud environments.</p>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input 
                      type="checkbox" 
                      className="sr-only peer" 
                      checked={settings.mock_mode === 'true'}
                      onChange={(e) => handleChange('mock_mode', String(e.target.checked))}
                    />
                    <div className="w-14 h-7 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[4px] after:left-[4px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#FFC107]"></div>
                  </label>
                </div>

                <div className="p-6 bg-red-50 rounded-3xl border border-red-100 flex items-start gap-4">
                  <AlertTriangle className="text-red-600 mt-1" size={24} />
                  <div>
                    <h4 className="font-bold text-red-900">Advanced Hardware Sync</h4>
                    <p className="text-sm text-red-700 mt-1 leading-relaxed">
                      Enabling direct hardware sync requires a stable VPN connection between the biometric devices and the server. Please consult the network administrator.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'security' && (
            <div className="bg-white border border-[#E5E7EB] rounded-[32px] p-8 shadow-sm space-y-8">
              <div>
                <h3 className="text-xl font-bold text-[#111827] mb-2">Security & Access</h3>
                <p className="text-sm text-[#6B7280] font-medium">Manage passwords and authentication methods.</p>
              </div>
              <form onSubmit={async (e) => {
                e.preventDefault();
                const formData = new FormData(e.currentTarget);
                const currentPassword = formData.get('currentPassword') as string;
                const newPassword = formData.get('newPassword') as string;
                const confirmPassword = formData.get('confirmPassword') as string;

                if (newPassword !== confirmPassword) {
                  alert('Passwords do not match');
                  return;
                }

                try {
                  const res = await fetch('/api/profile/change-password', {
                    method: 'POST',
                    headers: {
                      'Content-Type': 'application/json',
                      'Authorization': `Bearer ${token}`
                    },
                    body: JSON.stringify({ currentPassword, newPassword })
                  });
                  if (res.ok) {
                    alert('Password changed successfully');
                    (e.target as HTMLFormElement).reset();
                  } else {
                    const data = await res.json();
                    alert(data.message || 'Failed to change password');
                  }
                } catch (err) {
                  console.error(err);
                }
              }} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-sm font-bold text-[#1E293B] ml-1">Current Password</label>
                  <input 
                    name="currentPassword"
                    type="password" 
                    required
                    placeholder="••••••••"
                    className="w-full bg-gray-50 border border-gray-200 rounded-2xl py-3.5 px-4 text-sm focus:ring-4 focus:ring-[#FFC107]/10 focus:border-[#FFC107] outline-none transition-all"
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-[#1E293B] ml-1">New Password</label>
                    <input 
                      name="newPassword"
                      type="password" 
                      required
                      placeholder="••••••••"
                      className="w-full bg-gray-50 border border-gray-200 rounded-2xl py-3.5 px-4 text-sm focus:ring-4 focus:ring-[#FFC107]/10 focus:border-[#FFC107] outline-none transition-all"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-[#1E293B] ml-1">Confirm New Password</label>
                    <input 
                      name="confirmPassword"
                      type="password" 
                      required
                      placeholder="••••••••"
                      className="w-full bg-gray-50 border border-gray-200 rounded-2xl py-3.5 px-4 text-sm focus:ring-4 focus:ring-[#FFC107]/10 focus:border-[#FFC107] outline-none transition-all"
                    />
                  </div>
                </div>
                <div className="pt-4">
                  <button type="submit" className="bg-slate-900 text-white font-bold px-6 py-3 rounded-2xl hover:bg-slate-800 transition-all">
                    Update Password
                  </button>
                </div>
              </form>
              <div className="pt-4 border-t border-gray-100">
                <button className="text-sm font-bold text-[#FFC107] hover:underline flex items-center gap-2">
                  <Mail size={16} />
                  <span>Enable Two-Factor Authentication</span>
                </button>
              </div>
            </div>
          )}

          {activeTab === 'notifications' && (
            <div className="bg-white border border-[#E5E7EB] rounded-[32px] p-8 shadow-sm space-y-8">
              <div>
                <h3 className="text-xl font-bold text-[#111827] mb-2">Notification Preferences</h3>
                <p className="text-sm text-[#6B7280] font-medium">Control how and when you receive alerts.</p>
              </div>
              <div className="space-y-6">
                {[
                  { id: 'notify_attendance', label: 'Attendance Alerts', desc: 'Get notified when workers check-in/out.' },
                  { id: 'notify_device', label: 'Device Status', desc: 'Alerts for device offline/online events.' },
                  { id: 'notify_system', label: 'System Updates', desc: 'Important system maintenance and update alerts.' }
                ].map((item) => (
                  <div key={item.id} className="flex items-center justify-between p-6 bg-slate-50 rounded-3xl border border-slate-100">
                    <div>
                      <h4 className="font-bold text-[#1E293B]">{item.label}</h4>
                      <p className="text-xs text-[#6B7280] font-medium">{item.desc}</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input 
                        type="checkbox" 
                        className="sr-only peer" 
                        checked={settings[item.id] === 'true'}
                        onChange={(e) => handleChange(item.id, String(e.target.checked))}
                      />
                      <div className="w-14 h-7 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[4px] after:left-[4px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#FFC107]"></div>
                    </label>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'database' && (
            <div className="bg-white border border-[#E5E7EB] rounded-[32px] p-8 shadow-sm space-y-8">
              <div>
                <h3 className="text-xl font-bold text-[#111827] mb-2">Database Maintenance</h3>
                <p className="text-sm text-[#6B7280] font-medium">Manage system data and backups.</p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="p-6 bg-blue-50 rounded-3xl border border-blue-100 space-y-4">
                  <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center text-blue-600 shadow-sm">
                    <Database size={24} />
                  </div>
                  <div>
                    <h4 className="font-bold text-blue-900">Manual Backup</h4>
                    <p className="text-xs text-blue-700 mt-1">Download a full snapshot of the current database.</p>
                  </div>
                  <button 
                    onClick={async () => {
                      const res = await fetch('/api/database/backup', { method: 'POST', headers: { 'Authorization': `Bearer ${token}` } });
                      const data = await res.json();
                      alert(data.message);
                    }}
                    className="w-full py-3 bg-blue-600 text-white font-bold rounded-xl hover:bg-blue-700 transition-all text-sm"
                  >
                    Generate Backup
                  </button>
                </div>

                <div className="p-6 bg-rose-50 rounded-3xl border border-rose-100 space-y-4">
                  <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center text-rose-600 shadow-sm">
                    <RefreshCw size={24} />
                  </div>
                  <div>
                    <h4 className="font-bold text-rose-900">Clear Old Logs</h4>
                    <p className="text-xs text-rose-700 mt-1">Remove system logs older than 30 days to save space.</p>
                  </div>
                  <button 
                    onClick={async () => {
                      if (window.confirm('Are you sure you want to clear old logs?')) {
                        const res = await fetch('/api/database/clear-logs', { method: 'POST', headers: { 'Authorization': `Bearer ${token}` } });
                        const data = await res.json();
                        alert(data.message);
                      }
                    }}
                    className="w-full py-3 bg-rose-600 text-white font-bold rounded-xl hover:bg-rose-700 transition-all text-sm"
                  >
                    Clear Logs
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
