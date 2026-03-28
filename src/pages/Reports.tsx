import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { 
  Download, 
  FileText, 
  Calendar, 
  Filter, 
  Search, 
  ChevronLeft, 
  ChevronRight,
  BarChart3,
  PieChart as PieChartIcon,
  TrendingUp,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle
} from 'lucide-react';
import { cn } from '../lib/utils';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Cell,
  PieChart,
  Pie
} from 'recharts';
import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';

export default function Reports() {
  const { token } = useAuth();
  const [reports, setReports] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState({
    start: new Date(new Date().setDate(new Date().getDate() - 7)).toISOString().split('T')[0],
    end: new Date().toISOString().split('T')[0]
  });

  const fetchReports = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/reports/attendance?startDate=${dateRange.start}&endDate=${dateRange.end}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      setReports(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, [dateRange]);

  const stats = {
    total: reports.length,
    present: reports.filter(r => r.status === 'Inside' || r.status === 'Exited').length,
    inside: reports.filter(r => r.status === 'Inside').length,
    exited: reports.filter(r => r.status === 'Exited').length,
  };

  const chartData = [
    { name: 'Inside', value: stats.inside, color: '#10B981' },
    { name: 'Exited', value: stats.exited, color: '#3B82F6' },
  ];

  const exportToExcel = () => {
    const data = reports.map(record => ({
      'Worker Name': record.worker_name,
      'Aadhar Number': record.aadhar_number,
      'Contractor': record.contractor_name,
      'Site': record.site_name,
      'Entry Time': record.entry_time,
      'Exit Time': record.exit_time || '-',
      'Status': record.status,
      'Device IP': record.device_ip || 'Manual'
    }));
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Attendance Report");
    XLSX.writeFile(wb, `Attendance_Report_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  const exportToPDF = () => {
    const doc = new jsPDF();
    doc.text("Yellowspot Workforce Management System - Attendance Report", 14, 15);
    doc.setFontSize(10);
    doc.text(`Generated on: ${new Date().toLocaleString()}`, 14, 22);
    
    const tableData = reports.map(record => [
      record.worker_name,
      record.aadhar_number,
      record.contractor_name,
      record.entry_time,
      record.exit_time || '-',
      record.status
    ]);

    (doc as any).autoTable({
      head: [['Worker', 'Aadhar', 'Contractor', 'Entry', 'Exit', 'Status']],
      body: tableData,
      startY: 30,
      theme: 'grid',
      headStyles: { fillColor: [30, 41, 59], textColor: [255, 255, 255] }
    });

    doc.save(`Attendance_Report_${new Date().toISOString().split('T')[0]}.pdf`);
  };

  return (
    <div className="space-y-8 pb-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-[#111827] tracking-tight">Reports & Analytics</h2>
          <p className="text-[#6B7280] mt-1 font-medium">Generate and export detailed workforce performance data.</p>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={exportToPDF}
            className="flex items-center gap-2 bg-white border border-[#E5E7EB] px-6 py-3 rounded-2xl text-sm font-bold text-[#1E293B] hover:bg-gray-50 transition-all shadow-sm"
          >
            <Download size={18} />
            <span>Export PDF</span>
          </button>
          <button 
            onClick={exportToExcel}
            className="flex items-center gap-2 bg-[#1E293B] text-white px-6 py-3 rounded-2xl text-sm font-bold hover:bg-slate-800 transition-all shadow-lg shadow-slate-200"
          >
            <FileText size={18} />
            <span>Export Excel</span>
          </button>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="bg-white border border-[#E5E7EB] p-4 rounded-3xl flex flex-col lg:flex-row items-center gap-4 shadow-sm">
        <div className="flex items-center gap-3 flex-1 w-full">
          <div className="flex items-center gap-2 px-4 py-3 bg-[#F8FAFC] rounded-2xl border border-[#E5E7EB] flex-1">
            <Calendar size={18} className="text-[#FFC107]" />
            <input 
              type="date" 
              value={dateRange.start}
              onChange={(e) => setDateRange({...dateRange, start: e.target.value})}
              className="bg-transparent border-none focus:ring-0 text-sm font-bold text-[#1E293B] w-full"
            />
          </div>
          <span className="text-[#94A3B8] font-bold">to</span>
          <div className="flex items-center gap-2 px-4 py-3 bg-[#F8FAFC] rounded-2xl border border-[#E5E7EB] flex-1">
            <Calendar size={18} className="text-[#FFC107]" />
            <input 
              type="date" 
              value={dateRange.end}
              onChange={(e) => setDateRange({...dateRange, end: e.target.value})}
              className="bg-transparent border-none focus:ring-0 text-sm font-bold text-[#1E293B] w-full"
            />
          </div>
        </div>
        <div className="flex items-center gap-3 w-full lg:w-auto">
          <div className="relative flex-1 lg:w-64">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-[#9CA3AF]" size={18} />
            <input 
              type="text" 
              placeholder="Search reports..." 
              className="w-full bg-[#F8FAFC] border border-[#E5E7EB] rounded-2xl py-3 pl-12 pr-4 text-sm focus:outline-none focus:border-[#FFC107] transition-all"
            />
          </div>
          <button className="p-3.5 bg-white border border-[#E5E7EB] rounded-2xl text-[#6B7280] hover:bg-gray-50 transition-all shadow-sm">
            <Filter size={20} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Analytics Summary */}
        <div className="space-y-8">
          <div className="bg-white p-8 rounded-[32px] border border-[#E5E7EB] shadow-sm">
            <h3 className="text-lg font-bold text-[#111827] mb-8">Attendance Distribution</h3>
            <div className="h-[250px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={chartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={8}
                    dataKey="value"
                  >
                    {chartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="grid grid-cols-3 gap-4 mt-8">
              {chartData.map((item) => (
                <div key={item.name} className="text-center">
                  <p className="text-[10px] font-bold text-[#6B7280] uppercase tracking-wider mb-1">{item.name}</p>
                  <p className="text-xl font-bold" style={{ color: item.color }}>{item.value}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-[#FFC107] p-8 rounded-[32px] shadow-xl shadow-yellow-100 relative overflow-hidden group">
            <div className="absolute -right-8 -top-8 w-32 h-32 bg-white/20 rounded-full blur-2xl group-hover:bg-white/30 transition-all"></div>
            <TrendingUp size={48} className="text-white mb-6" />
            <h3 className="text-xl font-bold text-slate-900 mb-2">Performance Insight</h3>
            <p className="text-slate-800 text-sm leading-relaxed font-medium">
              Workforce attendance has increased by <span className="font-bold">12.4%</span> compared to the previous month.
            </p>
          </div>
        </div>

        {/* Detailed Report Table */}
        <div className="lg:col-span-2 bg-white border border-[#E5E7EB] rounded-[32px] shadow-sm overflow-hidden flex flex-col">
          <div className="p-8 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
            <div>
              <h3 className="text-lg font-bold text-[#111827]">Detailed Logs</h3>
              <p className="text-sm text-[#6B7280] mt-1 font-medium">Showing records from {new Date(dateRange.start).toLocaleDateString()} to {new Date(dateRange.end).toLocaleDateString()}</p>
            </div>
            <span className="bg-white px-4 py-2 rounded-xl border border-gray-200 text-xs font-bold text-[#111827] shadow-sm">
              {reports.length} Records
            </span>
          </div>
          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-white text-[#6B7280] text-[10px] font-bold uppercase tracking-wider border-b border-gray-100">
                  <th className="px-8 py-5">Worker & Contractor</th>
                  <th className="px-8 py-5">Date</th>
                  <th className="px-8 py-5">Entry/Exit</th>
                  <th className="px-8 py-5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {loading ? (
                  <tr>
                    <td colSpan={4} className="px-8 py-20 text-center">
                      <div className="w-10 h-10 border-4 border-[#FFC107]/20 border-t-[#FFC107] rounded-full animate-spin mx-auto mb-4"></div>
                      <p className="text-sm text-[#6B7280] font-medium">Generating report...</p>
                    </td>
                  </tr>
                ) : reports.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-8 py-20 text-center text-[#6B7280]">
                      No records found for the selected date range.
                    </td>
                  </tr>
                ) : (
                  reports.map((record) => (
                    <tr key={record.id} className="hover:bg-gray-50/50 transition-colors group">
                      <td className="px-8 py-5">
                        <p className="font-bold text-[#111827]">{record.worker_name}</p>
                        <p className="text-[10px] text-[#6B7280] font-medium uppercase">{record.contractor_name}</p>
                        <p className="text-[9px] text-slate-400 font-mono">{record.aadhar_number}</p>
                      </td>
                      <td className="px-8 py-5">
                        <div className="flex items-center gap-2 text-sm text-[#1E293B] font-semibold">
                          <Calendar size={14} className="text-[#FFC107]" />
                          {record.date}
                        </div>
                      </td>
                      <td className="px-8 py-5">
                        <div className="flex flex-col gap-1">
                          <div className="flex items-center gap-2">
                            <Clock size={12} className="text-green-500" />
                            <span className="text-xs font-bold text-[#1E293B]">{record.entry_time}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Clock size={12} className="text-red-500" />
                            <span className="text-xs font-bold text-[#1E293B]">{record.exit_time || '—'}</span>
                          </div>
                        </div>
                      </td>
                      <td className="px-8 py-5">
                        <div className="flex flex-col gap-1">
                          <span className={cn(
                            "px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border w-fit",
                            record.status === 'Inside' ? "bg-green-50 text-green-600 border-green-100" : 
                            record.status === 'Exited' ? "bg-blue-50 text-blue-600 border-blue-100" :
                            "bg-red-50 text-red-600 border-red-100"
                          )}>
                            {record.status}
                          </span>
                          {record.device_ip && (
                            <span className="text-[9px] text-slate-400 font-mono">{record.device_ip}</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <div className="px-8 py-5 bg-gray-50/50 border-t border-gray-100 flex items-center justify-between">
            <p className="text-xs text-[#6B7280] font-bold uppercase tracking-widest">End of Report</p>
            <div className="flex items-center gap-2">
              <button className="p-2 border border-gray-200 rounded-xl text-gray-400 hover:bg-white transition-all disabled:opacity-50" disabled>
                <ChevronLeft size={18} />
              </button>
              <button className="p-2 border border-gray-200 rounded-xl text-gray-400 hover:bg-white transition-all disabled:opacity-50" disabled>
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
