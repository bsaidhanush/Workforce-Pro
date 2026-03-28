import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { 
  Calendar as CalendarIcon, 
  Check, 
  X, 
  Clock, 
  Search, 
  Cpu, 
  User, 
  Filter, 
  Download, 
  ChevronLeft, 
  ChevronRight,
  UserCheck,
  UserMinus,
  UserX,
  Info,
  Activity as ActivityIcon
} from 'lucide-react';
import { cn } from '../lib/utils';
import socket from '../lib/socket';
import LiveActivityFeed from '../components/LiveActivityFeed';

export default function Attendance() {
  const { token } = useAuth();
  const [workers, setWorkers] = useState<any[]>([]);
  const [attendance, setAttendance] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [searchTerm, setSearchTerm] = useState('');

  const fetchData = async () => {
    try {
      const [wRes, aRes] = await Promise.all([
        fetch('/api/workers', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch(`/api/attendance?date=${selectedDate}`, { headers: { 'Authorization': `Bearer ${token}` } })
      ]);
      
      const [wData, aData] = await Promise.all([wRes.json(), aRes.json()]);
      setWorkers(Array.isArray(wData) ? wData.filter((w: any) => w.status === 'Active') : []);
      setAttendance(Array.isArray(aData) ? aData : []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    socket.on('attendanceMarked', fetchData);
    socket.on('workerCheckedOut', fetchData);
    return () => { 
      socket.off('attendanceMarked'); 
      socket.off('workerCheckedOut');
    };
  }, [selectedDate]);

  const markAttendance = async (workerId: number, status: string) => {
    try {
      const res = await fetch('/api/attendance', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          worker_id: workerId,
          status,
          date: selectedDate,
          time: new Date().toLocaleTimeString('en-GB')
        })
      });

      if (res.ok) {
        fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const getAttendanceRecords = (workerId: number) => {
    return attendance.filter(a => a.worker_id === workerId).sort((a, b) => 
      new Date(b.timestamp || b.created_at).getTime() - new Date(a.timestamp || a.created_at).getTime()
    );
  };

  const getStatus = (workerId: number) => {
    const records = getAttendanceRecords(workerId);
    return records[0]?.status;
  };

  const filteredWorkers = workers.filter(w => 
    w.worker_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    w.contractor_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    w.site_name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const stats = {
    present: Array.from(new Set(attendance.map(a => a.worker_id))).length,
    inside: attendance.filter(a => a.status === 'Inside').length,
    exited: attendance.filter(a => a.status === 'Exited').length,
    total: workers.length
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] gap-4">
        <div className="w-12 h-12 border-4 border-[#FFC107]/20 border-t-[#FFC107] rounded-full animate-spin"></div>
        <p className="text-[#6B7280] font-medium animate-pulse">Loading attendance records...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-[#111827] tracking-tight">Attendance</h2>
          <p className="text-[#6B7280] mt-1 font-medium">Monitor daily workforce presence and biometric logs.</p>
        </div>
        <div className="flex items-center gap-3 bg-white border border-[#E5E7EB] p-2 rounded-2xl shadow-sm">
          <div className="flex items-center gap-2 px-3 py-2 bg-[#F8FAFC] rounded-xl border border-[#E5E7EB]">
            <CalendarIcon size={18} className="text-[#FFC107]" />
            <input 
              type="date" 
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="bg-transparent border-none focus:ring-0 text-sm font-bold text-[#1E293B] cursor-pointer"
            />
          </div>
          <button className="p-2 text-[#6B7280] hover:bg-gray-100 rounded-xl transition-all">
            <Download size={20} />
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-3 grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="bg-white border border-[#E5E7EB] p-6 rounded-2xl shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center text-blue-600 border border-blue-100">
                <User size={20} />
              </div>
              <span className="text-[10px] font-bold text-[#94A3B8] uppercase tracking-wider">Total Workforce</span>
            </div>
            <p className="text-2xl font-bold text-[#111827]">{stats.total}</p>
            <p className="text-xs text-[#6B7280] mt-1 font-medium">Active workers today</p>
          </div>
          <div className="bg-white border border-[#E5E7EB] p-6 rounded-2xl shadow-sm border-l-4 border-l-green-500">
            <div className="flex items-center justify-between mb-4">
              <div className="w-10 h-10 bg-green-50 rounded-xl flex items-center justify-center text-green-600 border border-green-100">
                <UserCheck size={20} />
              </div>
              <span className="text-[10px] font-bold text-[#94A3B8] uppercase tracking-wider">Total Present</span>
            </div>
            <p className="text-2xl font-bold text-[#111827]">{stats.present}</p>
            <p className="text-xs text-green-600 mt-1 font-medium">{Math.round((stats.present / stats.total) * 100) || 0}% attendance rate</p>
          </div>
          <div className="bg-white border border-[#E5E7EB] p-6 rounded-2xl shadow-sm border-l-4 border-l-blue-500">
            <div className="flex items-center justify-between mb-4">
              <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center text-blue-600 border border-blue-100">
                <Clock size={20} />
              </div>
              <span className="text-[10px] font-bold text-[#94A3B8] uppercase tracking-wider">Currently Inside</span>
            </div>
            <p className="text-2xl font-bold text-[#111827]">{stats.inside}</p>
            <p className="text-xs text-blue-600 mt-1 font-medium">Active on site</p>
          </div>
          <div className="bg-white border border-[#E5E7EB] p-6 rounded-2xl shadow-sm border-l-4 border-l-red-500">
            <div className="flex items-center justify-between mb-4">
              <div className="w-10 h-10 bg-red-50 rounded-xl flex items-center justify-center text-red-600 border border-red-100">
                <UserX size={20} />
              </div>
              <span className="text-[10px] font-bold text-[#94A3B8] uppercase tracking-wider">Exited</span>
            </div>
            <p className="text-2xl font-bold text-[#111827]">{stats.exited}</p>
            <p className="text-xs text-red-600 mt-1 font-medium">Shift completed</p>
          </div>
        </div>
        <div className="lg:col-span-1">
          <LiveActivityFeed />
        </div>
      </div>

      {/* Search and Filters */}
      <div className="bg-white border border-[#E5E7EB] p-4 rounded-2xl flex flex-col md:flex-row items-center gap-4 shadow-sm">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-[#9CA3AF]" size={18} />
          <input 
            type="text" 
            placeholder="Search by name, contractor, or site..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl py-3 pl-12 pr-4 text-sm focus:outline-none focus:border-[#FFC107] transition-all"
          />
        </div>
        <button className="flex items-center gap-2 bg-white border border-[#E5E7EB] px-4 py-3 rounded-xl text-sm font-bold text-[#1E293B] hover:bg-gray-50 transition-all shadow-sm w-full md:w-auto">
          <Filter size={16} />
          <span>Filters</span>
        </button>
      </div>

      {/* Table */}
      <div className="bg-white border border-[#E5E7EB] rounded-2xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-[#E5E7EB]">
                <th className="px-8 py-5 text-xs font-bold text-[#6B7280] uppercase tracking-wider">Worker</th>
                <th className="px-8 py-5 text-xs font-bold text-[#6B7280] uppercase tracking-wider">Entry/Exit Logs</th>
                <th className="px-8 py-5 text-xs font-bold text-[#6B7280] uppercase tracking-wider">Log Source</th>
                <th className="px-8 py-5 text-xs font-bold text-[#6B7280] uppercase tracking-wider">Status</th>
                <th className="px-8 py-5 text-xs font-bold text-[#6B7280] uppercase tracking-wider text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {filteredWorkers.map((worker) => {
                const currentStatus = getStatus(worker.id);
                const records = getAttendanceRecords(worker.id);
                const latestRecord = records[0];
                return (
                  <tr key={worker.id} className="hover:bg-[#F8FAFC]/50 transition-colors group">
                    <td className="px-8 py-5">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-gray-100 flex items-center justify-center text-[#1E293B] font-bold border border-gray-200">
                          {worker.worker_name[0].toUpperCase()}
                        </div>
                        <div>
                          <p className="font-bold text-[#111827]">{worker.worker_name}</p>
                          <p className="text-xs text-[#6B7280] font-medium">{worker.contractor_name}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-8 py-5">
                      <div className="flex flex-col gap-2 max-h-24 overflow-y-auto scrollbar-hide">
                        {records.length > 0 ? records.map((r, i) => (
                          <div key={r.id} className={cn(
                            "flex items-center gap-2 p-1 rounded-lg border",
                            i === 0 ? "bg-white border-slate-200" : "bg-slate-50 border-transparent opacity-60"
                          )}>
                            <span className={cn(
                              "text-[8px] font-bold px-1 py-0.5 rounded uppercase tracking-tighter",
                              r.type === 'Check-in' ? "text-green-600 bg-green-50" : "text-red-600 bg-red-50"
                            )}>{r.type === 'Check-in' ? 'IN' : 'OUT'}</span>
                            <p className="text-[11px] text-[#1E293B] font-semibold">{r.entry_time || r.timestamp?.split(' ')[1] || '—'}</p>
                            {r.device_ip && <Cpu size={10} className="text-slate-300 ml-auto" />}
                          </div>
                        )) : (
                          <span className="text-slate-300 text-xs italic">No logs today</span>
                        )}
                      </div>
                    </td>
                    <td className="px-8 py-5">
                      {currentStatus ? (
                        <div className="flex items-center gap-2">
                          {latestRecord?.device_ip ? (
                            <div className="flex flex-col">
                              <div className="flex items-center gap-1.5 bg-yellow-50 text-[#FFC107] px-2 py-1 rounded-lg border border-yellow-100 w-fit">
                                <Cpu size={14} />
                                <span className="text-[10px] font-bold uppercase tracking-wider">Biometric</span>
                              </div>
                              <span className="text-[9px] text-slate-400 font-mono mt-1 ml-1">{latestRecord.device_ip}</span>
                            </div>
                          ) : (
                            <div className="flex items-center gap-1.5 bg-blue-50 text-blue-600 px-2 py-1 rounded-lg border border-blue-100">
                              <User size={14} />
                              <span className="text-[10px] font-bold uppercase tracking-wider">Manual</span>
                            </div>
                          )}
                        </div>
                      ) : (
                        <span className="text-[#E5E7EB]">—</span>
                      )}
                    </td>
                    <td className="px-8 py-5">
                      {currentStatus ? (
                        <span className={cn(
                          "px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border",
                          currentStatus === 'Inside' ? "bg-green-50 text-green-600 border-green-100" : 
                          currentStatus === 'Exited' ? "bg-blue-50 text-blue-600 border-blue-100" :
                          "bg-red-50 text-red-600 border-red-100"
                        )}>
                          {currentStatus}
                        </span>
                      ) : (
                        <div className="flex items-center gap-1.5 text-[#94A3B8]">
                          <Info size={14} />
                          <span className="text-[10px] font-bold uppercase tracking-wider italic">Pending</span>
                        </div>
                      )}
                    </td>
                    <td className="px-8 py-5">
                      <div className="flex items-center justify-center gap-2">
                        <button 
                          onClick={() => markAttendance(worker.id, 'Inside')}
                          className={cn(
                            "p-2.5 rounded-xl transition-all border",
                            currentStatus === 'Inside' 
                              ? "bg-green-500 text-white border-green-600 shadow-sm" 
                              : "bg-white text-[#6B7280] border-[#E5E7EB] hover:border-green-500 hover:text-green-500"
                          )}
                          title="Mark Inside"
                        >
                          <UserCheck size={18} />
                        </button>
                        <button 
                          onClick={() => markAttendance(worker.id, 'Exited')}
                          className={cn(
                            "p-2.5 rounded-xl transition-all border",
                            currentStatus === 'Exited' 
                              ? "bg-blue-500 text-white border-blue-600 shadow-sm" 
                              : "bg-white text-[#6B7280] border-[#E5E7EB] hover:border-blue-500 hover:text-blue-500"
                          )}
                          title="Mark Exited"
                        >
                          <UserMinus size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        
        {/* Pagination */}
        <div className="px-8 py-5 bg-[#F8FAFC] border-t border-[#E5E7EB] flex items-center justify-between">
          <p className="text-sm text-[#6B7280] font-medium">
            Showing <span className="text-[#111827] font-bold">{filteredWorkers.length}</span> workers for {new Date(selectedDate).toLocaleDateString(undefined, { month: 'long', day: 'numeric' })}
          </p>
          <div className="flex items-center gap-2">
            <button className="p-2 border border-[#E5E7EB] rounded-lg text-[#6B7280] hover:bg-white transition-all disabled:opacity-50" disabled>
              <ChevronLeft size={18} />
            </button>
            <button className="w-8 h-8 flex items-center justify-center rounded-lg bg-[#FFC107] text-white font-bold text-sm shadow-sm shadow-yellow-400/20">1</button>
            <button className="p-2 border border-[#E5E7EB] rounded-lg text-[#6B7280] hover:bg-white transition-all disabled:opacity-50" disabled>
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
