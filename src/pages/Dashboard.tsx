import React, { useState, useEffect } from 'react';
import { 
  Users, 
  HardHat, 
  MapPin, 
  ClipboardCheck,
  TrendingUp,
  Activity,
  Cpu,
  ArrowUpRight,
  ArrowDownRight,
  Calendar,
  MoreHorizontal,
  Clock,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Cell,
  LineChart,
  Line,
  AreaChart,
  Area
} from 'recharts';
import socket from '../lib/socket';
import { useAuth } from '../contexts/AuthContext';
import { cn } from '../lib/utils';
import LiveActivityFeed from '../components/LiveActivityFeed';

const StatCard = ({ 
  title, 
  value, 
  icon: Icon, 
  trend, 
  isPositive, 
  color 
}: { 
  title: string, 
  value: string | number, 
  icon: any, 
  trend?: string, 
  isPositive?: boolean, 
  color: string 
}) => (
  <div className="bg-white p-6 rounded-2xl border border-[#E5E7EB] shadow-sm hover:shadow-md transition-all duration-300 group">
    <div className="flex justify-between items-start">
      <div className={cn("p-3 rounded-xl", color)}>
        <Icon size={24} className="text-white" />
      </div>
      <button className="text-[#6B7280] hover:bg-gray-100 p-1.5 rounded-lg transition-colors">
        <MoreHorizontal size={18} />
      </button>
    </div>
    <div className="mt-4">
      <p className="text-[#6B7280] text-sm font-medium">{title}</p>
      <div className="flex items-baseline gap-2 mt-1">
        <h3 className="text-3xl font-bold text-[#111827]">{value}</h3>
        {trend && (
          <span className={cn(
            "flex items-center text-xs font-bold px-2 py-0.5 rounded-full",
            isPositive ? "text-green-600 bg-green-50" : "text-red-600 bg-red-50"
          )}>
            {isPositive ? <ArrowUpRight size={12} className="mr-0.5" /> : <ArrowDownRight size={12} className="mr-0.5" />}
            {trend}
          </span>
        )}
      </div>
    </div>
  </div>
);

// Mock data for attendance trend
const trendData = [
  { name: 'Mon', value: 85 },
  { name: 'Tue', value: 92 },
  { name: 'Wed', value: 88 },
  { name: 'Thu', value: 95 },
  { name: 'Fri', value: 91 },
  { name: 'Sat', value: 78 },
  { name: 'Sun', value: 45 },
];

export default function Dashboard() {
  const { token } = useAuth();
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchStats = async () => {
    try {
      const res = await fetch('/api/dashboard/stats', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      setStats(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();

    socket.on('attendanceMarked', fetchStats);
    socket.on('workerCheckedOut', fetchStats);
    socket.on('contractorActivated', fetchStats);
    socket.on('contractorDeactivated', fetchStats);
    socket.on('deviceOnline', fetchStats);
    socket.on('deviceOffline', fetchStats);
    socket.on('workerAdded', fetchStats);
    socket.on('workerUpdated', fetchStats);

    return () => {
      socket.off('attendanceMarked');
      socket.off('workerCheckedOut');
      socket.off('contractorActivated');
      socket.off('contractorDeactivated');
      socket.off('deviceOnline');
      socket.off('deviceOffline');
      socket.off('workerAdded');
      socket.off('workerUpdated');
    };
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] gap-4">
        <div className="w-12 h-12 border-4 border-[#FFC107]/20 border-t-[#FFC107] rounded-full animate-spin"></div>
        <p className="text-[#6B7280] font-medium animate-pulse">Loading dashboard data...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-[#111827] tracking-tight">Overview</h2>
          <p className="text-[#6B7280] mt-1 font-medium">Welcome back! Here's what's happening today.</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 text-green-600 text-xs font-bold bg-green-50 px-4 py-2 rounded-xl border border-green-100 shadow-sm">
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
            <span>LIVE UPDATES ACTIVE</span>
          </div>
          <button className="flex items-center gap-2 bg-white border border-[#E5E7EB] px-4 py-2 rounded-xl text-sm font-bold text-[#1E293B] hover:bg-gray-50 transition-all shadow-sm">
            <Calendar size={16} />
            <span>Last 7 Days</span>
          </button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-6">
        <StatCard 
          title="Total Workers" 
          value={stats?.totalWorkersCount || 0} 
          icon={Users} 
          color="bg-[#FFC107]" 
        />
        <StatCard 
          title="Workers Inside" 
          value={stats?.workersInside || 0} 
          icon={Activity} 
          color="bg-green-500" 
        />
        <StatCard 
          title="Workers Exited" 
          value={stats?.workersExited || 0} 
          icon={ArrowDownRight} 
          color="bg-red-500" 
        />
        <StatCard 
          title="Active Contractors" 
          value={stats?.activeContractors || 0} 
          icon={HardHat} 
          color="bg-[#1E293B]" 
        />
        <StatCard 
          title="Active Sites" 
          value={stats?.activeSites || 0} 
          icon={MapPin} 
          color="bg-blue-500" 
        />
        <StatCard 
          title="Devices Online" 
          value={stats?.devicesOnline || 0} 
          icon={Cpu} 
          color="bg-purple-500" 
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Main Charts */}
        <div className="lg:col-span-3 space-y-8">
          {/* Attendance Trend */}
          <div className="bg-white p-8 rounded-2xl border border-[#E5E7EB] shadow-sm">
            <div className="flex items-center justify-between mb-8">
              <div>
                <h3 className="text-lg font-bold text-[#111827]">Attendance Trend</h3>
                <p className="text-sm text-[#6B7280]">Daily workforce presence over the last week</p>
              </div>
            </div>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData}>
                  <defs>
                    <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#FFC107" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#FFC107" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                  <XAxis dataKey="name" stroke="#94A3B8" fontSize={12} tickLine={false} axisLine={false} dy={10} />
                  <YAxis stroke="#94A3B8" fontSize={12} tickLine={false} axisLine={false} dx={-10} />
                  <Tooltip contentStyle={{ backgroundColor: '#FFFFFF', borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)' }} />
                  <Area type="monotone" dataKey="value" stroke="#FFC107" strokeWidth={3} fillOpacity={1} fill="url(#colorValue)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Recent Attendance Table */}
          <div className="bg-white rounded-2xl border border-[#E5E7EB] shadow-sm overflow-hidden">
            <div className="p-6 border-b border-gray-100 flex justify-between items-center">
              <h3 className="text-lg font-bold text-[#111827]">Recent Attendance</h3>
              <button className="text-[#FFC107] text-sm font-bold hover:underline">View All</button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-gray-50 text-[#6B7280] text-[10px] font-bold uppercase tracking-wider">
                    <th className="px-6 py-4">Worker</th>
                    <th className="px-6 py-4">Contractor</th>
                    <th className="px-6 py-4">Entry</th>
                    <th className="px-6 py-4">Exit</th>
                    <th className="px-6 py-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {stats?.recentAttendance?.map((record: any) => (
                    <tr key={record.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4">
                        <p className="text-sm font-bold text-[#111827]">{record.worker_name}</p>
                        <p className="text-[10px] text-[#6B7280]">{record.aadhar_number}</p>
                      </td>
                      <td className="px-6 py-4 text-sm text-[#1E293B]">{record.contractor_name}</td>
                      <td className="px-6 py-4 text-sm text-[#1E293B]">{record.entry_time}</td>
                      <td className="px-6 py-4 text-sm text-[#1E293B]">{record.exit_time || '-'}</td>
                      <td className="px-6 py-4">
                        <div className="flex flex-col gap-1">
                          <span className={cn(
                            "px-2 py-1 rounded-full text-[10px] font-bold w-fit",
                            record.status === 'Inside' ? "bg-green-50 text-green-600" : "bg-blue-50 text-blue-600"
                          )}>
                            {record.status}
                          </span>
                          {record.device_ip && (
                            <span className="text-[9px] text-slate-400 font-mono">{record.device_ip}</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-8">
          <LiveActivityFeed />

          {/* System Health Panel */}
          <div className="bg-white p-8 rounded-2xl border border-[#E5E7EB] shadow-sm flex flex-col h-fit">
            <h3 className="text-lg font-bold text-[#111827] mb-8">System Health</h3>
            <div className="space-y-6">
              <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
                  <span className="text-sm font-bold text-[#1E293B]">Database</span>
                </div>
                <span className="text-[10px] font-bold text-green-600">ONLINE</span>
              </div>
              <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
                  <span className="text-sm font-bold text-[#1E293B]">Biometric API</span>
                </div>
                <span className="text-[10px] font-bold text-green-600">ONLINE</span>
              </div>
              <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 rounded-full bg-yellow-500"></div>
                  <span className="text-sm font-bold text-[#1E293B]">Device Sync</span>
                </div>
                <span className="text-[10px] font-bold text-yellow-600">DELAYED</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
