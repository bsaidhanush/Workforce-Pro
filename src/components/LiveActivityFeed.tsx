import React, { useState, useEffect } from 'react';
import { Clock, User, Cpu, ArrowRight, Activity as ActivityIcon } from 'lucide-react';
import socket from '../lib/socket';
import { cn } from '../lib/utils';

interface Activity {
  id: string;
  worker_name: string;
  type: 'Check-in' | 'Check-out';
  timestamp: string;
  device_ip?: string;
}

export default function LiveActivityFeed() {
  const [activities, setActivities] = useState<Activity[]>([]);

  useEffect(() => {
    const handleAttendance = (data: any) => {
      const newActivity: Activity = {
        id: Math.random().toString(36).substr(2, 9),
        worker_name: data.worker_name || 'Unknown Worker',
        type: data.type === 'IN' || data.type === 'Check-in' ? 'Check-in' : 'Check-out',
        timestamp: data.timestamp || new Date().toLocaleTimeString(),
        device_ip: data.device_ip
      };
      setActivities(prev => [newActivity, ...prev].slice(0, 10));
    };

    socket.on('attendanceMarked', handleAttendance);
    socket.on('workerCheckedOut', handleAttendance);

    return () => {
      socket.off('attendanceMarked');
      socket.off('workerCheckedOut');
    };
  }, []);

  if (activities.length === 0) {
    return (
      <div className="bg-white border border-[#E5E7EB] rounded-2xl p-6 shadow-sm">
        <div className="flex items-center gap-2 mb-4">
          <Clock size={18} className="text-[#FFC107]" />
          <h3 className="font-bold text-[#111827]">Live Activity</h3>
        </div>
        <div className="flex flex-col items-center justify-center py-8 text-center">
          <div className="w-12 h-12 bg-gray-50 rounded-full flex items-center justify-center mb-3">
            <ActivityIcon size={20} className="text-gray-300" />
          </div>
          <p className="text-sm text-gray-400">No recent activity detected.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white border border-[#E5E7EB] rounded-2xl p-6 shadow-sm">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
          <h3 className="font-bold text-[#111827]">Live Activity</h3>
        </div>
        <span className="text-[10px] font-bold text-[#94A3B8] uppercase tracking-wider">Real-time Feed</span>
      </div>
      
      <div className="space-y-4">
        {activities.map((activity) => (
          <div key={activity.id} className="flex items-start gap-3 p-3 rounded-xl hover:bg-gray-50 transition-colors border border-transparent hover:border-gray-100">
            <div className={cn(
              "w-8 h-8 rounded-lg flex items-center justify-center shrink-0",
              activity.type === 'Check-in' ? "bg-green-50 text-green-600" : "bg-blue-50 text-blue-600"
            )}>
              {activity.type === 'Check-in' ? <ArrowRight size={16} /> : <ArrowRight size={16} className="rotate-180" />}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-bold text-[#111827] truncate">{activity.worker_name}</p>
                <span className="text-[10px] font-medium text-[#6B7280] shrink-0">{activity.timestamp.split(' ')[1] || activity.timestamp}</span>
              </div>
              <div className="flex items-center gap-2 mt-1">
                <span className={cn(
                  "text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded",
                  activity.type === 'Check-in' ? "bg-green-100 text-green-700" : "bg-blue-100 text-blue-700"
                )}>
                  {activity.type}
                </span>
                {activity.device_ip && (
                  <div className="flex items-center gap-1 text-[9px] text-[#94A3B8] font-mono">
                    <Cpu size={10} />
                    <span>{activity.device_ip}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
