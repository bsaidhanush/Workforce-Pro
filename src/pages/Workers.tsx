import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { 
  Plus, 
  Edit2, 
  Search, 
  X, 
  ArrowRightLeft, 
  Filter, 
  Download, 
  MoreVertical, 
  User, 
  Briefcase, 
  MapPin, 
  Phone,
  History,
  ChevronLeft,
  ChevronRight,
  Trash2
} from 'lucide-react';
import { cn } from '../lib/utils';
import socket from '../lib/socket';

export default function Workers() {
  const { token } = useAuth();
  const [workers, setWorkers] = useState<any[]>([]);
  const [contractors, setContractors] = useState<any[]>([]);
  const [sites, setSites] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [viewingWorker, setViewingWorker] = useState<any>(null);
  const [editingWorker, setEditingWorker] = useState<any>(null);
  const [searchTerm, setSearchTerm] = useState('');

  const [formData, setFormData] = useState({
    worker_name: '',
    aadhar_number: '',
    employee_id: '',
    device_user_id: '',
    religion: '',
    state: '',
    work_activity: '',
    mobile_number: '',
    contractor_id: '',
    site_id: '',
    status: 'Active'
  });

  const [devices, setDevices] = useState<any[]>([]);
  const [syncingId, setSyncingId] = useState<number | null>(null);
  const [selectedWorkers, setSelectedWorkers] = useState<number[]>([]);
  const [isBulkSyncing, setIsBulkSyncing] = useState(false);

  const fetchData = async () => {
    try {
      const [wRes, cRes, sRes, dRes] = await Promise.all([
        fetch('/api/workers', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('/api/contractors', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('/api/sites', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('/api/biometric/devices', { headers: { 'Authorization': `Bearer ${token}` } })
      ]);
      
      const [wData, cData, sData, dData] = await Promise.all([wRes.json(), cRes.json(), sRes.json(), dRes.json()]);
      setWorkers(Array.isArray(wData) ? wData : []);
      setContractors(Array.isArray(cData) ? cData.filter((c: any) => c.status === 'Active') : []);
      setSites(Array.isArray(sData) ? sData.filter((s: any) => s.status === 'Active') : []);
      setDevices(Array.isArray(dData) ? dData : []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSyncToDevice = async (workerId: number) => {
    const mainDevice = devices.find(d => d.status === 'Online');
    if (!mainDevice) {
      alert('No online biometric device found. Please check device connections.');
      return;
    }

    setSyncingId(workerId);
    try {
      const res = await fetch('/api/biometric/sync-worker', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          worker_id: workerId,
          device_id: mainDevice.id
        })
      });

      if (res.ok) {
        alert('Worker synced to device successfully!');
      } else {
        const data = await res.json();
        alert(data.message || 'Failed to sync worker');
      }
    } catch (err) {
      console.error(err);
      alert('Error syncing worker to device');
    } finally {
      setSyncingId(null);
    }
  };

  const handleBulkSync = async () => {
    if (selectedWorkers.length === 0) return;
    
    const onlineDevices = devices.filter(d => d.status === 'Online');
    if (onlineDevices.length === 0) {
      alert('No online biometric devices found. Please check device connections.');
      return;
    }

    if (!confirm(`Sync ${selectedWorkers.length} workers to ${onlineDevices.length} online devices?`)) return;

    setIsBulkSyncing(true);
    try {
      const res = await fetch('/api/biometric/bulk-sync', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ worker_ids: selectedWorkers })
      });

      const data = await res.json();
      if (res.ok) {
        alert(`Bulk sync complete!\nSuccessful operations: ${data.successCount}\nFailed operations: ${data.failCount}`);
        setSelectedWorkers([]);
      } else {
        alert(data.message || 'Failed to initiate bulk sync');
      }
    } catch (err) {
      console.error(err);
      alert('Error during bulk sync');
    } finally {
      setIsBulkSyncing(false);
    }
  };

  const toggleWorkerSelection = (id: number) => {
    setSelectedWorkers(prev => 
      prev.includes(id) ? prev.filter(wId => wId !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (selectedWorkers.length === filteredWorkers.length) {
      setSelectedWorkers([]);
    } else {
      setSelectedWorkers(filteredWorkers.map(w => w.id));
    }
  };

  useEffect(() => {
    fetchData();
    
    socket.on('workerAdded', fetchData);
    socket.on('workerUpdated', fetchData);
    
    return () => {
      socket.off('workerAdded');
      socket.off('workerUpdated');
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = editingWorker ? `/api/workers/${editingWorker.id}` : '/api/workers';
    const method = editingWorker ? 'PUT' : 'POST';

    try {
      const res = await fetch(url, {
        method,
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      });

      if (res.ok) {
        fetchData();
        setIsModalOpen(false);
        setEditingWorker(null);
        setFormData({ 
          worker_name: '', 
          aadhar_number: '', 
          employee_id: '',
          device_user_id: '',
          religion: '', 
          state: '', 
          work_activity: '', 
          mobile_number: '', 
          contractor_id: '', 
          site_id: '',
          status: 'Active' 
        });
      } else {
        const data = await res.json();
        alert(data.message || 'Error saving worker');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this worker? This action cannot be undone.')) return;
    try {
      const res = await fetch(`/api/workers/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        fetchData();
      } else {
        const data = await res.json();
        alert(data.message || 'Failed to delete worker');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const filteredWorkers = workers.filter(w => 
    w.worker_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    w.aadhar_number?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    w.work_activity?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] gap-4">
        <div className="w-12 h-12 border-4 border-[#FFC107]/20 border-t-[#FFC107] rounded-full animate-spin"></div>
        <p className="text-[#6B7280] font-medium animate-pulse">Loading workforce data...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-[#111827] tracking-tight">Workers</h2>
          <p className="text-[#6B7280] mt-1 font-medium">Manage workforce registration and assignments.</p>
        </div>
        <button 
          onClick={() => {
            setEditingWorker(null);
            setFormData({ 
              worker_name: '', 
              aadhar_number: '', 
              employee_id: '',
              device_user_id: '',
              religion: '', 
              state: '', 
              work_activity: '', 
              mobile_number: '', 
              contractor_id: '', 
              site_id: '',
              status: 'Active' 
            });
            setIsModalOpen(true);
          }}
          className="bg-[#FFC107] hover:bg-[#FFB300] text-white font-bold px-6 py-3 rounded-xl flex items-center gap-2 transition-all shadow-lg shadow-yellow-400/20"
        >
          <Plus size={20} />
          <span>Add Worker</span>
        </button>
      </div>

      {/* Search and Filters */}
      <div className="bg-white border border-[#E5E7EB] p-4 rounded-2xl flex flex-col md:flex-row items-center gap-4 shadow-sm">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-[#9CA3AF]" size={18} />
          <input 
            type="text" 
            placeholder="Search by name, skill, or ID..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl py-3 pl-12 pr-4 text-sm focus:outline-none focus:border-[#FFC107] transition-all"
          />
        </div>
        <div className="flex items-center gap-3 w-full md:w-auto">
          {selectedWorkers.length > 0 && (
            <button 
              onClick={handleBulkSync}
              disabled={isBulkSyncing}
              className="flex items-center gap-2 bg-blue-600 border border-blue-700 px-4 py-3 rounded-xl text-sm font-bold text-white hover:bg-blue-700 transition-all shadow-lg shadow-blue-200 disabled:opacity-50"
            >
              <ArrowRightLeft size={16} className={isBulkSyncing ? 'animate-spin' : ''} />
              <span>Bulk Sync ({selectedWorkers.length})</span>
            </button>
          )}
          <button className="flex items-center gap-2 bg-white border border-[#E5E7EB] px-4 py-3 rounded-xl text-sm font-bold text-[#1E293B] hover:bg-gray-50 transition-all shadow-sm">
            <Filter size={16} />
            <span>Filters</span>
          </button>
          <button className="flex items-center gap-2 bg-white border border-[#E5E7EB] px-4 py-3 rounded-xl text-sm font-bold text-[#1E293B] hover:bg-gray-50 transition-all shadow-sm">
            <Download size={16} />
            <span>Export</span>
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border border-[#E5E7EB] rounded-2xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-[#E5E7EB]">
                <th className="px-8 py-5 w-10">
                  <input 
                    type="checkbox" 
                    checked={selectedWorkers.length === filteredWorkers.length && filteredWorkers.length > 0}
                    onChange={toggleSelectAll}
                    className="w-4 h-4 rounded border-gray-300 text-[#FFC107] focus:ring-[#FFC107]"
                  />
                </th>
                <th className="px-8 py-5 text-xs font-bold text-[#6B7280] uppercase tracking-wider">Worker Details</th>
                <th className="px-8 py-5 text-xs font-bold text-[#6B7280] uppercase tracking-wider">Aadhar & Activity</th>
                <th className="px-8 py-5 text-xs font-bold text-[#6B7280] uppercase tracking-wider">Contractor & Site</th>
                <th className="px-8 py-5 text-xs font-bold text-[#6B7280] uppercase tracking-wider">Status</th>
                <th className="px-8 py-5 text-xs font-bold text-[#6B7280] uppercase tracking-wider text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {filteredWorkers.map((worker) => (
                <tr key={worker.id} className={cn(
                  "hover:bg-[#F8FAFC]/50 transition-colors group",
                  selectedWorkers.includes(worker.id) && "bg-yellow-50/30"
                )}>
                  <td className="px-8 py-5">
                    <input 
                      type="checkbox" 
                      checked={selectedWorkers.includes(worker.id)}
                      onChange={() => toggleWorkerSelection(worker.id)}
                      className="w-4 h-4 rounded border-gray-300 text-[#FFC107] focus:ring-[#FFC107]"
                    />
                  </td>
                  <td className="px-8 py-5">
                    <div className="flex items-center gap-3 cursor-pointer" onClick={() => { setViewingWorker(worker); setIsDetailsOpen(true); }}>
                      <div className="w-10 h-10 rounded-xl bg-gray-100 flex items-center justify-center text-[#1E293B] font-bold border border-gray-200">
                        {worker.worker_name[0].toUpperCase()}
                      </div>
                      <div>
                        <p className="font-bold text-[#111827] hover:text-[#FFC107] transition-colors">{worker.worker_name}</p>
                        <div className="flex items-center gap-2 mt-0.5">
                          <p className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded font-mono">
                            ID: {worker.employee_id || 'N/A'}
                          </p>
                          <p className="text-[10px] bg-yellow-50 text-yellow-600 px-1.5 py-0.5 rounded font-mono border border-yellow-100">
                            BIO: {worker.device_user_id || 'N/A'}
                          </p>
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-8 py-5">
                    <div className="flex flex-col gap-1">
                      <span className="text-xs font-bold bg-blue-50 text-blue-600 px-2 py-0.5 rounded-md w-fit border border-blue-100">
                        {worker.work_activity || 'General'}
                      </span>
                      <p className="text-[10px] font-bold text-[#94A3B8] uppercase tracking-wider">
                        Aadhar: {worker.aadhar_number || 'N/A'}
                      </p>
                    </div>
                  </td>
                  <td className="px-8 py-5">
                    <div className="flex flex-col gap-1">
                      <p className="text-sm text-[#1E293B] flex items-center gap-2 font-semibold">
                        <Briefcase size={14} className="text-[#6B7280]" />
                        {worker.contractor_name || 'Unassigned'}
                      </p>
                      <p className="text-xs text-[#6B7280] flex items-center gap-2">
                        <MapPin size={14} className="text-[#6B7280]" />
                        {worker.site_name || 'No Site Assigned'}
                      </p>
                    </div>
                  </td>
                  <td className="px-8 py-5">
                    <span className={cn(
                      "px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border",
                      worker.status === 'Active' 
                        ? "bg-green-50 text-green-600 border-green-100" 
                        : "bg-red-50 text-red-600 border-red-100"
                    )}>
                      {worker.status}
                    </span>
                  </td>
                  <td className="px-8 py-5 text-right">
                    <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button 
                        onClick={() => handleSyncToDevice(worker.id)}
                        disabled={syncingId === worker.id}
                        className={cn(
                          "p-2 text-[#6B7280] hover:text-blue-500 hover:bg-blue-50 rounded-lg transition-all",
                          syncingId === worker.id && "animate-pulse"
                        )}
                        title="Sync to Device"
                      >
                        <ArrowRightLeft size={18} />
                      </button>
                      <button 
                        onClick={() => {
                          setEditingWorker(worker);
                          setFormData({
                            worker_name: worker.worker_name,
                            aadhar_number: worker.aadhar_number || '',
                            employee_id: worker.employee_id || '',
                            device_user_id: worker.device_user_id || '',
                            religion: worker.religion || '',
                            state: worker.state || '',
                            work_activity: worker.work_activity || '',
                            mobile_number: worker.mobile_number || '',
                            contractor_id: worker.contractor_id || '',
                            site_id: worker.site_id || '',
                            status: worker.status
                          });
                          setIsModalOpen(true);
                        }}
                        className="p-2 text-[#6B7280] hover:text-[#FFC107] hover:bg-yellow-50 rounded-lg transition-all"
                        title="Edit"
                      >
                        <Edit2 size={18} />
                      </button>
                      <button 
                        onClick={() => handleDelete(worker.id)}
                        className="p-2 text-[#6B7280] hover:text-red-500 hover:bg-red-50 rounded-lg transition-all" 
                        title="Delete"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        
        {/* Pagination */}
        <div className="px-8 py-5 bg-[#F8FAFC] border-t border-[#E5E7EB] flex items-center justify-between">
          <p className="text-sm text-[#6B7280] font-medium">
            Showing <span className="text-[#111827] font-bold">{filteredWorkers.length}</span> workers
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

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1E293B]/40 backdrop-blur-sm">
          <div className="bg-white w-full max-w-xl rounded-3xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="p-8 border-b border-[#E5E7EB] flex justify-between items-center bg-[#F8FAFC]">
              <div>
                <h3 className="text-xl font-bold text-[#111827]">{editingWorker ? 'Edit Worker' : 'Add New Worker'}</h3>
                <p className="text-sm text-[#6B7280] mt-1">Fill in the details below to {editingWorker ? 'update' : 'create'} a worker.</p>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="p-2 text-[#6B7280] hover:bg-gray-200 rounded-xl transition-all">
                <X size={24} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-8 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-[#6B7280] uppercase tracking-wider mb-2">Worker Full Name</label>
                  <input 
                    type="text" 
                    required
                    placeholder="e.g. Michael Scott"
                    value={formData.worker_name}
                    onChange={(e) => setFormData({...formData, worker_name: e.target.value})}
                    className="w-full bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl py-3 px-4 text-sm focus:outline-none focus:border-[#FFC107] transition-all"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#6B7280] uppercase tracking-wider mb-2">Employee ID</label>
                  <input 
                    type="text" 
                    placeholder="e.g. EMP001"
                    value={formData.employee_id}
                    onChange={(e) => setFormData({...formData, employee_id: e.target.value})}
                    className="w-full bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl py-3 px-4 text-sm focus:outline-none focus:border-[#FFC107] transition-all"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#6B7280] uppercase tracking-wider mb-2">Biometric User ID</label>
                  <input 
                    type="text" 
                    placeholder="ID on Device"
                    value={formData.device_user_id}
                    onChange={(e) => setFormData({...formData, device_user_id: e.target.value})}
                    className="w-full bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl py-3 px-4 text-sm focus:outline-none focus:border-[#FFC107] transition-all"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#6B7280] uppercase tracking-wider mb-2">Aadhar Number</label>
                  <input 
                    type="text" 
                    required
                    placeholder="12-digit Aadhar"
                    value={formData.aadhar_number}
                    onChange={(e) => setFormData({...formData, aadhar_number: e.target.value})}
                    className="w-full bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl py-3 px-4 text-sm focus:outline-none focus:border-[#FFC107] transition-all"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#6B7280] uppercase tracking-wider mb-2">Mobile Number</label>
                  <input 
                    type="text" 
                    placeholder="+91 0000000000"
                    value={formData.mobile_number}
                    onChange={(e) => setFormData({...formData, mobile_number: e.target.value})}
                    className="w-full bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl py-3 px-4 text-sm focus:outline-none focus:border-[#FFC107] transition-all"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#6B7280] uppercase tracking-wider mb-2">Religion</label>
                  <input 
                    type="text" 
                    placeholder="e.g. Hindu"
                    value={formData.religion}
                    onChange={(e) => setFormData({...formData, religion: e.target.value})}
                    className="w-full bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl py-3 px-4 text-sm focus:outline-none focus:border-[#FFC107] transition-all"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#6B7280] uppercase tracking-wider mb-2">State</label>
                  <input 
                    type="text" 
                    placeholder="e.g. Maharashtra"
                    value={formData.state}
                    onChange={(e) => setFormData({...formData, state: e.target.value})}
                    className="w-full bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl py-3 px-4 text-sm focus:outline-none focus:border-[#FFC107] transition-all"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#6B7280] uppercase tracking-wider mb-2">Work Activity</label>
                  <input 
                    type="text" 
                    placeholder="e.g. Masonry"
                    value={formData.work_activity}
                    onChange={(e) => setFormData({...formData, work_activity: e.target.value})}
                    className="w-full bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl py-3 px-4 text-sm focus:outline-none focus:border-[#FFC107] transition-all"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#6B7280] uppercase tracking-wider mb-2">Status</label>
                  <select 
                    value={formData.status}
                    onChange={(e) => setFormData({...formData, status: e.target.value})}
                    className="w-full bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl py-3 px-4 text-sm focus:outline-none focus:border-[#FFC107] transition-all"
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
                <div className="md:col-span-1">
                  <label className="block text-xs font-bold text-[#6B7280] uppercase tracking-wider mb-2">Assign Contractor</label>
                  <select 
                    value={formData.contractor_id}
                    onChange={(e) => setFormData({...formData, contractor_id: e.target.value})}
                    className="w-full bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl py-3 px-4 text-sm focus:outline-none focus:border-[#FFC107] transition-all"
                  >
                    <option value="">Select Contractor</option>
                    {contractors.map(c => (
                      <option key={c.id} value={c.id}>{c.contractor_name} ({c.contractor_code})</option>
                    ))}
                  </select>
                </div>
                <div className="md:col-span-1">
                  <label className="block text-xs font-bold text-[#6B7280] uppercase tracking-wider mb-2">Assign Site</label>
                  <select 
                    value={formData.site_id}
                    onChange={(e) => setFormData({...formData, site_id: e.target.value})}
                    className="w-full bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl py-3 px-4 text-sm focus:outline-none focus:border-[#FFC107] transition-all"
                  >
                    <option value="">Select Site</option>
                    {sites.map(s => (
                      <option key={s.id} value={s.id}>{s.site_name}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="pt-6 flex gap-4">
                <button 
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 bg-white border border-[#E5E7EB] text-[#1E293B] font-bold py-3.5 rounded-xl hover:bg-gray-50 transition-all"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="flex-1 bg-[#FFC107] hover:bg-[#FFB300] text-white font-bold py-3.5 rounded-xl transition-all shadow-lg shadow-yellow-400/20"
                >
                  {editingWorker ? 'Update Worker' : 'Create Worker'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Details Modal */}
      {isDetailsOpen && viewingWorker && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1E293B]/40 backdrop-blur-sm">
          <div className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="p-8 border-b border-[#E5E7EB] flex justify-between items-center bg-[#F8FAFC]">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-2xl bg-[#FFC107] flex items-center justify-center text-white text-2xl font-bold shadow-lg shadow-yellow-400/20">
                  {viewingWorker.worker_name[0].toUpperCase()}
                </div>
                <div>
                  <h3 className="text-2xl font-bold text-[#111827]">{viewingWorker.worker_name}</h3>
                  <p className="text-[#6B7280] font-medium">{viewingWorker.work_activity || 'General Worker'}</p>
                </div>
              </div>
              <button onClick={() => setIsDetailsOpen(false)} className="p-2 text-[#6B7280] hover:bg-gray-200 rounded-xl transition-all">
                <X size={24} />
              </button>
            </div>
            <div className="p-8 grid grid-cols-2 gap-8">
              <div className="space-y-6">
                <div>
                  <h4 className="text-[10px] font-bold text-[#94A3B8] uppercase tracking-widest mb-2">Personal Information</h4>
                  <div className="space-y-3">
                    <div className="flex items-center gap-3 text-sm">
                      <User size={16} className="text-[#6B7280]" />
                      <span className="text-[#6B7280]">Aadhar:</span>
                      <span className="font-bold text-[#1E293B]">{viewingWorker.aadhar_number}</span>
                    </div>
                    <div className="flex items-center gap-3 text-sm">
                      <Phone size={16} className="text-[#6B7280]" />
                      <span className="text-[#6B7280]">Mobile:</span>
                      <span className="font-bold text-[#1E293B]">{viewingWorker.mobile_number || 'N/A'}</span>
                    </div>
                    <div className="flex items-center gap-3 text-sm">
                      <MapPin size={16} className="text-[#6B7280]" />
                      <span className="text-[#6B7280]">State:</span>
                      <span className="font-bold text-[#1E293B]">{viewingWorker.state || 'N/A'}</span>
                    </div>
                  </div>
                </div>
                <div>
                  <h4 className="text-[10px] font-bold text-[#94A3B8] uppercase tracking-widest mb-2">Employment Details</h4>
                  <div className="space-y-3">
                    <div className="flex items-center gap-3 text-sm">
                      <Briefcase size={16} className="text-[#6B7280]" />
                      <span className="text-[#6B7280]">Contractor:</span>
                      <span className="font-bold text-[#1E293B]">{viewingWorker.contractor_name || 'Unassigned'}</span>
                    </div>
                    <div className="flex items-center gap-3 text-sm">
                      <MapPin size={16} className="text-[#6B7280]" />
                      <span className="text-[#6B7280]">Site:</span>
                      <span className="font-bold text-[#1E293B]">{viewingWorker.site_name || 'Unassigned'}</span>
                    </div>
                  </div>
                </div>
              </div>
              <div className="space-y-6">
                <div>
                  <h4 className="text-[10px] font-bold text-[#94A3B8] uppercase tracking-widest mb-2">System Identifiers</h4>
                  <div className="space-y-3">
                    <div className="flex items-center gap-3 text-sm">
                      <span className="text-[#6B7280]">Employee ID:</span>
                      <span className="font-mono font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded">{viewingWorker.employee_id || 'N/A'}</span>
                    </div>
                    <div className="flex items-center gap-3 text-sm">
                      <span className="text-[#6B7280]">Biometric ID:</span>
                      <span className="font-mono font-bold text-yellow-600 bg-yellow-50 px-2 py-0.5 rounded">{viewingWorker.device_user_id || 'N/A'}</span>
                    </div>
                  </div>
                </div>
                <div>
                  <h4 className="text-[10px] font-bold text-[#94A3B8] uppercase tracking-widest mb-2">Status</h4>
                  <span className={cn(
                    "px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider border inline-block",
                    viewingWorker.status === 'Active' 
                      ? "bg-green-50 text-green-600 border-green-100" 
                      : "bg-red-50 text-red-600 border-red-100"
                  )}>
                    {viewingWorker.status}
                  </span>
                </div>
              </div>
            </div>
            <div className="p-8 bg-[#F8FAFC] border-t border-[#E5E7EB] flex justify-end">
              <button 
                onClick={() => setIsDetailsOpen(false)}
                className="bg-[#1E293B] text-white font-bold px-8 py-3 rounded-xl hover:bg-slate-800 transition-all"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
