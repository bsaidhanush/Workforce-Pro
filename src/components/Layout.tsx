import React, { useState, useRef, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useNotifications } from '../contexts/NotificationContext';
import { motion, AnimatePresence } from 'motion/react';
import { format } from 'date-fns';
import { 
  LayoutDashboard, 
  Users, 
  HardHat, 
  MapPin, 
  ClipboardCheck, 
  Cpu,
  Activity,
  LogOut,
  Menu,
  X,
  Search,
  Bell,
  ChevronLeft,
  ChevronRight,
  FileText,
  Settings as SettingsIcon,
  User,
  Shield
} from 'lucide-react';
import { cn } from '../lib/utils';

interface SidebarItemProps {
  to: string;
  icon: any;
  label: string;
  active: boolean;
  collapsed: boolean;
}

const SidebarItem: React.FC<SidebarItemProps> = ({ 
  to, 
  icon: Icon, 
  label, 
  active, 
  collapsed 
}) => (
  <Link
    to={to}
    className={cn(
      "flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group",
      active 
        ? "bg-[#FFC107] text-white shadow-md shadow-yellow-400/20" 
        : "text-[#6B7280] hover:bg-gray-100 hover:text-[#111827]"
    )}
  >
    <Icon size={20} className={cn("shrink-0", active ? "text-white" : "group-hover:text-[#FFC107]")} />
    {!collapsed && <span className="font-medium">{label}</span>}
  </Link>
);

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, logout } = useAuth();
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications();
  const location = useLocation();
  const navigate = useNavigate();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const notificationRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (notificationRef.current && !notificationRef.current.contains(event.target as Node)) {
        setIsNotificationOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setIsProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const menuItems = [
    { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/contractors', icon: HardHat, label: 'Contractors' },
    { to: '/workers', icon: Users, label: 'Workers' },
    { to: '/workers-inside', icon: Activity, label: 'Inside' },
    { to: '/sites', icon: MapPin, label: 'Sites' },
    { to: '/attendance', icon: ClipboardCheck, label: 'Attendance' },
    { to: '/biometric-devices', icon: Cpu, label: 'Devices' },
    { to: '/reports', icon: FileText, label: 'Reports' },
    { to: '/settings', icon: SettingsIcon, label: 'Settings' },
    { to: '/admin', icon: Shield, label: 'Admin' },
  ];

  return (
    <div className="flex h-screen bg-[#F8FAFC] text-[#111827] overflow-hidden font-sans">
      {/* Sidebar - Desktop */}
      <aside 
        className={cn(
          "hidden md:flex flex-col border-r border-[#E5E7EB] bg-white transition-all duration-300 ease-in-out relative",
          isCollapsed ? "w-20" : "w-64"
        )}
      >
        <div className="p-6 flex items-center gap-3">
          <div className="w-8 h-8 bg-[#FFC107] rounded-lg flex items-center justify-center shrink-0 shadow-lg shadow-yellow-400/30">
            <span className="text-white font-bold text-xl">Y</span>
          </div>
          {!isCollapsed && (
            <div>
              <h1 className="text-lg font-bold text-[#1E293B] leading-tight">YELLOWSPOT</h1>
              <p className="text-[10px] text-[#6B7280] uppercase tracking-[0.2em] font-semibold">Workforce Pro</p>
            </div>
          )}
        </div>

        <button 
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="absolute -right-3 top-20 w-6 h-6 bg-white border border-[#E5E7EB] rounded-full flex items-center justify-center text-[#6B7280] hover:text-[#FFC107] shadow-sm z-10"
        >
          {isCollapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
        </button>

        <nav className="flex-1 px-4 space-y-1.5 mt-6">
          {menuItems.map((item) => (
            <SidebarItem 
              key={item.to} 
              to={item.to}
              icon={item.icon}
              label={item.label}
              active={location.pathname === item.to}
              collapsed={isCollapsed}
            />
          ))}
        </nav>

        <div className="p-4 border-t border-[#E5E7EB]">
          <div className={cn("flex items-center gap-3 px-2 py-3 mb-2", isCollapsed && "justify-center")}>
            <div className="w-10 h-10 rounded-xl bg-gray-100 flex items-center justify-center text-[#1E293B] font-bold border border-gray-200">
              <User size={20} />
            </div>
            {!isCollapsed && (
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-[#1E293B] truncate">{user?.username}</p>
                <p className="text-xs text-[#6B7280] truncate capitalize">{user?.role}</p>
              </div>
            )}
          </div>
          <button
            onClick={handleLogout}
            className={cn(
              "flex items-center gap-3 w-full px-4 py-3 text-[#6B7280] hover:text-red-500 hover:bg-red-50 rounded-xl transition-all duration-200",
              isCollapsed && "justify-center"
            )}
          >
            <LogOut size={20} />
            {!isCollapsed && <span className="font-medium">Logout</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Menu Overlay */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50 bg-[#1E293B]/40 backdrop-blur-sm md:hidden" onClick={() => setIsMobileMenuOpen(false)}>
          <aside 
            className="w-64 h-full bg-white border-r border-[#E5E7EB]"
            onClick={e => e.stopPropagation()}
          >
            <div className="p-6 flex justify-between items-center">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-[#FFC107] rounded-lg flex items-center justify-center shadow-lg shadow-yellow-400/30">
                  <span className="text-white font-bold text-xl">Y</span>
                </div>
                <h1 className="text-lg font-bold text-[#1E293B]">YELLOWSPOT</h1>
              </div>
              <button onClick={() => setIsMobileMenuOpen(false)} className="text-[#6B7280]">
                <X size={24} />
              </button>
            </div>
            <nav className="px-4 space-y-1.5">
              {menuItems.map((item) => (
                <SidebarItem 
                  key={item.to} 
                  to={item.to}
                  icon={item.icon}
                  label={item.label}
                  active={location.pathname === item.to} 
                  collapsed={false}
                />
              ))}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Topbar */}
        <header className="h-20 border-b border-[#E5E7EB] bg-white/80 backdrop-blur-md flex items-center justify-between px-8 sticky top-0 z-20">
          <div className="flex items-center gap-4 flex-1">
            <button className="md:hidden p-2 text-[#6B7280] hover:bg-gray-100 rounded-lg" onClick={() => setIsMobileMenuOpen(true)}>
              <Menu size={24} />
            </button>
            
            <div className="hidden md:flex items-center gap-3 bg-[#F8FAFC] border border-[#E5E7EB] px-4 py-2.5 rounded-xl w-full max-w-md group focus-within:border-[#FFC107] transition-all">
              <Search size={18} className="text-[#6B7280] group-focus-within:text-[#FFC107]" />
              <input 
                type="text" 
                placeholder="Search anything..." 
                className="bg-transparent border-none outline-none text-sm w-full placeholder:text-[#9CA3AF]"
              />
            </div>
          </div>

          <div className="flex items-center gap-6">
            <div className="hidden sm:flex flex-col items-end">
              <p className="text-xs font-semibold text-[#6B7280] uppercase tracking-wider">Current Date</p>
              <p className="text-sm font-bold text-[#1E293B]">
                {new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
              </p>
            </div>
            
            <div className="relative" ref={notificationRef}>
              <button 
                onClick={() => setIsNotificationOpen(!isNotificationOpen)}
                className={cn(
                  "relative p-2.5 text-[#6B7280] hover:bg-gray-100 rounded-xl transition-all",
                  isNotificationOpen && "bg-gray-100 text-[#FFC107]"
                )}
              >
                <Bell size={20} />
                {unreadCount > 0 && (
                  <span className="absolute top-2 right-2 w-4 h-4 bg-red-500 text-white text-[10px] font-bold flex items-center justify-center rounded-full border-2 border-white">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              <AnimatePresence>
                {isNotificationOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                    transition={{ duration: 0.2 }}
                    className="absolute right-0 mt-2 w-80 bg-white rounded-2xl shadow-2xl border border-[#E5E7EB] overflow-hidden z-50"
                  >
                    <div className="p-4 border-b border-[#E5E7EB] flex items-center justify-between bg-gray-50/50">
                      <h3 className="font-bold text-[#1E293B]">Notifications</h3>
                      {unreadCount > 0 && (
                        <button 
                          onClick={markAllAsRead}
                          className="text-xs font-semibold text-[#FFC107] hover:underline"
                        >
                          Mark all as read
                        </button>
                      )}
                    </div>
                    <div className="max-h-[400px] overflow-y-auto custom-scrollbar">
                      {notifications.length > 0 ? (
                        <div className="divide-y divide-gray-100">
                          {notifications.map((notification) => (
                            <div 
                              key={notification.id}
                              onClick={() => markAsRead(notification.id)}
                              className={cn(
                                "p-4 hover:bg-gray-50 transition-colors cursor-pointer relative group",
                                notification.is_read === 0 && "bg-blue-50/30"
                              )}
                            >
                              <div className="flex gap-3">
                                <div className={cn(
                                  "w-2 h-2 rounded-full mt-1.5 shrink-0",
                                  notification.is_read === 0 ? "bg-[#FFC107]" : "bg-transparent"
                                )} />
                                <div className="flex-1 min-w-0">
                                  <p className="text-sm font-bold text-[#1E293B] mb-0.5">{notification.title}</p>
                                  <p className="text-xs text-[#6B7280] leading-relaxed mb-2">{notification.message}</p>
                                  <p className="text-[10px] text-[#9CA3AF] font-medium">
                                    {format(new Date(notification.created_at), 'MMM d, h:mm a')}
                                  </p>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="p-8 text-center">
                          <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-3 text-gray-400">
                            <Bell size={24} />
                          </div>
                          <p className="text-sm font-medium text-[#6B7280]">No notifications yet</p>
                        </div>
                      )}
                    </div>
                    {notifications.length > 0 && (
                      <div className="p-3 bg-gray-50 border-t border-[#E5E7EB] text-center">
                        <button className="text-xs font-bold text-[#6B7280] hover:text-[#1E293B] transition-colors">
                          View all notifications
                        </button>
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="h-10 w-[1px] bg-[#E5E7EB]"></div>

            <div className="relative" ref={profileRef}>
              <button 
                onClick={() => setIsProfileOpen(!isProfileOpen)}
                className="flex items-center gap-3 p-1 hover:bg-gray-100 rounded-xl transition-all"
              >
                <div className="w-10 h-10 rounded-xl bg-[#FFC107]/10 flex items-center justify-center text-[#FFC107] font-bold border border-[#FFC107]/20">
                  {user?.username[0].toUpperCase()}
                </div>
              </button>

              <AnimatePresence>
                {isProfileOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                    transition={{ duration: 0.2 }}
                    className="absolute right-0 mt-2 w-72 bg-white rounded-2xl shadow-2xl border border-[#E5E7EB] overflow-hidden z-50"
                  >
                    <div className="p-6 text-center border-b border-[#E5E7EB] bg-gray-50/50">
                      <div className="w-16 h-16 rounded-2xl bg-[#FFC107] flex items-center justify-center text-white text-2xl font-bold mx-auto mb-3 shadow-lg shadow-yellow-400/20">
                        {user?.username[0].toUpperCase()}
                      </div>
                      <h3 className="font-bold text-[#1E293B] text-lg">{user?.username}</h3>
                      <p className="text-xs font-bold text-[#FFC107] uppercase tracking-wider">{user?.role}</p>
                    </div>
                    
                    <div className="p-2">
                      <div className="px-4 py-2 text-[10px] font-bold text-[#9CA3AF] uppercase tracking-widest">Account</div>
                      <div className="space-y-1">
                        <div className="flex items-center gap-3 px-4 py-2.5 text-sm text-[#6B7280]">
                          <User size={16} className="text-[#9CA3AF]" />
                          <span className="truncate">{user?.username}</span>
                        </div>
                        <div className="flex items-center gap-3 px-4 py-2.5 text-sm text-[#6B7280]">
                          <FileText size={16} className="text-[#9CA3AF]" />
                          <span className="truncate">{user?.email || 'No email set'}</span>
                        </div>
                      </div>

                      <div className="h-[1px] bg-[#E5E7EB] my-2 mx-2"></div>

                      <button 
                        onClick={() => {
                          setIsProfileOpen(false);
                          navigate('/profile');
                        }}
                        className="flex items-center gap-3 w-full px-4 py-2.5 text-sm text-[#1E293B] font-medium hover:bg-gray-50 rounded-xl transition-colors"
                      >
                        <User size={16} className="text-[#9CA3AF]" />
                        My Profile
                      </button>

                      <button 
                        onClick={() => {
                          setIsProfileOpen(false);
                          navigate('/settings');
                        }}
                        className="flex items-center gap-3 w-full px-4 py-2.5 text-sm text-[#1E293B] font-medium hover:bg-gray-50 rounded-xl transition-colors"
                      >
                        <SettingsIcon size={16} className="text-[#9CA3AF]" />
                        Settings
                      </button>
                      
                      <button 
                        onClick={handleLogout}
                        className="flex items-center gap-3 w-full px-4 py-2.5 text-sm text-red-500 font-medium hover:bg-red-50 rounded-xl transition-colors"
                      >
                        <LogOut size={16} />
                        Logout
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
          <div className="max-w-7xl mx-auto">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
};
