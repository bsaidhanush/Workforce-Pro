import React, { useState, useEffect } from 'react';
import { Activity, Search, MapPin, HardHat, Clock, ArrowRight, Users } from 'lucide-react';
import socket from '../lib/socket';
import { useAuth } from '../contexts/AuthContext';
import { cn } from '../lib/utils';

export default function WorkersInside() {
  const { token } = useAuth();
  const [workers, setWorkers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  const fetchWorkersInside = async () => {
    try {
      const res = await fetch('/api/attendance/inside', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      setWorkers(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWorkersInside();

    socket.on('attendanceMarked', fetchWorkersInside);
    socket.on('workerCheckedOut', fetchWorkersInside);

    return () => {
      socket.off('attendanceMarked');
      socket.off('workerCheckedOut');
    };
  }, []);

  const filteredWorkers = workers.filter(w => 
    w.worker_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    w.contractor_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    w.site_name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] gap-4">
        <div className="w-12 h-12 border-4 border-[#FFC107]/20 border-t-[#FFC107] rounded-full animate-spin"></div>
        <p className="text-[#6B7280] font-medium animate-pulse">Loading workers inside...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-[#111827] tracking-tight flex items-center gap-3">
            <Activity className="text-green-500" />
            Workers Inside
          </h2>
          <p className="text-[#6B7280] mt-1 font-medium">Real-time view of workers currently present at sites.</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 text-green-600 text-xs font-bold bg-green-50 px-4 py-2 rounded-xl border border-green-100 shadow-sm">
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
            <span>{workers.length} WORKERS PRESENT</span>
          </div>
        </div>
      </div>

      <div className="bg-white p-6 rounded-2xl border border-[#E5E7EB] shadow-sm">
        <div className="flex flex-col md:flex-row gap-4 justify-between items-center mb-6">
          <div className="relative w-full md:max-w-md group">
            <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#6B7280] group-focus-within:text-[#FFC107] transition-colors" />
            <input 
              type="text" 
              placeholder="Search by name, contractor or site..." 
              className="w-full pl-11 pr-4 py-3 bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl outline-none focus:border-[#FFC107] focus:ring-4 focus:ring-[#FFC107]/5 transition-all text-sm"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-gray-50 text-[#6B7280] text-[10px] font-bold uppercase tracking-wider">
                <th className="px-6 py-4">Worker Info</th>
                <th className="px-6 py-4">Contractor</th>
                <th className="px-6 py-4">Site Location</th>
                <th className="px-6 py-4">Entry Time</th>
                <th className="px-6 py-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredWorkers.length > 0 ? (
                filteredWorkers.map((worker) => (
                  <tr key={worker.id} className="hover:bg-gray-50 transition-colors group">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-[#FFC107]/10 flex items-center justify-center text-[#FFC107] font-bold border border-[#FFC107]/20 group-hover:scale-110 transition-transform">
                          {worker.worker_name[0].toUpperCase()}
                        </div>
                        <div>
                          <p className="text-sm font-bold text-[#111827]">{worker.worker_name}</p>
                          <p className="text-[10px] text-[#6B7280] font-mono">{worker.aadhar_number}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2 text-sm text-[#1E293B]">
                        <HardHat size={14} className="text-[#6B7280]" />
                        {worker.contractor_name}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2 text-sm text-[#1E293B]">
                        <MapPin size={14} className="text-[#6B7280]" />
                        {worker.site_name}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2 text-sm text-[#1E293B]">
                        <Clock size={14} className="text-[#6B7280]" />
                        {(() => {
                          try {
                            // Handle both full ISO/SQL timestamps and just time strings
                            const timeStr = worker.entry_time.includes(' ') 
                              ? worker.entry_time.split(' ')[1] 
                              : worker.entry_time;
                            
                            if (worker.entry_time.includes('-') || worker.entry_time.includes('/')) {
                              return new Date(worker.entry_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                            }
                            
                            // If it's just HH:mm:ss, return as is or format slightly
                            return timeStr.split(':').slice(0, 2).join(':');
                          } catch (e) {
                            return worker.entry_time;
                          }
                        })()}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="px-3 py-1 bg-green-50 text-green-600 text-[10px] font-bold rounded-full border border-green-100 flex items-center gap-1.5 w-fit">
                        <div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></div>
                        INSIDE
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <div className="w-12 h-12 bg-gray-50 rounded-full flex items-center justify-center text-gray-300">
                        <Users size={24} />
                      </div>
                      <p className="text-sm text-[#6B7280] font-medium">No workers currently inside.</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
